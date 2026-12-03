-- Wish lists (0013): run after clients.sql's setup lines, or on its own after the migrations and stub.sql.
\set ON_ERROR_STOP 0
insert into auth.users values ('00000000-0000-0000-0000-000000000001','omar@x.com'),('00000000-0000-0000-0000-000000000002','lib@x.com') on conflict do nothing;
insert into public.editors (user_id, role) values ('00000000-0000-0000-0000-000000000001','owner'),('00000000-0000-0000-0000-000000000002','library') on conflict do nothing;
insert into public.site_config (id, config) values ('live', '{"products":[
  {"id":"p-a","title":{"en":"Mug","ar":"كوب"},"type":"t-gift","moq":"50","priceFrom":10,"priceTo":20},
  {"id":"p-b","title":{"en":"Pen"},"type":"t-gift"},
  {"id":"p-h","title":{"en":"Hidden"},"hidden":true},
  {"id":"p-s","title":{"en":"Sample"},"sample":true}]}') on conflict (id) do update set config = excluded.config;
insert into public.clients (id,kind,name) values ('20000000-0000-0000-0000-000000000001','client','Acme') on conflict do nothing;
set role authenticated; select set_config('test.uid','00000000-0000-0000-0000-000000000001',false);
select public.client_account_create('20000000-0000-0000-0000-000000000001','acme.wish','acme-pass-123') is not null as made;
reset role; set role anon; select set_config('test.uid','',false);
select 'lines', public.wishlist_lines('[]');
select 'anon table'; select count(*) from public.wishlists;
select 'bot', public.wishlist_send('{"name":"x","email":"a@b.co","items":[{"id":"p-a","qty":5}],"elapsed":100}')::jsonb->>'ok';
select 'missing', public.wishlist_send('{"items":[{"id":"p-a","qty":5}],"elapsed":9000}')::jsonb->>'code';
select 'empty', public.wishlist_send('{"name":"x","email":"a@b.co","items":[{"id":"p-h"},{"id":"p-s"},{"id":"nope"}],"elapsed":9000}')::jsonb->>'code';
select 'guest', public.wishlist_send('{"name":"Sam","email":"Sam@B.co","items":[{"id":"p-a","qty":5,"title":"FAKE","priceFrom":0},{"id":"p-b","qty":"3"},{"id":"p-a","qty":100}],"elapsed":9000,"lang":"ar"}')::jsonb;
create temp table tk as select public.client_login('acme.wish','acme-pass-123')::jsonb as j;
select 'get', public.wishlist_get((select j->>'token' from tk))::jsonb->>'ok';
select 'save', public.wishlist_save((select j->>'token' from tk), '[{"id":"p-b","qty":2}]', 'hi')::jsonb->'items'->0->>'qty';
select 'save again', public.wishlist_save((select j->>'token' from tk), '[{"id":"p-b","qty":7}]')::jsonb->>'ok';
select 'get draft', public.wishlist_get((select j->>'token' from tk))::jsonb->'items'->0->>'qty';
select 'send signed', public.wishlist_send(jsonb_build_object('token',(select j->>'token' from tk),'items','[{"id":"p-b","qty":9}]'::jsonb))::jsonb;
select 'get after', public.wishlist_get((select j->>'token' from tk))::jsonb->'sent'->0->>'status', jsonb_array_length(public.wishlist_get((select j->>'token' from tk))::jsonb->'items');
select 'bad token save', public.wishlist_save('x','[]')::jsonb->>'code';
reset role; set role authenticated; select set_config('test.uid','00000000-0000-0000-0000-000000000002',false);
select 'library helper sees', count(*) from public.wishlists;
select set_config('test.uid','00000000-0000-0000-0000-000000000001',false);
select 'owner sees', status, name, email, client_id is not null as linked, jsonb_array_length(items) n, items->0->>'title' t, items->0->>'qty' q from public.wishlists order by created_at;
update public.wishlists set status = 'seen' where name = 'Sam';
select 'items locked'; update public.wishlists set items = '[]';
select 'badges', public.studio_badges();
