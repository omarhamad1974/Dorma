-- Draft revision: stops one open studio from silently overwriting, or publishing, what another device saved.
--
-- Every time the draft changes (from any studio, device, or a database function such as a restore or an undo),
-- its revision number goes up by one. The studio remembers the revision it loaded:
--   * Save:    update ... where rev = <the one I loaded>   (no row matched: someone else saved in between)
--   * Publish: publish_draft(label, rev) / publish_site(id, rev) refuse when the draft is no longer that revision.
-- Older copies of the studio that do not send a revision keep working exactly as before (no check).

alter table public.site_config add column if not exists rev bigint not null default 0;
alter table public.sites       add column if not exists rev bigint not null default 0;

create or replace function public.bump_site_config_rev() returns trigger
language plpgsql as $$
begin
  if new.id = 'draft' then
    if tg_op = 'INSERT' then new.rev := 1;
    elsif new.config is distinct from old.config then new.rev := old.rev + 1;
    else new.rev := old.rev; end if;
  else
    new.rev := coalesce(case when tg_op = 'UPDATE' then old.rev end, 0);
  end if;
  return new;
end $$;
drop trigger if exists site_config_rev on public.site_config;
create trigger site_config_rev before insert or update on public.site_config
  for each row execute function public.bump_site_config_rev();

create or replace function public.bump_sites_rev() returns trigger
language plpgsql as $$
begin
  if tg_op = 'UPDATE' then
    new.rev := case when new.draft is distinct from old.draft then old.rev + 1 else old.rev end;
  else
    new.rev := 1;
  end if;
  return new;
end $$;
drop trigger if exists sites_rev on public.sites;
create trigger sites_rev before insert or update on public.sites
  for each row execute function public.bump_sites_rev();

-- Publish, now with an optional "the revision I am looking at" check.
drop function if exists public.publish_draft(text);
create or replace function public.publish_draft(p_label text default '', p_rev bigint default null) returns timestamptz
language plpgsql security definer set search_path = ''
as $$
declare d jsonb; l jsonb; r bigint; t timestamptz := now(); v_areas text[]; bad text[];
begin
  if not public.is_editor() then raise exception 'Only editors can publish' using errcode = '42501'; end if;
  select config, rev into d, r from public.site_config where id = 'draft';
  if d is null then raise exception 'There is no saved draft to publish'; end if;
  if p_rev is not null and r is distinct from p_rev then
    raise exception 'draft_changed: the draft was changed from another device after this page loaded it' using errcode = 'P0409';
  end if;
  select config into l from public.site_config where id = 'live';
  v_areas := public.config_areas(l, d);
  bad := public.missing_rights(v_areas, 'publish');
  if cardinality(bad) > 0 then
    raise exception 'not allowed to publish: %', array_to_string(bad, ', ') using errcode = '42501',
      hint = 'Send it for approval instead: the owner publishes it.';
  end if;
  insert into public.site_config (id, config) values ('live', d)
    on conflict (id) do update set config = excluded.config;
  insert into public.site_versions (config, published_by, kind, label)
    values (d, auth.uid(), 'publish', left(coalesce(p_label, ''), 120));
  perform public.trim_versions();
  insert into public.change_log (user_id, email, kind, areas, note) values (auth.uid(), public.my_email(), 'publish', v_areas, left(coalesce(p_label, ''), 500));
  update public.change_log set done = true where kind = 'request' and not done;
  return t;
end $$;
revoke all on function public.publish_draft(text, bigint) from public, anon;
grant execute on function public.publish_draft(text, bigint) to authenticated;

drop function if exists public.publish_site(text);
create or replace function public.publish_site(p_id text, p_rev bigint default null) returns timestamptz
language plpgsql security definer set search_path = ''
as $$
declare t timestamptz := now(); r bigint;
begin
  if not public.is_owner() then raise exception 'Only the owner can publish this site' using errcode = '42501'; end if;
  select rev into r from public.sites where id = p_id;
  if not found then raise exception 'There is no site called %', p_id; end if;
  if p_rev is not null and r is distinct from p_rev then
    raise exception 'draft_changed: the draft was changed from another device after this page loaded it' using errcode = 'P0409';
  end if;
  update public.sites set prev_live = live, live = draft, published_at = t where id = p_id;
  return t;
end $$;
revoke all on function public.publish_site(text, bigint) from public, anon;
grant execute on function public.publish_site(text, bigint) to authenticated;
