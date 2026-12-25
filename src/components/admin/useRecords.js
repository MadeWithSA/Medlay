import { useCallback, useEffect, useState } from 'react';
import { supabase, store, getAdminToken } from '../../lib/supabase.js';
import { useAuth } from '../../context/AuthContext.jsx';

const LOCAL = { orders: 'orders', tree_certificates: 'certificates', concierge_inquiries: 'inquiries' };

// Заказы, сертификаты и заявки: читаются в админке через защищённый RPC или Supabase Auth admin
export default function useRecords(table) {
  const { isAdmin, loading } = useAuth();
  const [rows, setRows] = useState(() => (supabase ? [] : store.get(LOCAL[table], [])));
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!supabase) return;
    const token = getAdminToken();
    if (token) {
      setError('');
      const { data, error: err } = await supabase.rpc('admin_list', { p_token: token, p_table: table });
      if (err) setError(err.message);
      else setRows(Array.isArray(data) ? data : []);
      return;
    }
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
      const token = getAdminToken();
      if (token) {
        const { error: err } = await supabase.rpc('admin_update_record', {
          p_token: token,
          p_table: table,
          p_id: String(id),
          p_patch: patch,
        });
        if (err) { setError(err.message); return; }
      } else {
        const { error: err } = await supabase.from(table).update(patch).eq('id', id);
        if (err) { setError(err.message); return; }
      }
      await load();
    } else {
      const next = store.get(LOCAL[table], []).map((r) => (r.id === id ? { ...r, ...patch } : r));
      store.set(LOCAL[table], next);
      setRows(next);
    }
  };
  return { rows, update, error, reload: load };
}
