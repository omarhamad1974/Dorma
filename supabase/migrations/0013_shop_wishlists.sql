-- Dorma: shop products and visitors' wish lists (studio → Content → Shop, studio → Clients → Wish lists).
--
-- Products, product types and the shop settings live in the site settings (keys "products" and "shop"), so they go
-- live with Publish like everything else on the site. They belong to a new team area "shop".
--
-- wishlists: one row per wish list. A visitor picks products and quantities on the site and sends the list:
--   - a signed-in client (client sign-ins, 0011) keeps one list "draft" in the database while choosing, then sends it;
--     the list belongs to that client;
--   - anyone else sends it with a name and an email or phone, like the site forms (same anti-spam rules).
-- Visitors can never read, list or change wish lists. They reach them only through the functions below, which keep
-- only products that are live on the published site (not hidden, not sample) and never take a price or a name from
-- the browser: every line is copied from the published product. The studio reads them with the "clients" area.

-- ---------- the "shop" area ----------
create or replace function public.dorma_areas() returns text[]
language sql immutable set search_path = ''
as $$ select array['words','pages','blocks','blog','shop','design','library','proposals','clients','social','inbox','ai','care'] $$;

create or replace function public.dorma_key_area(k text) returns text
language sql immutable set search_path = ''
as $$ select case
  when k = 'pages' then 'pages'
  when k in ('modals','flows','icons','blocks') then 'blocks'
  when k = 'posts' then 'blog'
  when k in ('products','shop') then 'shop'
  when k in ('media','categories','uploads','libIgnore','catMoved','stock') then 'library'
  when k = 'ai' then 'ai'
  when k = 'proposalKit' then 'proposals'
  when k in ('backups','health') then 'care'
  else 'design' end $$;

-- ---------- wish lists ----------
create table if not exists public.wishlists (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  sent_at     timestamptz,
  status      text not null default 'new' check (status in ('draft', 'new', 'seen', 'quoted', 'closed')),
  client_id   uuid references public.clients (id) on delete set null,
  account_id  uuid references public.client_accounts (id) on delete set null,
  name        text not null default '' check (length(name) <= 200),
  email       text not null default '' check (length(email) <= 200),
  phone       text not null default '' check (length(phone) <= 60),
  company     text not null default '' check (length(company) <= 200),
  note        text not null default '' check (length(note) <= 2000),
  items       jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array' and pg_column_size(items) < 120000),
  lang        text check (lang in ('en', 'ar')),
  page        text not null default '' check (length(page) <= 300),
  staff_note  text not null default '' check (length(staff_note) <= 5000),
  sender      text not null default ''   -- a one-way hash of the sender's connection, only for rate limits
);
create index if not exists wishlists_by_time on public.wishlists (coalesce(sent_at, updated_at) desc);
create index if not exists wishlists_by_client on public.wishlists (client_id);
create index if not exists wishlists_by_sender on public.wishlists (sender, created_at desc);
-- one list in progress per client sign-in
create unique index if not exists wishlists_one_draft on public.wishlists (account_id) where status = 'draft';

alter table public.wishlists enable row level security;
create policy "Wish lists: read" on public.wishlists for select to authenticated using ((select public.can('clients', 'view')));
create policy "Wish lists: update" on public.wishlists for update to authenticated
  using ((select public.can('clients', 'edit'))) with check ((select public.can('clients', 'edit')));
create policy "Wish lists: remove" on public.wishlists for delete to authenticated using ((select public.can('clients', 'edit')));
revoke all on public.wishlists from anon, authenticated;
grant select, delete on public.wishlists to authenticated;
grant update (status, staff_note, client_id) on public.wishlists to authenticated;

create or replace function public.wishlists_touch() returns trigger
language plpgsql set search_path = ''
as $$ begin new.updated_at := now(); return new; end $$;
drop trigger if exists wishlists_touch on public.wishlists;
create trigger wishlists_touch before update on public.wishlists for each row execute function public.wishlists_touch();

-- ---------- helpers ----------
-- The lines of a wish list, checked against the published products: unknown, hidden and sample products are
-- dropped, the same product twice becomes one line, each quantity is a whole number between the product's minimum
-- order (MOQ, at least 1) and 1,000,000, and at most 100 lines are kept. Name, type, unit, MOQ and price come from
-- the published product, never from the browser.
create or replace function public.wishlist_lines(p_items jsonb) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare prods jsonb; out jsonb := '[]'::jsonb; it jsonb; pr jsonb; pid text; q numeric; moq int; seen text[] := '{}'; i int; n int := 0;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' then return out; end if;
  select config -> 'products' into prods from public.site_config where id = 'live';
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
revoke all on function public.wishlist_lines(jsonb) from public, anon, authenticated;

