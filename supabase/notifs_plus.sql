-- Notifications supplémentaires : (1) nouvel élève inscrit -> tous les admins ; (2) compte approuvé / refusé -> l'élève.
-- À exécuter UNE fois dans Supabase > SQL Editor (après les 3 fichiers du forum). Peut être relancé sans risque.

create or replace function public.profiles_new_notify() returns trigger
language plpgsql security definer set search_path = public as $$
declare nm text := trim(coalesce(new.pre,'') || ' ' || coalesce(new.nom,''));
begin
  if new.role = 'admin' then return new; end if;
  insert into public.notifs(uid, kind, by_uid, by_name, snippet)
  select a.id, 'reg', new.id, coalesce(nullif(nm,''), 'Mpianatra'),
         left(trim(coalesce(new.ville,'') || case when coalesce(new.niv,'')<>'' then ' · ' || new.niv else '' end), 120)
  from public.profiles a where a.role = 'admin' and a.id <> new.id;
  return new;
end $$;
drop trigger if exists profiles_new_notify_t on public.profiles;
create trigger profiles_new_notify_t after insert on public.profiles for each row execute function public.profiles_new_notify();

create or replace function public.profiles_status_notify() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role = 'admin' or new.status is not distinct from old.status then return new; end if;
  if new.status = 'approved' then
    insert into public.notifs(uid, kind, by_name, snippet) values (new.id, 'ok', 'Admin', '');
  elsif new.status = 'rejected' then
    insert into public.notifs(uid, kind, by_name, snippet) values (new.id, 'no', 'Admin', left(coalesce(new.reason,''), 120));
  end if;
  return new;
end $$;
drop trigger if exists profiles_status_notify_t on public.profiles;
create trigger profiles_status_notify_t after update of status on public.profiles for each row execute function public.profiles_status_notify();
