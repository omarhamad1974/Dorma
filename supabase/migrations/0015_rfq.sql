-- Dorma: price requests (RFQ) from the studio to one team member (studio → Clients → Price requests).
--
-- The studio writes a request: the client (picked from the clients table or typed), the client's logo, a date,
-- a brief, a list of items with quantities, pictures and reference files. It goes to ONE team member (the
-- receiver), who opens #rfq/<id> on the site, signs in with their own team account, and fills in a price and a
-- production time per item, an overall production time, a note, and their own pictures or files.
--
-- Who sees what (enforced here, not only in the browser):
--   - a new team area "rfq": View reads every request, Edit writes them (the owner has both);
--   - the receiver reads only the requests sent to them (never drafts), and changes only their answer, through
--     rfq_answer(); they can't change the request, see other requests, or touch another request's files;
--   - a new fixed role "pricing" (Pricing only) is a team account that is NOT a studio editor: is_editor() is
--     false for it, so it can't read the site draft, save, publish, upload to the Library or see any other studio
--     data. It only opens the requests sent to it.
--   - files live in a private storage bucket "rfq" (not public): <request id>/brief/… written by the studio,
--     <request id>/reply/… written by the receiver. They open through short-lived signed links.

-- ---------- the "rfq" area ----------
create or replace function public.dorma_areas() returns text[]
language sql immutable set search_path = ''
as $$ select array['words','pages','blocks','blog','shop','design','library','proposals','clients','rfq','social','inbox','ai','care'] $$;

create or replace function public.dorma_key_area(k text) returns text
language sql immutable set search_path = ''
as $$ select case
  when k = 'pages' then 'pages'
  when k in ('modals','flows','icons','blocks') then 'blocks'
  when k = 'posts' then 'blog'
  when k in ('products','shop') then 'shop'
  when k in ('media','categories','uploads','libIgnore','catMoved','stock') then 'library'
  when k = 'ai' then 'ai'
  when k = 'proposalKit' then 'proposals'
  when k = 'rfqKit' then 'rfq'
  when k in ('backups','health') then 'care'
  else 'design' end $$;

-- ---------- "Pricing only": a team account that only answers price requests ----------
insert into public.studio_roles (id, name, note, perms, builtin) values
  ('pricing', 'Pricing only', 'Opens only the price requests sent to them and fills in prices and times. No studio.', '{}', true)
on conflict (id) do nothing;

create or replace function public.is_editor() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.editors where user_id = (select auth.uid()) and not disabled and role <> 'pricing') $$;

-- An active team member (any role, Pricing only included).
create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.editors where user_id = (select auth.uid()) and not disabled) $$;
revoke all on function public.is_member() from public;
grant execute on function public.is_member() to anon, authenticated;

-- my_perms: Pricing only has no studio areas at all.
create or replace function public.my_perms() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select case
    when e.user_id is null then null
    when e.role = 'owner' then (select jsonb_object_agg(a, 'publish') from unnest(public.dorma_areas()) a) || '{"team":"publish"}'::jsonb
    when e.role = 'pricing' then '{}'::jsonb
    else coalesce(r.perms, '{}'::jsonb) end
  from (select 1) one
  left join public.editors e on e.user_id = (select auth.uid()) and not e.disabled
  left join public.studio_roles r on r.id = e.role
$$;

-- ---------- requests ----------
-- data  (written by the studio): client {name, name_ar, logo, logoBg}, date, due, title, brief, currency,
--        items [{id, desc, qty, unit, files[]}], files [] (a file: {path} in the rfq bucket or {url} from the Library,
--        plus name, type, size), note (shown to the receiver), lang.
-- answer (written by the receiver, through rfq_answer): lines {<item id>: {price, days, note}}, days, note, files [].
create table if not exists public.rfqs (
  id           uuid primary key default gen_random_uuid(),
  no           bigint generated always as identity,
  status       text not null default 'draft' check (status in ('draft', 'sent', 'answered', 'closed')),
  client_id    uuid references public.clients (id) on delete set null,
  assignee     uuid references auth.users (id) on delete set null,
  data         jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 300000),
  answer       jsonb not null default '{}'::jsonb check (jsonb_typeof(answer) = 'object' and pg_column_size(answer) < 200000),
  sent_at      timestamptz,
  answered_at  timestamptz,
  answer_seen  boolean not null default true,
  opened_at    timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  updated_by   uuid references auth.users (id) on delete set null
);
create index if not exists rfqs_by_assignee on public.rfqs (assignee, updated_at desc);
create index if not exists rfqs_by_client on public.rfqs (client_id);
alter table public.rfqs enable row level security;

create policy "Price requests: studio reads" on public.rfqs for select to authenticated
  using ((select public.can('rfq', 'view')));
create policy "Price requests: the receiver reads theirs" on public.rfqs for select to authenticated
  using (assignee = (select auth.uid()) and status <> 'draft' and (select public.is_member()));
create policy "Price requests: add" on public.rfqs for insert to authenticated
  with check ((select public.can('rfq', 'edit')));
