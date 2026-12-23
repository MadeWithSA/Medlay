import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Copy, Heart, LogOut, MapPin, Package, Save, TreePine, User } from 'lucide-react';
import ProductCard from '../components/ProductCard.jsx';
import { assetUrl } from '../data/seedCatalog.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCurrency } from '../context/CurrencyContext.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useLang } from '../i18n/index.jsx';

const ORDER_STEPS = ['new', 'confirmed', 'atelier', 'shipped', 'delivered'];

export default function ProfilePage() {
  const { user, profile, saveProfile, signIn, signUp, signOut } = useAuth();
  const { orders, trees, favorites, products } = useStore();
  const { formatPrice } = useCurrency();
  const { showToast } = useToast();
  const { t, pick } = useLang();

  const [tab, setTab] = useState('orders');
  const [form, setForm] = useState(profile);
  const [authEmail, setAuthEmail] = useState('');
  const [authPass, setAuthPass] = useState('');
  const [authMode, setAuthMode] = useState('signin');

  const favProducts = products.filter((p) => favorites.includes(p.id));
  const totalSpentUsd = orders.reduce((s, o) => s + (o.total_usd || 0), 0);
  const tier = totalSpentUsd >= 25000 ? 'Diamond Private' : totalSpentUsd >= 8000 ? 'Champagne' : 'Pearl';
  const tierPct = Math.min(100, (totalSpentUsd / 25000) * 100);

  const handleSave = async (e) => {
    e.preventDefault();
    await saveProfile(form);
    showToast('Профиль сохранён', 'gold');
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    const res = authMode === 'signin'
      ? await signIn(authEmail, authPass)
      : await signUp(authEmail, authPass, profile.full_name);
    if (res.ok) showToast(res.local ? 'Локальная сессия открыта' : 'Вход выполнен', 'gold');
    else showToast(res.error || 'Ошибка входа', 'ruby');
  };

  const copyCert = (code) => {
    navigator.clipboard?.writeText(`${window.location.origin}/trees?code=${code}`).catch(() => {});
    showToast(`Сертификат ${code} скопирован`, 'gold');
  };

  return (
    <div className="page-pad container">
      <div className="profile-banner">
        <div className="profile-av"><User size={28} /></div>
        <div className="profile-meta">
          <span className="kicker">{t.club_status}: {tier}</span>
          <h1>{profile.full_name}</h1>
          <p>{profile.city} • {profile.phone}</p>
          <div className="club-progress">
            <div className="club-bar"><div style={{ width: `${tierPct}%` }} /></div>
            <span>Pearl → Champagne → Diamond Private ({formatPrice(totalSpentUsd)})</span>
          </div>
        </div>
        {user && (
          <button type="button" className="btn-outline sm" onClick={signOut}>
            <LogOut size={14} /> Sign Out
          </button>
        )}
      </div>

      <div className="pill-row">
        <button type="button" className={`pill-btn sm${tab === 'orders' ? ' active' : ''}`} onClick={() => setTab('orders')}>
          <Package size={14} /> {t.tab_orders} ({orders.length})
        </button>
        <button type="button" className={`pill-btn sm${tab === 'trees' ? ' active' : ''}`} onClick={() => setTab('trees')}>
          <TreePine size={14} /> {t.tab_trees} ({trees.length})
        </button>
        <button type="button" className={`pill-btn sm${tab === 'favs' ? ' active' : ''}`} onClick={() => setTab('favs')}>
          <Heart size={14} /> {t.tab_favs} ({favProducts.length})
        </button>
        <button type="button" className={`pill-btn sm${tab === 'info' ? ' active' : ''}`} onClick={() => setTab('info')}>
          <Award size={14} /> {t.tab_info}
        </button>
      </div>

      {tab === 'orders' && (
        <div className="orders-stack">
          {orders.map((o) => {
            const stepIdx = Math.max(0, ORDER_STEPS.indexOf(o.status));
            return (
              <div className="order-box" key={o.id}>
                <div className="order-head">
                  <div>
                    <strong>{o.order_number}</strong>
                    <span className="muted"> · {(o.created_at || '').slice(0, 10)}</span>
                  </div>
                  <strong className="gold">{formatPrice(o.total_usd)}</strong>
                </div>

                <div className="status-stepper">
                  {ORDER_STEPS.map((st, idx) => (
                    <div key={st} className={`step-dot${idx <= stepIdx ? ' done' : ''}`}>
                      <i />
                      <span>{st}</span>
                    </div>
                  ))}
                </div>

                <div className="order-items">
                  {(o.items || []).map((it, idx) => (
                    <div className="oi-row" key={`${o.id}-${idx}`}>
                      <img src={assetUrl(it.image_url)} alt={it.name_en} />
                      <div>
                        <strong>{pick(it, 'name')}</strong>
                        <span>{it.alloy} • {it.qty} × {formatPrice(it.unit_usd)}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="order-foot">
                  <span><TreePine size={14} /> #{o.tree_cert_code}</span>
                  <span>{o.delivery_method}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'trees' && (
        <div className="trees-grid">
          {trees.map((tr) => (
            <div className="tree-cert-card" key={tr.id}>
              <TreePine size={24} className="gold" />
              <span className="kicker">#{tr.code}</span>
              <h3>{tr.species}</h3>
              <p><MapPin size={13} /> {tr.coords}</p>
              <div className="tc-foot">
                <span>{tr.planted_date}</span>
                <button type="button" className="text-link-btn" onClick={() => copyCert(tr.code)}>
                  <Copy size={13} /> Copy
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'favs' && (
        favProducts.length === 0
          ? <div className="empty-box"><p>{t.fav_empty}</p><Link to="/catalog" className="btn-gold">{t.nav_catalog}</Link></div>
          : <div className="products-grid">{favProducts.map((p) => <ProductCard key={p.id} product={p} />)}</div>
      )}

      {tab === 'info' && (
        <div className="profile-two-col">
          <form className="panel-card stack-form" onSubmit={handleSave}>
            <h3>{t.tab_info}</h3>
            <input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} placeholder="Full Name" />
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Phone" />
            <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="City" />
            <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Address" />
            <button type="submit" className="btn-gold"><Save size={15} /> {t.save}</button>
          </form>

          {!user && (
            <form className="panel-card stack-form" onSubmit={handleAuth}>
              <h3>{authMode === 'signin' ? 'Supabase Sign In' : 'Create Account'}</h3>
              <input type="email" required value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} placeholder="email@domain.com" />
              <input type="password" required value={authPass} onChange={(e) => setAuthPass(e.target.value)} placeholder="Password" />
              <button type="submit" className="btn-gold">{authMode === 'signin' ? 'Sign In' : 'Sign Up'}</button>
              <button type="button" className="text-link-btn" onClick={() => setAuthMode(authMode === 'signin' ? 'signup' : 'signin')}>
                {authMode === 'signin' ? 'Need an account? Sign Up' : 'Already have an account? Sign In'}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
