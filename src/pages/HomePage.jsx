import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Truck, ShieldCheck, TreePine, Award } from 'lucide-react';
import HeroVideoPlaylist from '../components/HeroVideoPlaylist.jsx';
import WorldTiles from '../components/WorldTiles.jsx';
import ProductCard, { Img } from '../components/ProductCard.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { useCurrency } from '../context/CurrencyContext.jsx';
import { useUI } from '../context/ToastContext.jsx';
import { useLang } from '../i18n/index.jsx';
import { LOOKS } from '../data/seedCatalog.js';
import { WORLDS } from '../data/worlds.js';

const reveal = { initial: { opacity: 0, y: 40 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '-60px' }, transition: { duration: 0.8 } };

// Число плавно «набегает», когда появляется на экране
function Counter({ to, suffix = '' }) {
  const ref = useRef(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    let raf;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const tick = (now) => {
        const k = Math.min(1, (now - start) / 1400);
        setN(Math.round(to * (1 - (1 - k) ** 3)));
        if (k < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    if (!ref.current) return undefined;
    io.observe(ref.current);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [to]);
  return <b ref={ref} className="num">{n}{suffix}</b>;
}

export default function HomePage() {
  const { products, byId, addToCart } = useStore();
  const { money } = useCurrency();
  const { toast } = useUI();
  const { t, L } = useLang();

  const buyLook = (look) => {
    const added = look.items.filter((id) => addToCart(id)).length;
    if (added) toast(`${t('added')}: ${added}`);
  };

  return (
    <>
      <HeroVideoPlaylist />

      <motion.section className="section about-teaser" {...reveal}>
        <p className="kicker center">{t('facts')}</p>
        <h2>{t('about_title')}</h2>
        <p className="lead">{t('about_text')}</p>
        <div className="facts">
          <div><Counter to={products.length} /><span>{t('f_pieces')}</span></div>
          <div><Counter to={WORLDS.length} /><span>{t('f_worlds')}</span></div>
          <div><Counter to={1} /><span>{t('f_tree')}</span></div>
          <div><Counter to={75} suffix="%" /><span>{t('f_gold')}</span></div>
        </div>
        <p className="center"><Link className="btn btn-ghost" to="/about">{t('read_more')}</Link></p>
      </motion.section>

      <ul className="advantages">
        {[[Truck, 'adv1'], [ShieldCheck, 'adv2'], [TreePine, 'adv3'], [Award, 'adv4']].map(([Icon, k]) => <li key={k}><Icon size={20} />{t(k)}</li>)}
      </ul>

      <section className="section">
        <h2>{t('choose_world')}</h2>
        <WorldTiles />
      </section>

      <section className="section">
        <h2>{t('bestsellers')}</h2>
        <div className="grid">{products.filter((p) => p.is_bestseller).slice(0, 8).map((p) => <ProductCard key={p.id} product={p} />)}</div>
      </section>

      <motion.section className="section" {...reveal}>
        <h2>{t('looks')}</h2>
        <div className="looks">
          {LOOKS.map((look) => {
            const items = look.items.map(byId).filter(Boolean);
            // База — цена в сплаве по умолчанию, ровно как при добавлении в корзину
            const full = items.reduce((s, p) => s + Number(p.base_price_usd), 0);
            return (
              <article key={look.id} className="look" data-world={look.collection}>
                <h3>{look.name}</h3>
                <div className="look-items">
                  {items.map((p) => <Link key={p.id} to={`/product/${p.slug}`} title={L(p, 'name')}><Img src={p.image} alt={L(p, 'name')} /></Link>)}
                </div>
                <p className="num">{t('set_total')}: <s className="muted">{money(full)}</s> <b>{money(full * 0.95)}</b></p>
                <button type="button" className="btn btn-world" onClick={() => buyLook(look)}>{t('buy_set')}</button>
              </article>
            );
          })}
        </div>
      </motion.section>

      <section className="finale">
        <motion.div {...reveal}>
          <h2>{t('finale_title')}</h2>
          <p>{t('finale_text')}</p>
          <Link to="/about" className="btn btn-gold">{t('about')}</Link>
        </motion.div>
      </section>
    </>
  );
}
