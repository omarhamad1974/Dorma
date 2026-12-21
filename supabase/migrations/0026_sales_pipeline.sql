-- Phase 3 · Sales (ChatGPT brief S01 + C09)
--
-- S01 One sales pipeline: every enquiry, wish list, price request and presentation can become a "deal" that moves
--     through stages (new → talking → priced → quoted → won / lost). One row per deal in public.deals; the studio's
--     Clients → Sales pipeline tab reads and writes them ("clients" area).
-- C09 Campaign results: a link to the site with ?c=<tag> counts a visit for that tag (public.campaign_visits, counts only,
--     no personal data), and a message or wish list sent after such a visit remembers the tag (enquiries.campaign,
--     wishlists.campaign). The studio's Social → Campaign results reads campaign_results().

-- ---------- campaign tags on what visitors send ----------
alter table public.enquiries add column if not exists campaign text check (campaign is null or campaign ~ '^[a-z0-9][a-z0-9-]{0,39}$');
alter table public.wishlists add column if not exists campaign text check (campaign is null or campaign ~ '^[a-z0-9][a-z0-9-]{0,39}$');
create index if not exists enquiries_by_campaign on public.enquiries (campaign, created_at) where campaign is not null;
create index if not exists wishlists_by_campaign on public.wishlists (campaign, created_at) where campaign is not null;

/** The tag a sending visitor arrived with, set for this transaction only by send_tagged(). */
create or replace function public.take_campaign_tag() returns trigger
language plpgsql set search_path = ''
as $$
declare t text := nullif(current_setting('dorma.campaign', true), '');
begin
  if new.campaign is null and t ~ '^[a-z0-9][a-z0-9-]{0,39}$' then new.campaign := t; end if;
  return new;
end $$;
drop trigger if exists enquiries_campaign on public.enquiries;
create trigger enquiries_campaign before insert or update on public.enquiries for each row execute function public.take_campaign_tag();
drop trigger if exists wishlists_campaign on public.wishlists;
create trigger wishlists_campaign before insert or update on public.wishlists for each row execute function public.take_campaign_tag();

/**
 * Sends a message (p_what 'enquiry') or a wish list ('wishlist') exactly like submit_enquiry() / wishlist_send(),
 * remembering the campaign tag the visitor arrived with. A tag that isn't a plain short word is ignored.
 */
create or replace function public.send_tagged(p_what text, p jsonb, p_tag text) returns json
language plpgsql set search_path = ''
as $$
declare t text := lower(left(trim(coalesce(p_tag, '')), 40));
begin
  if t ~ '^[a-z0-9][a-z0-9-]{0,39}$' then perform set_config('dorma.campaign', t, true); end if;
  if p_what = 'wishlist' then return public.wishlist_send(p); end if;
  return public.submit_enquiry(p);
end $$;
revoke all on function public.send_tagged(text, jsonb, text) from public;
grant execute on function public.send_tagged(text, jsonb, text) to anon, authenticated;

-- ---------- visits per tag and day (counts only) ----------
create table if not exists public.campaign_visits (
  site    text not null default '' check (length(site) <= 40),
  tag     text not null check (tag ~ '^[a-z0-9][a-z0-9-]{0,39}$'),
  day     date not null,
  visits  integer not null default 0 check (visits >= 0),
  primary key (site, tag, day)
);
alter table public.campaign_visits enable row level security;
create policy "Campaign visits: studio reads" on public.campaign_visits for select to authenticated
  using ((select public.can('social', 'view')) or (select public.can('clients', 'view')));
revoke all on public.campaign_visits from anon, authenticated;
grant select on public.campaign_visits to authenticated;

/** One visit through a tagged link (the site calls it once per browser session and tag). */
create or replace function public.count_visit(p_tag text, p_site text default '') returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  t text := lower(left(trim(coalesce(p_tag, '')), 40));
  s text := lower(left(trim(coalesce(p_site, '')), 40));
  d date := (now() at time zone 'utc')::date;
begin
  if t !~ '^[a-z0-9][a-z0-9-]{0,39}$' then return false; end if;
  if s <> '' and not exists (select 1 from public.sites where id = s) then s := ''; end if;
  -- made-up tags can't fill the table: at most 300 tags a day
  if not exists (select 1 from public.campaign_visits where site = s and tag = t and day = d)
     and (select count(*) from public.campaign_visits where day = d) >= 300 then return false; end if;
  insert into public.campaign_visits (site, tag, day, visits) values (s, t, d, 1)
    on conflict (site, tag, day) do update set visits = least(public.campaign_visits.visits + 1, 1000000);
  return true;
