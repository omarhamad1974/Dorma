\set ON_ERROR_STOP 0
insert into auth.users values ('00000000-0000-0000-0000-000000000001','omar@x.com'),('00000000-0000-0000-0000-000000000002','lib@x.com'),('00000000-0000-0000-0000-000000000003','mk@x.com');
insert into public.editors (user_id, role) values ('00000000-0000-0000-0000-000000000001','owner'),('00000000-0000-0000-0000-000000000002','library'),('00000000-0000-0000-0000-000000000003','marketing');
set role authenticated;
select set_config('test.uid','00000000-0000-0000-0000-000000000003',false);
insert into public.clients (id,kind,name,data) values ('10000000-0000-0000-0000-000000000001','client','Acme','{"name":{"ar":"أكمي"},"logo":{"src":"x.png"}}'),('10000000-0000-0000-0000-000000000002','lead','Beta','{}');
insert into public.proposals (slug,status,client_id,access,data) values ('acme-one','live','10000000-0000-0000-0000-000000000001','account','{"title":{"en":"Hi"},"internal":"secret"}'),('acme-link','live','10000000-0000-0000-0000-000000000001','link','{}'),('beta-one','live','10000000-0000-0000-0000-000000000002','account','{}'),('acme-off','off','10000000-0000-0000-0000-000000000001','account','{}');
select 'create', public.client_account_create('10000000-0000-0000-0000-000000000001','Acme.Team','acme-pass-123') is not null;
select 'short pw'; select public.client_account_create('10000000-0000-0000-0000-000000000001','acme2','short');
select 'dup'; select public.client_account_create('10000000-0000-0000-0000-000000000002','acme.team','beta-pass-123');
select public.client_account_create('10000000-0000-0000-0000-000000000002','beta','beta-pass-123') is not null as beta;
select 'hash hidden'; select pass_hash from public.client_accounts;
select 'cols ok', count(*) from (select id, username, disabled from public.client_accounts) x;
-- library helper can't manage
select set_config('test.uid','00000000-0000-0000-0000-000000000002',false);
select 'lib clients', count(*) from public.clients;
select 'lib create'; select public.client_account_create('10000000-0000-0000-0000-000000000002','beta2','beta-pass-123');
-- visitor
reset role; set role anon; select set_config('test.uid','',false);
select 'anon clients'; select count(*) from public.clients;
select 'anon sessions'; select count(*) from public.client_sessions;
select 'no token', public.open_proposal('acme-one')::jsonb->>'code';
select 'link ok', public.open_proposal('acme-link')::jsonb->>'ok';
select 'wrong user', public.client_login('nobody','acme-pass-123')::jsonb->>'code';
select 'wrong pw', public.client_login('acme.team','nope-nope-nope')::jsonb->>'code';
create temp table tk as select public.client_login(' ACME.team ','acme-pass-123')::jsonb as j;
select 'login', j->>'ok', length(j->>'token') from tk;
select 'home', jsonb_array_length((public.client_home((select j->>'token' from tk))::jsonb)->'items'), public.client_home((select j->>'token' from tk))::jsonb->'items'->0->>'slug';
select 'open own', public.open_proposal('acme-one', true, 'en', 'phone', (select j->>'token' from tk))::jsonb->>'signed_in';
select 'internal hidden', public.open_proposal('acme-one', false, null, null, (select j->>'token' from tk))::jsonb#>>'{data,internal}';
select 'open other', public.open_proposal('beta-one', false, null, null, (select j->>'token' from tk))::jsonb->>'code';
select 'open off', public.open_proposal('acme-off', false, null, null, (select j->>'token' from tk))::jsonb->>'code';
select 'bad token', public.client_home('x')::jsonb->>'code', public.client_home(repeat('a',64))::jsonb->>'code';
-- lockout
select public.client_login('beta','w1-wrong-pw'), public.client_login('beta','w2-wrong-pw'), public.client_login('beta','w3-wrong-pw'), public.client_login('beta','w4-wrong-pw'), public.client_login('beta','w5-wrong-pw') \gset
select 'locked even with right pw', public.client_login('beta','beta-pass-123')::jsonb->>'code';
-- disable signs out
reset role; set role authenticated; select set_config('test.uid','00000000-0000-0000-0000-000000000003',false);
select 'opens by account', count(account_id) from public.proposal_opens;
select public.client_account_set((select id from public.client_accounts where username='acme.team'), true);
reset role; set role anon; select set_config('test.uid','',false);
select 'after off', public.client_home((select j->>'token' from tk))::jsonb->>'code', public.client_login('acme.team','acme-pass-123')::jsonb->>'code';
reset role; set role authenticated; select set_config('test.uid','00000000-0000-0000-0000-000000000003',false);
select public.client_account_set((select id from public.client_accounts where username='acme.team'), false);
select public.client_account_password((select id from public.client_accounts where username='beta'), 'new-beta-pass-1');
reset role; set role anon; select set_config('test.uid','',false);
select 'reset unlocks', public.client_login('beta','new-beta-pass-1')::jsonb->>'ok';
select 'studio sees acme-off as owner?';
reset role; set role authenticated; select set_config('test.uid','00000000-0000-0000-0000-000000000002',false);
select 'lib (proposals none) open account pres', public.open_proposal('acme-one')::jsonb->>'code';
select set_config('test.uid','00000000-0000-0000-0000-000000000001',false);
select 'owner open', public.open_proposal('acme-one')::jsonb->>'ok';
select 'delete client cascades'; delete from public.clients where name='Beta'; select count(*) from public.client_accounts;
