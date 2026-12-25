import { useState } from 'react';
import { useStore } from '../../context/StoreContext.jsx';
import { useUI } from '../../context/ToastContext.jsx';
import { uploadFile } from '../../lib/supabase.js';
import { ALLOYS } from '../../lib/rates.js';
import { Img } from '../ProductCard.jsx';

const TYPES = ['ring', 'earrings', 'necklace', 'brooch', 'bracelet', 'cufflinks', 'art'];
const STONES = ['diamond', 'ruby', 'sapphire', 'emerald', 'onyx', 'aquamarine'];
const NUMBERS = ['weight_g', 'base_price_usd', 'old_price_usd', 'carat', 'sort'];

const blank = (sort) => ({
  id: `p-${Date.now()}`, slug: '', collection: 'botanical', line: '', type: 'ring', name_ru: '', name_uz: '', name_en: '', desc_ru: '', desc_uz: '', desc_en: '',
  image: '', alloy: 'y750', weight_g: 5, base_price_usd: 1000, old_price_usd: 0, stones: ['diamond'], carat: 1, clarity: 'VS1', color: 'F', cut: 'Excellent',
  cert_no: '', is_bestseller: false, in_stock: true, related_ids: [], sort,
});

function Form({ initial, onDone }) {
  const { products, collections, saveRow } = useStore();
  const { toast } = useUI();
  const [row, setRow] = useState(initial);
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setRow((r) => ({ ...r, [k]: v }));
  const field = (k, label, props = {}) => (
    <label>{label}<input value={row[k] ?? ''} onChange={(e) => set(k, e.target.value)} {...props} /></label>
  );
  const choice = (k, label, options) => (
    <label>{label}<select value={row[k]} onChange={(e) => set(k, e.target.value)}>{options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}</select></label>
  );

  const upload = async (file) => {
    if (!file) return;
    setBusy(true);
    try { set('image', await uploadFile('jewelry-media', file)); } catch (e) { toast(e.message); }
    setBusy(false);
  };

  const submit = async (e) => {
    e.preventDefault();
    const clean = { ...row, slug: row.slug || row.id, cert_no: row.cert_no || null };
    NUMBERS.forEach((k) => { clean[k] = Number(clean[k]) || 0; });
    if (products.some((p) => p.slug === clean.slug && p.id !== clean.id)) { toast('Такой slug уже есть'); return; }
    try { await saveRow('products', clean); toast('Сохранено'); onDone(); } catch (err) { toast(err.message); }
  };

  return (
    <form className="form glass admin-form" onSubmit={submit}>
      <div className="grid-3">
        {['ru', 'uz', 'en'].map((l) => (
          <div key={l}>
            {field(`name_${l}`, `Название ${l.toUpperCase()}`, { required: true })}
            <label>Описание {l.toUpperCase()}<textarea rows={3} value={row[`desc_${l}`] || ''} onChange={(e) => set(`desc_${l}`, e.target.value)} /></label>
          </div>
        ))}
      </div>
      <div className="grid-3">
        {field('slug', 'Slug (адрес страницы)', { pattern: '[a-z0-9]+(?:-[a-z0-9]+)*' })}
        {choice('collection', 'Коллекция', collections.map((c) => [c.slug, c.name]))}
        {field('line', 'Линия')}
        {choice('type', 'Тип', TYPES.map((v) => [v, v]))}
        {choice('alloy', 'Сплав и проба', Object.entries(ALLOYS).map(([k, a]) => [k, a.ru]))}
        {field('weight_g', 'Вес, г', { type: 'number', step: '0.1', min: 0.1, required: true })}
        {field('base_price_usd', 'Базовая цена, $', { type: 'number', min: 1, required: true })}
        {field('old_price_usd', 'Цена до скидки, $', { type: 'number', min: 0 })}
        {field('carat', 'Караты', { type: 'number', step: '0.1', min: 0 })}
        {field('cut', 'Огранка')}
        {field('color', 'Цвет')}
        {field('clarity', 'Чистота')}
        {field('cert_no', 'Номер IGI / GIA (только настоящий)')}
        {field('sort', 'Порядок', { type: 'number' })}
      </div>
      <fieldset><legend>Камни</legend>
        <div className="checks">{STONES.map((s) => (
          <label key={s}><input type="checkbox" checked={row.stones.includes(s)} onChange={(e) => set('stones', e.target.checked ? [...row.stones, s] : row.stones.filter((x) => x !== s))} />{s}</label>
        ))}</div>
      </fieldset>
      <div className="row">
        <Img src={row.image} alt="" className="thumb" />
        <label>Прозрачный PNG<input type="file" accept="image/png,image/webp" onChange={(e) => upload(e.target.files[0])} /></label>
        {field('image', 'или путь / URL', { required: true })}
      </div>
      <div className="checks">
        <label><input type="checkbox" checked={row.is_bestseller} onChange={(e) => set('is_bestseller', e.target.checked)} />Бестселлер</label>
        <label><input type="checkbox" checked={row.in_stock} onChange={(e) => set('in_stock', e.target.checked)} />В наличии</label>
      </div>
      <label>Рекомендовать вместе (Ctrl / ⌘ для нескольких)
        <select multiple size={7} value={row.related_ids} onChange={(e) => set('related_ids', [...e.target.selectedOptions].map((o) => o.value))}>
          {products.filter((p) => p.id !== row.id).map((p) => <option key={p.id} value={p.id}>{p.collection} · {p.name_ru}</option>)}
        </select>
      </label>
      <div className="row"><button className="btn btn-gold" disabled={busy}>Сохранить</button><button type="button" className="btn btn-ghost" onClick={onDone}>Отмена</button></div>
    </form>
  );
}

export default function ProductsAdmin() {
  const { products, removeRow } = useStore();
  const { toast } = useUI();
  const [editing, setEditing] = useState(null);
  const [q, setQ] = useState('');
  if (editing) return <Form initial={editing} onDone={() => setEditing(null)} />;
  const remove = async (p) => {
    if (!window.confirm(`Удалить «${p.name_ru}»?`)) return;
    try { await removeRow('products', p.id); } catch (e) { toast(e.message); }
  };
  return (
    <>
      <div className="row between">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск" />
        <button type="button" className="btn btn-gold" onClick={() => setEditing(blank(products.length + 1))}>Добавить украшение</button>
      </div>
      <div className="table-scroll">
        <table className="table">
          <tbody>
            {products.filter((p) => {
              const needle = q.trim().toLowerCase();
              if (!needle) return true;
              return [p.name_ru, p.name_uz, p.name_en, p.collection, p.line].some((s) => (s || '').toLowerCase().includes(needle));
            }).map((p) => (
              <tr key={p.id}>
                <td><Img src={p.image} alt="" className="thumb" /></td>
                <td>{p.name_ru}<div className="muted small">{p.collection} · {ALLOYS[p.alloy]?.ru}</div></td>
                <td className="num">${p.base_price_usd}</td>
                <td>{p.in_stock ? 'В наличии' : 'Нет'}{p.is_bestseller ? ' · ★' : ''}</td>
                <td>
                  <button type="button" className="link" onClick={() => setEditing({ ...p, stones: [...p.stones], related_ids: [...(p.related_ids || [])] })}>Изменить</button>
                  <button type="button" className="link" onClick={() => remove(p)}>Удалить</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
