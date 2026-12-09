-- ============================================================================
-- 4 of a Kind - Supabase schema
-- ============================================================================
-- Run this ONCE in the Supabase SQL Editor (Dashboard -> SQL Editor -> New query
-- -> paste -> Run). It is idempotent: safe to run again, and safe to run
-- whether or not scripts/001_create_wishlists.sql was ever applied.
--
-- Contract this matches (see lib/use-wishlist.ts):
--   gifts   -> category = 'gift',     user_id = 'bunny' | 'fox' | 'golden' | 'cat'
--   travels -> category = 'location', user_id = 'shared'
-- ============================================================================


-- ---------------------------------------------------------------- table ----
create table if not exists public.wishlists (
  id               uuid        primary key default gen_random_uuid(),
  user_id          text        not null,
  category         text        not null default 'gift',
  item_name        text        not null,
  link             text,
  image_url        text,
  priority         text,
  note             text,
  status           text,
  date_to_go       date,
  estimated_budget text,
  activity_tags    text,
  locations        jsonb,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);


-- ----------------------------------------------------------- constraints ----
-- Added separately, and as NOT VALID, so this script also works on top of an
-- older constraint-free table that already holds rows (NOT VALID applies the
-- rule to new writes without rejecting existing data). On a fresh table every
-- row is already valid, so the difference is invisible.

alter table public.wishlists drop constraint if exists wishlists_category_check;
alter table public.wishlists add  constraint wishlists_category_check
  check (category in ('gift', 'location')) not valid;

alter table public.wishlists drop constraint if exists wishlists_priority_check;
alter table public.wishlists add  constraint wishlists_priority_check
  check (priority is null or priority in ('high', 'medium', 'someday')) not valid;

alter table public.wishlists drop constraint if exists wishlists_status_check;
alter table public.wishlists add  constraint wishlists_status_check
  check (status is null or status in ('dreaming', 'booked', 'visited')) not valid;

alter table public.wishlists drop constraint if exists wishlists_item_name_check;
alter table public.wishlists add  constraint wishlists_item_name_check
  check (length(btrim(item_name)) > 0) not valid;

-- Catches typo'd character ids, which would otherwise make rows silently
-- disappear from every list. Widen this list if you add a fifth friend.
alter table public.wishlists drop constraint if exists wishlists_user_id_check;
alter table public.wishlists add  constraint wishlists_user_id_check
  check (user_id in ('bunny', 'fox', 'golden', 'cat', 'shared')) not valid;


-- --------------------------------------------------------------- indexes ----
-- Both queries in the app are "filter, then newest first", so lead with the
-- filter columns and keep created_at descending in the index.
create index if not exists wishlists_user_category_idx
  on public.wishlists (user_id, category, created_at desc);

create index if not exists wishlists_category_idx
  on public.wishlists (category, created_at desc);

-- Superseded by wishlists_user_category_idx but harmless to keep around, since
-- an older deploy may still be filtering on user_id alone.
create index if not exists wishlists_user_id_idx
  on public.wishlists (user_id);

-- Once you are sure existing rows are clean, tighten the NOT VALID checks above
-- by running each one with VALIDATE CONSTRAINT (they are all no-ops on a fresh
-- table):
--   alter table public.wishlists validate constraint wishlists_category_check;
--   alter table public.wishlists validate constraint wishlists_priority_check;
--   alter table public.wishlists validate constraint wishlists_status_check;
--   alter table public.wishlists validate constraint wishlists_item_name_check;
--   alter table public.wishlists validate constraint wishlists_user_id_check;


-- ------------------------------------------------------------ updated_at ----
create or replace function public.wishlists_touch_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists wishlists_set_updated_at on public.wishlists;
create trigger wishlists_set_updated_at
  before update on public.wishlists
  for each row
  execute function public.wishlists_touch_updated_at();


-- ------------------------------------------------------------------- RLS ----
-- The app currently has no Supabase Auth: every read and write goes through the
-- public anon key, and "who is viewing" is hard-coded in lib/viewer.ts. That
-- means the anon role genuinely needs insert/update/delete, so the policies
-- below are deliberately permissive.
--
-- >>> This is fine for a private link you share with four friends, and it is
-- >>> NOT fine for a public site. Anyone holding the anon key can edit or wipe
-- >>> every row.
--
-- When you add real auth, replace the four policies with ones scoped to the
-- signed-in user, e.g.:
--     using (auth.uid()::text = user_id)
-- ...plus a shared-list policy for category = 'location'.
alter table public.wishlists enable row level security;

