import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, Eye, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { useCurrency } from '../context/CurrencyContext.jsx';
import { useUI } from '../context/ToastContext.jsx';
import { useLang } from '../i18n/index.jsx';
import { ALLOYS, priceFor, fromPrice } from '../lib/rates.js';
import { resolveImage, PLACEHOLDER } from '../lib/supabase.js';

export function FavButton({ id }) {
  const { favorites, toggleFavorite } = useStore();
  const { t } = useLang();
  const on = favorites.includes(id);
  return (
    <button type="button" className={`icon-btn fav ${on ? 'on' : ''}`} aria-pressed={on} aria-label={t(on ? 'fav_remove' : 'fav_add')} onClick={() => toggleFavorite(id)}>
      <Heart size={18} fill={on ? 'currentColor' : 'none'} />
    </button>
  );
}

export function Img({ src, alt, ...rest }) {
  const path = resolveImage(src);
  return <img src={path} alt={alt} loading="lazy" onError={(e) => { if (!e.currentTarget.src.endsWith(PLACEHOLDER)) e.currentTarget.src = PLACEHOLDER; }} {...rest} />;
}

export default function ProductCard({ product }) {
  const [alloy, setAlloy] = useState(null);
  const { addToCart } = useStore();
  const { rates, money } = useCurrency();
  const { open, toast } = useUI();
  const { t, L, lang } = useLang();
  const price = alloy ? money(priceFor(product, alloy, rates).total) : `${t('from')} ${money(fromPrice(product, rates))}`;
  const metal = ALLOYS[alloy || product.alloy];
  return (
    <motion.article className="card" data-world={product.collection} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }}>
      <div className="card-media">
        <Link to={`/product/${product.slug}`}><Img src={product.image} alt={L(product, 'name')} /></Link>
        <FavButton id={product.id} />
        <div className="card-actions">
          <button type="button" className="icon-btn" aria-label={t('quick')} onClick={() => open('quick', { id: product.id })}><Eye size={17} /></button>
          <button type="button" className="icon-btn" aria-label={t('add')} onClick={() => addToCart(product.id, { alloy: alloy || product.alloy }) && toast(t('added'))}><ShoppingBag size={17} /></button>
        </div>
      </div>
      <Link to={`/product/${product.slug}`} className="card-title">{L(product, 'name')}</Link>
      <div className="muted small">{metal[lang]}</div>
      <div className="swatches">
        {['y585', 'w750', 'r750', 'pt950'].map((k) => (
          <button type="button" key={k} className={`swatch ${(alloy || product.alloy) === k ? 'on' : ''}`} style={{ background: ALLOYS[k].color }} title={ALLOYS[k].en} aria-label={ALLOYS[k].en} onClick={() => setAlloy(k)} />
        ))}
      </div>
      <div className="price num">{price}</div>
    </motion.article>
  );
}
