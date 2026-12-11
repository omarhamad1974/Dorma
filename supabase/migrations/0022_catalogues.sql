-- Dorma: tailored catalogues (studio → Pages and content → Catalogues).
--
-- A catalogue is a named choice of products kept in the site settings (key "catalogues", team area "shop", like the
-- products). It goes on a page as a Shop section, or to a client as a presentation of kind "catalogue": the
-- presentation keeps a copy of the catalogue's products in proposals.data -> 'catalogue' -> 'snap', so it works
-- before Publish and the client sees what was sent.
--
-- The client ticks products, sets quantities and sends the selection. It arrives as a wish list (0013) marked with
-- the presentation, the catalogue and the team member it is for. The lines are checked against the presentation's
-- copy, never taken from the browser: names, prices and minimum orders come from that copy. Visitors still can't
-- read or list wish lists.

-- ---------- "catalogues" is part of the shop area ----------
create or replace function public.dorma_key_area(k text) returns text
language sql immutable set search_path = ''
as $$ select case
  when k = 'pages' then 'pages'
  when k in ('modals','flows','icons','blocks') then 'blocks'
  when k = 'posts' then 'blog'
  when k in ('products','shop','catalogues') then 'shop'
  when k in ('media','categories','uploads','libIgnore','catMoved','stock','mockups') then 'library'
  when k = 'ai' then 'ai'
  when k = 'proposalKit' then 'proposals'
  when k = 'rfqKit' then 'rfq'
  when k = 'adCarousels' then 'social'
  when k in ('backups','health') then 'care'
  else 'design' end $$;

-- ---------- where a wish list came from ----------
alter table public.wishlists add column if not exists proposal_id uuid references public.proposals (id) on delete set null;
alter table public.wishlists add column if not exists catalogue text not null default '' check (length(catalogue) <= 80);
alter table public.wishlists add column if not exists assigned_to uuid;
create index if not exists wishlists_by_proposal on public.wishlists (proposal_id);
create index if not exists wishlists_by_assignee on public.wishlists (assigned_to);

-- ---------- lines checked against a list of products (a presentation's copy) ----------
create or replace function public.wishlist_pick(p_items jsonb, prods jsonb) returns jsonb
language plpgsql immutable security definer set search_path = ''
as $$
declare out jsonb := '[]'::jsonb; it jsonb; pr jsonb; pid text; q numeric; moq int; seen text[] := '{}'; i int; n int := 0;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or prods is null or jsonb_typeof(prods) <> 'array' then return out; end if;
  for it in select value from jsonb_array_elements(p_items) limit 300 loop
    if jsonb_typeof(it) <> 'object' then continue; end if;
    pid := left(coalesce(it ->> 'id', ''), 40);
    if pid = '' then continue; end if;
    select value into pr from jsonb_array_elements(prods) where jsonb_typeof(value) = 'object' and value ->> 'id' = pid limit 1;
    if pr is null then continue; end if;
    moq := greatest(1, least(1000000, case when coalesce(pr ->> 'moq', '') ~ '^[0-9]{1,7}$' then (pr ->> 'moq')::int else 1 end));
    q := case when coalesce(it ->> 'qty', '') ~ '^[0-9]{1,9}(\.[0-9]+)?$' then round((it ->> 'qty')::numeric) else moq end;
    q := greatest(moq, least(1000000, q));
    if pid = any(seen) then
      select ord - 1 into i from jsonb_array_elements(out) with ordinality as e(value, ord) where value ->> 'id' = pid limit 1;
      out := jsonb_set(out, array[i::text, 'qty'], to_jsonb(least(1000000, (out -> i ->> 'qty')::numeric + q)));
      continue;
    end if;
    n := n + 1; if n > 100 then exit; end if;
    seen := seen || pid;
    out := out || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
      'id', pid, 'qty', q, 'moq', moq,
      'title', pr -> 'title', 'type', pr ->> 'type', 'unit', pr -> 'unit', 'sku', nullif(pr ->> 'sku', ''),
      'priceFrom', case when coalesce((pr ->> 'hidePrice')::boolean, false) then null else pr -> 'priceFrom' end,
      'priceTo', case when coalesce((pr ->> 'hidePrice')::boolean, false) then null else pr -> 'priceTo' end,
      'priceNote', pr -> 'priceNote', 'media', pr -> 'media' -> 0)));
  end loop;
  return out;
end $$;
revoke all on function public.wishlist_pick(jsonb, jsonb) from public, anon, authenticated;

-- ---------- sending: as before, plus p.for = a catalogue presentation's code ----------
create or replace function public.wishlist_send(p jsonb) returns json
language plpgsql security definer set search_path = ''
as $$
declare
  hdr json := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::json;
  ip text := split_part(coalesce(hdr->>'cf-connecting-ip', hdr->>'x-forwarded-for', hdr->>'x-real-ip', ''), ',', 1);
  who text := md5('dorma-wish:' || coalesce(nullif(trim(ip), ''), 'unknown'));
  a public.client_accounts; c public.clients; pr public.proposals; lines jsonb; new_id uuid;
  v_name text := left(trim(coalesce(p->>'name', '')), 200);
  v_email text := lower(left(trim(coalesce(p->>'email', '')), 200));
  v_phone text := left(trim(coalesce(p->>'phone', '')), 60);
  v_company text := left(trim(coalesce(p->>'company', '')), 200);
  v_note text := left(trim(coalesce(p->>'note', '')), 2000);
  v_lang text := case when p->>'lang' in ('en', 'ar') then p->>'lang' end;
  v_page text := left(coalesce(p->>'page', ''), 300);
  v_site text := nullif(left(trim(coalesce(p->>'site', '')), 60), '');
  v_for text := lower(left(trim(coalesce(p->>'for', '')), 80));
  v_cat text := ''; v_to uuid; v_client uuid;