create policy "Price requests: update" on public.rfqs for update to authenticated
  using ((select public.can('rfq', 'edit'))) with check ((select public.can('rfq', 'edit')));
create policy "Price requests: remove" on public.rfqs for delete to authenticated
  using ((select public.can('rfq', 'edit')));
revoke all on public.rfqs from anon, authenticated;
grant select, delete on public.rfqs to authenticated;
grant insert (id, status, client_id, assignee, data, sent_at) on public.rfqs to authenticated;
-- the studio never writes the receiver's answer (only marks it seen)
grant update (status, client_id, assignee, data, sent_at, answer_seen) on public.rfqs to authenticated;

create or replace function public.rfq_touch() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();
  if auth.uid() is not null then new.updated_by := auth.uid(); end if;
  if new.status <> 'draft' and new.sent_at is null then new.sent_at := now(); end if;
  return new;
end $$;
drop trigger if exists rfqs_touch on public.rfqs;
create trigger rfqs_touch before insert or update on public.rfqs for each row execute function public.rfq_touch();

-- ---------- the receiver ----------
-- Requests sent to the signed-in team member, newest first (any status but draft).
create or replace function public.rfq_mine() returns json
language sql stable security definer set search_path = ''
as $$
  select coalesce(json_agg(json_build_object('id', r.id, 'no', r.no, 'status', r.status,
      'client', r.data #>> '{client,name}', 'client_ar', r.data #>> '{client,name_ar}',
      'title', r.data ->> 'title', 'date', r.data ->> 'date', 'due', r.data ->> 'due',
      'sent_at', r.sent_at, 'answered_at', r.answered_at) order by coalesce(r.sent_at, r.updated_at) desc), '[]'::json)
  from public.rfqs r
  where r.assignee = auth.uid() and r.status <> 'draft' and public.is_member()
$$;
revoke all on function public.rfq_mine() from public, anon;
grant execute on function public.rfq_mine() to authenticated;

-- One request for the receiver (or anyone in the studio with "rfq" View). The first open by the receiver is noted.
create or replace function public.rfq_open(p_id uuid) returns json
language plpgsql security definer set search_path = ''
as $$
declare r public.rfqs; studio boolean := public.can('rfq', 'view'); mine boolean; who text;
begin
  select * into r from public.rfqs where id = p_id;
  if r.id is null then return json_build_object('ok', false, 'code', 'missing'); end if;
  mine := r.assignee = auth.uid() and r.status <> 'draft' and public.is_member();
  if not (mine or studio) then return json_build_object('ok', false, 'code', 'missing'); end if;
  if mine and r.opened_at is null then update public.rfqs set opened_at = now() where id = r.id; end if;
  select coalesce(nullif(e.name, ''), e.email) into who from public.editors e where e.user_id = r.assignee;
  return json_build_object('ok', true, 'id', r.id, 'no', r.no, 'status', r.status, 'data', r.data, 'answer', r.answer,
    'sent_at', r.sent_at, 'answered_at', r.answered_at, 'mine', mine, 'receiver', coalesce(who, ''));
end $$;
revoke all on function public.rfq_open(uuid) from public, anon;
grant execute on function public.rfq_open(uuid) to authenticated;

-- A file path is one of this request's receiver files: <id>/reply/<name>, nothing odd in it.
create or replace function public.rfq_reply_path(p_id uuid, p text) returns boolean
language sql immutable set search_path = ''
as $$ select coalesce(p ~ ('^' || p_id::text || '/reply/[A-Za-z0-9._-]{1,140}$'), false) $$;

-- The receiver saves their answer (p_send = true also tells the studio it is ready).
-- Only the receiver of a sent (or answered) request can; a closed request is read-only.
-- Prices are kept only for the request's own items; text is cut to size; files must be this request's reply files.
create or replace function public.rfq_answer(p_id uuid, p_answer jsonb, p_send boolean default false) returns json
language plpgsql security definer set search_path = ''
as $$
declare r public.rfqs; a jsonb := coalesce(p_answer, '{}'::jsonb); lines jsonb := '{}'::jsonb; files jsonb := '[]'::jsonb;
        it jsonb; l jsonb; pr text; f jsonb; n int := 0;
