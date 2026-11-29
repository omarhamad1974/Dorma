\set ON_ERROR_STOP 0
insert into auth.users values ('00000000-0000-0000-0000-00000000000a','omar@x'),('00000000-0000-0000-0000-00000000000b','ed@x'),('00000000-0000-0000-0000-00000000000c','lib@x'),('00000000-0000-0000-0000-00000000000d','view@x');
insert into public.editors (user_id, role) values ('00000000-0000-0000-0000-00000000000a','owner'),('00000000-0000-0000-0000-00000000000b','editor'),('00000000-0000-0000-0000-00000000000c','library'),('00000000-0000-0000-0000-00000000000d','viewer');
insert into public.site_config (id, config) values ('draft', '{"site":{"brand":"Dorma"},"theme":{"accent":"#fff"},"pages":[{"id":"home","title":{"en":"Home","ar":"x"},"sections":[{"id":"s1","type":"hero","title":"Hi","image":"m1"}]}],"posts":[],"media":[]}'),
  ('live', '{"site":{"brand":"Dorma"},"theme":{"accent":"#fff"},"pages":[{"id":"home","title":{"en":"Home","ar":"x"},"sections":[{"id":"s1","type":"hero","title":"Hi","image":"m1"}]}],"posts":[],"media":[]}');
set role authenticated;
-- editor
select set_config('test.uid','00000000-0000-0000-0000-00000000000b',false);
select public.my_perms() ->> 'words' as ed_words, public.can('design','edit') as ed_design;
\echo 1 words change (ok)
update public.site_config set config = jsonb_set(config, '{pages,0,sections,0,title}', '"Hello"') where id='draft';
\echo 2 open-editor defaults only (ok, no new areas)
update public.site_config set config = jsonb_set(config, '{pages,0,sections,0,flowUnder}', '{"flowId":"","display":"","align":"start"}') where id='draft';
\echo 3 theme change (refused)
update public.site_config set config = jsonb_set(config, '{theme,accent}', '"#000"') where id='draft';
\echo 4 add section (refused)
update public.site_config set config = jsonb_set(config, '{pages,0,sections,1}', '{"id":"s2","type":"cta"}') where id='draft';
\echo 5 swap picture (ok)
update public.site_config set config = jsonb_set(config, '{pages,0,sections,0,image}', '"m2"') where id='draft';
\echo 6 publish (ok)
select public.publish_draft('ed test') is not null as published;
\echo 7 change own role (no rows)
update public.editors set role='owner' where user_id = auth.uid();
-- library helper
select set_config('test.uid','00000000-0000-0000-0000-00000000000c',false);
\echo 8 lib words change (refused)
update public.site_config set config = jsonb_set(config, '{pages,0,sections,0,title}', '"Lib"') where id='draft';
\echo 9 lib library change (ok)
update public.site_config set config = jsonb_set(config, '{media}', '[{"id":"m9","label":"x"}]') where id='draft';
\echo 10 lib publish (refused: library is edit only)
select public.publish_draft('');
select public.request_approval('please');
-- viewer
select set_config('test.uid','00000000-0000-0000-0000-00000000000d',false);
\echo 11 viewer change (refused)
update public.site_config set config = jsonb_set(config, '{site,brand}', '"V"') where id='draft';
select count(*) as viewer_can_read_draft from public.site_config where id='draft';
-- owner
select set_config('test.uid','00000000-0000-0000-0000-00000000000a',false);
\echo 12 owner theme (ok)
update public.site_config set config = jsonb_set(config, '{theme,accent}', '"#123"') where id='draft';
select id, email, kind, areas, version_id is not null as has_undo, done from public.change_log order by id;
select public.studio_badges();
\echo 13 owner demotes self (refused)
update public.editors set role='viewer' where user_id = auth.uid();
\echo 14 undo ed edits
select public.undo_change((select id from public.change_log where email='ed@x' and kind='edit' limit 1));
select config #>> '{pages,0,sections,0,title}' as title_after_undo, config #>> '{theme,accent}' as accent from public.site_config where id='draft';
\echo 15 disable editor then check
update public.editors set disabled=true where user_id='00000000-0000-0000-0000-00000000000b';
select set_config('test.uid','00000000-0000-0000-0000-00000000000b',false);
select public.is_editor() as ed_still_editor, count(*) as ed_reads_draft from public.site_config where id='draft';
