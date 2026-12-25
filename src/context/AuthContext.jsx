import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { supabase, store } from '../lib/supabase.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(() => (supabase ? null : store.get('profile', {})));
  const [loading, setLoading] = useState(!!supabase);
  const [profileError, setProfileError] = useState('');

  const loadProfile = useCallback(async (u) => {
    if (!supabase || !u) {
      setProfile(null);
      setProfileError('');
      setLoading(false);
      return null;
    }
    setLoading(true);
    setProfileError('');
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', u.id)
        .maybeSingle();
      if (error) throw error;
      setProfile(data);
      return data;
    } catch (err) {
      setProfile(null);
      setProfileError(err?.message || 'Failed to load profile');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!supabase) return undefined;
    let active = true;

    supabase.auth.getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) console.warn('Auth getSession:', error.message);
        const nextUser = data?.session?.user ?? null;
        setUser(nextUser);
        if (!nextUser) setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        console.warn('Auth getSession:', err?.message);
        setLoading(false);
      });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      if (!nextUser) {
        setProfile(null);
        setProfileError('');
        setLoading(false);
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!supabase) return;
    if (!user) return;
    loadProfile(user);
  }, [user, loadProfile]);

  const signIn = async (email, password) => {
    if (!supabase) throw new Error('Supabase не подключён');
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw error;
    if (data?.user) {
      setUser(data.user);
      await loadProfile(data.user);
    }
    return data?.user;
  };

  const signUp = async (email, password, full_name) => {
    if (!supabase) throw new Error('Supabase не подключён');
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: (full_name || '').trim() } },
    });
    if (error) throw error;
    if (data?.session?.user) {
      setUser(data.session.user);
      await loadProfile(data.session.user);
    }
    return !data.session; // true, если нужно подтвердить почту
  };

  const signOut = () => supabase?.auth.signOut();

  const refreshProfile = useCallback(() => loadProfile(user), [loadProfile, user]);

  const saveProfile = async (patch) => {
    const next = { ...profile, ...patch };
    if (supabase) {
      if (!user) throw new Error('Войдите в аккаунт');
      const { full_name, phone, city, address } = next;
      const { error } = await supabase.from('profiles').update({ full_name, phone, city, address }).eq('id', user.id);
      if (error) throw error;
    } else store.set('profile', next);
    setProfile(next);
  };

  return (
    <Ctx.Provider value={{
      user,
      profile,
      loading,
      profileError,
      isAdmin: profile?.role === 'admin',
      signIn,
      signUp,
      signOut,
      saveProfile,
      refreshProfile,
    }}>
      {children}
    </Ctx.Provider>
  );
}
