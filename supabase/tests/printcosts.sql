-- Print price calculator (0034): costs are for the owner and for a role that was given the area, for nobody else.
\set ON_ERROR_STOP 0
reset role;
insert into auth.users values ('00000000-0000-0000-0000-0000000000c1','boss@c.com'),('00000000-0000-0000-0000-0000000000c2','ed@c.com'),('00000000-0000-0000-0000-0000000000c3','price@c.com'),('00000000-0000-0000-0000-0000000000c4','look@c.com') on conflict do nothing;
insert into public.studio_roles (id, name, perms) values ('estimator','Estimator','{"costs":"edit"}'),('costlook','Sees prices','{"costs":"view"}') on conflict do nothing;
insert into public.editors (user_id, role) values ('00000000-0000-0000-0000-0000000000c1','owner'),('00000000-0000-0000-0000-0000000000c2','editor'),('00000000-0000-0000-0000-0000000000c3','estimator'),('00000000-0000-0000-0000-0000000000c4','costlook') on conflict (user_id) do update set role = excluded.role;
set role authenticated;
select set_config('test.uid','00000000-0000-0000-0000-0000000000c1',false);
insert into public.print_costs (part, data) values ('papers','[{"name":"x","cost":4}]'),('rules','{"margin":50}');
select 'owner reads 2', count(*) from public.print_costs;
select 'unknown list (refused)'; insert into public.print_costs (part) values ('other');
select set_config('test.uid','00000000-0000-0000-0000-0000000000c2',false); select 'content editor reads 0', count(*) from public.print_costs;
insert into public.print_costs (part) values ('digital');
select set_config('test.uid','00000000-0000-0000-0000-0000000000c3',false); select 'estimator reads 2', count(*) from public.print_costs;
update public.print_costs set data = '[]' where part = 'papers'; select 'estimator changed 1', count(*) from public.print_costs where data = '[]';
select set_config('test.uid','00000000-0000-0000-0000-0000000000c4',false); select 'viewer of prices reads 2', count(*) from public.print_costs;
update public.print_costs set data = '[1]' where part = 'papers'; select 'and changed 0', count(*) from public.print_costs where data = '[1]';
set role anon; select set_config('test.uid','',false); select 'visitor (refused)'; select count(*) from public.print_costs;
reset role;
