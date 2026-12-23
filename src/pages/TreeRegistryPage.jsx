import { MapPin, TreePine } from 'lucide-react';
import { assetUrl } from '../data/seedCatalog.js';
import { useStore } from '../context/StoreContext.jsx';
import { useLang } from '../i18n/index.jsx';

export default function TreeRegistryPage() {
  const { trees } = useStore();
  const { t } = useLang();

  return (
    <div className="trees-page">
      <section className="page-hero" style={{ backgroundImage: `url(${assetUrl('backgrounds/hero/forest-moss-finale.jpg')})` }}>
        <div className="page-hero-shade" />
        <div className="container page-hero-inner">
          <span className="kicker">MEDLAY Forest Registry</span>
          <h1>{t.trees_title}</h1>
          <p>{t.trees_sub}</p>
        </div>
      </section>

      <section className="sec-block">
        <div className="container">
          <div className="trees-grid">
            {trees.map((tr) => (
              <div className="tree-cert-card" key={tr.id}>
                <TreePine size={28} className="gold" />
                <span className="kicker">#{tr.code}</span>
                <h3>{tr.species}</h3>
                <p><MapPin size={14} /> {tr.coords}</p>
                <div className="tc-foot">
                  <span>{tr.owner_name || 'Collector'}</span>
                  <span>{tr.planted_date}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
