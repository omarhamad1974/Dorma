-- Social on every website (Dorma X phase 9): each site has its own row of public.social_plan, with its own posts in
-- progress, hashtags, calendar and videos. 'main' = Dorma's own, unchanged; 'site:<id>' = the website with that id.
-- Who may read and write is as before: the Social area. Posting through Buffer (0029) stays with Dorma's own pages.
-- Deleting a website leaves its plan here: nothing written is lost with it.
alter table public.social_plan drop constraint if exists social_plan_id_check;
alter table public.social_plan add constraint social_plan_id_check check (id = 'main' or id ~ '^site:[a-z0-9][a-z0-9-]{0,79}$');
drop policy if exists "Social: add" on public.social_plan;
create policy "Social: add" on public.social_plan for insert to authenticated with check ((select public.can('social', 'edit')));
drop policy if exists "Social: update" on public.social_plan;
create policy "Social: update" on public.social_plan for update to authenticated using ((select public.can('social', 'edit'))) with check ((select public.can('social', 'edit')));
