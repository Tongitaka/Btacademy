-- BTA AI (étape 6) : multi-fournisseurs IA + bascule automatique (fallback).
-- Additif et idempotent. À exécuter APRÈS bta_ai.sql, bta_ai_admin.sql et bta_ai_v2.sql.
-- Les élèves ne voient JAMAIS quel fournisseur répond : seules les tables ci-dessous (admin) le savent.

-- Réglage global : bascule automatique sur le fournisseur suivant en cas d'échec / quota épuisé
alter table public.ai_settings add column if not exists fallback boolean not null default true;

-- ---------- ai_providers : ordre de priorité, activation, modèle, état de santé ----------
create table if not exists public.ai_providers (
  id text primary key,
  label text not null default '',
  enabled boolean not null default false,
  priority int not null default 100,
  model text not null default '',
  cooldown_until timestamptz,
  last_error text,
  last_error_at timestamptz,
  last_ok_at timestamptz,
  ok_total int not null default 0,
  fail_total int not null default 0,
  day date,
  ok_day int not null default 0,
  fail_day int not null default 0,
  updated_at timestamptz not null default now()
);

-- Valeurs par défaut : seuls les fournisseurs à offre GRATUITE sont activés. Les payants restent
-- désactivés tant que l'administrateur ne les active pas lui-même (aucun coût automatique).
insert into public.ai_providers (id, label, enabled, priority, model) values
  ('workers-ai', 'Cloudflare Workers AI', true,  10, '@cf/meta/llama-3.1-8b-instruct-fast'),
  ('gemini',     'Google Gemini',         true,  20, 'gemini-2.5-flash'),
  ('groq',       'Groq (Llama)',          true,  30, 'llama-3.3-70b-versatile'),
  ('openrouter', 'OpenRouter (gratuit)',  true,  40, 'meta-llama/llama-3.3-70b-instruct:free'),
  ('deepseek',   'DeepSeek',              false, 50, 'deepseek-chat'),
  ('mistral',    'Mistral',               false, 60, 'mistral-small-latest'),
  ('xai',        'xAI Grok',              false, 70, 'grok-3-mini'),
  ('openai',     'OpenAI GPT',            false, 80, 'gpt-4o-mini'),
  ('anthropic',  'Anthropic Claude',      false, 90, 'claude-haiku-5-5'),
  ('custom',     'Compatible OpenAI (personnalisé)', false, 100, '')
on conflict (id) do nothing;

-- ---------- ai_provider_log : journal technique (sans aucun contenu d'échange) ----------
create table if not exists public.ai_provider_log (
  id bigserial primary key,
  at timestamptz not null default now(),
  provider text not null,
  ok boolean not null,
  ms int,
  error text
);
create index if not exists ai_provider_log_at_idx on public.ai_provider_log (at desc);

-- ---------- RLS : réservé à l'administrateur ----------
alter table public.ai_providers enable row level security;
alter table public.ai_provider_log enable row level security;
drop policy if exists ai_prov_select on public.ai_providers;
create policy ai_prov_select on public.ai_providers for select to authenticated using (public.ai_is_admin());
drop policy if exists ai_prov_update on public.ai_providers;
create policy ai_prov_update on public.ai_providers for update to authenticated
  using (public.ai_is_admin()) with check (public.ai_is_admin());
drop policy if exists ai_plog_select on public.ai_provider_log;
create policy ai_plog_select on public.ai_provider_log for select to authenticated using (public.ai_is_admin());
revoke all on public.ai_providers, public.ai_provider_log from anon;
revoke insert, delete, truncate on public.ai_providers from authenticated;
revoke insert, update, delete, truncate on public.ai_provider_log from authenticated;

-- ---------- Rapport d'un appel (Worker uniquement, clé service) ----------
create or replace function public.ai_provider_report(p_id text, p_ok boolean, p_ms int, p_err text, p_cool_sec int)
returns void language plpgsql security definer set search_path = public as $$
declare d date := (now() at time zone 'Indian/Antananarivo')::date;
begin
  update public.ai_providers set
    day = d,
    ok_day   = case when day = d then ok_day else 0 end   + case when p_ok then 1 else 0 end,
    fail_day = case when day = d then fail_day else 0 end + case when p_ok then 0 else 1 end,
    ok_total   = ok_total   + case when p_ok then 1 else 0 end,
    fail_total = fail_total + case when p_ok then 0 else 1 end,
    last_ok_at = case when p_ok then now() else last_ok_at end,
    last_error = case when p_ok then last_error else left(coalesce(p_err, 'error'), 160) end,
    last_error_at = case when p_ok then last_error_at else now() end,
    cooldown_until = case when p_ok then null
                          when coalesce(p_cool_sec, 0) > 0 then now() + make_interval(secs => p_cool_sec)
                          else cooldown_until end,
    updated_at = now()
  where id = p_id;
  insert into public.ai_provider_log (provider, ok, ms, error)
  values (p_id, p_ok, p_ms, case when p_ok then null else left(coalesce(p_err, 'error'), 160) end);
  if random() < 0.02 then
    delete from public.ai_provider_log where at < now() - interval '14 days';
  end if;
end $$;
revoke all on function public.ai_provider_report(text, boolean, int, text, int) from public, anon, authenticated;
grant execute on function public.ai_provider_report(text, boolean, int, text, int) to service_role;

