import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Home, LayoutGrid, TreePine, Heart, ShoppingBag, User } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { useLang } from '../i18n/index.jsx';

export default function MobileBottomNav() {
  const { favorites, cartCount } = useStore();
  const { t } = useLang();
  const { pathname } = useLocation();
  const items = [['/', Home, 'home'], ['/catalog', LayoutGrid, 'catalog'], ['/about', TreePine, 'about_short'], ['/cart', ShoppingBag, 'cart', cartCount], ['/favorites', Heart, 'favorites', favorites.length], ['/profile', User, 'profile']];
  return (
    <nav className="bottom-nav glass">
      {items.map(([to, Icon, key, count]) => {
        const on = to === '/' ? pathname === '/' : pathname.startsWith(to);
        return (
          <NavLink key={to} to={to} end={to === '/'} className={on ? 'on' : ''}>
            {on && <motion.i className="nav-pill" layoutId="nav-pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
            <Icon size={19} />{count > 0 && <b key={count}>{count}</b>}<span>{t(key)}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
