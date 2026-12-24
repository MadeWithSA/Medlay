import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { isDemo } from '../lib/supabase.js';
import Dashboard from '../components/admin/Dashboard.jsx';
import ProductsAdmin from '../components/admin/ProductsAdmin.jsx';
import VideosAdmin from '../components/admin/VideosAdmin.jsx';
import HotspotsAdmin from '../components/admin/HotspotsAdmin.jsx';
import RatesAdmin from '../components/admin/RatesAdmin.jsx';
import OrdersAdmin from '../components/admin/OrdersAdmin.jsx';
import PromosAdmin from '../components/admin/PromosAdmin.jsx';

const TABS = [
  ['Дашборд', Dashboard], ['Украшения', ProductsAdmin], ['Видео', VideosAdmin], ['Панорамы', HotspotsAdmin],
  ['Курсы', RatesAdmin], ['Заказы и деревья', OrdersAdmin], ['Промокоды и заявки', PromosAdmin],
];
const PIN = import.meta.env.VITE_ADMIN_PIN;

function Gate({ children }) {
  const { user, isAdmin, loading } = useAuth();
  const [ok, setOk] = useState(() => { try { return sessionStorage.getItem('medlay.pin') === '1'; } catch { return false; } });
  const [wrong, setWrong] = useState(false);
  const stop = (title, text) => <section className="section center narrow"><h1>{title}</h1><p className="muted">{text}</p><Link className="btn btn-gold" to="/profile">Профиль</Link></section>;

  if (!isDemo) {
    if (user && loading) return <section className="section center">…</section>;
    if (!user) return stop('Вход для администратора', 'Войдите в аккаунт в разделе «Профиль».');
    if (!isAdmin) return stop('Нет доступа', 'У этого аккаунта нет роли admin.');
  } else if (!PIN) {
    return stop('Админка выключена', 'Задайте VITE_ADMIN_PIN в .env.local и перезапустите сервер.');
  }
  if (PIN && !ok) {
    const submit = (e) => {
      e.preventDefault();
      if (new FormData(e.currentTarget).get('pin') === PIN) {
        try { sessionStorage.setItem('medlay.pin', '1'); } catch { /* приватный режим */ }
        setOk(true);
      } else setWrong(true);
    };
    return (
      <form className="section form narrow" onSubmit={submit}>
        <h1>PIN</h1>
        <input name="pin" type="password" autoFocus required />
        {wrong && <p className="note">Неверный PIN</p>}
        <button className="btn btn-gold">Войти</button>
      </form>
    );
  }
  return children;
}

export default function AdminPage() {
  const [tab, setTab] = useState(0);
  const Panel = TABS[tab][1];
  return (
    <Gate>
      <section className="section admin">
        <h1>MEDLAY Admin</h1>
        {isDemo && <p className="note">Демо-режим: изменения видны только в этом браузере. Для всех посетителей подключите Supabase.</p>}
        <div className="tabs">{TABS.map(([name], i) => <button type="button" key={name} className={i === tab ? 'on' : ''} onClick={() => setTab(i)}>{name}</button>)}</div>
        <Panel />
      </section>
    </Gate>
  );
}
