/* ================= PAGE TOOLS · MODEL =================
   Pure helpers (no DOM, no studio imports) behind three faster ways to build pages and Type 5 modals:
   - Quick add: the "+" between two sections opens one gallery of section types, ready-made templates and saved blocks.
   - Reorder: move a section up, down, to the top or bottom, or to another page or modal.
   - Edit on page: a tap on text or a picture in the live preview finds the matching box in the settings.
   Only blocks.js is imported (it imports nothing itself). Section types come in as a parameter. */
import { TEMPLATES, BLOCK_GROUPS, sectionFromTemplate, placement, copyOf, blockById } from './blocks';

const P = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v.en || v.ar || '' : String(v ?? ''));
const rid = (p) => p + '-' + Math.random().toString(36).slice(2, 8);

/* ---------- quick add: the gallery ---------- */
/** Section types that are not offered: a linked block is added from "My saved blocks"; a carousel can't go in a modal. */
const skipType = (k, inModal) => k === 'block' || (inModal && k === 'heroCarousel');

/**
 * Everything the "+" gallery offers, as flat entries.
 * key: "b:<block id>" (saved block), "t:<template id>" (ready-made), "s:<section type>" (plain section).
 * group: "mine" | a BLOCK_GROUPS id | "plain".
 */
export function galleryEntries(cfg, types, { inModal = false } = {}) {
  const out = [];
  ((cfg && cfg.blocks) || []).forEach((b) => {
    if (!b || !b.section || b.section.type === 'block' || !types[b.section.type]) return;
    if (inModal && b.section.type === 'heroCarousel') return;
    out.push({ key: 'b:' + b.id, kind: 'block', id: b.id, group: 'mine', label: P(b.name) || 'Untitled block', type: b.section.type,
      hint: (types[b.section.type] || {}).label || '', words: [P(b.note), (types[b.section.type] || {}).label].join(' ') });
  });
  TEMPLATES.forEach((t) => {
    if (!types[t.type] || skipType(t.type, inModal)) return;
    out.push({ key: 't:' + t.id, kind: 'template', id: t.id, group: t.group, label: t.label, type: t.type, hint: t.hint || '', words: (types[t.type] || {}).label || '' });
  });
  Object.entries(types).forEach(([k, T]) => {
    if (skipType(k, inModal)) return;
    out.push({ key: 's:' + k, kind: 'section', id: k, group: 'plain', label: T.label, type: k, hint: 'Empty ' + T.label.toLowerCase() + ' section with its usual settings', words: k });
  });
  return out;
}
/** Group names, in the order the gallery shows them. */
export const GALLERY_GROUPS = [['recent', 'Used lately'], ['mine', 'My saved blocks'], ...BLOCK_GROUPS.filter((g) => g[0] !== 'mine'), ['plain', 'Plain sections']];
/** The filter chips over the gallery. */
export const GALLERY_FILTERS = [['all', 'All'], ['template', 'Ready-made'], ['block', 'My saved blocks'], ['section', 'Plain sections']];

const words = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
/** Entries that match every typed word (in the name first, then the hint), in a stable order. */
export function searchGallery(entries, q = '', filter = 'all') {
  const list = filter && filter !== 'all' ? entries.filter((e) => e.kind === filter) : entries.slice();
  const want = words(q); if (!want.length) return list;
  const score = (e) => {
    const name = words(e.label), rest = words(e.hint + ' ' + e.words + ' ' + e.type);
    let s = 0;
    for (const w of want) {
      if (name.some((x) => x === w)) s += 3; else if (name.some((x) => x.startsWith(w))) s += 2;
      else if (rest.some((x) => x.startsWith(w))) s += 1; else return -1;
    }
    return s;
  };
  return list.map((e, i) => [e, score(e), i]).filter((x) => x[1] >= 0).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map((x) => x[0]);
}
/** Groups for drawing: [[groupId, label, entries]], skipping empty groups. "recent" holds the keys given, newest first. */
export function groupGallery(entries, recent = []) {
  const byKey = new Map(entries.map((e) => [e.key, e]));
  const rec = recent.map((k) => byKey.get(k)).filter(Boolean);
  return GALLERY_GROUPS.map(([g, l]) => [g, l, g === 'recent' ? rec : entries.filter((e) => e.group === g)]).filter((x) => x[2].length);
}
/** Keeps the last few picks, newest first, without repeats. */
export function pushRecentKey(list, key, max = 6) {
  const l = (Array.isArray(list) ? list : []).filter((k) => typeof k === 'string' && k !== key);
  return [key, ...l].slice(0, max);
}
/**
 * The section to insert for a gallery entry. blanks = SECTION_BLANK (data.js).
 * mode "linked" (default for saved blocks) shows the saved block; "copy" adds its own copy.
 */
