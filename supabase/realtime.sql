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
