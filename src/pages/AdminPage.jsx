import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Eye, EyeOff, LayoutDashboard, Gem, Film, Map, TrendingUp,
  ShoppingBag, Tag, LogOut, ShieldCheck, Lock, ExternalLink,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { isDemo } from '../lib/supabase.js';
import { useStore } from '../context/StoreContext.jsx';
import Dashboard from '../components/admin/Dashboard.jsx';
import ProductsAdmin from '../components/admin/ProductsAdmin.jsx';
import VideosAdmin from '../components/admin/VideosAdmin.jsx';
import HotspotsAdmin from '../components/admin/HotspotsAdmin.jsx';
import RatesAdmin from '../components/admin/RatesAdmin.jsx';
import OrdersAdmin from '../components/admin/OrdersAdmin.jsx';
import PromosAdmin from '../components/admin/PromosAdmin.jsx';

const TABS = [
  ['Дашборд', LayoutDashboard, Dashboard],
  ['Украшения', Gem, ProductsAdmin],
  ['Видео', Film, VideosAdmin],
  ['Панорамы', Map, HotspotsAdmin],
  ['Курсы', TrendingUp, RatesAdmin],
  ['Заказы и деревья', ShoppingBag, OrdersAdmin],
  ['Промокоды и заявки', Tag, PromosAdmin],
];

const ADMIN_LOGIN = 'salom';
const ADMIN_PASS = '0000';
const SESSION_KEY = 'medlay.admin_session';

function readSession() {
  try { return sessionStorage.getItem(SESSION_KEY) === '1'; } catch { return false; }
}
function writeSession(on) {
  try {
    if (on) sessionStorage.setItem(SESSION_KEY, '1');
    else sessionStorage.removeItem(SESSION_KEY);
  } catch { /* приватный режим */ }
}

function Gate({ children }) {
  const { user, isAdmin, loading } = useAuth();
  const [ok, setOk] = useState(readSession);
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');

  if (!isDemo) {
    if (user && loading) return <section className="section center">…</section>;
    if (!user) {
      return (
        <section className="section center narrow">
          <h1>Вход для администратора</h1>
          <p className="muted">Войдите в аккаунт в разделе «Профиль».</p>
          <Link className="btn btn-gold" to="/profile">Профиль</Link>
        </section>
      );
    }
    if (!isAdmin) {
      return (
        <section className="section center narrow">
          <h1>Нет доступа</h1>
          <p className="muted">У этого аккаунта нет роли admin.</p>
          <Link className="btn btn-gold" to="/profile">Профиль</Link>
        </section>
      );
    }
  }

  if (!ok) {
    const submit = (e) => {
      e.preventDefault();
      if (login.trim().toLowerCase() === ADMIN_LOGIN && password === ADMIN_PASS) {
        writeSession(true);
        setError('');
        setOk(true);
      } else {
        setError('Неверный логин или пароль');
      }
    };
    return (
      <section className="section admin-gate-wrap">
        <form className="admin-gate glass" onSubmit={submit}>
          <div className="admin-gate-badge"><Lock size={24} /></div>
          <h1>MEDLAY Admin</h1>
          <p className="muted center">Введите логин и пароль для доступа к панели управления</p>
          <div className="form">
            <label>
              Логин
              <input
                name="login"
                type="text"
                autoComplete="username"
                autoFocus
                required
                placeholder="salom"
                value={login}
                onChange={(e) => { setLogin(e.target.value); setError(''); }}
              />
            </label>
            <label>
              Пароль
              <div className="pass-field">
                <input
                  name="password"
                  type={showPass ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  placeholder="••••"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(''); }}
                />
                <button
                  type="button"
                  className="icon-btn pass-toggle"
                  aria-label={showPass ? 'Скрыть пароль' : 'Показать пароль'}
                  onClick={() => setShowPass((v) => !v)}
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>
            {error && <p className="note error-note">{error}</p>}
            <button type="submit" className="btn btn-gold">Войти в панель</button>
          </div>
          <Link to="/" className="muted small center" style={{ display: 'block', marginTop: 14 }}>← Вернуться на сайт</Link>
        </form>
      </section>
    );
  }

  return children(() => {
    writeSession(false);
    setOk(false);
    setLogin('');
    setPassword('');
  });
}

export default function AdminPage() {
  const [tab, setTab] = useState(0);
  const { products, videos } = useStore();
  const [activeTitle, ActiveIcon, Panel] = TABS[tab];

  return (
    <Gate>
      {(logout) => (
        <section className="section admin-shell">
          <aside className="admin-sidebar glass" aria-label="Навигация админ-панели">
            <div className="admin-side-head">
              <div className="admin-logo-mark"><ShieldCheck size={20} /></div>
              <div>
                <div className="admin-side-brand">MEDLAY</div>
                <div className="muted small">Admin Panel</div>
              </div>
            </div>

            <nav className="admin-side-nav">
              {TABS.map(([name, Icon], i) => (
                <button
                  type="button"
                  key={name}
                  className={`admin-tab ${i === tab ? 'on' : ''}`}
                  onClick={() => setTab(i)}
                >
                  <Icon size={17} />
                  <span>{name}</span>
                </button>
              ))}
            </nav>

            <div className="admin-side-meta">
              <span className="muted small">{products.length} украшений</span>
              <span className="muted small">{videos.filter((v) => v.active).length} активных видео</span>
            </div>

            <div className="admin-side-foot">
              <Link to="/" className="admin-side-action">
                <ExternalLink size={15} />
                <span>Открыть сайт</span>
              </Link>
              <button type="button" className="admin-side-action danger" onClick={logout}>
                <LogOut size={15} />
                <span>Выйти</span>
              </button>
            </div>
          </aside>

          <div className="admin-main">
            <header className="admin-main-head glass">
              <div className="row">
                <ActiveIcon size={22} className="admin-main-ico" />
                <h1 className="admin-title">{activeTitle}</h1>
              </div>
              {isDemo && (
                <span className="muted-badge">Демо-режим (браузер)</span>
              )}
            </header>

            {isDemo && (
              <p className="note" style={{ marginBottom: 18 }}>
                Демо-режим: изменения видны в этом браузере. Для синхронизации между всеми посетителями подключите Supabase.
              </p>
            )}

            <div className="admin-body">
              <Panel />
            </div>
          </div>
        </section>
      )}
    </Gate>
  );
}
