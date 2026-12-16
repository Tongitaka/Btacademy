-- BTA Phase 5 : tentatives (quiz / exercices / examens) corrigées par le SERVEUR. Ajout seul : ne modifie aucune table existante.
-- À exécuter une fois dans Supabase > SQL Editor.

-- Corrigés (jamais lisibles par les élèves : seulement l'admin et la fonction ci-dessous)
create table if not exists public.bta_exam_keys (
  module_id text not null,
  version   int  not null,
  item      text not null,              -- nom du fichier JSON dans le module
  key       jsonb not null,             -- { "<id question>": {"t":"qcm|texte","a":[...],"p":points} }
  meta      jsonb not null default '{}',-- { "type":"quiz|exercices|examen","duration_min":..,"pass_pct":..,"count":..,"max_attempts":..}
  created_at timestamptz not null default now(),
  primary key (module_id, version, item)
);
alter table public.bta_exam_keys enable row level security;
drop policy if exists "bek_admin" on public.bta_exam_keys;
create policy "bek_admin" on public.bta_exam_keys for all to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

-- Tentatives reçues (une seule ligne par attempt_id : pas de doublon, jamais modifiable par l'élève)
create table if not exists public.bta_attempts (
  attempt_id  uuid primary key,
  student_id  uuid not null references public.profiles(id) on delete cascade,
  module_id   text not null,
  version     int  not null,
  item        text not null,
  kind        text not null,
  answers     jsonb not null default '{}',
  raw         jsonb not null default '{}',
  questions   jsonb not null default '[]',
  started_at  timestamptz,
  finished_at timestamptz,
  duration_s  int,
  received_at timestamptz not null default now(),   -- heure serveur (l'heure du téléphone n'est pas une preuve)
  status      text not null default 'corrige',      -- corrige | hors_delai | refusee
  score numeric, max_score numeric, pct numeric, passed boolean,
  result      jsonb not null default '{}'
);
create index if not exists bta_attempts_student_idx on public.bta_attempts(student_id, module_id, item);
alter table public.bta_attempts enable row level security;
drop policy if exists "ba_select" on public.bta_attempts;
create policy "ba_select" on public.bta_attempts for select to authenticated
  using (student_id = auth.uid() or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));
-- aucune policy insert/update/delete : l'écriture passe uniquement par bta_attempt_submit()

create or replace function public.bta_norm(t text) returns text language sql immutable as $$
  select btrim(regexp_replace(translate(lower(coalesce(t,'')),'àáâäãåçèéêëìíîïñòóôöõùúûüýÿ','aaaaaaceeeeiiiinooooouuuuyy'),'\s+',' ','g'))
$$;

create or replace function public.bta_attempt_submit(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  aid uuid; prev public.bta_attempts;
  kj jsonb; mt jsonb; kind text; qids text[]; qk text; qv jsonb; ans jsonb; ok boolean;
  sc numeric := 0; mx numeric := 0; pct numeric; pass numeric; dur int; st text := 'corrige'; res jsonb; det jsonb := '{}'; n int; maxa int;
begin
  if uid is null then raise exception 'non_connecte'; end if;
  if not exists (select 1 from profiles where id = uid and (role = 'admin' or status = 'approved')) then raise exception 'interdit'; end if;
  if length(p::text) > 200000 then raise exception 'trop_gros'; end if;
  aid := (p->>'attempt_id')::uuid;

  select * into prev from bta_attempts where attempt_id = aid;      -- renvoi déjà reçu : même réponse, aucun doublon
  if found then
    if prev.student_id <> uid then raise exception 'interdit'; end if;
    return prev.result;
  end if;

  select key, meta into kj, mt from bta_exam_keys
   where module_id = p->>'module_id' and version = (p->>'version')::int and item = p->>'item';
  if not found then raise exception 'cle_introuvable'; end if;
  kind := coalesce(mt->>'type', 'exercices');
  pass := coalesce((mt->>'pass_pct')::numeric, 70);
  dur  := greatest(0, coalesce((p->>'duration_s')::int, 0));

  select coalesce(array_agg(distinct x), '{}') into qids from jsonb_array_elements_text(coalesce(p->'questions','[]'::jsonb)) x;
  if kind = 'quiz' and array_length(qids,1) > coalesce((mt->>'count')::int, 20) then raise exception 'trop_de_questions'; end if;

  -- Examen : 1 tentative par cycle. Un examen RATÉ remet le module à 0 % (fait par l'app) et ouvre un nouveau cycle :
  -- on refuse donc seulement s'il existe déjà une tentative RÉUSSIE. Autres cas : plafond max_attempts (0 = illimité).
  maxa := coalesce((mt->>'max_attempts')::int, case when kind = 'examen' then 1 else 0 end);
  if kind = 'examen' and maxa = 1 then
    if exists (select 1 from bta_attempts where student_id = uid and module_id = p->>'module_id' and version = (p->>'version')::int and item = p->>'item' and passed) then st := 'refusee'; end if;
  elsif maxa > 0 then
    select count(*) into n from bta_attempts
     where student_id = uid and module_id = p->>'module_id' and version = (p->>'version')::int and item = p->>'item' and status <> 'refusee';
    if n >= maxa then st := 'refusee'; end if;
  end if;

  if st = 'corrige' then
    for qk, qv in select * from jsonb_each(kj) loop
      continue when kind <> 'examen' and not (qk = any(qids));
      mx := mx + coalesce((qv->>'p')::numeric, 1);
      ans := p->'answers'->qk; ok := false;
      begin
        if ans is not null then
          if qv->>'t' = 'texte' then
            ok := jsonb_typeof(ans) = 'string' and exists (select 1 from jsonb_array_elements_text(qv->'a') a where a = bta_norm(ans #>> '{}'));
          else
            ok := jsonb_typeof(ans) = 'array'
              and (select coalesce(array_agg(distinct v::int order by v::int), '{}') from jsonb_array_elements_text(ans) v)
                = (select coalesce(array_agg(distinct v::int order by v::int), '{}') from jsonb_array_elements_text(qv->'a') v);
          end if;
        end if;
      exception when others then ok := false;
      end;
      if ok then sc := sc + coalesce((qv->>'p')::numeric, 1); end if;
      det := det || jsonb_build_object(qk, ok);
    end loop;
    if kind = 'examen' and mt ? 'duration_min' and dur > (mt->>'duration_min')::int * 60 + 90 then st := 'hors_delai'; sc := 0; end if;
  end if;

  pct := case when mx > 0 then round(100 * sc / mx, 1) else 0 end;
  res := jsonb_build_object('attempt_id', aid, 'status', st, 'score', sc, 'max', mx, 'pct', pct,
                            'passed', (st = 'corrige' and pct >= pass), 'pass_pct', pass);
  if kind <> 'examen' and st = 'corrige' then res := res || jsonb_build_object('detail', det); end if;   -- jamais de détail pour un examen

  insert into bta_attempts(attempt_id, student_id, module_id, version, item, kind, answers, raw, questions, started_at, finished_at, duration_s, status, score, max_score, pct, passed, result)
  values (aid, uid, p->>'module_id', (p->>'version')::int, p->>'item', kind,
          coalesce(p->'answers','{}'), coalesce(p->'raw','{}'), coalesce(p->'questions','[]'),
          nullif(p->>'started_at','')::timestamptz, nullif(p->>'finished_at','')::timestamptz, dur, st, sc, mx, pct, (res->>'passed')::boolean, res);
  return res;
end $$;

revoke all on function public.bta_attempt_submit(jsonb) from public, anon;
grant execute on function public.bta_attempt_submit(jsonb) to authenticated;
