-- Dorma: team members, roles and a change log (studio → Team).
--
-- Every studio account is a row in public.editors with a role. The role "owner" can do everything,
-- including managing the team. Other roles are lists of areas, each with a level:
--   none < view < edit < publish
-- Areas: words (text and pictures on pages, modals, flows and site titles), pages (pages, sections, menu,
-- carousels: structure and section settings), blocks (flows, modals, icons), blog, design, library,
-- proposals (presentations and their templates), clients, social, inbox, ai, care (backups and health).
--
-- This is enforced here, not only hidden in the studio:
--   - a save of the draft is checked area by area (trigger guard_draft): a change in an area the account
--     can't edit is refused with "not allowed: <area>";
--   - Publish checks that every area that differs between draft and live is one the account may publish;
--   - the other tables (social plan, inbox, proposals, AI archive, uploads) check their own area.
-- A "words" change is one where nothing but visitor text and picture choices differ (see dorma_strip_words).
--
-- change_log keeps who changed which areas and when (one row per person per 15 minutes of editing).
-- Before someone other than the owner starts a round of edits, a copy of the draft is saved in
-- site_versions ('auto'), so the owner can undo that person's edits from the change log.
-- Accounts are created by the edge function "team" (it needs the service role key, which never leaves Supabase).

-- ---------- roles ----------
create table if not exists public.studio_roles (
  id         text primary key check (id ~ '^[a-z][a-z0-9-]{1,30}$'),
  name       text not null check (char_length(name) between 1 and 60),
  note       text not null default '' check (char_length(note) <= 300),
  perms      jsonb not null default '{}'::jsonb,
  builtin    boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.studio_roles enable row level security;

insert into public.studio_roles (id, name, note, perms, builtin) values
  ('owner', 'Owner', 'Everything, including the team and roles.', '{}', true),
  ('editor', 'Content editor', 'Changes text and pictures on pages and the blog, and publishes them. No design or outline changes.',
   '{"words":"publish","blog":"publish","library":"edit","pages":"view","blocks":"view","inbox":"view","ai":"edit"}', false),
  ('library', 'Library helper', 'Adds pictures, videos and PDFs to the Library and sorts them.',
   '{"library":"edit","words":"view","pages":"view"}', false),
  ('marketing', 'Social and presentations', 'Social posts, presentations for clients, clients and leads.',
   '{"social":"edit","proposals":"edit","clients":"edit","library":"edit","ai":"edit","inbox":"view","words":"view","pages":"view","blog":"view"}', false),
  ('viewer', 'Viewer', 'Looks at everything in the studio, changes nothing.',
   '{"words":"view","pages":"view","blocks":"view","blog":"view","design":"view","library":"view","proposals":"view","clients":"view","social":"view","inbox":"view","ai":"view","care":"view"}', false)
on conflict (id) do nothing;

-- ---------- members ----------
alter table public.editors
  add column if not exists role      text not null default 'owner' references public.studio_roles (id) on update cascade,
  add column if not exists disabled  boolean not null default false,
  add column if not exists email     text not null default '',
  add column if not exists name      text not null default '' check (char_length(name) <= 80),
  add column if not exists added_by  uuid references auth.users (id) on delete set null;
-- Existing accounts (Omar) are owners. New rows must name their role.
alter table public.editors alter column role set default 'viewer';
update public.editors e set email = coalesce(u.email, '') from auth.users u where u.id = e.user_id and e.email = '';

create or replace function public.is_editor() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.editors where user_id = (select auth.uid()) and not disabled) $$;

create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.editors where user_id = (select auth.uid()) and not disabled and role = 'owner') $$;
revoke all on function public.is_owner() from public;
grant execute on function public.is_owner() to anon, authenticated;

create or replace function public.dorma_areas() returns text[]
language sql immutable set search_path = ''
as $$ select array['words','pages','blocks','blog','design','library','proposals','clients','social','inbox','ai','care'] $$;

