-- v50 : (1) numéro + nom MVola saisis par l'admin ; (2) demandes de validation -> notification push à l'admin
-- (Maintenance PC, module avancé, nouvelle soumission après refus). Exécuter UNE fois dans Supabase > SQL Editor. Relançable.
alter table public.profiles add column if not exists mv_num text not null default '';
alter table public.profiles add column if not exists mv_name text not null default '';
alter table public.profiles add column if not exists maint_req boolean not null default false;
alter table public.profiles add column if not exists maint_ok boolean not null default false;
grant select, insert, update on public.profiles to authenticated;

create or replace function public.profiles_req_notify() returns trigger
language plpgsql security definer set search_path = public as $$
declare nm text := trim(coalesce(new.pre,'') || ' ' || coalesce(new.nom,'')); why text := null;
begin
  if new.role = 'admin' then return new; end if;
  if new.maint_req and not coalesce(old.maint_req,false) then why := 'Maintenance PC';
  elsif new.adv_ref is not null and new.adv_ref <> '' and new.adv_ref is distinct from old.adv_ref then why := 'Module avancé · ' || left(new.adv_ref, 40);
  elsif new.status = 'pending' and old.status is distinct from 'pending' then why := 'Nouvelle soumission';
  end if;
  if why is null then return new; end if;
  insert into public.notifs(uid, kind, by_uid, by_name, snippet)
  select a.id, 'req', new.id, coalesce(nullif(nm,''), 'Mpianatra'), why from public.profiles a where a.role = 'admin' and a.id <> new.id;
  return new;
end $$;
drop trigger if exists profiles_req_notify_t on public.profiles;
create trigger profiles_req_notify_t after update of maint_req, adv_ref, status on public.profiles for each row execute function public.profiles_req_notify();
