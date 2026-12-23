import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Heart, Minus, Plus, ShoppingBag, Tag, Trash2, TreePine } from 'lucide-react';
import { assetUrl } from '../data/seedCatalog.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCurrency } from '../context/CurrencyContext.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { useLang } from '../i18n/index.jsx';

export default function CartPage() {
  const {
    cart, cartTotals, updateCartQty, removeFromCart, toggleFavorite,
    appliedPromo, applyPromoCode, placeOrder,
  } = useStore();
  const { formatPrice } = useCurrency();
  const { profile } = useAuth();
  const { t, pick } = useLang();

  const [promoInput, setPromoInput] = useState(appliedPromo?.code || '');
  const [promoState, setPromoState] = useState(null);
  const [name, setName] = useState(profile.full_name || '');
  const [phone, setPhone] = useState(profile.phone || '');
  const [city, setCity] = useState(profile.city || 'Tashkent');
  const [address, setAddress] = useState(profile.address || '');
  const [deliveryMethod, setDeliveryMethod] = useState('DHL Express Worldwide');
  const [giftNote, setGiftNote] = useState('');
  const [result, setResult] = useState(null);

  const handlePromo = (e) => {
    e.preventDefault();
    const res = applyPromoCode(promoInput);
    setPromoState(res.ok ? res.promo : 'invalid');
  };

  const handleOrder = async (e) => {
    e.preventDefault();
    const done = await placeOrder({ name, phone, city, address, deliveryMethod, giftNote });
    if (done) setResult(done);
  };

  if (result) {
    return (
      <div className="page-pad container">
        <div className="success-card">
          <CheckCircle2 size={46} className="success-ico" />
          <span className="kicker">MEDLAY Haute Joaillerie</span>
          <h1>{t.order_done}</h1>
          <p>{result.order.order_number} · {t.tab_trees}: <strong>#{result.tree.code}</strong></p>
          <p className="muted">{result.tree.species} — GPS {result.tree.coords}</p>
          <div className="hero-cta-group">
            <Link to="/profile" className="btn-gold">{t.nav_profile}</Link>
            <Link to="/trees" className="btn-outline">{t.nav_trees}</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-pad container">
      <div className="page-head-row">
        <div>
          <span className="kicker">MEDLAY Bag</span>
          <h1 className="page-h1">{t.cart_title}</h1>
        </div>
      </div>

      {cart.length === 0 ? (
        <div className="empty-box">
          <ShoppingBag size={36} className="muted" />
          <p>{t.cart_empty}</p>
          <Link to="/catalog" className="btn-gold">{t.nav_catalog}</Link>
        </div>
      ) : (
        <div className="cart-grid">
          <div className="cart-list">
            {cart.map((item) => (
              <div className="cart-row" key={item.key}>
                <Link to={`/product/${item.slug}`} className="cart-thumb">
                  <img src={assetUrl(item.image_url)} alt={pick(item, 'name')} />
                </Link>
                <div className="cart-copy">
                  <span className="j-badge">{item.col_name}</span>
                  <Link to={`/product/${item.slug}`} className="cart-name">{pick(item, 'name')}</Link>
                  <div className="cart-meta">{item.alloy} • {item.size}</div>
                  <strong className="cart-price">{formatPrice(item.unit_usd * item.qty)}</strong>
                </div>
                <div className="cart-actions">
                  <div className="qty-box">
                    <button type="button" onClick={() => updateCartQty(item.key, -1)}><Minus size={13} /></button>
                    <span>{item.qty}</span>
                    <button type="button" onClick={() => updateCartQty(item.key, 1)}><Plus size={13} /></button>
                  </div>
                  <button
                    type="button"
                    className="icon-btn"
                    title={t.move_fav}
                    onClick={() => { toggleFavorite(item.product_id); removeFromCart(item.key); }}
                  >
                    <Heart size={15} />
                  </button>
                  <button type="button" className="icon-btn danger" title={t.remove} onClick={() => removeFromCart(item.key)}>
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <aside className="cart-summary">
            <form className="promo-row" onSubmit={handlePromo}>
              <div className="search-field compact">
                <Tag size={14} />
                <input value={promoInput} onChange={(e) => setPromoInput(e.target.value)} placeholder={t.promo_ph} />
              </div>
              <button type="submit" className="btn-outline sm">{t.apply}</button>
            </form>
            {promoState && promoState !== 'invalid' && (
              <div className="promo-ok">{t.promo_ok(promoState.code, promoState.discount_pct)}</div>
            )}
            {promoState === 'invalid' && <div className="promo-bad">{t.promo_bad}</div>}

            <div className="sum-lines">
              <div><span>{t.subtotal}</span><strong>{formatPrice(cartTotals.subtotalUsd)}</strong></div>
              {cartTotals.setDiscountUsd > 0 && (
                <div className="green"><span>{t.set_discount}</span><strong>−{formatPrice(cartTotals.setDiscountUsd)}</strong></div>
              )}
              {cartTotals.promoDiscountUsd > 0 && (
                <div className="green"><span>{t.promo_discount}</span><strong>−{formatPrice(cartTotals.promoDiscountUsd)}</strong></div>
              )}
              <div><span>DHL</span><strong className="gold">{t.delivery_free}</strong></div>
              <div className="grand"><span>{t.total}</span><strong>{formatPrice(cartTotals.totalUsd)}</strong></div>
            </div>

            <form className="stack-form" onSubmit={handleOrder}>
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full Name" />
              <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone / Telegram" />
              <input required value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" />
              <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Address" />
              <select value={deliveryMethod} onChange={(e) => setDeliveryMethod(e.target.value)}>
                <option value="DHL Express Worldwide">DHL Express Worldwide</option>
                <option value="VIP Tashkent Courier">VIP Tashkent Courier</option>
                <option value="Showroom Pickup">Showroom Pickup</option>
              </select>
              <textarea rows={2} value={giftNote} onChange={(e) => setGiftNote(e.target.value)} placeholder={t.gift_card_ph} />
              <button type="submit" className="btn-gold lg wide">
                <TreePine size={16} />
                <span>{t.place_order}</span>
              </button>
            </form>
          </aside>
        </div>
      )}
    </div>
  );
}
