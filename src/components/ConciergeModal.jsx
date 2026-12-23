import { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { useLang } from '../i18n/index.jsx';

export default function ConciergeModal() {
  const { conciergeOpen, setConciergeOpen, conciergeProduct, setConciergeProduct, submitConcierge } = useStore();
  const { t, pick } = useLang();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');

  if (!conciergeOpen) return null;

  const close = () => {
    setConciergeOpen(false);
    setConciergeProduct(null);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    await submitConcierge({
      customer_name: name,
      customer_phone: phone,
      product_id: conciergeProduct?.id || null,
      product_name: conciergeProduct ? pick(conciergeProduct, 'name') : 'Bespoke Request',
      message: note,
    });
    setName('');
    setPhone('');
    setNote('');
    close();
  };

  return (
    <div className="modal-backdrop" onClick={close}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" onClick={close}><X size={18} /></button>
        <div className="kicker"><Sparkles size={12} /> MEDLAY Private</div>
        <h3 className="modal-title">{t.concierge_title}</h3>
        <p className="modal-sub">
          {conciergeProduct ? pick(conciergeProduct, 'name') : t.concierge_sub}
        </p>

        <form className="stack-form" onSubmit={onSubmit}>
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" />
          <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone / Telegram" />
          <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ring size, engraving, preferred delivery date..." />
          <button type="submit" className="btn-gold wide">{t.send_request}</button>
        </form>
      </div>
    </div>
  );
}
