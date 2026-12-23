-- ============================================================================
-- MEDLAY Haute Joaillerie — Complete Supabase Schema (12 Tables + RLS + Storage + Realtime)
-- Run in Supabase SQL Editor. Safe to re-run (idempotent).
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Profiles (extends auth.users with role: 'customer' | 'admin')
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  city TEXT DEFAULT 'Tashkent',
  address TEXT DEFAULT '',
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Helper function checking admin role safely
CREATE OR REPLACE FUNCTION public.is_medlay_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = (SELECT auth.uid()) AND role = 'admin'
  );
$$;

-- 2. Collections
CREATE TABLE IF NOT EXISTS public.collections (
  slug TEXT PRIMARY KEY,
  name_ru TEXT NOT NULL,
  name_uz TEXT NOT NULL,
  name_en TEXT NOT NULL,
  subtitle_ru TEXT DEFAULT '',
  subtitle_uz TEXT DEFAULT '',
  subtitle_en TEXT DEFAULT '',
  accent TEXT DEFAULT '#D8B467',
  secondary TEXT DEFAULT '#E9CF94',
  hero_image TEXT NOT NULL,
  panorama_image TEXT DEFAULT ''
);

-- 3. Products
CREATE TABLE IF NOT EXISTS public.products (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  collection_slug TEXT NOT NULL REFERENCES public.collections(slug) ON DELETE RESTRICT,
  col_name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'ring',
  name_ru TEXT NOT NULL,
  name_uz TEXT NOT NULL,
  name_en TEXT NOT NULL,
  specs TEXT DEFAULT '',
  desc_ru TEXT DEFAULT '',
  desc_uz TEXT DEFAULT '',
  desc_en TEXT DEFAULT '',
  weight_g NUMERIC(8,2) NOT NULL DEFAULT 10,
  purity TEXT DEFAULT '750 (18K)',
  carat TEXT DEFAULT '',
  clarity TEXT DEFAULT '',
  igi_code TEXT DEFAULT '',
  stones TEXT[] NOT NULL DEFAULT '{}',
  tags TEXT[] NOT NULL DEFAULT '{}',
  related_ids TEXT[] NOT NULL DEFAULT '{}',
  price_usd NUMERIC(12,2) NOT NULL DEFAULT 0,
  old_price_usd NUMERIC(12,2) NOT NULL DEFAULT 0,
  image_url TEXT NOT NULL,
  fallback_extra_url TEXT DEFAULT '',
  bestseller BOOLEAN NOT NULL DEFAULT false,
  in_stock BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Hero Videos Playlist (supports 3, 4, 5+ videos dynamically)
CREATE TABLE IF NOT EXISTS public.hero_videos (
  id TEXT PRIMARY KEY,
  sort_order INT NOT NULL DEFAULT 1,
  active BOOLEAN NOT NULL DEFAULT true,
  collection_slug TEXT REFERENCES public.collections(slug) ON DELETE SET NULL,
  video_url TEXT NOT NULL,
  poster_url TEXT NOT NULL,
  eyebrow_ru TEXT DEFAULT '',
  eyebrow_uz TEXT DEFAULT '',
  eyebrow_en TEXT DEFAULT '',
  title_ru TEXT NOT NULL,
  title_uz TEXT DEFAULT '',
  title_en TEXT DEFAULT '',
  subtitle_ru TEXT DEFAULT '',
  subtitle_uz TEXT DEFAULT '',
  subtitle_en TEXT DEFAULT '',
  cta_label_ru TEXT DEFAULT 'Открыть',
  cta_label_uz TEXT DEFAULT 'Ochish',
  cta_label_en TEXT DEFAULT 'Explore',
  cta_link TEXT DEFAULT '/catalog'
);

-- 5. Panorama Hotspots (visual X/Y coordinates editable in /admin)
CREATE TABLE IF NOT EXISTS public.panorama_hotspots (
  id TEXT PRIMARY KEY,
  panorama_slug TEXT NOT NULL,
  product_id TEXT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  x NUMERIC(6,2) NOT NULL,
  y NUMERIC(6,2) NOT NULL,
  open_up BOOLEAN NOT NULL DEFAULT false
);

-- 6. Metal & FX Rates
CREATE TABLE IF NOT EXISTS public.metal_rates (
  id TEXT PRIMARY KEY DEFAULT 'live',
  usd_uzs NUMERIC(12,2) NOT NULL DEFAULT 12850,
  usd_aed NUMERIC(10,4) NOT NULL DEFAULT 3.67,
  au_585_usd NUMERIC(10,2) NOT NULL DEFAULT 51.00,
  au_750_usd NUMERIC(10,2) NOT NULL DEFAULT 65.20,
  au_916_usd NUMERIC(10,2) NOT NULL DEFAULT 79.40,
  au_999_usd NUMERIC(10,2) NOT NULL DEFAULT 86.50,
  pt_950_usd NUMERIC(10,2) NOT NULL DEFAULT 33.40,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Promo Codes
CREATE TABLE IF NOT EXISTS public.promo_codes (
  code TEXT PRIMARY KEY,
  discount_pct NUMERIC(5,2) NOT NULL DEFAULT 10,
  active BOOLEAN NOT NULL DEFAULT true,
  note TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. Orders
CREATE TABLE IF NOT EXISTS public.orders (
  id TEXT PRIMARY KEY,
  order_number TEXT UNIQUE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_city TEXT DEFAULT 'Tashkent',
  customer_address TEXT DEFAULT '',
  delivery_method TEXT DEFAULT 'DHL Express Worldwide',
  gift_note TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'confirmed', 'atelier', 'shipped', 'delivered', 'cancelled')),
  total_usd NUMERIC(12,2) NOT NULL DEFAULT 0,
  discount_usd NUMERIC(12,2) NOT NULL DEFAULT 0,
  tree_cert_code TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. Order Items
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id TEXT NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id TEXT REFERENCES public.products(id) ON DELETE SET NULL,
  name_snapshot TEXT NOT NULL,
  alloy TEXT DEFAULT '',
  size TEXT DEFAULT '',
  qty INT NOT NULL DEFAULT 1,
  unit_usd NUMERIC(12,2) NOT NULL DEFAULT 0
);

-- 10. Favorites
CREATE TABLE IF NOT EXISTS public.favorites (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, product_id)
);

