import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { WORLDS } from '../data/worlds.js';
import { useLang } from '../i18n/index.jsx';

export default function WorldTiles() {
  const { t } = useLang();
  return (
    <div className="worlds">
      {WORLDS.map((w, i) => (
        <motion.div key={w.slug} className="world-cell" initial={{ opacity: 0, y: 48 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.7, delay: i * 0.12 }}>
          <Link to={`/catalog/${w.slug}`} className="world-tile" data-world={w.slug}>
            <img src={w.bg} alt="" />
            <span className="world-num num">0{i + 1}</span>
            <span className="world-text">
              <strong>{t(w.key)}</strong>
              <em>{w.brand}</em>
              <span className="world-go">{t('enter_world')} →</span>
            </span>
          </Link>
        </motion.div>
      ))}
    </div>
  );
}
