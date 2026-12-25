import { Link } from 'react-router-dom';
import { Phone, Send, Shield } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { useUI } from '../context/ToastContext.jsx';
import { useLang } from '../i18n/index.jsx';

export default function Footer() {
  const { collections, contact } = useStore();
  const { open } = useUI();
  const { t } = useLang();
  const tgHandle = (contact?.telegram || '').replace(/^@/, '');

  return (
    <footer className="footer">
      <div>
        <div className="logo">MEDLAY</div>
        <p>{t('footer_text')}</p>
        {(contact?.phone || tgHandle) && (
          <div className="footer-contacts">
            {contact.phone && (
              <a href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`} className="footer-contact-link">
                <Phone size={13} /> {contact.phone}
              </a>
            )}
            {tgHandle && (
              <a href={`https://t.me/${tgHandle}`} target="_blank" rel="noreferrer" className="footer-contact-link">
                <Send size={13} /> @{tgHandle}
              </a>
            )}
          </div>
        )}
      </div>
      <div>
        {collections.map((c) => <Link key={c.slug} to={`/collections/${c.slug}`}>{c.name}</Link>)}
      </div>
      <div>
        <Link to="/catalog">{t('catalog')}</Link>
        <Link to="/about">{t('about')}</Link>
        <Link to="/profile">{t('profile')}</Link>
        <button type="button" onClick={() => open('concierge')}>{t('concierge')}</button>
        <Link to="/admin" className="footer-admin-btn">
          <Shield size={14} /> {t('admin')}
        </Link>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} MEDLAY</span>
      </div>
    </footer>
  );
}
