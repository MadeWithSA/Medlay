import { createContext, useContext, useEffect, useState } from 'react';
import { supabase, store, getAdminToken } from '../lib/supabase.js';
import { DEFAULT_RATES, formatMoney } from '../lib/rates.js';

const Ctx = createContext(null);
export const useCurrency = () => useContext(Ctx);

export function CurrencyProvider({ children }) {
  const [currency, setCurrency] = useState(() => store.get('currency', 'UZS'));
  const [rates, setRates] = useState(() => ({ ...DEFAULT_RATES, ...(supabase ? {} : store.get('rates', {})) }));

  useEffect(() => { store.set('currency', currency); }, [currency]);

  useEffect(() => {
    if (!supabase) return undefined;
    const load = async () => {
      const { data, error } = await supabase.from('metal_rates').select('code,value');
      if (error) {
        console.warn('Supabase load(metal_rates):', error.message);
        return;
      }
      if (data?.length) setRates((r) => ({ ...r, ...Object.fromEntries(data.map((x) => [x.code, Number(x.value)])) }));
    };
    load();
    const ch = supabase.channel('rates').on('postgres_changes', { event: '*', schema: 'public', table: 'metal_rates' }, load).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  const saveRates = async (next) => {
    if (supabase) {
      const token = getAdminToken();
      if (token) {
        const { error } = await supabase.rpc('admin_save_rates', { p_token: token, p_rates: next });
        if (error) throw error;
      } else {
        const rows = Object.entries(next).map(([code, value]) => ({ code, value, updated_at: new Date().toISOString() }));
        const { error } = await supabase.from('metal_rates').upsert(rows);
        if (error) throw error;
      }
    } else store.set('rates', next);
    setRates(next);
  };

  const money = (usd, cur = currency, r = rates) => formatMoney(usd, cur, r);
  return <Ctx.Provider value={{ currency, setCurrency, rates, saveRates, money }}>{children}</Ctx.Provider>;
}