-- The signed-in account's levels per area, or null when it is not an active member.
create or replace function public.my_perms() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select case
    when e.user_id is null then null
    when e.role = 'owner' then (select jsonb_object_agg(a, 'publish') from unnest(public.dorma_areas()) a) || '{"team":"publish"}'::jsonb
    else coalesce(r.perms, '{}'::jsonb) end
  from (select 1) one
  left join public.editors e on e.user_id = (select auth.uid()) and not e.disabled
  left join public.studio_roles r on r.id = e.role
$$;
revoke all on function public.my_perms() from public;
grant execute on function public.my_perms() to anon, authenticated;

create or replace function public.level_rank(p text) returns int
language sql immutable set search_path = ''
as $$ select case p when 'publish' then 3 when 'edit' then 2 when 'view' then 1 else 0 end $$;

-- can('library', 'edit'): may the signed-in account do this?
create or replace function public.can(p_area text, p_need text) returns boolean
language sql stable security definer set search_path = ''
as $$ select coalesce(public.level_rank(public.my_perms() ->> p_area) >= public.level_rank(p_need) and public.level_rank(p_need) > 0, false) $$;
revoke all on function public.can(text, text) from public;
grant execute on function public.can(text, text) to anon, authenticated;

alter table public.editors enable row level security;
drop policy if exists "Editors can see their own row" on public.editors;
create policy "Members see their own row; the owner sees everyone" on public.editors
  for select to authenticated using (user_id = (select auth.uid()) or (select public.is_owner()));
create policy "The owner changes members" on public.editors
  for update to authenticated using ((select public.is_owner())) with check ((select public.is_owner()));
create policy "The owner removes members" on public.editors
  for delete to authenticated using ((select public.is_owner()));
grant select on public.editors to authenticated;
grant update (role, disabled, name) on public.editors to authenticated;
grant delete on public.editors to authenticated;

-- The team always keeps at least one active owner, and nobody can lock themselves out.
create or replace function public.keep_an_owner() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.user_id = auth.uid() and (new.role <> 'owner' or new.disabled) and old.role = 'owner' then
    raise exception 'You cannot remove your own owner access' using errcode = '42501';
  end if;
  if tg_op = 'DELETE' and old.user_id = auth.uid() then
    raise exception 'You cannot remove yourself' using errcode = '42501';
  end if;
  if not exists (select 1 from public.editors where role = 'owner' and not disabled) then
    raise exception 'The team needs at least one active owner' using errcode = '42501';
  end if;
  return null;
end $$;
drop trigger if exists editors_keep_owner on public.editors;
create constraint trigger editors_keep_owner after update or delete on public.editors
  deferrable initially immediate for each row execute function public.keep_an_owner();

create policy "Members read roles" on public.studio_roles
  for select to authenticated using ((select public.is_editor()));
create policy "The owner adds roles" on public.studio_roles
  for insert to authenticated with check ((select public.is_owner()) and not builtin);
create policy "The owner changes roles" on public.studio_roles
  for update to authenticated using ((select public.is_owner()) and not builtin) with check ((select public.is_owner()) and not builtin);
create policy "The owner removes roles" on public.studio_roles
  for delete to authenticated using ((select public.is_owner()) and not builtin);
revoke all on public.studio_roles from anon, authenticated;
grant select, insert, update, delete on public.studio_roles to authenticated;

-- ---------- which areas a change touches ----------
-- Visitor text and picture choices. A change to nothing but these is a "words" change.
create or replace function public.dorma_word_keys() returns text[]
language sql immutable set search_path = ''
as $$ select array['title','eyebrow','lede','text','label','detail','excerpt','body','caption','bullets','quote','role','footer',
  'hint','summary','sub','subtitle','brief','kicker','alt','intro','note','name','en','ar',
  'image','media','cover','poster','images','photo','gallery','video'] $$;

