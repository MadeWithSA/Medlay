import { Link } from 'react-router-dom';
import { ArrowRight, Award, Calculator, ShieldCheck, TreePine, Truck } from 'lucide-react';
import HeroVideoPlaylist from '../components/HeroVideoPlaylist.jsx';
import ProductCard from '../components/ProductCard.jsx';
import PanoramaShowcase from '../components/PanoramaShowcase.jsx';
import { CURATED_SETS, SCENE_GALLERY, assetUrl } from '../data/seedCatalog.js';
import { useCurrency } from '../context/CurrencyContext.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { useLang } from '../i18n/index.jsx';

export default function HomePage() {
  const { products, trees, addToCart } = useStore();
  const { rates, formatPrice, setRatesModalOpen } = useCurrency();
  const { t, pick } = useLang();

  const bestsellers = products.filter((p) => p.bestseller).slice(0, 8);
  const editorialScenes = SCENE_GALLERY.slice(0, 4);

  const handleAddSet = (setObj) => {
    const byId = new Map(products.map((p) => [p.id, p]));
    setObj.product_ids.forEach((pid) => {
      const item = byId.get(pid);
      if (item) addToCart(item);
    });
  };

  return (
    <div className="home-page">
      <HeroVideoPlaylist />

      <section className="pillars-strip">
        <div className="container pillars-grid">
          <div className="pillar"><Truck size={20} /><div><strong>{t.p1_t}</strong><span>{t.p1_d}</span></div></div>
          <div className="pillar"><ShieldCheck size={20} /><div><strong>{t.p2_t}</strong><span>{t.p2_d}</span></div></div>
          <div className="pillar"><TreePine size={20} /><div><strong>{t.p3_t}</strong><span>{t.p3_d}</span></div></div>
          <div className="pillar"><Award size={20} /><div><strong>{t.p4_t}</strong><span>{t.p4_d}</span></div></div>
        </div>
      </section>

      <section className="sec-block">
        <div className="container">
          <div className="sec-head">
            <span className="kicker">{t.bs_kicker}</span>
            <h2 className="sec-title">{t.bs_title}</h2>
            <p className="sec-sub">{t.bs_sub}</p>
          </div>
          <div className="products-grid">
            {bestsellers.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
          <div className="center-row">
            <Link to="/catalog" className="btn-gold lg">
              <span>{t.view_all_catalog} ({products.length})</span>
              <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      <section className="rates-panel-sec">
        <div className="container">
          <div className="rates-panel">
            <div>
              <span className="kicker">{t.rates_kicker}</span>
              <h3>{t.rates_title}</h3>
            </div>
            <div className="rates-mini-grid">
              <div><span>USD / UZS</span><strong>{Math.round(rates.usd_uzs).toLocaleString('ru-RU')}</strong></div>
              <div><span>Au 585 (14K)</span><strong>${Number(rates.au_585_usd).toFixed(1)}/g</strong></div>
              <div><span>Au 750 (18K)</span><strong>${Number(rates.au_750_usd).toFixed(1)}/g</strong></div>
              <div><span>Au 916 (22K)</span><strong>${Number(rates.au_916_usd).toFixed(1)}/g</strong></div>
              <div><span>Au 999 (24K)</span><strong>${Number(rates.au_999_usd).toFixed(1)}/g</strong></div>
              <div><span>Pt 950</span><strong>${Number(rates.pt_950_usd).toFixed(1)}/g</strong></div>
            </div>
            <button type="button" className="btn-outline" onClick={() => setRatesModalOpen(true)}>
              <Calculator size={15} />
              <span>{t.rates_open_calc}</span>
            </button>
          </div>
        </div>
      </section>

      <PanoramaShowcase />

      <section className="sec-block">
        <div className="container">
          <div className="sec-head">
            <span className="kicker">{t.scenes_kicker}</span>
            <h2 className="sec-title">{t.scenes_title}</h2>
          </div>
          <div className="editorial-grid">
            {editorialScenes.map((sc) => (
              <Link key={sc.id} to={`/collections/${sc.slug}`} className="editorial-card">
                <img src={assetUrl(sc.img)} alt={pick(sc, 'title')} loading="lazy" />
                <div className="editorial-shade" />
                <div className="editorial-copy">
                  <h3>{pick(sc, 'title')}</h3>
                  <p>{pick(sc, 'desc')}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="sec-block soft-bg">
        <div className="container">
          <div className="sec-head">
            <span className="kicker">{t.sets_kicker}</span>
            <h2 className="sec-title">{t.sets_title}</h2>
            <p className="sec-sub">{t.sets_sub}</p>
          </div>
          <div className="sets-grid">
            {CURATED_SETS.map((s) => {
              const items = s.product_ids.map((id) => products.find((p) => p.id === id)).filter(Boolean);
              const rawSum = items.reduce((sum, p) => sum + p.price_usd, 0);
              const setSum = Math.round(rawSum * 0.95);
              return (
                <div className="set-card" key={s.id} data-collection={s.slug}>
                  <div className="set-thumbs">
                    {items.map((it) => (
                      <Link key={it.id} to={`/product/${it.slug}`} className="set-thumb">
                        <img src={assetUrl(it.image_url)} alt={pick(it, 'name')} />
                      </Link>
                    ))}
                  </div>
                  <h3>{pick(s, 'title')}</h3>
                  <p>{pick(s, 'desc')}</p>
                  <div className="set-price">
                    <span className="price-old">{formatPrice(rawSum)}</span>
                    <strong>{formatPrice(setSum)}</strong>
                  </div>
                  <button type="button" className="btn-gold wide" onClick={() => handleAddSet(s)}>
                    {t.buy_set}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section
        className="finale-moss"
        style={{ backgroundImage: `url(${assetUrl('backgrounds/hero/forest-moss-finale.jpg')})` }}
      >
        <div className="finale-shade" />
        <div className="container finale-inner">
          <div className="finale-box">
            <span className="kicker">{t.finale_k}</span>
            <h2>{t.finale_t}</h2>
            <p>{t.finale_d}</p>
            <div className="finale-stat">
              <TreePine size={22} />
              <strong>{trees.length}</strong>
              <span>GPS-certified trees planted</span>
            </div>
            <Link to="/trees" className="btn-gold lg">{t.finale_btn}</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
