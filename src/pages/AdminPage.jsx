import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Eye, EyeOff, LayoutDashboard, Gem, Film, Map, TrendingUp,
  ShoppingBag, Tag, LogOut, ShieldCheck, Lock, ExternalLink,
  Database, CheckCircle2, AlertTriangle, RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { supabase, supabaseConfigError } from '../lib/supabase.js';
import { useStore } from '../context/StoreContext.jsx';
import { useUI } from '../context/ToastContext.jsx';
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

function SupabaseAdminAuth() {
  const { user, isAdmin, loading, profileError, signIn, signUp, signOut, refreshProfile } = useAuth();
  const { toast } = useUI();
  const [mode, setMode] = useState('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');

  if (!supabase || isAdmin) return null;

  if (user && loading) {
    return (
      <div className="glass admin-db-card">
        <p className="muted" style={{ margin: 0 }}>Проверка прав администратора в Supabase…</p>
      </div>
    );
  }

  if (user && !isAdmin) {
    const sql = `update public.profiles set role = 'admin' where id = (select id from auth.users where email = '${user.email}');`;
    const copySql = async () => {
      try {
        await navigator.clipboard.writeText(sql);
        toast('SQL скопирован');
      } catch {
        toast('Не удалось скопировать');
      }
    };
    return (
      <div className="glass admin-db-card">
        <div className="row between" style={{ marginBottom: 8 }}>
          <b className="row" style={{ gap: 8 }}><AlertTriangle size={17} style={{ color: '#d49844' }} /> Нужна роль admin для {user.email}</b>
          <div className="row">
            <button type="button" className="btn btn-ghost btn-sm" onClick={refreshProfile}>
              <RefreshCw size={13} /> Проверить снова
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={signOut}>Выйти из Supabase</button>
          </div>
        </div>
        {profileError && <p className="note error-note">{profileError}</p>}
        <p className="muted small" style={{ margin: '0 0 8px' }}>
          Выполните эту команду один раз в <b>Supabase → SQL Editor</b>, затем нажмите «Проверить снова»:
        </p>
        <div className="admin-sql-row">
          <code>{sql}</code>
          <button type="button" className="btn btn-gold btn-sm" onClick={copySql}>Копировать SQL</button>
        </div>
      </div>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    setInfo('');
    try {
      if (mode === 'in') {
        await signIn(email, password);
        toast('Вход в Supabase выполнен');
      } else {
        const needsEmail = await signUp(email, password, fullName);
        if (needsEmail) {
          setInfo('Проверьте почту и подтвердите регистрацию, затем войдите здесь.');
        } else {
          toast('Аккаунт создан');
        }
      }
    } catch (error) {
      setErr(error?.message || 'Ошибка авторизации');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="glass admin-db-card">
      <div className="row between" style={{ marginBottom: 10 }}>
        <b className="row" style={{ gap: 8 }}>
          <AlertTriangle size={17} style={{ color: '#d49844' }} />
          Войдите в Supabase, чтобы сохранять изменения для всех
        </b>
        <div className="admin-inline-tabs">
          <button type="button" className={mode === 'in' ? 'on' : ''} onClick={() => { setMode('in'); setErr(''); setInfo(''); }}>Вход</button>
          <button type="button" className={mode === 'up' ? 'on' : ''} onClick={() => { setMode('up'); setErr(''); setInfo(''); }}>Регистрация</button>
        </div>
      </div>
      <form className="admin-db-form" onSubmit={submit}>
        {mode === 'up' && (
          <input type="text" placeholder="Имя" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
        )}
        <input type="email" placeholder="Email аккаунта Supabase" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        <input type="password" placeholder="Пароль (мин. 6 символов)" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} required autoComplete={mode === 'in' ? 'current-password' : 'new-password'} />
        <button type="submit" className="btn btn-gold btn-sm" disabled={busy}>
          {busy ? 'Подождите…' : mode === 'in' ? 'Войти в Supabase' : 'Создать аккаунт'}
        </button>
      </form>
      {err && <p className="note error-note" style={{ margin: '10px 0 0' }}>{err}</p>}
      {info && <p className="note" style={{ margin: '10px 0 0' }}>{info}</p>}
    </div>
  );
}

function Gate({ children }) {
  const { user, isAdmin } = useAuth();
  const [ok, setOk] = useState(readSession);
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');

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

  return children({
    user,
    isAdmin,
    logout: () => {
      writeSession(false);
      setOk(false);
      setLogin('');
      setPassword('');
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
        : { cls: 'ok', text: 'Supabase подключён' };

  return (
    <Gate>
      {({ isAdmin, logout }) => (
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

            {supabase && isAdmin && (
              <p className="muted small" style={{ margin: '0 0 14px' }}>
                ✓ Вы авторизованы как администратор Supabase — все изменения сохраняются в базу и сразу видны всем посетителям.
              </p>
            )}

            <SupabaseAdminAuth />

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