-- The value with visitor text and picture choices removed, and empty defaults dropped
-- (the studio fills some in just by opening an editor, e.g. an empty "flow under this section").
-- p_words = false keeps the words and only drops the empty defaults (used to tell "nothing really changed").
create or replace function public.dorma_strip_words(j jsonb, p_words boolean default true) returns jsonb
language plpgsql immutable set search_path = ''
as $$
declare out jsonb; k text; v jsonb; c jsonb; words text[] := public.dorma_word_keys();
begin
  if j is null then return null; end if;
  if jsonb_typeof(j) = 'array' then
    select coalesce(jsonb_agg(public.dorma_strip_words(x, p_words) order by i), '[]'::jsonb) into out
      from jsonb_array_elements(j) with ordinality as a(x, i);
    return out;
  end if;
  if jsonb_typeof(j) <> 'object' then return j; end if;
  out := '{}'::jsonb;
  for k, v in select * from jsonb_each(j) loop
    if p_words and k = any(words) then continue; end if;
    c := public.dorma_strip_words(v, p_words);
    if c is null or c = 'null'::jsonb or c = '""'::jsonb or c = 'false'::jsonb or c = '{}'::jsonb or c = '[]'::jsonb then continue; end if;
    if k = 'bgfx' and c = '{"type":"default"}'::jsonb then continue; end if;
    if k = 'flowUnder' and coalesce(c ->> 'flowId', '') = '' then continue; end if;
    if c = '{"align":"start"}'::jsonb or c = '{"mode":"default"}'::jsonb then continue; end if;
    out := out || jsonb_build_object(k, c);
  end loop;
  return out;
end $$;

create or replace function public.dorma_key_area(k text) returns text
language sql immutable set search_path = ''
as $$ select case
  when k = 'pages' then 'pages'
  when k in ('modals','flows','icons') then 'blocks'
  when k = 'posts' then 'blog'
  when k in ('media','categories','uploads','libIgnore','catMoved','stock') then 'library'
  when k = 'ai' then 'ai'
  when k = 'proposalKit' then 'proposals'
  when k in ('backups','health') then 'care'
  else 'design' end $$;

-- The areas that differ between two versions of the settings.
create or replace function public.config_areas(a jsonb, b jsonb) returns text[]
language plpgsql immutable set search_path = ''
as $$
declare k text; out text[] := '{}'; area text;
begin
  for k in select distinct x from (select jsonb_object_keys(coalesce(a, '{}')) x union select jsonb_object_keys(coalesce(b, '{}'))) s loop
    if k in ('version', 'contentVersion') then continue; end if;
    if (a -> k) is not distinct from (b -> k) then continue; end if;
    if public.dorma_strip_words(a -> k, false) is not distinct from public.dorma_strip_words(b -> k, false) then continue; end if;
    if public.dorma_strip_words(a -> k) is not distinct from public.dorma_strip_words(b -> k) then
      -- only text and picture choices differ (or only empty defaults, which count as nothing)
      if k in ('pages','modals','flows','site') then area := 'words'; else area := public.dorma_key_area(k); end if;
    else area := public.dorma_key_area(k);
    end if;
    if not area = any(out) then out := out || area; end if;
  end loop;
  return out;
end $$;

-- Areas the signed-in account may not do at this level, out of a list.
create or replace function public.missing_rights(p_areas text[], p_need text) returns text[]
language sql stable security definer set search_path = ''
as $$ select coalesce(array_agg(a), '{}') from unnest(p_areas) a where not public.can(a, p_need) $$;
revoke all on function public.missing_rights(text[], text) from public, anon;
grant execute on function public.missing_rights(text[], text) to authenticated;

