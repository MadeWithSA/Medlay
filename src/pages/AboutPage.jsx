import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Gem, TreePine, MapPin, Gift, Calculator } from 'lucide-react';
import CertificateCard from '../components/CertificateCard.jsx';
import { RatesTable } from '../components/MetalRatesModal.jsx';
import { useCurrency } from '../context/CurrencyContext.jsx';
import { useUI } from '../context/ToastContext.jsx';
import { useLang } from '../i18n/index.jsx';
import { supabase, store } from '../lib/supabase.js';

const reveal = { initial: { opacity: 0, y: 40 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '-60px' }, transition: { duration: 0.8 } };

// Третий раздел: о нас, деревья, конкурсы, курс доллара и золота
export default function AboutPage() {
  const { t } = useLang();
  const { rates } = useCurrency();
  const { open } = useUI();
  const [params] = useSearchParams();
  const cert = params.get('cert');
  const [query, setQuery] = useState(cert || '');
  // Публичный реестр: без имён владельцев, только посаженные деревья
  const [trees, setTrees] = useState(() => (supabase ? [] : store.get('certificates', [])
    .filter((c) => c.status === 'planted')
    .map(({ id, number, species, lat, lng, status }) => ({ id, number, species, lat, lng, status }))));

  useEffect(() => {
    if (supabase) supabase.rpc('tree_registry').then(({ data }) => setTrees((data || []).map((c) => ({ ...c, id: c.number }))));
  }, []);
  useEffect(() => {
    if (cert) setTimeout(() => document.getElementById('registry')?.scrollIntoView(), 400);
  }, [cert]);

  const list = trees.filter((c) => c.number.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <>
      <section className="page-hero tall" style={{ backgroundImage: 'url(/assets/backgrounds/hero/forest-moss-finale.jpg)' }}>
        <h1 className="rise">{t('about_title')}</h1>
      </section>

      <motion.section className="section about-teaser" {...reveal}>
        <p className="lead">{t('about_text')}</p>
        <ol className="steps">
          {[[Gem, 'step1'], [TreePine, 'step2'], [MapPin, 'step3']].map(([Icon, k]) => <li key={k}><Icon size={28} />{t(k)}</li>)}
        </ol>
      </motion.section>

      <motion.section className="section" id="registry" {...reveal}>
        <h2>{t('trees')}</h2>
        <p className="center big num">{trees.length} {t('trees_count')}</p>
        <input className="search-input narrow" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`${t('find_cert')} MD-0000-UZ`} />
        {list.length ? <div className="certs">{list.map((c) => <CertificateCard key={c.id} cert={c} />)}</div> : <p className="muted center">{t('registry_empty')}</p>}
      </motion.section>

      <motion.section className="section" {...reveal}>
        <div className="contest">
          <Gift size={32} />
          <h2>{t('contests')}</h2>
          <p>{t('contests_soon')}</p>
        </div>
      </motion.section>

      <motion.section className="section narrow-wide" {...reveal}>
        <h2>{t('rates_title')}</h2>
        <p className="center big num">1 USD = {Math.round(rates.UZS)} UZS</p>
        <p className="center muted">{t('per_gram')}</p>
        <div className="table-scroll"><RatesTable /></div>
        <p className="center"><button type="button" className="btn btn-gold" onClick={() => open('rates')}><Calculator size={16} /> {t('calculator')}</button></p>
      </motion.section>
    </>
  );
}
