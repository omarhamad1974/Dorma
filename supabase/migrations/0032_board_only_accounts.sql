-- Accounts for the team board (طبق اليوم, Dish of the Day) and temporary guests.
-- 1. Board-only. A role with the board and nothing else reaches only the board:
-- not the site draft, its versions, the other sites, the Library, the roles, price requests or any other list.
--    Files they add stay on the task. Adding one to the Library is a choice, made per file (dish_to_library); the studio
--    of someone with Library rights then files it there, hidden until approved. Mirrors: boardOnlyPerms in src/studio/roles.js.
-- 2. Guest (role "guest", always with an end date). A guest sees one page: pick a category and add images or links.
--    No table can be read or changed with a guest's sign-in; everything goes through "dish-drop".

alter table public.editors add column if not exists expires_at timestamptz; -- only guests have one
insert into public.studio_roles (id, name, note, perms, builtin) values
  ('guest', 'Guest (adds files only)', 'A temporary sign-in that can only add images or links to a category. Ends on its date.', '{}'::jsonb, true)
on conflict (id) do nothing;
/** A guest always has an end date, at most a year away; nobody else has one. */
create or replace function public.editors_expiry() returns trigger
language plpgsql set search_path = ''
as $$ begin
  new.expires_at := case when new.role = 'guest' then least(coalesce(new.expires_at, now() + interval '14 days'), now() + interval '1 year') end;
  return new;
end $$;
drop trigger if exists editors_expiry on public.editors;
create trigger editors_expiry before insert or update on public.editors for each row execute function public.editors_expiry();

/** True when these levels hold the team board and no other area. */
create or replace function public.board_only_perms(p jsonb) returns boolean
language sql immutable set search_path = ''
as $$ select coalesce(p ->> 'dish', 'none') <> 'none'
  and not exists (select 1 from jsonb_each_text(coalesce(p, '{}'::jsonb)) x where x.key <> 'dish' and coalesce(x.value, 'none') <> 'none') $$;
revoke all on function public.board_only_perms(jsonb) from public, anon, authenticated;

/** The signed-in account may use the board and nothing else. */
create or replace function public.is_board_only() returns boolean
language sql stable security definer set search_path = ''
as $$ select coalesce(public.board_only_perms(public.my_perms()), false) $$;
revoke all on function public.is_board_only() from public, anon;
grant execute on function public.is_board_only() to authenticated;

/* Every "studio member" rule in the database goes through these two. */
create or replace function public.is_editor() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.editors where user_id = (select auth.uid()) and not disabled and role not in ('pricing', 'guest')) and not public.is_board_only() $$;
create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.editors where user_id = (select auth.uid()) and not disabled and role <> 'guest') and not public.is_board_only() $$;

/* They can't open a price request or a catalogue's answers, so nobody is offered to send them one. */
create or replace function public.rfq_people() returns json
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.can('rfq', 'edit') then raise exception 'not allowed: rfq' using errcode = '42501'; end if;
  return (select coalesce(json_agg(json_build_object('user_id', e.user_id, 'name', e.name, 'email', e.email, 'role', e.role,
            'role_name', coalesce(r.name, e.role)) order by (e.role = 'pricing') desc, lower(coalesce(nullif(e.name, ''), e.email))), '[]'::json)
          from public.editors e left join public.studio_roles r on r.id = e.role
          where not e.disabled and e.role <> 'guest' and not public.board_only_perms(r.perms));
end $$;
create or replace function public.team_people() returns json
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not (public.can('proposals', 'edit') or public.can('clients', 'view')) then raise exception 'not allowed: proposals' using errcode = '42501'; end if;
  return (select coalesce(json_agg(json_build_object('user_id', e.user_id, 'name', e.name, 'email', e.email, 'role', e.role,
            'role_name', coalesce(r.name, e.role)) order by lower(coalesce(nullif(e.name, ''), e.email))), '[]'::json)
          from public.editors e left join public.studio_roles r on r.id = e.role
          where not e.disabled and e.role not in ('pricing', 'guest') and not public.board_only_perms(r.perms));
end $$;

/* The ready-made role: the board alone. Built in, so it can't be widened by mistake (make another role for that). */
update public.studio_roles set perms = '{"dish":"edit"}'::jsonb, builtin = true,
  note = 'Only the team board طبق اليوم: tasks, notes, ideas and files. Nothing else of the studio or the site.' where id = 'dish';

-- ---------- files from board members and guests ----------
/* A guest's file or link belongs to a category instead of a task. */
alter table public.dish_files alter column task_id drop not null;
alter table public.dish_files
  add column if not exists category text not null default '' check (char_length(category) <= 80),
  add column if not exists url      text not null default '' check (char_length(url) <= 2000),      -- a link instead of a file
  add column if not exists user_id  uuid references auth.users (id) on delete set null;             -- who sent it through dish-drop
alter table public.dish_files drop constraint if exists dish_files_place;
alter table public.dish_files add constraint dish_files_place check (task_id is not null or category <> '');

