-- Wish lists on other sites: a list sent from another site (?site=<id> or its own address <Dorma>/site/<id>/)
-- was checked against Dorma's own published products, so every line was dropped and the visitor saw
-- "These products are no longer available". Now each list is checked against the products of the site it was sent
-- from, and remembers that site (wishlists.site, empty = Dorma) so the studio can show where it came from.
alter table public.wishlists add column if not exists site text;

drop function if exists public.wishlist_lines(jsonb);
create or replace function public.wishlist_lines(p_items jsonb, p_site text default null) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare prods jsonb; out jsonb := '[]'::jsonb; it jsonb; pr jsonb; pid text; q numeric; moq int; seen text[] := '{}'; i int; n int := 0;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' then return out; end if;
  if coalesce(p_site, '') = '' then
    select config -> 'products' into prods from public.site_config where id = 'live';
  else
    -- another site (?site=<id> or its own address): its own published products
    select live -> 'products' into prods from public.sites where id = left(p_site, 60) and live is not null;
  end if;
  if prods is null or jsonb_typeof(prods) <> 'array' then return out; end if;
  for it in select value from jsonb_array_elements(p_items) limit 300 loop
    if jsonb_typeof(it) <> 'object' then continue; end if;
    pid := left(coalesce(it ->> 'id', ''), 40);
    if pid = '' then continue; end if;
    select value into pr from jsonb_array_elements(prods) where value ->> 'id' = pid
      and coalesce((value ->> 'hidden')::boolean, false) = false and coalesce((value ->> 'sample')::boolean, false) = false limit 1;
    if pr is null then continue; end if;
    moq := greatest(1, least(1000000, case when coalesce(pr ->> 'moq', '') ~ '^[0-9]{1,7}$' then (pr ->> 'moq')::int else 1 end));
    q := case when coalesce(it ->> 'qty', '') ~ '^[0-9]{1,9}(\.[0-9]+)?$' then round((it ->> 'qty')::numeric) else moq end;
    q := greatest(moq, least(1000000, q));
    if pid = any(seen) then
      -- the same product again: add the quantities
      select ord - 1 into i from jsonb_array_elements(out) with ordinality as e(value, ord) where value ->> 'id' = pid limit 1;
      out := jsonb_set(out, array[i::text, 'qty'], to_jsonb(least(1000000, (out -> i ->> 'qty')::numeric + q)));
      continue;
    end if;
    n := n + 1; if n > 100 then exit; end if;
    seen := seen || pid;
    out := out || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
      'id', pid, 'qty', q, 'moq', moq,
      'title', pr -> 'title', 'type', pr ->> 'type', 'unit', pr -> 'unit', 'sku', nullif(pr ->> 'sku', ''),
      'priceFrom', pr -> 'priceFrom', 'priceTo', pr -> 'priceTo', 'priceNote', pr -> 'priceNote',
      'media', pr -> 'media' -> 0)));
  end loop;
  return out;
end $$;
revoke all on function public.wishlist_lines(jsonb, text) from public, anon, authenticated;

drop function if exists public.wishlist_save(text, jsonb, text);
create or replace function public.wishlist_save(p_token text, p_items jsonb, p_note text default '', p_site text default null) returns json
language plpgsql security definer set search_path = ''
as $$
declare a public.client_accounts; lines jsonb; v_site text := nullif(left(trim(coalesce(p_site, '')), 60), '');
begin
  a := public.client_session_account(p_token);
  if a.id is null then return json_build_object('ok', false, 'code', 'signin'); end if;
  lines := public.wishlist_lines(p_items, p_site);
  if jsonb_array_length(lines) = 0 then
    delete from public.wishlists where account_id = a.id and status = 'draft';
    return json_build_object('ok', true, 'items', lines);
  end if;
  insert into public.wishlists (status, client_id, account_id, name, items, note, site)
    select 'draft', a.client_id, a.id, c.name, lines, left(trim(coalesce(p_note, '')), 2000), v_site from public.clients c where c.id = a.client_id
  on conflict (account_id) where status = 'draft'
    do update set items = excluded.items, note = excluded.note, client_id = excluded.client_id, site = excluded.site;
  return json_build_object('ok', true, 'items', lines);
