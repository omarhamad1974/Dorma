-- Dish of the Day (0031): run after the migrations and stub.sql.
\set ON_ERROR_STOP 0
\pset tuples_only on
alter table storage.objects add column if not exists metadata jsonb;
insert into auth.users values ('00000000-0000-0000-0000-000000000001','owner@x.com'),('00000000-0000-0000-0000-000000000002','cook@x.com'),('00000000-0000-0000-0000-000000000003','view@x.com') on conflict do nothing;
insert into public.editors (user_id, role, name) values ('00000000-0000-0000-0000-000000000001','owner','Boss'),('00000000-0000-0000-0000-000000000002','dish','Cook'),('00000000-0000-0000-0000-000000000003','viewer','Looker') on conflict (user_id) do update set role = excluded.role, name = excluded.name;
set role authenticated; select set_config('test.uid','00000000-0000-0000-0000-000000000001',false);
insert into public.dish_plates (id, name, user_id) values ('10000000-0000-0000-0000-000000000001','A','00000000-0000-0000-0000-000000000001'),('10000000-0000-0000-0000-000000000002','B','00000000-0000-0000-0000-000000000002');
select set_config('test.uid','00000000-0000-0000-0000-000000000002',false);
select 'cook adds a plate (refused)'; insert into public.dish_plates (name) values ('C');
insert into public.dish_tasks (id, plate_id, title) values ('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','Pictures of signs');
select 'photo: another plate, own plate', public.dish_avatar('10000000-0000-0000-0000-000000000001','data:image/webp;base64,AAAA'), public.dish_avatar('10000000-0000-0000-0000-000000000002','data:image/webp;base64,AAAA');
select 'photo that is not a picture (refused)'; select public.dish_avatar('10000000-0000-0000-0000-000000000002','https://x.com/a.png');
select 'no plate (refused)'; insert into public.dish_tasks (title) values ('lost');
select 'forged author (refused)'; insert into public.dish_tasks (plate_id, title, author) values ('10000000-0000-0000-0000-000000000001','x','Boss');
update public.dish_tasks set plate_id = '10000000-0000-0000-0000-000000000002', status = 'served';
select 'passed: one row, one plate, served', count(*), max(p.name), bool_and(served_at is not null), max(author) from public.dish_tasks t join public.dish_plates p on p.id = t.plate_id;
insert into public.dish_notes (task_id, text) values ('20000000-0000-0000-0000-000000000001','hello');
select 'forged log line (refused)'; insert into public.dish_notes (task_id, kind, text) values ('20000000-0000-0000-0000-000000000001','move','x');
select 'chat', kind, author, text from public.dish_notes order by id;
insert into public.dish_links (task_id, message) values ('20000000-0000-0000-0000-000000000001','Please add the shop front');
select 'link longer than 91 days (refused)'; insert into public.dish_links (task_id, expires_at) values ('20000000-0000-0000-0000-000000000001', now() + interval '200 days');
select 'forged guest file (refused)'; insert into public.dish_files (task_id, guest) values ('20000000-0000-0000-0000-000000000001', true);
select 'cook opens the guest function (refused)'; select public.dish_drop_open('x');
select set_config('test.uid','00000000-0000-0000-0000-000000000003',false);
select 'viewer without the area sees', count(*) from public.dish_tasks;
set role anon; select set_config('test.uid','',false);
select 'anon tasks (refused)'; select count(*) from public.dish_tasks;
select 'anon guest function (refused)'; select public.dish_drop_take('x','a','image/png',1);
reset role; select token as tok from public.dish_links limit 1 \gset
set role service_role;
select 'open', public.dish_drop_open(:'tok')::jsonb - 'until';
select 'wrong link', public.dish_drop_open(repeat('0', 36));
select 'svg', public.dish_drop_take(:'tok','a.svg','image/svg+xml',10);
select 'too big', public.dish_drop_take(:'tok','a.png','image/png',99999999);
reset role;
select public.dish_drop_take(:'tok','../../Shop Front.PNG','image/png',500)->>'id' as fid \gset
select 'path', path from public.dish_files where id = :'fid';
insert into storage.objects (bucket_id, name, metadata) select 'media', path, '{"mimetype":"image/png","size":400}' from public.dish_files where id = :'fid';
select 'done', public.dish_drop_done(:'tok', :'fid'), ready, bytes from public.dish_files where id = :'fid';
select ready, bytes from public.dish_files where id = :'fid';
select public.dish_drop_take(:'tok','b.png','image/png',500)->>'id' as fid2 \gset
insert into storage.objects (bucket_id, name, metadata) select 'media', path, '{"mimetype":"image/svg+xml","size":400}' from public.dish_files where id = :'fid2';
select 'another kind arrived', public.dish_drop_done(:'tok', :'fid2')::jsonb - 'drop', (select count(*) from public.dish_files where id = :'fid2');
update public.dish_links set max_files = 1; select 'full', public.dish_drop_take(:'tok','c.png','image/png',5);
update public.dish_links set max_files = 9, off = true; select 'switched off', public.dish_drop_take(:'tok','c.png','image/png',5), public.dish_drop_open(:'tok');
select 'plate with food (refused)'; delete from public.dish_plates;
select 'owner has the area', 'dish' = any(public.dorma_areas());