/* Every file comes in through the edge function now, so nobody can write a file row by hand. */
drop policy if exists "Dish files: add" on public.dish_files;
revoke insert (task_id, path, name, mime, bytes, lib_id) on public.dish_files from authenticated;
create or replace function public.dish_file_add() returns trigger
language plpgsql set search_path = ''
as $$ begin if not new.guest and auth.uid() is not null then new.author := public.dish_author(); end if; return new; end $$;

/** The active guest's row, or nothing. */
create or replace function public.dish_guest_row(p_user uuid) returns public.editors
language sql stable security definer set search_path = ''
as $$ select e.* from public.editors e where e.user_id = p_user and e.role = 'guest' and not e.disabled and e.expires_at > now() $$;
/** For the page after signing in: is this a guest, and until when? Null for everyone else. */
create or replace function public.dish_guest_me() returns json
language sql stable security definer set search_path = ''
as $$ select json_build_object('ok', not e.disabled and e.expires_at > now(), 'name', e.name, 'until', e.expires_at)
        from public.editors e where e.user_id = (select auth.uid()) and e.role = 'guest' $$;
/** A category visitors' site settings already list, or Unclassified. */
create or replace function public.dish_category_ok(p_id text) returns boolean
language sql stable security definer set search_path = ''
as $$ select p_id = 'unclassified' or exists (select 1 from public.site_config s,
        jsonb_array_elements(case when jsonb_typeof(s.config -> 'categories') = 'array' then s.config -> 'categories' else '[]'::jsonb end) c
        where s.id = 'live' and c ->> 'id' = p_id and coalesce(c ->> 'hidden', 'false') <> 'true') $$;

/** Notes one file that is about to be uploaded (not ready yet) and says where it goes. */
create or replace function public.dish_note_file(p_user uuid, p_task uuid, p_category text, p_guest boolean, p_author text, p_name text, p_mime text, p_bytes bigint) returns json
language plpgsql security definer set search_path = ''
as $$
declare ext text; f uuid := gen_random_uuid(); slug text; v_path text;
begin
  ext := case p_mime when 'image/jpeg' then 'jpg' when 'image/png' then 'png' when 'image/webp' then 'webp' when 'image/gif' then 'gif'
    when 'image/avif' then 'avif' when 'video/mp4' then 'mp4' when 'video/webm' then 'webm' when 'application/pdf' then 'pdf' end;
  if ext is null or (p_guest and p_mime not like 'image/%') then return json_build_object('ok', false, 'code', 'kind'); end if;
  if p_bytes is null or p_bytes <= 0 or p_bytes > 26214400 then return json_build_object('ok', false, 'code', 'big'); end if;
  slug := left(btrim(regexp_replace(lower(regexp_replace(coalesce(p_name, ''), '\.[A-Za-z0-9]{1,5}$', '')), '[^a-z0-9]+', '-', 'g'), '-'), 60);
  if slug = '' then slug := 'file'; end if;
  v_path := case when p_guest then 'guest/' else 'team/' end || to_char(now() at time zone 'utc', 'YYYY-MM') || '/' || slug || '-' || left(f::text, 8) || '.' || ext;
  insert into public.dish_files (id, task_id, category, guest, ready, path, name, mime, bytes, author, user_id)
    values (f, p_task, p_category, p_guest, false, v_path, left(coalesce(nullif(btrim(p_name), ''), slug || '.' || ext), 160), p_mime, p_bytes, p_author, p_user);
  return json_build_object('ok', true, 'id', f, 'path', v_path);
end $$;

/** One file for a task from a signed-in member of the board (the edge function checked p_user's rights). */
create or replace function public.dish_member_take(p_user uuid, p_task uuid, p_name text, p_mime text, p_bytes bigint) returns json
language plpgsql security definer set search_path = ''
as $$
declare who text;
begin
  select left(coalesce(nullif(btrim(name), ''), split_part(email, '@', 1)), 80) into who from public.editors where user_id = p_user and not disabled;
  if who is null then return json_build_object('ok', false, 'code', 'missing'); end if;
  perform 1 from public.dish_tasks where id = p_task for update;
  if not found then return json_build_object('ok', false, 'code', 'missing'); end if;
  if (select count(*) from public.dish_files where task_id = p_task) >= 300 then return json_build_object('ok', false, 'code', 'full'); end if;
  return public.dish_note_file(p_user, p_task, '', false, who, p_name, p_mime, p_bytes);
end $$;

