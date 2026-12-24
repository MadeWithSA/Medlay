import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext.jsx';
import { useCurrency } from '../context/CurrencyContext.jsx';
import { useUI } from '../context/ToastContext.jsx';
import { useLang } from '../i18n/index.jsx';
import { fromPrice } from '../lib/rates.js';
import { Img } from './ProductCard.jsx';

export default function QuickView({ id }) {
  const { byId, addToCart } = useStore();
  const { rates, money } = useCurrency();
  const { close, toast } = useUI();
  const { t, L } = useLang();
  const p = byId(id);
  if (!p) return null;
  return (
    <div className="quick">
      <Img src={p.image} alt={L(p, 'name')} />
      <div>
        <h3>{L(p, 'name')}</h3>
        <p className="muted">{L(p, 'desc')}</p>
        <p className="price num">{t('from')} {money(fromPrice(p, rates))}</p>
        <div className="row">
          <button type="button" className="btn btn-gold" onClick={() => { if (addToCart(p.id)) toast(t('added')); close(); }}>{t('add')}</button>
          <Link className="btn btn-ghost" to={`/product/${p.slug}`} onClick={close}>{t('details')}</Link>
        </div>
      </div>
    </div>
  );
}