-- 11. Tree Certificates
CREATE TABLE IF NOT EXISTS public.tree_certificates (
  code TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  species TEXT NOT NULL,
  coords TEXT NOT NULL,
  planted_date TEXT NOT NULL,
  owner_name TEXT DEFAULT 'Collector',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 12. Concierge Inquiries
CREATE TABLE IF NOT EXISTS public.concierge_inquiries (
  id TEXT PRIMARY KEY,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  product_id TEXT,
  product_name TEXT DEFAULT '',
  message TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============ ENABLE ROW LEVEL SECURITY ============
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hero_videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.panorama_hotspots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.metal_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promo_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tree_certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.concierge_inquiries ENABLE ROW LEVEL SECURITY;

-- Public read policies for storefront
CREATE POLICY "collections_public_read" ON public.collections FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "products_public_read" ON public.products FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "hero_videos_public_read" ON public.hero_videos FOR SELECT TO anon, authenticated USING (active = true OR public.is_medlay_admin());
CREATE POLICY "hotspots_public_read" ON public.panorama_hotspots FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "metal_rates_public_read" ON public.metal_rates FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "promo_codes_public_read" ON public.promo_codes FOR SELECT TO anon, authenticated USING (active = true OR public.is_medlay_admin());
CREATE POLICY "trees_public_read" ON public.tree_certificates FOR SELECT TO anon, authenticated USING (true);

-- Admin write policies
CREATE POLICY "collections_admin_all" ON public.collections FOR ALL TO authenticated USING (public.is_medlay_admin()) WITH CHECK (public.is_medlay_admin());
CREATE POLICY "products_admin_all" ON public.products FOR ALL TO authenticated USING (public.is_medlay_admin()) WITH CHECK (public.is_medlay_admin());
CREATE POLICY "videos_admin_all" ON public.hero_videos FOR ALL TO authenticated USING (public.is_medlay_admin()) WITH CHECK (public.is_medlay_admin());
CREATE POLICY "hotspots_admin_all" ON public.panorama_hotspots FOR ALL TO authenticated USING (public.is_medlay_admin()) WITH CHECK (public.is_medlay_admin());
CREATE POLICY "rates_admin_all" ON public.metal_rates FOR ALL TO authenticated USING (public.is_medlay_admin()) WITH CHECK (public.is_medlay_admin());
CREATE POLICY "promos_admin_all" ON public.promo_codes FOR ALL TO authenticated USING (public.is_medlay_admin()) WITH CHECK (public.is_medlay_admin());

-- User-owned policies
CREATE POLICY "profiles_owner_read" ON public.profiles FOR SELECT TO authenticated USING (id = (SELECT auth.uid()) OR public.is_medlay_admin());
CREATE POLICY "profiles_owner_write" ON public.profiles FOR UPDATE TO authenticated USING (id = (SELECT auth.uid())) WITH CHECK (id = (SELECT auth.uid()));
CREATE POLICY "profiles_insert_self" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = (SELECT auth.uid()));

CREATE POLICY "favorites_owner_all" ON public.favorites FOR ALL TO authenticated USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "orders_public_insert" ON public.orders FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "orders_owner_admin_read" ON public.orders FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()) OR public.is_medlay_admin());
CREATE POLICY "orders_admin_update" ON public.orders FOR UPDATE TO authenticated USING (public.is_medlay_admin()) WITH CHECK (public.is_medlay_admin());

