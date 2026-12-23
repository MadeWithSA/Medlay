import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { assetUrl } from '../data/seedCatalog.js';
import { useCurrency } from '../context/CurrencyContext.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { useLang } from '../i18n/index.jsx';

export default function SearchModal() {
  const { searchOpen, setSearchOpen, products } = useStore();
  const { formatPrice } = useCurrency();
  const { t, pick } = useLang();
  const [q, setQ] = useState('');

  const hits = useMemo(() => {
    const query = q.trim().toLowerCase();
    const list = query
      ? products.filter((p) =>
          `${p.name_ru} ${p.name_uz} ${p.name_en} ${p.col_name} ${p.specs} ${(p.stones || []).join(' ')}`.toLowerCase().includes(query)
        )
      : products.slice(0, 8);
    return list.slice(0, 12);
  }, [products, q]);

  if (!searchOpen) return null;

  return (
    <div className="modal-backdrop" onClick={() => setSearchOpen(false)}>
      <div className="modal-card wide-modal" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" onClick={() => setSearchOpen(false)}><X size={18} /></button>
        <h3 className="modal-title">{t.search_ph}</h3>
        <div className="search-input-line">
          <Search size={17} />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search_ph} />
        </div>
        <div className="search-results-list">
          {hits.map((p) => (
            <Link key={p.id} to={`/product/${p.slug}`} className="search-hit" onClick={() => setSearchOpen(false)}>
              <img src={assetUrl(p.image_url)} alt={pick(p, 'name')} />
              <div className="sh-copy">
                <strong>{pick(p, 'name')}</strong>
                <span>{p.col_name} • {p.specs}</span>
              </div>
              <div className="sh-price">{formatPrice(p.price_usd)}</div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
