-- Lottie animations in the media bucket: Library → Quick upload accepts the "Lottie JSON" files from LottieFiles or
-- After Effects (Library kind "lottie"). Only editors upload (same policies as pictures); the same 25 MB limit applies.
update storage.buckets
set allowed_mime_types = (
  select array_agg(distinct t order by t)
  from unnest(coalesce(allowed_mime_types, array[]::text[]) || array['application/json']) as t
)
where id = 'media';
