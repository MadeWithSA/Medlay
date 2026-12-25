import useRecords from './useRecords.js';
import { useStore } from '../../context/StoreContext.jsx';
import { useUI } from '../../context/ToastContext.jsx';

export default function PromosAdmin() {
  const { promos, saveRow, removeRow, byId } = useStore();
  const { toast } = useUI();
  const inquiries = useRecords('concierge_inquiries');
  const run = (p) => p.catch((e) => toast(e.message));
  const add = (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = Object.fromEntries(new FormData(form));
    const code = f.code.trim().toUpperCase();
    run(saveRow('promo_codes', { id: code, code, percent: Number(f.percent), active: true }));
    form.reset();
  };
  return (
    <>
      <h3>Промокоды</h3>
      <form className="row" onSubmit={add}>
        <input name="code" required placeholder="КОД" pattern="(?:[A-Za-z0-9]|-){3,20}" />
        <input name="percent" type="number" min="1" max="50" required placeholder="%" />
        <button className="btn btn-gold btn-sm">Добавить</button>
      </form>
      <table className="table">
        <tbody>
          {promos.map((p) => (
            <tr key={p.id}>
              <td><b>{p.code}</b></td><td className="num">−{p.percent}%</td>
              <td><button type="button" className="link" onClick={() => run(saveRow('promo_codes', { ...p, active: !p.active }))}>{p.active ? 'Выключить' : 'Включить'}</button></td>
              <td><button type="button" className="link" onClick={() => run(removeRow('promo_codes', p.id))}>Удалить</button></td>
            </tr>
          ))}
        </tbody>
      </table>
      <h3>Заявки консьержу</h3>
      {inquiries.error && <p className="note">{inquiries.error}</p>}
      {inquiries.rows.map((q) => (
        <article key={q.id} className="order glass">
          <div className="row between"><b>{q.name} · {q.contact}</b><span className="muted small">{new Date(q.created_at).toLocaleString('ru-RU')}</span></div>
          <p>{q.message}</p>
          <p className="muted small">{q.budget && `Бюджет: ${q.budget}. `}{q.product_id && byId(q.product_id)?.name_ru}</p>
          <select value={q.status} onChange={(e) => inquiries.update(q.id, { status: e.target.value })}>
            <option value="new">Новая</option><option value="in_progress">В работе</option><option value="done">Закрыта</option>
          </select>
        </article>
      ))}
    </>
  );
}