end $$;
revoke all on function public.count_visit(text, text) from public;
grant execute on function public.count_visit(text, text) to anon, authenticated;

-- ---------- deals ----------
create table if not exists public.deals (
  id          uuid primary key default gen_random_uuid(),
  site        text check (site is null or length(site) <= 40),
  stage       text not null default 'new' check (stage in ('new', 'talking', 'priced', 'quoted', 'won', 'lost')),
  title       text not null default '' check (length(title) <= 200),
  client_id   uuid references public.clients (id) on delete set null,
  source      text not null default 'hand' check (source in ('enquiry', 'wishlist', 'rfq', 'proposal', 'hand')),
  source_id   text not null default '' check (length(source_id) <= 80),
  campaign    text check (campaign is null or campaign ~ '^[a-z0-9][a-z0-9-]{0,39}$'),
  value       numeric(14, 2) check (value is null or value >= 0),
  currency    text not null default '' check (length(currency) <= 8),
  pos         double precision not null default 0,
  data        jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 100000),
  closed_at   timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  updated_by  uuid references auth.users (id) on delete set null
);
-- one deal per message, wish list, price request or presentation
create unique index if not exists deals_one_per_source on public.deals (source, source_id) where source_id <> '';
create index if not exists deals_by_stage on public.deals (site, stage, pos);
alter table public.deals enable row level security;
create policy "Deals: read" on public.deals for select to authenticated using ((select public.can('clients', 'view')));
create policy "Deals: add" on public.deals for insert to authenticated with check ((select public.can('clients', 'edit')));
create policy "Deals: update" on public.deals for update to authenticated using ((select public.can('clients', 'edit'))) with check ((select public.can('clients', 'edit')));
create policy "Deals: remove" on public.deals for delete to authenticated using ((select public.can('clients', 'edit')));
revoke all on public.deals from anon, authenticated;
grant select, insert, update, delete on public.deals to authenticated;
create trigger deals_touch before insert or update on public.deals for each row execute function public.touch_site_config();

-- ---------- results per tag ----------
/** Visits, messages, wish lists, deals and won deals per campaign tag between two days (UTC), for one site. */
create or replace function public.campaign_results(p_from date, p_to date, p_site text default '') returns json
language plpgsql stable security definer set search_path = ''
as $$
declare s text := lower(left(trim(coalesce(p_site, '')), 40));
begin
  if not ((select public.can('social', 'view')) or (select public.can('clients', 'view'))) then
    raise exception 'not allowed: social' using errcode = '42501';
  end if;
  return (with
    v as (select tag, sum(visits)::bigint as n from public.campaign_visits where site = s and day between p_from and p_to group by tag),
    e as (select campaign as tag, count(*) as n from public.enquiries where campaign is not null and coalesce(site, '') = s
            and (created_at at time zone 'utc')::date between p_from and p_to group by campaign),
    w as (select campaign as tag, count(*) as n from public.wishlists where campaign is not null and coalesce(site, '') = s and status <> 'draft'
            and (coalesce(sent_at, created_at) at time zone 'utc')::date between p_from and p_to group by campaign),
    d as (select campaign as tag, count(*) as n, count(*) filter (where stage = 'won') as won from public.deals where campaign is not null and coalesce(site, '') = s
            and (created_at at time zone 'utc')::date between p_from and p_to group by campaign),
    tags as (select tag from v union select tag from e union select tag from w union select tag from d)
    select coalesce(json_agg(json_build_object('tag', t.tag, 'visits', coalesce(v.n, 0), 'messages', coalesce(e.n, 0),
             'wishlists', coalesce(w.n, 0), 'deals', coalesce(d.n, 0), 'won', coalesce(d.won, 0)) order by t.tag), '[]'::json)
    from tags t left join v on v.tag = t.tag left join e on e.tag = t.tag left join w on w.tag = t.tag left join d on d.tag = t.tag);
end $$;
revoke all on function public.campaign_results(date, date, text) from public, anon;
grant execute on function public.campaign_results(date, date, text) to authenticated;