/** One image, or one link (p_url), from a guest into a category. At most 200 things and 300 MB for one account. */
create or replace function public.dish_guest_take(p_user uuid, p_category text, p_name text, p_mime text, p_bytes bigint, p_url text default '') returns json
language plpgsql security definer set search_path = ''
as $$
declare g public.editors; who text; n int; b bigint; f uuid;
begin
  perform 1 from public.editors where user_id = p_user for update; -- one at a time, so the limits hold
  select * into g from public.dish_guest_row(p_user);
  if g.user_id is null then return json_build_object('ok', false, 'code', 'over'); end if;
  if not public.dish_category_ok(p_category) then return json_build_object('ok', false, 'code', 'category'); end if;
  who := left(coalesce(nullif(btrim(g.name), ''), split_part(g.email, '@', 1)), 80);
  select count(*), coalesce(sum(bytes), 0) into n, b from public.dish_files where user_id = p_user;
  if n >= 200 or b + coalesce(p_bytes, 0) > 314572800 then return json_build_object('ok', false, 'code', 'full'); end if;
  if coalesce(p_url, '') = '' then return public.dish_note_file(p_user, null, p_category, true, who, p_name, p_mime, p_bytes); end if;
  if p_url !~* '^https?://[^\s<>"]+$' or char_length(p_url) > 2000 then return json_build_object('ok', false, 'code', 'link'); end if;
  insert into public.dish_files (category, guest, ready, url, name, author, user_id)
    values (p_category, true, true, p_url, left(btrim(coalesce(p_name, '')), 160), who, p_user) returning id into f;
  return json_build_object('ok', true, 'id', f);
end $$;

/** The upload finished: checks what arrived, as dish_drop_done does for guest links. */
create or replace function public.dish_member_done(p_user uuid, p_id uuid) returns json
language plpgsql security definer set search_path = ''
as $$
declare f public.dish_files; m jsonb;
begin
  select * into f from public.dish_files where id = p_id and user_id = p_user and path <> '';
  if f.id is null then return json_build_object('ok', false, 'code', 'missing'); end if;
  if f.ready then return json_build_object('ok', true); end if;
  select to_jsonb(o) -> 'metadata' into m from storage.objects o where o.bucket_id = 'media' and o.name = f.path;
  if m is null or m ->> 'mimetype' is distinct from f.mime or coalesce((m ->> 'size')::bigint, 0) not between 1 and f.bytes then
    delete from public.dish_files where id = f.id;
    return json_build_object('ok', false, 'code', case when m is null then 'gone' else 'kind' end, 'drop', f.path);
  end if;
  update public.dish_files set ready = true, bytes = (m ->> 'size')::bigint where id = f.id;
  return json_build_object('ok', true);
end $$;
/** Takes a file off a task. One that never went to the Library is removed for good ("drop": its path). */
create or replace function public.dish_member_remove(p_id uuid) returns json
language plpgsql security definer set search_path = ''
as $$
declare f public.dish_files;
begin
  delete from public.dish_files where id = p_id and (ready or created_at < now() - interval '3 hours') returning * into f;
  if f.id is null then return json_build_object('ok', false, 'code', 'missing'); end if;
  return json_build_object('ok', true, 'drop', case when f.lib_id is null and f.path ~ '^(team|guest)/' then f.path end);
end $$;
/** "Add to the Library": a team member picks a category for a file on a task ('' = changed their mind). */
create or replace function public.dish_to_library(p_id uuid, p_category text) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.can('dish', 'edit') then raise exception 'not allowed: dish' using errcode = '42501'; end if;
  if p_category <> '' and not (public.can('library', 'edit') or public.dish_category_ok(p_category)) then return false; end if;
  update public.dish_files set category = left(p_category, 80) where id = p_id and ready and lib_id is null and task_id is not null and path <> '';
  return found;
end $$;
create or replace function public.dish_drop_sweep() returns json
language sql security definer set search_path = ''
as $$ with d as (delete from public.dish_files where not ready and created_at < now() - interval '3 hours' returning path)
      select coalesce(json_agg(path), '[]'::json) from d $$;

revoke all on function public.dish_guest_row(uuid) from public, anon, authenticated;
revoke all on function public.dish_guest_me() from public, anon;
revoke all on function public.dish_category_ok(text) from public, anon, authenticated;
revoke all on function public.dish_note_file(uuid, uuid, text, boolean, text, text, text, bigint) from public, anon, authenticated;
revoke all on function public.dish_member_take(uuid, uuid, text, text, bigint) from public, anon, authenticated;
revoke all on function public.dish_guest_take(uuid, text, text, text, bigint, text) from public, anon, authenticated;
revoke all on function public.dish_member_done(uuid, uuid) from public, anon, authenticated;
revoke all on function public.dish_member_remove(uuid) from public, anon, authenticated;
revoke all on function public.dish_to_library(uuid, text) from public, anon;
grant execute on function public.dish_member_remove(uuid) to service_role;
grant execute on function public.dish_to_library(uuid, text) to authenticated;
grant execute on function public.dish_guest_me() to authenticated;
grant execute on function public.dish_member_take(uuid, uuid, text, text, bigint) to service_role;
grant execute on function public.dish_guest_take(uuid, text, text, text, bigint, text) to service_role;
grant execute on function public.dish_member_done(uuid, uuid) to service_role;
