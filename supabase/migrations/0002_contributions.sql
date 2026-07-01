-- Opt-in contributions for the data flywheel: the scan image plus its prediction and the
-- farmer's feedback, so real-world accuracy can be measured and the model retrained on
-- Ghana-specific field data. Deny-by-default RLS; a user only ever touches their own rows.
-- Anonymous-auth users (field participants with no account) get their own auth.uid() and
-- are scoped exactly the same way.

create table if not exists public.contributions (
  id            text primary key,
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  scan_id       text not null,
  image_path    text,
  crop          text,
  disease       text,
  confidence    real,
  status        text,
  feedback      text,
  context_json  jsonb,
  model_version text,
  app_version   text,
  created_at    timestamptz not null default now()
);

alter table public.contributions enable row level security;

create policy "contributions_insert_own" on public.contributions
  for insert with check (auth.uid() = user_id);
create policy "contributions_select_own" on public.contributions
  for select using (auth.uid() = user_id);
create policy "contributions_update_own" on public.contributions
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "contributions_delete_own" on public.contributions
  for delete using (auth.uid() = user_id);

create index if not exists contributions_created_idx on public.contributions (created_at desc);
create index if not exists contributions_crop_disease_idx on public.contributions (crop, disease);

-- Private bucket for the scan images.
insert into storage.buckets (id, name, public)
  values ('contributions', 'contributions', false)
  on conflict (id) do nothing;

-- A user may read/write only objects under their own uid prefix: contributions/<uid>/<file>.
create policy "contrib_objects_insert_own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'contributions' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "contrib_objects_select_own" on storage.objects
  for select to authenticated
  using (bucket_id = 'contributions' and (storage.foldername(name))[1] = auth.uid()::text);
