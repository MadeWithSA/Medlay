import { createClient } from '@supabase/supabase-js';
import manifest from '../data/assetManifest.json';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = url && key ? createClient(url, key) : null;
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
  const { error } = await supabase.storage.from(bucket).upload(path, file);
  if (error) throw error;
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}
