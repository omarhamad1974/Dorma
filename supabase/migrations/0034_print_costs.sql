-- The print price calculator (printcost.js, printcostpanel.js): what paper, presses, finishing and materials cost, the
-- margin and the older lists. Private: only the owner, and a role the owner gives "Print costs and prices".
-- Nothing here is part of the site settings, and visitors have no way in: no function reads this table for them.

/* The new area. The owner has every area at once; every other role starts without it. */
create or replace function public.dorma_areas() returns text[]
language sql immutable set search_path = ''
as $$ select array['words','pages','blocks','blog','shop','design','library','proposals','clients','rfq','costs','dish','social','inbox','ai','care'] $$;

create table if not exists public.print_costs (
  site        text not null default '' check (length(site) <= 40),
  part        text not null check (part in ('papers','digital','offset','finishing','binding','materials','large','rules','history')),
  data        jsonb not null default '[]'::jsonb check (jsonb_typeof(data) in ('array','object') and pg_column_size(data) < 1000000),
  updated_at  timestamptz not null default now(),
  primary key (site, part)
);
alter table public.print_costs enable row level security;
create policy "Print costs: read" on public.print_costs for select to authenticated using ((select public.can('costs', 'view')));
create policy "Print costs: add" on public.print_costs for insert to authenticated with check ((select public.can('costs', 'edit')));
create policy "Print costs: change" on public.print_costs for update to authenticated using ((select public.can('costs', 'edit'))) with check ((select public.can('costs', 'edit')));
create policy "Print costs: remove" on public.print_costs for delete to authenticated using ((select public.can('costs', 'edit')));
revoke all on public.print_costs from anon, authenticated;
grant select, insert, update, delete on public.print_costs to authenticated;
