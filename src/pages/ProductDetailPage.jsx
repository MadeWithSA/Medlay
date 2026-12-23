import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Award, Heart, ShoppingBag, Sparkles } from 'lucide-react';
import DiamondLoupe from '../components/DiamondLoupe.jsx';
import ProductCard from '../components/ProductCard.jsx';
import { assetUrl } from '../data/seedCatalog.js';
import { ALLOY_OPTIONS } from '../lib/rates.js';
import { getSimilarAcrossCollections, getStylePairRecommendations } from '../lib/recommendations.js';
import { useCurrency } from '../context/CurrencyContext.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { useLang } from '../i18n/index.jsx';

const SIZES = ['16.0 (US 5.5)', '16.5 (US 6)', '17.0 (US 6.5)', '17.5 (US 7)', '45 cm Chain', 'Standard Gift Box'];

export default function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { products, collections, favorites, toggleFavorite, addToCart, setConciergeOpen, setConciergeProduct } = useStore();
  const { formatPrice, breakdown } = useCurrency();
  const { t, pick } = useLang();

  const product = useMemo(
    () => products.find((p) => p.slug === slug || p.id === slug),
    [products, slug]
  );

  const [alloyKey, setAlloyKey] = useState('au_750_yellow');
  const [size, setSize] = useState(SIZES[5]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setAlloyKey('au_750_yellow');
    setSize(SIZES[5]);
  }, [slug]);

  if (!product) {
    return (
      <div className="page-pad container">
        <div className="empty-box">
          <h2>404</h2>
          <p>{t.empty_res}</p>
          <Link to="/catalog" className="btn-gold">{t.back_catalog}</Link>
        </div>
      </div>
    );
  }

  const col = collections.find((c) => c.slug === product.collection_slug);
  const bd = breakdown(product, alloyKey);
  const isFav = favorites.includes(product.id);
  const stylePairs = getStylePairRecommendations(product, products, 4);
  const similarItems = getSimilarAcrossCollections(product, products, stylePairs.map((x) => x.id), 4);
  const primaryPair = stylePairs[0];

  const handleBuyBundle = () => {
    addToCart(product, { alloy: pick(bd.alloy, 'label'), size, unit_usd: bd.finalUsd });
    if (primaryPair) addToCart(primaryPair, { unit_usd: primaryPair.price_usd });
    navigate('/cart');
  };

  return (
    <div className="product-detail-page" data-collection={product.collection_slug}>
      <div className="pd-backdrop" style={{ backgroundImage: `url(${assetUrl(col?.hero_image || 'backgrounds/panoramas/mafia-noir-panorama.jpg')})` }}>
        <div className="pd-backdrop-shade" />
      </div>

      <div className="container pd-container">
        <Link to="/catalog" className="back-crumb"><ArrowLeft size={15} /> {t.back_catalog}</Link>

        <div className="pd-layout">
          <div className="pd-left">
            <DiamondLoupe
              src={assetUrl(product.image_url)}
              fallbackSrc={product.fallback_extra_url ? assetUrl(product.fallback_extra_url) : undefined}
              alt={pick(product, 'name')}
            />
            {col?.panorama_image && (
              <Link to={`/collections/${col.slug}`} className="pd-scene-thumb">
                <img src={assetUrl(col.panorama_image)} alt={pick(col, 'name')} />
                <span>{pick(col, 'name')} Scene</span>
              </Link>
            )}
          </div>

          <div className="pd-right">
            <span className="kicker">{product.col_name}</span>
            <h1 className="pd-title">{pick(product, 'name')}</h1>
            <p className="pd-specs">{product.specs}</p>

            <div className="pd-price-row">
              {bd.oldUsd > bd.finalUsd && <span className="price-old lg">{formatPrice(bd.oldUsd)}</span>}
              <strong className="pd-price">{formatPrice(bd.finalUsd)}</strong>
            </div>

            <p className="pd-desc">{pick(product, 'desc')}</p>

            <div className="pd-certs">
              <div><span>{t.weight_lbl}</span><strong>{bd.adjustedWeight} g</strong></div>
              <div><span>{t.purity_lbl}</span><strong>{bd.alloy.purityLabel}</strong></div>
              <div><span>{t.carat_lbl}</span><strong>{product.carat}</strong></div>
              <div><span>{t.clarity_lbl}</span><strong>{product.clarity}</strong></div>
            </div>

            <div className="pd-breakdown">
              <div><span><Award size={14} /> {t.cert_lbl}</span><strong>{product.igi_code || 'IGI-MEDLAY'}</strong></div>
              <div><span>{t.breakdown_metal}</span><strong>{formatPrice(bd.metalValueUsd)}</strong></div>
              <div><span>{t.breakdown_craft}</span><strong>{formatPrice(bd.craftAndStonesUsd)}</strong></div>
            </div>

            <div className="pd-group">
              <label>{t.metal_select}</label>
              <div className="alloy-pills">
                {ALLOY_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    className={`alloy-btn${alloyKey === opt.key ? ' active' : ''}`}
                    onClick={() => setAlloyKey(opt.key)}
                  >
                    <i style={{ background: opt.swatch }} />
                    <span>{pick(opt, 'label')}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="pd-group">
              <label>{t.size_select}</label>
              <div className="pill-row">
                {SIZES.map((s) => (
                  <button key={s} type="button" className={`pill-btn xs${size === s ? ' active' : ''}`} onClick={() => setSize(s)}>
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="pd-cta-row">
              <button
                type="button"
                className="btn-gold lg flex-1"
                onClick={() => addToCart(product, { alloy: pick(bd.alloy, 'label'), size, unit_usd: bd.finalUsd })}
              >
                <ShoppingBag size={16} />
                <span>{t.add_cart}</span>
              </button>
              <button
                type="button"
                className={`btn-outline lg${isFav ? ' ruby-on' : ''}`}
                onClick={() => toggleFavorite(product.id)}
              >
                <Heart size={16} fill={isFav ? 'currentColor' : 'none'} />
              </button>
            </div>

            <button
              type="button"
              className="btn-outline wide"
              onClick={() => { setConciergeProduct(product); setConciergeOpen(true); }}
            >
              <Sparkles size={15} />
              <span>{t.concierge_btn}</span>
            </button>
          </div>
        </div>

        {/* Recommendation Block 1 — Matching Style Pair */}
        <section className="rec-block">
          <div className="rec-head">
            <div>
              <span className="kicker">{t.rec_style_k}</span>
              <h2>{t.rec_style_t}</h2>
              <p>{t.rec_style_sub}</p>
            </div>
            {primaryPair && (
              <button type="button" className="btn-gold" onClick={handleBuyBundle}>
                <span>{t.buy_bundle}</span>
              </button>
            )}
          </div>
          <div className="products-grid">
            {stylePairs.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>

        {/* Recommendation Block 2 — Cross Collection Similarity */}
        <section className="rec-block">
          <div className="sec-head left">
            <span className="kicker">{t.rec_sim_k}</span>
            <h2 className="sec-title sm">{t.rec_sim_t}</h2>
          </div>
          <div className="products-grid">
            {similarItems.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      </div>
    </div>
  );
}
