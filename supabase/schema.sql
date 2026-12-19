-- Fatboy SSE HQ — Supabase / Postgres schema
-- Run through `npm run db:setup` (applies this file), then `npm run db:seed`.

create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Auth & access
-- ---------------------------------------------------------------------------
create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text not null,
  password_hash text not null,
  role text not null default 'editor' check (role in ('owner','admin','editor','booker','viewer')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_login_at timestamptz
);
drop trigger if exists admin_users_updated_at on public.admin_users;
create trigger admin_users_updated_at before update on public.admin_users
for each row execute function public.set_updated_at();

create table if not exists public.admin_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.admin_users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  ip_hash text,
  user_agent text
);
create index if not exists admin_sessions_user_idx on public.admin_sessions(user_id);
create index if not exists admin_sessions_expires_idx on public.admin_sessions(expires_at);

-- ---------------------------------------------------------------------------
-- Editable site configuration
-- ---------------------------------------------------------------------------
create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
drop trigger if exists site_settings_updated_at on public.site_settings;
create trigger site_settings_updated_at before update on public.site_settings
for each row execute function public.set_updated_at();

create table if not exists public.seo_entries (
  path text primary key,
  title text,
  description text,
  og_image_url text,
  keywords text,
  noindex boolean not null default false,
  updated_at timestamptz not null default now()
);
drop trigger if exists seo_entries_updated_at on public.seo_entries;
create trigger seo_entries_updated_at before update on public.seo_entries
for each row execute function public.set_updated_at();

