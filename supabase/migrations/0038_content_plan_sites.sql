-- Content plan per company (Dorma X phase 5): each website's company has its own pillars and topics.
-- site = the website's id in public.sites; '' is Dorma's own plan, and everything there today stays there, unchanged.
-- Two companies may use the same topic id, so the key is now the site with the id. Who may read, write and approve
-- is as before (0036): the Social area. Deleting a website leaves its plan here: nothing written is lost with it.
alter table public.content_setup  add column if not exists site text not null default '' check (site = '' or site ~ '^[a-z0-9][a-z0-9-]{0,79}$');
alter table public.content_topics add column if not exists site text not null default '' check (site = '' or site ~ '^[a-z0-9][a-z0-9-]{0,79}$');
alter table public.content_setup  drop constraint content_setup_pkey,  add primary key (site, id);
alter table public.content_topics drop constraint content_topics_pkey, add primary key (site, id);
-- a row is made for one site and stays with it: site can be given when adding, never changed
grant insert (site) on public.content_setup  to authenticated;
grant insert (site) on public.content_topics to authenticated;
