import { createClient } from '@supabase/supabase-js';
import manifest from '../data/assetManifest.json';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
const rawKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

let client = null;
let configError = '';

if (rawUrl && rawKey) {
  try {
    // Validate URL before creating client so a bad env var never crashes the app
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

export const PLACEHOLDER = '/assets/placeholder.svg';

// Локальные дополнительные файлы показываем только если они действительно лежат в папке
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
  if (!supabase) {
    // Демо: картинка сохраняется как data URL, крупные видео так не сохранить
    if (file.size > 1_500_000) throw new Error('В демо-режиме лимит 1.5 МБ. Подключите Supabase Storage.');
    return new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(r.result);
      r.onerror = rej;
      r.readAsDataURL(file);
    });
  }
  const path = `${Date.now()}-${file.name.replace(/[^\w.-]+/g, '_')}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, { upsert: true });
  if (error) throw error;
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}
