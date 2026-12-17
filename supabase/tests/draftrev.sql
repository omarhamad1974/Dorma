\set ON_ERROR_STOP 0
-- Draft revision (migration 0024): two devices, one draft.
insert into auth.users values ('00000000-0000-0000-0000-0000000000a1','owner@x') on conflict do nothing;
insert into public.editors (user_id, role) values ('00000000-0000-0000-0000-0000000000a1','owner') on conflict do nothing;
delete from public.site_config;
set role authenticated;
select set_config('test.uid','00000000-0000-0000-0000-0000000000a1',false);

\echo 1 first save creates the draft at revision 1
insert into public.site_config (id, config) values ('draft', '{"site":{"brand":"A"}}');
select rev as rev_expected_1 from public.site_config where id = 'draft';

\echo 2 device P (PC) and device M (mobile) both loaded revision 1. M saves: matches, revision becomes 2
update public.site_config set config = '{"site":{"brand":"From mobile"}}' where id = 'draft' and rev = 1 returning rev as rev_expected_2;

\echo 3 PC still holds revision 1 and saves: NO ROW matches (conflict), nothing is overwritten
update public.site_config set config = '{"site":{"brand":"Stale PC"}}' where id = 'draft' and rev = 1 returning rev as should_be_no_rows;
select config -> 'site' ->> 'brand' as brand_still_mobile from public.site_config where id = 'draft';

\echo 4 saving the same words again does not bump the revision
update public.site_config set config = '{"site":{"brand":"From mobile"}}' where id = 'draft' and rev = 2 returning rev as rev_still_2;

\echo 5 PC publishes with its old revision 1: refused (draft_changed)
select public.publish_draft('stale', 1);

\echo 6 PC reloads (revision 2) and publishes: ok, live shows the mobile edit
select public.publish_draft('fresh', 2) is not null as published;
select config -> 'site' ->> 'brand' as live_brand from public.site_config where id = 'live';
select rev as live_row_rev_zero from public.site_config where id = 'live';

\echo 7 a server-side change (undo or restore) bumps the revision too, so open studios notice
update public.site_config set config = '{"site":{"brand":"Restored"}}' where id = 'draft';
select rev as rev_expected_3 from public.site_config where id = 'draft';

\echo 8 an older studio that sends no revision still publishes (no check)
select public.publish_draft('old client') is not null as published_old_client;

\echo 9 other sites: save and publish with a revision
reset role;
insert into public.sites (id, name, kind, kit, draft) values ('demo','Demo','','', '{"site":{"brand":"D1"}}');
set role authenticated;
select set_config('test.uid','00000000-0000-0000-0000-0000000000a1',false);
select rev as site_rev_expected_1 from public.sites where id = 'demo';
update public.sites set draft = '{"site":{"brand":"D2"}}' where id = 'demo' and rev = 1 returning rev as site_rev_expected_2;
update public.sites set draft = '{"site":{"brand":"Stale"}}' where id = 'demo' and rev = 1 returning rev as should_be_no_rows;
select public.publish_site('demo', 1);
select public.publish_site('demo', 2) is not null as site_published;
select rev as site_rev_unchanged_by_publish_2 from public.sites where id = 'demo';

\echo 7 (0025) publish notes the device; the old two-argument call still works
select public.publish_draft('with device', (select rev from public.site_config where id = 'draft'), 'computer:b1:t1') is not null as published_with_device;
select device as live_device_expected_computer from public.site_config where id = 'live';
select public.publish_draft('old call') is not null as old_call_still_works;

\echo 8 (0025) social plan revision: a second device cannot save over it
insert into public.social_plan (id, data) values ('main', '{"a":1}') on conflict (id) do update set data = excluded.data;
select rev as social_rev from public.social_plan where id = 'main';
update public.social_plan set data = '{"a":2}' where id = 'main' and rev = (select rev from public.social_plan where id = 'main') returning rev as social_rev_up;
update public.social_plan set data = '{"a":3}' where id = 'main' and rev = 0 returning rev as should_be_no_rows;
