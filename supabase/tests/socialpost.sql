-- Post now (0029): the Buffer key is out of reach, and an entry goes out once. Run after the migrations and stub.sql.
\set ON_ERROR_STOP 0
insert into auth.users values ('00000000-0000-0000-0000-000000000001','omar@x.com'),('00000000-0000-0000-0000-000000000002','lib@x.com') on conflict do nothing;
insert into public.editors (user_id, role) values ('00000000-0000-0000-0000-000000000001','owner'),('00000000-0000-0000-0000-000000000002','library') on conflict do nothing;
insert into public.social_connection (id, secret, org_id) values ('buffer', 'secret-key-123', 'o1');
insert into public.social_sends (entry_id, platform, status) values ('e1', 'facebook', 'failed');
insert into public.social_sends (entry_id, platform) values ('e1', 'facebook');
select 'second live try is refused'; insert into public.social_sends (entry_id, platform) values ('e1', 'facebook');
set role anon; select set_config('test.uid','',false);
select 'visitor reads the key'; select secret from public.social_connection;
select 'visitor reads the sends'; select count(*) from public.social_sends;
reset role; set role authenticated; select set_config('test.uid','00000000-0000-0000-0000-000000000001',false);
select 'owner reads the key'; select secret from public.social_connection;
select 'owner sees the sends (2)', count(*) from public.social_sends;
select 'owner forges a send'; insert into public.social_sends (entry_id, platform, status) values ('e2', 'facebook', 'sent');
select set_config('test.uid','00000000-0000-0000-0000-000000000002',false);
select 'library helper sees the sends (0)', count(*) from public.social_sends;
reset role;
