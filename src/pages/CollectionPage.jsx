import { Link, useParams, useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard.jsx';
import PanoramaShowcase from '../components/PanoramaShowcase.jsx';
import NotFound from '../components/NotFound.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { useWorld } from '../context/ThemeContext.jsx';
import { useLang } from '../i18n/index.jsx';
import { PANORAMAS } from '../data/seedCatalog.js';

export default function CollectionPage() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const { products, collections } = useStore();
  const { t, L } = useLang();
  const col = collections.find((c) => c.slug === slug);
  useWorld(col?.slug);
  if (!col) return <NotFound />;

  const all = products.filter((p) => p.collection === slug);
  const lines = [...new Set(all.map((p) => p.line))];
  const line = params.get('line');
  const list = line ? all.filter((p) => p.line === line) : all;

  return (
    <>
      <section className="page-hero tall" style={{ backgroundImage: `url(${col.bg})` }}>
        <h1>{col.name}</h1>
        <p>{L(col, 'tagline')}</p>
      </section>
      <section className="section">
        {lines.length > 1 && (
          <div className="tabs center">
            <Link className={!line ? 'on' : ''} to={`/collections/${slug}`}>{t('all')}</Link>
            {lines.map((l) => <Link key={l} className={line === l ? 'on' : ''} to={`/collections/${slug}?line=${encodeURIComponent(l)}`}>{l}</Link>)}
          </div>
        )}
        <div className="grid">{list.map((p) => <ProductCard key={p.id} product={p} />)}</div>
      </section>
      {PANORAMAS.some((p) => p.collection === slug) && (
        <>
          <h2 className="center">{t('panoramas')}</h2>
          <PanoramaShowcase key={slug} world={slug} />
        </>
      )}
    </>
  );
}
