import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { assetUrl } from '../data/seedCatalog.js';
import { useStore } from '../context/StoreContext.jsx';
import { useLang } from '../i18n/index.jsx';

function DiamondSparkles({ color = '233, 207, 148' }) {
  const ref = useRef(null);
  const colorRef = useRef(color);
  colorRef.current = color;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let raf;
    const resize = () => {
      canvas.width = canvas.offsetWidth || window.innerWidth;
      canvas.height = canvas.offsetHeight || window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const pts = Array.from({ length: 42 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 1.9 + 0.4,
      vx: (Math.random() - 0.5) * 0.25,
      vy: -Math.random() * 0.28 - 0.06,
      a: Math.random() * 0.55 + 0.12,
    }));

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of pts) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < 0) p.y = canvas.height;
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${colorRef.current}, ${p.a})`;
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas className="hero-sparkles" ref={ref} aria-hidden="true" />;
}

export default function HeroVideoPlaylist() {
  const { heroVideos } = useStore();
  const { t, pick } = useLang();

  const playlist = useMemo(
    () => (heroVideos || []).filter((v) => v.active !== false).sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0)),
    [heroVideos]
  );

  const [index, setIndex] = useState(0);
  const [layer, setLayer] = useState(0); // 0 or 1 for seamless crossfade
  const [layerSrcs, setLayerSrcs] = useState([0, playlist.length > 1 ? 1 : 0]);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [videoFailed, setVideoFailed] = useState({});

  const ref0 = useRef(null);
  const ref1 = useRef(null);
  const refs = [ref0, ref1];

  const safeIdx = playlist.length > 0 ? index % playlist.length : 0;
  const current = playlist[safeIdx];

  const switchTo = useCallback((nextIdx) => {
    if (playlist.length === 0) return;
    const normalized = (nextIdx + playlist.length) % playlist.length;
    const nextLayer = layer === 0 ? 1 : 0;
    setLayerSrcs((prev) => {
      const copy = [...prev];
      copy[nextLayer] = normalized;
      return copy;
    });
    setIndex(normalized);
    setLayer(nextLayer);
    setProgress(0);
  }, [layer, playlist.length]);

  useEffect(() => {
    refs.forEach((r, idx) => {
      const vid = r.current;
      if (!vid) return;
      vid.muted = muted;
      if (idx === layer) {
        if (playing) {
          try { if (vid.currentTime > 0 && vid.ended) vid.currentTime = 0; } catch {}
          vid.play().catch(() => {});
        } else {
          vid.pause();
        }
      } else {
        vid.pause();
      }
    });
  }, [layer, index, playing, muted]);

  // Poster fallback timer if video fails to load (6s Ken Burns slide)
  useEffect(() => {
    if (!current || !videoFailed[current.id] || !playing) return;
    const id = window.setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          switchTo(safeIdx + 1);
          return 0;
        }
        return p + 1.6;
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [current, playing, safeIdx, switchTo, videoFailed]);

  if (!current) return null;

  const sparkleRgb =
    current.collection_slug === 'mafia-noir' ? '220, 96, 118'
      : current.collection_slug === 'royal-baroque' ? '232, 198, 112'
        : '215, 225, 240';

  const handleEnded = (lIdx) => {
    if (lIdx !== layer) return;
    switchTo(safeIdx + 1);
  };

  const handleTime = (lIdx, e) => {
    if (lIdx !== layer) return;
    const v = e.currentTarget;
    if (v.duration && Number.isFinite(v.duration)) {
      setProgress(Math.min(100, (v.currentTime / v.duration) * 100));
    }
  };

  return (
    <section className="hero-playlist" data-collection={current.collection_slug}>
      {[0, 1].map((lIdx) => {
        const item = playlist[layerSrcs[lIdx] % playlist.length];
        if (!item) return null;
        const src = assetUrl(item.video_url);
        const poster = assetUrl(item.poster_url);
        const failed = Boolean(videoFailed[item.id]);
        return (
          <div key={lIdx} className={`hero-layer${lIdx === layer ? ' active' : ''}`}>
            <img src={poster} alt="" className="hero-poster-kb" aria-hidden="true" />
            {!failed && (
              <video
                ref={refs[lIdx]}
                key={`${lIdx}-${src}`}
                className="hero-video"
                src={src}
                poster={poster}
                muted={muted}
                playsInline
                autoPlay={lIdx === layer}
                preload="auto"
                onEnded={() => handleEnded(lIdx)}
                onTimeUpdate={(e) => handleTime(lIdx, e)}
                onError={() => setVideoFailed((prev) => ({ ...prev, [item.id]: true }))}
              />
            )}
          </div>
        );
      })}

      <div className="hero-shade" />
      <DiamondSparkles color={sparkleRgb} />

      <div className="hero-copy container" key={current.id}>
        <span className="hero-eyebrow">{pick(current, 'eyebrow')}</span>
        <h1 className="hero-heading">{pick(current, 'title')}</h1>
        <p className="hero-sub">{pick(current, 'subtitle')}</p>
        <div className="hero-cta-group">
          <Link to={current.cta_link || `/collections/${current.collection_slug}`} className="btn-gold lg">
            {pick(current, 'cta_label')}
          </Link>
          <Link to="/catalog" className="btn-glass lg">{t.nav_catalog}</Link>
        </div>
      </div>

      <div className="hero-bottom-bar container">
        <div className="hero-segments">
          {playlist.map((v, i) => (
            <button
              key={v.id}
              type="button"
              className={`hero-seg${i === safeIdx ? ' active' : ''}`}
              onClick={() => switchTo(i)}
            >
              <span className="seg-label">0{i + 1} · {v.collection_slug.replace('-', ' ')}</span>
              <span className="seg-track">
                <span className="seg-fill" style={{ width: i === safeIdx ? `${progress}%` : i < safeIdx ? '100%' : '0%' }} />
              </span>
            </button>
          ))}
        </div>

        <div className="hero-controls">
          <button type="button" className="ctrl-circle" onClick={() => switchTo(safeIdx - 1)} aria-label="Prev">
            <ChevronLeft size={16} />
          </button>
          <button type="button" className="ctrl-pill" onClick={() => setPlaying((p) => !p)}>
            {playing ? <Pause size={14} /> : <Play size={14} />}
            <span>{playing ? t.pause : t.play}</span>
          </button>
          <button type="button" className="ctrl-circle" onClick={() => setMuted((m) => !m)} aria-label="Sound">
            {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </button>
          <button type="button" className="ctrl-circle" onClick={() => switchTo(safeIdx + 1)} aria-label="Next">
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </section>
  );
}
