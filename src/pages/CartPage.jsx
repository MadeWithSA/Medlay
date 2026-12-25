import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, Trash2, Heart, Gift } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { useCurrency } from '../context/CurrencyContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useUI } from '../context/ToastContext.jsx';
import { useLang } from '../i18n/index.jsx';
import { ALLOYS, cartTotals } from '../lib/rates.js';
import { isDemo } from '../lib/supabase.js';
import { Img } from '../components/ProductCard.jsx';

export default function CartPage() {
  const { cartLines, setQty, removeLine, favorites, toggleFavorite, findPromo, placeOrder } = useStore();
  const { money } = useCurrency();
  const { profile } = useAuth();
  const { toast } = useUI();
  const { t, L, lang } = useLang();
  const [code, setCode] = useState('');
  const [promo, setPromo] = useState(null);
  const [card, setCard] = useState('');
  const [done, setDone] = useState(null);
  const [busy, setBusy] = useState(false);
  const totals = cartTotals(cartLines, promo?.percent || 0);

  const apply = async (e) => {
    e.preventDefault();
    try {
      const percent = await findPromo(code);
      setPromo(percent ? { code: code.trim().toUpperCase(), percent } : null);
      toast(t(percent ? 'promo_ok' : 'promo_bad'));
    } catch (err) { toast(`${t('error')}: ${err.message}`); }
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      setDone(await placeOrder(Object.fromEntries(new FormData(e.currentTarget)), { promo, card }));
      window.scrollTo(0, 0);
    } catch (err) { toast(`${t('error')}: ${err.message}`); }
    setBusy(false);
  };

  if (done) {
    return (
      <section className="section center narrow">
        <h1>{t('order_done')}</h1>
        <p className="big num">{done.number}</p>
        {done.certificates?.length > 0 && <p>{t('my_trees')}: <b className="num">{done.certificates.join(', ')}</b> · {t('tree_pending')}</p>}
        {isDemo && <p className="muted">{t('demo_order')}</p>}
        <Link className="btn btn-gold" to="/profile">{t('orders')}</Link>
      </section>
    );
  }
  if (!cartLines.length) {
    return (
      <section className="section center narrow">
        <h1>{t('cart')}</h1><p className="muted">{t('cart_empty')}</p>
        <Link className="btn btn-gold" to="/catalog">{t('catalog')}</Link>
      </section>
    );
  }

  return (
    <section className="section">
      <h1>{t('cart')}</h1>
      <div className="cart">
        <div>
          {cartLines.map((l) => (
            <article key={l.key} className="line">
              <Link to={`/product/${l.product.slug}`}><Img src={l.product.image} alt="" /></Link>
              <div>
                <Link to={`/product/${l.product.slug}`} className="card-title">{L(l.product, 'name')}</Link>
                <div className="muted small">{[ALLOYS[l.alloy]?.[lang], l.size, t(`box_${l.box}`), l.engraving && `«${l.engraving}»`].filter(Boolean).join(' · ')}</div>
                <div className="row">
                  <div className="qty">
                    <button type="button" aria-label="−" onClick={() => setQty(l.key, l.qty - 1)}><Minus size={14} /></button>
                    <span className="num">{l.qty}</span>
                    <button type="button" aria-label="+" onClick={() => setQty(l.key, l.qty + 1)}><Plus size={14} /></button>
                  </div>
                  <button type="button" className="link" onClick={() => { if (!favorites.includes(l.id)) toggleFavorite(l.id); removeLine(l.key); }}><Heart size={14} /> {t('move_fav')}</button>
                  <button type="button" className="link" onClick={() => removeLine(l.key)}><Trash2 size={14} /> {t('remove')}</button>
                </div>
              </div>
              <div className="price num">{money(l.unit * l.qty)}</div>
            </article>
          ))}
        </div>
        <aside className="summary glass">
          <h3>{t('summary')}</h3>
          <dl className="specs num">
            <dt>{t('subtotal')}</dt><dd>{money(totals.subtotal)}</dd>
            {totals.setDiscount > 0 && <><dt>{t('set_discount')}</dt><dd>−{money(totals.setDiscount)}</dd></>}
            {totals.promoDiscount > 0 && <><dt>{promo.code} (−{promo.percent}%)</dt><dd>−{money(totals.promoDiscount)}</dd></>}
            <dt><b>{t('total')}</b></dt><dd><b>{money(totals.total)}</b></dd>
          </dl>
          <form className="row" onSubmit={apply}>
            <input value={code} onChange={(e) => setCode(e.target.value)} placeholder={t('promo')} />
            <button className="btn btn-ghost btn-sm">{t('apply')}</button>
          </form>
          <div className="form">
            <label><span><Gift size={14} /> {t('gift')}</span><textarea rows={2} maxLength={240} value={card} onChange={(e) => setCard(e.target.value)} placeholder={t('card_text')} /></label>
          </div>
          <form className="form" onSubmit={submit} key={profile?.id || 'guest'}>
            <h3>{t('checkout')}</h3>
            <label>{t('name')}<input name="name" required maxLength={80} defaultValue={profile?.full_name || ''} /></label>
            <label>{t('phone')}<input name="phone" type="tel" required pattern="(?:[+\d\s]|\(|\)|-){7,20}" defaultValue={profile?.phone || ''} /></label>
            <label>{t('city')}<input name="city" required maxLength={60} defaultValue={profile?.city || ''} /></label>
            <label>{t('address')}<input name="address" required maxLength={200} defaultValue={profile?.address || ''} /></label>
            <label>{t('delivery')}
              <select name="delivery"><option value="courier">{t('courier')}</option><option value="dhl">{t('dhl')}</option></select>
            </label>
            <label>{t('comment')}<textarea name="comment" rows={2} maxLength={400} /></label>
            <button className="btn btn-gold" disabled={busy}>{t('place')} · {money(totals.total)}</button>
          </form>
        </aside>
      </div>
    </section>
  );
}