end $$;
revoke all on function public.wishlist_save(text, jsonb, text, text) from public;
grant execute on function public.wishlist_save(text, jsonb, text, text) to anon, authenticated;

create or replace function public.wishlist_send(p jsonb) returns json
language plpgsql security definer set search_path = ''
as $$
declare
  hdr json := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::json;
  ip text := split_part(coalesce(hdr->>'cf-connecting-ip', hdr->>'x-forwarded-for', hdr->>'x-real-ip', ''), ',', 1);
  who text := md5('dorma-wish:' || coalesce(nullif(trim(ip), ''), 'unknown'));
  a public.client_accounts; c public.clients; lines jsonb; new_id uuid;
  v_name text := left(trim(coalesce(p->>'name', '')), 200);
  v_email text := lower(left(trim(coalesce(p->>'email', '')), 200));
  v_phone text := left(trim(coalesce(p->>'phone', '')), 60);
  v_company text := left(trim(coalesce(p->>'company', '')), 200);
  v_note text := left(trim(coalesce(p->>'note', '')), 2000);
  v_lang text := case when p->>'lang' in ('en', 'ar') then p->>'lang' end;
  v_page text := left(coalesce(p->>'page', ''), 300);
  v_site text := nullif(left(trim(coalesce(p->>'site', '')), 60), '');
begin
  if p is null or jsonb_typeof(p) <> 'object' then return json_build_object('ok', false, 'code', 'missing'); end if;
  if coalesce(p->>'token', '') <> '' then a := public.client_session_account(p->>'token'); end if;
  if a.id is null then
    if coalesce(p->>'website', '') <> '' or (case when p->>'elapsed' ~ '^[0-9]{1,9}$' then (p->>'elapsed')::int else 0 end) < 2500 then
      return json_build_object('ok', true);
    end if;
    if v_name = '' or (v_email = '' and v_phone = '') then return json_build_object('ok', false, 'code', 'missing'); end if;
    if v_email <> '' and v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then return json_build_object('ok', false, 'code', 'email'); end if;
  end if;
  lines := public.wishlist_lines(p -> 'items', v_site);
  if jsonb_array_length(lines) = 0 then return json_build_object('ok', false, 'code', 'empty'); end if;
  if (select count(*) from public.wishlists where sender = who and created_at > now() - interval '10 minutes' and status <> 'draft') >= 5
     or (v_email <> '' and (select count(*) from public.wishlists where email = v_email and created_at > now() - interval '1 hour') >= 5)
     or (a.id is not null and (select count(*) from public.wishlists where account_id = a.id and sent_at > now() - interval '1 hour') >= 10)
     or (select count(*) from public.wishlists where created_at > now() - interval '1 day') >= 300 then
    return json_build_object('ok', false, 'code', 'busy');
  end if;
  if a.id is not null then
    select * into c from public.clients where id = a.client_id;
    if v_name = '' then v_name := left(coalesce(c.name, ''), 200); end if;
    update public.wishlists set status = 'new', sent_at = now(), items = lines, note = v_note, name = v_name,
        email = v_email, phone = v_phone, company = v_company, lang = v_lang, page = v_page, sender = who, site = v_site
      where account_id = a.id and status = 'draft' returning id into new_id;
  end if;
  if new_id is null then
    insert into public.wishlists (status, sent_at, client_id, account_id, name, email, phone, company, note, items, lang, page, sender, site)
      values ('new', now(), a.client_id, a.id, v_name, v_email, v_phone, v_company, v_note, lines, v_lang, v_page, who, v_site)
      returning id into new_id;
  end if;
  -- keep the newest 5000 lists
  delete from public.wishlists where id in (select id from public.wishlists order by created_at desc offset 5000);
  return json_build_object('ok', true, 'lines', jsonb_array_length(lines), 'signed_in', a.id is not null);
end $$;
revoke all on function public.wishlist_send(jsonb) from public;
grant execute on function public.wishlist_send(jsonb) to anon, authenticated;
