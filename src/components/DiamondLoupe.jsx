import { useState } from 'react';
import { Search } from 'lucide-react';
import { useLang } from '../i18n/index.jsx';

export default function DiamondLoupe({ src, alt, fallbackSrc }) {
  const { t } = useLang();
  const [pos, setPos] = useState({ x: 50, y: 50, active: false });
  const [imgSrc, setImgSrc] = useState(src);

  const onMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setPos({ x, y, active: true });
  };

  return (
    <div
      className="loupe-stage"
      onMouseMove={onMove}
      onMouseEnter={() => setPos((p) => ({ ...p, active: true }))}
      onMouseLeave={() => setPos((p) => ({ ...p, active: false }))}
    >
      <img
        src={imgSrc}
        alt={alt}
        className="loupe-main-img"
        onError={() => {
          if (fallbackSrc && imgSrc !== fallbackSrc) setImgSrc(fallbackSrc);
        }}
      />
      {pos.active && (
        <div
          className="loupe-lens"
          style={{
            left: `${pos.x}%`,
            top: `${pos.y}%`,
            backgroundImage: `url(${imgSrc})`,
            backgroundPosition: `${pos.x}% ${pos.y}%`,
            backgroundSize: '230%',
          }}
        />
      )}
      <div className="loupe-hint">
        <Search size={12} />
        <span>{t.loupe_hint}</span>
      </div>
    </div>
  );
}
