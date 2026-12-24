import { Link } from 'react-router-dom';
import WorldTiles from '../components/WorldTiles.jsx';
import { useLang } from '../i18n/index.jsx';

export default function CatalogPage() {
  const { t } = useLang();
  return (
    <section className="section catalog-worlds">
      <h1 className="center rise">{t('choose_world')}</h1>
      <WorldTiles />
      <p className="center"><Link className="btn btn-ghost" to="/catalog/all">{t('all_jewelry')}</Link></p>
    </section>
  );
}
