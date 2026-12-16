-- BTA Phase 6 : synchronisation (progression + déverrouillage décidé par le SERVEUR). Ajout seul.
-- Ne modifie AUCUNE table existante : profiles est seulement LU, et mis à jour (prog, dn) par bta_sync_push uniquement,
-- avec fusion croissante (une leçon faite ne redevient jamais non faite, sauf remise à zéro d'un examen raté).
-- À exécuter une fois dans Supabase > SQL Editor.

-- Règles des cours (ordre = index du tableau C de l'app). Mettre total à jour si vous ajoutez des leçons.
create table if not exists public.bta_course_rules (
  idx int primary key, total int not null, grp text not null   -- intro | bureau | after | maint | free
);
insert into public.bta_course_rules(idx,total,grp) values
 (0,44,'bureau'),(1,42,'bureau'),(2,45,'bureau'),(3,42,'after'),(4,42,'after'),(5,42,'after'),
 (6,42,'after'),(7,42,'after'),(8,44,'maint'),(9,42,'intro'),(10,36,'free')
on conflict (idx) do nothing;
alter table public.bta_course_rules enable row level security;
drop policy if exists "bcr_read" on public.bta_course_rules;
create policy "bcr_read" on public.bta_course_rules for select to authenticated using (true);
drop policy if exists "bcr_admin" on public.bta_course_rules;
create policy "bcr_admin" on public.bta_course_rules for all to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

-- Journal des envois (un sync_id n'est enregistré qu'une fois : pas de doublon)
create table if not exists public.bta_sync_items (
  sync_id uuid primary key,
  student_id uuid not null references public.profiles(id) on delete cascade,
  device text,
  payload jsonb not null default '{}',
  result jsonb not null default '{}',
  received_at timestamptz not null default now()      -- heure serveur
);
create index if not exists bta_sync_items_student_idx on public.bta_sync_items(student_id, received_at desc);
alter table public.bta_sync_items enable row level security;
drop policy if exists "bsi_select" on public.bta_sync_items;
create policy "bsi_select" on public.bta_sync_items for select to authenticated
  using (student_id = auth.uid() or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

-- Calcul de l'état officiel : mêmes règles que canAccessCourse() de l'app (lues, jamais modifiées)
create or replace function public.bta__state(uid uuid, tot jsonb default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare pj jsonb; prog jsonb; role text; par text; mi int; maint boolean; bur boolean := true; r record;
        done_ int[] := '{}'; unl int[] := '{}'; pp jsonb := '[]'; v int; t int; ok boolean;
begin
  select to_jsonb(x) into pj from profiles x where x.id = uid;
  if pj is null then raise exception 'profil_introuvable'; end if;
  role := pj->>'role'; par := pj->>'parcours'; mi := nullif(pj->>'mod_idx','')::int;
  maint := coalesce(pj->>'maint_ok','false') in ('true','t','1');
  prog := case when jsonb_typeof(pj->'prog') = 'array' then pj->'prog' else '[]'::jsonb end;
  for r in select * from bta_course_rules order by idx loop
    v := coalesce((prog->>r.idx)::int, 0);
    t := least(r.total, coalesce(nullif((tot->>r.idx)::int,0), r.total));      -- jamais plus strict que l'app
    pp := pp || to_jsonb(v);
    if v >= t then done_ := done_ || r.idx; end if;
    if r.grp = 'bureau' and v < t then bur := false; end if;
  end loop;
  for r in select * from bta_course_rules order by idx loop
    ok := case
      when role = 'admin' then true
      when r.grp = 'free' then true
      when par = 'module' and mi is not null then r.idx = mi and (r.grp <> 'maint' or maint)
      when r.grp in ('intro','bureau') then true
      when r.grp = 'maint' then maint
      when r.grp = 'after' then bur
      else false end;
    if ok then unl := unl || r.idx; end if;
  end loop;
  return jsonb_build_object('P', pp, 'dn', coalesce(pj->'dn','{}'::jsonb), 'done', to_jsonb(done_), 'unlocked', to_jsonb(unl), 'at', now());
end $$;
revoke all on function public.bta__state(uuid, jsonb) from public, anon, authenticated;

create or replace function public.bta_unlock_state(tot jsonb default null) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'non_connecte'; end if;
  if not exists (select 1 from profiles where id = auth.uid() and (role = 'admin' or status = 'approved')) then raise exception 'interdit'; end if;
  return bta__state(auth.uid(), tot);
end $$;
revoke all on function public.bta_unlock_state(jsonb) from public, anon;
grant execute on function public.bta_unlock_state(jsonb) to authenticated;

create or replace function public.bta_sync_push(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); sid uuid; prev public.bta_sync_items; pj jsonb; oldp jsonb; oldd jsonb; newp jsonb := '[]'; newd jsonb;
        cp jsonb; rs int[]; i int; o int; c int; cap int; tp text; k text; res jsonb; r record;
begin
  if uid is null then raise exception 'non_connecte'; end if;
  if not exists (select 1 from profiles where id = uid and (role = 'admin' or status = 'approved')) then raise exception 'interdit'; end if;
  if length(p::text) > 50000 then raise exception 'trop_gros'; end if;
  sid := (p->>'sync_id')::uuid;
  select * into prev from bta_sync_items where sync_id = sid;           -- renvoi : même réponse, rien n'est réappliqué
  if found then
    if prev.student_id <> uid then raise exception 'interdit'; end if;
    return prev.result || jsonb_build_object('replayed', true);
  end if;

  select to_jsonb(x) into pj from profiles x where x.id = uid;
  oldp := case when jsonb_typeof(pj->'prog') = 'array' then pj->'prog' else '[]'::jsonb end;
  oldd := case when jsonb_typeof(pj->'dn') = 'object' then pj->'dn' else '{}'::jsonb end;
  cp := case when jsonb_typeof(p->'P') = 'array' then p->'P' else '[]'::jsonb end;
  select coalesce(array_agg(x::int), '{}') into rs from jsonb_array_elements_text(coalesce(p->'resets','[]'::jsonb)) x;
  newd := oldd;

  for r in select * from bta_course_rules order by idx loop
    i := r.idx;
    o := coalesce((oldp->>i)::int, 0);
    if i = any(rs) then o := 0; newd := newd - i::text; end if;       -- examen raté : remise à 0 %, quiz à refaire
    c := greatest(0, coalesce((cp->>i)::int, 0));
    cap := least(1000, greatest(r.total, coalesce((p->'tot'->>i)::int, 0)));
    newp := newp || to_jsonb(greatest(o, least(c, cap)));              -- fusion croissante
  end loop;
  for k in select key from jsonb_each(coalesce(p->'dn','{}'::jsonb)) where value not in ('0'::jsonb,'false'::jsonb,'null'::jsonb) loop
    if k ~ '^\d+$' and exists (select 1 from bta_course_rules where idx = k::int) and not (k::int = any(rs) and not (coalesce(p->'dn','{}'::jsonb) ? k)) then
      newd := newd || jsonb_build_object(k, 1);
    end if;
  end loop;

  select data_type into tp from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='prog';
  if tp = 'jsonb' then execute 'update profiles set prog = $1 where id = $2' using newp, uid;
  elsif tp = 'json' then execute 'update profiles set prog = $1::text::json where id = $2' using newp, uid;
  elsif tp = 'ARRAY' then execute 'update profiles set prog = $1 where id = $2' using array(select jsonb_array_elements_text(newp)::int), uid;
  else raise exception 'schema_inattendu_prog'; end if;
  select data_type into tp from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='dn';
  if tp = 'jsonb' then execute 'update profiles set dn = $1 where id = $2' using newd, uid;
  elsif tp = 'json' then execute 'update profiles set dn = $1::text::json where id = $2' using newd, uid;
  else raise exception 'schema_inattendu_dn'; end if;

  res := bta__state(uid, p->'tot') || jsonb_build_object('sync_id', sid, 'ok', true);
  insert into bta_sync_items(sync_id, student_id, device, payload, result) values (sid, uid, left(p->>'device', 80), p, res);
  return res;
end $$;
revoke all on function public.bta_sync_push(jsonb) from public, anon;
grant execute on function public.bta_sync_push(jsonb) to authenticated;
