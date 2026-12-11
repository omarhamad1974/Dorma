-- Catalogue presentations (0022): a client's selection is checked against the presentation's own copy of the
-- catalogue, marked with the presentation, the catalogue and the team member. Run after the migrations and stub.sql.
\set ON_ERROR_STOP 0
insert into auth.users values ('00000000-0000-0000-0000-000000000001','omar@x.com'),('00000000-0000-0000-0000-000000000003','sales@x.com') on conflict do nothing;
insert into public.editors (user_id, role, name) values ('00000000-0000-0000-0000-000000000001','owner','Omar'),('00000000-0000-0000-0000-000000000003','viewer','Sales') on conflict do nothing;
insert into public.clients (id,kind,name) values ('20000000-0000-0000-0000-000000000009','client','Globex') on conflict do nothing;
insert into public.proposals (slug, status, client_id, data) values
  ('globex-cat1', 'live', '20000000-0000-0000-0000-000000000009', '{"kind":"catalogue","catalogue":{"id":"cat-1","to":"00000000-0000-0000-0000-000000000003","snap":{"products":[
     {"id":"p-x","title":{"en":"Tote","ar":"حقيبة"},"moq":"20","priceFrom":10,"priceTo":20,"media":["m1"]},
     {"id":"p-y","title":{"en":"Pen"},"priceFrom":3,"hidePrice":true}]}}}'),
  ('off-cat', 'off', null, '{"kind":"catalogue","catalogue":{"snap":{"products":[{"id":"p-x"}]}}}'),
  ('members-cat', 'live', '20000000-0000-0000-0000-000000000009', '{"kind":"catalogue","catalogue":{"guests":false,"snap":{"products":[{"id":"p-x"}]}}}'),
  ('plain-prop', 'live', null, '{"kind":"proposal"}')
on conflict (slug) do update set data = excluded.data, status = excluded.status;
set role anon; select set_config('test.uid','',false);
select 'off', public.wishlist_send('{"for":"off-cat","name":"x","items":[{"id":"p-x"}],"elapsed":9000}')::jsonb->>'code';
select 'not a catalogue', public.wishlist_send('{"for":"plain-prop","name":"x","items":[{"id":"p-x"}],"elapsed":9000}')::jsonb->>'code';
select 'members only', public.wishlist_send('{"for":"members-cat","name":"x","items":[{"id":"p-x"}],"elapsed":9000}')::jsonb->>'code';
select 'name needed', public.wishlist_send('{"for":"globex-cat1","items":[{"id":"p-x"}],"elapsed":9000}')::jsonb->>'code';
select 'not in the copy', public.wishlist_send('{"for":"globex-cat1","name":"Ann","items":[{"id":"p-zzz"}],"elapsed":9000}')::jsonb->>'code';
select 'sent (name only)', public.wishlist_send('{"for":"GLOBEX-CAT1","name":"Ann","items":[{"id":"p-x","qty":5,"priceFrom":0},{"id":"p-y","qty":2}],"elapsed":9000,"lang":"ar"}')::jsonb;
select 'site list unchanged', public.wishlist_send('{"name":"Bo","items":[{"id":"p-x"}],"elapsed":9000}')::jsonb->>'code';
reset role; set role authenticated; select set_config('test.uid','00000000-0000-0000-0000-000000000001',false);
select 'owner sees', name, company, client_id is not null as client, proposal_id is not null as from_link, catalogue, assigned_to,
  items->0->>'qty' as q1, items->0->>'priceFrom' as p1, items->1->>'priceFrom' as hidden_price from public.wishlists where catalogue = 'cat-1';
select 'team', public.team_people();
select 'key area', public.dorma_key_area('catalogues');
