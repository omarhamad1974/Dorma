/* ================= ARABIC FOR THE WHOLE SITE (plain helpers) =================
   Writing help → Missing translations → "Arabic for the whole site":
   - Fill all missing Arabic: every shown text with English but no Arabic yet (pages, sections, modals, flows,
     published posts, linked saved sections, the site's own words), translated from the English.
   - Update all Arabic: every shown text with English gets its Arabic written again, replacing what is there.
   The boxes come from Language check (langcheck.js siteTexts), so both look at exactly the same places. The
   batches, checks and writing reuse translate.js (the per page "Fill the Arabic from the English").
   A stopped "Update all" run can be continued: each box done is remembered by a fingerprint of its place and its
   English. No DOM and no network here, so tests/sitearabic.test.ts can check it. The window is sitearabicpanel.js. */
import { siteTexts } from './langcheck';
import { planArabic, batches } from './translate';

/**
 * The plan for the whole site.
 * @param {any} cfg the draft  @param {Record<string,any>} types SECTION_TYPES
 * @param {{overwrite?:boolean, hidden?:boolean, done?:Set<string>|string[]|null}} [o]
 *   overwrite: also the boxes that already have Arabic. hidden: hidden parts and drafts too.
 *   done: fingerprints already updated by a stopped run (left out of todo).
 * @returns {{ boxes:any[], todo:any[], kept:any[], empty:any[], skipped:number, parts:any[][] }}
 */
export function siteArabicPlan(cfg, types, { overwrite = false, hidden = false, done = null } = {}) {
  const rows = siteTexts(cfg, types).filter((r) => hidden || !r.hidden);
  const boxes = rows.map((r, i) => ({ id: 's' + i, obj: r.obj, key: r.key, kind: r.kind, label: r.field, where: r.where.join(' › '), top: r.where[0] || 'Site', en: r.en, ar: r.ar }));
  const p = planArabic(boxes, { overwrite });
  const doneSet = done ? new Set(done) : null;
  const todo = doneSet ? p.todo.filter((b) => !doneSet.has(boxPrint(b))) : p.todo;
  return { boxes, todo, kept: p.kept, empty: p.empty, skipped: p.todo.length - todo.length, parts: batches(todo) };
}

/** A box's fingerprint: its place, its field and its English (stays the same while only its Arabic changes). */
export function boxPrint(b) {
  const s = b.where + '|' + b.label + '|' + b.en;
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36) + ':' + s.length;
}

/** The context line sent with a batch: the places its boxes come from. */
export function batchContext(batch, brand = '') {
  const tops = [...new Set(batch.map((b) => b.top).filter(Boolean))];
  return ((brand ? 'Website of ' + brand + '. ' : 'Website. ') + 'Parts: ' + tops.join('; ')).slice(0, 300);
}

/** Remembers each box's words before it is changed, so Undo can put back only those boxes. */
export function keepBefore(batch, store) {
  batch.forEach((b) => { if (!store.some((x) => x.obj === b.obj && x.key === b.key)) store.push({ obj: b.obj, key: b.key, had: Object.prototype.hasOwnProperty.call(b.obj, b.key), value: JSON.parse(JSON.stringify(b.obj[b.key] ?? null)) }); });
  return store;
}
/** Undo: puts back every remembered box. */
export function putBack(store) {
  store.forEach((x) => { if (x.had) x.obj[x.key] = JSON.parse(JSON.stringify(x.value)); else delete x.obj[x.key]; });
  return store.length;
}

/**
 * Plain words on how many AI requests a run takes against what is left today.
 * @param {number} need requests the run takes  @param {{used?:number, limit?:number}|null} st today's allowance
 */
export function requestsLine(need, st) {
  const p = (n, one, many) => n + ' ' + (n === 1 ? one : many);
  let s = 'This takes ' + p(need, 'AI request', 'AI requests');
  if (st && st.limit) {
    const left = Math.max(0, st.limit - (st.used || 0));
    s += ' (' + left + ' of ' + st.limit + ' left today)';
    if (need > left) s += '. It stops when today\'s requests run out, and Continue carries on from there tomorrow (they reset at midnight UTC)';
  }
  return s + '. About ' + Math.max(1, Math.round(need * 12 / 60)) + ' min.';
}
