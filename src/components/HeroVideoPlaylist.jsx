import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Play, Pause, Volume2, VolumeX, ChevronLeft, ChevronRight } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { useWorld } from '../context/ThemeContext.jsx';
import { useLang } from '../i18n/index.jsx';
import { hasVideo } from '../lib/supabase.js';

const POSTER_SECONDS = 8; // длительность кадра, пока видео нет

function Sparkles() {
  const ref = useRef(null);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    let raf;
    const resize = () => { canvas.width = canvas.clientWidth; canvas.height = canvas.clientHeight; };
    resize();
    window.addEventListener('resize', resize);
    const dots = Array.from({ length: 34 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 2.4 + 0.8, s: Math.random() * 0.8 + 0.4, p: Math.random() * 6.28 }));
    const draw = (time) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      dots.forEach((d) => {
        const a = Math.max(0, Math.sin((time / 1000) * d.s + d.p)) ** 6;
        const x = d.x * canvas.width;
        const y = ((d.y - time / 90000 * d.s) % 1 + 1) % 1 * canvas.height;
        ctx.strokeStyle = `rgba(255,244,214,${a * 0.85})`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(x - d.r * 4, y); ctx.lineTo(x + d.r * 4, y);
        ctx.moveTo(x, y - d.r * 4); ctx.lineTo(x, y + d.r * 4);
        ctx.stroke();
      });
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, []);
  return <canvas ref={ref} className="hero-canvas" aria-hidden="true" />;
}

export default function HeroVideoPlaylist() {
  const { videos } = useStore();
  const { t, L } = useLang();
  const list = videos.filter((v) => v.active);
  const [index, setIndex] = useState(0);
  const [slots, setSlots] = useState(() => [list[0], null]);
  const [front, setFront] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState({});
  const refs = [useRef(null), useRef(null)];
  const pending = useRef(null); // слой, который ждёт canplay

  const item = list[index % Math.max(1, list.length)];
  const usable = (v) => v && hasVideo(v.src) && !failed[v.src];
  useWorld(item?.world);

  const goTo = useCallback((i) => {
    if (!list.length) return;
    const next = (i + list.length) % list.length;
    const back = 1 - front;
    setIndex(next);
    setProgress(0);
    setSlots((s) => s.map((v, k) => (k === back ? list[next] : v)));
    const el = refs[back].current;
    // Если слой уже держит этот же ролик, событие canplay не повторится
    if (!usable(list[next]) || (el && slots[back]?.src === list[next].src && el.readyState >= 3)) {
      if (el) el.currentTime = 0;
      setFront(back);
    } else pending.current = back;
  }, [list, front, slots, failed]); // eslint-disable-line react-hooks/exhaustive-deps

  // Каталог из Supabase мог прийти позже первого рендера
  const signature = list.map((v) => v.id + v.src + v.poster).join();
  useEffect(() => {
    setIndex(0); setFront(0); setProgress(0); pending.current = null;
    setSlots([list[0], null]);
  }, [signature]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    refs.forEach((r, k) => {
      const el = r.current;
      if (!el) return;
      el.muted = muted || k !== front;
      if (k === front && playing) el.play().catch(() => {});
      else if (k !== front) setTimeout(() => el.pause(), 900); // после crossfade
      else el.pause();
    });
  }, [front, playing, muted, slots]); // eslint-disable-line react-hooks/exhaustive-deps

  // Режим постера: таймер заменяет onEnded, пока файла нет
  useEffect(() => {
    if (!playing || usable(item) || list.length < 2) return undefined;
    const id = setInterval(() => setProgress((p) => Math.min(1, p + 0.1 / POSTER_SECONDS)), 100);
    return () => clearInterval(id);
  }, [playing, item, failed, list.length]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (progress >= 1 && !usable(item)) goTo(index + 1); }, [progress]); // eslint-disable-line react-hooks/exhaustive-deps

  const ready = (k) => { if (pending.current === k) { pending.current = null; refs[k].current.currentTime = 0; setFront(k); } };
  const ended = () => {
    if (list.length === 1) { const el = refs[front].current; el.currentTime = 0; el.play().catch(() => {}); } else goTo(index + 1);
  };

  if (!item) return null;
  return (
    <section className="hero" data-world={item.world}>
      {slots.map((v, k) => v && (
        <div key={k} className={`hero-layer ${k === front ? 'on' : ''}`}>
          <img key={v.poster} className={usable(v) ? '' : 'kenburns'} src={v.poster} alt="" />
          {usable(v) && (
            <video ref={refs[k]} src={v.src} poster={v.poster} playsInline muted autoPlay={k === front} preload="auto"
              onCanPlay={() => ready(k)}
              onEnded={() => k === front && ended()}
              onTimeUpdate={(e) => k === front && setProgress(e.currentTarget.currentTime / (e.currentTarget.duration || 1))}
              onError={() => { setFailed((f) => ({ ...f, [v.src]: true })); if (pending.current === k) { pending.current = null; setFront(k); } }} />
          )}
        </div>
      ))}
      <div className="hero-shade" />
      <Sparkles />
      <div className="hero-copy">
        <AnimatePresence mode="wait">
          <motion.div key={item.id} initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -14 }} transition={{ duration: 0.45 }}>
            <p className="kicker">{L(item, 'subtitle')}</p>
            <h1>{L(item, 'title')}</h1>
            <Link className="btn btn-world" to={item.link || '/catalog'}>{t('explore')}</Link>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="hero-controls">
        <div className="segments">
          {list.map((v, i) => (
            <button type="button" key={v.id} onClick={() => goTo(i)} aria-label={L(v, 'title')} aria-current={i === index}>
              <i style={{ transform: `scaleX(${i < index ? 1 : i === index ? progress : 0})` }} />
              <span className="num">{String(i + 1).padStart(2, '0')}</span>
            </button>
          ))}
        </div>
        <button type="button" className="icon-btn" aria-label={t('prev')} onClick={() => goTo(index - 1)}><ChevronLeft size={18} /></button>
        <button type="button" className="icon-btn" aria-label={t(playing ? 'pause' : 'play')} onClick={() => setPlaying(!playing)}>{playing ? <Pause size={18} /> : <Play size={18} />}</button>
        <button type="button" className="icon-btn" aria-label={t('next')} onClick={() => goTo(index + 1)}><ChevronRight size={18} /></button>
        <button type="button" className="icon-btn" aria-label={t('sound')} aria-pressed={!muted} onClick={() => setMuted(!muted)}>{muted ? <VolumeX size={18} /> : <Volume2 size={18} />}</button>
      </div>
    </section>
  );
}
