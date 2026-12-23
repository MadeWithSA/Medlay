import { useState } from 'react';
import { Calculator, X } from 'lucide-react';
import { useCurrency } from '../context/CurrencyContext.jsx';
import { useLang } from '../i18n/index.jsx';

export default function MetalRatesModal() {
  const { rates, ratesModalOpen, setRatesModalOpen, formatPrice } = useCurrency();
  const { t } = useLang();
  const [weight, setWeight] = useState(12);
  const [purity, setPurity] = useState('au_750_usd');

  if (!ratesModalOpen) return null;

  const rows = [
    { key: 'au_585_usd', label: 'Gold 585 (14K)' },
    { key: 'au_750_usd', label: 'Gold 750 (18K)' },
    { key: 'au_916_usd', label: 'Gold 916 (22K)' },
    { key: 'au_999_usd', label: 'Gold 999 (24K)' },
    { key: 'pt_950_usd', label: 'Platinum 950' },
  ];

  const calcUsd = (Number(weight) || 0) * (Number(rates[purity]) || 0);

  return (
    <div className="modal-backdrop" onClick={() => setRatesModalOpen(false)}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" onClick={() => setRatesModalOpen(false)}>
          <X size={18} />
        </button>
        <div className="kicker"><Calculator size={12} /> {t.rates_kicker}</div>
        <h3 className="modal-title">{t.calc_title}</h3>

        <div className="fx-strip">
          <div><span>USD / UZS</span><strong>{Math.round(rates.usd_uzs).toLocaleString('ru-RU')}</strong></div>
          <div><span>USD / AED</span><strong>{Number(rates.usd_aed).toFixed(2)}</strong></div>
          <div><span>Updated</span><strong>{rates.updated_at}</strong></div>
        </div>

        <table className="rates-table">
          <thead>
            <tr><th>Metal</th><th>USD / g</th><th>UZS / g</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className={purity === r.key ? 'selected' : ''} onClick={() => setPurity(r.key)}>
                <td>{r.label}</td>
                <td>${Number(rates[r.key]).toFixed(2)}</td>
                <td>{Math.round(Number(rates[r.key]) * rates.usd_uzs).toLocaleString('ru-RU')} UZS</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="calc-box">
          <label>{t.calc_weight}
            <input type="number" min="0.5" step="0.5" value={weight} onChange={(e) => setWeight(e.target.value)} />
          </label>
          <div className="calc-result">
            <span>{t.breakdown_metal}</span>
            <strong>{formatPrice(calcUsd)}</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
