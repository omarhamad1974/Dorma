-- Dish of the Day (طبق اليوم): a small team board for tasks, notes and ideas (studio → Dish of the Day).
--
-- One plate per person. A task sits on exactly one plate: its row has one plate_id, never a list, so passing it on
-- moves it and nothing is ever copied. Notes and ideas lie beside a plate and can become tasks.
--
-- Who may do what (enforced here, not only in the studio):
--   - a new team area "dish": View reads the board, Edit adds and changes tasks, notes, files and guest links;
--   - plates (who has one, and whose account it is) are the owner's to change;
--   - guests have no account. A guest link belongs to one task and only adds files for it: the edge function
--     "dish-drop" (service role) is the only way in, it checks the link here, and it never shows anything but the
--     task's title and the message written for the guest. A link ends on a date, has a number of files and a total
--     size, and can be switched off at any moment.

-- ---------- the "dish" area ----------
create or replace function public.dorma_areas() returns text[]
language sql immutable set search_path = ''
as $$ select array['words','pages','blocks','blog','shop','design','library','proposals','clients','rfq','dish','social','inbox','ai','care'] $$;

insert into public.studio_roles (id, name, note, perms, builtin) values
  ('dish', 'Dish of the Day', 'The team board: tasks, notes, ideas and files. Files go into the Library.',
   '{"dish":"edit","library":"edit"}', false)
on conflict (id) do nothing;

-- ---------- plates ----------
create table if not exists public.dish_plates (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(btrim(name)) between 1 and 60),
  name_ar    text not null default '' check (char_length(name_ar) <= 60),
  user_id    uuid unique references auth.users (id) on delete set null,
  avatar     text not null default '' check (avatar = '' or (avatar ~ '^data:image/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$' and char_length(avatar) <= 80000)),
  pos        double precision not null default 0,
  created_at timestamptz not null default now()
);
alter table public.dish_plates enable row level security;
create policy "Plates: read" on public.dish_plates for select to authenticated using ((select public.can('dish', 'view')));
create policy "Plates: the owner adds" on public.dish_plates for insert to authenticated with check ((select public.is_owner()));
create policy "Plates: the owner changes" on public.dish_plates for update to authenticated using ((select public.is_owner())) with check ((select public.is_owner()));
create policy "Plates: the owner removes" on public.dish_plates for delete to authenticated using ((select public.is_owner()));
revoke all on public.dish_plates from anon, authenticated;
grant select, insert, update, delete on public.dish_plates to authenticated;

-- The photo is kept in the row itself (a small square), not in the public media bucket: only the team can see faces.
/** A person changes the photo on their own plate; the owner on any plate. */
create or replace function public.dish_avatar(p_plate uuid, p_avatar text) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  update public.dish_plates set avatar = coalesce(p_avatar, '')
   where id = p_plate and (public.is_owner() or (user_id = auth.uid() and public.can('dish', 'edit')));
  return found;
end $$;
revoke all on function public.dish_avatar(uuid, text) from public, anon;
grant execute on function public.dish_avatar(uuid, text) to authenticated;

