import { useState } from 'react';
import { useStore } from '../../context/StoreContext.jsx';
import { useUI } from '../../context/ToastContext.jsx';
import { uploadFile } from '../../lib/supabase.js';
import { PANORAMAS, GALLERY } from '../../data/seedCatalog.js';

export default function HotspotsAdmin() {
  const { products, byId, hotspots, collections, saveRow, removeRow } = useStore();
  const { toast } = useUI();
  const [panoId, setPanoId] = useState(PANORAMAS[0].id);
  const [selected, setSelected] = useState(null);
  const [draft, setDraft] = useState(null);
  const pano = PANORAMAS.find((p) => p.id === panoId);
  const collection = collections.find((c) => c.slug === pano.collection);
  const single = PANORAMAS.filter((p) => p.collection === pano.collection).length === 1;
  const image = (single && collection?.panorama) || pano.image;
  const spots = hotspots.filter((h) => h.panorama === panoId);
  const current = draft && draft.id === selected ? draft : spots.find((h) => h.id === selected);

  const run = async (action, message) => {
    try { await action(); if (message) toast(message); } catch (e) { toast(e.message); }
  };
  const place = (e) => {
    if (!current) { toast('Сначала выберите точку или добавьте новую'); return; }
    const r = e.currentTarget.getBoundingClientRect();
    setDraft({ ...current, x: Math.round(((e.clientX - r.left) / r.width) * 1000) / 10, y: Math.round(((e.clientY - r.top) / r.height) * 1000) / 10 });
  };
  const add = (productId) => {
    if (!productId) return;
    const id = `${panoId}:${productId}`;
    run(async () => { await saveRow('panorama_hotspots', { id, panorama: panoId, product_id: productId, x: 50, y: 50, size: 25 }); setSelected(id); setDraft(null); }, 'Точка добавлена в центр, кликните по панораме');
  };
  const setBackground = (url) => run(() => saveRow('collections', { ...collection, panorama: url }), 'Фон сохранён, проверьте положение точек');

  return (
    <div className="hotspot-admin">
      <div className="form">
        <label>Панорама<select value={panoId} onChange={(e) => { setPanoId(e.target.value); setSelected(null); setDraft(null); }}>{PANORAMAS.map((p) => <option key={p.id}>{p.id}</option>)}</select></label>
        {single && (
          <>
            <label>Фон из галереи<select value={image} onChange={(e) => setBackground(e.target.value)}>
              {!GALLERY.some((g) => g.image === image) && <option value={image}>{image === pano.image ? 'стандартный фон' : 'загруженный файл'}</option>}
              {GALLERY.map((g) => <option key={g.image} value={g.image}>{g.title}</option>)}
            </select></label>
            <label>или загрузить фон<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => e.target.files[0] && run(async () => setBackground(await uploadFile('jewelry-media', e.target.files[0])))} /></label>
          </>
        )}
        <label>Добавить точку для изделия<select value="" onChange={(e) => add(e.target.value)}>
          <option value="">выберите…</option>
          {products.filter((p) => !spots.some((s) => s.product_id === p.id)).map((p) => <option key={p.id} value={p.id}>{p.collection} · {p.name_ru}</option>)}
        </select></label>
        <ul className="spot-list">
          {spots.map((h) => (
            <li key={h.id}><button type="button" className={selected === h.id ? 'on' : ''} onClick={() => { setSelected(h.id); setDraft(null); }}>{byId(h.product_id)?.name_ru || h.product_id} <span className="num muted">{h.x} / {h.y}</span></button></li>
          ))}
        </ul>
        {current && (
          <>
            <div className="grid-2">
              {['x', 'y'].map((k) => <label key={k}>{k.toUpperCase()} %<input type="number" min="0" max="100" step="0.1" value={current[k]} onChange={(e) => setDraft({ ...current, [k]: Number(e.target.value) })} /></label>)}
            </div>
            <label>Размер подсветки: {current.size || 25}%<input type="range" min="5" max="100" value={current.size || 25} onChange={(e) => setDraft({ ...current, size: Number(e.target.value) })} /></label>
            <label>Изделие<select value={current.product_id} onChange={(e) => setDraft({ ...current, product_id: e.target.value })}>{products.map((p) => <option key={p.id} value={p.id}>{p.name_ru}</option>)}</select></label>
            <div className="row">
              <button type="button" className="btn btn-gold btn-sm" onClick={() => run(async () => { await saveRow('panorama_hotspots', current); setDraft(null); }, 'Сохранено')}>Сохранить точку</button>
              <button type="button" className="link" onClick={() => run(async () => { await removeRow('panorama_hotspots', current.id); setSelected(null); })}>Удалить</button>
            </div>
          </>
        )}
      </div>
      <div className="pano editor" onClick={place}>
        <img className="pano-bg" src={image} alt={panoId} />
        {current && <span className="pin-area" style={{ left: `${current.x}%`, top: `${current.y}%`, width: `${current.size || 25}%` }} />}
        {spots.map((h) => {
          const s = current?.id === h.id ? current : h;
          return <span key={h.id} className={`pin ${selected === h.id ? 'on' : ''}`} style={{ left: `${s.x}%`, top: `${s.y}%` }} data-size={s.size || 25} title={byId(s.product_id)?.name_ru} />;
        })}
      </div>
    </div>
  );
}
