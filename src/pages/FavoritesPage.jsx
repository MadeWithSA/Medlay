import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag } from 'lucide-react';
import ProductCard from '../components/ProductCard.jsx';
import { useCurrency } from '../context/CurrencyContext.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { useLang } from '../i18n/index.jsx';

export default function FavoritesPage() {
  const { collections, products, favorites, addToCart } = useStore();
  const { formatPrice } = useCurrency();
  const { t, pick } = useLang();
  const [colFilter, setColFilter] = useState('all');

  const favAll = products.filter((p) => favorites.includes(p.id));
  const list = colFilter === 'all' ? favAll : favAll.filter((p) => p.collection_slug === colFilter);
  const totalUsd = list.reduce((s, p) => s + p.price_usd, 0);

  const moveAllToCart = () => {
    list.forEach((p) => addToCart(p));
  };

  return (
    <div className="page-pad container">
      <div className="page-head-row">
        <div>
          <span className="kicker">Private Vault</span>
          <h1 className="page-h1">{t.fav_title} ({favAll.length})</h1>
        </div>
        {list.length > 0 && (
          <div className="fav-head-actions">
            <div className="fav-total-chip">
              <span>{t.fav_total_val}</span>
              <strong>{formatPrice(totalUsd)}</strong>
            </div>
            <button type="button" className="btn-gold sm" onClick={moveAllToCart}>
              <ShoppingBag size={14} />
              <span>{t.fav_move_all}</span>
            </button>
          </div>
        )}
      </div>

      {favAll.length > 0 && (
        <div className="pill-row">
          <button type="button" className={`pill-btn xs${colFilter === 'all' ? ' active' : ''}`} onClick={() => setColFilter('all')}>
            All ({favAll.length})
          </button>
          {collections.map((c) => {
            const cnt = favAll.filter((p) => p.collection_slug === c.slug).length;
            if (cnt === 0) return null;
            return (
              <button key={c.slug} type="button" className={`pill-btn xs${colFilter === c.slug ? ' active' : ''}`} onClick={() => setColFilter(c.slug)}>
                {pick(c, 'name')} ({cnt})
              </button>
            );
          })}
        </div>
      )}

      {list.length === 0 ? (
        <div className="empty-box">
          <Heart size={36} className="muted" />
          <p>{t.fav_empty}</p>
          <Link to="/catalog" className="btn-gold">{t.nav_catalog}</Link>
        </div>
      ) : (
        <div className="products-grid">
          {list.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </div>
  );
}
