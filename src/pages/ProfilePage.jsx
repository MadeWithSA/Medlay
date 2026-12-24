import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCurrency } from '../context/CurrencyContext.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { useUI } from '../context/ToastContext.jsx';
import { useLang } from '../i18n/index.jsx';
import { supabase, store } from '../lib/supabase.js';
import { formatMoney, ALLOYS } from '../lib/rates.js';
import { Img } from '../components/ProductCard.jsx';
import CertificateCard from '../components/CertificateCard.jsx';
import { FavoritesList } from './FavoritesPage.jsx';

const STEPS = ['new', 'confirmed', 'workshop', 'shipping', 'delivered'];
const TIERS = [['Pearl', 0], ['Champagne', 5000], ['Diamond Private', 20000]];

function AuthForm() {
  const { signIn, signUp } = useAuth();
  const { toast } = useUI();
  const { t } = useLang();
  const [mode, setMode] = useState('sign_in');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    try {
      if (mode === 'sign_in') await signIn(f.email, f.password);
      else if (await signUp(f.email, f.password, f.name)) toast(t('check_mail'));
    } catch (err) { toast(`${t('error')}: ${err.message}`); }
    setBusy(false);
  };
  return (
    <form className="form glass auth" onSubmit={submit}>
      <div className="tabs center">
        {['sign_in', 'sign_up'].map((m) => <button type="button" key={m} className={mode === m ? 'on' : ''} onClick={() => setMode(m)}>{t(m)}</button>)}
      </div>
      {mode === 'sign_up' && <label>{t('name')}<input name="name" required /></label>}
      <label>{t('email')}<input name="email" type="email" required autoComplete="email" /></label>
      <label>{t('password')}<input name="password" type="password" required minLength={6} autoComplete={mode === 'sign_in' ? 'current-password' : 'new-password'} /></label>
      <button className="btn btn-gold" disabled={busy}>{t(mode)}</button>
    </form>
  );
}

function useMyRecords(user) {
  const [state, setState] = useState(() => (supabase ? { orders: [], certs: [] } : { orders: store.get('orders', []), certs: store.get('certificates', []) }));
  const load = useCallback(async () => {
    if (!supabase || !user) { if (supabase) setState({ orders: [], certs: [] }); return; }
    const [o, c] = await Promise.all([
      supabase.from('orders').select('*, order_items(*)').eq('user_id', user.id).order('created_at', { ascending: false }),
      supabase.from('tree_certificates').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
    ]);
    setState({ orders: o.data || [], certs: c.data || [] });
  }, [user]);
  useEffect(() => {
    load();
    if (!supabase || !user) return undefined;
    const ch = supabase.channel('my-orders')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `user_id=eq.${user.id}` }, load)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [load, user]);
  return state;
}

function Orders({ orders }) {
  const { rates } = useCurrency();
  const { byId } = useStore();
  const { t, L, lang } = useLang();
  if (!orders.length) return <p className="muted center">{t('no_orders')}</p>;
  return orders.map((o) => (
    <article key={o.id} className="order glass">
      <div className="row between">
        <b className="num">{o.number}</b>
        <span className="muted">{new Date(o.created_at).toLocaleDateString(lang === 'en' ? 'en-GB' : lang === 'uz' ? 'uz-UZ' : 'ru-RU')}</span>
        {/* сумма фиксируется по курсу на момент покупки */}
        <b className="num">{formatMoney(o.total_usd, o.currency, { ...rates, [o.currency]: Number(o.fx_rate) || rates[o.currency] })}</b>
      </div>
      {o.status === 'cancelled' ? <p>{t('st_cancelled')}</p> : (
        <ol className="tracker">{STEPS.map((s, i) => <li key={s} className={i <= STEPS.indexOf(o.status) ? 'on' : ''}>{t(`st_${s}`)}</li>)}</ol>
      )}
      {(o.order_items || o.items || []).map((it, i) => (
        <div key={it.id || i} className="mini">
          <Img src={it.image} alt="" />
          <span>{byId(it.product_id) ? L(byId(it.product_id), 'name') : it.name} × {it.qty}</span>
          <span className="muted small">{ALLOYS[it.alloy]?.[lang]} {it.size}</span>
        </div>
      ))}
    </article>
  ));
}

export default function ProfilePage() {
  const { user, profile, loading, signOut, saveProfile } = useAuth();
  const { toast } = useUI();
  const { t } = useLang();
  const [params, setParams] = useSearchParams();
  const { orders, certs } = useMyRecords(user);
  const tab = params.get('tab') || 'orders';

  if (supabase && loading && user) return <section className="section center">…</section>;
  if (supabase && !user) return <section className="section narrow"><h1>{t('profile')}</h1><AuthForm /></section>;

  const spent = orders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + Number(o.total_usd), 0);
  const level = TIERS.reduce((acc, [, min], i) => (spent >= min ? i : acc), 0);
  const next = TIERS[level + 1];

  const save = async (e) => {
    e.preventDefault();
    try { await saveProfile(Object.fromEntries(new FormData(e.currentTarget))); toast(t('saved')); }
    catch (err) { toast(`${t('error')}: ${err.message}`); }
  };

  return (
    <section className="section">
      <div className="row between">
        <h1>{profile?.full_name || t('profile')}</h1>
        <div className="row">
          {user && <button type="button" className="btn btn-ghost" onClick={signOut}>{t('sign_out')}</button>}
        </div>
      </div>
      {!supabase && <p className="note">{t('demo_auth')}</p>}
      <div className="tabs">
        {[['orders', 'orders'], ['trees', 'my_trees'], ['favorites', 'favorites'], ['data', 'data'], ['club', 'club']].map(([id, key]) => (
          <button type="button" key={id} className={tab === id ? 'on' : ''} onClick={() => setParams({ tab: id })}>{t(key)}</button>
        ))}
      </div>
      {tab === 'orders' && <Orders orders={orders} />}
      {tab === 'trees' && (certs.length ? <div className="certs">{certs.map((c) => <CertificateCard key={c.id} cert={c} />)}</div> : <p className="muted center">{t('no_orders')}</p>)}
      {tab === 'favorites' && <FavoritesList />}
      {tab === 'data' && (
        <form className="form narrow" onSubmit={save} key={profile?.id || 'guest'}>
          {[['full_name', 'name'], ['phone', 'phone'], ['city', 'city'], ['address', 'address']].map(([field, key]) => (
            <label key={field}>{t(key)}<input name={field} defaultValue={profile?.[field] || ''} /></label>
          ))}
          <button className="btn btn-gold">{t('save')}</button>
        </form>
      )}
      {tab === 'club' && (
        <div className="club glass">
          <h3>{TIERS[level][0]}</h3>
          <progress max="1" value={next ? (spent - TIERS[level][1]) / (next[1] - TIERS[level][1]) : 1} />
          <div className="row between">{TIERS.map(([n], i) => <span key={n} className={i <= level ? '' : 'muted'}>{n}</span>)}</div>
          <p className="num">{t('spent')}: ${Math.round(spent)}</p>
          <p className="muted num">{next ? `${t('to_next')} ${next[0]}: $${Math.round(next[1] - spent)}` : t('top_level')}</p>
        </div>
      )}
    </section>
  );
}
