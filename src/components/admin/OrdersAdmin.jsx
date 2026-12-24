import { useState } from 'react';
import useRecords from './useRecords.js';
import { useUI } from '../../context/ToastContext.jsx';

const STATUS = { new: 'Новый', confirmed: 'Подтверждён', workshop: 'Мастерская', shipping: 'Доставка', delivered: 'Доставлен', cancelled: 'Отменён' };

function Certificate({ cert, update }) {
  const { toast } = useUI();
  const submit = (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    const lat = Number(f.lat);
    const lng = Number(f.lng);
    if (!f.species.trim() || f.lat === '' || f.lng === '' || Math.abs(lat) > 90 || Math.abs(lng) > 180) { toast('Укажите породу и настоящие координаты посадки'); return; }
    update(cert.id, { species: f.species.trim(), lat, lng, status: 'planted' });
  };
  return (
    <form className="row cert-row" onSubmit={submit}>
      <b className="num">{cert.number}</b><span>{cert.holder}</span>
      <input name="species" placeholder="Порода" defaultValue={cert.species || ''} />
      <input name="lat" type="number" step="any" placeholder="Широта" defaultValue={cert.lat ?? ''} />
      <input name="lng" type="number" step="any" placeholder="Долгота" defaultValue={cert.lng ?? ''} />
      <button className="btn btn-ghost btn-sm">{cert.status === 'planted' ? 'Обновить' : 'Выдать GPS-сертификат'}</button>
    </form>
  );
}

export default function OrdersAdmin() {
  const orders = useRecords('orders');
  const certs = useRecords('tree_certificates');
  const [filter, setFilter] = useState('');
  const list = orders.rows.filter((o) => !filter || o.status === filter);
  return (
    <>
      {(orders.error || certs.error) && <p className="note">{orders.error || certs.error}</p>}
      <label>Статус <select value={filter} onChange={(e) => setFilter(e.target.value)}><option value="">Все</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      <div className="table-scroll">
        <table className="table">
          <thead><tr><th>Заказ</th><th>Клиент</th><th>Состав</th><th>Сумма</th><th>Статус</th></tr></thead>
          <tbody>
            {list.map((o) => (
              <tr key={o.id}>
                <td className="num">{o.number}<div className="muted small">{new Date(o.created_at).toLocaleString('ru-RU')}</div></td>
                <td>{o.customer?.name}<div className="small">{o.customer?.phone}</div><div className="muted small">{o.customer?.city}, {o.customer?.address} · {o.customer?.delivery}</div>{o.customer?.comment && <div className="small">{o.customer.comment}</div>}</td>
                <td className="small">{(o.order_items || o.items || []).map((i, n) => <div key={i.id || n}>{i.name} × {i.qty} · {i.alloy} {i.size} {i.engraving && `«${i.engraving}»`}</div>)}{o.card && <div className="muted">Открытка: {o.card}</div>}</td>
                <td className="num">${o.total_usd}</td>
                <td><select value={o.status} onChange={(e) => orders.update(o.id, { status: e.target.value })}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3>Сертификаты деревьев</h3>
      {certs.rows.map((c) => <Certificate key={c.id} cert={c} update={certs.update} />)}
    </>
  );
}
