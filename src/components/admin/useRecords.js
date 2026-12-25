import { useCallback, useEffect, useState } from 'react';
import { supabase, store } from '../../lib/supabase.js';
import { useAuth } from '../../context/AuthContext.jsx';

const LOCAL = { orders: 'orders', tree_certificates: 'certificates', concierge_inquiries: 'inquiries' };

// Заказы, сертификаты и заявки: читаются только в админке
export default function useRecords(table) {
  const { isAdmin, loading } = useAuth();
  const [rows, setRows] = useState(() => (supabase ? [] : store.get(LOCAL[table], [])));
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!supabase) return;
    if (loading) return;
    if (!isAdmin) {
      setRows([]);
      setError('');
      return;
    }
    setError('');
    const { data, error: err } = await supabase
      .from(table)
      .select(table === 'orders' ? '*, order_items(*)' : '*')
      .order('created_at', { ascending: false });
    if (err) setError(err.message);
    else setRows(data || []);
  }, [table, isAdmin, loading]);

  useEffect(() => { load(); }, [load]);

  const update = async (id, patch) => {
    if (supabase) {
      const { error: err } = await supabase.from(table).update(patch).eq('id', id);
      if (err) { setError(err.message); return; }
      await load();
    } else {
      const next = store.get(LOCAL[table], []).map((r) => (r.id === id ? { ...r, ...patch } : r));
      store.set(LOCAL[table], next);
      setRows(next);
    }
  };
  return { rows, update, error, reload: load };
}
