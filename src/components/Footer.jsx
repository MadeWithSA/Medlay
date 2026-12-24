import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext.jsx';
import { useUI } from '../context/ToastContext.jsx';
import { useLang } from '../i18n/index.jsx';

export default function Footer() {
  const { collections } = useStore();
  const { open } = useUI();
  const { t } = useLang();
  return (
    <footer className="footer">
      <div>
        <div className="logo">MEDLAY</div>
        <p>{t('footer_text')}</p>
      </div>
      <div>
        {collections.map((c) => <Link key={c.slug} to={`/collections/${c.slug}`}>{c.name}</Link>)}
      </div>
      <div>
        <Link to="/catalog">{t('catalog')}</Link>
        <Link to="/about">{t('about')}</Link>
        <Link to="/profile">{t('profile')}</Link>
        <button type="button" onClick={() => open('concierge')}>{t('concierge')}</button>
      </div>
      {/* Незаметный вход в админ-панель */}
      <Link to="/admin" className="footer-admin" aria-label="Admin">© MEDLAY</Link>
    </footer>
  );
}
