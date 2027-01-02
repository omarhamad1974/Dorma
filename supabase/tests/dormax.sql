\set ON_ERROR_STOP 0
-- Dorma X (migration 0037): saved like any draft, never live, never deleted.
insert into auth.users values ('00000000-0000-0000-0000-0000000000a1','owner@x') on conflict do nothing;
insert into public.editors (user_id, role) values ('00000000-0000-0000-0000-0000000000a1','owner') on conflict do nothing;
set role authenticated;
select set_config('test.uid','00000000-0000-0000-0000-0000000000a1',false);

\echo 1 the owner makes it and saves its draft
insert into public.sites (id, name, kind, kit, draft) values ('dorma-x','Dorma X','system','','{"a":1}');
update public.sites set draft = '{"a":2}' where id = 'dorma-x' returning rev as rev_went_up;

\echo 2 publishing and deleting it are refused
select public.publish_site('dorma-x');
delete from public.sites where id = 'dorma-x';
select count(*) as still_there_1, count(live) as live_0 from public.sites where id = 'dorma-x';

\echo 3 visitors get nothing
reset role; set role anon;
select public.site_live('dorma-x') is null as nothing_for_visitors;
select * from public.sites;

\echo 4 ordinary sites publish and go as before
reset role; set role authenticated; select set_config('test.uid','00000000-0000-0000-0000-0000000000a1',false);
insert into public.sites (id, name, kind, kit, draft) values ('plain-site','Plain','','','{"a":1}');
select public.publish_site('plain-site') is not null as published;
delete from public.sites where id = 'plain-site' returning id as deleted;
