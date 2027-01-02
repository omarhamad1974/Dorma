-- Dorma X (dormax.js): the parts every site can take. It is one row of public.sites, id 'dorma-x', but not a website:
-- its draft is private to the studio's members, like every draft, and it never gets a live copy, whichever studio or
-- request asks. It is not deleted from the studio either, because sites will take their parts from it.
-- (To really remove it: drop the trigger sites_system first.)
create or replace function public.guard_system_site() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    if old.id = 'dorma-x' then raise exception 'not allowed: Dorma X holds the parts your sites share'; end if;
    return old;
  end if;
  if new.id = 'dorma-x' and new.live is not null then
    raise exception 'not allowed: Dorma X is not a website and is never published';
  end if;
  return new;
end $$;
revoke all on function public.guard_system_site() from public, anon, authenticated;
drop trigger if exists sites_system on public.sites;
create trigger sites_system before insert or update or delete on public.sites
  for each row execute function public.guard_system_site();
