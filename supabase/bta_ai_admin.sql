-- BTA AI (étape 2) : administration. Additif et idempotent. À exécuter APRÈS bta_ai.sql.
-- Droits d'accès par rôle : 'all' = élèves validés + admins ; 'admin' = admins seulement.
alter table public.ai_settings add column if not exists access text not null default 'all';
do $$ begin
  alter table public.ai_settings add constraint ai_settings_access_chk check (access in ('all', 'admin'));
exception when duplicate_object then null; end $$;
