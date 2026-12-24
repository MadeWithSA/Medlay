import { Link, useParams } from 'react-router-dom';
import PanoramaShowcase from '../components/PanoramaShowcase.jsx';
import Particles from '../components/Particles.jsx';
import NotFound from '../components/NotFound.jsx';
import { useWorld } from '../context/ThemeContext.jsx';
import { useLang } from '../i18n/index.jsx';
import { WORLDS } from '../data/worlds.js';

export default function WorldPage() {
  const { world: slug } = useParams();
  const { t } = useLang();
  const world = WORLDS.find((w) => w.slug === slug);
  useWorld(world?.slug);
  if (!world) return <NotFound />;

  return (
    <div className="world-page" data-world={slug}>
      <h1 className="sr-only">{t(world.key)}</h1>
      <nav className="world-switch">
        {WORLDS.map((w) => <Link key={w.slug} to={`/catalog/${w.slug}`} className={w.slug === slug ? 'on' : ''}>{t(w.key)}</Link>)}
      </nav>
      <PanoramaShowcase key={slug} world={slug} />
      <Particles type={world.particle} />
    </div>
  );
}
