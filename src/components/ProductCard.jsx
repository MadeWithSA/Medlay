import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag } from 'lucide-react';
import { assetUrl } from '../data/seedCatalog.js';
import { ALLOY_OPTIONS } from '../lib/rates.js';
import { useCurrency } from '../context/CurrencyContext.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { useLang } from '../i18n/index.jsx';

export default function ProductCard({ product }) {
  const { favorites, toggleFavorite, addToCart } = useStore();
  const { formatPrice, breakdown } = useCurrency();
  const { t, pick } = useLang();

  const [alloyKey, setAlloyKey] = useState('au_750_yellow');
  const [imgSrc, setImgSrc] = useState(assetUrl(product.image_url));
  const isFav = favorites.includes(product.id);
  const price = breakdown(product, alloyKey);

  return (
    <article className="j-card" data-collection={product.collection_slug}>
      <div className="j-card-top">
        <span className="j-badge">{product.col_name}</span>
        <button
          type="button"
          className={`j-fav${isFav ? ' active' : ''}`}
          onClick={() => toggleFavorite(product.id)}
          aria-label={isFav ? t.in_fav : t.add_fav}
        >
          <Heart size={15} fill={isFav ? 'currentColor' : 'none'} />
        </button>
      </div>

      <Link to={`/product/${product.slug}`} className="j-stage">
        <img
          src={imgSrc}
          alt={pick(product, 'name')}
          loading="lazy"
          onError={() => {
            if (product.image_url && imgSrc !== assetUrl(product.image_url)) {
              setImgSrc(assetUrl(product.image_url));
            }
          }}
        />
      </Link>

      <div className="j-info">
        <div className="j-swatches" aria-label="Alloy">
          {ALLOY_OPTIONS.slice(0, 5).map((opt) => (
            <button
              key={opt.key}
              type="button"
              className={`swatch-dot${alloyKey === opt.key ? ' active' : ''}`}
              style={{ background: opt.swatch }}
              title={pick(opt, 'label')}
              onClick={() => setAlloyKey(opt.key)}
            />
          ))}
        </div>

        <Link to={`/product/${product.slug}`} className="j-title">{pick(product, 'name')}</Link>
        <p className="j-specs">{product.purity} • {product.carat} • {product.weight_g} g</p>

        <div className="j-price-row">
          {price.oldUsd > price.finalUsd && <span className="price-old">{formatPrice(price.oldUsd)}</span>}
          <span className="price-now">{t.from}{formatPrice(price.finalUsd)}</span>
        </div>

        <div className="j-actions">
          <Link to={`/product/${product.slug}`} className="btn-outline sm">{t.details}</Link>
          <button
            type="button"
            className="btn-gold sm"
            onClick={() => addToCart(product, { alloy: pick(price.alloy, 'label'), unit_usd: price.finalUsd })}
          >
            <ShoppingBag size={13} />
            <span>{t.add_cart}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
