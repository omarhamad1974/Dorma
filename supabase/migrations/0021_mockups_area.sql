-- Library → Product mockups (mockuppanel.js): product photos with their print areas, kept in the site settings under
-- "mockups". Editing them belongs to the Library area, not Design.
create or replace function public.dorma_key_area(k text) returns text
language sql immutable set search_path = ''
as $$ select case
  when k = 'pages' then 'pages'
  when k in ('modals','flows','icons','blocks') then 'blocks'
  when k = 'posts' then 'blog'
  when k in ('products','shop') then 'shop'
  when k in ('media','categories','uploads','libIgnore','catMoved','stock','mockups') then 'library'
  when k = 'ai' then 'ai'
  when k = 'proposalKit' then 'proposals'
  when k = 'rfqKit' then 'rfq'
  when k = 'adCarousels' then 'social'
  when k in ('backups','health') then 'care'
  else 'design' end $$;
