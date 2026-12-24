import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { useCurrency } from '../context/CurrencyContext.jsx';
import { useWorld } from '../context/ThemeContext.jsx';
import { useLang } from '../i18n/index.jsx';
import { GALLERY } from '../data/seedCatalog.js';
import { ALLOYS, fromPrice, purityLabel } from '../lib/rates.js';

const TYPES = ['ring', 'earrings', 'necklace', 'brooch', 'bracelet', 'cufflinks', 'art'];
const STONES = ['diamond', 'ruby', 'sapphire', 'emerald', 'onyx', 'aquamarine'];

export default function AllJewelryPage() {
  const [params, setParams] = useSearchParams();
  const [zoom, setZoom] = useState(null);
  const { products, collections } = useStore();
  const { rates, money } = useCurrency();
  const { t, L } = useLang();

  const get = (k) => params.get(k) || '';
  const set = (k, v) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v); else next.delete(k);
    setParams(next, { replace: true });
  };

  const col = collections.find((c) => c.slug === get('collection'));
  useWorld(col?.slug);
  const tab = get('tab') || 'products';
  const max = Math.ceil(Math.max(1000, ...products.map((p) => fromPrice(p, rates))) / 500) * 500;
  const limit = Math.min(max, Number(get('price')) || max);

  const list = products.filter((p) =>
    (!col || p.collection === col.slug) &&
    (!get('type') || p.type === get('type')) &&
    (!get('purity') || ALLOYS[p.alloy].purity === get('purity')) &&
    (!get('stone') || p.stones.includes(get('stone'))) &&
    fromPrice(p, rates) <= limit
  );
  const sort = get('sort');
  if (sort === 'asc') list.sort((a, b) => fromPrice(a, rates) - fromPrice(b, rates));
  if (sort === 'desc') list.sort((a, b) => fromPrice(b, rates) - fromPrice(a, rates));
  if (sort === 'name') list.sort((a, b) => L(a, 'name').localeCompare(L(b, 'name')));

  const select = (key, label, options) => (
    <label>{label}
      <select value={get(key)} onChange={(e) => set(key, e.target.value)}>
        <option value="">{t('all')}</option>
        {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
      </select>
    </label>
  );

  return (
    <>
      <section className="page-hero" style={{ backgroundImage: `url(${col?.bg || '/assets/backgrounds/hero/hero-canopy.jpg'})` }}>
        <h1>{col?.name || t('catalog')}</h1>
        {col && <p>{L(col, 'tagline')}</p>}
      </section>
      <section className="section">
        <div className="tabs center">
          <button type="button" className={tab === 'products' ? 'on' : ''} onClick={() => set('tab', '')}>{t('tab_products')}</button>
          <button type="button" className={tab === 'gallery' ? 'on' : ''} onClick={() => set('tab', 'gallery')}>{t('tab_gallery')} ({GALLERY.length})</button>
        </div>

        {tab === 'gallery' ? (
          <div className="gallery">
            {GALLERY.map((g) => (
              <figure key={g.image}>
                <button type="button" onClick={() => setZoom(g.image)}><img src={g.image} alt={g.title} loading="lazy" /></button>
                <figcaption><span>{g.title}</span><Link to={`/catalog/all?collection=${g.collection}`}>{t('to_jewelry')} →</Link></figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <>
            <div className="filters glass">
              {select('collection', t('collection'), collections.map((c) => [c.slug, c.name]))}
              {select('type', t('type'), TYPES.map((v) => [v, t(v)]))}
              {select('purity', t('alloy'), ['585', '750', 'pt950'].map((v) => [v, purityLabel(v)]))}
              {select('stone', t('stones'), STONES.map((v) => [v, t(v)]))}
              <label>{t('price_to')}: <b className="num">{money(limit)}</b>
                <input type="range" min="100" max={max} step="100" value={limit} onChange={(e) => set('price', e.target.value)} />
              </label>
              <label>{t('sort')}
                <select value={sort} onChange={(e) => set('sort', e.target.value)}>
                  <option value="">{t('sort_featured')}</option>
                  <option value="asc">{t('sort_asc')}</option>
                  <option value="desc">{t('sort_desc')}</option>
                  <option value="name">{t('sort_name')}</option>
                </select>
              </label>
            </div>
            <p className="muted num">{t('found')}: {list.length} <button type="button" className="link" onClick={() => setParams({})}>{t('reset')}</button></p>
            {list.length ? <div className="grid">{list.map((p) => <ProductCard key={p.id} product={p} />)}</div> : <p className="empty">{t('empty')}</p>}
          </>
        )}
      </section>
      {zoom && (
        <button type="button" className="lightbox" onClick={() => setZoom(null)} aria-label={t('close')}><img src={zoom} alt="" /></button>
      )}
    </>
  );
}
