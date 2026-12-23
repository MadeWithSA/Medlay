import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

const DEFAULT_PROFILE = {
  id: 'guest',
  full_name: 'Private Collector',
  phone: '+998 90 123 45 67',
  city: 'Tashkent',
  address: 'Mirabad District, Tashkent',
  role: 'customer',
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(() => {
    try {
      const raw = localStorage.getItem('medlay_profile');
      return raw ? { ...DEFAULT_PROFILE, ...JSON.parse(raw) } : DEFAULT_PROFILE;
    } catch {
      return DEFAULT_PROFILE;
    }
  });
  const [pinVerified, setPinVerified] = useState(() => {
    try {
      return sessionStorage.getItem('medlay_admin_pin_ok') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try { localStorage.setItem('medlay_profile', JSON.stringify(profile)); } catch {}
  }, [profile]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let active = true;

    const loadProfile = async (authUser) => {
      if (!authUser) return;
      try {
        const { data } = await supabase.from('profiles').select('*').eq('id', authUser.id).maybeSingle();
        if (active && data) {
          setProfile((prev) => ({
            ...prev,
            id: data.id,
            full_name: data.full_name || authUser.email,
            phone: data.phone || prev.phone,
            city: data.city || prev.city,
            address: data.address || prev.address,
            role: data.role || 'customer',
          }));
        }
      } catch {
        // ignore
      }
    };

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const u = data?.session?.user || null;
      setUser(u);
      if (u) loadProfile(u);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_ev, session) => {
      const u = session?.user || null;
      setUser(u);
      if (u) loadProfile(u);
    });

    return () => {
      active = false;
      sub?.subscription?.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email, password) => {
    if (!isSupabaseConfigured || !supabase) {
      setProfile((prev) => ({ ...prev, full_name: email.split('@')[0] || prev.full_name }));
      return { ok: true, local: true };
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return error ? { ok: false, error: error.message } : { ok: true };
  }, []);

  const signUp = useCallback(async (email, password, fullName) => {
    if (!isSupabaseConfigured || !supabase) {
      setProfile((prev) => ({ ...prev, full_name: fullName || email.split('@')[0] }));
      return { ok: true, local: true };
    }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });
    if (error) return { ok: false, error: error.message };
    if (data?.user) {
      try {
        await supabase.from('profiles').upsert({
          id: data.user.id,
          full_name: fullName || email.split('@')[0],
          role: 'customer',
        });
      } catch {}
    }
    return { ok: true };
  }, []);

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    setUser(null);
    setPinVerified(false);
    try { sessionStorage.removeItem('medlay_admin_pin_ok'); } catch {}
  }, []);

  const saveProfile = useCallback(async (patch) => {
    const next = { ...profile, ...patch };
    setProfile(next);
    if (isSupabaseConfigured && supabase && user?.id) {
      try {
        await supabase.from('profiles').upsert({
          id: user.id,
          full_name: next.full_name,
          phone: next.phone,
          city: next.city,
          address: next.address,
        });
      } catch {}
    }
    return next;
  }, [profile, user]);

  // Admin PIN check strictly reads from VITE_ADMIN_PIN — zero hardcoded secrets in source
  const verifyAdminPin = useCallback((inputPin) => {
    const envPin = import.meta.env.VITE_ADMIN_PIN;
    if (!envPin) {
      // If user has not yet set VITE_ADMIN_PIN in .env, guide them cleanly rather than baking a secret
      return { ok: false, missingEnv: true };
    }
    if (String(inputPin).trim() === String(envPin).trim()) {
      setPinVerified(true);
      try { sessionStorage.setItem('medlay_admin_pin_ok', '1'); } catch {}
      return { ok: true };
    }
    return { ok: false, missingEnv: false };
  }, []);

  const lockAdminPin = useCallback(() => {
    setPinVerified(false);
    try { sessionStorage.removeItem('medlay_admin_pin_ok'); } catch {}
  }, []);

  const isAdmin = profile?.role === 'admin' || pinVerified;

  const value = useMemo(() => ({
    user,
    profile,
    isAdmin,
    pinVerified,
    hasEnvPin: Boolean(import.meta.env.VITE_ADMIN_PIN),
    signIn,
    signUp,
    signOut,
    saveProfile,
    verifyAdminPin,
    lockAdminPin,
  }), [user, profile, isAdmin, pinVerified, signIn, signUp, signOut, saveProfile, verifyAdminPin, lockAdminPin]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
