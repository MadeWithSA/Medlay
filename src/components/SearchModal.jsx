import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext.jsx';
import { useCurrency } from '../context/CurrencyContext.jsx';
import { useUI } from '../context/ToastContext.jsx';
import { useLang, DICTS } from '../i18n/index.jsx';
import { fromPrice } from '../lib/rates.js';
import { Img } from './ProductCard.jsx';

export default function SearchModal() {
  const [q, setQ] = useState('');
  const { products } = useStore();
  const { rates, money } = useCurrency();
  const { close } = useUI();
  const { t, L } = useLang();
  const needle = q.trim().toLowerCase();
  // Поиск сразу по всем трём языкам
  const hay = (p) => [p.name_ru, p.name_uz, p.name_en, p.collection.replace('-', ' '), p.line,
    ...p.stones.flatMap((s) => Object.values(DICTS).map((d) => d[s])), ...Object.values(DICTS).map((d) => d[p.type])].join(' ').toLowerCase();
  const found = needle ? products.filter((p) => needle.split(/\s+/).every((w) => hay(p).includes(w))).slice(0, 12) : [];
  return (
    <>
      <h3>{t('search')}</h3>
      <input autoFocus className="search-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search_ph')} />
      <div className="search-list">
        {found.map((p) => (
          <Link key={p.id} to={`/product/${p.slug}`} onClick={close}>
            <Img src={p.image} alt="" />
            <span>{L(p, 'name')}</span>
            <span className="num muted">{t('from')} {money(fromPrice(p, rates))}</span>
          </Link>
        ))}
        {needle && !found.length && <p className="muted">{t('empty')}</p>}
      </div>
    </>
  );
}
