import { useState } from 'react';
import {
  Cloud, CloudOff, Coins, Film, Map, Package, Pencil, Plus,
  RefreshCw, Shield, ShoppingBag, Sparkles, Tag, Trash2, TreePine,
} from 'lucide-react';
import { SEED_PANORAMA_CONFIG, assetUrl } from '../data/seedCatalog.js';
import { fetchLiveSpotRatesFallback } from '../lib/rates.js';
import { getSupabaseMeta } from '../lib/supabase.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCurrency } from '../context/CurrencyContext.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useLang } from '../i18n/index.jsx';

const EMPTY_PROD = {
  id: '', slug: '', collection_slug: 'mafia-noir', col_name: 'Mafia Noir', type: 'ring',
  name_ru: '', name_uz: '', name_en: '', specs: '18K Yellow Gold • VVS Diamonds',
  desc_ru: '', desc_uz: '', desc_en: '', weight_g: 15, purity: '750 (18K)', carat: '1.50 ct',
  clarity: 'VVS1 / E', price_usd: 3500, old_price_usd: 4100,
  image_url: 'collections/mafia-noir/01-diamond-brass-knuckles.png',
  bestseller: false, in_stock: true, related_ids: ['maf-01'], stones: ['Diamonds'], tags: ['mafia'],
};

const EMPTY_VIDEO = {
  id: '', sort_order: 4, active: true, collection_slug: 'mafia-noir',
  video_url: '', poster_url: 'backgrounds/panoramas/mafia-noir-panorama.jpg',
  eyebrow_ru: 'Глава', eyebrow_uz: 'Bob', eyebrow_en: 'Chapter',
  title_ru: '', title_uz: '', title_en: '',
  subtitle_ru: '', subtitle_uz: '', subtitle_en: '',
  cta_label_ru: 'Открыть', cta_label_uz: 'Ochish', cta_label_en: 'Explore',
  cta_link: '/catalog',
};