-- ---------- tasks, notes and ideas ----------
create table if not exists public.dish_tasks (
  id           uuid primary key default gen_random_uuid(),
  plate_id     uuid not null references public.dish_plates (id) on delete restrict,  -- one plate, always; a plate with food on it can't be removed
  kind         text not null default 'task' check (kind in ('task', 'note', 'idea')),
  title        text not null check (char_length(title) between 1 and 1000),
  about        text not null default '' check (char_length(about) <= 8000),
  status       text not null default 'new' check (status in ('new', 'cooking', 'help', 'served')),
  priority     smallint not null default 0 check (priority between 0 and 2),   -- normal, high, urgent
  due          date,
  category     text not null default '' check (char_length(category) <= 80),   -- the Library folder its files go into
  links        jsonb not null default '[]'::jsonb check (jsonb_typeof(links) = 'array' and pg_column_size(links) < 20000),
  pos          double precision not null default 0,
  created_by   uuid references auth.users (id) on delete set null,
  author       text not null default '',
  served_at    timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists dish_tasks_by_plate on public.dish_tasks (plate_id, pos);
alter table public.dish_tasks enable row level security;
create policy "Dish tasks: read" on public.dish_tasks for select to authenticated using ((select public.can('dish', 'view')));
create policy "Dish tasks: add" on public.dish_tasks for insert to authenticated with check ((select public.can('dish', 'edit')));
create policy "Dish tasks: change" on public.dish_tasks for update to authenticated using ((select public.can('dish', 'edit'))) with check ((select public.can('dish', 'edit')));
create policy "Dish tasks: remove" on public.dish_tasks for delete to authenticated using ((select public.can('dish', 'edit')));
revoke all on public.dish_tasks from anon, authenticated;
grant select, delete on public.dish_tasks to authenticated;
grant insert (id, plate_id, kind, title, about, status, priority, due, category, links, pos) on public.dish_tasks to authenticated;
grant update (plate_id, kind, title, about, status, priority, due, category, links, pos) on public.dish_tasks to authenticated;

/** The name shown beside what a person writes: their team name, else the start of their email. */
create or replace function public.dish_author() returns text
language sql stable security definer set search_path = ''
as $$ select coalesce((select left(coalesce(nullif(btrim(name), ''), split_part(email, '@', 1)), 80) from public.editors where user_id = auth.uid()), '') $$;
revoke all on function public.dish_author() from public, anon;
grant execute on function public.dish_author() to authenticated;

create or replace function public.dish_task_touch() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then new.created_by := auth.uid(); new.author := public.dish_author(); end if;
  new.updated_at := now();
  if new.status = 'served' and (tg_op = 'INSERT' or old.status <> 'served') then new.served_at := now(); end if;
  if new.status <> 'served' then new.served_at := null; end if;
  return new;
end $$;
drop trigger if exists dish_tasks_touch on public.dish_tasks;
create trigger dish_tasks_touch before insert or update on public.dish_tasks for each row execute function public.dish_task_touch();

-- ---------- the chat on a task (also comments on a note or idea) ----------
create table if not exists public.dish_notes (
  id         bigint generated always as identity primary key,
  task_id    uuid not null references public.dish_tasks (id) on delete cascade,
  kind       text not null default 'say' check (kind in ('say', 'move', 'status')),   -- move ("A → B") and status ("cooking") are written by the database
  text       text not null check (char_length(text) between 1 and 4000),
  user_id    uuid references auth.users (id) on delete set null,
  author     text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists dish_notes_by_task on public.dish_notes (task_id, id);
alter table public.dish_notes enable row level security;
create policy "Dish chat: read" on public.dish_notes for select to authenticated using ((select public.can('dish', 'view')));
create policy "Dish chat: write" on public.dish_notes for insert to authenticated with check ((select public.can('dish', 'edit')));
create policy "Dish chat: remove your own" on public.dish_notes for delete to authenticated
  using ((select public.can('dish', 'edit')) and (user_id = (select auth.uid()) or (select public.is_owner())));
revoke all on public.dish_notes from anon, authenticated;
grant select, delete on public.dish_notes to authenticated;
grant insert (task_id, text) on public.dish_notes to authenticated;

create or replace function public.dish_note_add() returns trigger
language plpgsql set search_path = ''
as $$ begin new.user_id := auth.uid(); new.author := public.dish_author(); return new; end $$;
drop trigger if exists dish_notes_add on public.dish_notes;
create trigger dish_notes_add before insert on public.dish_notes for each row execute function public.dish_note_add();

/** Passing a task on, or changing its status, leaves a line in its chat: who did it and when. */
create or replace function public.dish_task_log() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.plate_id <> old.plate_id then
    insert into public.dish_notes (task_id, kind, text) values (new.id, 'move',
      (select name from public.dish_plates where id = old.plate_id) || ' → ' || (select name from public.dish_plates where id = new.plate_id));
  end if;
  if new.kind = 'task' and new.status <> old.status then
    insert into public.dish_notes (task_id, kind, text) values (new.id, 'status', new.status);
  end if;
  return null;
end $$;
revoke all on function public.dish_task_log() from public, anon, authenticated;
drop trigger if exists dish_tasks_log on public.dish_tasks;
create trigger dish_tasks_log after update on public.dish_tasks for each row execute function public.dish_task_log();

-- ---------- guest links ----------
create table if not exists public.dish_links (
  id         uuid primary key default gen_random_uuid(),
  task_id    uuid not null references public.dish_tasks (id) on delete cascade,
  token      text not null unique default encode(extensions.gen_random_bytes(18), 'hex') check (token ~ '^[0-9a-f]{36}$'),
  message    text not null default '' check (char_length(message) <= 1000),   -- what the guest reads
  expires_at timestamptz not null default now() + interval '14 days',
  off        boolean not null default false,
  max_files  int not null default 60 check (max_files between 1 and 200),
  max_bytes  bigint not null default 209715200 check (max_bytes between 1 and 524288000),
  created_at timestamptz not null default now(),
  check (expires_at <= created_at + interval '91 days')
);
create index if not exists dish_links_by_task on public.dish_links (task_id);
alter table public.dish_links enable row level security;
-- the address itself is the key, so only people who may make links can read them
create policy "Guest links: read" on public.dish_links for select to authenticated using ((select public.can('dish', 'edit')));
create policy "Guest links: add" on public.dish_links for insert to authenticated with check ((select public.can('dish', 'edit')));
create policy "Guest links: change" on public.dish_links for update to authenticated using ((select public.can('dish', 'edit'))) with check ((select public.can('dish', 'edit')));
create policy "Guest links: remove" on public.dish_links for delete to authenticated using ((select public.can('dish', 'edit')));
revoke all on public.dish_links from anon, authenticated;
grant select, delete on public.dish_links to authenticated;
grant insert (task_id, message, expires_at) on public.dish_links to authenticated;
grant update (off, message, expires_at) on public.dish_links to authenticated;

-- ---------- files on a task ----------
-- The file itself is in the public media bucket like every Library file; lib_id is its Library item. A guest's file
-- has no lib_id until the studio of someone who may change the Library puts it into the task's folder.
create table if not exists public.dish_files (
  id         uuid primary key default gen_random_uuid(),
  task_id    uuid not null references public.dish_tasks (id) on delete cascade,
  link_id    uuid references public.dish_links (id) on delete set null,
  guest      boolean not null default false,
  ready      boolean not null default true,       -- false while a guest's upload is under way
  path       text not null default '' check (char_length(path) <= 400),
  name       text not null default '' check (char_length(name) <= 160),
  mime       text not null default '' check (char_length(mime) <= 100),
  bytes      bigint not null default 0 check (bytes >= 0),
  lib_id     text check (lib_id is null or char_length(lib_id) <= 80),
  author     text not null default '' check (char_length(author) <= 80),
  created_at timestamptz not null default now()
);
create index if not exists dish_files_by_task on public.dish_files (task_id, created_at);
alter table public.dish_files enable row level security;
create policy "Dish files: read" on public.dish_files for select to authenticated using ((select public.can('dish', 'view')));
create policy "Dish files: add" on public.dish_files for insert to authenticated with check ((select public.can('dish', 'edit')) and not guest);
create policy "Dish files: put in the Library" on public.dish_files for update to authenticated
  using ((select public.can('dish', 'edit')) and (select public.can('library', 'edit'))) with check ((select public.can('dish', 'edit')) and (select public.can('library', 'edit')));
create policy "Dish files: take off" on public.dish_files for delete to authenticated using ((select public.can('dish', 'edit')) and (ready or created_at < now() - interval '3 hours'));
revoke all on public.dish_files from anon, authenticated;
grant select, delete on public.dish_files to authenticated;
grant insert (task_id, path, name, mime, bytes, lib_id) on public.dish_files to authenticated;
grant update (lib_id) on public.dish_files to authenticated;
create or replace function public.dish_file_add() returns trigger
language plpgsql set search_path = ''
as $$ begin if not new.guest then new.author := public.dish_author(); end if; return new; end $$;
drop trigger if exists dish_files_add on public.dish_files;
create trigger dish_files_add before insert on public.dish_files for each row execute function public.dish_file_add();

-- ---------- what a guest link can do (called only by the edge function "dish-drop") ----------
/** What the guest's page shows: the title, the message, how much room is left. Nothing else about the board. */
create or replace function public.dish_drop_open(p_token text) returns json
language plpgsql stable security definer set search_path = ''
as $$
declare l public.dish_links; t public.dish_tasks; n int; b bigint;
begin
  select * into l from public.dish_links where token = p_token;
  if l.id is null then return json_build_object('ok', false, 'code', 'missing'); end if;
  if l.off or l.expires_at <= now() then return json_build_object('ok', false, 'code', 'closed'); end if;
  select * into t from public.dish_tasks where id = l.task_id;
  select count(*), coalesce(sum(bytes), 0) into n, b from public.dish_files where link_id = l.id;
  return json_build_object('ok', true, 'title', t.title, 'message', l.message, 'until', l.expires_at,
    'files_left', greatest(l.max_files - n, 0), 'bytes_left', greatest(l.max_bytes - b, 0));
end $$;

/** Room for one file: checks the link, the kind and the size, and notes the file (not ready yet). Locks the link so
    many uploads at once can't go over its limits. */
create or replace function public.dish_drop_take(p_token text, p_name text, p_mime text, p_bytes bigint, p_by text default '') returns json
language plpgsql security definer set search_path = ''
as $$
declare l public.dish_links; n int; b bigint; ext text; f uuid := gen_random_uuid(); slug text; v_path text;
begin
  select * into l from public.dish_links where token = p_token for update;
  if l.id is null then return json_build_object('ok', false, 'code', 'missing'); end if;
  if l.off or l.expires_at <= now() then return json_build_object('ok', false, 'code', 'closed'); end if;
  ext := case p_mime when 'image/jpeg' then 'jpg' when 'image/png' then 'png' when 'image/webp' then 'webp' when 'image/gif' then 'gif'
    when 'image/avif' then 'avif' when 'video/mp4' then 'mp4' when 'video/webm' then 'webm' when 'application/pdf' then 'pdf' end;
  if ext is null then return json_build_object('ok', false, 'code', 'kind'); end if;
  if p_bytes is null or p_bytes <= 0 or p_bytes > 26214400 then return json_build_object('ok', false, 'code', 'big'); end if;
  select count(*), coalesce(sum(bytes), 0) into n, b from public.dish_files where link_id = l.id;
  if n >= l.max_files or b + p_bytes > l.max_bytes then return json_build_object('ok', false, 'code', 'full'); end if;
  slug := left(btrim(regexp_replace(lower(regexp_replace(coalesce(p_name, ''), '\.[A-Za-z0-9]{1,5}$', '')), '[^a-z0-9]+', '-', 'g'), '-'), 60);
  if slug = '' then slug := 'file'; end if;
  v_path := 'guest/' || to_char(now() at time zone 'utc', 'YYYY-MM') || '/' || slug || '-' || left(f::text, 8) || '.' || ext;
  insert into public.dish_files (id, task_id, link_id, guest, ready, path, name, mime, bytes, author)
    values (f, l.task_id, l.id, true, false, v_path, left(coalesce(nullif(btrim(p_name), ''), slug || '.' || ext), 160), p_mime, p_bytes, left(btrim(coalesce(p_by, '')), 80));
  return json_build_object('ok', true, 'id', f, 'path', v_path);
end $$;

/** The upload finished: the stored file must be there, of the kind and no bigger than was said. Otherwise the row goes
    and the function removes the file ("drop": its path). */
create or replace function public.dish_drop_done(p_token text, p_id uuid) returns json
language plpgsql security definer set search_path = ''
as $$
declare f public.dish_files; m jsonb; l public.dish_links;
begin
  select x.* into f from public.dish_files x join public.dish_links y on y.id = x.link_id where x.id = p_id and y.token = p_token;
  if f.id is null then return json_build_object('ok', false, 'code', 'missing'); end if;
  if f.ready then return json_build_object('ok', true); end if;
  select * into l from public.dish_links where id = f.link_id;
  select to_jsonb(o) -> 'metadata' into m from storage.objects o where o.bucket_id = 'media' and o.name = f.path;
  if l.off or l.expires_at <= now() - interval '1 hour' or m is null or m ->> 'mimetype' is distinct from f.mime
     or coalesce((m ->> 'size')::bigint, 0) not between 1 and f.bytes then
    delete from public.dish_files where id = f.id;
    return json_build_object('ok', false, 'code', case when m is null then 'gone' when l.off then 'closed' else 'kind' end, 'drop', f.path);
  end if;
  update public.dish_files set ready = true, bytes = (m ->> 'size')::bigint where id = f.id;
  return json_build_object('ok', true);
end $$;

/** Uploads a guest started and never finished (older than 3 hours): forgets them and says which files to remove. */
create or replace function public.dish_drop_sweep() returns json
language sql security definer set search_path = ''
as $$ with d as (delete from public.dish_files where guest and not ready and created_at < now() - interval '3 hours' returning path)
      select coalesce(json_agg(path), '[]'::json) from d $$;

revoke all on function public.dish_drop_open(text) from public, anon, authenticated;
revoke all on function public.dish_drop_take(text, text, text, bigint, text) from public, anon, authenticated;
revoke all on function public.dish_drop_done(text, uuid) from public, anon, authenticated;
revoke all on function public.dish_drop_sweep() from public, anon, authenticated;
grant execute on function public.dish_drop_open(text) to service_role;
grant execute on function public.dish_drop_take(text, text, text, bigint, text) to service_role;
grant execute on function public.dish_drop_done(text, uuid) to service_role;
grant execute on function public.dish_drop_sweep() to service_role;
