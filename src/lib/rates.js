export const DEFAULT_METAL_RATES = {
  usd_uzs: 12850,
  usd_aed: 3.67,
  au_585_usd: 51.0, // 14K $/g
  au_750_usd: 65.2, // 18K $/g
  au_916_usd: 79.4, // 22K $/g
  au_999_usd: 86.5, // 24K $/g
  pt_950_usd: 33.4, // Platinum 950 $/g
  updated_at: '2026-12-23',
};

export const ALLOY_OPTIONS = [
  { key: 'au_585_yellow', purityKey: 'au_585_usd', purityLabel: '585 (14K)', labelRu: 'Золото 585 Жёлтое', labelUz: '585 Sariq Oltin', labelEn: '14K Yellow Gold (585)', mult: 0.88, swatch: '#d6b05c' },
  { key: 'au_750_white', purityKey: 'au_750_usd', purityLabel: '750 (18K)', labelRu: 'Золото 750 Белое', labelUz: '750 Oq Oltin', labelEn: '18K White Gold (750)', mult: 1.0, swatch: '#d7dce3' },
  { key: 'au_750_yellow', purityKey: 'au_750_usd', purityLabel: '750 (18K)', labelRu: 'Золото 750 Жёлтое', labelUz: '750 Sariq Oltin', labelEn: '18K Yellow Gold (750)', mult: 1.0, swatch: '#e2bd6a' },
  { key: 'au_750_rose', purityKey: 'au_750_usd', purityLabel: '750 (18K)', labelRu: 'Золото 750 Розовое', labelUz: '750 Pushti Oltin', labelEn: '18K Rose Gold (750)', mult: 1.02, swatch: '#dda08c' },
  { key: 'pt_950', purityKey: 'pt_950_usd', purityLabel: 'Pt 950', labelRu: 'Платина 950', labelUz: 'Platina 950', labelEn: 'Platinum 950', mult: 1.15, swatch: '#b8c4d4' },
];

export const CURRENCY_META = {
  UZS: { prefix: '', suffix: ' UZS', label: 'UZS' },
  USD: { prefix: '$', suffix: '', label: 'USD' },
  AED: { prefix: '', suffix: ' AED', label: 'AED' },
};

export function formatMoney(usdAmount, currency = 'UZS', rates = DEFAULT_METAL_RATES) {
  const safeUsd = Number(usdAmount) || 0;
  const factor = currency === 'USD' ? 1 : currency === 'AED' ? (Number(rates.usd_aed) || 3.67) : (Number(rates.usd_uzs) || 12850);
  const val = Math.round(safeUsd * factor);
  const spaced = val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const meta = CURRENCY_META[currency] || CURRENCY_META.UZS;
  return `${meta.prefix}${spaced}${meta.suffix}`;
}

export function calcPriceBreakdown(product, alloyKey, rates = DEFAULT_METAL_RATES) {
  const alloy = ALLOY_OPTIONS.find((a) => a.key === alloyKey) || ALLOY_OPTIONS[2];
  const baseWeight = Number(product?.weight_g) || 10;
  const adjustedWeight = +(baseWeight * (alloy.key === 'pt_950' ? 1.28 : alloy.key === 'au_585_yellow' ? 0.9 : 1)).toFixed(1);
  const metalUsdPerGram = Number(rates[alloy.purityKey]) || 65.2;
  const metalValueUsd = Math.round(adjustedWeight * metalUsdPerGram);
  const finalUsd = Math.round((Number(product?.price_usd) || 0) * alloy.mult);
  const oldUsd = Math.round((Number(product?.old_price_usd) || 0) * alloy.mult);
  const craftAndStonesUsd = Math.max(0, finalUsd - metalValueUsd);

  return {
    alloy,
    adjustedWeight,
    metalUsdPerGram,
    metalValueUsd,
    craftAndStonesUsd,
    finalUsd,
    oldUsd,
  };
}

export async function fetchLiveSpotRatesFallback() {
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/USD');
    if (!res.ok) return null;
    const json = await res.json();
    const uzs = json?.rates?.UZS;
    const aed = json?.rates?.AED;
    if (!uzs && !aed) return null;
    return {
      usd_uzs: uzs ? Math.round(uzs) : DEFAULT_METAL_RATES.usd_uzs,
      usd_aed: aed ? +aed.toFixed(2) : DEFAULT_METAL_RATES.usd_aed,
    };
  } catch {
    return null;
  }
}