-- ---------- visitors ----------
-- The signed-in client's list in progress, and their last 10 sent lists with how far Dorma got with each.
create or replace function public.wishlist_get(p_token text) returns json
language plpgsql security definer set search_path = ''
as $$
declare a public.client_accounts; d public.wishlists;
begin
  a := public.client_session_account(p_token);
  if a.id is null then return json_build_object('ok', false, 'code', 'signin'); end if;
  select * into d from public.wishlists where account_id = a.id and status = 'draft';
  return json_build_object('ok', true,
    'items', coalesce(d.items, '[]'::jsonb), 'note', coalesce(d.note, ''),
    'sent', coalesce((select json_agg(json_build_object('id', w.id, 'sent_at', w.sent_at, 'status', w.status,
        'lines', jsonb_array_length(w.items)) order by w.sent_at desc)
      from (select * from public.wishlists where client_id = a.client_id and status <> 'draft' and sent_at is not null
            order by sent_at desc limit 10) w), '[]'::json));
end $$;
revoke all on function public.wishlist_get(text) from public;
grant execute on function public.wishlist_get(text) to anon, authenticated;

-- Keeps the signed-in client's list in progress (an empty list removes it), so it waits for them on any device
-- and the studio can see what they are choosing.
create or replace function public.wishlist_save(p_token text, p_items jsonb, p_note text default '') returns json
language plpgsql security definer set search_path = ''
as $$
declare a public.client_accounts; lines jsonb;
begin
  a := public.client_session_account(p_token);
  if a.id is null then return json_build_object('ok', false, 'code', 'signin'); end if;
  lines := public.wishlist_lines(p_items);
  if jsonb_array_length(lines) = 0 then
    delete from public.wishlists where account_id = a.id and status = 'draft';
    return json_build_object('ok', true, 'items', lines);
  end if;
  insert into public.wishlists (status, client_id, account_id, name, items, note)
    select 'draft', a.client_id, a.id, c.name, lines, left(trim(coalesce(p_note, '')), 2000) from public.clients c where c.id = a.client_id
  on conflict (account_id) where status = 'draft'
    do update set items = excluded.items, note = excluded.note, client_id = excluded.client_id;
  return json_build_object('ok', true, 'items', lines);
end $$;
revoke all on function public.wishlist_save(text, jsonb, text) from public;
grant execute on function public.wishlist_save(text, jsonb, text) to anon, authenticated;

-- Sends a wish list to Dorma. With a valid client sign-in (p.token) it goes to that client; otherwise it needs a
-- name and an email or phone. Bots get {ok:true} and nothing is saved (hidden field, filled in under 2.5 seconds).
-- Codes: missing | email | empty | busy.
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
  lines := public.wishlist_lines(p -> 'items');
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
        email = v_email, phone = v_phone, company = v_company, lang = v_lang, page = v_page, sender = who
      where account_id = a.id and status = 'draft' returning id into new_id;
  end if;
  if new_id is null then
    insert into public.wishlists (status, sent_at, client_id, account_id, name, email, phone, company, note, items, lang, page, sender)
      values ('new', now(), a.client_id, a.id, v_name, v_email, v_phone, v_company, v_note, lines, v_lang, v_page, who)
      returning id into new_id;
  end if;
  -- keep the newest 5000 lists
  delete from public.wishlists where id in (select id from public.wishlists order by created_at desc offset 5000);
  return json_build_object('ok', true, 'lines', jsonb_array_length(lines), 'signed_in', a.id is not null);
end $$;
revoke all on function public.wishlist_send(jsonb) from public;
grant execute on function public.wishlist_send(jsonb) to anon, authenticated;

-- ---------- studio badges: new wish lists ----------
create or replace function public.studio_badges()
returns json
language sql stable security invoker set search_path = ''
as $$
  select json_build_object(
    'unread', (select count(*) from public.enquiries where status = 'new'),
    'new_opens', (select count(*) from public.proposal_opens where not seen),
    'requests', (select count(*) from public.change_log where kind = 'request' and not done and (select public.is_owner())),
    'wishes', (select count(*) from public.wishlists where status = 'new'))
$$;
revoke all on function public.studio_badges() from public, anon;
grant execute on function public.studio_badges() to authenticated;
