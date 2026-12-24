import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext.jsx';
import { useCurrency } from '../context/CurrencyContext.jsx';
import { useUI } from '../context/ToastContext.jsx';
import { useLang } from '../i18n/index.jsx';
import { PANORAMAS } from '../data/seedCatalog.js';
import CUTOUT from '../data/cutoutBox.js';
import { PLACEHOLDER, resolveImage } from '../lib/supabase.js';
import { fromPrice } from '../lib/rates.js';
import { FavButton } from './ProductCard.jsx';

// Фон во весь экран. При наведении поверх украшения плавно проявляется его отдельный PNG.
export default function PanoramaShowcase({ world }) {
  const [active, setActive] = useState(null);
  const pointer = useRef(null);
  const wasActive = useRef(false);
  const navigate = useNavigate();
  const { hotspots, byId, addToCart, collections } = useStore();
  const { rates, money } = useCurrency();
  const { toast } = useUI();
  const { t, L } = useLang();
  const frames = PANORAMAS.filter((p) => p.collection === world);
  if (!frames.length) return null;
  const custom = frames.length === 1 && collections.find((c) => c.slug === world)?.panorama;

  // half: 0 или 1 для половины высокой картины, null для целого кадра
  const renderSpot = (h, half) => {
    const p = byId(h.product_id);
    if (!p) return null;
    const size = Number(h.size) || 25;
    const x = Number(h.x);
    const y = half === null ? Number(h.y) : (Number(h.y) - half * 50) * 2;
    const side = x < 36 ? 'left' : x > 64 ? 'right' : 'mid';
    const src = resolveImage(p.image);
    const [k, cx, cy] = CUTOUT[src] || [0.86, 50, 50];
    const open = () => navigate(`/product/${p.slug}`);
    const handlers = {
      onPointerEnter: (e) => e.pointerType === 'mouse' && setActive(h.id),
      onPointerDown: (e) => { pointer.current = e.pointerType; wasActive.current = active === h.id; },
      // на телефоне первое касание показывает украшение, второе открывает карточку
      onClick: () => (pointer.current === 'touch' && !wasActive.current ? setActive(h.id) : open()),
    };
    return (
      <div key={h.id} className={`spot ${active === h.id ? 'active' : ''} ${y > 60 ? 'up' : ''} ${size > 50 ? 'huge' : ''} ${src === PLACEHOLDER ? 'bare' : ''} ${side}`}
        style={{ left: `${x}%`, top: `${y}%`, width: `${size}%`, marginLeft: `${-size / 2}%`, marginTop: `${-size / 2}%` }}
        onPointerLeave={(e) => e.pointerType === 'mouse' && setActive(null)}
        onClick={(e) => e.stopPropagation()}>
        <button type="button" className="spot-hit" aria-label={L(p, 'name')} style={{ zIndex: 120 - Math.round(size) }} {...handlers}
          onFocus={() => !pointer.current && setActive(h.id)} onBlur={() => { pointer.current = null; }} />
        <span className="spot-halo" />
        {src !== PLACEHOLDER && (
          <span className="spot-piece">
            <img src={src} alt="" loading="lazy" style={{ width: `${100 / k}%`, transform: `translate(${-cx}%, ${-cy}%)` }} />
          </span>
        )}
        <button type="button" className="spot-price num" tabIndex={-1} {...handlers}>{t('from')} {money(fromPrice(p, rates))}</button>
        <div className="spot-card glass">
          <strong>{L(p, 'name')}</strong>
          <span className="num">{t('from')} {money(fromPrice(p, rates))}</span>
          <div className="row">
            <FavButton id={p.id} />
            <button type="button" className="btn btn-ghost btn-sm" onClick={open}>{t('details')}</button>
            <button type="button" className="btn btn-world btn-sm" onClick={() => addToCart(p.id) && toast(t('added'))}>{t('add')}</button>
          </div>
          <span className="muted small touch-only">{t('tap_again')}</span>
        </div>
      </div>
    );
  };

  return (
    <div className="stage" data-world={world} onClick={() => setActive(null)}>
      {frames.map((f, i) => {
        const spots = hotspots.filter((h) => h.panorama === f.id);
        const src = custom || f.image;
        const canSplit = f.split && (!custom || custom === f.image);
        if (canSplit) {
          return (
            <div key={f.id} className="pano-split">
              {[0, 1].map((half) => (
                <div key={half} className="pano half" style={{ aspectRatio: `${f.width} / ${f.height / 2}` }}>
                  <span className="pano-window"><img src={src} alt="" style={{ transform: `translateY(${-half * 50}%)` }} /></span>
                  {spots.filter((h) => (Number(h.y) < 50 ? 0 : 1) === half).map((h) => renderSpot(h, half))}
                </div>
              ))}
            </div>
          );
        }
        return (
          <div key={f.id} className="pano">
            <img className="pano-bg" src={src} width={f.width} height={f.height} alt="" loading={i ? 'lazy' : 'eager'} />
            {f.label && <span className="pano-label">{f.label}</span>}
            {spots.map((h) => renderSpot(h, null))}
          </div>
        );
      })}
    </div>
  );
}
