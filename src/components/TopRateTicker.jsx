import { useCurrency } from '../context/CurrencyContext.jsx';
import { useUI } from '../context/ToastContext.jsx';
import { useLang } from '../i18n/index.jsx';

export default function TopRateTicker() {
  const { rates } = useCurrency();
  const { open } = useUI();
  const { t } = useLang();
  const group = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return (
    <button type="button" className="ticker num" onClick={() => open('rates')}>
      <span>USD {group(rates.UZS)} UZS</span>
      <span>Au 585 · ${rates[585]}</span>
      <span>Au 750 · ${rates[750]}</span>
      <span className="hide-sm">Pt 950 · ${rates.pt950}</span>
      <span className="hide-md">{t('ticker_delivery')}</span>
    </button>
  );
}
