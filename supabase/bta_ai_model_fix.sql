-- v77 : Cloudflare a retiré llama-3.1-8b-instruct (30/05/2026)
update public.ai_providers set model='@cf/meta/llama-3.1-8b-instruct-fast', cooldown_until=null where id='workers-ai';
update public.ai_settings set model='@cf/meta/llama-3.1-8b-instruct-fast' where id=1;
