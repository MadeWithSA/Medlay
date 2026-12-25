import { useEffect, useState } from 'react';
import { Phone, Send } from 'lucide-react';
import useRecords from './useRecords.js';
import { useStore } from '../../context/StoreContext.jsx';
import { useUI } from '../../context/ToastContext.jsx';

export default function Dashboard() {
  const { rows: orders, error } = useRecords('orders');
  const { rows: certs } = useRecords('tree_certificates');
  const { byId, collections, contact, saveContact } = useStore();
  const { toast } = useUI();
  const [form, setForm] = useState(contact);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setForm(contact);
  }, [contact]);

  const paid = orders.filter((o) => o.status !== 'cancelled');
  const revenue = paid.reduce((s, o) => s + Number(o.total_usd || 0), 0);
  const delivered = orders.filter((o) => o.status === 'delivered').length;

  const sales = {};
  paid.forEach((o) => (o.order_items || o.items || []).forEach((i) => {
    const c = byId(i.product_id)?.collection;
    if (c) sales[c] = (sales[c] || 0) + Number(i.unit_usd || 0) * Number(i.qty || 0);
  }));
  const top = Math.max(1, ...Object.values(sales));

  const kpi = [
    ['Сумма заказов (без отменённых)', `$${Math.round(revenue)}`],
    ['Заказы', orders.length],
    ['Средний чек', `$${paid.length ? Math.round(revenue / paid.length) : 0}`],
    ['Доставлено', `${orders.length ? Math.round((delivered / orders.length) * 100) : 0}%`],
    ['Деревья (посажено / ожидают)', `${certs.filter((c) => c.status === 'planted').length} / ${certs.filter((c) => c.status === 'pending').length}`],
  ];

  const onSaveContact = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await saveContact(form);
      toast('Контакты администратора сохранены');
    } catch (err) {
      toast(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {error && <p className="note error-note">{error}</p>}
      <div className="kpis">{kpi.map(([k, v]) => <div key={k} className="kpi"><small>{k}</small><b className="num">{v}</b></div>)}</div>

      <div className="admin-split">
        <div className="glass admin-card">
          <h3>Топ коллекций</h3>
          {collections.map((c) => (
            <div key={c.slug} className="bar">
              <span>{c.name}</span>
              <div className="bar-track"><i style={{ width: `${Math.min(100, ((sales[c.slug] || 0) / top) * 100)}%` }} /></div>
              <b className="num">${Math.round(sales[c.slug] || 0)}</b>
            </div>
          ))}
        </div>

        <form className="glass admin-card form" onSubmit={onSaveContact}>
          <h3>Контакты и номер администратора</h3>
          <p className="muted small" style={{ margin: 0 }}>Отображаются в подвале сайта и синхронизируются через Supabase.</p>
          <label>
            <span className="row" style={{ gap: 6 }}><Phone size={13} /> Номер телефона</span>
            <input
              type="tel"
              placeholder="+998 90 123 45 67"
              value={form.phone}
              onChange={(e) => setForm((c) => ({ ...c, phone: e.target.value }))}
            />
          </label>
          <label>
            <span className="row" style={{ gap: 6 }}><Send size={13} /> Telegram (@username)</span>
            <input
              type="text"
              placeholder="@medlay_jewelry"
              value={form.telegram}
              onChange={(e) => setForm((c) => ({ ...c, telegram: e.target.value }))}
            />
          </label>
          <button type="submit" disabled={busy} className="btn btn-gold btn-sm" style={{ alignSelf: 'flex-start' }}>
            {busy ? 'Сохранение…' : 'Сохранить контакты'}
          </button>
        </form>
      </div>
    </>
  );
}
