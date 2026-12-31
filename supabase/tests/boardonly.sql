-- Board-only accounts and guests (0032): run after the migrations and stub.sql (and dish.sql).
-- Walks every table with row level security, so a table added later is checked too.
\set ON_ERROR_STOP 0
\pset tuples_only on
reset role;
insert into auth.users values ('00000000-0000-0000-0000-0000000000a1','boss@x.com'),('00000000-0000-0000-0000-0000000000a2','shaban@team.invalid'),('00000000-0000-0000-0000-0000000000a3','guest@team.invalid'),('00000000-0000-0000-0000-0000000000a4','old@team.invalid'),('00000000-0000-0000-0000-0000000000a5','editor@x.com') on conflict do nothing;
insert into public.editors (user_id, role, name, email) values ('00000000-0000-0000-0000-0000000000a1','owner','Boss2','boss@x.com'),('00000000-0000-0000-0000-0000000000a2','dish','Shaban','shaban@team.invalid'),('00000000-0000-0000-0000-0000000000a3','guest','Guest','guest@team.invalid'),('00000000-0000-0000-0000-0000000000a5','editor','Ed','editor@x.com') on conflict (user_id) do update set role = excluded.role;
insert into public.editors (user_id, role, name, expires_at) values ('00000000-0000-0000-0000-0000000000a4','guest','Old', now() - interval '1 day') on conflict do nothing;
insert into public.site_config (id, config) values ('draft','{"secret":1}'),('live','{"categories":[{"id":"signs"},{"id":"gone","hidden":true}]}') on conflict (id) do update set config = excluded.config;
select 'end dates (guests only)', name, expires_at is not null from public.editors where user_id::text like '%a_' order by name;
insert into public.dish_plates (id, name) values ('10000000-0000-0000-0000-0000000000a1','P') on conflict do nothing;
insert into public.dish_tasks (id, plate_id, title) values ('20000000-0000-0000-0000-0000000000a1','10000000-0000-0000-0000-0000000000a1','T') on conflict do nothing;

create or replace function pg_temp.reach(p_uid text) returns table (what text, n bigint) language plpgsql as $$
declare t record; c bigint;
begin
  perform set_config('test.uid', p_uid, true); set local role authenticated;
  for t in select n.nspname s, k.relname r from pg_class k join pg_namespace n on n.oid = k.relnamespace where k.relkind in ('r','p','v') and n.nspname in ('public','storage') order by 1, 2 loop
    begin execute format('select count(*) from %I.%I', t.s, t.r) into c; exception when insufficient_privilege then c := -1; end;
    if c > 0 then what := t.s || '.' || t.r; n := c; return next; end if;
  end loop;
  reset role;
end $$;
grant select, insert, update, delete on storage.objects to authenticated; alter table storage.objects enable row level security; -- as Supabase has it
-- one row in every table that can take a plain one, so "sees nothing" means something
insert into storage.objects (bucket_id, name) values ('media','2026/a.webp');
insert into public.enquiries (name) values ('client') ; insert into public.clients (name) values ('Client');
insert into public.site_versions (config) values ('{}'); insert into public.sites (id, name, draft) values ('other','Other','{}');
begin; select 'an editor reaches', * from pg_temp.reach('00000000-0000-0000-0000-0000000000a5'); rollback;
begin; select 'BOARD-ONLY reaches', * from pg_temp.reach('00000000-0000-0000-0000-0000000000a2'); rollback;
begin; select 'GUEST reaches', * from pg_temp.reach('00000000-0000-0000-0000-0000000000a3'); rollback;

set role authenticated; select set_config('test.uid','00000000-0000-0000-0000-0000000000a2',false);
select 'site settings a board-only account reads', array_agg(id) from public.site_config;
select 'editor, member, owner', public.is_editor(), public.is_member(), public.is_owner();
update public.site_config set config = '{}' where id = 'draft'; select 'draft change took', count(*) from public.site_config where id = 'draft';
select 'publish (refused)'; select public.publish_draft();
select 'snapshot (refused)'; select public.save_snapshot('x','auto');
select 'approval request (refused)'; select public.request_approval('x');
select 'AI (refused)', public.ai_take(0,0); select 'versions', count(*) from public.version_list();
select 'upload to the Library (refused)'; insert into storage.objects (bucket_id, name) values ('media','x.webp');
select 'own role (refused)'; update public.editors set role = 'owner' where user_id = '00000000-0000-0000-0000-0000000000a2'; 
select 'role now', role from public.editors;
select 'names a Library file on a task (refused)'; insert into public.dish_files (task_id, path, name) values ('20000000-0000-0000-0000-0000000000a1','2026/a.webp','a');
select 'asks for an address itself (refused)'; select public.dish_member_take('00000000-0000-0000-0000-0000000000a2','20000000-0000-0000-0000-0000000000a1','a.png','image/png',10);
insert into public.dish_tasks (plate_id, title) values ('10000000-0000-0000-0000-0000000000a1','by Shaban'); select 'adds a task', count(*) from public.dish_tasks where author = 'Shaban';
select 'is a guest', public.dish_guest_me();

