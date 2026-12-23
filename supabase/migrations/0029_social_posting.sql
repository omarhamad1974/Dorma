-- Studio → Social → Post now: sends a post to Facebook, Instagram and LinkedIn through Buffer (free plan).
-- The Buffer key and the list of connected pages live in social_connection, which no studio account can read:
-- only the edge function "social-post" (service role) touches it. social_sends keeps one row per attempt, so a
-- calendar entry can go out only once, and the studio can show what happened.

create table if not exists public.social_connection (
  id         text primary key check (id = 'buffer'),
  secret     text not null check (char_length(secret) between 10 and 500),
  org_id     text not null,
  org_name   text not null default '',
  channels   jsonb not null default '[]'::jsonb,   -- every page Buffer lists: [{id, platform, name, type, ok, why}]
  picks      jsonb not null default '{}'::jsonb,   -- the page used per platform: {facebook: channelId, ...}
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
alter table public.social_connection enable row level security;   -- and no policy: nobody but the service role
revoke all on public.social_connection from public, anon, authenticated;
grant select, insert, update, delete on public.social_connection to service_role;

create table if not exists public.social_sends (
  id         uuid primary key default gen_random_uuid(),
  entry_id   text not null check (char_length(entry_id) between 1 and 80),
  platform   text not null check (platform in ('facebook', 'instagram', 'linkedin')),
  -- sending: on its way · sent: public · failed: it did not go out, may be tried again
  -- unsure: no clear answer came back, a person has to look at the page before trying again
  status     text not null default 'sending' check (status in ('sending', 'sent', 'failed', 'unsure')),
  buffer_id  text not null default '',
  url        text not null default '',
  error      text not null default '' check (char_length(error) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null
);
-- one live attempt per calendar entry: a second press, tab or device is refused by the database itself
create unique index if not exists social_sends_once on public.social_sends (entry_id) where status <> 'failed';
create index if not exists social_sends_entry on public.social_sends (entry_id, created_at desc);
alter table public.social_sends enable row level security;
drop policy if exists "Social sends: read" on public.social_sends;
create policy "Social sends: read" on public.social_sends for select to authenticated using ((select public.can('social', 'view')));
revoke all on public.social_sends from public, anon, authenticated;
grant select on public.social_sends to authenticated;
grant select, insert, update, delete on public.social_sends to service_role;
