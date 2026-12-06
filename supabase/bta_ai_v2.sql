-- BTA AI (étape 3 = V2) : cours existants (MG + FR) comme sources, recherche RAG, références.
-- Additif et idempotent. À exécuter APRÈS bta_ai.sql et bta_ai_admin.sql.

-- Réglages RAG
alter table public.ai_settings add column if not exists use_rag boolean not null default true;
alter table public.ai_settings add column if not exists rag_top int not null default 3;
do $$ begin
  alter table public.ai_settings add constraint ai_settings_rag_top_chk check (rag_top between 1 and 6);
exception when duplicate_object then null; end $$;

-- Références affichées sous les réponses
alter table public.ai_messages add column if not exists refs jsonb;

-- Texte de recherche normalisé (minuscules, sans accents), maintenu par trigger
alter table public.ai_knowledge add column if not exists search text not null default '';
create or replace function public.ai_knowledge_norm() returns trigger
language plpgsql set search_path = public as $$
begin
  new.search := translate(lower(coalesce(new.title,'') || ' ' || coalesce(new.module,'') || ' ' || coalesce(new.content,'')),
                          'àâäçéèêëîïôöùûüÿñœæ', 'aaaceeeeiioouuuynoa');
  return new;
end $$;
drop trigger if exists ai_knowledge_norm_trg on public.ai_knowledge;
create trigger ai_knowledge_norm_trg before insert or update of title, module, content on public.ai_knowledge
  for each row execute function public.ai_knowledge_norm();

-- Clé unique par source (les lignes manuelles existantes reçoivent une clé)
update public.ai_knowledge set source = 'manual:' || id where coalesce(source, '') = '';
update public.ai_knowledge set title = title;  -- remplit "search" pour l'existant
create unique index if not exists ai_knowledge_source_uq on public.ai_knowledge (source);
create index if not exists ai_knowledge_fts_idx on public.ai_knowledge using gin (to_tsvector('simple', search));

-- Recherche (appelée uniquement par le Worker, clé service) : contenus VALIDÉS seulement
create or replace function public.ai_search(p_q text, p_lang text default 'mg', p_n int default 3)
returns table (id bigint, title text, module text, lang text, source text, content text, score real)
language sql stable security definer set search_path = public as $$
  select k.id, k.title, k.module, k.lang, k.source, k.content,
         (ts_rank_cd(to_tsvector('simple', k.search), q.t) + case when k.lang = p_lang then 0.05 else 0 end)::real as score
  from public.ai_knowledge k, (select to_tsquery('simple', p_q) as t) q
  where k.validated and to_tsvector('simple', k.search) @@ q.t
  order by score desc
  limit greatest(least(p_n, 6), 0)
$$;
revoke all on function public.ai_search(text, text, int) from public, anon, authenticated;
grant execute on function public.ai_search(text, text, int) to service_role;
