import { useEffect, useState } from 'react';
import { useStore } from '../../context/StoreContext.jsx';
import { useUI } from '../../context/ToastContext.jsx';
import { uploadFile, hasVideo } from '../../lib/supabase.js';
import { ArrowUp, ArrowDown, VolumeX } from 'lucide-react';

function VideoRow({ video, index, total, onMove }) {
  const { saveRow, removeRow, collections } = useStore();
  const { toast } = useUI();
  const [row, setRow] = useState(video);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setRow((r) => ({ ...r, sort: video.sort, active: video.active }));
  }, [video.sort, video.active]);

  const set = (k, v) => setRow((r) => ({ ...r, [k]: v }));
  const run = async (action, message) => {
    setBusy(true);
    try { await action(); if (message) toast(message); } catch (e) { toast(e.message); }
    setBusy(false);
  };
  const input = (k, label) => <label>{label}<input value={row[k] || ''} onChange={(e) => set(k, e.target.value)} /></label>;
  return (
    <form className="form glass admin-form" onSubmit={(e) => { e.preventDefault(); run(() => saveRow('hero_videos', { ...row, sort: video.sort }), 'Сохранено'); }}>
      <div className="row between">
        <div className="row">
          <img src={row.poster} alt="" className="thumb" />
          <b>#{index + 1}</b>
          <span className="muted small">{hasVideo(row.src) ? row.src : 'видеофайла нет, показывается постер'}</span>
          <span className="muted-badge"><VolumeX size={12} /> без звука</span>
        </div>
        <div className="row">
          <button type="button" className="icon-btn" aria-label="Выше" disabled={index === 0 || busy} onClick={() => onMove(index, -1)}><ArrowUp size={16} /></button>
          <button type="button" className="icon-btn" aria-label="Ниже" disabled={index === total - 1 || busy} onClick={() => onMove(index, 1)}><ArrowDown size={16} /></button>
          <label className="checks"><input type="checkbox" checked={row.active} onChange={(e) => { set('active', e.target.checked); run(() => saveRow('hero_videos', { ...row, sort: video.sort, active: e.target.checked })); }} />Включено</label>
        </div>
      </div>
      <div className="grid-3">
        {['ru', 'uz', 'en'].map((l) => <div key={l}>{input(`title_${l}`, `Заголовок ${l.toUpperCase()}`)}{input(`subtitle_${l}`, `Описание ${l.toUpperCase()}`)}</div>)}
      </div>
      <div className="grid-3">
        {input('src', 'Видео: путь или URL')}
        <label>Загрузить .mp4<input type="file" accept="video/mp4" onChange={(e) => e.target.files[0] && run(async () => set('src', await uploadFile('hero-videos', e.target.files[0])), 'Загружено, нажмите «Сохранить»')} /></label>
        {input('poster', 'Постер')}
        {input('link', 'Ссылка кнопки')}
        <label>Палитра<select value={row.world} onChange={(e) => set('world', e.target.value)}>{collections.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></label>
      </div>
      <div className="row">
        <button className="btn btn-gold btn-sm" disabled={busy}>Сохранить</button>
        <button type="button" className="link" onClick={() => window.confirm('Удалить ролик?') && run(() => removeRow('hero_videos', video.id))}>Удалить</button>
      </div>
    </form>
  );
}

export default function VideosAdmin() {
  const { videos, saveRow } = useStore();
  const { toast } = useUI();
  const move = async (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= videos.length) return;
    const reordered = [...videos];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(target, 0, moved);
    try {
      await Promise.all(reordered.map((v, i) => saveRow('hero_videos', { ...v, sort: i + 1 })));
    } catch (e) { toast(e.message); }
  };
  const add = () => saveRow('hero_videos', {
    id: `v-${Date.now()}`, sort: Math.max(0, ...videos.map((v) => v.sort)) + 1, active: false, src: '', poster: '/assets/backgrounds/hero/hero-canopy.jpg',
    world: 'botanical', link: '/catalog', title_ru: 'Новый ролик', title_uz: 'Yangi video', title_en: 'New film', subtitle_ru: '', subtitle_uz: '', subtitle_en: '',
  }).catch((e) => toast(e.message));
  return (
    <>
      <button type="button" className="btn btn-gold" onClick={add}>Добавить видео</button>
      {videos.map((v, i) => <VideoRow key={v.id} video={v} index={i} total={videos.length} onMove={move} />)}
    </>
  );
}
