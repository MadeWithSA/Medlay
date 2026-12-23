import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Heart, ShoppingBag } from 'lucide-react';
import { SEED_PANORAMA_CONFIG, assetUrl } from '../data/seedCatalog.js';
import { useCurrency } from '../context/CurrencyContext.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { useLang } from '../i18n/index.jsx';

export default function PanoramaShowcase() {
  const { products, hotspots, favorites, toggleFavorite, addToCart } = useStore();
  const { formatPrice } = useCurrency();
  const { t, pick } = useLang();

  const [activeSlug, setActiveSlug] = useState('botanical');
  const [activeSpot, setActiveSpot] = useState(null);

  const pano = SEED_PANORAMA_CONFIG.find((p) => p.slug === activeSlug) || SEED_PANORAMA_CONFIG[0];
  const spots = hotspots.filter((h) => h.panorama_slug === activeSlug);
  const byId = new Map(products.map((p) => [p.id, p]));

  return (
    <section className="pano-section" data-collection={activeSlug} id="panoramas">
      <div className="container">
        <div className="sec-head">
          <span className="kicker">{t.pano_kicker}</span>
          <h2 className="sec-title">{t.pano_title}</h2>
          <p className="sec-sub">{t.pano_sub}</p>
        </div>

        <div className="pano-tabs">
          {SEED_PANORAMA_CONFIG.map((p) => (
            <button
              key={p.slug}
              type="button"
              className={`pano-tab${activeSlug === p.slug ? ' active' : ''}`}
              onClick={() => { setActiveSlug(p.slug); setActiveSpot(null); }}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="pano-stage">
        <img src={assetUrl(pano.img)} alt={pano.label} className="pano-bg" loading="lazy" />

        <div className="pano-tiers">
          {pano.tiers.map((tier) => (
            <div className="pano-tier-card" style={{ top: tier.top }} key={tier.title}>
              <span>{tier.kicker}</span>
              <h3>{tier.title}</h3>
              <p>{pick(tier, 'desc')}</p>
            </div>
          ))}
        </div>

        {spots.map((spot) => {
          const prod = byId.get(spot.product_id);
          if (!prod) return null;
          const isFav = favorites.includes(prod.id);
          const isOpen = activeSpot === spot.id;
          return (
            <div
              key={spot.id}
              className={`pano-spot${spot.open_up ? ' open-up' : ''}${isOpen ? ' active' : ''}`}
              style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
              onClick={() => setActiveSpot(isOpen ? null : spot.id)}
            >
              <div className="spot-lens">
                <span className="spot-ring" />
                <img src={assetUrl(prod.image_url)} alt={pick(prod, 'name')} className="spot-cutout" />
              </div>
              <div className="spot-price-pill">{t.from}{formatPrice(prod.price_usd)}</div>

              <div className="spot-card" onClick={(e) => e.stopPropagation()}>
                <div className="spot-card-head">
                  <span className="badge-col">{prod.col_name}</span>
                  <button
                    type="button"
                    className={`heart-mini${isFav ? ' active' : ''}`}
                    onClick={() => toggleFavorite(prod.id)}
                    aria-label="Favorite"
                  >
                    <Heart size={14} fill={isFav ? 'currentColor' : 'none'} />
                  </button>
                </div>
                <img src={assetUrl(prod.image_url)} alt={pick(prod, 'name')} className="spot-card-img" />
                <h5>{pick(prod, 'name')}</h5>
                <p>{prod.specs}</p>
                <div className="spot-card-price">{formatPrice(prod.price_usd)}</div>
                <div className="spot-card-actions">
                  <Link to={`/product/${prod.slug}`} className="btn-outline sm">{t.details}</Link>
                  <button type="button" className="btn-gold sm" onClick={() => addToCart(prod)}>
                    <ShoppingBag size={13} />
                    <span>{t.add_cart}</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        <div className="pano-float-cta">
          <Link to={`/collections/${activeSlug}`} className="btn-gold">
            <span>{pano.label}</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </section>
  );
}
