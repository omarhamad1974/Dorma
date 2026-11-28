-- PDFs in the media bucket: Library PDFs (proposal references) and financial proposal PDFs.
-- Same 25 MB per-file limit as pictures and videos; the free plan's storage (1 GB) is shared by all of them.
update storage.buckets
set allowed_mime_types = (
  select array_agg(distinct t order by t)
  from unnest(coalesce(allowed_mime_types, array[]::text[]) || array['application/pdf']) as t
)
where id = 'media';