drop policy if exists "wishlists readable by anon"  on public.wishlists;
drop policy if exists "wishlists insertable by anon" on public.wishlists;
drop policy if exists "wishlists updatable by anon"  on public.wishlists;
drop policy if exists "wishlists deletable by anon"  on public.wishlists;

create policy "wishlists readable by anon"
  on public.wishlists for select
  to anon, authenticated
  using (true);

create policy "wishlists insertable by anon"
  on public.wishlists for insert
  to anon, authenticated
  with check (true);

create policy "wishlists updatable by anon"
  on public.wishlists for update
  to anon, authenticated
  using (true)
  with check (true);

create policy "wishlists deletable by anon"
  on public.wishlists for delete
  to anon, authenticated
  using (true);


-- ============================================================================
-- OPTIONAL - sample rows
-- ============================================================================
-- Uncomment the whole block below and Run once to fill the site with the same
-- twelve rows the offline demo shows, so a fresh project doesn't look broken.
-- It only inserts when the table is empty, so it never duplicates.
-- Delete these rows later with:  delete from public.wishlists;
--
-- do $$
-- begin
--   if exists (select 1 from public.wishlists) then
--     raise notice 'wishlists already has rows, skipping seed';
--     return;
--   end if;
--
--   insert into public.wishlists
--     (user_id, category, item_name, link, image_url, priority, note,
--      status, date_to_go, estimated_budget, activity_tags, created_at)
--   values
--     -- bunny
--     ('bunny', 'gift', 'Ceramic teapot, two cups', 'https://example.com/teapot',
--      '/gifts/teapot.svg', 'high', 'The matte oat one, not the shiny white.',
--      null, null, null, null, now() - interval '2 days'),
--     ('bunny', 'gift', 'Linen apron', null, '/gifts/apron.svg', 'medium',
--      'She keeps borrowing yours.', null, null, null, null, now() - interval '9 days'),
--     ('bunny', 'gift', 'Pocket sketchbook + pencil set', null, '/gifts/sketchbook.svg',
--      'someday', null, null, null, null, null, now() - interval '21 days'),
--     -- fox
--     ('fox', 'gift', 'Field notebook, waxed cover', null, '/gifts/notebook.svg',
--      'high', 'Lined, not dotted.', null, null, null, null, now() - interval '4 days'),
--     ('fox', 'gift', 'Cast iron skillet, 10 inch', null, '/gifts/skillet.svg',
--      'medium', 'Second-hand is perfect.', null, null, null, null, now() - interval '15 days'),
--     -- golden
--     ('golden', 'gift', 'Picnic blanket, waterproof base', null, '/gifts/picnic.svg',
--      'high', 'Big enough for four.', null, null, null, null, now() - interval '1 day'),
--     ('golden', 'gift', 'Board game night starter', null, '/gifts/boardgame.svg',
--      'someday', null, null, null, null, null, now() - interval '30 days'),
--     -- cat
--     ('cat', 'gift', 'Reading lamp, warm bulb', null, '/gifts/lamp.svg', 'medium',
--      'Something brass, small footprint.', null, null, null, null, now() - interval '6 days'),
--     ('cat', 'gift', 'Turkish coffee set', null, '/gifts/coffee.svg', 'someday',
--      null, null, null, null, null, now() - interval '42 days'),
--     -- travels (shared)
--     ('shared', 'location', 'Hoi An, Vietnam', null, '/travel/hoian.svg', null,
--      'Tailor a set of shirts and eat until we cannot.', 'booked', date '2027-03-14',
--      '~ $640 each', 'food, tailor, river', now() - interval '3 days'),
--     ('shared', 'location', 'Hokkaido in winter', null, '/travel/hokkaido.svg', null,
--      'Snow, onsen, and a lot of soup.', 'dreaming', null,
--      'TBD', 'snow, onsen, food', now() - interval '11 days'),
--     ('shared', 'location', 'Da Lat by motorbike', null, '/travel/dalat.svg', null,
--      'Two days, no plan, coffee farms.', 'visited', date '2025-11-02',
--      '~ $120 each', 'roadtrip, coffee', now() - interval '120 days');
-- end $$;
