-- BTA AI (v75) : MODE GRATUIT UNIQUEMENT. À exécuter APRÈS bta_ai_multi.sql. Additif et idempotent.

alter table public.ai_providers add column if not exists daily_cap int not null default 0 check (daily_cap >= 0);
-- Fournisseurs « payants » : actifs seulement avec une clé, plafonnés à 50 réponses/jour (crédit/offre gratuite uniquement).
-- Ne modifie pas un fournisseur déjà utilisé : la valeur choisie par l'admin est respectée.
update public.ai_providers set daily_cap = 50
 where id in ('deepseek','mistral','xai','openai','anthropic','custom') and daily_cap = 0 and ok_total = 0 and fail_total = 0;
update public.ai_providers set enabled = true
 where id in ('deepseek','mistral','xai','openai','anthropic') and enabled = false and ok_total = 0 and fail_total = 0;
