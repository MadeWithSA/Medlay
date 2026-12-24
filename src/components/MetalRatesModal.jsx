import { useState } from 'react';
import { useCurrency } from '../context/CurrencyContext.jsx';
import { useLang } from '../i18n/index.jsx';
import { PURITIES, purityLabel } from '../lib/rates.js';

export function RatesTable() {
  const { rates, money } = useCurrency();
  const { t } = useLang();
  return (
    <table className="table num">
      <thead><tr><th>{t('purity')}</th><th>USD</th><th>UZS</th><th>AED</th></tr></thead>
      <tbody>
        {PURITIES.map((p) => (
          <tr key={p}><td>{purityLabel(p)}</td><td>${rates[p]}</td><td>{money(rates[p], 'UZS')}</td><td>{(rates[p] * rates.AED).toFixed(1)}</td></tr>
        ))}
      </tbody>
    </table>
  );
}

export default function MetalRatesModal() {
  const { rates, money, currency } = useCurrency();
  const { t } = useLang();
  const [grams, setGrams] = useState(10);
  const [purity, setPurity] = useState('750');
  return (
    <>
      <h3>{t('rates_title')}</h3>
      <p className="num muted">1 USD = {rates.UZS} UZS = {rates.AED} AED · {t('per_gram')}</p>
      <RatesTable />
      <div className="form grid-2">
        <label>{t('weight')}<input type="number" min="0" step="0.1" value={grams} onChange={(e) => setGrams(e.target.value)} /></label>
        <label>{t('purity')}
          <select value={purity} onChange={(e) => setPurity(e.target.value)}>{PURITIES.map((p) => <option key={p} value={p}>{purityLabel(p)}</option>)}</select>
        </label>
      </div>
      <p className="big num">{t('metal_value')}: {money(Math.max(0, Number(grams)) * rates[purity], currency)}</p>
    </>
  );
}
