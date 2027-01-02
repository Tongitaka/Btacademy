-- 9c : tetezana Forum akaiky (OC) <-> forum Supabase. Fanampiana ihany (tsy manova ny efa misy), azo averina alefa.
alter table public.forum_posts   add column if not exists oc_id text;
alter table public.forum_posts   add column if not exists oc_ti text;
alter table public.forum_replies add column if not exists oc_id text;
create unique index if not exists forum_posts_oc_id_uq   on public.forum_posts(oc_id)   where oc_id is not null;
create unique index if not exists forum_replies_oc_id_uq on public.forum_replies(oc_id) where oc_id is not null;
grant select, insert on public.forum_posts, public.forum_replies to service_role;
grant select on public.profiles, public.bta_devices to service_role;
