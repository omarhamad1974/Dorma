-- Dish of the Day: the owner's own sounds (short voice clips): one for any notification, one per kind, one per task.
-- The clip is kept in the row itself (small WAV made in the browser), not in the public media bucket: only the team hears it.
-- No row for a moment = the built-in sound.
create table if not exists public.dish_sounds (
  moment     text primary key,                                                              -- a kind of notification, or the task's id
  task_id    uuid references public.dish_tasks (id) on delete cascade,
  name       text not null default '' check (char_length(name) <= 200),
  audio      text not null check (audio ~ '^data:audio/wav;base64,[A-Za-z0-9+/=]+$' and char_length(audio) <= 320000),
  updated_at timestamptz not null default now(),
  check (case when task_id is null then moment in ('any', 'urgent', 'help', 'mine', 'serve') else moment = task_id::text end)
);
alter table public.dish_sounds enable row level security;
create policy "Dish sounds: read" on public.dish_sounds for select to authenticated using ((select public.can('dish', 'view')));
create policy "Dish sounds: the owner adds" on public.dish_sounds for insert to authenticated with check ((select public.is_owner()));
create policy "Dish sounds: the owner changes" on public.dish_sounds for update to authenticated using ((select public.is_owner())) with check ((select public.is_owner()));
create policy "Dish sounds: the owner removes" on public.dish_sounds for delete to authenticated using ((select public.is_owner()));
revoke all on public.dish_sounds from anon, authenticated;
grant select, insert, update, delete on public.dish_sounds to authenticated;
