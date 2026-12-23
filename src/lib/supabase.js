import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseKey &&
    !String(supabaseUrl).includes('YOUR_PROJECT_REF') &&
    !String(supabaseKey).includes('YOUR_SUPABASE')
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: true, autoRefreshToken: true },
      realtime: { params: { eventsPerSecond: 10 } },
    })
  : null;

export function getSupabaseMeta() {
  return {
    configured: isSupabaseConfigured,
    host: isSupabaseConfigured ? supabaseUrl.replace(/^(https?:\/\/[^.]+)\..*/, '$1…') : null,
  };
}
