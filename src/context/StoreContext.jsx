import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase, store } from '../lib/supabase.js';
import { COLLECTIONS, PRODUCTS, HOTSPOTS, HERO_VIDEOS, PROMOS } from '../data/seedCatalog.js';
import { ALLOYS, priceFor, cartTotals } from '../lib/rates.js';
import { notifyOrder } from '../lib/telegram.js';
import { useCurrency } from './CurrencyContext.jsx';
import { useAuth } from './AuthContext.jsx';

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

const SEED = { products: PRODUCTS, collections: COLLECTIONS, panorama_hotspots: HOTSPOTS, hero_videos: HERO_VIDEOS, promo_codes: PROMOS };
const LIVE = ['collections', 'products', 'hero_videos', 'panorama_hotspots', 'promo_codes'];

export function StoreProvider({ children }) {
  const { rates, currency } = useCurrency();
  const { user } = useAuth();
  const [data, setData] = useState(() => (supabase ? SEED : { ...SEED, ...store.get('db2', {}) }));
  const [cart, setCart] = useState(() => store.get('cart', []));
  const [favorites, setFavorites] = useState(() => store.get('favorites', []));

  useEffect(() => { store.set('cart', cart); }, [cart]);
  useEffect(() => { store.set('favorites', favorites); }, [favorites]);

  const load = useCallback(async (table) => {
    const { data: rows, error } = await supabase.from(table).select('*');
    // При ошибке или пустом каталоге остаются стартовые данные
    if (!error && rows && (rows.length || table === 'promo_codes')) setData((d) => ({ ...d, [table]: rows }));
  }, []);

  useEffect(() => {
    if (!supabase) return undefined;
    Object.keys(SEED).forEach(load);
    const ch = supabase.channel('catalog');
    LIVE.forEach((table) => ch.on('postgres_changes', { event: '*', schema: 'public', table }, () => load(table)));
    ch.subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [load, user]);

  // Слияние гостевого избранного с аккаунтом
  useEffect(() => {
    if (!supabase || !user) return;
    (async () => {
      const local = store.get('favorites', []);
      if (local.length) await supabase.from('favorites').upsert(local.map((product_id) => ({ user_id: user.id, product_id })), { ignoreDuplicates: true });
      const { data: rows } = await supabase.from('favorites').select('product_id').eq('user_id', user.id);
      if (rows) setFavorites(rows.map((r) => r.product_id));
    })();
  }, [user]);

  // После выхода личное избранное не остаётся следующему посетителю этого браузера
  useEffect(() => {
    if (!supabase) return undefined;
    const { data: sub } = supabase.auth.onAuthStateChange((event) => { if (event === 'SIGNED_OUT') setFavorites([]); });
    return () => sub.subscription.unsubscribe();
  }, []);

  const products = useMemo(() => [...data.products].sort((a, b) => a.sort - b.sort), [data.products]);
  const byId = useCallback((id) => products.find((p) => p.id === id), [products]);

  const toggleFavorite = (id) => {
    const has = favorites.includes(id);
    setFavorites(has ? favorites.filter((x) => x !== id) : [...favorites, id]);
    if (supabase && user) {
      const q = has
        ? supabase.from('favorites').delete().eq('user_id', user.id).eq('product_id', id)
        : supabase.from('favorites').upsert({ user_id: user.id, product_id: id });
      q.then(({ error }) => error && console.warn(error.message));
    }
  };

  const removeFavorites = (ids) => {
    setFavorites((f) => f.filter((id) => !ids.includes(id)));
    if (supabase && user && ids.length) {
      supabase.from('favorites').delete().eq('user_id', user.id).in('product_id', ids).then(({ error }) => error && console.warn(error.message));
    }
  };

  const addToCart = (id, opts = {}) => {
    const p = byId(id);
    if (!p || !p.in_stock) return false;
    const line = { id, alloy: opts.alloy || p.alloy, size: opts.size || '', box: opts.box || 'classic', engraving: opts.engraving || '' };
    const key = Object.values(line).join('|');
    setCart((c) => (c.some((l) => l.key === key)
      ? c.map((l) => (l.key === key ? { ...l, qty: l.qty + 1 } : l))
      : [...c, { ...line, key, qty: 1 }]));
    return true;
  };
  const setQty = (key, qty) => setCart((c) => c.map((l) => (l.key === key ? { ...l, qty: Math.max(1, Math.min(9, qty)) } : l)));
  const removeLine = (key) => setCart((c) => c.filter((l) => l.key !== key));

  const cartLines = cart
    .map((l) => { const product = byId(l.id); return product && { ...l, product, unit: priceFor(product, l.alloy, rates).total }; })
    .filter(Boolean);

  const findPromo = async (code) => {
    const c = code.trim().toUpperCase();
    if (!c) return 0;
    if (supabase) {
      const { data: percent, error } = await supabase.rpc('check_promo', { p_code: c });
      if (error) throw error;
      return percent || 0;
    }
    return data.promo_codes.find((p) => p.code === c && p.active)?.percent || 0;
  };

  const placeOrder = async (customer, { promo, card }) => {
    const items = cartLines.map((l) => ({
      product_id: l.id, name: l.product.name_ru, image: l.product.image, alloy: l.alloy,
      size: l.size, box: l.box, engraving: l.engraving, qty: l.qty, unit_usd: l.unit,
    }));
    let order;
    if (supabase) {
      // Сервер сам пересчитывает цены и скидки: сумме из браузера доверять нельзя
      const { data: res, error } = await supabase.rpc('place_order', {
        payload: { customer, items, promo: promo?.code || null, card, currency },
      });
      if (error) throw error;
      order = { ...res, customer, items };
    } else {
      const totals = cartTotals(cartLines, promo?.percent || 0);
      const stamp = Date.now();
      const number = `MDL-${String(stamp).slice(-6)}`;
      order = {
        id: number, number, customer, items, card, currency, status: 'new', total_usd: totals.total,
        fx_rate: currency === 'USD' ? 1 : rates[currency], created_at: new Date().toISOString(),
      };
      // Одно дерево за каждое украшение в заказе
      const pieces = items.reduce((n, i) => n + i.qty, 0);
      const certs = Array.from({ length: pieces }, (_, i) => ({
        id: `${number}-${i}`, number: `MD-${String(stamp + i).slice(-4)}-UZ`, order_id: number, holder: customer.name,
        status: 'pending', species: null, lat: null, lng: null, created_at: order.created_at,
      }));
      order.certificates = certs.map((c) => c.number);
      store.set('orders', [order, ...store.get('orders', [])]);
      store.set('certificates', [...certs, ...store.get('certificates', [])]);
    }
    notifyOrder(order);
    setCart([]);
    return order;
  };

  // Админские записи: Supabase или локальная демо-копия.
  // Функциональное обновление, чтобы несколько сохранений подряд не затирали друг друга.
  const persistDemo = (table, change) => setData((d) => {
    const rows = change(d[table]);
    store.set('db2', { ...store.get('db2', {}), [table]: rows });
    return { ...d, [table]: rows };
  });
  const saveRow = async (table, row) => {
    if (supabase) {
      const { error } = await supabase.from(table).upsert(row);
      if (error) throw error;
      await load(table);
    } else persistDemo(table, (rows) => (rows.some((r) => r.id === row.id) ? rows.map((r) => (r.id === row.id ? row : r)) : [...rows, row]));
  };
  const removeRow = async (table, id) => {
    if (supabase) {
      const { error } = await supabase.from(table).delete().eq('id', id);
      if (error) throw error;
      setData((d) => ({ ...d, [table]: d[table].filter((r) => r.id !== id) }));
    } else persistDemo(table, (rows) => rows.filter((r) => r.id !== id));
  };

  const value = {
    products, byId,
    collections: [...data.collections].sort((a, b) => a.sort - b.sort),
    hotspots: data.panorama_hotspots,
    videos: [...data.hero_videos].sort((a, b) => a.sort - b.sort),
    promos: data.promo_codes,
    favorites, toggleFavorite, removeFavorites,
    cart, cartLines, cartCount: cartLines.reduce((s, l) => s + l.qty, 0), addToCart, setQty, removeLine,
    findPromo, placeOrder, saveRow, removeRow, alloys: ALLOYS,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
