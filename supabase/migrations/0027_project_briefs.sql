-- Phase 2 · ChatGPT brief V02: the guided project brief form (section type `brief`, brief.js / briefsite.js).
-- A brief reaches the Inbox as a message of kind 'brief'; its answers are in the message text (readable anywhere) and
-- in `brief` (JSON: services picked, each question and answer, the occasion from "What are you planning?").
-- No file uploads (Omar's choice). submit_enquiry is the 0019 version plus 'brief' and the JSON.
alter table public.enquiries drop constraint if exists enquiries_kind_check;
alter table public.enquiries add constraint enquiries_kind_check check (kind in ('contact', 'quote', 'proposal', 'brief'));
alter table public.enquiries add column if not exists brief jsonb check (brief is null or (jsonb_typeof(brief) = 'object' and pg_column_size(brief) < 20000));

create or replace function public.submit_enquiry(p jsonb)
returns json
language plpgsql security definer set search_path = ''
as $$
declare
  hdr json := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::json;
  ip text := split_part(coalesce(hdr->>'cf-connecting-ip', hdr->>'x-forwarded-for', hdr->>'x-real-ip', ''), ',', 1);
  who text := md5('dorma-enquiry:' || coalesce(nullif(trim(ip), ''), 'unknown'));
  v_email text := lower(left(trim(coalesce(p->>'email', '')), 200));
  v_msg text := left(trim(coalesce(p->>'message', '')), 5000);
  v_name text := left(trim(coalesce(p->>'name', '')), 200);
  v_phone text := left(trim(coalesce(p->>'phone', '')), 60);
  v_slug text := lower(left(trim(coalesce(p->>'proposal', '')), 61));
  v_kind text := case when p->>'kind' in ('contact', 'quote', 'brief') then p->>'kind' else 'contact' end;
  v_brief jsonb := case when jsonb_typeof(p->'brief') = 'object' and pg_column_size(p->'brief') < 20000 then p->'brief' end;
  v_site text := lower(left(trim(coalesce(p->>'site', '')), 40));
  pr public.proposals;
begin
  -- honeypot or filled in too fast: pretend it worked
  if coalesce(p->>'website', '') <> '' or (case when p->>'elapsed' ~ '^[0-9]{1,9}$' then (p->>'elapsed')::int else 0 end) < 2500 then
    return json_build_object('ok', true);
  end if;
  if v_name = '' or (v_email = '' and v_phone = '') then
    return json_build_object('ok', false, 'code', 'missing');
  end if;
  if v_email <> '' and v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then
    return json_build_object('ok', false, 'code', 'email');
  end if;
  if (select count(*) from public.enquiries where sender = who and created_at > now() - interval '10 minutes') >= 5
     or (v_email <> '' and (select count(*) from public.enquiries where email = v_email and created_at > now() - interval '1 hour') >= 5)
     or (select count(*) from public.enquiries where created_at > now() - interval '1 day') >= 300 then
    return json_build_object('ok', false, 'code', 'busy');
  end if;
  -- a message from another site (?site=<id> or its own address) says which one; an unknown id counts as Dorma
  if v_site <> '' and not exists (select 1 from public.sites where id = v_site) then v_site := ''; end if;
  if v_slug <> '' and v_site = '' then
    select * into pr from public.proposals where slug = v_slug;
    if pr.id is not null then v_kind := 'proposal'; end if;
  end if;
  insert into public.enquiries (kind, name, email, phone, company, service, quantity, deadline, message, lang, page,
                                proposal_id, proposal_slug, client, sender, site, brief)
  values (v_kind, v_name, v_email, v_phone,
          left(trim(coalesce(p->>'company', '')), 200), left(trim(coalesce(p->>'service', '')), 300),
          left(trim(coalesce(p->>'quantity', '')), 100), left(trim(coalesce(p->>'deadline', '')), 40), v_msg,
          case when p->>'lang' in ('en', 'ar') then p->>'lang' end, left(coalesce(p->>'page', ''), 300),
          pr.id, case when pr.id is not null then pr.slug else '' end,
          case when pr.id is not null then coalesce(nullif(pr.data #>> '{client,name,en}', ''), pr.data #>> '{client,name,ar}', '') else '' end,
          who, nullif(v_site, ''), case when v_kind = 'brief' then v_brief end);
  -- keep the newest 5000 messages
  delete from public.enquiries where id in (select id from public.enquiries order by created_at desc offset 5000);
  return json_build_object('ok', true);
end $$;
revoke all on function public.submit_enquiry(jsonb) from public;
grant execute on function public.submit_enquiry(jsonb) to anon, authenticated;
