import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  SEED_COLLECTIONS,
  SEED_HERO_VIDEOS,
  SEED_HOTSPOTS,
  SEED_ORDERS,
  SEED_PRODUCTS,
  SEED_PROMOS,
  SEED_TREES,
} from '../data/seedCatalog.js';
import { isSupabaseConfigured, supabase } from '../lib/supabase.js';
import { sendTelegramOrderAlert } from '../lib/telegram.js';
import { useAuth } from './AuthContext.jsx';
import { useCurrency } from './CurrencyContext.jsx';
import { useToast } from './ToastContext.jsx';

const StoreContext = createContext(null);
export const useStore = () => useContext(StoreContext);

function readLS(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeLS(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

export function StoreProvider({ children }) {
  const { user } = useAuth();
  const { currency } = useCurrency();
  const { showToast } = useToast();

  const [collections, setCollections] = useState(SEED_COLLECTIONS);
  const [products, setProducts] = useState(() => readLS('medlay_products_r2', SEED_PRODUCTS));
  const [heroVideos, setHeroVideos] = useState(() => readLS('medlay_videos_r2', SEED_HERO_VIDEOS));
  const [hotspots, setHotspots] = useState(() => readLS('medlay_hotspots_r2', SEED_HOTSPOTS));
  const [promos, setPromos] = useState(() => readLS('medlay_promos_r2', SEED_PROMOS));
  const [orders, setOrders] = useState(() => readLS('medlay_orders_r2', SEED_ORDERS));
  const [trees, setTrees] = useState(() => readLS('medlay_trees_r2', SEED_TREES));
  const [inquiries, setInquiries] = useState(() => readLS('medlay_inquiries_r2', []));
  const [favorites, setFavorites] = useState(() => readLS('medlay_favs_r2', ['maf-07', 'maf-01']));
  const [cart, setCart] = useState(() => readLS('medlay_cart_r2', []));
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [cloudLive, setCloudLive] = useState(false);

  // Global modal states
  const [searchOpen, setSearchOpen] = useState(false);
  const [conciergeOpen, setConciergeOpen] = useState(false);
  const [conciergeProduct, setConciergeProduct] = useState(null);

  useEffect(() => writeLS('medlay_products_r2', products), [products]);
  useEffect(() => writeLS('medlay_videos_r2', heroVideos), [heroVideos]);
  useEffect(() => writeLS('medlay_hotspots_r2', hotspots), [hotspots]);
  useEffect(() => writeLS('medlay_promos_r2', promos), [promos]);
  useEffect(() => writeLS('medlay_orders_r2', orders), [orders]);
  useEffect(() => writeLS('medlay_trees_r2', trees), [trees]);
  useEffect(() => writeLS('medlay_inquiries_r2', inquiries), [inquiries]);
  useEffect(() => writeLS('medlay_favs_r2', favorites), [favorites]);
  useEffect(() => writeLS('medlay_cart_r2', cart), [cart]);

  // Supabase hydration & Realtime subscriptions
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let alive = true;

    const hydrate = async () => {
      try {
        const [pRes, vRes, hRes, prRes, tRes, cRes] = await Promise.all([
          supabase.from('products').select('*').order('created_at', { ascending: false }),
          supabase.from('hero_videos').select('*').order('sort_order', { ascending: true }),
          supabase.from('panorama_hotspots').select('*'),
          supabase.from('promo_codes').select('*'),
          supabase.from('tree_certificates').select('*').order('created_at', { ascending: false }),
          supabase.from('collections').select('*'),
        ]);
        if (!alive) return;
        if (Array.isArray(pRes.data) && pRes.data.length > 0) setProducts(pRes.data);
        if (Array.isArray(vRes.data) && vRes.data.length > 0) setHeroVideos(vRes.data);
        if (Array.isArray(hRes.data) && hRes.data.length > 0) setHotspots(hRes.data);
        if (Array.isArray(prRes.data) && prRes.data.length > 0) setPromos(prRes.data);
        if (Array.isArray(tRes.data) && tRes.data.length > 0) setTrees(tRes.data);
        if (Array.isArray(cRes.data) && cRes.data.length > 0) setCollections(cRes.data);
        setCloudLive(true);
      } catch {
        setCloudLive(false);
      }
    };

    hydrate();

    const ch = supabase
      .channel('medlay-public-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, hydrate)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'hero_videos' }, hydrate)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'panorama_hotspots' }, hydrate)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'promo_codes' }, hydrate)
      .subscribe();

    return () => {
      alive = false;
      supabase.removeChannel(ch);
    };
  }, []);

  // Merge guest favorites when user logs into Supabase
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !user?.id) return;
    supabase
      .from('favorites')
      .select('product_id')
      .eq('user_id', user.id)
      .then(({ data }) => {
        if (!Array.isArray(data)) return;
        const cloudIds = data.map((r) => r.product_id);
        setFavorites((prev) => Array.from(new Set([...cloudIds, ...prev])));
      })
      .catch(() => {});
  }, [user?.id]);

  // Favorites
  const toggleFavorite = useCallback(async (productId) => {
    const exists = favorites.includes(productId);
    setFavorites((prev) => (exists ? prev.filter((id) => id !== productId) : [productId, ...prev]));
    showToast(exists ? 'Удалено из избранного' : 'Добавлено в избранное', exists ? 'info' : 'ruby');

    if (isSupabaseConfigured && supabase && user?.id) {
      try {
        if (exists) {
          await supabase.from('favorites').delete().eq('user_id', user.id).eq('product_id', productId);
        } else {
          await supabase.from('favorites').upsert({ user_id: user.id, product_id: productId });
        }
      } catch {}
    }
  }, [favorites, showToast, user?.id]);

  // Cart
  const addToCart = useCallback((product, opts = {}) => {
    const alloy = opts.alloy || '18K Yellow Gold (750)';
    const size = opts.size || 'Standard Gift Box';
    const unitUsd = Number(opts.unit_usd ?? product.price_usd) || 0;
    const itemKey = `${product.id}__${alloy}__${size}`;

    setCart((prev) => {
      const idx = prev.findIndex((i) => i.key === itemKey);
      if (idx >= 0) return prev.map((i, k) => (k === idx ? { ...i, qty: i.qty + 1 } : i));
      return [
        ...prev,
        {
          key: itemKey,
          product_id: product.id,
          slug: product.slug,
          collection_slug: product.collection_slug,
          col_name: product.col_name,
          name_ru: product.name_ru,
          name_uz: product.name_uz,
          name_en: product.name_en,
          image_url: product.image_url,
          alloy,
          size,
          unit_usd: unitUsd,
          qty: 1,
        },
      ];
    });
    showToast(`${product.name_en} → Bag`, 'gold');
  }, [showToast]);

  const updateCartQty = useCallback((key, delta) => {
    setCart((prev) =>
      prev
        .map((i) => (i.key === key ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  }, []);

  const removeFromCart = useCallback((key) => {
    setCart((prev) => prev.filter((i) => i.key !== key));
  }, []);

  const applyPromoCode = useCallback((rawCode) => {
    const code = String(rawCode || '').trim().toUpperCase();
    const match = promos.find((p) => p.code.toUpperCase() === code && p.active !== false);
    if (match) {
      setAppliedPromo(match);
      return { ok: true, promo: match };
    }
    setAppliedPromo(null);
    return { ok: false };
  }, [promos]);

  // Cart totals (automatic 5% set discount when 2+ items share a collection)
  const cartTotals = useMemo(() => {
    const subtotalUsd = cart.reduce((s, i) => s + i.unit_usd * i.qty, 0);
    const colCounts = {};
    cart.forEach((i) => {
      colCounts[i.collection_slug] = (colCounts[i.collection_slug] || 0) + i.qty;
    });
    const hasSetDiscount = Object.values(colCounts).some((n) => n >= 2);
    const setDiscountUsd = hasSetDiscount ? Math.round(subtotalUsd * 0.05) : 0;
    const afterSet = subtotalUsd - setDiscountUsd;
    const promoDiscountUsd = appliedPromo
      ? Math.round(afterSet * (Number(appliedPromo.discount_pct) / 100))
      : 0;
    const totalUsd = Math.max(0, afterSet - promoDiscountUsd);
    const count = cart.reduce((s, i) => s + i.qty, 0);
    return { subtotalUsd, hasSetDiscount, setDiscountUsd, promoDiscountUsd, totalUsd, count };
  }, [cart, appliedPromo]);

  const placeOrder = useCallback(async (customer) => {
    if (cart.length === 0) return null;
    const orderNumber = `MD-ORD-${Math.floor(1000 + Math.random() * 9000)}`;
    const certCode = `MD-${Math.floor(1000 + Math.random() * 9000)}-UZ`;
    const today = new Date().toISOString().slice(0, 10);

    const newOrder = {
      id: `ord-${Date.now()}`,
      order_number: orderNumber,
      user_id: user?.id || null,
      created_at: new Date().toISOString(),
      customer_name: customer.name,
      customer_phone: customer.phone,
      customer_city: customer.city,
      customer_address: customer.address || '',
      delivery_method: customer.deliveryMethod || 'DHL Express',
      gift_note: customer.giftNote || '',
      note: customer.note || '',
      status: 'new',
      total_usd: cartTotals.totalUsd,
      discount_usd: cartTotals.setDiscountUsd + cartTotals.promoDiscountUsd,
      tree_cert_code: certCode,
      items: cart,
    };

    const speciesList = [
      'Quercus Castaneifolia (Заповедный дуб)',
      'Juniperus Seravschanica (Тянь-Шаньская арча)',
      'Platanus Orientalis (Восточный чинар)',
      'Prunus Amygdalus (Горный миндаль)',
    ];
    const newTree = {
      id: `tr-${Date.now()}`,
      code: certCode,
      order_number: orderNumber,
      species: speciesList[Math.floor(Math.random() * speciesList.length)],
      coords: `${(41.22 + Math.random() * 0.22).toFixed(4)}° N, ${(69.18 + Math.random() * 0.28).toFixed(4)}° E`,
      planted_date: today,
      owner_name: customer.name,
    };

    setOrders((prev) => [newOrder, ...prev]);
    setTrees((prev) => [newTree, ...prev]);
    setCart([]);
    setAppliedPromo(null);

    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('orders').insert({
          id: newOrder.id,
          order_number: newOrder.order_number,
          user_id: newOrder.user_id,
          customer_name: newOrder.customer_name,
          customer_phone: newOrder.customer_phone,
          customer_city: newOrder.customer_city,
          customer_address: newOrder.customer_address,
          delivery_method: newOrder.delivery_method,
          gift_note: newOrder.gift_note,
          status: 'new',
          total_usd: newOrder.total_usd,
          discount_usd: newOrder.discount_usd,
          tree_cert_code: certCode,
        });
        await supabase.from('order_items').insert(
          newOrder.items.map((it) => ({
            order_id: newOrder.id,
            product_id: it.product_id,
            name_snapshot: it.name_ru,
            alloy: it.alloy,
            size: it.size,
            qty: it.qty,
            unit_usd: it.unit_usd,
          }))
        );
        await supabase.from('tree_certificates').insert({
          code: certCode,
          user_id: newOrder.user_id,
          species: newTree.species,
          coords: newTree.coords,
          planted_date: today,
          owner_name: customer.name,
        });
      } catch {}
    }

    await sendTelegramOrderAlert(newOrder, currency);
    return { order: newOrder, tree: newTree };
  }, [cart, cartTotals, currency, user?.id]);

  const submitConcierge = useCallback(async (payload) => {
    const entry = { id: `inq-${Date.now()}`, ...payload, status: 'new', created_at: new Date().toISOString() };
    setInquiries((prev) => [entry, ...prev]);
    if (isSupabaseConfigured && supabase) {
      try { await supabase.from('concierge_inquiries').insert(entry); } catch {}
    }
    showToast('Заявка консьержу отправлена', 'gold');
    return entry;
  }, [showToast]);

  // Admin CRUD helpers (local + Supabase sync)
  const upsertProduct = useCallback(async (item) => {
    const row = {
      ...item,
      id: item.id || `custom-${Date.now().toString(36)}`,
      slug: item.slug || (item.name_en || item.name_ru || 'piece').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      price_usd: Number(item.price_usd) || 0,
      old_price_usd: Number(item.old_price_usd) || Math.round((Number(item.price_usd) || 0) * 1.15),
      weight_g: Number(item.weight_g) || 10,
      in_stock: item.in_stock !== false,
    };
    setProducts((prev) => {
      const idx = prev.findIndex((p) => p.id === row.id);
      return idx >= 0 ? prev.map((p, k) => (k === idx ? row : p)) : [row, ...prev];
    });
    if (isSupabaseConfigured && supabase) {
      try { await supabase.from('products').upsert(row); } catch {}
    }
    showToast('Изделие сохранено', 'gold');
  }, [showToast]);

  const deleteProduct = useCallback(async (id) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    if (isSupabaseConfigured && supabase) {
      try { await supabase.from('products').delete().eq('id', id); } catch {}
    }
    showToast('Изделие удалено', 'info');
  }, [showToast]);

  const upsertHeroVideo = useCallback(async (video) => {
    const row = { ...video, id: video.id || `hv-${Date.now().toString(36)}`, sort_order: Number(video.sort_order) || 1 };
    setHeroVideos((prev) => {
      const idx = prev.findIndex((v) => v.id === row.id);
      const next = idx >= 0 ? prev.map((v, k) => (k === idx ? row : v)) : [...prev, row];
      return next.sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
    });
    if (isSupabaseConfigured && supabase) {
      try { await supabase.from('hero_videos').upsert(row); } catch {}
    }
    showToast('Видео сохранено', 'gold');
  }, [showToast]);

  const deleteHeroVideo = useCallback(async (id) => {
    setHeroVideos((prev) => prev.filter((v) => v.id !== id));
    if (isSupabaseConfigured && supabase) {
      try { await supabase.from('hero_videos').delete().eq('id', id); } catch {}
    }
  }, []);

  const upsertHotspot = useCallback(async (spot) => {
    const row = {
      ...spot,
      id: spot.id || `hs-${Date.now().toString(36)}`,
      x: +Number(spot.x).toFixed(1),
      y: +Number(spot.y).toFixed(1),
    };
    setHotspots((prev) => {
      const idx = prev.findIndex((h) => h.id === row.id);
      return idx >= 0 ? prev.map((h, k) => (k === idx ? row : h)) : [...prev, row];
    });
    if (isSupabaseConfigured && supabase) {
      try { await supabase.from('panorama_hotspots').upsert(row); } catch {}
    }
    showToast(`Хотспот обновлён (${row.x}%, ${row.y}%)`, 'gold');
  }, [showToast]);

  const deleteHotspot = useCallback(async (id) => {
    setHotspots((prev) => prev.filter((h) => h.id !== id));
    if (isSupabaseConfigured && supabase) {
      try { await supabase.from('panorama_hotspots').delete().eq('id', id); } catch {}
    }
  }, []);

  const updateOrderStatus = useCallback(async (orderId, status) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
    if (isSupabaseConfigured && supabase) {
      try { await supabase.from('orders').update({ status }).eq('id', orderId); } catch {}
    }
    showToast(`Статус → ${status}`, 'gold');
  }, [showToast]);

  const upsertPromo = useCallback(async (promo) => {
    const row = { ...promo, code: promo.code.trim().toUpperCase(), discount_pct: Number(promo.discount_pct) || 10, active: promo.active !== false };
    setPromos((prev) => {
      const idx = prev.findIndex((p) => p.code === row.code);
      return idx >= 0 ? prev.map((p, k) => (k === idx ? row : p)) : [row, ...prev];
    });
    if (isSupabaseConfigured && supabase) {
      try { await supabase.from('promo_codes').upsert(row); } catch {}
    }
    showToast(`Промокод ${row.code} сохранён`, 'gold');
  }, [showToast]);

  const value = useMemo(() => ({
    collections,
    products, upsertProduct, deleteProduct,
    heroVideos, upsertHeroVideo, deleteHeroVideo,
    hotspots, upsertHotspot, deleteHotspot,
    promos, upsertPromo,
    orders, placeOrder, updateOrderStatus,
    trees,
    inquiries, submitConcierge,
    favorites, toggleFavorite,
    cart, addToCart, updateCartQty, removeFromCart, cartTotals,
    appliedPromo, applyPromoCode,
    cloudLive,
    searchOpen, setSearchOpen,
    conciergeOpen, setConciergeOpen,
    conciergeProduct, setConciergeProduct,
  }), [
    collections, products, upsertProduct, deleteProduct,
    heroVideos, upsertHeroVideo, deleteHeroVideo,
    hotspots, upsertHotspot, deleteHotspot,
    promos, upsertPromo,
    orders, placeOrder, updateOrderStatus,
    trees, inquiries, submitConcierge,
    favorites, toggleFavorite,
    cart, addToCart, updateCartQty, removeFromCart, cartTotals,
    appliedPromo, applyPromoCode, cloudLive,
    searchOpen, conciergeOpen, conciergeProduct,
  ]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
