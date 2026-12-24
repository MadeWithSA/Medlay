// Стартовые курсы на 23.12.2026: ЦБ РУз USD/UZS, спот золота ≈115.42 $/г, платины ≈1314.77 $/унц.
export const DEFAULT_RATES = {
  UZS: 12064, AED: 3.6725,
  585: 67.52, 750: 86.57, 916: 105.72, 999: 115.3, pt950: 40.16,
};
export const PURITIES = ['585', '750', '916', '999', 'pt950'];
export const purityLabel = (p) => (p === 'pt950' ? 'Pt 950' : `Au ${p}`);

export const ALLOYS = {
  y585: { purity: '585', density: 13.1, color: '#d9b766', ru: 'Золото 585 жёлтое', uz: '585 sariq oltin', en: '14K Yellow Gold' },
  y750: { purity: '750', density: 15.5, color: '#e3b448', ru: 'Золото 750 (18K) жёлтое', uz: '750 (18K) sariq oltin', en: '18K Yellow Gold' },
  w750: { purity: '750', density: 15.7, color: '#d9dbe0', ru: 'Золото 750 (18K) белое', uz: '750 (18K) oq oltin', en: '18K White Gold' },
  r750: { purity: '750', density: 15.2, color: '#d99a86', ru: 'Золото 750 (18K) розовое', uz: '750 (18K) pushti oltin', en: '18K Rose Gold' },
  pt950: { purity: 'pt950', density: 20.1, color: '#b9c4d0', ru: 'Платина 950', uz: 'Platina 950', en: 'Platinum 950' },
};

export function priceFor(product, alloyKey, rates) {
  const base = ALLOYS[product.alloy] || ALLOYS.y750;
  const sel = ALLOYS[alloyKey] || base;
  const weight = (Number(product.weight_g) * sel.density) / base.density;
  const metal = weight * Number(rates[sel.purity]);
  const craft = Math.max(0, Number(product.base_price_usd) - Number(product.weight_g) * Number(rates[base.purity]));
  return { weight: Math.round(weight * 100) / 100, metal, craft, total: Math.round(metal + craft) };
}

export const fromPrice = (product, rates) =>
  Math.min(...Object.keys(ALLOYS).map((k) => priceFor(product, k, rates).total));

export function formatMoney(usd, currency, rates) {
  const group = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  if (currency === 'USD') return `$${group(usd)}`;
  if (currency === 'AED') return `${group(usd * rates.AED)} AED`;
  return `${group(Math.round((usd * rates.UZS) / 1000) * 1000)} UZS`;
}

export function cartTotals(lines, promoPercent = 0) {
  const subtotal = lines.reduce((s, l) => s + l.unit * l.qty, 0);
  const count = {};
  lines.forEach((l) => { count[l.product.collection] = (count[l.product.collection] || 0) + l.qty; });
  const setDiscount = Math.round(lines.reduce((s, l) => s + (count[l.product.collection] >= 2 ? l.unit * l.qty * 0.05 : 0), 0));
  const promoDiscount = Math.round(((subtotal - setDiscount) * promoPercent) / 100);
  return { subtotal, setDiscount, promoDiscount, total: subtotal - setDiscount - promoDiscount };
}
