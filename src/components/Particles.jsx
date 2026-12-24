// Лепестки, искры, золотая пыль или снег. Только CSS, позиции постоянные между рендерами.
const DOTS = Array.from({ length: 22 }, (_, i) => ({
  left: `${(i * 37 + 11) % 100}%`,
  animationDelay: `${-((i * 1.7) % 14)}s`,
  animationDuration: `${11 + ((i * 3) % 9)}s`,
  '--s': 0.5 + ((i * 7) % 10) / 10,
}));

export default function Particles({ type }) {
  return (
    <div className={`particles ${type}`} aria-hidden="true">
      {DOTS.map((style, i) => <i key={i} style={style} />)}
    </div>
  );
}
