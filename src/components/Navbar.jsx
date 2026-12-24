import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Heart, ShoppingBag, Search, User, Sun, Moon } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useCurrency } from '../context/CurrencyContext.jsx';
import { useUI } from '../context/ToastContext.jsx';
import { useLang } from '../i18n/index.jsx';

export default function Navbar() {
  const [solid, setSolid] = useState(false);
  const { pathname } = useLocation();
  const { favorites, cartCount } = useStore();
  const { theme, toggle } = useTheme();
  const { currency, setCurrency, rates } = useCurrency();
  const { open } = useUI();
  const { t, lang, setLang } = useLang();

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`nav ${solid || pathname !== '/' ? 'solid' : ''}`}>
      <Link to="/" className="logo">MEDLAY</Link>
      <nav className="nav-links">
        <NavLink to="/" end>{t('home')}</NavLink>
        <NavLink to="/catalog">{t('catalog')}</NavLink>
        <NavLink to="/about">{t('about')}</NavLink>
      </nav>
      <div className="nav-tools">
        <button type="button" className="icon-btn" aria-label={t('search')} onClick={() => open('search')}><Search size={18} /></button>
        <select value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Language">
          {['ru', 'uz', 'en'].map((l) => <option key={l} value={l}>{l.toUpperCase()}</option>)}
        </select>
        <select value={currency} onChange={(e) => setCurrency(e.target.value)} aria-label="Currency">
          {['UZS', 'USD', 'AED'].map((c) => <option key={c}>{c}</option>)}
        </select>
        <button type="button" className="rate-chip num hide-md" onClick={() => open('rates')}>$ {Math.round(rates.UZS)}</button>
        <button type="button" className="icon-btn" aria-label={t('theme')} onClick={toggle}>{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button>
        <Link to="/cart" className="icon-btn hide-sm" aria-label={t('cart')}><ShoppingBag size={18} />{cartCount > 0 && <b>{cartCount}</b>}</Link>
        <Link to="/favorites" className="icon-btn hide-sm" aria-label={t('favorites')}><Heart size={18} />{favorites.length > 0 && <b>{favorites.length}</b>}</Link>
        <Link to="/profile" className="icon-btn hide-sm" aria-label={t('profile')}><User size={18} /></Link>
      </div>
    </header>
  );
}
