-- Print order forms with an instant estimate (printforms.js, printformsite.js, printformspanel.js).
-- The products, their choices and quantities are part of the site settings (config -> shop -> print) and go live with
-- Publish. Their RATES are not: the settings are public, so rates live here, one row per product, and visitors only
-- ever get the price of the one job they ask about.
create table if not exists public.print_rates (
  site        text not null default '' check (length(site) <= 40),
  product     text not null check (length(product) between 1 and 60),
  data        jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 200000),
  updated_at  timestamptz not null default now(),
  primary key (site, product)
);
alter table public.print_rates enable row level security;
create policy "Print rates: studio reads" on public.print_rates for select to authenticated using ((select public.can('shop', 'view')));
create policy "Print rates: add" on public.print_rates for insert to authenticated with check ((select public.can('shop', 'edit')));
create policy "Print rates: change" on public.print_rates for update to authenticated using ((select public.can('shop', 'edit'))) with check ((select public.can('shop', 'edit')));
create policy "Print rates: remove" on public.print_rates for delete to authenticated using ((select public.can('shop', 'edit')));
revoke all on public.print_rates from anon, authenticated;
grant select, insert, update, delete on public.print_rates to authenticated;

/** A plain number of 0 or more from JSON, else null. */
create or replace function public.print_num(v jsonb) returns numeric
language sql immutable set search_path = ''
as $$ select case when (v #>> '{}') ~ '^[0-9]{1,10}(\.[0-9]{1,6})?$' then (v #>> '{}')::numeric end $$;
revoke all on function public.print_num(jsonb) from public, anon, authenticated;

/**
 * The price of one job, or null when anything in it has no rate. Same rules as jobPrice() in printforms.js.
 * p_product = the product as published (its questions and quantities), p_rates = its private rates.
 */
create or replace function public.print_price(p_product jsonb, p_rates jsonb, p_qty jsonb, p_picks jsonb) returns numeric
language plpgsql immutable set search_path = ''
as $$
declare q numeric := public.print_num(p_qty); total numeric; k text := ''; g jsonb; gid text; kind text; v jsonb; o text; e numeric; f numeric; n int; by_ids text[];
begin
  if q is null or q < 1 or q <> trunc(q) or q > 10000000 or jsonb_typeof(p_picks) is distinct from 'object' or jsonb_typeof(p_product -> 'groups') is distinct from 'array'
     or jsonb_typeof(p_rates -> 'by') is distinct from 'array' then return null; end if;
  select array_agg(value order by ord) into by_ids from jsonb_array_elements_text(p_rates -> 'by') with ordinality as b(value, ord);
  if by_ids is null or array_length(by_ids, 1) > 2 then return null; end if;
  for n in 1 .. array_length(by_ids, 1) loop
    v := p_picks -> by_ids[n];
    if jsonb_typeof(v) is distinct from 'array' or jsonb_array_length(v) <> 1 or v ->> 0 = '_ask' then return null; end if;
    if not exists (select 1 from jsonb_array_elements(p_product -> 'groups') x where x ->> 'id' = by_ids[n] and coalesce(x ->> 'hidden', 'false') <> 'true') then return null; end if;
    k := k || case when n > 1 then '|' else '' end || (v ->> 0);
  end loop;
  total := public.print_num(p_rates -> 'table' -> k -> (q::bigint)::text);
  if total is null then return null; end if;
  -- an answer to a question that isn't on the form has no rate
  if exists (select 1 from jsonb_object_keys(p_picks) pk where not exists (select 1 from jsonb_array_elements(p_product -> 'groups') x where x ->> 'id' = pk)) then return null; end if;
  for g in select value from jsonb_array_elements(p_product -> 'groups') loop
    gid := g ->> 'id'; kind := g ->> 'kind'; v := p_picks -> gid;
    if coalesce(g ->> 'hidden', 'false') = 'true' or gid = any (by_ids) then continue; end if;
    if v is null or v = 'null'::jsonb or v = '[]'::jsonb or trim(coalesce(v #>> '{}', '')) = '' then
      -- a question that must be answered; one whose choices are all hidden isn't on the form
      if coalesce(g ->> 'required', 'false') = 'true' and (kind in ('number', 'text')
        or exists (select 1 from jsonb_array_elements(case when jsonb_typeof(g -> 'options') = 'array' then g -> 'options' else '[]'::jsonb end) x where coalesce(x ->> 'hidden', 'false') <> 'true')) then return null; end if;
      continue;
    end if;
    if kind = 'number' then
      e := public.print_num(p_rates -> 'num' -> gid -> 'each'); f := public.print_num(v);
      if e is null or f is null then return null; end if;
      total := total + e * f * q; continue;
    end if;
    if kind not in ('one', 'many') or jsonb_typeof(v) <> 'array' or jsonb_array_length(v) > 40 or (kind = 'one' and jsonb_array_length(v) > 1) then return null; end if;
    for o in select distinct value from jsonb_array_elements_text(v) loop
      e := public.print_num(p_rates -> 'add' -> gid -> o -> 'each'); f := public.print_num(p_rates -> 'add' -> gid -> o -> 'flat');
      if e is null and f is null then return null; end if;
      total := total + coalesce(e, 0) * q + coalesce(f, 0);
    end loop;
  end loop;
  return round(total, 2);
end $$;
revoke all on function public.print_price(jsonb, jsonb, jsonb, jsonb) from public, anon, authenticated;

/** The price of a job on a site's published (or, for the studio's preview, draft) product. Null unless its instant price is on. */
create or replace function public.print_job_price(p_site text, p_job jsonb, p_draft boolean default false) returns numeric
language plpgsql stable security definer set search_path = ''
as $$
declare s text := lower(left(trim(coalesce(p_site, '')), 40)); pid text := left(coalesce(p_job ->> 'product', ''), 60); list jsonb; pr jsonb; r jsonb;
begin
  if pid = '' then return null; end if;
  select data into r from public.print_rates where site = s and product = pid; -- the cheap check first
  if r is null then return null; end if;
  if s = '' then select config #> '{shop,print,products}' into list from public.site_config where id = case when p_draft then 'draft' else 'live' end;
  elsif p_draft then select draft #> '{shop,print,products}' into list from public.sites where id = s;
  else select live #> '{shop,print,products}' into list from public.sites where id = s; end if;
  if jsonb_typeof(list) is distinct from 'array' then return null; end if;
  select value into pr from jsonb_array_elements(list) where value ->> 'id' = pid limit 1;
  if pr is null or coalesce(pr ->> 'hidden', 'false') = 'true' or coalesce(pr ->> 'instant', 'false') <> 'true' then return null; end if;
  return public.print_price(pr, r, p_job -> 'qty', p_job -> 'picks');
end $$;
revoke all on function public.print_job_price(text, jsonb, boolean) from public, anon, authenticated;

/** What the form asks while the visitor ticks: {ok, price} (price null = "We'll send you a price"). */
create or replace function public.print_quote(p jsonb) returns json
language plpgsql stable security definer set search_path = ''
as $$
begin
  if p is null or jsonb_typeof(p) <> 'object' or pg_column_size(p) > 8000 then return json_build_object('ok', false); end if;
  return json_build_object('ok', true, 'price', public.print_job_price(p ->> 'site', p, coalesce(p ->> 'draft', '') = 'true' and public.can('shop', 'view')));
end $$;
revoke all on function public.print_quote(jsonb) from public;
grant execute on function public.print_quote(jsonb) to anon, authenticated;

/** A print request keeps the prices the database works out itself; a price sent by the browser is thrown away. */
create or replace function public.price_print_request() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare j jsonb; out jsonb := '[]'::jsonb; amount numeric; total numeric := 0; priced int := 0; n int := 0; cur text; lines text := ''; ar boolean := new.lang = 'ar';
begin
  if new.brief is null or jsonb_typeof(new.brief -> 'print') is distinct from 'array' then return new; end if;
  for j in select value from jsonb_array_elements(new.brief -> 'print') limit 10 loop
    if jsonb_typeof(j) <> 'object' then continue; end if;
    n := n + 1; amount := public.print_job_price(coalesce(new.site, ''), j);
    out := out || jsonb_build_array((j - 'price') || jsonb_build_object('price', amount));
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
drop trigger if exists enquiries_print_price on public.enquiries;
create trigger enquiries_print_price before insert on public.enquiries for each row execute function public.price_print_request();
