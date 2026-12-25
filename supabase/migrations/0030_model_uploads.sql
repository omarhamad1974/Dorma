-- 3D models in the media bucket: the "3D object on scroll" section can open a .glb file (Library kind "model").
-- Only editors upload (same policies as pictures); the same 25 MB limit applies.
update storage.buckets
set allowed_mime_types = (
  select array_agg(distinct t order by t)
  from unnest(coalesce(allowed_mime_types, array[]::text[]) || array['model/gltf-binary']) as t
)
where id = 'media';
