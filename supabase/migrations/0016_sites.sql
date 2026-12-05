-- Studio → Site care → Sites and kits: more websites on the same free Supabase project, and site kits.
--
-- Dorma stays exactly where it is (site_config 'live' / 'draft', versions, backups, team guard): nothing below
-- touches those tables. Every other site is one row here, with its own draft (what the studio edits) and live copy
-- (what visitors see at the site address with ?site=<id>). Only adds tables and functions.
--
--   sites      = one row per extra site: draft, live, the live copy before the last Publish (to go back once)
--   site_kits  = kits saved from a site ("Save this site as a kit"): pages, modals, flows, colours and type
create table if not exists public.sites (
  id           text primary key check (id ~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$' and id not in ('dorma', 'live', 'draft', 'admin')),
  name         text not null default '' check (char_length(name) <= 120),
  kind         text not null default '' check (char_length(kind) <= 40),
  kit          text not null default '' check (char_length(kit) <= 80),
  draft        jsonb not null,
  live         jsonb,
  prev_live    jsonb,
  published_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  updated_by   uuid references auth.users (id) on delete set null
);
alter table public.sites enable row level security;
drop policy if exists "Studio members read the sites" on public.sites;
create policy "Studio members read the sites" on public.sites
  for select to authenticated using ((select public.is_editor()));
drop policy if exists "The owner makes sites" on public.sites;
create policy "The owner makes sites" on public.sites
  for insert to authenticated with check ((select public.is_owner()) and live is null and prev_live is null);
drop policy if exists "Studio members edit a site's draft" on public.sites;
create policy "Studio members edit a site's draft" on public.sites
  for update to authenticated using ((select public.is_editor())) with check ((select public.is_editor()));
drop policy if exists "The owner deletes sites" on public.sites;
create policy "The owner deletes sites" on public.sites
  for delete to authenticated using ((select public.is_owner()));

drop trigger if exists sites_touch on public.sites;
create trigger sites_touch before insert or update on public.sites
  for each row execute function public.touch_site_config();

-- Members may only change the draft and the names; live changes only through publish_site() below.
revoke all on public.sites from anon, authenticated;
grant select, delete on public.sites to authenticated;
grant insert (id, name, kind, kit, draft) on public.sites to authenticated;
grant update (name, kind, kit, draft) on public.sites to authenticated;

-- What visitors see at ?site=<id>: the live copy, or null when the site is not published (or doesn't exist).
create or replace function public.site_live(p_id text) returns jsonb
language sql stable security definer set search_path = ''
as $$ select jsonb_build_object('config', s.live, 'updated_at', coalesce(s.published_at, s.updated_at))
        from public.sites s where s.id = p_id and s.live is not null $$;
revoke all on function public.site_live(text) from public;
grant execute on function public.site_live(text) to anon, authenticated;

-- Publish: the draft becomes the live copy; the copy it replaces is kept once, to go back.
create or replace function public.publish_site(p_id text) returns timestamptz
language plpgsql security definer set search_path = ''
as $$
declare t timestamptz := now();
begin
  if not public.is_owner() then raise exception 'Only the owner can publish this site' using errcode = '42501'; end if;
  update public.sites set prev_live = live, live = draft, published_at = t where id = p_id;
  if not found then raise exception 'There is no site called %', p_id; end if;
  return t;
end $$;
revoke all on function public.publish_site(text) from public, anon;
grant execute on function public.publish_site(text) to authenticated;

-- Go back to the live copy before the last Publish (it also goes into the draft, so the studio shows it).
create or replace function public.unpublish_site(p_id text, p_back boolean default true) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_owner() then raise exception 'Only the owner can do this' using errcode = '42501'; end if;
  if p_back then
    update public.sites set live = prev_live, prev_live = null, draft = coalesce(prev_live, draft) where id = p_id and prev_live is not null;
  else
    update public.sites set prev_live = live, live = null where id = p_id; -- take the site off line (visitors see "not published")
  end if;
  return found;
end $$;
revoke all on function public.unpublish_site(text, boolean) from public, anon;
grant execute on function public.unpublish_site(text, boolean) to authenticated;

create table if not exists public.site_kits (
  id         text primary key check (id ~ '^kit-[a-z0-9-]{2,60}$'),
  name       text not null default '' check (char_length(name) <= 120),
  kind       text not null default '' check (char_length(kind) <= 40),
  note       text not null default '' check (char_length(note) <= 600),
  config     jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
alter table public.site_kits enable row level security;
drop policy if exists "Studio members read the kits" on public.site_kits;
create policy "Studio members read the kits" on public.site_kits
  for select to authenticated using ((select public.is_editor()));
drop policy if exists "The owner adds kits" on public.site_kits;
create policy "The owner adds kits" on public.site_kits
  for insert to authenticated with check ((select public.is_owner()));
drop policy if exists "The owner changes kits" on public.site_kits;
create policy "The owner changes kits" on public.site_kits
  for update to authenticated using ((select public.is_owner())) with check ((select public.is_owner()));
drop policy if exists "The owner deletes kits" on public.site_kits;
create policy "The owner deletes kits" on public.site_kits
  for delete to authenticated using ((select public.is_owner()));

drop trigger if exists site_kits_touch on public.site_kits;
create trigger site_kits_touch before insert or update on public.site_kits
  for each row execute function public.touch_site_config();

revoke all on public.site_kits from anon, authenticated;
grant select, insert, update, delete on public.site_kits to authenticated;
