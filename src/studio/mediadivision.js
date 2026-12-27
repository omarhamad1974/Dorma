/* ================= WHOSE FILE IS IT (plain helpers) =================
   A Library file can belong to Print & Production, the Agency or both: m.division = 'print' | 'agency' | 'both'; nothing
   = not sorted yet. It is a note for the team: pages that use the file never change. The divisions are the ones of the
   content plan (contentplan.js). Copying to another site gives that site its own item, its own file, and leaves the
   original alone. Pure: no DOM. tests/mediadivision.test.ts. */
export const DIVISIONS = [['print', 'Print & Production'], ['agency', 'Agency'], ['both', 'Both']];
const KNOWN = DIVISIONS.map((d) => d[0]);
export const divisionOfFile = (m) => (m && KNOWN.includes(m.division) ? m.division : '');
/** Library filter: '' all, 'none' not sorted yet, 'print' / 'agency' = theirs and the shared ones, 'both' = the shared ones. */
export const divisionFilter = (m, f) => { const d = divisionOfFile(m); return !f || (f === 'none' ? !d : d === f || (f !== 'both' && d === 'both')); };
/** Sets the division of several files ('' = not sorted). Returns how many changed. */
export function setDivision(media, ids, division) {
  const set = new Set(ids), to = KNOWN.includes(division) ? division : ''; let n = 0;
  (media || []).forEach((m) => { if (m && set.has(m.id) && divisionOfFile(m) !== to) { if (to) m.division = to; else delete m.division; n++; } });
  return n;
}

/* what only makes sense in the first site: other Library items it points at, and stored files it would share */
const LEAVE = ['cover', 'cutout', 'cutoutId', 'skins', 'thumbId', 'files', 'fromGuest', 'hidden'];
/** The items to add to another site's settings: copies with a free id, in the same category when that site has it, else
    in Unclassified. A file already copied there (copyOf) is left out. */
export function filesFor(target, items) {
  const media = Array.isArray(target.media) ? target.media : [], ids = new Set(media.map((m) => m && m.id)), had = new Set(media.map((m) => m && m.copyOf).filter(Boolean)), cats = new Set((target.categories || []).map((c) => c && c.id)), out = [];
  for (const m of items) {
    if (!m || had.has(m.id)) continue; had.add(m.id);
    const c = JSON.parse(JSON.stringify(m)); if (c.thumbId) delete c.thumb; LEAVE.forEach((k) => { delete c[k]; });
    let id = m.id; for (let n = 2; ids.has(id); n++) id = m.id + '-' + n; ids.add(id);
    out.push({ ...c, id, copyOf: m.id, category: cats.has(m.category) ? m.category : 'unclassified' });
  }
  return out;
}
