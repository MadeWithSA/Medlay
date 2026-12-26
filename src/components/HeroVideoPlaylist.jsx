import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Play, Pause, ChevronLeft, ChevronRight } from 'lucide-react';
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
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;
    let raf;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      canvas.height = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);
    const dots = Array.from({ length: 34 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 2.4 + 0.8, s: Math.random() * 0.8 + 0.4, p: Math.random() * 6.28 }));
    const draw = (time) => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);
      dots.forEach((d) => {
        const a = Math.max(0, Math.sin((time / 1000) * d.s + d.p)) ** 6;
        const x = d.x * w;
        const y = ((d.y - (time / 90000) * d.s) % 1 + 1) % 1 * h;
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

function forceMute(el) {
  if (!el) return;
  el.muted = true;
  el.defaultMuted = true;
  el.volume = 0;
}

export default function HeroVideoPlaylist() {
  const { videos } = useStore();
  const { t, L } = useLang();
  const list = videos.filter((v) => v.active);
  const [index, setIndex] = useState(0);
  const [slots, setSlots] = useState(() => [list[0], null]);
  const [front, setFront] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState({});
  const refs = [useRef(null), useRef(null)];
  const pending = useRef(null); // слой, который ждёт canplay
  const pauseTimers = useRef([null, null]);

  const safeIdx = list.length ? index % list.length : 0;
  const item = list[safeIdx];
  const usable = (v) => v && hasVideo(v.src) && !failed[v.src];
  useWorld(item?.world);

  const clearPauseTimer = (k) => {
    if (pauseTimers.current[k]) {
      clearTimeout(pauseTimers.current[k]);
      pauseTimers.current[k] = null;
    }
  };

  const goTo = useCallback((i) => {
    if (!list.length) return;
    const next = ((i % list.length) + list.length) % list.length;
    const back = 1 - front;
    clearPauseTimer(back);
    setIndex(next);
    setProgress(0);
    pending.current = null;
    setSlots((s) => s.map((v, k) => (k === back ? list[next] : v)));
    const el = refs[back].current;
    // Если слой уже держит этот же ролик, событие canplay не повторится
    if (!usable(list[next]) || (el && slots[back]?.src === list[next].src && el.readyState >= 3)) {
      if (el) { forceMute(el); el.currentTime = 0; }
      setFront(back);
    } else {
      pending.current = back;
    }
  }, [list, front, slots, failed]); // eslint-disable-line react-hooks/exhaustive-deps

  // Каталог из Supabase мог прийти позже первого рендера
  const signature = list.map((v) => v.id + v.src + v.poster).join();
  useEffect(() => {
    clearPauseTimer(0);
    clearPauseTimer(1);
    setIndex(0); setFront(0); setProgress(0); pending.current = null;
    setSlots([list[0], null]);
  }, [signature]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    refs.forEach((r, k) => {
      const el = r.current;
      if (!el) return;
      forceMute(el);
      clearPauseTimer(k);
      if (k === front && playing) {
        el.play().catch(() => {});
      } else if (k !== front) {
        pauseTimers.current[k] = setTimeout(() => {
          if (refs[k].current) refs[k].current.pause();
          pauseTimers.current[k] = null;
        }, 900); // после crossfade
      } else {
        el.pause();
      }
    });
    return () => {
      clearPauseTimer(0);
      clearPauseTimer(1);
    };
  }, [front, playing, slots]); // eslint-disable-line react-hooks/exhaustive-deps

  // Режим постера: таймер заменяет onEnded, пока файла нет
  useEffect(() => {
    if (!playing || usable(item) || list.length < 2) return undefined;
    const id = setInterval(() => setProgress((p) => Math.min(1, p + 0.1 / POSTER_SECONDS)), 100);
    return () => clearInterval(id);
  }, [playing, item, failed, list.length]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (progress >= 1 && !usable(item)) goTo(safeIdx + 1); }, [progress]); // eslint-disable-line react-hooks/exhaustive-deps

  const ready = (k) => {
    const el = refs[k].current;
    forceMute(el);
    if (pending.current === k && el) {
      pending.current = null;
      el.currentTime = 0;
      setFront(k);
    }
  };
  const ended = () => {
    if (list.length === 1) {
      const el = refs[front].current;
      if (el) { forceMute(el); el.currentTime = 0; el.play().catch(() => {}); }
    } else goTo(safeIdx + 1);
  };

  if (!item) return null;
  return (
    <section className="hero" data-world={item.world}>
      {slots.map((v, k) => v && (
        <div key={k} className={`hero-layer ${k === front ? 'on' : ''}`}>
          <img key={v.poster} className={usable(v) ? '' : 'kenburns'} src={v.poster} alt="" />
          {usable(v) && (
            <video
              ref={refs[k]}
              src={v.src}
              poster={v.poster}
              playsInline
              muted
              loop={list.length === 1}
              autoPlay={k === front}
              preload="auto"
              onLoadedMetadata={(e) => forceMute(e.currentTarget)}
              onVolumeChange={(e) => { if (!e.currentTarget.muted || e.currentTarget.volume !== 0) forceMute(e.currentTarget); }}
              onCanPlay={() => ready(k)}
              onEnded={() => k === front && ended()}
              onTimeUpdate={(e) => {
                if (k !== front) return;
                const d = e.currentTarget.duration;
                if (Number.isFinite(d) && d > 0) setProgress(Math.min(1, e.currentTarget.currentTime / d));
              }}
              onError={() => {
                setFailed((f) => ({ ...f, [v.src]: true }));
                if (pending.current === k) { pending.current = null; setFront(k); }
              }}
            />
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
      {list.length > 1 && (
        <div className="hero-controls">
          <div className="segments">
            {list.map((v, i) => (
              <button type="button" key={v.id} onClick={() => goTo(i)} aria-label={L(v, 'title')} aria-current={i === safeIdx}>
                <i style={{ transform: `scaleX(${i < safeIdx ? 1 : i === safeIdx ? progress : 0})` }} />
                <span className="num">{String(i + 1).padStart(2, '0')}</span>
              </button>
            ))}
          </div>
          <button type="button" className="icon-btn hero-ctrl-btn" aria-label={t('prev')} onClick={() => goTo(safeIdx - 1)}><ChevronLeft size={18} /></button>
          <button type="button" className="icon-btn hero-ctrl-btn" aria-label={t(playing ? 'pause' : 'play')} onClick={() => setPlaying(!playing)}>{playing ? <Pause size={18} /> : <Play size={18} />}</button>
          <button type="button" className="icon-btn hero-ctrl-btn" aria-label={t('next')} onClick={() => goTo(safeIdx + 1)}><ChevronRight size={18} /></button>
        </div>
      )}
    </section>
  );
}
