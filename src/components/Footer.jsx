import { Link } from 'react-router-dom';
import { useCurrency } from '../context/CurrencyContext.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { useLang } from '../i18n/index.jsx';

export default function Footer() {
  const { t } = useLang();
  const { rates, setRatesModalOpen } = useCurrency();
  const { setConciergeOpen } = useStore();

  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <Link to="/" className="brand-wordmark sm">
            <svg viewBox="0 0 24 24" className="brand-gem" aria-hidden="true">
              <polygon points="12,2 21,9 12,22 3,9" strokeWidth="1.35" />
              <line x1="3" y1="9" x2="21" y2="9" strokeWidth="1.15" />
            </svg>
            <span>MEDLAY</span>
          </Link>
          <p className="footer-copy">
            Haute Joaillerie &amp; Lab-Grown Diamonds. Tashkent • Dubai Design District.
          </p>
          <button type="button" className="footer-rate-btn" onClick={() => setRatesModalOpen(true)}>
            USD {Math.round(rates.usd_uzs).toLocaleString('ru-RU')} UZS • Au 750 ${Number(rates.au_750_usd).toFixed(1)}/g
          </button>
        </div>

        <div>
          <h4>Collections</h4>
          <Link to="/collections/botanical">Botanical</Link>
          <Link to="/collections/mafia-noir">Mafia Noir</Link>
          <Link to="/collections/royal-baroque">Royal Baroque</Link>
          <Link to="/collections/midnight-glacier">Midnight Glacier</Link>
          <Link to="/collections/tropical">Tropical</Link>
        </div>

        <div>
          <h4>Client Care</h4>
          <Link to="/catalog">{t.nav_catalog}</Link>
          <Link to="/favorites">{t.nav_favorites}</Link>
          <Link to="/cart">{t.nav_cart}</Link>
          <Link to="/profile">{t.nav_profile}</Link>
          <Link to="/trees">{t.nav_trees}</Link>
          <Link to="/admin">{t.nav_admin}</Link>
        </div>

        <div>
          <h4>Concierge</h4>
          <p className="footer-copy">
            MEDLAY10 (−10%) • NOIR15 (−15%). Set privilege −5% on 2+ items from one collection.
          </p>
          <button type="button" className="btn-gold sm" onClick={() => setConciergeOpen(true)}>
            {t.concierge_btn}
          </button>
        </div>
      </div>

      <div className="container footer-bottom">
        <span>© 2026 MEDLAY Haute Joaillerie. All rights reserved.</span>
        <span>18K Recycled Gold • Platinum 950 • IGI/GIA Certified</span>
      </div>
    </footer>
  );
}