export function sectionForEntry(cfg, entry, blanks, mode = 'linked') {
  if (!entry) return null;
  if (entry.kind === 'template') return sectionFromTemplate(entry.id);
  if (entry.kind === 'block') { const b = blockById(cfg, entry.id); if (!b) return null; return mode === 'copy' ? copyOf(b) : placement(b.id); }
  if (entry.kind === 'section') { const mk = blanks && blanks[entry.id]; return { id: rid('s'), type: entry.id, ...(mk ? mk() : {}) }; }
  return null;
}
/** Puts a section at a position (clamped to the list). Returns its index. */
export function insertAt(list, index, sec) {
  const i = Math.max(0, Math.min(Number.isFinite(index) ? index : list.length, list.length));
  list.splice(i, 0, sec); return i;
}

/* ---------- reorder ---------- */
/** Moves a section inside one list. to: a new index, or "up" | "down" | "top" | "bottom". Returns the new index or -1. */
export function moveWithin(list, from, to) {
  if (!Array.isArray(list) || from < 0 || from >= list.length) return -1;
  let t = to === 'up' ? from - 1 : to === 'down' ? from + 1 : to === 'top' ? 0 : to === 'bottom' ? list.length - 1 : +to;
  if (!Number.isFinite(t)) return -1;
  t = Math.max(0, Math.min(t, list.length - 1));
  if (t === from) return from;
  const [s] = list.splice(from, 1); list.splice(t, 0, s); return t;
}
/** Places a section can be moved to: every page, and every Type 5 modal (which can't take a carousel). */
export function moveTargets(cfg, sec) {
  const out = [];
  ((cfg && cfg.pages) || []).forEach((p) => { if (p && typeof p === 'object') out.push({ key: 'page:' + p.id, kind: 'page', id: p.id, label: 'Page · ' + (P(p.title) || p.id) }); });
  if (!(sec && sec.type === 'heroCarousel'))
    ((cfg && cfg.modals) || []).forEach((m) => { if (m && m.type === 5) out.push({ key: 'modal:' + m.id, kind: 'modal', id: m.id, label: 'Modal · ' + (m.name || P(m.title) || m.id) }); });
  return out;
}
/** The section list of a page or Type 5 modal ("page:<id>" / "modal:<id>"), made if missing. */
export function hostList(cfg, key) {
  const [k, ...rest] = String(key || '').split(':'), id = rest.join(':');
  const host = k === 'page' ? ((cfg && cfg.pages) || []).find((p) => p && p.id === id) : k === 'modal' ? ((cfg && cfg.modals) || []).find((m) => m && m.id === id && m.type === 5) : null;
  if (!host) return null;
  host.sections = Array.isArray(host.sections) ? host.sections : [];
  return host.sections;
}
/** Moves a section from one list to the end (or start) of another page or modal. Returns the moved section or null. */
export function moveToHost(cfg, fromList, index, key, { atStart = false } = {}) {
  const to = hostList(cfg, key);
  if (!to || !Array.isArray(fromList) || index < 0 || index >= fromList.length || to === fromList) return null;
  const s = fromList[index];
  if (s && s.type === 'heroCarousel' && key.startsWith('modal:')) return null;
  fromList.splice(index, 1);
  if (atStart) to.unshift(s); else to.push(s);
  return s;
}

/* ---------- edit on page: finding the box behind what was tapped ---------- */
const TEXT_KINDS = new Set(['text', 'area', 'strings', 'prose']);
/**
 * Every place for words or a picture in an object, from its field list (the same lists the studio editors use).
 * Each slot: { obj, key, kind, label, opts, path: [labels], media: bool }. A button gives a slot for its label.
 * Lists (cards, slides, people…) are walked; hidden items are still listed (marked hidden).
 */