-- ---------- change log ----------
create table if not exists public.change_log (
  id         bigint generated always as identity primary key,
  at         timestamptz not null default now(),
  started_at timestamptz not null default now(),
  user_id    uuid references auth.users (id) on delete set null,
  email      text not null default '',
  kind       text not null check (kind in ('edit', 'publish', 'request', 'restore')),
  areas      text[] not null default '{}',
  saves      int not null default 1,
  note       text not null default '' check (char_length(note) <= 500),
  version_id bigint,            -- the copy of the draft saved just before this round of edits (undo)
  done       boolean not null default false  -- a request that was published or dismissed
);
create index if not exists change_log_newest on public.change_log (id desc);
alter table public.change_log enable row level security;
create policy "The owner reads the change log; members read their own" on public.change_log
  for select to authenticated using ((select public.is_owner()) or user_id = (select auth.uid()));
create policy "The owner marks requests done" on public.change_log
  for update to authenticated using ((select public.is_owner())) with check ((select public.is_owner()));
revoke all on public.change_log from anon, authenticated;
grant select on public.change_log to authenticated;
grant update (done) on public.change_log to authenticated;

create or replace function public.my_email() returns text
language sql stable security definer set search_path = ''
as $$ select coalesce((select email from auth.users where id = auth.uid()), '') $$;
revoke all on function public.my_email() from public, anon, authenticated;

-- Every draft save: check the areas, then log it.
create or replace function public.guard_draft() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare v_areas text[]; bad text[]; last public.change_log; vid bigint; me uuid := auth.uid();
begin
  if new.id <> 'draft' then return new; end if;
  if me is null then return new; end if; -- database owner / migrations
  v_areas := public.config_areas(case when tg_op = 'UPDATE' then old.config else null end, new.config);
  if cardinality(v_areas) = 0 then return new; end if;
  if not public.is_owner() then
    bad := public.missing_rights(v_areas, 'edit');
    if cardinality(bad) > 0 then
      raise exception 'not allowed: %', array_to_string(bad, ', ') using errcode = '42501',
        hint = 'Your role can''t change these parts of the site. Ask the owner.';
    end if;
  end if;
  select * into last from public.change_log
   where user_id = me and kind = 'edit' order by id desc limit 1;
  if last.id is not null and last.at > now() - interval '15 minutes' then
    update public.change_log set at = now(), saves = saves + 1,
      areas = (select array_agg(distinct x) from unnest(last.areas || v_areas) x)
     where id = last.id;
  else
    if tg_op = 'UPDATE' and not public.is_owner() then
      insert into public.site_versions (config, published_by, kind, label)
        values (old.config, me, 'auto', left('Before edits by ' || public.my_email(), 120)) returning id into vid;
      perform public.trim_versions();
    end if;
    insert into public.change_log (user_id, email, kind, areas, version_id)
      values (me, public.my_email(), 'edit', v_areas, vid);
    delete from public.change_log where id in (select id from public.change_log order by id desc offset 2000);
  end if;
  return new;
end $$;
drop trigger if exists site_config_guard on public.site_config;
create trigger site_config_guard before insert or update on public.site_config
  for each row execute function public.guard_draft();

-- Publish: only when every changed area is one this account may publish.
create or replace function public.publish_draft(p_label text default '') returns timestamptz
language plpgsql security definer set search_path = ''
as $$
declare d jsonb; l jsonb; t timestamptz := now(); v_areas text[]; bad text[];
begin
  if not public.is_editor() then raise exception 'Only editors can publish' using errcode = '42501'; end if;
  select config into d from public.site_config where id = 'draft';
  if d is null then raise exception 'There is no saved draft to publish'; end if;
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
revoke all on function public.publish_draft(text) from public, anon;
grant execute on function public.publish_draft(text) to authenticated;

-- "Send for approval": tells the owner the draft is ready. They see it in the change log and on the badge.
create or replace function public.request_approval(p_note text default '') returns boolean
language plpgsql security definer set search_path = ''
as $$
declare d jsonb; l jsonb;
begin
  if not public.is_editor() then raise exception 'Only studio members can ask for approval' using errcode = '42501'; end if;
  select config into d from public.site_config where id = 'draft';
  select config into l from public.site_config where id = 'live';
  insert into public.change_log (user_id, email, kind, areas, note)
    values (auth.uid(), public.my_email(), 'request', public.config_areas(l, d), left(coalesce(p_note, ''), 500));
  return true;
