import { createClient } from '@supabase/supabase-js';
import manifest from '../data/assetManifest.json';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
const rawKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

let client = null;
let configError = '';

if (rawUrl && rawKey) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      throw new Error('VITE_SUPABASE_URL must start with https:// or http://');
    }
    client = createClient(rawUrl, rawKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  } catch (err) {
    configError = err?.message || 'Invalid Supabase configuration';
    console.warn('Supabase init error:', configError);
  }
}

export const supabase = client;
export const supabaseUrl = rawUrl;
export const supabaseConfigError = configError;
export const isDemo = !supabase;

const TOKEN_KEY = 'medlay.admin_token';

export function getAdminToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAdminToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
    window.dispatchEvent(new CustomEvent('medlay:admin-auth', { detail: !!token }));
  } catch { /* приватный режим */ }
}

export async function adminLogin(login, password) {
  if (!supabase) {
    if (login.trim().toLowerCase() === 'salom' && password === '0000') {
      setAdminToken('demo-local');
      return { token: 'demo-local', username: 'salom' };
    }
    throw new Error('Неверный логин или пароль');
  }
  const { data, error } = await supabase.rpc('admin_login', {
    p_login: login.trim(),
    p_password: password,
  });
  if (error) {
    if (error.message?.includes('invalid_credentials')) {
      throw new Error('Неверный логин или пароль');
    }
    throw error;
  }
  if (!data?.token) throw new Error('Не удалось получить токен сессии');
  setAdminToken(data.token);
  return data;
}

export async function adminVerify() {
  const token = getAdminToken();
  if (!token) return false;
  if (!supabase) return token === 'demo-local';
  const { data, error } = await supabase.rpc('admin_verify', { p_token: token });
  if (error || !data) {
    setAdminToken('');
    return false;
  }
  return true;
}

export async function adminLogout() {
  const token = getAdminToken();
  setAdminToken('');
  if (supabase && token) {
    try {
      await supabase.rpc('admin_logout', { p_token: token });
    } catch { /* ignore network errors during logout */ }
  }
}

export const PLACEHOLDER = '/assets/placeholder.svg';

export function resolveImage(path) {
  if (!path) return PLACEHOLDER;
  if (!path.startsWith('/assets/collections/extra/')) return path;
  return manifest.extra[path.split('/').pop()] || PLACEHOLDER;
}
export const hdImage = (product) =>
  (product.id === 'bot-06' && manifest.extra['botanical-floral-pendant-hd.png']) || resolveImage(product.image);

export const hasVideo = (src) => !!src && (!src.startsWith('/assets/videos/') || manifest.videos.includes(src));

export const store = {
  get(k, fallback) {
    try { return JSON.parse(localStorage.getItem('medlay.' + k)) ?? fallback; } catch { return fallback; }
  },
  set(k, v) {
    try { localStorage.setItem('medlay.' + k, JSON.stringify(v)); } catch { /* приватный режим */ }
  },
};

export async function uploadFile(bucket, file) {
  // If signed in as Supabase Auth admin, upload to Storage bucket
  if (supabase) {
    const { data: sessionData } = await supabase.auth.getSession();
    if (sessionData?.session) {
      const path = `${Date.now()}-${file.name.replace(/[^\w.-]+/g, '_')}`;
      const { error } = await supabase.storage.from(bucket).upload(path, file, { upsert: true });
      if (!error) return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
    }
  }
  // Direct data URL fallback for images so salom/0000 admin uploads work seamlessly without Storage auth
  if (file.size > 1_500_000) {
    throw new Error('Файл больше 1.5 МБ: укажите прямую ссылку (URL) на изображение или видео.');
  }
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}
