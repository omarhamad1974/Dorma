/* ================= PICTURE LABELS (plain helpers) =================
   A label is a word on a Library item (its `tags`): Hero, Team, Office, Featured… Auto pictures can be told to use only
   pictures with a label, so the site picks from the ones you chose instead of anything in the category. Pure: no DOM.
   Used by the Library (item editor and "Label selected"), smartpanel.js (Only pictures labelled…) and smartfill.js. */
const text = (t) => String(t && typeof t === 'object' ? t.en || t.ar || '' : t ?? '').trim();
const same = (a, b) => text(a).toLowerCase() === text(b).toLowerCase();

/** Every label used in the library, A to Z, written as the first item that used it, with how many items have it. */
export function allLabels(media) {
  const seen = new Map();
  (media || []).forEach((m) => { if (!m || m.hidden && false) return; (m.tags || []).forEach((t) => { const w = text(t); if (!w) return; const k = w.toLowerCase(); const e = seen.get(k) || { label: w, count: 0 }; e.count++; seen.set(k, e); }); });
  return [...seen.values()].sort((a, b) => a.label.localeCompare(b.label));
}
export const hasLabel = (m, label) => !!m && (m.tags || []).some((t) => same(t, label));
/** Adds the label to the item once. Returns true when something changed. */
export function addLabel(m, label) {
  const w = text(label); if (!m || !w || hasLabel(m, w)) return false;
  m.tags = [...(m.tags || []), w]; return true;
}
/** Takes the label off the item. Returns true when something changed. */
export function removeLabel(m, label) {
  if (!m || !hasLabel(m, label)) return false;
  m.tags = (m.tags || []).filter((t) => !same(t, label)); return true;
}
/** Adds or removes a label on several items. Returns how many items changed. */
export function labelMany(media, ids, label, on = true) {
  const set = new Set(ids); let n = 0;
  (media || []).forEach((m) => { if (m && set.has(m.id) && (on ? addLabel(m, label) : removeLabel(m, label))) n++; });
  return n;
}
