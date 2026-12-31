-- Studio → Social → Content plan (contentplan.js, contentplanpanel.js, contentstore.ts): what each division writes about.
-- A division (Print & Production, Agency…) owns content; a website shows it. Kept apart from the site settings, because
-- those are public: ideas, drafts and notes for the AI stay with the team. Two tables, one existing helper, nothing changed.
--
--   content_setup  = one row: the divisions, their pillars, series and monthly targets
--   content_topics = one row per master topic, with its articles, posts, carousel and video script per division
--
-- Who: the Social area. View reads, Edit writes, Publish approves. Accounts without the area (the team board's own
-- accounts, guests, clients) and visitors have no way in.
create table if not exists public.content_setup (
  id         text primary key check (id = 'main'),
  data       jsonb not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 500000),
  rev        bigint not null default 0,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
create table if not exists public.content_topics (
  id         text primary key check (id ~ '^[a-z0-9][a-z0-9-]{1,79}$'),
  data       jsonb not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 500000),
  rev        bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
alter table public.content_setup  enable row level security;
alter table public.content_topics enable row level security;

create policy "Content plan: read" on public.content_setup for select to authenticated using ((select public.can('social', 'view')));
create policy "Content plan: add" on public.content_setup for insert to authenticated with check ((select public.can('social', 'edit')));
create policy "Content plan: change" on public.content_setup for update to authenticated using ((select public.can('social', 'edit'))) with check ((select public.can('social', 'edit')));
create policy "Topics: read" on public.content_topics for select to authenticated using ((select public.can('social', 'view')));
create policy "Topics: add" on public.content_topics for insert to authenticated with check ((select public.can('social', 'edit')));
create policy "Topics: change" on public.content_topics for update to authenticated using ((select public.can('social', 'edit'))) with check ((select public.can('social', 'edit')));
create policy "Topics: remove" on public.content_topics for delete to authenticated using ((select public.can('social', 'edit')));

revoke all on public.content_setup, public.content_topics from anon, authenticated;
grant select on public.content_setup, public.content_topics to authenticated;
grant insert (id, data), update (data) on public.content_setup to authenticated;
grant insert (id, data), update (data) on public.content_topics to authenticated;
grant delete on public.content_topics to authenticated;

-- the revision goes up when the data changes (two devices), and who saved it last
create trigger content_setup_rev before insert or update on public.content_setup for each row execute function public.bump_data_rev();
create trigger content_topics_rev before insert or update on public.content_topics for each row execute function public.bump_data_rev();
create trigger content_setup_touch before insert or update on public.content_setup for each row execute function public.touch_site_config();
create trigger content_topics_touch before insert or update on public.content_topics for each row execute function public.touch_site_config();

-- Approving takes Social: Publish. Without it, a save may keep what is approved exactly as it is or take the approval
-- back, but not approve, change approved words, or delete a topic that holds something approved.
create or replace function public.guard_content_approval() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare was jsonb := '[]'::jsonb;
begin
  if auth.uid() is null or public.can('social', 'publish') then return case when tg_op = 'DELETE' then old else new end; end if;
  if tg_op <> 'INSERT' and jsonb_typeof(old.data -> 'pieces') = 'array' then
    select coalesce(jsonb_agg(p), '[]'::jsonb) into was from jsonb_array_elements(old.data -> 'pieces') p where p ->> 'status' = 'approved';
  end if;
  if tg_op = 'DELETE' then
    if old.data ->> 'status' = 'approved' or was <> '[]'::jsonb then raise exception 'not allowed: this topic holds approved content' using errcode = '42501'; end if;
    return old;
  end if;
  if new.data ->> 'status' = 'approved' and (tg_op = 'INSERT' or old.data ->> 'status' is distinct from 'approved') then
    raise exception 'not allowed: approving needs Social: Publish' using errcode = '42501';
  end if;
  if jsonb_typeof(new.data -> 'pieces') = 'array' and exists (
    select 1 from jsonb_array_elements(new.data -> 'pieces') p where p ->> 'status' = 'approved'
      and not exists (select 1 from jsonb_array_elements(was) w where w = p)) then
    raise exception 'not allowed: approving needs Social: Publish' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function public.guard_content_approval() from public, anon, authenticated;
create trigger content_topics_guard before insert or update or delete on public.content_topics for each row execute function public.guard_content_approval();
