import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_METAL_RATES, calcPriceBreakdown, formatMoney } from '../lib/rates.js';
import { isSupabaseConfigured, supabase } from '../lib/supabase.js';

const CurrencyContext = createContext(null);
export const useCurrency = () => useContext(CurrencyContext);

function readRates() {
  try {
    const raw = localStorage.getItem('medlay_metal_rates_v2');
    return raw ? { ...DEFAULT_METAL_RATES, ...JSON.parse(raw) } : DEFAULT_METAL_RATES;
  } catch {
    return DEFAULT_METAL_RATES;
  }
}

export function CurrencyProvider({ children }) {
  const [currency, setCurrency] = useState(() => {
    try {
      const saved = localStorage.getItem('medlay_currency');
      return ['UZS', 'USD', 'AED'].includes(saved) ? saved : 'UZS';
    } catch {
      return 'UZS';
    }
  });
  const [rates, setRates] = useState(readRates);
  const [ratesModalOpen, setRatesModalOpen] = useState(false);

  useEffect(() => {
    try { localStorage.setItem('medlay_currency', currency); } catch {}
  }, [currency]);

  useEffect(() => {
    try { localStorage.setItem('medlay_metal_rates_v2', JSON.stringify(rates)); } catch {}
  }, [rates]);

  // Live Supabase fetch + Realtime subscription for metal_rates
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let active = true;

    const loadRates = async () => {
      try {
        const { data } = await supabase.from('metal_rates').select('*').eq('id', 'live').maybeSingle();
        if (active && data) {
          setRates({
            usd_uzs: Number(data.usd_uzs) || DEFAULT_METAL_RATES.usd_uzs,
            usd_aed: Number(data.usd_aed) || DEFAULT_METAL_RATES.usd_aed,
            au_585_usd: Number(data.au_585_usd) || DEFAULT_METAL_RATES.au_585_usd,
            au_750_usd: Number(data.au_750_usd) || DEFAULT_METAL_RATES.au_750_usd,
            au_916_usd: Number(data.au_916_usd) || DEFAULT_METAL_RATES.au_916_usd,
            au_999_usd: Number(data.au_999_usd) || DEFAULT_METAL_RATES.au_999_usd,
            pt_950_usd: Number(data.pt_950_usd) || DEFAULT_METAL_RATES.pt_950_usd,
            updated_at: (data.updated_at || '').slice(0, 10) || DEFAULT_METAL_RATES.updated_at,
          });
        }
      } catch {
        // graceful fallback to cached/seed rates
      }
    };

    loadRates();

    const ch = supabase
      .channel('medlay-metal-rates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'metal_rates' }, loadRates)
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(ch);
    };
  }, []);

  const updateRates = useCallback(async (patch) => {
    const next = {
      ...rates,
      usd_uzs: Number(patch.usd_uzs) || rates.usd_uzs,
      usd_aed: Number(patch.usd_aed) || rates.usd_aed,
      au_585_usd: Number(patch.au_585_usd) || rates.au_585_usd,
      au_750_usd: Number(patch.au_750_usd) || rates.au_750_usd,
      au_916_usd: Number(patch.au_916_usd) || rates.au_916_usd,
      au_999_usd: Number(patch.au_999_usd) || rates.au_999_usd,
      pt_950_usd: Number(patch.pt_950_usd) || rates.pt_950_usd,
      updated_at: new Date().toISOString().slice(0, 10),
    };
    setRates(next);
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('metal_rates').upsert({
          id: 'live',
          ...next,
          updated_at: new Date().toISOString(),
        });
      } catch {
        // ignore
      }
    }
    return next;
  }, [rates]);

  const formatPrice = useCallback((usd) => formatMoney(usd, currency, rates), [currency, rates]);
  const breakdown = useCallback((product, alloyKey) => calcPriceBreakdown(product, alloyKey, rates), [rates]);

  const value = useMemo(() => ({
    currency,
    setCurrency,
    rates,
    updateRates,
    formatPrice,
    breakdown,
    ratesModalOpen,
    setRatesModalOpen,
  }), [currency, rates, updateRates, formatPrice, breakdown, ratesModalOpen]);

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}