end $$;
revoke all on function public.request_approval(text) from public, anon;
grant execute on function public.request_approval(text) to authenticated;

-- Undo one person's round of edits: puts back the copy saved just before it (owner only).
-- The current draft is kept as an 'auto' version first, so the undo can be undone.
create or replace function public.undo_change(p_id bigint) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare c public.change_log; v jsonb;
begin
  if not public.is_owner() then raise exception 'Only the owner can undo other people''s edits' using errcode = '42501'; end if;
  select * into c from public.change_log where id = p_id;
  if c.version_id is null then return false; end if;
  select config into v from public.site_versions where id = c.version_id;
  if v is null then return false; end if;
  insert into public.site_versions (config, published_by, kind, label)
    select config, auth.uid(), 'auto', 'Before undoing edits by ' || c.email from public.site_config where id = 'draft';
  update public.site_config set config = v where id = 'draft';
  insert into public.change_log (user_id, email, kind, areas, note) values (auth.uid(), public.my_email(), 'restore', c.areas, 'Undid edits by ' || c.email);
  perform public.trim_versions();
  return true;
end $$;
revoke all on function public.undo_change(bigint) from public, anon;
grant execute on function public.undo_change(bigint) to authenticated;

-- Badges: pending approval requests for the owner.
create or replace function public.studio_badges()
returns json
language sql stable security invoker set search_path = ''
as $$
  select json_build_object(
    'unread', (select count(*) from public.enquiries where status = 'new'),
    'new_opens', (select count(*) from public.proposal_opens where not seen),
    'requests', (select count(*) from public.change_log where kind = 'request' and not done and (select public.is_owner())))
$$;
revoke all on function public.studio_badges() from public, anon;
grant execute on function public.studio_badges() to authenticated;

-- Backups need the care area.
create or replace function public.save_snapshot(p_label text default '', p_kind text default 'snapshot') returns bigint
language plpgsql security definer set search_path = ''
as $$
declare d jsonb; new_id bigint;
begin
  if not (public.can('care', 'edit') or (p_kind = 'auto' and public.is_editor())) then raise exception 'Only editors can save snapshots' using errcode = '42501'; end if;
  if p_kind not in ('snapshot', 'auto') then raise exception 'Unknown snapshot kind'; end if;
  select config into d from public.site_config where id = 'draft';
  if d is null then raise exception 'There is no saved draft yet'; end if;
  insert into public.site_versions (config, published_by, kind, label)
    values (d, auth.uid(), p_kind, left(coalesce(p_label, ''), 120)) returning id into new_id;
  perform public.trim_versions();
  return new_id;
end $$;

create or replace function public.update_version(p_id bigint, p_label text, p_pinned boolean) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.can('care', 'edit') then raise exception 'Only editors can change versions' using errcode = '42501'; end if;
  update public.site_versions set label = left(coalesce(p_label, ''), 120), pinned = coalesce(p_pinned, pinned) where id = p_id;
  if not p_pinned then perform public.trim_versions(); end if;
end $$;

create or replace function public.delete_version(p_id bigint) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.can('care', 'edit') then raise exception 'Only editors can delete versions' using errcode = '42501'; end if;
  if p_id = (select max(id) from public.site_versions where kind = 'publish') then return false; end if;
  delete from public.site_versions where id = p_id;
  return found;
end $$;

