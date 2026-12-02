-- BRIEVILLE TECH ACADEMY : Demande certificat Bureautique (24h) + Cloudflare R2 + MP + Push FCM
create table if not exists public.cert_requests (
  id bigint generated always as identity primary key,
  uid uuid not null references public.profiles(id) on delete cascade,
  course_idx int not null default 0,
  course_title text not null,
  status text not null default 'pending' check (status in ('pending','ready','rejected')),
  cert_url text not null default '',
  cert_ref text not null default '',
  requested_at timestamptz not null default now(),
  ready_at timestamptz,
  admin_note text not null default ''
);

create index if not exists cert_requests_uid_idx on public.cert_requests(uid, requested_at desc);
create index if not exists cert_requests_status_idx on public.cert_requests(status);

alter table public.cert_requests enable row level security;

drop policy if exists "cr_select" on public.cert_requests;
create policy "cr_select" on public.cert_requests for select to authenticated
using (uid = auth.uid() or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

drop policy if exists "cr_insert" on public.cert_requests;
create policy "cr_insert" on public.cert_requests for insert to authenticated
with check (uid = auth.uid());

drop policy if exists "cr_update_admin" on public.cert_requests;
create policy "cr_update_admin" on public.cert_requests for update to authenticated
using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

create or replace function public.cert_req_notify() returns trigger
language plpgsql security definer set search_path = public as $$
declare nm text;
begin
  select trim(coalesce(pre,'') || ' ' || coalesce(nom,'')) into nm from public.profiles where id = new.uid;
  insert into public.notifs(uid, kind, by_uid, by_name, snippet)
  select a.id, 'cert_req', new.uid, coalesce(nullif(nm,''), 'Mpianatra'),
         left(new.course_title || ' · 24h', 120)
  from public.profiles a where a.role = 'admin' and a.id <> new.uid;
  return new;
end $$;

drop trigger if exists cert_req_notify_t on public.cert_requests;
create trigger cert_req_notify_t after insert on public.cert_requests
for each row execute function public.cert_req_notify();

create or replace function public.cert_ready_notify() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'ready' and old.status is distinct from 'ready' then
    insert into public.notifs(uid, kind, by_name, snippet)
    values (new.uid, 'cert_ready', 'Admin', left(new.course_title || ' (' || coalesce(new.cert_ref,'') || ')', 120));
  end if;
  return new;
end $$;

drop trigger if exists cert_ready_notify_t on public.cert_requests;
create trigger cert_ready_notify_t after update of status on public.cert_requests
for each row execute function public.cert_ready_notify();

create or replace function public.cert_req_dm() returns trigger
language plpgsql security definer set search_path = public as $$
declare st_name text;
begin
  select trim(coalesce(pre,'') || ' ' || coalesce(nom,'')) into st_name
  from public.profiles where id = new.uid;

  insert into public.forum_dm(from_uid, to_uid, txt)
  select new.uid, a.id,
         '🎓 Demande certificat (' || coalesce(nullif(st_name,''), 'Mpianatra') || ') : ' ||
         new.course_title || ' · Réf ' || coalesce(new.cert_ref,'') || ' · Délai 24h.'
  from public.profiles a
  where a.role = 'admin' and a.id <> new.uid;

  return new;
end $$;

drop trigger if exists cert_req_dm_t on public.cert_requests;
create trigger cert_req_dm_t after insert on public.cert_requests
for each row execute function public.cert_req_dm();

create or replace function public.cert_ready_dm() returns trigger
language plpgsql security definer set search_path = public as $$
declare adm_id uuid;
begin
  if new.status = 'ready' and old.status is distinct from 'ready' then
    select id into adm_id from public.profiles where role = 'admin' order by created_at asc limit 1;
    if adm_id is not null and adm_id <> new.uid then
      insert into public.forum_dm(from_uid, to_uid, txt, img)
      values (
        adm_id,
        new.uid,
        '📜 Vonona ny certificat-nao (' || new.course_title || ' · Réf ' || coalesce(new.cert_ref,'') || ') : ' || coalesce(new.cert_url,''),
        case when coalesce(new.cert_url,'') ~* '\.(jpe?g|png|webp|gif)(\?.*)?$' then new.cert_url else null end
      );
    end if;
  end if;
  return new;
end $$;

drop trigger if exists cert_ready_dm_t on public.cert_requests;
create trigger cert_ready_dm_t after update of status on public.cert_requests
for each row execute function public.cert_ready_dm();

grant select, insert, update on public.cert_requests to authenticated;
grant usage, select on sequence public.cert_requests_id_seq to authenticated;
notify pgrst, 'reload schema';
