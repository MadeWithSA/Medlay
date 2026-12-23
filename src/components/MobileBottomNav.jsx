import { NavLink } from 'react-router-dom';
import { Grid3X3, Heart, Home, ShoppingBag, User } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { useLang } from '../i18n/index.jsx';

export default function MobileBottomNav() {
  const { t } = useLang();
  const { favorites, cartTotals } = useStore();

  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
      <NavLink to="/" end className="mbn-item">
        <Home size={19} />
        <span>{t.nav_home}</span>
      </NavLink>
      <NavLink to="/catalog" className="mbn-item">
        <Grid3X3 size={19} />
        <span>{t.nav_catalog}</span>
      </NavLink>
      <NavLink to="/favorites" className="mbn-item">
        <div className="mbn-icon-wrap">
          <Heart size={19} />
          {favorites.length > 0 && <i className="mbn-dot ruby">{favorites.length}</i>}
        </div>
        <span>{t.nav_favorites}</span>
      </NavLink>
      <NavLink to="/cart" className="mbn-item">
        <div className="mbn-icon-wrap">
          <ShoppingBag size={19} />
          {cartTotals.count > 0 && <i className="mbn-dot">{cartTotals.count}</i>}
        </div>
        <span>{t.nav_cart}</span>
      </NavLink>
      <NavLink to="/profile" className="mbn-item">
        <User size={19} />
        <span>{t.nav_profile}</span>
      </NavLink>
    </nav>
  );
}