-- ---------- the other tables check their own area ----------
drop policy if exists "Editors read the social plan" on public.social_plan;
drop policy if exists "Editors add the social plan" on public.social_plan;
drop policy if exists "Editors update the social plan" on public.social_plan;
create policy "Social: read" on public.social_plan for select to authenticated using ((select public.can('social', 'view')));
create policy "Social: add" on public.social_plan for insert to authenticated with check (id = 'main' and (select public.can('social', 'edit')));
create policy "Social: update" on public.social_plan for update to authenticated using ((select public.can('social', 'edit'))) with check (id = 'main' and (select public.can('social', 'edit')));

drop policy if exists "Editors read the AI archive" on public.ai_archive;
drop policy if exists "Editors add to the AI archive" on public.ai_archive;
drop policy if exists "Editors change the AI archive" on public.ai_archive;
drop policy if exists "Editors remove from the AI archive" on public.ai_archive;
create policy "AI archive: read" on public.ai_archive for select to authenticated using ((select public.can('ai', 'view')));
create policy "AI archive: add" on public.ai_archive for insert to authenticated with check ((select public.can('ai', 'edit')));
create policy "AI archive: change" on public.ai_archive for update to authenticated using ((select public.can('ai', 'edit'))) with check ((select public.can('ai', 'edit')));
create policy "AI archive: remove" on public.ai_archive for delete to authenticated using ((select public.can('ai', 'edit')));

drop policy if exists "Editors read proposals" on public.proposals;
drop policy if exists "Editors add proposals" on public.proposals;
drop policy if exists "Editors update proposals" on public.proposals;
drop policy if exists "Editors delete proposals" on public.proposals;
create policy "Presentations: read" on public.proposals for select to authenticated using ((select public.can('proposals', 'view')));
create policy "Presentations: add" on public.proposals for insert to authenticated with check ((select public.can('proposals', 'edit')));
create policy "Presentations: update" on public.proposals for update to authenticated using ((select public.can('proposals', 'edit'))) with check ((select public.can('proposals', 'edit')));
create policy "Presentations: remove" on public.proposals for delete to authenticated using ((select public.can('proposals', 'edit')));

drop policy if exists "Editors read proposal opens" on public.proposal_opens;
drop policy if exists "Editors clear proposal opens" on public.proposal_opens;
drop policy if exists "Editors mark proposal opens seen" on public.proposal_opens;
create policy "Presentation opens: read" on public.proposal_opens for select to authenticated using ((select public.can('proposals', 'view')));
create policy "Presentation opens: clear" on public.proposal_opens for delete to authenticated using ((select public.can('proposals', 'edit')));
create policy "Presentation opens: mark seen" on public.proposal_opens for update to authenticated using ((select public.can('proposals', 'view'))) with check ((select public.can('proposals', 'view')));

drop policy if exists "Editors read enquiries" on public.enquiries;
drop policy if exists "Editors update enquiries" on public.enquiries;
drop policy if exists "Editors delete enquiries" on public.enquiries;
create policy "Inbox: read" on public.enquiries for select to authenticated using ((select public.can('inbox', 'view')));
create policy "Inbox: update" on public.enquiries for update to authenticated using ((select public.can('inbox', 'edit'))) with check ((select public.can('inbox', 'edit')));
create policy "Inbox: delete" on public.enquiries for delete to authenticated using ((select public.can('inbox', 'edit')));

-- Uploads: the Library, and presentations (financial PDFs).
drop policy if exists "Editors upload media" on storage.objects;
drop policy if exists "Editors update media" on storage.objects;
drop policy if exists "Editors delete media" on storage.objects;
create policy "Editors upload media" on storage.objects
  for insert to authenticated with check (bucket_id = 'media' and ((select public.can('library', 'edit')) or (select public.can('proposals', 'edit'))));
create policy "Editors update media" on storage.objects
  for update to authenticated using (bucket_id = 'media' and ((select public.can('library', 'edit')) or (select public.can('proposals', 'edit'))));
create policy "Editors delete media" on storage.objects
  for delete to authenticated using (bucket_id = 'media' and (select public.can('library', 'edit')));
