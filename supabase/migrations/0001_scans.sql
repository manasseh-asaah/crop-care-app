-- Per-user scan history with deny-by-default row-level security.
-- A user can only ever read or write their own rows.

create table if not exists public.scans (
  id           text primary key,
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at   timestamptz not null default now(),
  result_json  jsonb not null,
  feedback     text,
  context_json jsonb,
  image_uri    text
);

alter table public.scans enable row level security;

create policy "scans_select_own" on public.scans
  for select using (auth.uid() = user_id);

create policy "scans_insert_own" on public.scans
  for insert with check (auth.uid() = user_id);

create policy "scans_update_own" on public.scans
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "scans_delete_own" on public.scans
  for delete using (auth.uid() = user_id);

create index if not exists scans_user_created_idx
  on public.scans (user_id, created_at desc);
