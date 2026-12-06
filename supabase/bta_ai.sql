-- =====================================================================
-- BTA AI (V1) : assistant pédagogique — tables, RLS, quotas
-- Additif et idempotent : ne supprime et ne modifie AUCUNE table existante.
-- À exécuter dans Supabase > SQL Editor (après supabase_forum.sql).
-- =====================================================================

-- ---------- Fonctions d'aide (mêmes règles que le forum) ----------
create or replace function public.ai_is_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p
    where p.id = auth.uid() and (p.status = 'approved' or p.role = 'admin'))
$$;
create or replace function public.ai_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
$$;

-- ---------- ai_settings : réglages (1 seule ligne, id = 1) ----------
create table if not exists public.ai_settings (
  id int primary key default 1 check (id = 1),
  enabled boolean not null default true,
  provider text not null default 'workers-ai',
  model text not null default '@cf/meta/llama-3.1-8b-instruct',
  daily_limit_student int not null default 30 check (daily_limit_student >= 0),
  daily_limit_admin int not null default 200 check (daily_limit_admin >= 0),
  max_history int not null default 10 check (max_history between 0 and 30),
  max_tokens int not null default 700 check (max_tokens between 100 and 2000),
  instructions text not null default '',
  updated_at timestamptz not null default now()
);
insert into public.ai_settings (id) values (1) on conflict (id) do nothing;

-- ---------- ai_conversations : une discussion = un propriétaire ----------
create table if not exists public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  uid uuid not null references public.profiles(id) on delete cascade,
  title text not null default '' check (char_length(title) <= 120),
  domain text not null default 'auto',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ai_conversations_uid_idx on public.ai_conversations (uid, updated_at desc);

-- ---------- ai_messages : écrits uniquement par le Worker (clé service) ----------
create table if not exists public.ai_messages (
  id bigserial primary key,
  conversation_id uuid not null references public.ai_conversations(id) on delete cascade,
  uid uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists ai_messages_conv_idx on public.ai_messages (conversation_id, id);

-- ---------- ai_usage : compteur par utilisateur et par jour ----------
create table if not exists public.ai_usage (
  uid uuid not null references public.profiles(id) on delete cascade,
  day date not null,
  requests int not null default 0,
  errors int not null default 0,
  last_at timestamptz,
  last_error text,
  primary key (uid, day)
);

-- ---------- ai_knowledge : base documentaire (utilisée en V2 / RAG) ----------
create table if not exists public.ai_knowledge (
  id bigserial primary key,
  title text not null default '',
  module text not null default '',
  lang text not null default 'mg',
  source text not null default '',
  content text not null default '',
  validated boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- RLS ----------
alter table public.ai_settings enable row level security;
alter table public.ai_conversations enable row level security;
alter table public.ai_messages enable row level security;
alter table public.ai_usage enable row level security;
alter table public.ai_knowledge enable row level security;

-- ai_settings : lecture par les membres, modification par l'admin
drop policy if exists ai_settings_read on public.ai_settings;
create policy ai_settings_read on public.ai_settings for select to authenticated using (public.ai_is_member());
drop policy if exists ai_settings_admin on public.ai_settings;
create policy ai_settings_admin on public.ai_settings for update to authenticated
  using (public.ai_is_admin()) with check (public.ai_is_admin());

-- ai_conversations : chacun ne voit / ne crée / ne renomme / ne supprime que les siennes
drop policy if exists ai_conv_select on public.ai_conversations;
create policy ai_conv_select on public.ai_conversations for select to authenticated
  using (uid = auth.uid() and public.ai_is_member());
drop policy if exists ai_conv_insert on public.ai_conversations;
create policy ai_conv_insert on public.ai_conversations for insert to authenticated
  with check (uid = auth.uid() and public.ai_is_member());
drop policy if exists ai_conv_update on public.ai_conversations;
create policy ai_conv_update on public.ai_conversations for update to authenticated
  using (uid = auth.uid()) with check (uid = auth.uid());
drop policy if exists ai_conv_delete on public.ai_conversations;
create policy ai_conv_delete on public.ai_conversations for delete to authenticated
  using (uid = auth.uid());

-- ai_messages : lecture de ses propres messages uniquement (pas d'écriture côté app)
drop policy if exists ai_msg_select on public.ai_messages;
create policy ai_msg_select on public.ai_messages for select to authenticated
  using (uid = auth.uid() and public.ai_is_member());

-- ai_usage : chacun voit sa consommation ; l'admin voit tout (statistiques)
drop policy if exists ai_usage_select on public.ai_usage;
create policy ai_usage_select on public.ai_usage for select to authenticated
  using (uid = auth.uid() or public.ai_is_admin());

-- ai_knowledge : contenus validés lisibles par les membres ; gestion par l'admin
drop policy if exists ai_know_select on public.ai_knowledge;
create policy ai_know_select on public.ai_knowledge for select to authenticated
  using (public.ai_is_admin() or (validated and public.ai_is_member()));
drop policy if exists ai_know_admin on public.ai_knowledge;
create policy ai_know_admin on public.ai_knowledge for all to authenticated
  using (public.ai_is_admin()) with check (public.ai_is_admin());

-- ---------- Droits de table (le Worker écrit avec la clé service) ----------
revoke all on public.ai_settings, public.ai_conversations, public.ai_messages,
              public.ai_usage, public.ai_knowledge from anon;
revoke insert, update, delete, truncate on public.ai_messages from authenticated;
revoke insert, update, delete, truncate on public.ai_usage from authenticated;
revoke insert, delete, truncate on public.ai_settings from authenticated;

-- ---------- Quotas : appelées uniquement par le Worker (service_role) ----------
-- Jour = fuseau d'Antananarivo. Refuse si trop rapide (anti-abus) ou quota atteint.
create or replace function public.ai_consume(p_uid uuid, p_limit int, p_gap_ms int default 1500)
returns table (allowed boolean, reason text, used int)
language plpgsql security definer set search_path = public as $$
declare
  d date := (now() at time zone 'Indian/Antananarivo')::date;
  r public.ai_usage%rowtype;
begin
  insert into public.ai_usage (uid, day) values (p_uid, d) on conflict do nothing;
  select * into r from public.ai_usage where uid = p_uid and day = d for update;
  if r.last_at is not null and r.last_at > now() - make_interval(secs => p_gap_ms / 1000.0) then
    return query select false, 'rate'::text, r.requests; return;
  end if;
  if r.requests >= p_limit then
    return query select false, 'quota'::text, r.requests; return;
  end if;
  update public.ai_usage set requests = requests + 1, last_at = now() where uid = p_uid and day = d;
  return query select true, 'ok'::text, r.requests + 1;
end $$;

-- En cas d'échec du fournisseur IA : on rend la requête et on note le code d'erreur (sans contenu).
create or replace function public.ai_fail(p_uid uuid, p_err text)
returns void language plpgsql security definer set search_path = public as $$
declare d date := (now() at time zone 'Indian/Antananarivo')::date;
begin
  update public.ai_usage
     set requests = greatest(requests - 1, 0), errors = errors + 1, last_error = left(coalesce(p_err, ''), 120)
   where uid = p_uid and day = d;
end $$;

revoke all on function public.ai_consume(uuid, int, int) from public, anon, authenticated;
revoke all on function public.ai_fail(uuid, text) from public, anon, authenticated;
grant execute on function public.ai_consume(uuid, int, int) to service_role;
grant execute on function public.ai_fail(uuid, text) to service_role;
