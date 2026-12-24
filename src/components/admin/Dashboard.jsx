import useRecords from './useRecords.js';
import { useStore } from '../../context/StoreContext.jsx';

export default function Dashboard() {
  const { rows: orders, error } = useRecords('orders');
  const { rows: certs } = useRecords('tree_certificates');
  const { byId, collections } = useStore();
  const paid = orders.filter((o) => o.status !== 'cancelled');
  const revenue = paid.reduce((s, o) => s + Number(o.total_usd), 0);
  const delivered = orders.filter((o) => o.status === 'delivered').length;

  const sales = {};
  paid.forEach((o) => (o.order_items || o.items || []).forEach((i) => {
    const c = byId(i.product_id)?.collection;
    if (c) sales[c] = (sales[c] || 0) + i.unit_usd * i.qty;
  }));
  const top = Math.max(1, ...Object.values(sales));

  const kpi = [
    ['Сумма заказов (без отменённых)', `$${Math.round(revenue)}`],
    ['Заказы', orders.length],
    ['Средний чек', `$${paid.length ? Math.round(revenue / paid.length) : 0}`],
    ['Доставлено из всех заказов', `${orders.length ? Math.round((delivered / orders.length) * 100) : 0}%`],
    ['Деревья: посажено / ожидают', `${certs.filter((c) => c.status === 'planted').length} / ${certs.filter((c) => c.status === 'pending').length}`],
  ];
  return (
    <>
      {error && <p className="note">{error}</p>}
      <div className="kpis">{kpi.map(([k, v]) => <div key={k} className="kpi"><small>{k}</small><b className="num">{v}</b></div>)}</div>
      <p className="muted small">Конверсия из посетителей в покупателей требует веб-аналитики (например, Vercel Analytics): здесь визиты не считаются.</p>
      <h3>Топ коллекций</h3>
      {collections.map((c) => (
        <div key={c.slug} className="bar"><span>{c.name}</span><i style={{ width: `${((sales[c.slug] || 0) / top) * 60}%` }} /><b className="num">${Math.round(sales[c.slug] || 0)}</b></div>
      ))}
    </>
  );
}