CREATE POLICY "order_items_public_insert" ON public.order_items FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "order_items_admin_read" ON public.order_items FOR SELECT TO authenticated USING (public.is_medlay_admin());

CREATE POLICY "trees_public_insert" ON public.tree_certificates FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "concierge_public_insert" ON public.concierge_inquiries FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "concierge_admin_read" ON public.concierge_inquiries FOR SELECT TO authenticated USING (public.is_medlay_admin());

-- ============ STORAGE BUCKETS ============
INSERT INTO storage.buckets (id, name, public) VALUES ('jewelry-media', 'jewelry-media', true) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('hero-videos', 'hero-videos', true) ON CONFLICT (id) DO NOTHING;

CREATE POLICY "jewelry_media_public_read" ON storage.objects FOR SELECT USING (bucket_id IN ('jewelry-media', 'hero-videos'));
CREATE POLICY "jewelry_media_admin_write" ON storage.objects FOR ALL TO authenticated USING (bucket_id IN ('jewelry-media', 'hero-videos') AND public.is_medlay_admin()) WITH CHECK (bucket_id IN ('jewelry-media', 'hero-videos') AND public.is_medlay_admin());

-- ============ REALTIME ============
ALTER PUBLICATION supabase_realtime ADD TABLE public.products;
ALTER PUBLICATION supabase_realtime ADD TABLE public.hero_videos;
ALTER PUBLICATION supabase_realtime ADD TABLE public.panorama_hotspots;
ALTER PUBLICATION supabase_realtime ADD TABLE public.metal_rates;
ALTER PUBLICATION supabase_realtime ADD TABLE public.promo_codes;

-- ============ SEED DATA ============
INSERT INTO public.collections (slug, name_ru, name_uz, name_en, accent, secondary, hero_image, panorama_image) VALUES
  ('botanical', 'Botanical', 'Botanical', 'Botanical', '#4F74A8', '#D49844', 'backgrounds/hero/hero-hydrangea.jpg', 'backgrounds/panoramas/botanical-panorama-tall-v2.jpg'),
  ('mafia-noir', 'Mafia Noir', 'Mafia Noir', 'Mafia Noir', '#9E1B32', '#D9B25F', 'backgrounds/panoramas/mafia-noir-panorama.jpg', 'backgrounds/panoramas/mafia-noir-panorama.jpg'),
  ('royal-baroque', 'Royal Baroque', 'Royal Baroque', 'Royal Baroque', '#641527', '#C8A04A', 'backgrounds/panoramas/royal-baroque-panorama.jpg', 'backgrounds/panoramas/royal-baroque-panorama.jpg'),
  ('midnight-glacier', 'Midnight Glacier', 'Midnight Glacier', 'Midnight Glacier', '#2F6AC2', '#C9DEF2', 'backgrounds/panoramas/midnight-glacier-panorama.jpg', 'backgrounds/panoramas/midnight-glacier-panorama.jpg'),
  ('tropical', 'Tropical', 'Tropical', 'Tropical', '#0F4C5C', '#CF6384', 'backgrounds/hero/hero-canopy.jpg', 'backgrounds/scenes/scene-be-free.jpg')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.metal_rates (id, usd_uzs, usd_aed, au_585_usd, au_750_usd, au_916_usd, au_999_usd, pt_950_usd)
