-- Pièces jointes du forum (photo, caméra, vidéo, vocal, audio, fichier).
-- Les fichiers sont sur Cloudflare R2 ; la base ne garde que le lien (URL) et le nom du fichier.
-- À exécuter UNE fois dans Supabase > SQL Editor (après les fichiers du forum). Peut être relancé.

alter table public.forum_posts   add column if not exists img text, add column if not exists aud text, add column if not exists vid text, add column if not exists fil text, add column if not exists filn text;
alter table public.forum_replies add column if not exists img text, add column if not exists aud text, add column if not exists vid text, add column if not exists fil text, add column if not exists filn text;
alter table public.forum_dm      add column if not exists img text, add column if not exists aud text, add column if not exists vid text, add column if not exists fil text, add column if not exists filn text;

-- texte de la notification quand le message n'a pas de texte
create or replace function public.forum_label(t text, img text, aud text, vid text, fil text, filn text) returns text
language sql immutable as $$
  select coalesce(
    nullif(left(regexp_replace(coalesce(t,''), '\s+', ' ', 'g'), 120), ''),
    case when aud is not null then '🎤 Vocal'
         when vid is not null then '🎥 Video'
         when img is not null then '📷 Sary'
         when fil is not null then '📎 ' || coalesce(filn, 'Rakitra')
         else '…' end)
$$;

create or replace function public.forum_post_notify() returns trigger
language plpgsql security definer set search_path = public as $$
declare sn text := public.forum_label(new.txt, new.img, new.aud, new.vid, new.fil, new.filn);
begin
  if new.adm then   -- l'admin publie : TOUT LE MONDE est notifié
    insert into public.notifs(uid, kind, by_uid, by_name, post_id, snippet)
    select p.id, 'admin', new.uid, new.n, new.id, sn
      from public.profiles p where (p.status = 'approved' or p.role = 'admin') and p.id <> new.uid;
  else              -- sinon : seulement les personnes mentionnées (@)
    insert into public.notifs(uid, kind, by_uid, by_name, post_id, snippet)
    select p.id, 'mention', new.uid, new.n, new.id, sn
      from public.profiles p where p.id = any(new.mentions) and p.id <> new.uid and (p.status = 'approved' or p.role = 'admin');
  end if;
  return new;
end $$;

create or replace function public.forum_reply_notify() returns trigger
language plpgsql security definer set search_path = public as $$
declare sn text := public.forum_label(new.txt, new.img, new.aud, new.vid, new.fil, new.filn);
        pa uuid;
begin
  select uid into pa from public.forum_posts where id = new.post_id;
  insert into public.notifs(uid, kind, by_uid, by_name, post_id, snippet)
  select r.uid, r.kind, new.uid, new.n, new.post_id, sn
  from (
    select distinct on (s.uid) s.uid, s.kind
    from (
      select p.id as uid, 'admin'::text as kind, 3 as pr from public.profiles p where new.adm and (p.status = 'approved' or p.role = 'admin')
      union all select x as uid, 'mention'::text, 1 from unnest(new.mentions) x
      union all select pa as uid, 'reply'::text, 2
      union all select c.uid, 'thread'::text, 4 from public.forum_replies c where c.post_id = new.post_id
    ) s
    where s.uid is not null and s.uid <> new.uid
    order by s.uid, s.pr
  ) r
  where exists (select 1 from public.profiles q where q.id = r.uid and (q.status = 'approved' or q.role = 'admin'));
  return new;
end $$;

create or replace function public.forum_dm_notify() returns trigger
language plpgsql security definer set search_path = public as $$
declare nm text; sn text := public.forum_label(new.txt, new.img, new.aud, new.vid, new.fil, new.filn);
begin
  select coalesce(nullif(trim(coalesce(p.pre,'') || ' ' || coalesce(p.nom,'')), ''), case when p.role='admin' then 'Admin' else 'Élève' end) into nm from public.profiles p where p.id = new.from_uid;
  update public.notifs set snippet = sn, created_at = now(), by_name = nm
   where uid = new.to_uid and kind = 'dm' and peer = new.from_uid and not read;
  if not found then
    insert into public.notifs(uid, kind, by_uid, by_name, peer, snippet) values (new.to_uid, 'dm', new.from_uid, nm, new.from_uid, sn);
  end if;
  return new;
end $$;

notify pgrst, 'reload schema';
