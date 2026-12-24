import { createContext, useContext, useEffect, useState } from 'react';
import { supabase, store } from '../lib/supabase.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(() => (supabase ? null : store.get('profile', {})));
  const [loading, setLoading] = useState(!!supabase);

  useEffect(() => {
    if (!supabase) return undefined;
    supabase.auth.getSession().then(({ data }) => { setUser(data.session?.user ?? null); if (!data.session) setLoading(false); });
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase) return;
    if (!user) { setProfile(null); return; }
    supabase.from('profiles').select('*').eq('id', user.id).maybeSingle().then(({ data }) => { setProfile(data); setLoading(false); });
  }, [user]);

  const signIn = async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  };
  const signUp = async (email, password, full_name) => {
    const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name } } });
    if (error) throw error;
    return !data.session; // true, если нужно подтвердить почту
  };
  const signOut = () => supabase?.auth.signOut();

  const saveProfile = async (patch) => {
    const next = { ...profile, ...patch };
    if (supabase) {
      const { full_name, phone, city, address } = next;
      const { error } = await supabase.from('profiles').update({ full_name, phone, city, address }).eq('id', user.id);
      if (error) throw error;
    } else store.set('profile', next);
    setProfile(next);
  };

  return (
    <Ctx.Provider value={{ user, profile, loading, isAdmin: profile?.role === 'admin', signIn, signUp, signOut, saveProfile }}>
      {children}
    </Ctx.Provider>
  );
}
