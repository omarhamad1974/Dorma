-- Print requests keep the rules they were priced with (printforms.js, inboxpanel.js).
-- A request already stored the choices and the price. Rates and choices change later, so the same sum could not be
-- repeated. Now each request names a version, and the version keeps the product (its questions and choices) and its rates
-- as they were. One row per version, not per request. As private as the rates: the studio reads it, visitors never do.
create table if not exists public.print_rules (
  site        text not null default '' check (length(site) <= 40),
  version     text not null check (length(version) = 12),
  product     text not null check (length(product) between 1 and 60),
  data        jsonb not null check (jsonb_typeof(data) = 'object'),
  created_at  timestamptz not null default now(),
  primary key (site, version)
);
alter table public.print_rules enable row level security;
create policy "Print rules: studio reads" on public.print_rules for select to authenticated using ((select public.can('shop', 'view')));
revoke all on public.print_rules from anon, authenticated;
grant select on public.print_rules to authenticated;

/** Keeps the live rules of a product and says which version they are; null when the site has no such product. */
create or replace function public.keep_print_rules(p_site text, p_product text) returns text
language plpgsql volatile security definer set search_path = ''
as $$
declare s text := lower(left(trim(coalesce(p_site, '')), 40)); pid text := left(coalesce(p_product, ''), 60); list jsonb; pr jsonb; r jsonb; d jsonb; v text;
begin
  if pid = '' then return null; end if;
  if s = '' then select config #> '{shop,print,products}' into list from public.site_config where id = 'live';
  else select live #> '{shop,print,products}' into list from public.sites where id = s; end if;
  if jsonb_typeof(list) is distinct from 'array' then return null; end if;
  select value into pr from jsonb_array_elements(list) where value ->> 'id' = pid limit 1;
  if pr is null then return null; end if;
  select data into r from public.print_rates where site = s and product = pid;
  d := jsonb_build_object('product', pr, 'rates', r); v := left(md5(d::text), 12);
  insert into public.print_rules (site, version, product, data) values (s, v, pid, d) on conflict do nothing;
  return v;
end $$;
revoke all on function public.keep_print_rules(text, text) from public, anon, authenticated;

/** As in 0028, and each job also gets the version of the rules ('rules'). One sent by the browser is thrown away. */
create or replace function public.price_print_request() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare j jsonb; out jsonb := '[]'::jsonb; amount numeric; total numeric := 0; priced int := 0; n int := 0; cur text; lines text := ''; ar boolean := new.lang = 'ar';
begin
  if new.brief is null or jsonb_typeof(new.brief -> 'print') is distinct from 'array' then return new; end if;
  for j in select value from jsonb_array_elements(new.brief -> 'print') limit 10 loop
    if jsonb_typeof(j) <> 'object' then continue; end if;
    n := n + 1; amount := public.print_job_price(coalesce(new.site, ''), j);
    out := out || jsonb_build_array((j - 'price' - 'rules') || jsonb_build_object('price', amount, 'rules', public.keep_print_rules(new.site, j ->> 'product')));
    if amount is not null then
      priced := priced + 1; total := total + amount;
      lines := lines || E'\n' || left(regexp_replace(coalesce(j ->> 'title', ''), '\s+', ' ', 'g'), 120) || ': ' || trim_scale(amount);
    end if;
  end loop;
  new.brief := jsonb_set(new.brief, '{print}', out);
  if priced > 0 then
    if new.site is null then select config #>> '{shop,currency}' into cur from public.site_config where id = 'live';
    else select live #>> '{shop,currency}' into cur from public.sites where id = new.site; end if;
    lines := case when ar then 'السعر التقديري الذي ظهر للعميل' else 'Estimated price shown to the client' end || coalesce(' (' || nullif(trim(cur), '') || ')', '') || ':' || lines;
    if priced > 1 then lines := lines || E'\n' || case when ar then 'الإجمالي' else 'Total' end || ': ' || trim_scale(total); end if;
    if priced < n then lines := lines || E'\n' || case when ar then 'باقي المنتجات تحتاج إلى سعر منك.' else 'The other products still need a price from you.' end; end if;
    new.message := left(left(new.message, 4996 - length(lines)) || E'\n\n' || lines, 5000);
  end if;
  return new;
end $$;
revoke all on function public.price_print_request() from public, anon, authenticated;
