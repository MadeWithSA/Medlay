import { Link } from 'react-router-dom';
import { useLang } from '../i18n/index.jsx';

export default function NotFound() {
  const { t } = useLang();
  return (
    <section className="section center narrow">
      <h1>{t('not_found')}</h1>
      <Link className="btn btn-gold" to="/catalog">{t('catalog')}</Link>
    </section>
  );
}
