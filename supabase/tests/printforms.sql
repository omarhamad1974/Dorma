-- Print order forms (0028): rates stay private, the price is worked out here, a forged price is dropped.
\set ON_ERROR_STOP 0
insert into auth.users values ('00000000-0000-0000-0000-000000000001','omar@x.com'),('00000000-0000-0000-0000-000000000002','lib@x.com') on conflict do nothing;
insert into public.editors (user_id, role) values ('00000000-0000-0000-0000-000000000001','owner'),('00000000-0000-0000-0000-000000000002','library') on conflict do nothing;
reset role; select set_config('test.uid','00000000-0000-0000-0000-000000000001',false);
insert into public.site_config (id, config) values ('live','{}'),('draft','{}') on conflict do nothing;
update public.site_config set config = '{"shop":{"currency":"EGP","print":{"products":[{"id":"pf-t","instant":true,"qtys":[100,500],"groups":[
  {"id":"size","kind":"one","required":true,"options":[{"id":"a4"},{"id":"a5"}]},{"id":"fin","kind":"many","options":[{"id":"lam"},{"id":"uv"}]},
  {"id":"pages","kind":"number"},{"id":"own","kind":"text"},{"id":"must","kind":"one","required":true,"options":[{"id":"x"}]}]},
  {"id":"pf-off","instant":false,"qtys":[100],"groups":[{"id":"size","kind":"one","options":[{"id":"a4"}]}]}]}}}'::jsonb where id = 'live';
set role authenticated;
insert into public.print_rates (product, data) values ('pf-t','{"by":["size"],"table":{"a4":{"100":200,"500":700}},"add":{"fin":{"lam":{"each":0.5,"flat":10}},"must":{"x":{"flat":0}}},"num":{"pages":{"each":0.1}}}'),
  ('pf-off','{"by":["size"],"table":{"a4":{"100":1}}}');
select set_config('test.uid','00000000-0000-0000-0000-000000000002',false); select 'library helper sees rates (0)', count(*) from public.print_rates;
insert into public.print_rates (product) values ('x');
set role anon; select set_config('test.uid','',false);
select 'visitor reads rates (refused)'; select count(*) from public.print_rates;
select 'visitor runs the inner price (refused)'; select public.print_job_price('', '{}');
select 'plain = 200', public.print_quote('{"product":"pf-t","qty":100,"picks":{"size":["a4"],"must":["x"]}}');
select 'with lamination and 20 pages = 460', public.print_quote('{"product":"pf-t","qty":100,"picks":{"size":["a4"],"must":["x"],"fin":["lam"],"pages":"20"}}');
select 'null: no rate for uv', public.print_quote('{"product":"pf-t","qty":100,"picks":{"size":["a4"],"must":["x"],"fin":["uv"]}}');
select 'null: size a5', public.print_quote('{"product":"pf-t","qty":100,"picks":{"size":["a5"],"must":["x"]}}');
select 'null: other quantity', public.print_quote('{"product":"pf-t","qty":150,"picks":{"size":["a4"],"must":["x"]}}');
select 'null: not sure', public.print_quote('{"product":"pf-t","qty":100,"picks":{"size":["a4"],"must":["_ask"]}}');
select 'null: typed answer', public.print_quote('{"product":"pf-t","qty":100,"picks":{"size":["a4"],"must":["x"],"own":"special"}}');
select 'null: required missing', public.print_quote('{"product":"pf-t","qty":100,"picks":{"size":["a4"]}}');
select 'null: unknown answer', public.print_quote('{"product":"pf-t","qty":100,"picks":{"size":["a4"],"must":["x"],"zzz":["q"]}}');
select 'null: instant off', public.print_quote('{"product":"pf-off","qty":100,"picks":{"size":["a4"]}}');
select 'null: draft asked by a visitor falls back to live = 200', public.print_quote('{"draft":true,"product":"pf-t","qty":100,"picks":{"size":["a4"],"must":["x"]}}');
select 'bad input', public.print_quote('[]'), public.print_quote('{"product":"pf-t","qty":"1e9","picks":[]}'), public.print_quote('{"product":"pf-t","qty":100,"picks":{"size":"a4"}}');
select 'sent', public.submit_enquiry('{"kind":"brief","name":"Sam","email":"sam@b.co","message":"Cards","elapsed":9000,"brief":{"print":[{"product":"pf-t","title":"Cards","qty":100,"picks":{"size":["a4"],"must":["x"]},"price":1},{"product":"pf-off","title":"Other","qty":100,"picks":{"size":["a4"]},"price":2}]}}');
select 'plain message still works', public.submit_enquiry('{"name":"Lee","email":"lee@b.co","message":"hi","elapsed":9000}');
reset role; select message, brief from public.enquiries where name in ('Sam','Lee');
-- the rules of the day (0035)
set role anon; select set_config('test.uid','',false);
select 'visitor reads the rules (refused)'; select count(*) from public.print_rules;
select 'visitor keeps rules (refused)'; select public.keep_print_rules('', 'pf-t');
select 'own size: null', public.print_quote('{"product":"pf-t","qty":100,"picks":{"size":["_own"],"must":["x"]},"own":{"size":"200 × 150 mm"}}');
select 'forged version', public.submit_enquiry('{"kind":"brief","name":"Ali","email":"ali@b.co","message":"Cards","elapsed":9000,"brief":{"print":[{"product":"pf-t","title":"Cards","qty":100,"picks":{"size":["a4"],"must":["x"]},"rules":"forged"},{"product":"gone","qty":1,"picks":{}}]}}');
reset role; update public.print_rates set data = jsonb_set(data, '{table,a4,100}', '999') where product = 'pf-t';
set role anon; select 'after the rates changed', public.submit_enquiry('{"kind":"brief","name":"Mona","email":"mona@b.co","message":"Cards","elapsed":9000,"brief":{"print":[{"product":"pf-t","title":"Cards","qty":100,"picks":{"size":["a4"],"must":["x"]}}]}}');
reset role; select 'a version each (3 rows: old, new, pf-off)', count(*) from public.print_rules;
select 'the old request can still be worked out: 200 = 200, 999 = 999', name, j ->> 'price' as shown, public.print_price(r.data -> 'product', r.data -> 'rates', j -> 'qty', j -> 'picks') as again
  from public.enquiries e, jsonb_array_elements(e.brief -> 'print') j join public.print_rules r on r.version = j ->> 'rules' where e.name in ('Ali', 'Mona') order by name;
select 'unknown product: no version', j from public.enquiries e, jsonb_array_elements(e.brief -> 'print') j where e.name = 'Ali' and j ->> 'product' = 'gone';
select set_config('test.uid','00000000-0000-0000-0000-000000000002',false); set role authenticated; select 'library helper sees rules (0)', count(*) from public.print_rules; reset role;
