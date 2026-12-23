import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { RotateCcw, Search } from 'lucide-react';
import ProductCard from '../components/ProductCard.jsx';
import { PIECE_TYPES, SCENE_GALLERY, STONE_FILTERS, assetUrl } from '../data/seedCatalog.js';
import { useStore } from '../context/StoreContext.jsx';
import { useLang } from '../i18n/index.jsx';

export default function CatalogPage() {
  const { collections, products } = useStore();
  const { t, lang, pick } = useLang();
  const [params, setParams] = useSearchParams();

  const [tab, setTab] = useState('items');
  const activeCol = params.get('collection') || 'all';
  const [typeFilter, setTypeFilter] = useState('all');
  const [stoneFilter, setStoneFilter] = useState('all');
  const [purityFilter, setPurityFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('featured');

  const setCol = (slug) => {
    const next = new URLSearchParams(params);
    if (slug === 'all') next.delete('collection');
    else next.set('collection', slug);
    setParams(next);
  };

  const heroBg =
    activeCol === 'mafia-noir' ? 'backgrounds/panoramas/mafia-noir-panorama.jpg'
      : activeCol === 'royal-baroque' ? 'backgrounds/panoramas/royal-baroque-panorama.jpg'
        : activeCol === 'midnight-glacier' ? 'backgrounds/panoramas/midnight-glacier-panorama.jpg'
          : activeCol === 'tropical' ? 'backgrounds/scenes/scene-be-free.jpg'
            : activeCol === 'botanical' ? 'backgrounds/scenes/scene-kohana.jpg'
              : 'backgrounds/panoramas/mafia-noir-panorama.jpg';

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = products.filter((p) => {
      if (activeCol !== 'all' && p.collection_slug !== activeCol) return false;
      if (typeFilter !== 'all' && p.type !== typeFilter) return false;
      if (stoneFilter !== 'all' && !(p.stones || []).includes(stoneFilter)) return false;
      if (purityFilter !== 'all' && !String(p.purity).includes(purityFilter)) return false;
      if (q) {
        const hay = `${p.name_ru} ${p.name_uz} ${p.name_en} ${p.col_name} ${p.specs} ${(p.tags || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sort === 'asc') list = [...list].sort((a, b) => a.price_usd - b.price_usd);
    else if (sort === 'desc') list = [...list].sort((a, b) => b.price_usd - a.price_usd);
    else if (sort === 'weight') list = [...list].sort((a, b) => (b.weight_g || 0) - (a.weight_g || 0));
    else list = [...list].sort((a, b) => Number(Boolean(b.bestseller)) - Number(Boolean(a.bestseller)));
    return list;
  }, [products, activeCol, typeFilter, stoneFilter, purityFilter, query, sort]);

  const reset = () => {
    setCol('all');
    setTypeFilter('all');
    setStoneFilter('all');
    setPurityFilter('all');
    setQuery('');
    setSort('featured');
  };

  return (
    <div className="catalog-page" data-collection={activeCol === 'all' ? 'mafia-noir' : activeCol}>
      <section className="page-hero" style={{ backgroundImage: `url(${assetUrl(heroBg)})` }}>
        <div className="page-hero-shade" />
        <div className="container page-hero-inner">
          <span className="kicker">{t.catalog_kicker}</span>
          <h1>{t.catalog_title}</h1>
          <div className="hero-tabs">
            <button type="button" className={`pill-btn${tab === 'items' ? ' active' : ''}`} onClick={() => setTab('items')}>
              {t.catalog_tab_items} ({products.length})
            </button>
            <button type="button" className={`pill-btn${tab === 'scenes' ? ' active' : ''}`} onClick={() => setTab('scenes')}>
              {t.catalog_tab_scenes} ({SCENE_GALLERY.length})
            </button>
          </div>
        </div>
      </section>

      <section className="sec-block">
        <div className="container">
          {tab === 'items' ? (
            <>
              <div className="filter-toolbar">
                <div className="search-field">
                  <Search size={16} />
                  <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.search_ph} />
                </div>
                <select value={stoneFilter} onChange={(e) => setStoneFilter(e.target.value)}>
                  {STONE_FILTERS.map((s) => (
                    <option key={s} value={s}>{s === 'all' ? `${t.filter_stone}: All` : s}</option>
                  ))}
                </select>
                <select value={purityFilter} onChange={(e) => setPurityFilter(e.target.value)}>
                  <option value="all">{t.filter_purity}: All</option>
                  <option value="750">750 (18K)</option>
                  <option value="585">585 (14K)</option>
                  <option value="950">Pt 950</option>
                </select>
                <select value={sort} onChange={(e) => setSort(e.target.value)}>
                  <option value="featured">{t.sort_featured}</option>
                  <option value="asc">{t.sort_asc}</option>
                  <option value="desc">{t.sort_desc}</option>
                  <option value="weight">{t.sort_weight}</option>
                </select>
              </div>

              <div className="pill-row">
                <button type="button" className={`pill-btn sm${activeCol === 'all' ? ' active' : ''}`} onClick={() => setCol('all')}>
                  All ({products.length})
                </button>
                {collections.map((c) => {
                  const cnt = products.filter((p) => p.collection_slug === c.slug).length;
                  return (
                    <button key={c.slug} type="button" className={`pill-btn sm${activeCol === c.slug ? ' active' : ''}`} onClick={() => setCol(c.slug)}>
                      {pick(c, 'name')} ({cnt})
                    </button>
                  );
                })}
              </div>

              <div className="pill-row">
                {PIECE_TYPES.map((tp) => (
                  <button key={tp.key} type="button" className={`pill-btn xs${typeFilter === tp.key ? ' active' : ''}`} onClick={() => setTypeFilter(tp.key)}>
                    {tp[lang.toLowerCase()] || tp.ru}
                  </button>
                ))}
              </div>

              <div className="meta-row">
                <span>{t.found(filtered.length)}</span>
                <button type="button" className="text-link-btn" onClick={reset}>
                  <RotateCcw size={13} />
                  <span>{t.reset_filters}</span>
                </button>
              </div>

              {filtered.length === 0 ? (
                <div className="empty-box">
                  <p>{t.empty_res}</p>
                  <button type="button" className="btn-gold" onClick={reset}>{t.reset_filters}</button>
                </div>
              ) : (
                <div className="products-grid">
                  {filtered.map((p) => <ProductCard key={p.id} product={p} />)}
                </div>
              )}
            </>
          ) : (
            <div className="scenes-gallery-grid">
              {SCENE_GALLERY.map((sc) => (
                <Link key={sc.id} to={`/collections/${sc.slug}`} className="scene-gallery-card">
                  <img src={assetUrl(sc.img)} alt={pick(sc, 'title')} loading="lazy" />
                  <div className="sg-copy">
                    <span className="kicker">{sc.slug.replace('-', ' ')}</span>
                    <h3>{pick(sc, 'title')}</h3>
                    <p>{pick(sc, 'desc')}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