begin
  if p is null or jsonb_typeof(p) <> 'object' then return json_build_object('ok', false, 'code', 'missing'); end if;
  if coalesce(p->>'token', '') <> '' then a := public.client_session_account(p->>'token'); end if;
  if v_for <> '' then
    -- a catalogue presentation: live, not expired, its own client's sign-in when it is sign-in only
    select * into pr from public.proposals where slug = v_for;
    if pr.id is null or pr.status <> 'live' or (pr.expires_on is not null and pr.expires_on < (now() at time zone 'utc')::date)
       or jsonb_typeof(pr.data -> 'catalogue' -> 'snap' -> 'products') is distinct from 'array' then
      return json_build_object('ok', false, 'code', 'off');
    end if;
    if a.id is not null and a.client_id is distinct from pr.client_id then a := null; end if;
    if pr.access = 'account' and a.id is null then return json_build_object('ok', false, 'code', 'signin'); end if;
    if a.id is null and coalesce((pr.data -> 'catalogue' ->> 'guests')::boolean, true) = false then return json_build_object('ok', false, 'code', 'signin'); end if;
    v_cat := left(coalesce(pr.data -> 'catalogue' ->> 'id', ''), 80);
    if coalesce(pr.data -> 'catalogue' ->> 'to', '') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      v_to := (pr.data -> 'catalogue' ->> 'to')::uuid;
    end if;
    v_client := pr.client_id;
  end if;
  if a.id is null then
    if coalesce(p->>'website', '') <> '' or (case when p->>'elapsed' ~ '^[0-9]{1,9}$' then (p->>'elapsed')::int else 0 end) < 2500 then
      return json_build_object('ok', true);
    end if;
    -- the presentation already says who the client is: a name is enough
    if v_name = '' or (pr.id is null and v_email = '' and v_phone = '') then return json_build_object('ok', false, 'code', 'missing'); end if;
    if v_email <> '' and v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then return json_build_object('ok', false, 'code', 'email'); end if;
  end if;
  if pr.id is not null then lines := public.wishlist_pick(p -> 'items', pr.data -> 'catalogue' -> 'snap' -> 'products');
  else lines := public.wishlist_lines(p -> 'items', v_site); end if;
  if jsonb_array_length(lines) = 0 then return json_build_object('ok', false, 'code', 'empty'); end if;
  if (select count(*) from public.wishlists where sender = who and created_at > now() - interval '10 minutes' and status <> 'draft') >= 5
     or (v_email <> '' and (select count(*) from public.wishlists where email = v_email and created_at > now() - interval '1 hour') >= 5)
     or (a.id is not null and (select count(*) from public.wishlists where account_id = a.id and sent_at > now() - interval '1 hour') >= 10)
     or (pr.id is not null and (select count(*) from public.wishlists where proposal_id = pr.id and created_at > now() - interval '1 hour') >= 20)
     or (select count(*) from public.wishlists where created_at > now() - interval '1 day') >= 300 then
    return json_build_object('ok', false, 'code', 'busy');
  end if;
  if a.id is not null then
    select * into c from public.clients where id = a.client_id;
    if v_name = '' then v_name := left(coalesce(c.name, ''), 200); end if;
    v_client := a.client_id;
    if pr.id is null then
      -- the site's wish list: the draft kept while choosing becomes the sent list
      update public.wishlists set status = 'new', sent_at = now(), items = lines, note = v_note, name = v_name,
          email = v_email, phone = v_phone, company = v_company, lang = v_lang, page = v_page, sender = who, site = v_site
        where account_id = a.id and status = 'draft' returning id into new_id;
    end if;
  end if;
  if pr.id is not null and v_company = '' then
    select left(coalesce(name, ''), 200) into v_company from public.clients where id = pr.client_id;
    v_company := coalesce(v_company, '');
  end if;
  if new_id is null then
    insert into public.wishlists (status, sent_at, client_id, account_id, name, email, phone, company, note, items, lang, page, sender, site, proposal_id, catalogue, assigned_to)
      values ('new', now(), v_client, a.id, v_name, v_email, v_phone, v_company, v_note, lines, v_lang, v_page, who, v_site, pr.id, v_cat, v_to)
      returning id into new_id;
  end if;
  -- keep the newest 5000 lists
  delete from public.wishlists where id in (select id from public.wishlists order by created_at desc offset 5000);
  return json_build_object('ok', true, 'lines', jsonb_array_length(lines), 'signed_in', a.id is not null);
end $$;
revoke all on function public.wishlist_send(jsonb) from public;
grant execute on function public.wishlist_send(jsonb) to anon, authenticated;

-- ---------- team members a catalogue's selections can go to ----------
create or replace function public.team_people() returns json
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not (public.can('proposals', 'edit') or public.can('clients', 'view')) then raise exception 'not allowed: proposals' using errcode = '42501'; end if;
  return (select coalesce(json_agg(json_build_object('user_id', e.user_id, 'name', e.name, 'email', e.email, 'role', e.role,
            'role_name', coalesce(r.name, e.role)) order by lower(coalesce(nullif(e.name, ''), e.email))), '[]'::json)
          from public.editors e left join public.studio_roles r on r.id = e.role where not e.disabled and e.role <> 'pricing');
end $$;
revoke all on function public.team_people() from public, anon;
grant execute on function public.team_people() to authenticated;
