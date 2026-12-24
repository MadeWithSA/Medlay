import { useState } from 'react';
import { Link } from 'react-router-dom';
import ProductCard from '../components/ProductCard.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { useCurrency } from '../context/CurrencyContext.jsx';
import { useUI } from '../context/ToastContext.jsx';
import { useLang } from '../i18n/index.jsx';

export function FavoritesList() {
  const { favorites, byId, collections, addToCart, removeFavorites } = useStore();
  const { money } = useCurrency();
  const { toast } = useUI();
  const { t } = useLang();
  const [col, setCol] = useState('');
  const all = favorites.map(byId).filter(Boolean);
  const list = col ? all.filter((p) => p.collection === col) : all;

  if (!all.length) return <div className="center"><p className="muted">{t('fav_empty')}</p><Link className="btn btn-gold" to="/catalog">{t('catalog')}</Link></div>;

  const moveAll = () => {
    const moved = list.filter((p) => addToCart(p.id)).map((p) => p.id);
    removeFavorites(moved);
    toast(`${t('added')}: ${moved.length}`);
  };

  return (
    <>
      <div className="tabs center">
        <button type="button" className={!col ? 'on' : ''} onClick={() => setCol('')}>{t('all')} ({all.length})</button>
        {collections.filter((c) => all.some((p) => p.collection === c.slug)).map((c) => (
          <button type="button" key={c.slug} className={col === c.slug ? 'on' : ''} onClick={() => setCol(c.slug)}>{c.name}</button>
        ))}
      </div>
      <div className="row between">
        <p className="num">{t('fav_total')}: <b>{money(list.reduce((s, p) => s + Number(p.base_price_usd), 0))}</b></p>
        <button type="button" className="btn btn-gold" onClick={moveAll}>{t('move_all')}</button>
      </div>
      <div className="grid">{list.map((p) => <ProductCard key={p.id} product={p} />)}</div>
    </>
  );
}

export default function FavoritesPage() {
  const { t } = useLang();
  return (
    <section className="section">
      <h1>{t('favorites')}</h1>
      <FavoritesList />
    </section>
  );
}