export default function AdminPage() {
  const { isAdmin, verifyAdminPin, lockAdminPin, hasEnvPin } = useAuth();
  const { rates, updateRates, formatPrice } = useCurrency();
  const {
    products, upsertProduct, deleteProduct,
    heroVideos, upsertHeroVideo, deleteHeroVideo,
    hotspots, upsertHotspot, deleteHotspot,
    orders, updateOrderStatus,
    trees, promos, upsertPromo, inquiries, cloudLive,
  } = useStore();
  const { showToast } = useToast();
  const { t } = useLang();

  const [pin, setPin] = useState('');
  const [pinErr, setPinErr] = useState('');
  const [tab, setTab] = useState('dashboard');

  const [editProd, setEditProd] = useState(null);
  const [editVideo, setEditVideo] = useState(null);
  const [rateDraft, setRateDraft] = useState(rates);
  const [promoDraft, setPromoDraft] = useState({ code: '', discount_pct: 10, note: '' });

  // Visual Panorama Hotspot Editor state
  const [panoSlug, setPanoSlug] = useState('mafia-noir');
  const [selectedSpotId, setSelectedSpotId] = useState('');
  const [newSpotProductId, setNewSpotProductId] = useState(products[0]?.id || 'maf-01');

  const supa = getSupabaseMeta();
  const revenueUsd = orders.reduce((s, o) => s + (o.total_usd || 0), 0);

  const handlePinLogin = (e) => {
    e.preventDefault();
    const res = verifyAdminPin(pin);
    if (res.ok) {
      setPinErr('');
      setPin('');
      showToast('Admin unlocked', 'gold');
    } else if (res.missingEnv) {
      setPinErr('Set VITE_ADMIN_PIN in .env (see .env.example) or sign in via Supabase Auth with role="admin".');
    } else {
      setPinErr('Invalid PIN');
    }
  };

  if (!isAdmin) {
    return (
      <div className="page-pad container admin-gate">
        <div className="panel-card gate-card">
          <div className="gate-icon"><Shield size={28} /></div>
          <span className="kicker">Supabase Auth + Env PIN</span>
          <h1>{t.admin_title}</h1>
          <p className="muted">{t.admin_pin_hint}</p>
          <form className="stack-form" onSubmit={handlePinLogin}>
            <input type="password" value={pin} onChange={(e) => setPin(e.target.value)} placeholder="PIN" required />
            {pinErr && <div className="promo-bad">{pinErr}</div>}
            <button type="submit" className="btn-gold wide">{t.admin_login}</button>
          </form>
          {!hasEnvPin && (
            <p className="muted tiny">Tip: copy <code>.env.example</code> to <code>.env</code> and set <code>VITE_ADMIN_PIN</code>.</p>
          )}
        </div>
      </div>
    );
  }

  const activePano = SEED_PANORAMA_CONFIG.find((p) => p.slug === panoSlug) || SEED_PANORAMA_CONFIG[0];
  const panoSpots = hotspots.filter((h) => h.panorama_slug === panoSlug);

  const handlePanoClick = async (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = +(((e.clientX - rect.left) / rect.width) * 100).toFixed(1);
    const y = +(((e.clientY - rect.top) / rect.height) * 100).toFixed(1);
    if (selectedSpotId) {
      const target = hotspots.find((h) => h.id === selectedSpotId);
      if (target) await upsertHotspot({ ...target, x, y });
    } else {
      await upsertHotspot({ panorama_slug: panoSlug, product_id: newSpotProductId, x, y, open_up: y > 82 });
    }
  };

  const pullLiveFx = async () => {
    const live = await fetchLiveSpotRatesFallback();
    if (live) {
      setRateDraft((r) => ({ ...r, ...live }));
      showToast(`FX updated: USD=${live.usd_uzs} UZS`, 'gold');
    } else {
      showToast('FX API unreachable — enter rates manually', 'info');
    }
  };

  return (
    <div className="page-pad container admin-console">
      <div className="page-head-row">
        <div>
          <span className="kicker">Supabase Realtime Console</span>
          <h1 className="page-h1">{t.admin_title}</h1>
        </div>
        <div className="admin-head-right">
          <span className={`sync-chip${cloudLive ? ' on' : ''}`}>
            {cloudLive ? <Cloud size={14} /> : <CloudOff size={14} />}
            {supa.configured ? (cloudLive ? 'Live Cloud' : 'Connecting') : 'Seed / Local Mode'}
          </span>
          <button type="button" className="btn-outline sm" onClick={lockAdminPin}>{t.admin_logout}</button>
        </div>
      </div>

      <div className="pill-row">
        {[
          { k: 'dashboard', l: 'Dashboard', ico: Sparkles },
          { k: 'products', l: `Products (${products.length})`, ico: ShoppingBag },
          { k: 'videos', l: `Videos (${heroVideos.length})`, ico: Film },
          { k: 'panoramas', l: 'Panoramas', ico: Map },
          { k: 'rates', l: 'FX & Gold', ico: Coins },
          { k: 'orders', l: `Orders (${orders.length})`, ico: Package },
          { k: 'promos', l: 'Promos & Concierge', ico: Tag },
        ].map((item) => {
          const Icon = item.ico;
          return (
            <button key={item.k} type="button" className={`pill-btn sm${tab === item.k ? ' active' : ''}`} onClick={() => setTab(item.k)}>
              <Icon size={14} /> <span>{item.l}</span>
            </button>
          );
        })}
      </div>

      {tab === 'dashboard' && (
        <div className="kpi-grid">
          <div className="kpi-card"><Coins size={20} /><span>Revenue</span><strong>{formatPrice(revenueUsd)}</strong></div>
          <div className="kpi-card"><Package size={20} /><span>Orders</span><strong>{orders.length}</strong></div>
          <div className="kpi-card"><ShoppingBag size={20} /><span>Catalog Pieces</span><strong>{products.length}</strong></div>
          <div className="kpi-card"><TreePine size={20} /><span>Trees Planted</span><strong>{trees.length}</strong></div>
        </div>
      )}

      {tab === 'products' && (
        <div className="panel-card">
          <div className="panel-head">
            <h3>Products CRUD</h3>
            <button type="button" className="btn-gold sm" onClick={() => setEditProd({ ...EMPTY_PROD })}>
              <Plus size={14} /> Add Piece
            </button>
          </div>
          {editProd && (
            <form className="edit-box" onSubmit={async (e) => { e.preventDefault(); await upsertProduct(editProd); setEditProd(null); }}>
              <div className="admin-form-grid">
                <label>RU Name<input required value={editProd.name_ru} onChange={(e) => setEditProd({ ...editProd, name_ru: e.target.value })} /></label>
                <label>UZ Name<input value={editProd.name_uz} onChange={(e) => setEditProd({ ...editProd, name_uz: e.target.value })} /></label>
                <label>EN Name<input required value={editProd.name_en} onChange={(e) => setEditProd({ ...editProd, name_en: e.target.value })} /></label>
                <label>Collection
                  <select value={editProd.collection_slug} onChange={(e) => setEditProd({ ...editProd, collection_slug: e.target.value, col_name: e.target.value })}>
                    <option value="botanical">Botanical</option>
                    <option value="mafia-noir">Mafia Noir</option>
                    <option value="royal-baroque">Royal Baroque</option>
                    <option value="midnight-glacier">Midnight Glacier</option>
                    <option value="tropical">Tropical</option>
                  </select>
                </label>
                <label>Price USD<input type="number" required value={editProd.price_usd} onChange={(e) => setEditProd({ ...editProd, price_usd: e.target.value })} /></label>
                <label>Weight (g)<input type="number" step="0.1" value={editProd.weight_g} onChange={(e) => setEditProd({ ...editProd, weight_g: e.target.value })} /></label>
                <label>Image path / URL<input value={editProd.image_url} onChange={(e) => setEditProd({ ...editProd, image_url: e.target.value })} /></label>
                <label>Related IDs (comma)<input value={(editProd.related_ids || []).join(',')} onChange={(e) => setEditProd({ ...editProd, related_ids: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })} /></label>
                <label className="check-inline"><input type="checkbox" checked={Boolean(editProd.bestseller)} onChange={(e) => setEditProd({ ...editProd, bestseller: e.target.checked })} /> Bestseller</label>
              </div>
              <div className="row-actions">
                <button type="submit" className="btn-gold sm">{t.save}</button>
                <button type="button" className="btn-outline sm" onClick={() => setEditProd(null)}>{t.cancel}</button>
              </div>
            </form>
          )}
          <div className="tbl-scroll">
            <table className="admin-tbl">
              <thead><tr><th>Img</th><th>Title</th><th>Collection</th><th>Price</th><th>Actions</th></tr></thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id}>
                    <td><img src={assetUrl(p.image_url)} alt="" className="mini-img" /></td>
                    <td><strong>{p.name_ru}</strong><div className="muted tiny">{p.name_en}</div></td>
                    <td><span className="j-badge">{p.col_name}</span></td>
                    <td>{formatPrice(p.price_usd)}</td>
                    <td className="row-actions">
                      <button type="button" className="icon-btn" onClick={() => setEditProd({ ...p })}><Pencil size={14} /></button>
                      <button type="button" className="icon-btn danger" onClick={() => deleteProduct(p.id)}><Trash2 size={14} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'videos' && (
        <div className="panel-card">
          <div className="panel-head">
            <h3>Hero Video Playlist</h3>
            <button type="button" className="btn-gold sm" onClick={() => setEditVideo({ ...EMPTY_VIDEO, sort_order: heroVideos.length + 1 })}>
              <Plus size={14} /> Add Video
            </button>
          </div>
          {editVideo && (
            <form className="edit-box" onSubmit={async (e) => { e.preventDefault(); await upsertHeroVideo(editVideo); setEditVideo(null); }}>
              <div className="admin-form-grid">
                <label>Order<input type="number" value={editVideo.sort_order} onChange={(e) => setEditVideo({ ...editVideo, sort_order: e.target.value })} /></label>
                <label>Video path/URL<input required value={editVideo.video_url} onChange={(e) => setEditVideo({ ...editVideo, video_url: e.target.value })} placeholder="videos/hero-04.mp4" /></label>
                <label>Poster path<input value={editVideo.poster_url} onChange={(e) => setEditVideo({ ...editVideo, poster_url: e.target.value })} /></label>
                <label>Title RU<input required value={editVideo.title_ru} onChange={(e) => setEditVideo({ ...editVideo, title_ru: e.target.value })} /></label>
                <label>Title EN<input value={editVideo.title_en} onChange={(e) => setEditVideo({ ...editVideo, title_en: e.target.value })} /></label>
                <label>Collection<input value={editVideo.collection_slug} onChange={(e) => setEditVideo({ ...editVideo, collection_slug: e.target.value })} /></label>
              </div>
              <div className="row-actions">
                <button type="submit" className="btn-gold sm">{t.save}</button>
                <button type="button" className="btn-outline sm" onClick={() => setEditVideo(null)}>{t.cancel}</button>
              </div>
            </form>
          )}
          <div className="videos-list">
            {heroVideos.map((v) => (
              <div className="vid-row" key={v.id}>
                <strong>#{v.sort_order}</strong>
                <div><strong>{v.title_ru}</strong><div className="muted tiny">{v.video_url}</div></div>
                <div className="row-actions">
                  <button type="button" className="icon-btn" onClick={() => setEditVideo({ ...v })}><Pencil size={14} /></button>
                  <button type="button" className="icon-btn danger" onClick={() => deleteHeroVideo(v.id)}><Trash2 size={14} /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'panoramas' && (
        <div className="panel-card">
          <h3>Visual Hotspot Coordinate Editor</h3>
          <p className="muted tiny">Select a hotspot to move it, or leave unselected to click &amp; drop a new hotspot for the chosen product.</p>
          <div className="pill-row">
            {SEED_PANORAMA_CONFIG.map((p) => (
              <button key={p.slug} type="button" className={`pill-btn xs${panoSlug === p.slug ? ' active' : ''}`} onClick={() => { setPanoSlug(p.slug); setSelectedSpotId(''); }}>
                {p.label}
              </button>
            ))}
          </div>
          <div className="hotspot-editor-bar">
            <select value={newSpotProductId} onChange={(e) => setNewSpotProductId(e.target.value)}>
              {products.map((p) => <option key={p.id} value={p.id}>{p.name_ru}</option>)}
            </select>
            <select value={selectedSpotId} onChange={(e) => setSelectedSpotId(e.target.value)}>
              <option value="">+ Add new on click</option>
              {panoSpots.map((s) => <option key={s.id} value={s.id}>Move {s.product_id} ({s.x}%, {s.y}%)</option>)}
            </select>
            {selectedSpotId && (
              <button type="button" className="btn-outline sm" onClick={() => { deleteHotspot(selectedSpotId); setSelectedSpotId(''); }}>
                <Trash2 size={13} /> Delete Spot
              </button>
            )}
          </div>
          <div className="pano-editor-canvas" onClick={handlePanoClick}>
            <img src={assetUrl(activePano.img)} alt={activePano.label} />
            {panoSpots.map((s) => (
              <div
                key={s.id}
                className={`ed-dot${selectedSpotId === s.id ? ' sel' : ''}`}
                style={{ left: `${s.x}%`, top: `${s.y}%` }}
                onClick={(e) => { e.stopPropagation(); setSelectedSpotId(s.id); }}
                title={`${s.product_id} (${s.x}%, ${s.y}%)`}
              />
            ))}
          </div>
        </div>
      )}

      {tab === 'rates' && (
        <form className="panel-card" onSubmit={async (e) => { e.preventDefault(); await updateRates(rateDraft); showToast('Rates synced', 'gold'); }}>
          <div className="panel-head">
            <h3>FX &amp; Gold Purity Rates ($/g)</h3>
            <button type="button" className="btn-outline sm" onClick={pullLiveFx}>
              <RefreshCw size={14} /> Pull USD Spot
            </button>
          </div>
          <div className="admin-form-grid">
            <label>USD → UZS<input type="number" value={rateDraft.usd_uzs} onChange={(e) => setRateDraft({ ...rateDraft, usd_uzs: e.target.value })} /></label>
            <label>USD → AED<input type="number" step="0.01" value={rateDraft.usd_aed} onChange={(e) => setRateDraft({ ...rateDraft, usd_aed: e.target.value })} /></label>
            <label>Gold 585 (14K)<input type="number" step="0.1" value={rateDraft.au_585_usd} onChange={(e) => setRateDraft({ ...rateDraft, au_585_usd: e.target.value })} /></label>
            <label>Gold 750 (18K)<input type="number" step="0.1" value={rateDraft.au_750_usd} onChange={(e) => setRateDraft({ ...rateDraft, au_750_usd: e.target.value })} /></label>
            <label>Gold 916 (22K)<input type="number" step="0.1" value={rateDraft.au_916_usd} onChange={(e) => setRateDraft({ ...rateDraft, au_916_usd: e.target.value })} /></label>
            <label>Gold 999 (24K)<input type="number" step="0.1" value={rateDraft.au_999_usd} onChange={(e) => setRateDraft({ ...rateDraft, au_999_usd: e.target.value })} /></label>
            <label>Platinum 950<input type="number" step="0.1" value={rateDraft.pt_950_usd} onChange={(e) => setRateDraft({ ...rateDraft, pt_950_usd: e.target.value })} /></label>
          </div>
          <button type="submit" className="btn-gold">{t.save}</button>
        </form>
      )}

      {tab === 'orders' && (
        <div className="panel-card">
          <h3>Orders &amp; Certificates</h3>
          <div className="tbl-scroll">
            <table className="admin-tbl">
              <thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Tree</th><th>Status</th></tr></thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td><strong>{o.order_number}</strong></td>
                    <td>{o.customer_name}<div className="muted tiny">{o.customer_phone}</div></td>
                    <td>{formatPrice(o.total_usd)}</td>
                    <td>#{o.tree_cert_code}</td>
                    <td>
                      <select value={o.status} onChange={(e) => updateOrderStatus(o.id, e.target.value)}>
                        {['new', 'confirmed', 'atelier', 'shipped', 'delivered', 'cancelled'].map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'promos' && (
        <div className="profile-two-col">
          <form className="panel-card stack-form" onSubmit={async (e) => { e.preventDefault(); await upsertPromo(promoDraft); setPromoDraft({ code: '', discount_pct: 10, note: '' }); }}>
            <h3>Promo Codes</h3>
            <input required value={promoDraft.code} onChange={(e) => setPromoDraft({ ...promoDraft, code: e.target.value })} placeholder="CODE (e.g. VIP20)" />
            <input type="number" value={promoDraft.discount_pct} onChange={(e) => setPromoDraft({ ...promoDraft, discount_pct: e.target.value })} placeholder="Discount %" />
            <input value={promoDraft.note} onChange={(e) => setPromoDraft({ ...promoDraft, note: e.target.value })} placeholder="Note" />
            <button type="submit" className="btn-gold">{t.save}</button>
            <div className="promo-list">
              {promos.map((p) => <div key={p.code} className="vid-row"><strong>{p.code}</strong><span>−{p.discount_pct}%</span></div>)}
            </div>
          </form>

          <div className="panel-card">
            <h3>Concierge Inquiries ({inquiries.length})</h3>
            {inquiries.length === 0 ? <p className="muted tiny">No requests yet.</p> : inquiries.map((q) => (
              <div className="vid-row" key={q.id}>
                <div><strong>{q.customer_name}</strong><div className="muted tiny">{q.customer_phone} · {q.product_name}</div><p className="tiny">{q.message}</p></div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
