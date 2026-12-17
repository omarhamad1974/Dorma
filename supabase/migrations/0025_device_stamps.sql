-- Several devices, one studio (follows 0024_draft_revision):
--   * which device saved the draft last and which one published (site_config.device, sites.device / published_device),
--     so the studio can say "changed on your phone at 08:40" and "already published from another device";
--   * a revision on the social plan and on each presentation, so a second device cannot silently save over them;
--   * other sites: the copy replaced by "Keep mine" is kept (sites.other_copy), like Dorma's versions.
-- Older studios that send none of this keep working as before.

alter table public.site_config add column if not exists device text;
alter table public.sites       add column if not exists device text;
alter table public.sites       add column if not exists published_device text;
alter table public.sites       add column if not exists other_copy jsonb;
alter table public.sites       add column if not exists other_copy_at timestamptz;

alter table public.social_plan add column if not exists rev bigint not null default 0;
alter table public.proposals   add column if not exists rev bigint not null default 0;

create or replace function public.bump_data_rev() returns trigger
language plpgsql as $$
begin
  if tg_op = 'INSERT' then new.rev := 1;
  elsif new.data is distinct from old.data then new.rev := old.rev + 1;
  else new.rev := old.rev; end if;
  return new;
end $$;
drop trigger if exists social_plan_rev on public.social_plan;
create trigger social_plan_rev before insert or update on public.social_plan
  for each row execute function public.bump_data_rev();
drop trigger if exists proposals_rev on public.proposals;
create trigger proposals_rev before insert or update on public.proposals
  for each row execute function public.bump_data_rev();

-- Publish, now also noting the device it was pressed on (p_device), stored on the live row.
drop function if exists public.publish_draft(text, bigint);
create or replace function public.publish_draft(p_label text default '', p_rev bigint default null, p_device text default null) returns timestamptz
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
  insert into public.site_config (id, config, device) values ('live', d, left(p_device, 80))
    on conflict (id) do update set config = excluded.config, device = excluded.device;
  insert into public.site_versions (config, published_by, kind, label)
    values (d, auth.uid(), 'publish', left(coalesce(p_label, ''), 120));
  perform public.trim_versions();
  insert into public.change_log (user_id, email, kind, areas, note) values (auth.uid(), public.my_email(), 'publish', v_areas, left(coalesce(p_label, ''), 500));
  update public.change_log set done = true where kind = 'request' and not done;
  return t;
end $$;
revoke all on function public.publish_draft(text, bigint, text) from public, anon;
grant execute on function public.publish_draft(text, bigint, text) to authenticated;

drop function if exists public.publish_site(text, bigint);
create or replace function public.publish_site(p_id text, p_rev bigint default null, p_device text default null) returns timestamptz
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
  update public.sites set prev_live = live, live = draft, published_at = t, published_device = left(p_device, 80) where id = p_id;
  return t;
end $$;
revoke all on function public.publish_site(text, bigint, text) from public, anon;
grant execute on function public.publish_site(text, bigint, text) to authenticated;