VALUES ('live', 12850, 3.67, 51.00, 65.20, 79.40, 86.50, 33.40)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.promo_codes (code, discount_pct, active, note) VALUES
  ('MEDLAY10', 10, true, 'Welcome Private Club'),
  ('NOIR15', 15, true, 'Mafia Noir VIP')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.hero_videos (id, sort_order, active, collection_slug, video_url, poster_url, eyebrow_ru, title_ru, cta_label_ru, cta_link) VALUES
  ('hv-01', 1, true, 'botanical', 'videos/hero-01-hydrangea.mp4', 'backgrounds/hero/hero-hydrangea.jpg', 'Глава 01 • Botanical', 'Рождены землёй, усовершенствованы искусством', 'Открыть Botanical', '/collections/botanical'),
  ('hv-02', 2, true, 'mafia-noir', 'videos/hero-02-mafia-noir.mp4', 'backgrounds/panoramas/mafia-noir-panorama.jpg', 'Глава 02 • Mafia Noir', 'Бархатная ночь, рубины и характер', 'Войти в Mafia Noir', '/collections/mafia-noir'),
  ('hv-03', 3, true, 'royal-baroque', 'videos/hero-03-royal-baroque.mp4', 'backgrounds/panoramas/royal-baroque-panorama.jpg', 'Глава 03 • Royal Baroque', 'Императорское величие вне времени', 'Открыть Royal Baroque', '/collections/royal-baroque')
ON CONFLICT (id) DO NOTHING;

-- Key flagship products (seed remaining via /admin or SQL import from src/data/seedCatalog.js)
INSERT INTO public.products (id, slug, collection_slug, col_name, type, name_ru, name_uz, name_en, weight_g, purity, carat, price_usd, old_price_usd, image_url, bestseller, related_ids) VALUES
  ('maf-01', 'diamond-brass-knuckles', 'mafia-noir', 'Mafia Noir', 'art', 'Кастет Diamond Knuckles', 'Diamond Knuckles oltin kastet', 'Diamond Brass Knuckles', 118, '750 (18K)', '6.80 ct', 14500, 16800, 'collections/mafia-noir/01-diamond-brass-knuckles.png', true, ARRAY['maf-07','maf-08','maf-02','maf-05']),
  ('maf-07', 'mafia-ruby-black-diamond-earrings', 'mafia-noir', 'Mafia Noir', 'earrings', 'Серьги Mafia Ruby & Black Diamond', 'Mafia Ruby & Black Diamond sirg‘alar', 'Mafia Ruby & Black Diamond Earrings', 15.6, '750 (18K)', '4.40 ct', 6400, 7350, 'collections/royal-baroque/05-ruby-chandelier-earrings.png', true, ARRAY['maf-01','maf-08','maf-02','maf-05']),
  ('bar-05', 'ruby-chandelier-earrings', 'royal-baroque', 'Royal Baroque', 'earrings', 'Серьги Ruby Chandelier', 'Ruby Chandelier qizil sirg‘alar', 'Ruby Chandelier Earrings', 16.8, '750 (18K)', '4.20 ct', 5800, 6600, 'collections/royal-baroque/05-ruby-chandelier-earrings.png', true, ARRAY['maf-01','bar-01','maf-08','bar-08']),
  ('bar-01', 'royal-ruby-diamond-crown', 'royal-baroque', 'Royal Baroque', 'art', 'Корона Ruby Imperial', 'Ruby Imperial toj', 'Imperial Ruby Crown', 142, '750 (18K)', '11.20 ct', 11800, 13500, 'collections/royal-baroque/01-royal-ruby-diamond-crown.png', true, ARRAY['bar-05','bar-04','bar-08','maf-01']),
  ('bot-06', 'hydrangea-floral-pendant', 'botanical', 'Kohana', 'necklace', 'Кулон Kohana Hydrangea Floral', 'Kohana Hydrangea gul kulon', 'Hydrangea Cluster Pendant', 8.6, '750 (18K)', '1.15 ct', 2890, 3350, 'collections/botanical/06-hydrangea-floral-pendant-necklace.png', true, ARRAY['bot-07','bot-08','bot-10','bot-05']),
  ('glac-03', 'platinum-tennis-diamond-necklace', 'midnight-glacier', 'Midnight Glacier', 'necklace', 'Колье Tennis Platinum', 'Tennis Platinum marjon', 'Platinum Tennis Necklace', 34, 'Pt 950', '8.50 ct', 12900, 14800, 'collections/midnight-glacier/03-platinum-tennis-diamond-necklace.png', true, ARRAY['glac-09','glac-04','glac-05','glac-08'])
ON CONFLICT (id) DO NOTHING;

-- Promote your account to admin after signing up:
-- UPDATE public.profiles SET role = 'admin' WHERE id = '<YOUR_USER_UUID>';
