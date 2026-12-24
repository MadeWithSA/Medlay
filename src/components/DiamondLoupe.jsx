import { useState } from 'react';
import { useLang } from '../i18n/index.jsx';

const ZOOM = 2.8;
const SIZE = 170;

export default function DiamondLoupe({ src, alt }) {
  const [pos, setPos] = useState(null);
  const { t } = useLang();
  const move = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    setPos(x < 0 || y < 0 || x > r.width || y > r.height ? null : { x, y, w: r.width, h: r.height });
  };
  return (
    <figure className="loupe-wrap">
      <div className="loupe-stage" onPointerMove={move} onPointerDown={move} onPointerLeave={() => setPos(null)}>
        <img src={src} alt={alt} draggable="false" />
        {pos && (
          <div className="loupe" style={{
            left: pos.x - SIZE / 2, top: pos.y - SIZE / 2, width: SIZE, height: SIZE,
            backgroundImage: `url("${src}")`, backgroundSize: `${pos.w * ZOOM}px ${pos.h * ZOOM}px`,
            backgroundPosition: `${SIZE / 2 - pos.x * ZOOM}px ${SIZE / 2 - pos.y * ZOOM}px`,
          }} />
        )}
      </div>
      <figcaption className="muted small center">{t('loupe')}</figcaption>
    </figure>
  );
}
