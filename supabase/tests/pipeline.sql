-- Sales pipeline and campaign results (0026): run after the migrations and stub.sql.
\set ON_ERROR_STOP 0
insert into auth.users values ('00000000-0000-0000-0000-000000000001','omar@x.com'),('00000000-0000-0000-0000-000000000002','lib@x.com') on conflict do nothing;
insert into public.editors (user_id, role) values ('00000000-0000-0000-0000-000000000001','owner'),('00000000-0000-0000-0000-000000000002','library') on conflict do nothing;
set role anon; select set_config('test.uid','',false);
select 'visit', public.count_visit('spring-signs'), public.count_visit('spring-signs'), public.count_visit('Bad Tag!');
select 'tagged message', public.send_tagged('enquiry', '{"name":"Sam","email":"sam@b.co","message":"hi","elapsed":9000}', 'spring-signs')::jsonb->>'ok';
select 'plain message', public.submit_enquiry('{"name":"Lee","email":"lee@b.co","message":"hi","elapsed":9000}')::jsonb->>'ok';
select 'anon reads visits'; select count(*) from public.campaign_visits;
select 'anon reads deals'; select count(*) from public.deals;
select 'anon results'; select public.campaign_results(current_date - 7, current_date);
reset role; select 'stored tags', name, campaign from public.enquiries order by name;
set role authenticated; select set_config('test.uid','00000000-0000-0000-0000-000000000001',false);
insert into public.deals (title, source, source_id, campaign) select 'Signs for Sam', 'enquiry', id::text, campaign from public.enquiries where name = 'Sam';
select 'second deal for the same message'; insert into public.deals (title, source, source_id) select 'again', 'enquiry', id::text from public.enquiries where name = 'Sam';
update public.deals set stage = 'won', closed_at = now();
select 'results', public.campaign_results(current_date - 7, current_date);
select set_config('test.uid','00000000-0000-0000-0000-000000000002',false);
select 'library helper sees deals', count(*) from public.deals;
select 'library helper results'; select public.campaign_results(current_date - 7, current_date);
reset role;
