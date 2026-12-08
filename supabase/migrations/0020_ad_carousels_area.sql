-- Social → Ads only carousels (adcarousels.js): carousel copies made for ads, kept in the site settings under
-- "adCarousels" and never shown on the site. Editing them belongs to the Social area, not Design.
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
  when k = 'adCarousels' then 'social'
  when k in ('backups','health') then 'care'
  else 'design' end $$;