create table if not exists public.navigation_items (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  href text not null,
  location text not null default 'primary' check (location in ('primary','footer')),
  position integer not null default 0,
  visible boolean not null default true,
  is_external boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Music
-- ---------------------------------------------------------------------------
create table if not exists public.releases (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  kind text not null default 'single' check (kind in ('album','ep','mixtape','single','collaboration','featured','compilation')),
  release_date date,
  artwork_url text,
  artwork_alt text,
  description text,
  credits text,
  label text,
  featured_artists text[] not null default '{}',
  streaming_links jsonb not null default '{}'::jsonb,
  embed_url text,
  source_name text,
  source_url text,
  apple_collection_id text,
  copyright text,
  status text not null default 'draft' check (status in ('draft','published','scheduled','archived')),
  featured boolean not null default false,
  sort_order integer not null default 0,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists releases_public_idx on public.releases(status, release_date desc);
drop trigger if exists releases_updated_at on public.releases;
create trigger releases_updated_at before update on public.releases
for each row execute function public.set_updated_at();

create table if not exists public.tracks (
  id uuid primary key default gen_random_uuid(),
  release_id uuid not null references public.releases(id) on delete cascade,
  position integer not null default 1,
  title text not null,
  duration_ms integer,
  preview_url text,
  apple_track_id text,
  featured_artists text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists tracks_release_idx on public.tracks(release_id, position);
drop trigger if exists tracks_updated_at on public.tracks;
create trigger tracks_updated_at before update on public.tracks
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Video & social
-- ---------------------------------------------------------------------------
create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  youtube_id text not null,
  title text not null,
  description text,
  category text not null default 'music_video' check (category in ('music_video','freestyle','interview','comedy','behind_the_scenes','performance','collaboration','short_form')),
  collection text,
  thumbnail_url text,
  published_at timestamptz,
  duration text,
  source_name text,
  source_url text,
  status text not null default 'draft' check (status in ('draft','published','scheduled','archived')),
  featured boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists videos_public_idx on public.videos(status, category, sort_order);
drop trigger if exists videos_updated_at on public.videos;
create trigger videos_updated_at before update on public.videos
for each row execute function public.set_updated_at();

create table if not exists public.social_posts (
  id uuid primary key default gen_random_uuid(),
  platform text not null check (platform in ('instagram','tiktok','youtube','facebook')),
  caption text not null,
  thumbnail_url text,
  post_url text not null,
  posted_at timestamptz,
  source_note text,
  status text not null default 'draft' check (status in ('draft','published','scheduled','archived')),
  featured boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists social_posts_public_idx on public.social_posts(status, published_at desc);
drop trigger if exists social_posts_updated_at on public.social_posts;
create trigger social_posts_updated_at before update on public.social_posts
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Announcements, events
-- ---------------------------------------------------------------------------
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  excerpt text,
  body text,
  category text not null default 'news',
  image_url text,
  status text not null default 'draft' check (status in ('draft','published','scheduled','archived')),
  pinned boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists announcements_updated_at on public.announcements;
create trigger announcements_updated_at before update on public.announcements
for each row execute function public.set_updated_at();

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  starts_at timestamptz not null,
  ends_at timestamptz,
  venue text,
  city text,
  region text,
  ticket_url text,
  description text,
  event_type text not null default 'performance' check (event_type in ('performance','club_show','hosting','concert','festival','private_event','brand_partnership','sponsorship','interview','media','acting','business')),
  event_status text not null default 'announced' check (event_status in ('announced','on_sale','sold_out','cancelled')),
  image_url text,
  status text not null default 'draft' check (status in ('draft','published','scheduled','archived')),
  featured boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists events_updated_at on public.events;
create trigger events_updated_at before update on public.events
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Bookings
-- ---------------------------------------------------------------------------
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  name text not null,
  company text,
  email text not null,
  phone text,
  category text not null,
  event_date date,
  location text,
  description text not null,
  budget_range text,
  extra_info text,
  status text not null default 'new' check (status in ('new','pending','reviewed','approved','declined','archived')),
  internal_notes text,
  notification_status text not null default 'pending',
  notification_error text,
  ip_hash text,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists bookings_status_idx on public.bookings(status, created_at desc);
drop trigger if exists bookings_updated_at on public.bookings;
create trigger bookings_updated_at before update on public.bookings
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Press, portfolio, photography, media
-- ---------------------------------------------------------------------------
create table if not exists public.press_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  outlet text not null,
  kind text not null default 'article' check (kind in ('interview','article','appearance','press_release','bio','other')),
  url text not null,
  published_at date,
  excerpt text,
  image_url text,
  status text not null default 'draft' check (status in ('draft','published','scheduled','archived')),
  verified boolean not null default false,
  featured boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists press_items_updated_at on public.press_items;
create trigger press_items_updated_at before update on public.press_items
for each row execute function public.set_updated_at();

create table if not exists public.portfolio_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default 'music' check (category in ('music','comedy','acting','interview','collaboration','performance','business','brand','appearance','press','biography')),
  year integer,
  date_label text,
  description text,
  image_url text,
  link_url text,
  status text not null default 'draft' check (status in ('draft','published','scheduled','archived')),
  verified boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists portfolio_items_updated_at on public.portfolio_items;
create trigger portfolio_items_updated_at before update on public.portfolio_items
for each row execute function public.set_updated_at();

create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  image_url text not null,
  alt text not null,
  credit text,
  category text not null default 'official',
  status text not null default 'draft' check (status in ('draft','published','scheduled','archived')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists photos_updated_at on public.photos;
create trigger photos_updated_at before update on public.photos
for each row execute function public.set_updated_at();

create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  public_id text,
  url text not null,
  resource_type text not null default 'image',
  format text,
  width integer,
  height integer,
  bytes integer,
  alt text,
  folder text,
  source text not null default 'url',
  original_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.media_blobs (
  id uuid primary key references public.media_assets(id) on delete cascade,
  data bytea not null
);

-- ---------------------------------------------------------------------------
-- Operations
-- ---------------------------------------------------------------------------
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.admin_users(id) on delete set null,
  actor_email text,
  action text not null,
  entity_type text not null,
  entity_id text,
  summary text not null,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists activity_logs_created_idx on public.activity_logs(created_at desc);

create table if not exists public.rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  count integer not null default 0
);

-- Atomic fixed-window rate limiter. Returns the new count in the current window.
create or replace function public.hit_rate_limit(p_key text, p_window_seconds integer)
returns integer language plpgsql as $$
declare v_count integer;
begin
  insert into public.rate_limits(key, window_start, count)
  values (p_key, now(), 1)
  on conflict (key) do update set
    count = case when public.rate_limits.window_start < now() - make_interval(secs => p_window_seconds) then 1 else public.rate_limits.count + 1 end,
    window_start = case when public.rate_limits.window_start < now() - make_interval(secs => p_window_seconds) then now() else public.rate_limits.window_start end
  returning count into v_count;
  return v_count;
end;
$$;

-- Optional hardening: if Supabase Data API is ever exposed with anon key, RLS denies by default.
do $$
declare t text;
begin
  foreach t in array array['admin_users','admin_sessions','site_settings','seo_entries','navigation_items','releases','tracks','videos','social_posts','announcements','events','bookings','press_items','portfolio_items','photos','media_assets','media_blobs','activity_logs','rate_limits']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;


-- ===========================================================================
-- Realtime, RLS policies and the private admin live-change feed
-- (mirrors supabase/realtime.sql; applied by npm run db:setup)
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- Fatboy SSE — Realtime, RLS and admin live-change feed
--
-- Public pages subscribe to Supabase Realtime with the public anon key.
-- Only the safe, public-content tables below are readable by `anon`, and RLS
-- restricts them to rows the public site is allowed to show. Private tables
-- (admin_users, admin_sessions, media_blobs, activity_logs, rate_limits) are
-- never added to the publication. Bookings carry private contact details and
-- internal notes, and site_settings/seo_entries/media_assets are admin-only
-- data, so they are kept out of the publication entirely: an unauthorized
-- subscriber receives zero events for them. Publishing draft rows or private
-- tables through Postgres Changes also has known RLS gaps (DELETE events are
-- not row-filtered), which is why the publication holds public content only.
--
-- The admin is authenticated with a custom cookie session (not a Supabase Auth
-- user), so admin live updates (bookings, drafts, settings, media, users,
-- activity) use an authenticated server stream (/api/admin/live) backed by the
-- private `live_changes` feed created below.
-- ---------------------------------------------------------------------------

-- Base privileges for the API roles. Table-level SELECT is granted only to
-- the public-content tables in this file.
grant usage on schema public to anon, authenticated;

-- --------------------------- public read policies --------------------------
drop policy if exists "public read published releases" on public.releases;
create policy "public read published releases" on public.releases
  for select to anon, authenticated
  using (status = 'published' or (status = 'scheduled' and published_at is not null and published_at <= now()));

drop policy if exists "public read tracks of visible releases" on public.tracks;
create policy "public read tracks of visible releases" on public.tracks
  for select to anon, authenticated
  using (exists (
    select 1 from public.releases r
    where r.id = tracks.release_id
      and (r.status = 'published' or (r.status = 'scheduled' and r.published_at is not null and r.published_at <= now()))
  ));

drop policy if exists "public read published videos" on public.videos;
create policy "public read published videos" on public.videos
  for select to anon, authenticated
  using (status = 'published' or (status = 'scheduled' and published_at is not null and published_at <= now()));

drop policy if exists "public read published social posts" on public.social_posts;
create policy "public read published social posts" on public.social_posts
  for select to anon, authenticated
  using (status = 'published' or (status = 'scheduled' and published_at is not null and published_at <= now()));

drop policy if exists "public read published announcements" on public.announcements;
create policy "public read published announcements" on public.announcements
  for select to anon, authenticated
  using (status = 'published' or (status = 'scheduled' and published_at is not null and published_at <= now()));

drop policy if exists "public read published events" on public.events;
create policy "public read published events" on public.events
  for select to anon, authenticated
  using (status = 'published' or (status = 'scheduled' and published_at is not null and published_at <= now()));

drop policy if exists "public read verified press" on public.press_items;
create policy "public read verified press" on public.press_items
  for select to anon, authenticated
  using (verified = true and (status = 'published' or (status = 'scheduled' and published_at is not null and published_at <= now())));

drop policy if exists "public read verified portfolio" on public.portfolio_items;
create policy "public read verified portfolio" on public.portfolio_items
  for select to anon, authenticated
  using (verified = true and status = 'published');

drop policy if exists "public read published photos" on public.photos;
create policy "public read published photos" on public.photos
  for select to anon, authenticated
  using (status = 'published');

drop policy if exists "public read visible navigation" on public.navigation_items;
create policy "public read visible navigation" on public.navigation_items
  for select to anon, authenticated
  using (visible = true);

-- SELECT privileges are required in addition to RLS for the realtime service
-- to read the row. Nothing else is granted to anon/authenticated anywhere.
grant select on public.releases, public.tracks, public.videos, public.social_posts,
  public.announcements, public.events, public.press_items, public.portfolio_items,
  public.photos, public.navigation_items
  to anon, authenticated;

-- ------------------------------ publication --------------------------------
-- Public, RLS-filtered content tables only. Full replica identity lets
-- Realtime check RLS against the old and new rows on UPDATE.
do $$
declare t text;
begin
  -- Make sure admin-only tables never linger in the publication.
  foreach t in array array['site_settings','seo_entries','bookings','media_assets']
  loop
    if exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime drop table public.%I', t);
    end if;
  end loop;

  foreach t in array array[
    'releases','tracks','videos','social_posts','announcements','events',
    'press_items','portfolio_items','photos','navigation_items'
  ]
  loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
    execute format('alter table public.%I replica identity full', t);
  end loop;
end $$;

-- ----------------------- private admin change feed -------------------------
-- One tiny append-only row per write in the admin so the cookie-authenticated
-- admin stream can refresh open screens (bookings, drafts, settings, media,
-- users, activity). Never exposed to anon/authenticated and not published.
create table if not exists public.live_changes (
  seq bigserial primary key,
  table_name text not null,
  op text not null,
  row_id text,
  created_at timestamptz not null default now()
);
create index if not exists live_changes_created_idx on public.live_changes(created_at);
alter table public.live_changes enable row level security;
revoke all on public.live_changes from anon, authenticated;
revoke all on sequence public.live_changes_seq_seq from anon, authenticated;

create or replace function public.record_live_change()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_row jsonb;
  v_id text;
begin
  v_row := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  v_id := coalesce(v_row->>'id', v_row->>'key', v_row->>'path');
  insert into public.live_changes(table_name, op, row_id) values (tg_table_name, lower(tg_op), v_id);
  return null;
end;
$$;
revoke all on function public.record_live_change() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array[
    'announcements','events','releases','tracks','videos','social_posts',
    'press_items','portfolio_items','photos','bookings','navigation_items',
    'site_settings','seo_entries','media_assets','admin_users','activity_logs'
  ]
  loop
    execute format('drop trigger if exists %I on public.%I', t || '_live_change', t);
    execute format(
      'create trigger %I after insert or update or delete on public.%I for each row execute function public.record_live_change()',
      t || '_live_change', t
    );
  end loop;
end $$;

-- Server-side rate limiter is not a public RPC.
revoke all on function public.hit_rate_limit(text, integer) from public, anon, authenticated;
