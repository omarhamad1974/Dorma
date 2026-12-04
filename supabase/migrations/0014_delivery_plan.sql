-- Studio → Site care → Client hosting: the client sites the owner builds the site for (name, address, how it is
-- delivered). Kept apart from site_config so it is never published with the site or put in site-data.json.
-- Owner only. FTP/SFTP passwords are NOT stored here: the "deliver" edge function saves them as encrypted
-- GitHub Actions secrets, and only the delivery workflow can read them.
create table if not exists public.delivery_plan (
  id         text primary key check (id = 'main'),
  data       jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
alter table public.delivery_plan enable row level security;
drop policy if exists "Owners read the delivery plan" on public.delivery_plan;
create policy "Owners read the delivery plan" on public.delivery_plan
  for select to authenticated using ((select public.is_owner()));
drop policy if exists "Owners add the delivery plan" on public.delivery_plan;
create policy "Owners add the delivery plan" on public.delivery_plan
  for insert to authenticated with check (id = 'main' and (select public.is_owner()));
drop policy if exists "Owners update the delivery plan" on public.delivery_plan;
create policy "Owners update the delivery plan" on public.delivery_plan
  for update to authenticated using ((select public.is_owner()))
  with check (id = 'main' and (select public.is_owner()));

drop trigger if exists delivery_plan_touch on public.delivery_plan;
create trigger delivery_plan_touch before insert or update on public.delivery_plan
  for each row execute function public.touch_site_config();

revoke all on public.delivery_plan from anon, authenticated;
grant select, insert, update on public.delivery_plan to authenticated;
