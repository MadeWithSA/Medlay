import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Globe, Heart, Moon, Search, Shield, ShoppingBag, Sun, User } from 'lucide-react';
import { useCurrency } from '../context/CurrencyContext.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useLang } from '../i18n/index.jsx';
import TopRateTicker from './TopRateTicker.jsx';

export default function Navbar() {
  const { t, lang, setLang } = useLang();
  const { theme, toggleTheme } = useTheme();
  const { currency, setCurrency } = useCurrency();
  const { favorites, cartTotals, setSearchOpen } = useStore();
  const { pathname } = useLocation();
  const isHome = pathname === '/';

  const [scrolled, setScrolled] = useState(false);
  const [localeOpen, setLocaleOpen] = useState(false);
  const localeRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setLocaleOpen(false), [pathname]);

  useEffect(() => {
    const out = (e) => {
      if (localeRef.current && !localeRef.current.contains(e.target)) setLocaleOpen(false);
    };
    document.addEventListener('mousedown', out);
    return () => document.removeEventListener('mousedown', out);
  }, []);

  const solid = scrolled || !isHome;

  return (
    <div className={`site-header${solid ? ' solid' : ''}`}>
      <TopRateTicker />
      <header className="navbar">
        <div className="nav-left">
          <nav className="desktop-nav">
            <NavLink to="/" end className="nav-link">{t.nav_home}</NavLink>
            <NavLink to="/catalog" className="nav-link">{t.nav_catalog}</NavLink>
            <NavLink to="/trees" className="nav-link">{t.nav_trees}</NavLink>
          </nav>
        </div>

        <Link to="/" className="brand-wordmark">
          <svg viewBox="0 0 24 24" className="brand-gem" aria-hidden="true">
            <polygon points="12,2 21,9 12,22 3,9" strokeWidth="1.35" />
            <line x1="3" y1="9" x2="21" y2="9" strokeWidth="1.15" />
          </svg>
          <span>MEDLAY</span>
        </Link>

        <div className="nav-right">
          <button type="button" className="icon-btn" onClick={() => setSearchOpen(true)} aria-label="Search">
            <Search size={17} />
          </button>

          <button type="button" className="icon-btn" onClick={toggleTheme} aria-label="Theme">
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>

          <div className="locale-wrap" ref={localeRef}>
            <button type="button" className="locale-pill" onClick={() => setLocaleOpen((v) => !v)}>
              <Globe size={13} />
              <span>{lang} • {currency}</span>
            </button>
            {localeOpen && (
              <div className="locale-dropdown">
                <div className="locale-label">Language</div>
                <div className="locale-grid">
                  {['RU', 'UZ', 'EN'].map((code) => (
                    <button key={code} type="button" className={`locale-opt${lang === code ? ' active' : ''}`} onClick={() => setLang(code)}>
                      {code}
                    </button>
                  ))}
                </div>
                <div className="locale-label">Currency</div>
                <div className="locale-grid">
                  {['UZS', 'USD', 'AED'].map((c) => (
                    <button key={c} type="button" className={`locale-opt${currency === c ? ' active' : ''}`} onClick={() => setCurrency(c)}>
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <Link to="/favorites" className="icon-btn hide-xs" aria-label={t.nav_favorites}>
            <Heart size={17} />
            {favorites.length > 0 && <span className="nav-badge ruby">{favorites.length}</span>}
          </Link>

          <Link to="/cart" className="icon-btn" aria-label={t.nav_cart}>
            <ShoppingBag size={17} />
            {cartTotals.count > 0 && <span className="nav-badge">{cartTotals.count}</span>}
          </Link>

          <Link to="/profile" className="icon-btn hide-sm" aria-label={t.nav_profile}>
            <User size={17} />
          </Link>

          <Link to="/admin" className="icon-btn hide-sm" aria-label={t.nav_admin}>
            <Shield size={16} />
          </Link>
        </div>
      </header>
    </div>
  );
}
