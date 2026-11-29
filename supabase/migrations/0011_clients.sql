-- Dorma: clients and leads, their sign-ins, and presentations shared with them (studio → Clients).
--
-- clients: one row per client or lead (name, Arabic name, logo, contact details, notes, status, the
--   services they use and the ones they may want). Studio accounts read it with the "clients" area.
-- client_accounts: a username and password the studio creates for a client or lead. The password is kept
--   only as a bcrypt hash (pgcrypto). Nobody can read the hash: not visitors, not the studio.
-- client_sessions: a sign-in. The browser keeps a random token; only its SHA-256 is stored here.
--   Sessions last 30 days, at most 10 per account, and end when the password changes or the login is turned off.
-- Clients never get a Supabase Auth account. They reach their things only through the functions below,
--   which return the presentations linked to their own client, and nothing else.
--
-- A presentation (the proposals table, shown in the studio as "Presentations") can now name its client
-- and say who may open it: access 'link' (anyone with the link, as before; old links keep working) or
-- 'account' (only that client's signed-in logins, and the studio).

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

-- ---------- clients and leads ----------
create table if not exists public.clients (
  id          uuid primary key default gen_random_uuid(),
  kind        text not null default 'lead' check (kind in ('client', 'lead')),
  status      text not null default 'active' check (status in ('active', 'talking', 'paused', 'past')),
  name        text not null check (char_length(name) between 1 and 120),
  data        jsonb not null default '{}'::jsonb check (pg_column_size(data) < 200000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  updated_by  uuid references auth.users (id) on delete set null
);
alter table public.clients enable row level security;
create policy "Clients: read" on public.clients for select to authenticated using ((select public.can('clients', 'view')));
create policy "Clients: add" on public.clients for insert to authenticated with check ((select public.can('clients', 'edit')));
create policy "Clients: update" on public.clients for update to authenticated using ((select public.can('clients', 'edit'))) with check ((select public.can('clients', 'edit')));
create policy "Clients: remove" on public.clients for delete to authenticated using ((select public.can('clients', 'edit')));
revoke all on public.clients from anon, authenticated;
grant select, insert, update, delete on public.clients to authenticated;
create trigger clients_touch before insert or update on public.clients
  for each row execute function public.touch_site_config();

-- ---------- presentations: client and access ----------
alter table public.proposals
  add column if not exists client_id uuid references public.clients (id) on delete set null,
  add column if not exists access    text not null default 'link' check (access in ('link', 'account'));
create index if not exists proposals_by_client on public.proposals (client_id);

-- ---------- logins ----------
create table if not exists public.client_accounts (
  id            uuid primary key default gen_random_uuid(),
  client_id     uuid not null references public.clients (id) on delete cascade,
  username      text not null unique check (username ~ '^[a-z0-9][a-z0-9._-]{2,39}$'),
  pass_hash     text not null,
  disabled      boolean not null default false,
  failed        int not null default 0,
  locked_until  timestamptz,
  last_login    timestamptz,
  created_at    timestamptz not null default now(),
  created_by    uuid references auth.users (id) on delete set null
);
create index if not exists client_accounts_by_client on public.client_accounts (client_id);
alter table public.client_accounts enable row level security;
create policy "Client logins: read" on public.client_accounts for select to authenticated using ((select public.can('clients', 'view')));
revoke all on public.client_accounts from anon, authenticated;
-- every column but the hash; all changes go through the functions below
grant select (id, client_id, username, disabled, failed, locked_until, last_login, created_at) on public.client_accounts to authenticated;

create table if not exists public.client_sessions (
  token_hash  bytea primary key,
  account_id  uuid not null references public.client_accounts (id) on delete cascade,
  created_at  timestamptz not null default now(),
  last_seen   timestamptz not null default now(),
  expires_at  timestamptz not null default now() + interval '30 days'
);
create index if not exists client_sessions_by_account on public.client_sessions (account_id, created_at desc);
alter table public.client_sessions enable row level security;
revoke all on public.client_sessions from anon, authenticated;

alter table public.proposal_opens
  add column if not exists account_id uuid references public.client_accounts (id) on delete set null;

-- ---------- helpers ----------
create or replace function public.client_hash_token(p_token text) returns bytea
language sql immutable set search_path = ''
as $$ select extensions.digest(coalesce(p_token, ''), 'sha256') $$;
revoke all on function public.client_hash_token(text) from public, anon, authenticated;

-- The signed-in account for a token, or null (expired, unknown, turned off).
create or replace function public.client_session_account(p_token text) returns public.client_accounts
language plpgsql security definer set search_path = ''
as $$
declare a public.client_accounts;
begin
  if p_token is null or char_length(p_token) <> 64 then return null; end if;
  select ca.* into a from public.client_sessions s join public.client_accounts ca on ca.id = s.account_id
    where s.token_hash = public.client_hash_token(p_token) and s.expires_at > now() and not ca.disabled;
  if a.id is null then return null; end if;
  update public.client_sessions set last_seen = now()
    where token_hash = public.client_hash_token(p_token) and last_seen < now() - interval '5 minutes';
  return a;
end $$;
revoke all on function public.client_session_account(text) from public, anon, authenticated;

create or replace function public.client_username_ok(p text) returns boolean
language sql immutable set search_path = ''
as $$ select coalesce(p ~ '^[a-z0-9][a-z0-9._-]{2,39}$', false) $$;

create or replace function public.client_password_ok(p text) returns boolean
language sql immutable set search_path = ''
as $$ select coalesce(char_length(p) between 10 and 72, false) $$;

-- ---------- sign in, home, sign out (visitors) ----------
-- Wrong username and wrong password give the same answer. After 5 wrong passwords in a row the login
-- waits 15 minutes. bcrypt (cost 10) makes guessing slow.
create or replace function public.client_login(p_username text, p_password text) returns json
language plpgsql security definer set search_path = ''
as $$
declare a public.client_accounts; tok text; c public.clients;
begin
  select * into a from public.client_accounts where username = lower(trim(coalesce(p_username, '')));
  if a.id is null then
    perform extensions.crypt(coalesce(p_password, ''), '$2a$10$7zVB9KPwAnfsa1PoOPVZbO7W/6kJNYQn3dyLnzpcKh68/97FAfgHm'); -- same time as a real check
    return json_build_object('ok', false, 'code', 'wrong');
  end if;
  if a.locked_until is not null and a.locked_until > now() then
    return json_build_object('ok', false, 'code', 'locked');
  end if;
  if a.disabled or a.pass_hash <> extensions.crypt(coalesce(p_password, ''), a.pass_hash) then
    if not a.disabled then
      update public.client_accounts set failed = failed + 1,
        locked_until = case when failed + 1 >= 5 then now() + interval '15 minutes' else locked_until end
        where id = a.id;
    end if;
    return json_build_object('ok', false, 'code', 'wrong');
  end if;
  tok := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.client_sessions (token_hash, account_id) values (public.client_hash_token(tok), a.id);
  delete from public.client_sessions where account_id = a.id and (expires_at < now() or token_hash not in
    (select token_hash from public.client_sessions where account_id = a.id order by created_at desc limit 10));
  update public.client_accounts set failed = 0, locked_until = null, last_login = now() where id = a.id;
  select * into c from public.clients where id = a.client_id;
  return json_build_object('ok', true, 'token', tok, 'expires_at', now() + interval '30 days',
                           'name', c.name, 'name_ar', c.data #>> '{name,ar}');
end $$;
revoke all on function public.client_login(text, text) from public;
grant execute on function public.client_login(text, text) to anon, authenticated;

-- The signed-in client's own name and logo, and the live presentations linked to that client.
create or replace function public.client_home(p_token text) returns json
language plpgsql security definer set search_path = ''
as $$
declare a public.client_accounts; c public.clients;
begin
  a := public.client_session_account(p_token);
  if a.id is null then return json_build_object('ok', false, 'code', 'signin'); end if;
  select * into c from public.clients where id = a.client_id;
  return json_build_object('ok', true, 'username', a.username,
    'client', json_build_object('name', c.name, 'name_ar', c.data #>> '{name,ar}',
                                'logo', c.data #>> '{logo,src}', 'logoBg', c.data #>> '{logo,bg}'),
    'items', coalesce((select json_agg(json_build_object(
        'slug', p.slug, 'title', p.data -> 'title', 'kind', coalesce(p.data ->> 'kind', 'proposal'),
        'date', p.data ->> 'date', 'updated_at', p.updated_at, 'expires_on', p.expires_on) order by p.updated_at desc)
      from public.proposals p
      where p.client_id = a.client_id and p.status = 'live'
        and (p.expires_on is null or p.expires_on >= (now() at time zone 'utc')::date)), '[]'::json));
end $$;
revoke all on function public.client_home(text) from public;
grant execute on function public.client_home(text) to anon, authenticated;

create or replace function public.client_logout(p_token text) returns void
language sql security definer set search_path = ''
as $$ delete from public.client_sessions where token_hash = public.client_hash_token(p_token) $$;
revoke all on function public.client_logout(text) from public;
grant execute on function public.client_logout(text) to anon, authenticated;

-- ---------- opening a presentation ----------
-- As before, plus p_token: a presentation with access 'account' opens only for a signed-in login of its
-- own client (or anyone in the studio who can view presentations). Otherwise the answer is 'signin'.
drop function if exists public.open_proposal(text, boolean, text, text);
create or replace function public.open_proposal(p_slug text, p_count boolean default false,
                                                p_lang text default null, p_device text default null,
                                                p_token text default null)
returns json
language plpgsql security definer set search_path = ''
as $$
declare r public.proposals; studio boolean := public.can('proposals', 'view'); a public.client_accounts;
begin
  select * into r from public.proposals where slug = lower(p_slug);
  if r.id is null then return json_build_object('ok', false, 'code', 'missing'); end if;
  if r.status <> 'live' and not studio then
    return json_build_object('ok', false, 'code', 'off');
  end if;
  if r.expires_on is not null and r.expires_on < (now() at time zone 'utc')::date and not studio then
    return json_build_object('ok', false, 'code', 'expired');
  end if;
  if p_token is not null then a := public.client_session_account(p_token); end if;
  if a.id is not null and a.client_id is distinct from r.client_id then a := null; end if;
  if r.access = 'account' and not studio and a.id is null then
    return json_build_object('ok', false, 'code', 'signin');
  end if;
  if p_count and not studio
     and (select count(*) from public.proposal_opens
          where proposal_id = r.id and opened_at > now() - interval '1 hour') < 120 then
    insert into public.proposal_opens (proposal_id, lang, device, account_id)
      values (r.id,
              case when p_lang in ('en', 'ar') then p_lang end,
              case when p_device in ('phone', 'tablet', 'computer') then p_device end,
              a.id);
    delete from public.proposal_opens where proposal_id = r.id and id not in
      (select id from public.proposal_opens where proposal_id = r.id order by id desc limit 1000);
  end if;
  return json_build_object('ok', true, 'slug', r.slug, 'data', r.data - 'internal',
                           'status', r.status, 'expires_on', r.expires_on, 'access', r.access,
                           'searchable', r.searchable and r.access = 'link', 'updated_at', r.updated_at,
                           'signed_in', a.id is not null);
end $$;
revoke all on function public.open_proposal(text, boolean, text, text, text) from public;
grant execute on function public.open_proposal(text, boolean, text, text, text) to anon, authenticated;

-- ---------- managing logins (studio, "Clients and leads" at Edit) ----------
create or replace function public.client_account_create(p_client uuid, p_username text, p_password text) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare u text := lower(trim(coalesce(p_username, ''))); new_id uuid;
begin
  if not public.can('clients', 'edit') then raise exception 'not allowed: clients' using errcode = '42501'; end if;
  if not public.client_username_ok(u) then raise exception 'The username needs 3 to 40 letters, digits, dots, dashes or underscores' using errcode = '22023'; end if;
  if not public.client_password_ok(p_password) then raise exception 'The password needs 10 to 72 characters' using errcode = '22023'; end if;
  if not exists (select 1 from public.clients where id = p_client) then raise exception 'That client is gone' using errcode = '22023'; end if;
  if exists (select 1 from public.client_accounts where username = u) then raise exception 'That username is taken' using errcode = '23505'; end if;
  insert into public.client_accounts (client_id, username, pass_hash, created_by)
    values (p_client, u, extensions.crypt(p_password, extensions.gen_salt('bf', 10)), auth.uid())
    returning id into new_id;
  return new_id;
end $$;
revoke all on function public.client_account_create(uuid, text, text) from public, anon;
grant execute on function public.client_account_create(uuid, text, text) to authenticated;

-- New password: signs the login out everywhere and clears the wait after wrong tries.
create or replace function public.client_account_password(p_id uuid, p_password text) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.can('clients', 'edit') then raise exception 'not allowed: clients' using errcode = '42501'; end if;
  if not public.client_password_ok(p_password) then raise exception 'The password needs 10 to 72 characters' using errcode = '22023'; end if;
  update public.client_accounts set pass_hash = extensions.crypt(p_password, extensions.gen_salt('bf', 10)),
    failed = 0, locked_until = null where id = p_id;
  if not found then raise exception 'That login is gone' using errcode = '22023'; end if;
  delete from public.client_sessions where account_id = p_id;
end $$;
revoke all on function public.client_account_password(uuid, text) from public, anon;
grant execute on function public.client_account_password(uuid, text) to authenticated;

-- Turn a login off (signs it out) or on again.
create or replace function public.client_account_set(p_id uuid, p_disabled boolean) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.can('clients', 'edit') then raise exception 'not allowed: clients' using errcode = '42501'; end if;
  update public.client_accounts set disabled = coalesce(p_disabled, false), failed = 0, locked_until = null where id = p_id;
  if p_disabled then delete from public.client_sessions where account_id = p_id; end if;
end $$;
revoke all on function public.client_account_set(uuid, boolean) from public, anon;
grant execute on function public.client_account_set(uuid, boolean) to authenticated;

create or replace function public.client_account_delete(p_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.can('clients', 'edit') then raise exception 'not allowed: clients' using errcode = '42501'; end if;
  delete from public.client_accounts where id = p_id;
end $$;
revoke all on function public.client_account_delete(uuid) from public, anon;
grant execute on function public.client_account_delete(uuid) to authenticated;
