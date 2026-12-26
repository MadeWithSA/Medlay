import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Eye, EyeOff, LayoutDashboard, Gem, Film, Map, TrendingUp,
  ShoppingBag, Tag, LogOut, ShieldCheck, Lock, ExternalLink,
  Database, CheckCircle2, RefreshCw,
} from 'lucide-react';
import {
  supabase, supabaseConfigError, adminLogin, adminVerify, adminLogout, getAdminToken,
} from '../lib/supabase.js';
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

function Gate({ children }) {
  const [checking, setChecking] = useState(() => !!getAdminToken());
  const [ok, setOk] = useState(false);
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    if (!getAdminToken()) {
      setChecking(false);
      return undefined;
    }
    adminVerify().then((valid) => {
      if (!active) return;
      setOk(valid);
      setChecking(false);
    });
    return () => { active = false; };
  }, []);

  if (checking) {
    return (
      <section className="section admin-gate-wrap">
        <div className="admin-gate glass">
          <p className="muted" style={{ margin: 0 }}>Проверка сессии…</p>
        </div>
      </section>
    );
  }

  if (!ok) {
    const submit = async (e) => {
      e.preventDefault();
      setBusy(true);
      setError('');
      try {
        await adminLogin(login, password);
        setOk(true);
      } catch (err) {
        setError(err?.message || 'Неверный логин или пароль');
      } finally {
        setBusy(false);
      }
    };
    return (
      <section className="section admin-gate-wrap">
        <form className="admin-gate glass" onSubmit={submit}>
          <div className="admin-gate-badge"><Lock size={24} /></div>
          <h1>MEDLAY Admin</h1>
          <p className="muted center">Введите логин и пароль для управления магазином</p>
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
            <button type="submit" className="btn btn-gold" disabled={busy}>
              {busy ? 'Вход…' : 'Войти в панель'}
            </button>
          </div>
          <Link to="/" className="muted small center" style={{ display: 'block', marginTop: 14 }}>← Вернуться на сайт</Link>
        </form>
      </section>
    );
  }

  return children({
    logout: async () => {
      setOk(false);
      setLogin('');
      setPassword('');
      setError('');
      await adminLogout();
    },
  });
}

export default function AdminPage() {
  const [tab, setTab] = useState(0);
  const { products, videos, dbStatus, dbError, refreshCatalog } = useStore();
  const [activeTitle, ActiveIcon, Panel] = TABS[tab];

  const statusMeta = !supabase
    ? { cls: 'warn', text: supabaseConfigError ? `Ошибка .env: ${supabaseConfigError}` : 'Демо-режим (локально)' }
    : dbStatus === 'error'
      ? { cls: 'err', text: `Ошибка Supabase: ${dbError}` }
      : dbStatus === 'connecting'
        ? { cls: 'warn', text: 'Подключение к Supabase…' }
        : { cls: 'ok', text: 'Supabase · изменения видны всем' };

  return (
    <Gate>
      {({ logout }) => (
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
              <div className="row">
                <span className={`db-badge ${statusMeta.cls}`}>
                  {statusMeta.cls === 'ok' ? <CheckCircle2 size={13} /> : <Database size={13} />}
                  {statusMeta.text}
                </span>
                {supabase && (
                  <button type="button" className="icon-btn" aria-label="Обновить данные" title="Обновить из Supabase" onClick={refreshCatalog}>
                    <RefreshCw size={15} />
                  </button>
                )}
              </div>
            </header>

            {!supabase && (
              <p className="note" style={{ marginBottom: 18 }}>
                Демо-режим: изменения видны в этом браузере. Задайте VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY для общей базы.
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
