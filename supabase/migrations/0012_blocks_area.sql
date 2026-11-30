-- Dorma: reusable blocks (studio → Blocks, flows and modals → Blocks).
--
-- Saved blocks live in the site settings under the key "blocks". They belong to the same team area as flows,
-- modals and icons ("blocks"), and changing only their words and pictures counts as "Text and pictures", like
-- pages, modals and flows. Same rules as src/studio/roles.js keyArea / configAreas: keep the two in step.

create or replace function public.dorma_key_area(k text) returns text
language sql immutable set search_path = ''
as $$ select case
  when k = 'pages' then 'pages'
  when k in ('modals','flows','icons','blocks') then 'blocks'
  when k = 'posts' then 'blog'
  when k in ('media','categories','uploads','libIgnore','catMoved','stock') then 'library'
  when k = 'ai' then 'ai'
  when k = 'proposalKit' then 'proposals'
  when k in ('backups','health') then 'care'
  else 'design' end $$;

create or replace function public.config_areas(a jsonb, b jsonb) returns text[]
language plpgsql immutable set search_path = ''
as $$
declare k text; out text[] := '{}'; area text;
begin
  for k in select distinct x from (select jsonb_object_keys(coalesce(a, '{}')) x union select jsonb_object_keys(coalesce(b, '{}'))) s loop
    if k in ('version', 'contentVersion') then continue; end if;
    if (a -> k) is not distinct from (b -> k) then continue; end if;
    if public.dorma_strip_words(a -> k, false) is not distinct from public.dorma_strip_words(b -> k, false) then continue; end if;
    if public.dorma_strip_words(a -> k) is not distinct from public.dorma_strip_words(b -> k) then
      -- only text and picture choices differ (or only empty defaults, which count as nothing)
      if k in ('pages','modals','flows','blocks','site') then area := 'words'; else area := public.dorma_key_area(k); end if;
    else area := public.dorma_key_area(k);
    end if;
    if not area = any(out) then out := out || area; end if;
  end loop;
  return out;
end $$;
