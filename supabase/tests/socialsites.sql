-- Social on every website (0039): one plan per site, the Social area only.
\set ON_ERROR_STOP 0
reset role;
insert into auth.users values ('00000000-0000-0000-0000-0000000000e1','social@d.com'),('00000000-0000-0000-0000-0000000000e2','lib@d.com') on conflict do nothing;
insert into public.studio_roles (id, name, perms) values ('ssedit','Posts','{"social":"edit"}'),('ssnone','Library','{"media":"publish"}') on conflict do nothing;
insert into public.editors (user_id, role) values ('00000000-0000-0000-0000-0000000000e1','ssedit'),('00000000-0000-0000-0000-0000000000e2','ssnone') on conflict (user_id) do update set role = excluded.role;
insert into public.social_plan (id, data) values ('main','{"a":1}') on conflict (id) do update set data = excluded.data;
set role authenticated; select set_config('test.uid','00000000-0000-0000-0000-0000000000e1',false);
insert into public.social_plan (id, data) values ('site:bakery','{"b":1}');
update public.social_plan set data = '{"b":2}' where id = 'site:bakery' and rev = (select rev from public.social_plan where id = 'site:bakery');
select 'two plans, Dorma''s unchanged', jsonb_object_agg(id, data) from public.social_plan;
select 'another kind of id (refused)'; insert into public.social_plan (id, data) values ('bakery','{}');
select set_config('test.uid','00000000-0000-0000-0000-0000000000e2',false); select 'no Social area reads 0', count(*) from public.social_plan;
select 'and adds (refused)'; insert into public.social_plan (id, data) values ('site:x','{}');
update public.social_plan set data = '{}'; reset role; select 'nothing was emptied: 0', count(*) from public.social_plan where data = '{}';
set role anon; select 'visitor (refused)'; select count(*) from public.social_plan; reset role;
