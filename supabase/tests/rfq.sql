-- Price requests (0015): run after the migrations and stub.sql.
\set ON_ERROR_STOP 0
insert into auth.users values
  ('00000000-0000-0000-0000-000000000001','omar@x.com'),('00000000-0000-0000-0000-000000000002','lib@x.com'),
  ('00000000-0000-0000-0000-000000000003','print@x.com'),('00000000-0000-0000-0000-000000000004','other@x.com') on conflict do nothing;
insert into public.editors (user_id, role, email, name) values
  ('00000000-0000-0000-0000-000000000001','owner','omar@x.com','Omar'),('00000000-0000-0000-0000-000000000002','library','lib@x.com',''),
  ('00000000-0000-0000-0000-000000000003','pricing','print@x.com','Print shop'),('00000000-0000-0000-0000-000000000004','pricing','other@x.com','') on conflict do nothing;
insert into public.site_config (id, config) values ('draft', '{"site":{"brand":"x"}}'), ('live', '{"site":{"brand":"x"}}') on conflict do nothing;

grant select, insert, delete on storage.objects to authenticated; -- as on Supabase
set role authenticated;
select set_config('test.uid','00000000-0000-0000-0000-000000000001',false);
select 'owner perms has rfq', public.my_perms() ->> 'rfq';
select 'people', json_array_length(public.rfq_people());
insert into public.rfqs (id, status, assignee, data) values
  ('30000000-0000-0000-0000-000000000001', 'sent', '00000000-0000-0000-0000-000000000003',
   '{"client":{"name":"Acme"},"brief":"Roll-ups","items":[{"id":"i1","desc":"Roll-up 85x200","qty":10},{"id":"i2","desc":"Flyers","qty":1000}]}'),
  ('30000000-0000-0000-0000-000000000002', 'draft', '00000000-0000-0000-0000-000000000003', '{"items":[]}'),
  ('30000000-0000-0000-0000-000000000003', 'sent', '00000000-0000-0000-0000-000000000004', '{"items":[]}');
select 'sent_at set', sent_at is not null from public.rfqs where id = '30000000-0000-0000-0000-000000000001';
select 'owner cannot write answer'; update public.rfqs set answer = '{"x":1}';

-- the receiver
select set_config('test.uid','00000000-0000-0000-0000-000000000003',false);
select 'pricing is_editor', public.is_editor(), 'is_member', public.is_member(), 'perms', public.my_perms();
select 'pricing reads draft config', count(*) from public.site_config where id = 'draft';
select 'pricing sees rows', count(*) from public.rfqs;
select 'mine', json_array_length(public.rfq_mine());
select 'open own', public.rfq_open('30000000-0000-0000-0000-000000000001')::jsonb ->> 'ok';
select 'open draft', public.rfq_open('30000000-0000-0000-0000-000000000002')::jsonb ->> 'code';
select 'open other', public.rfq_open('30000000-0000-0000-0000-000000000003')::jsonb ->> 'code';
select 'clients', count(*) from public.clients;
select 'proposals', count(*) from public.proposals;
select 'people (refused)'; select public.rfq_people();
select 'change the request (refused)'; update public.rfqs set data = '{}' where id = '30000000-0000-0000-0000-000000000001';
select 'rows changed', count(*) from public.rfqs where data = '{}';
select 'answer other', public.rfq_answer('30000000-0000-0000-0000-000000000003', '{}', true)::jsonb ->> 'code';
select 'answer', public.rfq_answer('30000000-0000-0000-0000-000000000001',
  '{"lines":{"i1":{"price":"450.5","days":"3 days"},"i2":{"price":"abc"},"zz":{"price":"1"}},"days":"1 week","note":"ok",
    "files":[{"path":"30000000-0000-0000-0000-000000000001/reply/a.jpg","name":"a.jpg"},{"path":"30000000-0000-0000-0000-000000000003/reply/x.jpg"},{"path":"30000000-0000-0000-0000-000000000001/reply/../x"}]}', true)::jsonb;
select 'stored', answer -> 'lines', jsonb_array_length(answer -> 'files'), status, answer_seen from public.rfqs where id = '30000000-0000-0000-0000-000000000001';
select 'file read own', public.rfq_file_ok('30000000-0000-0000-0000-000000000001/brief/b.pdf', false);
select 'file write brief', public.rfq_file_ok('30000000-0000-0000-0000-000000000001/brief/b.pdf', true);
select 'file write reply', public.rfq_file_ok('30000000-0000-0000-0000-000000000001/reply/c.pdf', true);
select 'file other', public.rfq_file_ok('30000000-0000-0000-0000-000000000003/reply/c.pdf', false);
select 'upload media bucket (refused)'; insert into storage.objects (bucket_id, name) values ('media', 'x.jpg');
select 'upload rfq reply'; insert into storage.objects (bucket_id, name) values ('rfq', '30000000-0000-0000-0000-000000000001/reply/c.pdf');
select 'upload rfq brief (refused)'; insert into storage.objects (bucket_id, name) values ('rfq', '30000000-0000-0000-0000-000000000001/brief/c.pdf');

-- library helper: no rfq area
select set_config('test.uid','00000000-0000-0000-0000-000000000002',false);
select 'library sees', count(*) from public.rfqs;
select 'library open', public.rfq_open('30000000-0000-0000-0000-000000000001')::jsonb ->> 'code';

-- owner: badge, close
select set_config('test.uid','00000000-0000-0000-0000-000000000001',false);
select 'badge', public.studio_badges() ->> 'rfq';
update public.rfqs set answer_seen = true, status = 'closed' where id = '30000000-0000-0000-0000-000000000001';
select set_config('test.uid','00000000-0000-0000-0000-000000000003',false);
select 'answer closed', public.rfq_answer('30000000-0000-0000-0000-000000000001', '{}', false)::jsonb ->> 'code';
select 'write closed', public.rfq_file_ok('30000000-0000-0000-0000-000000000001/reply/c.pdf', true);
select 'still reads closed', public.rfq_open('30000000-0000-0000-0000-000000000001')::jsonb ->> 'ok';
reset role;
update public.editors set disabled = true where user_id = '00000000-0000-0000-0000-000000000003';
set role authenticated; select set_config('test.uid','00000000-0000-0000-0000-000000000003',false);
select 'disabled sees', (select count(*) from public.rfqs), public.rfq_open('30000000-0000-0000-0000-000000000001')::jsonb ->> 'code';
reset role;
