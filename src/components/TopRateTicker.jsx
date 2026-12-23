import { TrendingUp } from 'lucide-react';
import { useCurrency } from '../context/CurrencyContext.jsx';
import { useLang } from '../i18n/index.jsx';

export default function TopRateTicker() {
  const { rates, setRatesModalOpen } = useCurrency();
  const { t } = useLang();

  return (
    <div className="top-ticker" onClick={() => setRatesModalOpen(true)} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setRatesModalOpen(true)}>
      <div className="top-ticker-inner container">
        <span className="ticker-ship">{t.ticker_ship}</span>
        <div className="ticker-rates">
          <TrendingUp size={12} />
          <span>USD <strong>{Math.round(rates.usd_uzs).toLocaleString('ru-RU')} UZS</strong></span>
          <span className="dot">•</span>
          <span>Au 585 <strong>${Number(rates.au_585_usd).toFixed(1)}/g</strong></span>
          <span className="dot">•</span>
          <span>Au 750 <strong>${Number(rates.au_750_usd).toFixed(1)}/g</strong></span>
          <span className="dot">•</span>
          <span>Pt 950 <strong>${Number(rates.pt_950_usd).toFixed(1)}/g</strong></span>
        </div>
      </div>
    </div>
  );
}
