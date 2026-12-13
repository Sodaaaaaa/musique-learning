-- Schéma Supabase pour « Partition — apprendre le piano ».
-- À coller dans Supabase > SQL Editor > New query, puis « Run ». Peut être relancé sans risque.

-- 1) Progression : une ligne JSON par utilisateur.
create table if not exists public.progress (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.progress enable row level security;

drop policy if exists "progress: lecture perso" on public.progress;
drop policy if exists "progress: création perso" on public.progress;
drop policy if exists "progress: modification perso" on public.progress;
create policy "progress: lecture perso" on public.progress
  for select using (auth.uid() = user_id);
create policy "progress: création perso" on public.progress
  for insert with check (auth.uid() = user_id);
create policy "progress: modification perso" on public.progress
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 2) Partitions privées : bucket « scores » (non public), un dossier par utilisateur.
insert into storage.buckets (id, name, public, file_size_limit)
values ('scores', 'scores', false, 10485760)
on conflict (id) do update set public = false;

drop policy if exists "scores: lecture perso" on storage.objects;
drop policy if exists "scores: envoi perso" on storage.objects;
drop policy if exists "scores: modification perso" on storage.objects;
drop policy if exists "scores: suppression perso" on storage.objects;
create policy "scores: lecture perso" on storage.objects
  for select using (bucket_id = 'scores' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "scores: envoi perso" on storage.objects
  for insert with check (bucket_id = 'scores' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "scores: modification perso" on storage.objects
  for update using (bucket_id = 'scores' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "scores: suppression perso" on storage.objects
  for delete using (bucket_id = 'scores' and (storage.foldername(name))[1] = auth.uid()::text);