export function editSlots(obj, fields, path = [], hidden = false) {
  const out = [];
  if (!obj || typeof obj !== 'object') return out;
  (fields || []).forEach((f) => {
    if (!Array.isArray(f)) return;
    const [key, kind, label, o = {}] = f;
    if (TEXT_KINDS.has(kind)) out.push({ obj, key, kind, label, opts: o, path: [...path, label], media: false, hidden });
    else if (kind === 'media') out.push({ obj, key, kind, label, opts: o, path: [...path, label], media: true, hidden });
    else if (kind === 'button' && obj[key] && typeof obj[key] === 'object') out.push({ obj: obj[key], key: 'label', kind: 'text', label: label + ' · words', opts: {}, path: [...path, label], media: false, hidden });
    else if (kind === 'list' && Array.isArray(obj[key])) obj[key].forEach((it, i) => {
      if (it && typeof it === 'object') out.push(...editSlots(it, o.fields, [...path, P(it[o.title]) || (o.itemName ? o.itemName[0].toUpperCase() + o.itemName.slice(1) : label) + ' ' + (i + 1)], hidden || !!it.hidden));
    });
  });
  return out;
}

/** Text as a visitor reads it: no markdown stars, tags or extra spaces, lower case. */
export const normText = (s) => String(s ?? '').replace(/<[^>]*>/g, ' ').replace(/[*_`#>|]/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\s+/g, ' ').trim().toLowerCase();
/** All the readings of a slot's value: English, Arabic, each line of a list. */
function readings(v) {
  const out = [];
  const add = (x) => { if (Array.isArray(x)) { x.forEach(add); const j = x.map((y) => String(y ?? '')).join(' '); if (x.length > 1) out.push(j); } else if (x != null && x !== '') out.push(String(x)); };
  if (v && typeof v === 'object' && !Array.isArray(v)) { add(v.en); add(v.ar); } else add(v);
  return out.map(normText).filter(Boolean);
}
/**
 * The slot whose words best match the tapped text (the preview sends at most 120 characters).
 * Exact match first, then one starting with the other, then one containing the other. null when nothing fits.
 */
export function matchText(slots, text) {
  const t = normText(text); if (!t) return null;
  let best = null, bestScore = 0;
  (slots || []).forEach((s, i) => {
    if (s.media) return;
    readings(s.obj[s.key]).forEach((r) => {
      let sc = 0;
      if (r === t) sc = 100;
      else if (t.length >= 3 && (r.startsWith(t) || t.startsWith(r))) sc = 60 + Math.min(r.length, t.length) / Math.max(r.length, t.length) * 30;
      else if (t.length >= 4 && r.length >= 4 && (r.includes(t) || t.includes(r))) sc = 20 + Math.min(r.length, t.length) / Math.max(r.length, t.length) * 30;
      if (sc > bestScore || (sc && sc === bestScore && best && best.hidden && !s.hidden)) { bestScore = sc; best = { ...s, i, score: sc }; } // a tie goes to the first shown one
    });
  });
  return best;
}
/** The picture slot holding this library item (first one when it's used twice). */
export function matchMedia(slots, mediaId) {
  if (!mediaId) return null;
  return (slots || []).find((s) => s.media && s.obj[s.key] === mediaId) || null;
}

/**
 * Where a tapped part lives in the settings, from what the preview sends (embed.js describePick):
 * { kind: "section", host: "page"|"modal", hostId, list, index, sec, edit, block, linked } for a section
 *   (edit is the section to change: a linked block's saved section),
 * { kind: "flow", flow, item, index } for a flow item, or null (the header, menu or footer).
 */
export function locatePick(cfg, d) {
  if (!cfg || !d) return null;
  const flows = cfg.flows || [];
  if (d.part === 'flow' && d.flow) {
    const f = flows.find((x) => x && x.id === d.flow);
    if (f && Array.isArray(f.items)) { const it = f.items[d.item]; return { kind: 'flow', flow: f, item: it || null, index: it ? d.item : -1 }; }
  }
  const page = String(d.page || '');
  const bm = /^_blk\/(.+)$/.exec(page);
  if (bm && !d.modal) { const b = blockById(cfg, bm[1]); if (b && b.section) return { kind: 'section', host: 'block', hostId: b.id, list: null, index: -1, sec: b.section, edit: b.section, block: b, linked: false }; }
  const found = (host, hostId, list) => {
    const index = (list || []).findIndex((s) => s && s.id === d.sec); if (index < 0) return null;
    const sec = list[index], b = sec.type === 'block' ? blockById(cfg, sec.blockId) : null;
    return { kind: 'section', host, hostId, list, index, sec, edit: b ? b.section : sec, block: b, linked: !!b };
  };
  if (d.modal) {
    const m = (cfg.modals || []).find((x) => x && x.id === d.modal);
    if (m && m.type === 5 && d.sec) return found('modal', m.id, m.sections);
    return m ? { kind: 'modal', modal: m } : null;
  }
  if (d.sec) for (const p of cfg.pages || []) { const r = p && found('page', p.id, p.sections); if (r) return r; }
  return null;
}