begin
  select * into r from public.rfqs where id = p_id;
  if r.id is null or r.assignee is distinct from auth.uid() or r.status = 'draft' or not public.is_member() then
    return json_build_object('ok', false, 'code', 'missing');
  end if;
  if r.status = 'closed' then return json_build_object('ok', false, 'code', 'closed'); end if;
  if jsonb_typeof(a) <> 'object' then return json_build_object('ok', false, 'code', 'bad'); end if;
  for it in select x from jsonb_array_elements(case when jsonb_typeof(r.data -> 'items') = 'array' then r.data -> 'items' else '[]'::jsonb end) x loop
    l := a #> array['lines', it ->> 'id'];
    if it ->> 'id' is null or l is null or jsonb_typeof(l) <> 'object' then continue; end if;
    pr := trim(coalesce(l ->> 'price', ''));
    lines := lines || jsonb_build_object(it ->> 'id', jsonb_build_object(
      'price', case when pr ~ '^[0-9]{1,12}(\.[0-9]{1,4})?$' then to_jsonb(pr::numeric) else 'null'::jsonb end,
      'days', left(coalesce(l ->> 'days', ''), 80),
      'note', left(coalesce(l ->> 'note', ''), 1000)));
  end loop;
  for f in select x from jsonb_array_elements(case when jsonb_typeof(a -> 'files') = 'array' then a -> 'files' else '[]'::jsonb end) x loop
    exit when n >= 40;
    if jsonb_typeof(f) <> 'object' or not public.rfq_reply_path(r.id, f ->> 'path') then continue; end if;
    files := files || jsonb_build_array(jsonb_build_object('path', f ->> 'path', 'name', left(coalesce(f ->> 'name', ''), 160),
      'type', left(coalesce(f ->> 'type', ''), 100), 'size', case when (f ->> 'size') ~ '^[0-9]{1,10}$' then (f ->> 'size')::bigint else 0 end));
    n := n + 1;
  end loop;
  update public.rfqs set
    answer = jsonb_build_object('lines', lines, 'files', files,
      'days', left(coalesce(a ->> 'days', ''), 120), 'note', left(coalesce(a ->> 'note', ''), 4000),
      'saved_at', now()),
    status = case when p_send then 'answered' else status end,
    answered_at = case when p_send then now() else answered_at end,
    answer_seen = case when p_send then false else answer_seen end
  where id = r.id;
  return json_build_object('ok', true, 'status', case when p_send then 'answered' else r.status end);
end $$;
revoke all on function public.rfq_answer(uuid, jsonb, boolean) from public, anon;
grant execute on function public.rfq_answer(uuid, jsonb, boolean) to authenticated;

-- ---------- the studio ----------
-- Team members a request can go to (needs "rfq" Edit; the team list itself stays owner-only).
create or replace function public.rfq_people() returns json
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.can('rfq', 'edit') then raise exception 'not allowed: rfq' using errcode = '42501'; end if;
  return (select coalesce(json_agg(json_build_object('user_id', e.user_id, 'name', e.name, 'email', e.email, 'role', e.role,
            'role_name', coalesce(r.name, e.role)) order by (e.role = 'pricing') desc, lower(coalesce(nullif(e.name, ''), e.email))), '[]'::json)
          from public.editors e left join public.studio_roles r on r.id = e.role where not e.disabled);
end $$;
revoke all on function public.rfq_people() from public, anon;
grant execute on function public.rfq_people() to authenticated;

-- Badges: answers nobody in the studio has looked at yet.
create or replace function public.studio_badges()
returns json
language sql stable security invoker set search_path = ''
as $$
  select json_build_object(
    'unread', (select count(*) from public.enquiries where status = 'new'),
    'new_opens', (select count(*) from public.proposal_opens where not seen),
    'requests', (select count(*) from public.change_log where kind = 'request' and not done and (select public.is_owner())),
    'wishes', (select count(*) from public.wishlists where status = 'new'),
    'rfq', (select count(*) from public.rfqs where status = 'answered' and not answer_seen and (select public.can('rfq', 'view'))))
$$;
revoke all on function public.studio_badges() from public, anon;
grant execute on function public.studio_badges() to authenticated;

-- ---------- files: a private bucket ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('rfq', 'rfq', false, 26214400, array[
  'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif', 'image/svg+xml', 'image/tiff',
  'application/pdf', 'application/zip', 'application/x-zip-compressed', 'text/plain', 'text/csv',
  'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/postscript', 'application/illustrator', 'image/vnd.adobe.photoshop', 'application/octet-stream'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- May the signed-in receiver read (p_write = false) or add/remove (true) this file of a request sent to them?
create or replace function public.rfq_file_ok(p_name text, p_write boolean) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.rfqs r
    where r.id::text = split_part(coalesce(p_name, ''), '/', 1)
      and r.assignee = auth.uid() and r.status <> 'draft' and public.is_member()
      and (not p_write or (r.status <> 'closed' and public.rfq_reply_path(r.id, p_name))))
$$;
revoke all on function public.rfq_file_ok(text, boolean) from public, anon;
grant execute on function public.rfq_file_ok(text, boolean) to authenticated;

drop policy if exists "RFQ files: read" on storage.objects;
drop policy if exists "RFQ files: add" on storage.objects;
drop policy if exists "RFQ files: remove" on storage.objects;
create policy "RFQ files: read" on storage.objects for select to authenticated
  using (bucket_id = 'rfq' and ((select public.can('rfq', 'view')) or public.rfq_file_ok(name, false)));
create policy "RFQ files: add" on storage.objects for insert to authenticated
  with check (bucket_id = 'rfq' and ((select public.can('rfq', 'edit')) or public.rfq_file_ok(name, true)));
create policy "RFQ files: remove" on storage.objects for delete to authenticated
  using (bucket_id = 'rfq' and ((select public.can('rfq', 'edit')) or public.rfq_file_ok(name, true)));