select set_config('test.uid','00000000-0000-0000-0000-0000000000a3',false);
select 'guest: editor, member, board', public.is_editor(), public.is_member(), public.can('dish','view');
select 'guest me', public.dish_guest_me() ->> 'ok', public.dish_guest_me() ->> 'name';
select 'guest longer date (refused)'; update public.editors set expires_at = now() + interval '9 years'; 
select 'guest adds a note (refused)'; insert into public.dish_tasks (plate_id, title) values ('10000000-0000-0000-0000-0000000000a1','x');
select 'guest: snapshot, price requests', public.rfq_mine();
select set_config('test.uid','00000000-0000-0000-0000-0000000000a4',false); select 'ended guest', public.dish_guest_me() ->> 'ok';

reset role; set role service_role;
select 'member file', (public.dish_member_take('00000000-0000-0000-0000-0000000000a2','20000000-0000-0000-0000-0000000000a1','صورة.png','image/png',10) ->> 'path') like 'team/%/file-%.png';
select 'guest image', public.dish_guest_take('00000000-0000-0000-0000-0000000000a3','signs','a.png','image/png',10) ->> 'ok';
select 'unclassified', public.dish_guest_take('00000000-0000-0000-0000-0000000000a3','unclassified','a.png','image/png',10) ->> 'ok';
select 'hidden category, unknown category', public.dish_guest_take('00000000-0000-0000-0000-0000000000a3','gone','a.png','image/png',10) ->> 'code', public.dish_guest_take('00000000-0000-0000-0000-0000000000a3','x','a.png','image/png',10) ->> 'code';
select 'video, PDF', public.dish_guest_take('00000000-0000-0000-0000-0000000000a3','signs','a.mp4','video/mp4',10) ->> 'code', public.dish_guest_take('00000000-0000-0000-0000-0000000000a3','signs','a.pdf','application/pdf',10) ->> 'code';
select 'link, bad link', public.dish_guest_take('00000000-0000-0000-0000-0000000000a3','signs','Idea','',0,'https://example.com/a') ->> 'ok', public.dish_guest_take('00000000-0000-0000-0000-0000000000a3','signs','x','',0,'javascript:alert(1)') ->> 'code';
select 'ended guest, member as guest', public.dish_guest_take('00000000-0000-0000-0000-0000000000a4','signs','a.png','image/png',10) ->> 'code', public.dish_guest_take('00000000-0000-0000-0000-0000000000a2','signs','a.png','image/png',10) ->> 'code';
reset role;
insert into storage.objects (bucket_id, name, metadata) select 'media', path, '{"mimetype":"image/png","size":9}' from public.dish_files where user_id = '00000000-0000-0000-0000-0000000000a2';
select 'finishing someone else''s, own', public.dish_member_done('00000000-0000-0000-0000-0000000000a3', id) ->> 'code', public.dish_member_done('00000000-0000-0000-0000-0000000000a2', id) ->> 'ok' from public.dish_files where user_id = '00000000-0000-0000-0000-0000000000a2';
set role authenticated; select set_config('test.uid','00000000-0000-0000-0000-0000000000a2',false);
select 'to the Library: hidden category, a real one', public.dish_to_library(id,'gone'), public.dish_to_library(id,'signs') from public.dish_files where user_id = '00000000-0000-0000-0000-0000000000a2';
select 'marks it as filed (refused)'; update public.dish_files set lib_id = 'm-1' where user_id = '00000000-0000-0000-0000-0000000000a2'; select 'filed', count(lib_id) from public.dish_files;
select set_config('test.uid','00000000-0000-0000-0000-0000000000a3',false); select 'guest to the Library (refused)'; select public.dish_to_library('20000000-0000-0000-0000-0000000000a1','signs');
reset role; select 'removed for good', public.dish_member_remove(id) ->> 'drop' = path from public.dish_files where user_id = '00000000-0000-0000-0000-0000000000a2';
set role authenticated; select set_config('test.uid','00000000-0000-0000-0000-0000000000a1',false);
select 'offered for price requests', count(*) from json_array_elements(public.rfq_people()) x where x ->> 'role' in ('dish','guest');
reset role;
set role authenticated; select set_config('test.uid','00000000-0000-0000-0000-0000000000a1',false);
select 'the owner adds a sound'; insert into public.dish_sounds (moment, audio) values ('any', 'data:audio/wav;base64,UklGRg==');
insert into public.dish_sounds (moment, task_id, audio) select id::text, id, 'data:audio/wav;base64,UklGRg==' from public.dish_tasks limit 1;
select 'sound with a wrong key (refused)'; insert into public.dish_sounds (moment, audio) values ('x', 'data:audio/wav;base64,UklGRg==');
select set_config('test.uid','00000000-0000-0000-0000-0000000000a2',false); select 'board-only hears', count(*) from public.dish_sounds;
select 'board-only changes sounds (refused, 0)'; insert into public.dish_sounds (moment, audio) values ('help', 'data:audio/wav;base64,UklGRg=='); with d as (delete from public.dish_sounds returning 1) select 'deleted', count(*) from d;
select set_config('test.uid','00000000-0000-0000-0000-0000000000a3',false); select 'guest hears', count(*) from public.dish_sounds; reset role;
