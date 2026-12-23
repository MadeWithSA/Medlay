import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import ProductCard from '../components/ProductCard.jsx';
import { assetUrl } from '../data/seedCatalog.js';
import { useStore } from '../context/StoreContext.jsx';
import { useLang } from '../i18n/index.jsx';

export default function CollectionPage() {
  const { slug } = useParams();
  const { collections, products } = useStore();
  const { t, pick } = useLang();

  const col = collections.find((c) => c.slug === slug) || collections[0];
  const items = products.filter((p) => p.collection_slug === col.slug);

  return (
    <div className="collection-page" data-collection={col.slug}>
      <section className="page-hero tall" style={{ backgroundImage: `url(${assetUrl(col.hero_image)})` }}>
        <div className="page-hero-shade" />
        <div className="container page-hero-inner">
          <Link to="/catalog" className="back-crumb"><ArrowLeft size={15} /> {t.back_catalog}</Link>
          <span className="kicker">MEDLAY Collection</span>
          <h1>{pick(col, 'name')}</h1>
          <p>{pick(col, 'subtitle')}</p>
        </div>
      </section>

      <section className="sec-block">
        <div className="container">
          <div className="products-grid">
            {items.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </div>
      </section>
    </div>
  );
}
