-- BRIEVILLE TECH ACADEMY : BASE DU FORUM (publications, commentaires, messages privés, notifications).
-- À exécuter EN PREMIER dans Supabase > SQL Editor. Peut être relancé sans risque.
-- Ordre : 1) supabase_forum.sql  2) forum_media.sql  3) forum_delete.sql  4) notifs_plus.sql  (+ push.sql, cert_requests.sql)

create or replace function public.forum_ok() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and (p.status = 'approved' or p.role = 'admin'))
$$;
create or replace function public.forum_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
$$;

create table if not exists public.forum_posts (
  id bigint generated always as identity primary key,
  uid uuid not null references public.profiles(id) on delete cascade,
  n text not null default '',
  adm boolean not null default false,
  txt text not null default '',
  mentions uuid[] not null default '{}',
  created_at timestamptz not null default now()
);
create table if not exists public.forum_replies (
  id bigint generated always as identity primary key,
  post_id bigint not null references public.forum_posts(id) on delete cascade,
  uid uuid not null references public.profiles(id) on delete cascade,
  n text not null default '',
  adm boolean not null default false,
  txt text not null default '',
  mentions uuid[] not null default '{}',
  created_at timestamptz not null default now()
);
create table if not exists public.forum_dm (
  id bigint generated always as identity primary key,
  from_uid uuid not null references public.profiles(id) on delete cascade,
  to_uid uuid not null references public.profiles(id) on delete cascade,
  txt text not null default '',
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.notifs (
  id bigint generated always as identity primary key,
  uid uuid not null references public.profiles(id) on delete cascade,
  kind text not null,
  by_uid uuid,
  by_name text,
  post_id bigint,
  peer uuid,
  snippet text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.notifs add column if not exists by_uid uuid, add column if not exists by_name text, add column if not exists post_id bigint,
  add column if not exists peer uuid, add column if not exists snippet text, add column if not exists read boolean not null default false;

create index if not exists forum_posts_created_idx on public.forum_posts(created_at desc);
create index if not exists forum_replies_post_idx on public.forum_replies(post_id, created_at);
create index if not exists forum_dm_from_idx on public.forum_dm(from_uid, created_at desc);
create index if not exists forum_dm_to_idx on public.forum_dm(to_uid, created_at desc);
create index if not exists notifs_uid_idx on public.notifs(uid, created_at desc);

-- nom + statut admin remplis par le serveur (impossible de tricher)
create or replace function public.forum_fill_author() returns trigger
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  if auth.uid() is not null then new.uid := auth.uid(); end if;
  select p.role, coalesce(nullif(trim(coalesce(p.pre,'') || ' ' || coalesce(p.nom,'')), ''), case when p.role = 'admin' then 'Admin' else 'Élève' end) as nm
    into r from public.profiles p where p.id = new.uid;
  new.n := coalesce(r.nm, 'Élève');
  new.adm := (r.role = 'admin');
  return new;
end $$;
drop trigger if exists forum_posts_fill_t on public.forum_posts;
create trigger forum_posts_fill_t before insert on public.forum_posts for each row execute function public.forum_fill_author();
drop trigger if exists forum_replies_fill_t on public.forum_replies;
create trigger forum_replies_fill_t before insert on public.forum_replies for each row execute function public.forum_fill_author();

-- notifications (versions de base ; forum_media.sql les remplace par les versions avec pièces jointes)
create or replace function public.forum_post_notify() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.adm then
    insert into public.notifs(uid, kind, by_uid, by_name, post_id, snippet)
    select p.id, 'admin', new.uid, new.n, new.id, left(new.txt, 120) from public.profiles p
     where (p.status = 'approved' or p.role = 'admin') and p.id <> new.uid;
  else
    insert into public.notifs(uid, kind, by_uid, by_name, post_id, snippet)
    select p.id, 'mention', new.uid, new.n, new.id, left(new.txt, 120) from public.profiles p
     where p.id = any(new.mentions) and p.id <> new.uid and (p.status = 'approved' or p.role = 'admin');
  end if;
  return new;
end $$;
drop trigger if exists forum_post_notify_t on public.forum_posts;
create trigger forum_post_notify_t after insert on public.forum_posts for each row execute function public.forum_post_notify();

create or replace function public.forum_reply_notify() returns trigger
language plpgsql security definer set search_path = public as $$
declare pa uuid;
begin
  select uid into pa from public.forum_posts where id = new.post_id;
  insert into public.notifs(uid, kind, by_uid, by_name, post_id, snippet)
  select r.uid, r.kind, new.uid, new.n, new.post_id, left(new.txt, 120)
  from (
    select distinct on (s.uid) s.uid, s.kind from (
      select p.id as uid, 'admin'::text as kind, 3 as pr from public.profiles p where new.adm and (p.status = 'approved' or p.role = 'admin')
      union all select x, 'mention'::text, 1 from unnest(new.mentions) x
      union all select pa, 'reply'::text, 2
      union all select c.uid, 'thread'::text, 4 from public.forum_replies c where c.post_id = new.post_id
    ) s where s.uid is not null and s.uid <> new.uid order by s.uid, s.pr
  ) r
  where exists (select 1 from public.profiles q where q.id = r.uid and (q.status = 'approved' or q.role = 'admin'));
  return new;
end $$;
drop trigger if exists forum_reply_notify_t on public.forum_replies;
create trigger forum_reply_notify_t after insert on public.forum_replies for each row execute function public.forum_reply_notify();

create or replace function public.forum_dm_notify() returns trigger
language plpgsql security definer set search_path = public as $$
declare nm text;
begin
  select coalesce(nullif(trim(coalesce(p.pre,'') || ' ' || coalesce(p.nom,'')), ''), case when p.role = 'admin' then 'Admin' else 'Élève' end)
    into nm from public.profiles p where p.id = new.from_uid;
  update public.notifs set snippet = left(new.txt, 120), created_at = now(), by_name = nm
   where uid = new.to_uid and kind = 'dm' and peer = new.from_uid and not read;
  if not found then
    insert into public.notifs(uid, kind, by_uid, by_name, peer, snippet) values (new.to_uid, 'dm', new.from_uid, nm, new.from_uid, left(new.txt, 120));
  end if;
  return new;
end $$;
drop trigger if exists forum_dm_notify_t on public.forum_dm;
create trigger forum_dm_notify_t after insert on public.forum_dm for each row execute function public.forum_dm_notify();

-- annuaire (pour @mentions et nouveau message)
create or replace function public.forum_directory() returns table(id uuid, n text, adm boolean, photo text)
language sql stable security definer set search_path = public as $$
  select p.id,
         coalesce(nullif(trim(coalesce(p.pre,'') || ' ' || coalesce(p.nom,'')), ''), case when p.role = 'admin' then 'Admin' else 'Élève' end),
         (p.role = 'admin'), nullif(p.photo, '')
  from public.profiles p
  where (p.status = 'approved' or p.role = 'admin') and public.forum_ok()
$$;

-- marquer une conversation comme lue
create or replace function public.forum_dm_read(peer uuid) returns void
language sql security definer set search_path = public as $$
  update public.forum_dm set read = true where to_uid = auth.uid() and from_uid = peer and not read;
  update public.notifs set read = true where uid = auth.uid() and kind = 'dm' and notifs.peer = forum_dm_read.peer and not read;
$$;

-- sécurité (RLS)
alter table public.forum_posts enable row level security;
alter table public.forum_replies enable row level security;
alter table public.forum_dm enable row level security;
alter table public.notifs enable row level security;

drop policy if exists "fp_select" on public.forum_posts;
create policy "fp_select" on public.forum_posts for select to authenticated using (public.forum_ok());
drop policy if exists "fp_insert" on public.forum_posts;
create policy "fp_insert" on public.forum_posts for insert to authenticated with check (public.forum_ok() and uid = auth.uid());
drop policy if exists "fp_delete" on public.forum_posts;
create policy "fp_delete" on public.forum_posts for delete to authenticated using (uid = auth.uid() or public.forum_is_admin());

drop policy if exists "fr_select" on public.forum_replies;
create policy "fr_select" on public.forum_replies for select to authenticated using (public.forum_ok());
drop policy if exists "fr_insert" on public.forum_replies;
create policy "fr_insert" on public.forum_replies for insert to authenticated with check (public.forum_ok() and uid = auth.uid());
drop policy if exists "fr_delete" on public.forum_replies;
create policy "fr_delete" on public.forum_replies for delete to authenticated using (uid = auth.uid() or public.forum_is_admin());

drop policy if exists "fd_select" on public.forum_dm;
create policy "fd_select" on public.forum_dm for select to authenticated using (from_uid = auth.uid() or to_uid = auth.uid());
drop policy if exists "fd_insert" on public.forum_dm;
create policy "fd_insert" on public.forum_dm for insert to authenticated with check (public.forum_ok() and from_uid = auth.uid());

drop policy if exists "nf_select" on public.notifs;
create policy "nf_select" on public.notifs for select to authenticated using (uid = auth.uid());
drop policy if exists "nf_update" on public.notifs;
create policy "nf_update" on public.notifs for update to authenticated using (uid = auth.uid()) with check (uid = auth.uid());

grant select, insert, delete on public.forum_posts, public.forum_replies to authenticated;
grant select, insert on public.forum_dm to authenticated;
grant select, update on public.notifs to authenticated;
grant execute on function public.forum_directory(), public.forum_dm_read(uuid), public.forum_ok(), public.forum_is_admin() to authenticated;

notify pgrst, 'reload schema';
