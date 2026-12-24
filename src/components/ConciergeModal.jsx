import { useState } from 'react';
import { supabase, store } from '../lib/supabase.js';
import { useUI } from '../context/ToastContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { useLang } from '../i18n/index.jsx';

export default function ConciergeModal({ productId }) {
  const { toast, close } = useUI();
  const { user } = useAuth();
  const { byId } = useStore();
  const { t, L } = useLang();
  const [busy, setBusy] = useState(false);
  const product = productId && byId(productId);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const row = { ...Object.fromEntries(new FormData(e.currentTarget)), product_id: productId || null, user_id: user?.id || null };
    if (supabase) {
      const { error } = await supabase.from('concierge_inquiries').insert(row);
      if (error) { setBusy(false); toast(`${t('error')}: ${error.message}`); return; }
    } else store.set('inquiries', [{ ...row, id: String(Date.now()), status: 'new', created_at: new Date().toISOString() }, ...store.get('inquiries', [])]);
    toast(t(supabase ? 'sent' : 'sent_demo'));
    close();
  };

  return (
    <form className="form" onSubmit={submit}>
      <h3>{t('concierge_title')}</h3>
      {product && <p className="muted">{L(product, 'name')}</p>}
      <label>{t('name')}<input name="name" required maxLength={80} /></label>
      <label>{t('contact')}<input name="contact" required maxLength={80} /></label>
      <label>{t('budget')}<input name="budget" maxLength={60} /></label>
      <label>{t('wish')}<textarea name="message" rows={4} required maxLength={1000} /></label>
      <button className="btn btn-world" disabled={busy}>{t('send')}</button>
    </form>
  );
}
