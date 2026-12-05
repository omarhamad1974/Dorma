-- Every site its own address: the GitHub Pages build (scripts/sites.mjs) makes a copy of the site for each
-- published site at <Dorma address>/site/<id>/, with its own static pages. This lists which sites are published
-- (only the id and when), so the build and its 15-minute check know what to build. Adds a function only.
create or replace function public.site_addresses() returns table (id text, published_at timestamptz)
language sql stable security definer set search_path = ''
as $$ select s.id, coalesce(s.published_at, s.updated_at) from public.sites s where s.live is not null order by s.id $$;
revoke all on function public.site_addresses() from public;
grant execute on function public.site_addresses() to anon, authenticated;
