-- Music files in the media bucket: background music for Studio › Social › Video maker.
-- Only editors upload (same policies as pictures); the same 25 MB per-file limit applies.
update storage.buckets
set allowed_mime_types = (
  select array_agg(distinct t order by t)
  from unnest(coalesce(allowed_mime_types, array[]::text[]) || array[
    'audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/wav', 'audio/x-wav', 'audio/wave', 'audio/ogg', 'audio/webm'
  ]) as t
)
where id = 'media';
