-- BRIEVILLE TECH ACADEMY : abonnements aux notifications PUSH (téléphone). À exécuter une fois dans Supabase > SQL Editor.
create table if not exists public.push_subs(
  id bigint generated always as identity primary key,
  uid uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null unique,
  sub jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists push_subs_uid_idx on public.push_subs(uid);
alter table public.push_subs enable row level security;
drop policy if exists "ps_all" on public.push_subs;
create policy "ps_all" on public.push_subs for all to authenticated using (uid = auth.uid()) with check (uid = auth.uid());
grant select, insert, update, delete on public.push_subs to authenticated;
notify pgrst, 'reload schema';
