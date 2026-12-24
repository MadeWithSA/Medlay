// Переносит стартовые данные из seedCatalog.js в конец supabase/schema.sql
import { readFileSync, writeFileSync } from 'node:fs';
import { COLLECTIONS, PRODUCTS, HOTSPOTS, HERO_VIDEOS, PROMOS } from '../src/data/seedCatalog.js';
import { DEFAULT_RATES } from '../src/lib/rates.js';

const file = new URL('../supabase/schema.sql', import.meta.url);
const MARK = '-- ───── SEED (генерируется: node scripts/gen-sql-seed.mjs) ─────\n';

const text = (s) => `'${String(s).replace(/'/g, "''")}'`;
const lit = (v) => {
  if (v === null || v === undefined) return 'null';
  if (Array.isArray(v)) return v.length ? `array[${v.map(text).join(',')}]` : `'{}'`;
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  return text(v);
};
const insert = (table, rows) => {
  const cols = Object.keys(rows[0]);
  return `insert into public.${table} (${cols.join(', ')}) values\n${rows.map((r) => `  (${cols.map((c) => lit(r[c])).join(', ')})`).join(',\n')}\non conflict do nothing;\n`;
};

const seed = [
  insert('collections', COLLECTIONS),
  insert('products', PRODUCTS),
  insert('panorama_hotspots', HOTSPOTS),
  insert('hero_videos', HERO_VIDEOS),
  insert('metal_rates', Object.entries(DEFAULT_RATES).map(([code, value]) => ({ code, value }))),
  insert('promo_codes', PROMOS),
].join('\n');

const sql = readFileSync(file, 'utf8');
writeFileSync(file, sql.slice(0, sql.indexOf(MARK) + MARK.length) + seed);
console.log(`seed: ${PRODUCTS.length} изделий, ${HOTSPOTS.length} точек`);
