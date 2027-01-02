-- Content plan (0036): the Social area only; approving needs Social: Publish.
\set ON_ERROR_STOP 0
reset role;
insert into auth.users values ('00000000-0000-0000-0000-0000000000d1','boss@d.com'),('00000000-0000-0000-0000-0000000000d2','writer@d.com'),('00000000-0000-0000-0000-0000000000d3','look@d.com'),('00000000-0000-0000-0000-0000000000d4','shop@d.com') on conflict do nothing;
insert into public.studio_roles (id, name, perms) values ('cpwriter','Writes','{"social":"edit"}'),('cplook','Looks','{"social":"view"}'),('cpshop','Shop','{"shop":"publish"}') on conflict do nothing;
insert into public.editors (user_id, role) values ('00000000-0000-0000-0000-0000000000d1','owner'),('00000000-0000-0000-0000-0000000000d2','cpwriter'),('00000000-0000-0000-0000-0000000000d3','cplook'),('00000000-0000-0000-0000-0000000000d4','cpshop') on conflict (user_id) do update set role = excluded.role;
set role authenticated;
select set_config('test.uid','00000000-0000-0000-0000-0000000000d1',false);
insert into public.content_setup (id, data) values ('main','{"divisions":[]}');
insert into public.content_topics (id, data) values ('pp-education-01','{"status":"idea","pieces":[{"kind":"article","status":"approved","v":1},{"kind":"linkedin","status":"draft"}]}'),('pp-education-02','{"status":"idea"}');
select 'owner reads 2', count(*) from public.content_topics;
select 'bad id (refused)'; insert into public.content_topics (id, data) values ('Bad Id','{}');
select set_config('test.uid','00000000-0000-0000-0000-0000000000d2',false);
update public.content_topics set data = data || '{"need":"x"}' where id = 'pp-education-01'; select 'writer changed 1, rev 2', count(*), max(rev) from public.content_topics where data ? 'need';
select 'writer approves a topic (refused)'; update public.content_topics set data = data || '{"status":"approved"}' where id = 'pp-education-02';
select 'writer approves a post (refused)'; update public.content_topics set data = jsonb_set(data,'{pieces,1,status}','"approved"') where id = 'pp-education-01';
select 'writer changes approved words (refused)'; update public.content_topics set data = jsonb_set(data,'{pieces,0,v}','2') where id = 'pp-education-01';
select 'writer deletes approved (refused)'; delete from public.content_topics where id = 'pp-education-01';
select 'writer adds approved (refused)'; insert into public.content_topics (id, data) values ('pp-x','{"status":"approved"}');
update public.content_topics set data = jsonb_set(data,'{pieces,0,status}','"draft"') where id = 'pp-education-01'; select 'writer takes approval back: 0 approved', count(*) from public.content_topics where data::text like '%approved%';
select 'writer sets the revision (refused)'; update public.content_topics set rev = 99;
select set_config('test.uid','00000000-0000-0000-0000-0000000000d3',false); select 'viewer reads 2', count(*) from public.content_topics;
update public.content_topics set data = '{}'; select 'viewer changed 0', count(*) from public.content_topics where data = '{}';
select set_config('test.uid','00000000-0000-0000-0000-0000000000d4',false); select 'no Social area reads 0 and 0', (select count(*) from public.content_topics), (select count(*) from public.content_setup);
select 'and adds (refused)'; insert into public.content_topics (id, data) values ('pp-y','{}');
set role anon; select set_config('test.uid','',false); select 'visitor (refused)'; select count(*) from public.content_topics; select count(*) from public.content_setup;
reset role;
-- one plan per company (0038)
set role authenticated; select set_config('test.uid','00000000-0000-0000-0000-0000000000d2',false);
insert into public.content_setup (site, id, data) values ('bakery','main','{"divisions":[]}'); insert into public.content_topics (site, id, data) values ('bakery','pp-education-01','{"status":"idea"}');
select 'same id on two sites: 2', count(*) from public.content_topics where id = 'pp-education-01';
select 'same id twice on one site (refused)'; insert into public.content_topics (site, id, data) values ('bakery','pp-education-01','{}');
select 'moving a topic to another site (refused)'; update public.content_topics set site = '' where site = 'bakery';
select 'writer approves on a site (refused)'; update public.content_topics set data = '{"status":"approved"}' where site = 'bakery';
select set_config('test.uid','00000000-0000-0000-0000-0000000000d4',false); select 'no Social area reads 0', count(*) from public.content_topics;
reset role;
