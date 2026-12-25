-- MEDLAY: выполните целиком в Supabase → SQL Editor. Повторный запуск безопасен.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text, phone text, city text, address text,
  role text not null default 'customer' check (role in ('customer','admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.collections (
  id text primary key, slug text unique not null, name text not null, sort int not null default 0,
  bg text, panorama text, tagline_ru text, tagline_uz text, tagline_en text
);

create table if not exists public.products (
  id text primary key, slug text unique not null,
  collection text not null references public.collections(slug),
  line text, type text not null check (type in ('ring','earrings','necklace','brooch','bracelet','cufflinks','art')),
  name_ru text not null, name_uz text, name_en text, desc_ru text, desc_uz text, desc_en text,
  image text not null,
  alloy text not null check (alloy in ('y585','y750','w750','r750','pt950')),
  weight_g numeric not null check (weight_g > 0),
  base_price_usd numeric not null check (base_price_usd > 0),
  old_price_usd numeric default 0,
  stones text[] not null default '{}', carat numeric default 0, clarity text, color text, cut text, cert_no text,
  is_bestseller boolean not null default false, in_stock boolean not null default true,
  related_ids text[] not null default '{}', sort int not null default 0
);

create table if not exists public.hero_videos (
  id text primary key, sort int not null default 0, active boolean not null default true,
  src text not null default '', poster text, world text default 'botanical', link text,
  title_ru text, title_uz text, title_en text, subtitle_ru text, subtitle_uz text, subtitle_en text
);

create table if not exists public.panorama_hotspots (
  id text primary key, panorama text not null,
  product_id text not null references public.products(id) on delete cascade,
  x numeric not null check (x between 0 and 100), y numeric not null check (y between 0 and 100),
  size numeric not null default 25 check (size between 5 and 100)
);
alter table public.panorama_hotspots add column if not exists size numeric not null default 25;
alter table public.panorama_hotspots drop constraint if exists panorama_hotspots_size_check;
alter table public.panorama_hotspots add constraint panorama_hotspots_size_check check (size between 5 and 100);

create table if not exists public.metal_rates (
  code text primary key, value numeric not null check (value > 0), updated_at timestamptz not null default now()
);

create table if not exists public.promo_codes (
  id text primary key, code text unique not null, percent int not null check (percent between 1 and 50), active boolean not null default true
);

create sequence if not exists public.order_number_seq start 1001;
create sequence if not exists public.tree_number_seq start 1;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(), number text unique not null,
  user_id uuid references auth.users(id) on delete set null,
  customer jsonb not null, card text, currency text not null default 'UZS', fx_rate numeric not null default 1,
  total_usd numeric not null,
  status text not null default 'new' check (status in ('new','confirmed','workshop','shipping','delivered','cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id text not null, name text not null, image text,
  alloy text, size text, box text, engraving text, qty int not null check (qty between 1 and 9), unit_usd numeric not null
);

create table if not exists public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id text not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

create table if not exists public.tree_certificates (
  id uuid primary key default gen_random_uuid(), number text unique not null,
  order_id uuid references public.orders(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  holder text, status text not null default 'pending' check (status in ('pending','planted')),
  species text, lat numeric check (lat between -90 and 90), lng numeric check (lng between -180 and 180),
  created_at timestamptz not null default now()
);

create table if not exists public.concierge_inquiries (
  id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete set null,
  name text not null check (char_length(name) <= 80), contact text not null check (char_length(contact) <= 80),
  budget text check (char_length(budget) <= 60), message text not null check (char_length(message) <= 1000),
  product_id text, status text not null default 'new', created_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- ───── Роли ─────
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name) values (new.id, new.raw_user_meta_data->>'full_name') on conflict do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
insert into public.profiles (id) select id from auth.users on conflict do nothing;

-- Покупатель не может назначить себе admin. В SQL Editor (auth.uid() is null) менять роль можно.
create or replace function public.protect_role() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null and not is_admin() then
    raise exception 'role change is not allowed';
  end if;
  return new;
end $$;
drop trigger if exists protect_role on public.profiles;
create trigger protect_role before update on public.profiles for each row execute function public.protect_role();
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.protect_role() from public, anon, authenticated;

-- ───── RLS ─────
do $$
declare t text; p record;
begin
  foreach t in array array['profiles','collections','products','hero_videos','panorama_hotspots','metal_rates','promo_codes','orders','order_items','favorites','tree_certificates','concierge_inquiries','site_settings'] loop
    execute format('alter table public.%I enable row level security', t);
    for p in select policyname from pg_policies where schemaname = 'public' and tablename = t loop
      execute format('drop policy %I on public.%I', p.policyname, t);
    end loop;
    execute format('create policy admin_all on public.%I for all using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
  foreach t in array array['collections','products','panorama_hotspots','metal_rates','site_settings'] loop
    execute format('create policy public_read on public.%I for select using (true)', t);
  end loop;
end $$;

create policy public_read on public.hero_videos for select using (active);
create policy own_read on public.profiles for select using (id = auth.uid());
create policy own_update on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
-- Заказы и сертификаты создаёт только place_order(), владелец их читает
create policy own_read on public.orders for select using (user_id = auth.uid());
create policy own_read on public.order_items for select using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));
create policy own_read on public.tree_certificates for select using (user_id = auth.uid());
create policy own_all on public.favorites for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy anyone_insert on public.concierge_inquiries for insert with check (status = 'new' and (user_id is null or user_id = auth.uid()));
create policy own_read on public.concierge_inquiries for select using (user_id = auth.uid());

-- Explicit Data API grants (RLS still enforces row-level access)
grant usage on schema public to anon, authenticated;
grant select on public.collections, public.products, public.hero_videos, public.panorama_hotspots, public.metal_rates, public.site_settings to anon, authenticated;
grant insert on public.concierge_inquiries to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.favorites to authenticated;
grant select, insert, update, delete on public.orders, public.order_items, public.tree_certificates, public.collections, public.products, public.hero_videos, public.panorama_hotspots, public.metal_rates, public.promo_codes, public.site_settings to authenticated;
grant select, update, delete on public.concierge_inquiries to authenticated;

-- ───── Функции ─────
create or replace function public.check_promo(p_code text) returns int
language sql stable security definer set search_path = public as $$
  select coalesce((select percent from promo_codes where code = upper(trim(p_code)) and active), 0);
$$;

create or replace function public.tree_registry()
returns table (number text, species text, lat numeric, lng numeric, status text)
language sql stable security definer set search_path = public as $$
  select number, species, lat, lng, status from tree_certificates where status = 'planted' order by created_at desc;
$$;

-- Оформление заказа. Цены считаются здесь по той же формуле, что и в src/lib/rates.js
create or replace function public.place_order(payload jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  it jsonb; p products%rowtype; v_items jsonb := '[]'::jsonb;
  v_alloy text; v_qty int; v_base_d numeric; v_sel_d numeric; v_base_p text; v_sel_p text;
  v_rate_base numeric; v_rate_sel numeric; v_unit numeric;
  v_sub numeric := 0; v_set numeric := 0; v_percent int; v_total numeric;
  v_order orders%rowtype; v_certs jsonb := '[]'::jsonb; v_cert text; v_cur text; v_fx numeric; v_customer jsonb := payload->'customer';
begin
  if coalesce(trim(v_customer->>'name'), '') = '' or coalesce(trim(v_customer->>'phone'), '') = ''
     or coalesce(trim(v_customer->>'city'), '') = '' or coalesce(trim(v_customer->>'address'), '') = '' then
    raise exception 'name, phone, city and address are required';
  end if;
  if length(payload::text) > 20000 or coalesce(jsonb_array_length(payload->'items'), 0) not between 1 and 30 then
    raise exception 'invalid order';
  end if;

  for it in select * from jsonb_array_elements(payload->'items') loop
    select * into p from products where id = it->>'product_id' and in_stock;
    if not found then raise exception 'product % is not available', it->>'product_id'; end if;
    v_alloy := it->>'alloy';
    v_qty := (it->>'qty')::int;
    if v_alloy is null or v_alloy not in ('y585','y750','w750','r750','pt950') or v_qty is null or v_qty not between 1 and 9 then
      raise exception 'invalid item';
    end if;
    select d, pur into v_base_d, v_base_p from (values ('y585',13.1,'585'),('y750',15.5,'750'),('w750',15.7,'750'),('r750',15.2,'750'),('pt950',20.1,'pt950')) a(k,d,pur) where k = p.alloy;
    select d, pur into v_sel_d, v_sel_p from (values ('y585',13.1,'585'),('y750',15.5,'750'),('w750',15.7,'750'),('r750',15.2,'750'),('pt950',20.1,'pt950')) a(k,d,pur) where k = v_alloy;
    select value into v_rate_base from metal_rates where code = v_base_p;
    select value into v_rate_sel from metal_rates where code = v_sel_p;
    if v_rate_base is null or v_rate_sel is null then raise exception 'metal rates are missing'; end if;
    v_unit := round(p.weight_g * v_sel_d / v_base_d * v_rate_sel + greatest(0, p.base_price_usd - p.weight_g * v_rate_base));
    v_items := v_items || jsonb_build_object('product_id', p.id, 'name', p.name_ru, 'image', p.image, 'collection', p.collection,
      'alloy', v_alloy, 'size', left(it->>'size', 20), 'box', left(it->>'box', 20), 'engraving', left(it->>'engraving', 30), 'qty', v_qty, 'unit', v_unit);
    v_sub := v_sub + v_unit * v_qty;
  end loop;

  -- 5% на предметы коллекций, из которых взято 2 и больше
  select round(coalesce(sum(amount) * 0.05, 0)) into v_set from (
    select sum((x->>'unit')::numeric * (x->>'qty')::int) amount from jsonb_array_elements(v_items) x
    group by x->>'collection' having sum((x->>'qty')::int) >= 2
  ) s;
  v_percent := check_promo(coalesce(payload->>'promo', ''));
  v_total := v_sub - v_set - round((v_sub - v_set) * v_percent / 100.0);

  v_cur := case when payload->>'currency' in ('UZS','USD','AED') then payload->>'currency' else 'UZS' end;
  v_fx := case when v_cur = 'USD' then 1 else (select value from metal_rates where code = v_cur) end;

  insert into orders (number, user_id, customer, card, currency, fx_rate, total_usd)
  values ('MDL-' || nextval('order_number_seq'), auth.uid(), v_customer, left(payload->>'card', 240), v_cur, coalesce(v_fx, 1), v_total)
  returning * into v_order;

  insert into order_items (order_id, product_id, name, image, alloy, size, box, engraving, qty, unit_usd)
  select v_order.id, x->>'product_id', x->>'name', x->>'image', x->>'alloy', x->>'size', x->>'box', x->>'engraving', (x->>'qty')::int, (x->>'unit')::numeric
  from jsonb_array_elements(v_items) x;

  -- Одно дерево за каждое украшение. Порода и GPS заполняются админом после настоящей посадки
  for i in 1..(select sum((x->>'qty')::int) from jsonb_array_elements(v_items) x) loop
    insert into tree_certificates (number, order_id, user_id, holder)
    values ('MD-' || lpad(nextval('tree_number_seq')::text, 4, '0') || '-UZ', v_order.id, auth.uid(), left(v_customer->>'name', 80))
    returning number into v_cert;
    v_certs := v_certs || to_jsonb(v_cert);
  end loop;

  return jsonb_build_object('id', v_order.id, 'number', v_order.number, 'certificates', v_certs, 'total_usd', v_total,
    'status', v_order.status, 'currency', v_cur, 'fx_rate', v_order.fx_rate, 'created_at', v_order.created_at);
end $$;

-- ───── Storage ─────
insert into storage.buckets (id, name, public) values ('jewelry-media','jewelry-media',true), ('hero-videos','hero-videos',true)
on conflict (id) do update set public = true;

drop policy if exists medlay_public_read on storage.objects;
drop policy if exists medlay_admin_insert on storage.objects;
drop policy if exists medlay_admin_update on storage.objects;
drop policy if exists medlay_admin_delete on storage.objects;
create policy medlay_public_read on storage.objects for select using (bucket_id in ('jewelry-media','hero-videos'));
create policy medlay_admin_insert on storage.objects for insert with check (bucket_id in ('jewelry-media','hero-videos') and public.is_admin());
create policy medlay_admin_update on storage.objects for update using (bucket_id in ('jewelry-media','hero-videos') and public.is_admin());
create policy medlay_admin_delete on storage.objects for delete using (bucket_id in ('jewelry-media','hero-videos') and public.is_admin());

-- ───── Realtime ─────
do $$
declare t text;
begin
  foreach t in array array['collections','products','hero_videos','panorama_hotspots','metal_rates','promo_codes','orders','site_settings'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- ───── Админ-доступ (salom / 0000, bcrypt + сессионные токены) ─────
create schema if not exists medlay_admin;
revoke all on schema medlay_admin from public, anon, authenticated;

create table if not exists medlay_admin.credentials (
  username text primary key,
  password_hash text not null,
  updated_at timestamptz not null default now()
);
create table if not exists medlay_admin.sessions (
  token text primary key,
  username text not null references medlay_admin.credentials(username) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
revoke all on all tables in schema medlay_admin from public, anon, authenticated;

insert into medlay_admin.credentials (username, password_hash)
values ('salom', extensions.crypt('0000', extensions.gen_salt('bf')))
on conflict (username) do nothing;

create or replace function medlay_admin.require_session(p_token text)
returns text language plpgsql security definer set search_path = public, extensions, medlay_admin as $$
declare v_user text;
begin
  delete from medlay_admin.sessions where expires_at <= now();
  if p_token is null or length(p_token) < 32 then raise exception 'unauthorized'; end if;
  select username into v_user from medlay_admin.sessions where token = p_token and expires_at > now();
  if v_user is null then raise exception 'unauthorized'; end if;
  return v_user;
end $$;
revoke all on function medlay_admin.require_session(text) from public, anon, authenticated;

create or replace function public.admin_login(p_login text, p_password text)
returns jsonb language plpgsql security definer set search_path = public, extensions, medlay_admin as $$
declare v_cred medlay_admin.credentials%rowtype; v_token text; v_exp timestamptz := now() + interval '7 days';
begin
  delete from medlay_admin.sessions where expires_at <= now();
  select * into v_cred from medlay_admin.credentials where username = lower(trim(coalesce(p_login, '')));
  if not found or extensions.crypt(coalesce(p_password, ''), v_cred.password_hash) <> v_cred.password_hash then
    raise exception 'invalid_credentials';
  end if;
  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into medlay_admin.sessions (token, username, expires_at) values (v_token, v_cred.username, v_exp);
  return jsonb_build_object('token', v_token, 'username', v_cred.username, 'expires_at', v_exp);
end $$;

create or replace function public.admin_verify(p_token text)
returns boolean language plpgsql security definer set search_path = public, extensions, medlay_admin as $$
begin
  perform medlay_admin.require_session(p_token);
  return true;
exception when others then return false;
end $$;

create or replace function public.admin_logout(p_token text)
returns void language plpgsql security definer set search_path = public, extensions, medlay_admin as $$
begin delete from medlay_admin.sessions where token = p_token; end $$;

create or replace function public.admin_list(p_token text, p_table text)
returns jsonb language plpgsql security definer set search_path = public, extensions, medlay_admin as $$
declare v_res jsonb;
begin
  perform medlay_admin.require_session(p_token);
  case p_table
    when 'orders' then
      select coalesce(jsonb_agg(to_jsonb(o) || jsonb_build_object('order_items',
        coalesce((select jsonb_agg(to_jsonb(oi) order by oi.id) from public.order_items oi where oi.order_id = o.id), '[]'::jsonb))
        order by o.created_at desc), '[]'::jsonb) into v_res from public.orders o;
    when 'tree_certificates' then
      select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at desc), '[]'::jsonb) into v_res from public.tree_certificates t;
    when 'concierge_inquiries' then
      select coalesce(jsonb_agg(to_jsonb(c) order by c.created_at desc), '[]'::jsonb) into v_res from public.concierge_inquiries c;
    when 'promo_codes' then
      select coalesce(jsonb_agg(to_jsonb(p) order by p.code), '[]'::jsonb) into v_res from public.promo_codes p;
    else raise exception 'invalid_table';
  end case;
  return v_res;
end $$;

create or replace function public.admin_upsert(p_token text, p_table text, p_row jsonb)
returns jsonb language plpgsql security definer set search_path = public, extensions, medlay_admin as $$
declare v_res jsonb;
begin
  perform medlay_admin.require_session(p_token);
  case p_table
    when 'collections' then
      insert into public.collections (id, slug, name, sort, bg, panorama, tagline_ru, tagline_uz, tagline_en)
      select r.id, r.slug, r.name, coalesce(r.sort, 0), r.bg, r.panorama, r.tagline_ru, r.tagline_uz, r.tagline_en
      from jsonb_populate_record(null::public.collections, p_row) r
      on conflict (id) do update set slug = excluded.slug, name = excluded.name, sort = excluded.sort,
        bg = excluded.bg, panorama = excluded.panorama, tagline_ru = excluded.tagline_ru, tagline_uz = excluded.tagline_uz, tagline_en = excluded.tagline_en
      returning to_jsonb(collections.*) into v_res;
    when 'products' then
      insert into public.products (id, slug, collection, line, type, name_ru, name_uz, name_en, desc_ru, desc_uz, desc_en,
        image, alloy, weight_g, base_price_usd, old_price_usd, stones, carat, clarity, color, cut, cert_no, is_bestseller, in_stock, related_ids, sort)
      select r.id, r.slug, r.collection, r.line, r.type, r.name_ru, r.name_uz, r.name_en, r.desc_ru, r.desc_uz, r.desc_en,
        r.image, r.alloy, r.weight_g, r.base_price_usd, coalesce(r.old_price_usd, 0), coalesce(r.stones, '{}'), coalesce(r.carat, 0),
        r.clarity, r.color, r.cut, r.cert_no, coalesce(r.is_bestseller, false), coalesce(r.in_stock, true), coalesce(r.related_ids, '{}'), coalesce(r.sort, 0)
      from jsonb_populate_record(null::public.products, p_row) r
      on conflict (id) do update set slug = excluded.slug, collection = excluded.collection, line = excluded.line, type = excluded.type,
        name_ru = excluded.name_ru, name_uz = excluded.name_uz, name_en = excluded.name_en, desc_ru = excluded.desc_ru, desc_uz = excluded.desc_uz, desc_en = excluded.desc_en,
        image = excluded.image, alloy = excluded.alloy, weight_g = excluded.weight_g, base_price_usd = excluded.base_price_usd, old_price_usd = excluded.old_price_usd,
        stones = excluded.stones, carat = excluded.carat, clarity = excluded.clarity, color = excluded.color, cut = excluded.cut, cert_no = excluded.cert_no,
        is_bestseller = excluded.is_bestseller, in_stock = excluded.in_stock, related_ids = excluded.related_ids, sort = excluded.sort
      returning to_jsonb(products.*) into v_res;
    when 'hero_videos' then
      insert into public.hero_videos (id, sort, active, src, poster, world, link, title_ru, title_uz, title_en, subtitle_ru, subtitle_uz, subtitle_en)
      select r.id, coalesce(r.sort, 0), coalesce(r.active, true), coalesce(r.src, ''), r.poster, coalesce(r.world, 'botanical'), r.link,
        r.title_ru, r.title_uz, r.title_en, r.subtitle_ru, r.subtitle_uz, r.subtitle_en
      from jsonb_populate_record(null::public.hero_videos, p_row) r
      on conflict (id) do update set sort = excluded.sort, active = excluded.active, src = excluded.src, poster = excluded.poster, world = excluded.world, link = excluded.link,
        title_ru = excluded.title_ru, title_uz = excluded.title_uz, title_en = excluded.title_en, subtitle_ru = excluded.subtitle_ru, subtitle_uz = excluded.subtitle_uz, subtitle_en = excluded.subtitle_en
      returning to_jsonb(hero_videos.*) into v_res;
    when 'panorama_hotspots' then
      insert into public.panorama_hotspots (id, panorama, product_id, x, y, size)
      select r.id, r.panorama, r.product_id, r.x, r.y, coalesce(r.size, 25)
      from jsonb_populate_record(null::public.panorama_hotspots, p_row) r
      on conflict (id) do update set panorama = excluded.panorama, product_id = excluded.product_id, x = excluded.x, y = excluded.y, size = excluded.size
      returning to_jsonb(panorama_hotspots.*) into v_res;
    when 'promo_codes' then
      insert into public.promo_codes (id, code, percent, active)
      select r.id, upper(trim(r.code)), r.percent, coalesce(r.active, true)
      from jsonb_populate_record(null::public.promo_codes, p_row) r
      on conflict (id) do update set code = excluded.code, percent = excluded.percent, active = excluded.active
      returning to_jsonb(promo_codes.*) into v_res;
    when 'site_settings' then
      insert into public.site_settings (key, value, updated_at)
      values (p_row->>'key', coalesce(p_row->'value', '{}'::jsonb), now())
      on conflict (key) do update set value = excluded.value, updated_at = now()
      returning to_jsonb(site_settings.*) into v_res;
    else raise exception 'invalid_table';
  end case;
  return v_res;
end $$;

create or replace function public.admin_delete(p_token text, p_table text, p_id text)
returns void language plpgsql security definer set search_path = public, extensions, medlay_admin as $$
begin
  perform medlay_admin.require_session(p_token);
  case p_table
    when 'collections' then delete from public.collections where id = p_id;
    when 'products' then delete from public.products where id = p_id;
    when 'hero_videos' then delete from public.hero_videos where id = p_id;
    when 'panorama_hotspots' then delete from public.panorama_hotspots where id = p_id;
    when 'promo_codes' then delete from public.promo_codes where id = p_id;
    else raise exception 'invalid_table';
  end case;
end $$;

create or replace function public.admin_update_record(p_token text, p_table text, p_id text, p_patch jsonb)
returns jsonb language plpgsql security definer set search_path = public, extensions, medlay_admin as $$
declare v_res jsonb;
begin
  perform medlay_admin.require_session(p_token);
  case p_table
    when 'orders' then
      update public.orders set status = coalesce(p_patch->>'status', status) where id = p_id::uuid returning to_jsonb(orders.*) into v_res;
    when 'tree_certificates' then
      update public.tree_certificates set
        species = case when p_patch ? 'species' then p_patch->>'species' else species end,
        lat = case when p_patch ? 'lat' then (p_patch->>'lat')::numeric else lat end,
        lng = case when p_patch ? 'lng' then (p_patch->>'lng')::numeric else lng end,
        status = coalesce(p_patch->>'status', status)
      where id = p_id::uuid returning to_jsonb(tree_certificates.*) into v_res;
    when 'concierge_inquiries' then
      update public.concierge_inquiries set status = coalesce(p_patch->>'status', status) where id = p_id::uuid returning to_jsonb(concierge_inquiries.*) into v_res;
    else raise exception 'invalid_table';
  end case;
  return v_res;
end $$;

create or replace function public.admin_save_rates(p_token text, p_rates jsonb)
returns jsonb language plpgsql security definer set search_path = public, extensions, medlay_admin as $$
declare k text; v numeric;
begin
  perform medlay_admin.require_session(p_token);
  for k, v in select key, value::text::numeric from jsonb_each(p_rates) loop
    if k in ('UZS','AED','585','750','916','999','pt950') and v > 0 then
      insert into public.metal_rates (code, value, updated_at) values (k, v, now())
      on conflict (code) do update set value = excluded.value, updated_at = now();
    end if;
  end loop;
  return (select jsonb_object_agg(code, value) from public.metal_rates);
end $$;

grant execute on function public.admin_login(text, text), public.admin_verify(text), public.admin_logout(text),
  public.admin_list(text, text), public.admin_upsert(text, text, jsonb), public.admin_delete(text, text, text),
  public.admin_update_record(text, text, text, jsonb), public.admin_save_rates(text, jsonb) to anon, authenticated;

-- ───── SEED (генерируется: node scripts/gen-sql-seed.mjs) ─────
insert into public.collections (slug, name, sort, bg, tagline_ru, tagline_uz, tagline_en, id, panorama) values
  ('botanical', 'Botanical', 1, '/assets/backgrounds/panoramas/botanical-world.jpg', 'Сады, птицы и медовые соты', 'Bog‘lar, qushlar va asal mumi', 'Gardens, birds and honeycomb', 'botanical', null),
  ('mafia-noir', 'Mafia Noir', 2, '/assets/backgrounds/panoramas/mafia-noir-world.jpg', 'Рубин, оникс и тяжёлое золото', 'Yoqut, oniks va og‘ir oltin', 'Ruby, onyx and heavy gold', 'mafia-noir', '/assets/backgrounds/panoramas/mafia-noir-panorama-hd.jpg'),
  ('royal-baroque', 'Royal Baroque', 3, '/assets/backgrounds/panoramas/royal-baroque-world.jpg', 'Короны, филигрань, изумруды', 'Tojlar, filigran, zumradlar', 'Crowns, filigree, emeralds', 'royal-baroque', '/assets/backgrounds/panoramas/royal-baroque-panorama-hd.jpg'),
  ('midnight-glacier', 'Midnight Glacier', 4, '/assets/backgrounds/panoramas/midnight-glacier-world.jpg', 'Платина и холодный свет', 'Platina va sovuq nur', 'Platinum and cold light', 'midnight-glacier', '/assets/backgrounds/panoramas/midnight-glacier-panorama-hd.jpg'),
  ('tropical', 'Tropical', 5, '/assets/backgrounds/scenes/scene-be-free.jpg', 'Изумрудная листва и розовые сапфиры', 'Zumrad barglar va pushti sapfirlar', 'Emerald leaves and pink sapphires', 'tropical', null)
on conflict do nothing;

insert into public.products (id, slug, collection, line, type, name_ru, name_uz, name_en, desc_ru, desc_uz, desc_en, image, alloy, weight_g, base_price_usd, old_price_usd, stones, carat, clarity, color, cut, cert_no, is_bestseller, in_stock, related_ids, sort) values
  ('bot-01', 'toucan-brooch', 'botanical', 'Be Free', 'brooch', 'Брошь Toucan', 'Toucan broshi', 'Toucan Brooch', 'Брошь Toucan из коллекции Botanical. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Botanical to‘plamidan Toucan broshi. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Toucan Brooch from the Botanical collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/botanical/01-toucan-brooch.png', 'w750', 14, 3680, 4250, array['diamond','onyx','sapphire'], 2.1, 'VS1', 'F', 'Excellent', null, true, true, '{}', 1),
  ('bot-02', 'flamingo-brooch', 'botanical', 'Be Free', 'brooch', 'Брошь Flamingo', 'Flamingo broshi', 'Flamingo Brooch', 'Брошь Flamingo из коллекции Botanical. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Botanical to‘plamidan Flamingo broshi. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Flamingo Brooch from the Botanical collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/botanical/02-flamingo-brooch.png', 'r750', 11, 3290, 3800, array['diamond','sapphire'], 1.8, 'VS1', 'F', 'Excellent', null, true, true, '{}', 2),
  ('bot-03', 'hummingbird-brooch', 'botanical', 'Be Free', 'brooch', 'Брошь Hummingbird', 'Kolibri broshi', 'Hummingbird Brooch', 'Брошь Hummingbird из коллекции Botanical. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Botanical to‘plamidan Kolibri broshi. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Hummingbird Brooch from the Botanical collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/botanical/03-hummingbird-brooch.png', 'w750', 12, 3450, 3990, array['diamond','sapphire','emerald'], 2.3, 'VS1', 'F', 'Excellent', null, true, true, '{}', 3),
  ('bot-04', 'sapphire-pear-earrings', 'botanical', 'Be True', 'earrings', 'Серьги Sapphire Pear', 'Sapphire Pear sirg‘asi', 'Sapphire Pear Earrings', 'Серьги Sapphire Pear из коллекции Botanical. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Botanical to‘plamidan Sapphire Pear sirg‘asi. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Sapphire Pear Earrings from the Botanical collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/botanical/04-sapphire-pear-earrings.png', 'pt950', 9, 4120, 4750, array['diamond','sapphire'], 4.6, 'VS1', 'F', 'Excellent', null, true, true, '{}', 4),
  ('bot-05', 'diamond-leaf-stud-earrings', 'botanical', 'Be True', 'earrings', 'Серьги Diamond Leaf', 'Olmos barg sirg‘asi', 'Marquise Leaf Studs', 'Серьги Diamond Leaf из коллекции Botanical. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Botanical to‘plamidan Olmos barg sirg‘asi. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Marquise Leaf Studs from the Botanical collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/botanical/05-diamond-leaf-stud-earrings.png', 'w750', 5, 1950, 2300, array['diamond'], 1.6, 'VS1', 'F', 'Excellent', null, false, true, '{}', 5),
  ('bot-06', 'hydrangea-floral-pendant-necklace', 'botanical', 'Kohana', 'necklace', 'Кулон Hydrangea Floral', 'Gortenziya kuloni', 'Hydrangea Cluster Pendant', 'Кулон Hydrangea Floral из коллекции Botanical. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Botanical to‘plamidan Gortenziya kuloni. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Hydrangea Cluster Pendant from the Botanical collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/botanical/06-hydrangea-floral-pendant-necklace.png', 'y750', 7, 2890, 3350, array['diamond'], 1.2, 'VS1', 'F', 'Excellent', null, true, true, '{}', 6),
  ('bot-07', 'hydrangea-floral-stud-earrings', 'botanical', 'Kohana', 'earrings', 'Серьги Hydrangea Studs', 'Gortenziya sirg‘asi', 'Floral Cluster Studs', 'Серьги Hydrangea Studs из коллекции Botanical. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Botanical to‘plamidan Gortenziya sirg‘asi. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Floral Cluster Studs from the Botanical collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/botanical/07-hydrangea-floral-stud-earrings.png', 'y750', 4, 1780, 2100, array['diamond'], 0.9, 'VS1', 'F', 'Excellent', null, false, true, '{}', 7),
  ('bot-08', 'honeycomb-pendant-necklace', 'botanical', 'Just Bee', 'necklace', 'Колье Honeycomb', 'Honeycomb marjoni', 'Honeycomb Necklace', 'Колье Honeycomb из коллекции Botanical. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Botanical to‘plamidan Honeycomb marjoni. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Honeycomb Necklace from the Botanical collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/botanical/08-honeycomb-pendant-necklace.png', 'y750', 10, 3180, 3690, array['diamond'], 1.1, 'VS1', 'F', 'Excellent', null, false, true, '{}', 8),
  ('bot-09', 'honeycomb-triple-drop-earrings', 'botanical', 'Just Bee', 'earrings', 'Серьги Triple Hexagon', 'Uch katakli sirg‘a', 'Honeycomb Drop Earrings', 'Серьги Triple Hexagon из коллекции Botanical. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Botanical to‘plamidan Uch katakli sirg‘a. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Honeycomb Drop Earrings from the Botanical collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/botanical/09-honeycomb-triple-drop-earrings.png', 'y750', 8, 2640, 3100, array['diamond'], 1.3, 'VS1', 'F', 'Excellent', null, false, true, '{}', 9),
  ('bot-10', 'honeycomb-floral-ring', 'botanical', 'Just Bee', 'ring', 'Кольцо Honeycomb Flower', 'Honeycomb gulli uzuk', 'Honeycomb Flower Ring', 'Кольцо Honeycomb Flower из коллекции Botanical. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Botanical to‘plamidan Honeycomb gulli uzuk. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Honeycomb Flower Ring from the Botanical collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/botanical/10-honeycomb-floral-ring.png', 'y750', 5, 2450, 2890, array['diamond'], 0.8, 'VS1', 'F', 'Excellent', null, false, true, '{}', 10),
  ('bot-11', 'botanical-floral-pendant-hd', 'botanical', 'Kohana', 'necklace', 'Кулон Hydrangea Grand', 'Gortenziya Grand kuloni', 'Hydrangea Grand Pendant', 'Кулон Hydrangea Grand из коллекции Botanical. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Botanical to‘plamidan Gortenziya Grand kuloni. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Hydrangea Grand Pendant from the Botanical collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/extra/botanical-floral-pendant-hd.png', 'y750', 11, 4150, 4700, array['diamond'], 2, 'VS1', 'F', 'Excellent', null, false, true, '{}', 11),
  ('bot-12', 'ring-kohana', 'botanical', 'Kohana', 'ring', 'Кольцо Kohana Bloom', 'Kohana Bloom uzugi', 'Kohana Bloom Ring', 'Кольцо Kohana Bloom из коллекции Botanical. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Botanical to‘plamidan Kohana Bloom uzugi. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Kohana Bloom Ring from the Botanical collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/products-original/ring-kohana.png', 'y750', 5, 2450, 2890, array['diamond'], 0.9, 'VS1', 'F', 'Excellent', null, false, true, '{}', 12),
  ('maf-01', 'diamond-brass-knuckles', 'mafia-noir', 'Mafia Noir', 'art', 'Кастет Diamond Knuckles', 'Olmosli kastet (art-obyekt)', 'Diamond Brass Knuckles', 'Кастет Diamond Knuckles из коллекции Mafia Noir. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Mafia Noir to‘plamidan Olmosli kastet (art-obyekt). Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Diamond Brass Knuckles from the Mafia Noir collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/mafia-noir/01-diamond-brass-knuckles.png', 'y750', 60, 14500, 16800, array['diamond'], 7.5, 'VS1', 'F', 'Excellent', null, true, true, '{}', 13),
  ('maf-02', 'cuban-link-diamond-chain', 'mafia-noir', 'Mafia Noir', 'necklace', 'Цепь Cuban Link Pavé', 'Cuban Link olmosli zanjiri', 'Cuban Link Diamond Chain', 'Цепь Cuban Link Pavé из коллекции Mafia Noir. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Mafia Noir to‘plamidan Cuban Link olmosli zanjiri. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Cuban Link Diamond Chain from the Mafia Noir collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/mafia-noir/02-cuban-link-diamond-chain.png', 'y750', 70, 9800, 11200, array['diamond'], 6.2, 'VS1', 'F', 'Excellent', null, true, true, '{}', 14),
  ('maf-03', 'onyx-diamond-signet-ring-left', 'mafia-noir', 'Mafia Noir', 'ring', 'Перстень Onyx Signet I', 'Oniks muhr uzuk I', 'Onyx Signet Ring I', 'Перстень Onyx Signet I из коллекции Mafia Noir. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Mafia Noir to‘plamidan Oniks muhr uzuk I. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Onyx Signet Ring I from the Mafia Noir collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/mafia-noir/03-onyx-diamond-signet-ring-left.png', 'y750', 13, 3400, 3900, array['diamond','onyx'], 1.1, 'VS1', 'F', 'Excellent', null, false, true, '{}', 15),
  ('maf-04', 'onyx-diamond-signet-ring-right', 'mafia-noir', 'Mafia Noir', 'ring', 'Перстень Onyx Signet II', 'Oniks muhr uzuk II', 'Onyx Signet Ring II', 'Перстень Onyx Signet II из коллекции Mafia Noir. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Mafia Noir to‘plamidan Oniks muhr uzuk II. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Onyx Signet Ring II from the Mafia Noir collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/mafia-noir/04-onyx-diamond-signet-ring-right.png', 'y750', 13, 3400, 3900, array['diamond','onyx'], 1.1, 'VS1', 'F', 'Excellent', null, false, true, '{}', 16),
  ('maf-05', 'dagger-diamond-pendant', 'mafia-noir', 'Mafia Noir', 'necklace', 'Кулон Diamond Dagger', 'Xanjar kuloni', 'Diamond Dagger Pendant', 'Кулон Diamond Dagger из коллекции Mafia Noir. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Mafia Noir to‘plamidan Xanjar kuloni. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Diamond Dagger Pendant from the Mafia Noir collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/mafia-noir/05-dagger-diamond-pendant.png', 'y750', 18, 4250, 4950, array['diamond','onyx'], 1.7, 'VS1', 'F', 'Excellent', null, false, true, '{}', 17),
  ('maf-06', 'square-diamond-cufflinks', 'mafia-noir', 'Mafia Noir', 'cufflinks', 'Запонки Noir Square', 'Noir Square zaponkalari', 'Square Diamond Cufflinks', 'Запонки Noir Square из коллекции Mafia Noir. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Mafia Noir to‘plamidan Noir Square zaponkalari. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Square Diamond Cufflinks from the Mafia Noir collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/mafia-noir/06-square-diamond-cufflinks.png', 'y750', 12, 2950, 3400, array['diamond'], 1.4, 'VS1', 'F', 'Excellent', null, false, true, '{}', 18),
  ('maf-07', 'mafia-ruby-black-diamond-earrings', 'mafia-noir', 'Mafia Noir', 'earrings', 'Серьги Noir Ruby Drops', 'Noir yoqut sirg‘alari', 'Ruby & Black Diamond Drops', 'Серьги Noir Ruby Drops из коллекции Mafia Noir. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Mafia Noir to‘plamidan Noir yoqut sirg‘alari. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Ruby & Black Diamond Drops from the Mafia Noir collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/extra/mafia-ruby-black-diamond-earrings.png', 'y585', 12, 5200, 5900, array['ruby','diamond'], 5.4, 'VS1', 'F', 'Excellent', null, true, true, '{}', 19),
  ('maf-08', 'mafia-panther-brooch', 'mafia-noir', 'Mafia Noir', 'brooch', 'Брошь Noir Panther', 'Noir qoplon broshi', 'Noir Panther Brooch', 'Брошь Noir Panther из коллекции Mafia Noir. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Mafia Noir to‘plamidan Noir qoplon broshi. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Noir Panther Brooch from the Mafia Noir collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/extra/mafia-panther-brooch.png', 'w750', 16, 6400, 7300, array['diamond','onyx'], 3.2, 'VS1', 'F', 'Excellent', null, true, true, '{}', 20),
  ('maf-09', 'mafia-halo-solitaire-ring', 'mafia-noir', 'Mafia Noir', 'ring', 'Кольцо Noir Halo Solitaire', 'Noir Halo solitaire uzugi', 'Halo Solitaire Ring', 'Кольцо Noir Halo Solitaire из коллекции Mafia Noir. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Mafia Noir to‘plamidan Noir Halo solitaire uzugi. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Halo Solitaire Ring from the Mafia Noir collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/extra/mafia-halo-solitaire-ring.png', 'y750', 5, 5900, 6700, array['diamond'], 2.4, 'VS1', 'F', 'Excellent', null, false, true, '{}', 21),
  ('bar-01', 'royal-ruby-diamond-crown', 'royal-baroque', 'Royal Baroque', 'art', 'Корона Ruby Imperial', 'Yoqutli imperator toji', 'Imperial Ruby Crown', 'Корона Ruby Imperial из коллекции Royal Baroque. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Royal Baroque to‘plamidan Yoqutli imperator toji. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Imperial Ruby Crown from the Royal Baroque collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/royal-baroque/01-royal-ruby-diamond-crown.png', 'w750', 45, 11800, 13500, array['ruby','diamond'], 9, 'VS1', 'F', 'Excellent', null, true, true, '{}', 22),
  ('bar-02', 'baroque-crest-pendant', 'royal-baroque', 'Royal Baroque', 'necklace', 'Подвеска Royal Crest', 'Royal Crest kuloni', 'Baroque Crest Pendant', 'Подвеска Royal Crest из коллекции Royal Baroque. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Royal Baroque to‘plamidan Royal Crest kuloni. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Baroque Crest Pendant from the Royal Baroque collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/royal-baroque/02-baroque-crest-pendant.png', 'y750', 16, 4600, 5200, array['diamond'], 1.9, 'VS1', 'F', 'Excellent', null, false, true, '{}', 23),
  ('bar-03', 'gold-lion-head-ring', 'royal-baroque', 'Royal Baroque', 'ring', 'Перстень Lion Sovereign', 'Sher boshli uzuk', 'Gold Lion-Head Ring', 'Перстень Lion Sovereign из коллекции Royal Baroque. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Royal Baroque to‘plamidan Sher boshli uzuk. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Gold Lion-Head Ring from the Royal Baroque collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/royal-baroque/03-gold-lion-head-ring.png', 'y750', 18, 4100, 4700, array['diamond'], 0.3, 'VS1', 'F', 'Excellent', null, false, true, '{}', 24),
  ('bar-04', 'emerald-chandelier-necklace', 'royal-baroque', 'Royal Baroque', 'necklace', 'Колье Emerald Chandelier', 'Zumradli marjon', 'Emerald Chandelier Necklace', 'Колье Emerald Chandelier из коллекции Royal Baroque. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Royal Baroque to‘plamidan Zumradli marjon. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Emerald Chandelier Necklace from the Royal Baroque collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/royal-baroque/04-emerald-chandelier-necklace.png', 'y750', 48, 16400, 18900, array['emerald','diamond'], 22, 'VS1', 'F', 'Excellent', null, true, true, '{}', 25),
  ('bar-05', 'ruby-chandelier-earrings', 'royal-baroque', 'Royal Baroque', 'earrings', 'Серьги Ruby Chandelier', 'Yoqutli osma sirg‘alar', 'Ruby Chandelier Earrings', 'Серьги Ruby Chandelier из коллекции Royal Baroque. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Royal Baroque to‘plamidan Yoqutli osma sirg‘alar. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Ruby Chandelier Earrings from the Royal Baroque collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/royal-baroque/05-ruby-chandelier-earrings.png', 'w750', 14, 5800, 6600, array['ruby','diamond'], 6.1, 'VS1', 'F', 'Excellent', null, true, true, '{}', 26),
  ('bar-06', 'gilded-filigree-diamond-cuff', 'royal-baroque', 'Royal Baroque', 'bracelet', 'Браслет Gilded Filigree', 'Filigran bilaguzuk', 'Filigree Diamond Cuff', 'Браслет Gilded Filigree из коллекции Royal Baroque. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Royal Baroque to‘plamidan Filigran bilaguzuk. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Filigree Diamond Cuff from the Royal Baroque collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/royal-baroque/06-gilded-filigree-diamond-cuff.png', 'y750', 38, 6900, 7800, array['diamond'], 3, 'VS1', 'F', 'Excellent', null, false, true, '{}', 27),
  ('bar-07', 'baroque-diamond-cross-pendant', 'royal-baroque', 'Royal Baroque', 'necklace', 'Крест Baroque Diamond', 'Barokko olmosli xoch', 'Baroque Diamond Cross', 'Крест Baroque Diamond из коллекции Royal Baroque. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Royal Baroque to‘plamidan Barokko olmosli xoch. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Baroque Diamond Cross from the Royal Baroque collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/royal-baroque/07-baroque-diamond-cross-pendant.png', 'y585', 12, 3950, 4550, array['diamond'], 2.2, 'VS1', 'F', 'Excellent', null, false, true, '{}', 28),
  ('bar-08', 'ruby-cluster-stud-earrings', 'royal-baroque', 'Royal Baroque', 'earrings', 'Серьги Ruby Cluster', 'Yoqut to‘plamli sirg‘a', 'Ruby Cluster Studs', 'Серьги Ruby Cluster из коллекции Royal Baroque. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Royal Baroque to‘plamidan Yoqut to‘plamli sirg‘a. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Ruby Cluster Studs from the Royal Baroque collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/royal-baroque/08-ruby-cluster-stud-earrings.png', 'y750', 6, 2850, 3300, array['ruby'], 3.4, 'VS1', 'F', 'Excellent', null, false, true, '{}', 29),
  ('bar-09', 'pear-cut-diamond-cocktail-ring', 'royal-baroque', 'Royal Baroque', 'ring', 'Кольцо Pear Cocktail', 'Nok shaklli olmosli uzuk', 'Pear Diamond Cocktail Ring', 'Кольцо Pear Cocktail из коллекции Royal Baroque. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Royal Baroque to‘plamidan Nok shaklli olmosli uzuk. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Pear Diamond Cocktail Ring from the Royal Baroque collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/royal-baroque/09-pear-cut-diamond-cocktail-ring.png', 'y750', 7, 8400, 9600, array['diamond'], 4, 'VS1', 'F', 'Excellent', null, false, true, '{}', 30),
  ('bar-10', 'cushion-cut-diamond-solitaire-ring', 'royal-baroque', 'Royal Baroque', 'ring', 'Кольцо Cushion Heirloom', 'Cushion Heirloom uzugi', 'Cushion Solitaire Ring', 'Кольцо Cushion Heirloom из коллекции Royal Baroque. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Royal Baroque to‘plamidan Cushion Heirloom uzugi. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Cushion Solitaire Ring from the Royal Baroque collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/royal-baroque/10-cushion-cut-diamond-solitaire-ring.png', 'y750', 7, 7600, 8800, array['diamond'], 3.6, 'VS1', 'F', 'Excellent', null, false, true, '{}', 31),
  ('glac-01', 'ice-crystal-diamond-brooch-glacier', 'midnight-glacier', 'Midnight Glacier', 'brooch', 'Брошь Ice Crystal', 'Muz kristali broshi', 'Ice Crystal Brooch', 'Брошь Ice Crystal из коллекции Midnight Glacier. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Midnight Glacier to‘plamidan Muz kristali broshi. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Ice Crystal Brooch from the Midnight Glacier collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/midnight-glacier/01-ice-crystal-diamond-brooch.png', 'pt950', 15, 5100, 5900, array['diamond'], 4.1, 'VS1', 'F', 'Excellent', null, false, true, '{}', 32),
  ('glac-02', 'baguette-diamond-ear-cuff-glacier', 'midnight-glacier', 'Midnight Glacier', 'earrings', 'Кафф Baguette Ice', 'Baguette Ice kaffi', 'Baguette Diamond Ear Cuff', 'Кафф Baguette Ice из коллекции Midnight Glacier. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Midnight Glacier to‘plamidan Baguette Ice kaffi. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Baguette Diamond Ear Cuff from the Midnight Glacier collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/midnight-glacier/02-baguette-diamond-ear-cuff.png', 'w750', 4, 2150, 2500, array['diamond'], 1.5, 'VS1', 'F', 'Excellent', null, false, true, '{}', 33),
  ('glac-03', 'platinum-tennis-diamond-necklace-glacier', 'midnight-glacier', 'Midnight Glacier', 'necklace', 'Колье Tennis Platinum', 'Platina tennis marjoni', 'Platinum Tennis Necklace', 'Колье Tennis Platinum из коллекции Midnight Glacier. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Midnight Glacier to‘plamidan Platina tennis marjoni. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Platinum Tennis Necklace from the Midnight Glacier collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/midnight-glacier/03-platinum-tennis-diamond-necklace.png', 'pt950', 34, 12900, 14800, array['diamond'], 14, 'VS1', 'F', 'Excellent', null, true, true, '{}', 34),
  ('glac-04', 'sapphire-pear-drop-earrings-glacier', 'midnight-glacier', 'Midnight Glacier', 'earrings', 'Серьги Glacial Sapphire', 'Muzlik sapfir sirg‘asi', 'Sapphire Pear Drop Earrings', 'Серьги Glacial Sapphire из коллекции Midnight Glacier. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Midnight Glacier to‘plamidan Muzlik sapfir sirg‘asi. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Sapphire Pear Drop Earrings from the Midnight Glacier collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/midnight-glacier/04-sapphire-pear-drop-earrings.png', 'w750', 10, 4650, 5300, array['sapphire','diamond'], 6.8, 'VS1', 'F', 'Excellent', null, false, true, '{}', 35),
  ('glac-05', 'emerald-cut-diamond-ring-glacier', 'midnight-glacier', 'Midnight Glacier', 'ring', 'Кольцо Emerald Cut', 'Emerald Cut uzugi', 'Emerald-Cut Solitaire Ring', 'Кольцо Emerald Cut из коллекции Midnight Glacier. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Midnight Glacier to‘plamidan Emerald Cut uzugi. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Emerald-Cut Solitaire Ring from the Midnight Glacier collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/midnight-glacier/05-emerald-cut-diamond-ring.png', 'pt950', 6, 6200, 7100, array['diamond'], 3, 'VS1', 'F', 'Excellent', null, true, true, '{}', 36),
  ('glac-06', 'starburst-diamond-pendant-glacier', 'midnight-glacier', 'Midnight Glacier', 'necklace', 'Кулон Frozen Starburst', 'Muz yulduzi kuloni', 'Starburst Diamond Pendant', 'Кулон Frozen Starburst из коллекции Midnight Glacier. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Midnight Glacier to‘plamidan Muz yulduzi kuloni. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Starburst Diamond Pendant from the Midnight Glacier collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/midnight-glacier/06-starburst-diamond-pendant.png', 'w750', 8, 3150, 3650, array['diamond'], 1.4, 'VS1', 'F', 'Excellent', null, false, true, '{}', 37),
  ('glac-07', 'white-gold-diamond-cufflinks-glacier', 'midnight-glacier', 'Midnight Glacier', 'cufflinks', 'Запонки Glacier Octagon', 'Glacier Octagon zaponkalari', 'White Gold Cufflinks', 'Запонки Glacier Octagon из коллекции Midnight Glacier. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Midnight Glacier to‘plamidan Glacier Octagon zaponkalari. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'White Gold Cufflinks from the Midnight Glacier collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/midnight-glacier/07-white-gold-diamond-cufflinks.png', 'w750', 12, 2790, 3200, array['diamond'], 0.9, 'VS1', 'F', 'Excellent', null, false, true, '{}', 38),
  ('glac-08', 'aquamarine-chandelier-earrings-glacier', 'midnight-glacier', 'Midnight Glacier', 'earrings', 'Серьги Aquamarine Drops', 'Akvamarin sirg‘alari', 'Aquamarine Chandelier Earrings', 'Серьги Aquamarine Drops из коллекции Midnight Glacier. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Midnight Glacier to‘plamidan Akvamarin sirg‘alari. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Aquamarine Chandelier Earrings from the Midnight Glacier collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/midnight-glacier/08-aquamarine-chandelier-earrings.png', 'w750', 11, 4380, 5050, array['aquamarine','diamond'], 7.2, 'VS1', 'F', 'Excellent', null, false, true, '{}', 39),
  ('glac-09', 'diamond-panther-link-bracelet-glacier', 'midnight-glacier', 'Midnight Glacier', 'bracelet', 'Браслет Panther-Link', 'Panther-Link bilaguzugi', 'Diamond Panther-Link Bracelet', 'Браслет Panther-Link из коллекции Midnight Glacier. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Midnight Glacier to‘plamidan Panther-Link bilaguzugi. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Diamond Panther-Link Bracelet from the Midnight Glacier collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/midnight-glacier/09-diamond-panther-link-bracelet.png', 'pt950', 42, 9200, 10600, array['diamond'], 8, 'VS1', 'F', 'Excellent', null, false, true, '{}', 40),
  ('glac-10', 'brilliant-halo-diamond-ring-glacier', 'midnight-glacier', 'Midnight Glacier', 'ring', 'Кольцо Midnight Halo', 'Midnight Halo uzugi', 'Brilliant Halo Ring', 'Кольцо Midnight Halo из коллекции Midnight Glacier. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Midnight Glacier to‘plamidan Midnight Halo uzugi. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Brilliant Halo Ring from the Midnight Glacier collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/midnight-glacier/10-brilliant-halo-diamond-ring.png', 'pt950', 6, 5400, 6200, array['diamond'], 2.2, 'VS1', 'F', 'Excellent', null, false, true, '{}', 41),
  ('trop-01', 'emerald-diamond-leaf-necklace', 'tropical', 'Tropical', 'necklace', 'Колье Emerald Leaf', 'Zumrad barg marjoni', 'Emerald Leaf Necklace', 'Колье Emerald Leaf из коллекции Tropical. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Tropical to‘plamidan Zumrad barg marjoni. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Emerald Leaf Necklace from the Tropical collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/tropical/01-emerald-diamond-leaf-necklace.png', 'w750', 40, 7200, 8400, array['emerald','diamond'], 16, 'VS1', 'F', 'Excellent', null, true, true, '{}', 42),
  ('trop-02', 'pink-cockatoo-brooch', 'tropical', 'Tropical', 'brooch', 'Брошь Pink Cockatoo', 'Pushti kakadu broshi', 'Pink Cockatoo Brooch', 'Брошь Pink Cockatoo из коллекции Tropical. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Tropical to‘plamidan Pushti kakadu broshi. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Pink Cockatoo Brooch from the Tropical collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/tropical/02-pink-cockatoo-brooch.png', 'r750', 13, 3850, 4400, array['sapphire','emerald','diamond'], 2.6, 'VS1', 'F', 'Excellent', null, false, true, '{}', 43),
  ('trop-03', 'flamingo-tropical-brooch', 'tropical', 'Tropical', 'brooch', 'Брошь Flamingo Tropica', 'Flamingo Tropica broshi', 'Flamingo Tropica Brooch', 'Брошь Flamingo Tropica из коллекции Tropical. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Tropical to‘plamidan Flamingo Tropica broshi. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Flamingo Tropica Brooch from the Tropical collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/tropical/03-flamingo-tropical-brooch.png', 'r750', 14, 3590, 4100, array['sapphire','onyx','diamond'], 2.4, 'VS1', 'F', 'Excellent', null, false, true, '{}', 44),
  ('trop-04', 'tropical-flower-brooch-small', 'tropical', 'Tropical', 'brooch', 'Брошь Orchid Spark', 'Orchid Spark broshi', 'Orchid Spark Brooch', 'Брошь Orchid Spark из коллекции Tropical. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Tropical to‘plamidan Orchid Spark broshi. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Orchid Spark Brooch from the Tropical collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/tropical/04-tropical-flower-brooch-small.png', 'w750', 8, 2150, 2500, array['emerald','sapphire','diamond'], 1.5, 'VS1', 'F', 'Excellent', null, false, true, '{}', 45),
  ('trop-05', 'tropical-flower-cluster-brooch', 'tropical', 'Tropical', 'brooch', 'Брошь Twin Orchids', 'Qo‘sh orxideya broshi', 'Twin Orchid Brooch', 'Брошь Twin Orchids из коллекции Tropical. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Tropical to‘plamidan Qo‘sh orxideya broshi. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Twin Orchid Brooch from the Tropical collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/tropical/05-tropical-flower-cluster-brooch.png', 'w750', 15, 3120, 3650, array['emerald','diamond'], 2.8, 'VS1', 'F', 'Excellent', null, false, true, '{}', 46),
  ('trop-06', 'emerald-diamond-leaf-bracelet', 'tropical', 'Tropical', 'bracelet', 'Браслет Emerald Vine', 'Zumrad novda bilaguzugi', 'Emerald Leaf Bracelet', 'Браслет Emerald Vine из коллекции Tropical. Ручная закрепка камней, лабораторные бриллианты, подарочная шкатулка.', 'Tropical to‘plamidan Zumrad novda bilaguzugi. Toshlar qo‘lda o‘rnatilgan, laboratoriya olmoslari, sovg‘a qutisi.', 'Emerald Leaf Bracelet from the Tropical collection. Hand-set stones, lab-grown diamonds, gift box included.', '/assets/collections/tropical/06-emerald-diamond-leaf-bracelet.png', 'w750', 26, 5400, 6200, array['emerald','diamond'], 9.4, 'VS1', 'F', 'Excellent', null, false, true, '{}', 47)
on conflict do nothing;

insert into public.panorama_hotspots (id, panorama, product_id, x, y, size) values
  ('botanical-be-free:bot-01', 'botanical-be-free', 'bot-01', 29, 49.4, 23.6),
  ('botanical-be-free:bot-02', 'botanical-be-free', 'bot-02', 56.3, 45.8, 22.8),
  ('botanical-be-free:bot-03', 'botanical-be-free', 'bot-03', 80.1, 55.1, 21.4),
  ('botanical-be-true:bot-04', 'botanical-be-true', 'bot-04', 25.4, 48.9, 23.1),
  ('botanical-be-true:bot-05', 'botanical-be-true', 'bot-05', 50.7, 48.1, 16),
  ('botanical-kohana:bot-12', 'botanical-kohana', 'bot-12', 24.4, 50.1, 10),
  ('botanical-kohana:bot-06', 'botanical-kohana', 'bot-06', 52.6, 50, 21),
  ('botanical-kohana:bot-07', 'botanical-kohana', 'bot-07', 77.4, 54.7, 10),
  ('botanical-just-bee:bot-08', 'botanical-just-bee', 'bot-08', 31.4, 50.6, 29.2),
  ('botanical-just-bee:bot-09', 'botanical-just-bee', 'bot-09', 62.8, 39.1, 16.2),
  ('botanical-just-bee:bot-10', 'botanical-just-bee', 'bot-10', 77, 63.5, 12.2),
  ('mafia-noir:maf-01', 'mafia-noir', 'maf-01', 52, 13.4, 67.3),
  ('mafia-noir:maf-02', 'mafia-noir', 'maf-02', 57, 35, 85.9),
  ('mafia-noir:maf-03', 'mafia-noir', 'maf-03', 50.5, 34.9, 20.3),
  ('mafia-noir:maf-04', 'mafia-noir', 'maf-04', 69.4, 37.9, 22.6),
  ('mafia-noir:maf-06', 'mafia-noir', 'maf-06', 29.5, 58, 33.9),
  ('mafia-noir:maf-05', 'mafia-noir', 'maf-05', 34.4, 68.4, 31.9),
  ('mafia-noir:maf-08', 'mafia-noir', 'maf-08', 68.5, 83.6, 46.9),
  ('mafia-noir:maf-07', 'mafia-noir', 'maf-07', 31.4, 87.2, 39.3),
  ('mafia-noir:maf-09', 'mafia-noir', 'maf-09', 72.7, 92.4, 25),
  ('royal-baroque:bar-01', 'royal-baroque', 'bar-01', 31.8, 15.8, 34.4),
  ('royal-baroque:bar-02', 'royal-baroque', 'bar-02', 68.4, 15.7, 24.3),
  ('royal-baroque:bar-03', 'royal-baroque', 'bar-03', 26.6, 36.9, 22.6),
  ('royal-baroque:bar-04', 'royal-baroque', 'bar-04', 70.1, 41, 55.7),
  ('royal-baroque:bar-06', 'royal-baroque', 'bar-06', 70.4, 58.9, 43.2),
  ('royal-baroque:bar-05', 'royal-baroque', 'bar-05', 34.2, 64.2, 37.8),
  ('royal-baroque:bar-09', 'royal-baroque', 'bar-09', 72.4, 68, 26.6),
  ('royal-baroque:bar-07', 'royal-baroque', 'bar-07', 34.7, 89.3, 39.8),
  ('royal-baroque:bar-08', 'royal-baroque', 'bar-08', 65.2, 84.7, 26.6),
  ('royal-baroque:bar-10', 'royal-baroque', 'bar-10', 72.7, 92.5, 25),
  ('midnight-glacier:glac-01', 'midnight-glacier', 'glac-01', 36.1, 13.3, 37.8),
  ('midnight-glacier:glac-02', 'midnight-glacier', 'glac-02', 71, 8.9, 21.6),
  ('midnight-glacier:glac-03', 'midnight-glacier', 'glac-03', 30.2, 33.1, 60.4),
  ('midnight-glacier:glac-04', 'midnight-glacier', 'glac-04', 69.6, 40.6, 29.7),
  ('midnight-glacier:glac-05', 'midnight-glacier', 'glac-05', 27.1, 58.5, 23.4),
  ('midnight-glacier:glac-06', 'midnight-glacier', 'glac-06', 49.9, 64.8, 19.1),
  ('midnight-glacier:glac-07', 'midnight-glacier', 'glac-07', 78.3, 68.8, 30.9),
  ('midnight-glacier:glac-08', 'midnight-glacier', 'glac-08', 32.6, 86.8, 38),
  ('midnight-glacier:glac-09', 'midnight-glacier', 'glac-09', 51, 90.2, 59.7),
  ('midnight-glacier:glac-10', 'midnight-glacier', 'glac-10', 76.4, 93.2, 19.4)
on conflict do nothing;

insert into public.hero_videos (id, sort, active, src, poster, world, link, title_ru, title_uz, title_en, subtitle_ru, subtitle_uz, subtitle_en) values
  ('v1', 1, true, '/assets/videos/hero-01-mafia-noir.mp4', '/assets/backgrounds/panoramas/mafia-noir-world.jpg', 'mafia-noir', '/catalog/mafia-noir', 'Ночь принадлежит смелым', 'Tun jasurlarniki', 'The night belongs to the bold', 'Красное платье, чёрные бриллианты и рубины', 'Qizil libos, qora olmos va yoqut', 'A red dress, black diamonds and rubies'),
  ('v2', 2, true, '/assets/videos/hero-02-royal-baroque.mp4', '/assets/backgrounds/panoramas/royal-baroque-world.jpg', 'royal-baroque', '/catalog/royal-baroque', 'Наследие императриц', 'Malikalar merosi', 'The heritage of empresses', 'Корона, изумрудное колье и золотой свет', 'Toj, zumrad marjon va oltin nur', 'A crown, an emerald necklace and golden light'),
  ('v3', 3, true, '/assets/videos/hero-03-midnight-glacier.mp4', '/assets/backgrounds/panoramas/midnight-glacier-world.jpg', 'midnight-glacier', '/catalog/midnight-glacier', 'Платина и холодный свет', 'Platina va sovuq nur', 'Platinum and cold light', 'Ледяной дворец, сапфиры и чистейшие бриллианты', 'Muz saroyi, sapfir va sof olmoslar', 'An ice palace, sapphires and pure diamonds')
on conflict do nothing;

insert into public.metal_rates (code, value) values
  ('585', 67.52),
  ('750', 86.57),
  ('916', 105.72),
  ('999', 115.3),
  ('UZS', 12064),
  ('AED', 3.6725),
  ('pt950', 40.16)
on conflict do nothing;

insert into public.promo_codes (id, code, percent, active) values
  ('MEDLAY10', 'MEDLAY10', 10, true)
on conflict do nothing;

insert into public.site_settings (key, value) values
  ('contact', '{"phone":"","telegram":""}'::jsonb)
on conflict do nothing;
