/* ================= PAGE TOOLS · MODEL =================
   Pure helpers (no DOM, no studio imports) behind three faster ways to build pages and modals:
   - Quick add: the "+" between two sections opens one gallery of section types, ready-made templates and saved sections.
   - Reorder: move a section up, down, to the top or bottom, or to another page or modal.
   - Edit on page: a tap on text or a picture in the live preview finds the matching box in the settings.
   Only blocks.js is imported (it imports nothing itself). Section types come in as a parameter. */
import { styleKind, setStyleKind } from './secstyle';
import { adCarousels, adName } from './adcarousels';
import { TEMPLATES, shownTemplates, alsoNamed, BLOCK_GROUPS, MODAL_TEMPLATES, sectionFromTemplate, modalTemplateSections, placement, copyOf, blockById } from './blocks';
import { canon } from './navmodel';
import { asTemplate } from './followservice';
import { davinciEntries, keptSection } from './davincigallery';

const P = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v.en || v.ar || '' : String(v ?? ''));
const rid = (p) => p + '-' + Math.random().toString(36).slice(2, 8);

/* ---------- quick add: the gallery ---------- */
/** Section types that are not offered: a linked saved section is added from "My saved sections"; a carousel can't go in a modal. */
const skipType = (k, inModal) => k === 'block' || (inModal && (k === 'heroCarousel' || k === 'hero3d' || k === 'turn3d' || k === 'modelHero' || k === 'modelMenu'));

/**
 * Everything the "+" gallery offers, as flat entries.
 * key: "b:<block id>" (saved section), "t:<template id>" (ready-made), "s:<section type>" (plain section).
 * group: "mine" | a BLOCK_GROUPS id | "plain" | "modals".
 * newModal: also offers ready-made modals ("m:<id>"), for making a new modal.
 */
export function galleryEntries(cfg, types, { inModal = false, newModal = false } = {}) {
  const out = [];
  if (newModal) MODAL_TEMPLATES.forEach((m) => {
    out.push({ key: 'm:' + m.id, kind: 'modal', id: m.id, group: 'modals', label: m.label, type: (TEMPLATES.find((t) => t.id === m.parts[0]) || {}).type || 'cards', hint: m.hint, words: 'modal popup pop-up ' + m.name + ' ' + m.parts.join(' ') });
  });
  ((cfg && cfg.blocks) || []).forEach((b) => {
    if (!b || !b.section || b.section.type === 'block' || !types[b.section.type]) return;
    if (inModal && b.section.type === 'heroCarousel') return;
    out.push({ key: 'b:' + b.id, kind: 'block', id: b.id, group: 'mine', label: P(b.name) || 'Untitled saved section', type: b.section.type,
      hint: (types[b.section.type] || {}).label || '', words: [P(b.note), (types[b.section.type] || {}).label].join(' ') });
  });
  if (!inModal && types.heroCarousel) adCarousels(cfg).forEach((a) => { const n = (a.slides || []).filter((x) => x && !x.hidden).length; // My carousels
    out.push({ key: 'b:' + a.id, kind: 'block', id: a.id, group: 'mine', label: adName(a), type: 'heroCarousel', hint: 'Your carousel · ' + (a.source === 'tree' ? 'from your services' : n + (n === 1 ? ' slide' : ' slides')), words: 'carousel slider hero slides' }); });
  out.push(...davinciEntries(cfg, { types, inModal }));
  shownTemplates().forEach((t) => {
    if (!types[t.type] || skipType(t.type, inModal)) return;
    out.push({ key: 't:' + t.id, kind: 'template', id: t.id, group: t.group, label: t.label, type: t.type, hint: t.hint || '', words: ((types[t.type] || {}).label || '') + ' ' + alsoNamed(t.id) });
  });
  RECIPES.forEach((r) => {
    out.push({ key: 'r:' + r.id, kind: 'recipe', id: r.id, group: 'recipes', label: r.label, type: (TEMPLATES.find((t) => t.id === r.parts[0]) || {}).type || 'cards', hint: r.hint, words: 'several sections recipe run ' + r.parts.join(' ') });
  });
  Object.entries(types).forEach(([k, T]) => {
    if (skipType(k, inModal)) return;
    out.push({ key: 's:' + k, kind: 'section', id: k, group: 'plain', label: T.label, type: k, hint: 'Empty ' + T.label.toLowerCase() + ' section with its usual settings', words: k });
  });
  return out;
}
/** Group names, in the order the gallery shows them. */
export const GALLERY_GROUPS = [['recent', 'Used lately'], ['modals', 'Ready-made pop-ups'], ['mine', 'My saved sections'], ['davinci', 'Made by Da Vinci'], ...BLOCK_GROUPS.filter((g) => g[0] !== 'mine'), ['recipes', 'Recipes: several sections in one go'], ['plain', 'Plain sections']];
/** The filter chips over the gallery. */
export const GALLERY_FILTERS = [['all', 'All'], ['modal', 'Ready-made pop-ups'], ['template', 'Ready-made'], ['recipe', 'Recipes'], ['block', 'My saved sections'], ['davinci', 'Made by Da Vinci'], ['section', 'Plain sections']];

const words = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
/** The topic chips (Intros, Photos, Services…): only topics that have entries among those given, in gallery order. */
export function galleryTopics(entries) {
  const has = new Set((entries || []).map((e) => e.group));
  const kinds = new Set(['recent', 'modals', 'mine', 'recipes', 'plain']); // these already have a chip of their own
  return GALLERY_GROUPS.filter(([g]) => !kinds.has(g) && has.has(g)).map(([g, l]) => [g, l.replace(/ \(.*\)$/, '').replace(/:.*$/, '')]);
}
/** Entries that match every typed word (in the name first, then the hint), in a stable order. topic: a group id, or "all". */
export function searchGallery(entries, q = '', filter = 'all', topic = 'all') {
  let list = filter && filter !== 'all' ? entries.filter((e) => e.kind === filter) : entries.slice();
  if (topic && topic !== 'all') list = list.filter((e) => e.group === topic);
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
 * The section to insert for a gallery entry (an array of sections for a recipe). blanks = SECTION_BLANK (data.js).
 * mode "linked" (default for saved sections) shows the saved section; "copy" adds its own copy.
 */
export function sectionForEntry(cfg, entry, blanks, mode = 'linked', category = '') {
  if (!entry) return null;
  if (entry.kind === 'davinci') return keptSection(cfg, entry.id, { category, uid: rid });
  if (entry.kind === 'template') return sectionFromTemplate(entry.id);
  if (entry.kind === 'recipe') { const l = recipeSections(entry.id, blanks); return l.length ? l : null; }
  if (entry.kind === 'modal') { const l = modalTemplateSections(entry.id); return l.length ? l : null; }
  if (entry.kind === 'block') { const b = blockById(cfg, entry.id); if (!b) return null; return mode === 'copy' ? asTemplate(copyOf(b)) : placement(b.id); }
  if (entry.kind === 'section') { const mk = blanks && blanks[entry.id]; return { id: rid('s'), type: entry.id, ...(mk ? mk() : {}) }; }
  return null;
}
/** Puts a section (or several, from a recipe) at a position (clamped to the list). Returns the index of the first. */
export function insertAt(list, index, sec) {
  const i = Math.max(0, Math.min(Number.isFinite(index) ? index : list.length, list.length));
  list.splice(i, 0, ...(Array.isArray(sec) ? sec : [sec])); return i;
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
/** Places a section can be moved to: every page, and every modal (which can't take a carousel). */
export function moveTargets(cfg, sec) {
  const out = [];
  ((cfg && cfg.pages) || []).forEach((p) => { if (p && typeof p === 'object') out.push({ key: 'page:' + p.id, kind: 'page', id: p.id, label: 'Page · ' + (P(p.title) || p.id) + (p.tryout ? ' (only you see it)' : '') }); });
  if (!(sec && sec.type === 'heroCarousel'))
    ((cfg && cfg.modals) || []).forEach((m) => { if (m && typeof m === 'object') out.push({ key: 'modal:' + m.id, kind: 'modal', id: m.id, label: 'Pop-up · ' + (m.name || P(m.title) || m.id) }); });
  return out;
}
/** The section list of a page or modal ("page:<id>" / "modal:<id>"), made if missing. */
export function hostList(cfg, key) {
  const [k, ...rest] = String(key || '').split(':'), id = rest.join(':');
  const host = k === 'page' ? ((cfg && cfg.pages) || []).find((p) => p && p.id === id) : k === 'modal' ? ((cfg && cfg.modals) || []).find((m) => m && m.id === id) : null;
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
 * Each slot also knows the list items it sits in (owners, outermost first: { list, index, item, opts, label }),
 * the field list of its own object (fields), and for a button's words the button's holder (parent, pkey).
 */
export function editSlots(obj, fields, path = [], hidden = false, owners = []) {
  const out = [];
  if (!obj || typeof obj !== 'object') return out;
  (fields || []).forEach((f) => {
    if (!Array.isArray(f)) return;
    const [key, kind, label, o = {}] = f;
    const o1 = owners[owners.length - 1]; // the list entry right around this box: { list, index, entry, name, blank }
    const item = o1 ? { list: o1.list, index: o1.index, entry: o1.item, name: (o1.opts && o1.opts.itemName) || 'item', blank: (o1.opts && o1.opts.blank) || null } : null;
    const base = { label, path: [...path, label], hidden, owners, fields, item };
    if (TEXT_KINDS.has(kind)) out.push({ ...base, obj, key, kind, opts: o, media: false });
    else if (kind === 'media') out.push({ ...base, obj, key, kind, opts: o, media: true });
    else if (kind === 'button' && obj[key] && typeof obj[key] === 'object') out.push({ ...base, obj: obj[key], key: 'label', kind: 'text', label: label + ' · words', opts: {}, media: false, parent: obj, pkey: key });
    else if (kind === 'freeLayout' && Array.isArray(obj[key])) obj[key].forEach((b, i) => { // free layout boxes (freelayout.js)
      if (!b || typeof b !== 'object') return;
      const own = { ...base, path: [...path, label, 'Box ' + (i + 1)], hidden: hidden || !!b.hidden };
      if (b.kind === 'text') out.push({ ...own, obj: b, key: 'text', kind: 'area', label: 'Words', opts: {}, media: false });
      else if (b.kind === 'button' && b.button && typeof b.button === 'object') out.push({ ...own, obj: b.button, key: 'label', kind: 'text', label: 'Button · words', opts: {}, media: false, parent: b, pkey: 'button' });
      else if (b.kind === 'buttons') (b.items || []).forEach((x, n) => { if (x && x.button && typeof x.button === 'object') out.push({ ...own, hidden: own.hidden || !!x.hidden, obj: x.button, key: 'label', kind: 'text', label: 'Button ' + (n + 1) + ' · words', opts: {}, media: false, parent: x, pkey: 'button' }); });
      else if (b.kind === 'picture') out.push({ ...own, obj: b, key: 'media', kind: 'media', label: 'Picture', opts: {}, media: true });
    });
    else if (kind === 'list' && Array.isArray(obj[key])) obj[key].forEach((it, i) => {
      const name = (o.itemName ? o.itemName[0].toUpperCase() + o.itemName.slice(1) : 'Item') + ' ' + (i + 1);
      if (it && typeof it === 'object') out.push(...editSlots(it, o.fields, [...path, P(it[o.title]) || (o.itemName ? name : label + ' ' + (i + 1))], hidden || !!it.hidden, [...owners, { list: obj[key], index: i, item: it, opts: o, label: name }]));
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
 *   (edit is the section to change: a linked saved section's saved section),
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
    if (m && d.sec) { const r = found('modal', m.id, m.sections); if (r) return r; }
    return m ? { kind: 'modal', modal: m } : null;
  }
  if (d.sec) for (const p of cfg.pages || []) { const r = p && found('page', p.id, p.sections); if (r) return r; }
  return null;
}

/* ---------- copy and paste the look of a section or a page ---------- */
/** What "look" means for a section: its own colours, sizes and fonts, animation, picture effects, background effect,
    heading style, icon placement, timing and edge shapes. Words, pictures, buttons and the flow under it are never copied. */
export const LOOK_KEYS = ['style', 'bgPic', 'cardBg', 'anim', 'imgfx', 'bgfx', 'headStyle', 'headIn', 'cardHover', 'cardDesc', 'cardLook', 'cardRound', 'cardSpace', 'cardSpacePhone', 'btnLook', 'headIconPos', 'headIconSize', 'headIconPhone', 'headIconColor', 'headIconAnim', 'timing', 'edgeTop', 'edgeBottom', 'edgeSize', 'edgeFlip'];
/** A page's look: layout, its own text and icon colours, its own header. */
export const PAGE_LOOK_KEYS = ['layout', 'text', 'header'];
const copyJson = (v) => JSON.parse(JSON.stringify(v));
/** The look of a section (or page) to keep on the clipboard: { kind, from, type, look }. */
export function copyLook(obj, { kind = 'section', from = '' } = {}) {
  const keys = kind === 'page' ? PAGE_LOOK_KEYS : LOOK_KEYS, look = {};
  keys.forEach((k) => { if (obj && obj[k] !== undefined) look[k] = copyJson(obj[k]); });
  return { kind, from: String(from || ''), type: (obj && obj.type) || '', look };
}
/** Puts a copied look on a section or page. Keys the copy doesn't have go back to following the global style. Returns true when something changed. */
export function pasteLook(obj, clip) {
  if (!obj || !clip || !clip.look) return false;
  const keys = clip.kind === 'page' ? PAGE_LOOK_KEYS : LOOK_KEYS, before = JSON.stringify(keys.map((k) => obj[k])), kind = styleKind(obj);
  keys.forEach((k) => { if (k in clip.look) obj[k] = copyJson(clip.look[k]); else delete obj[k]; });
  if (clip.kind !== 'page' && clip.type !== obj.type) setStyleKind(obj, kind); // another kind of section's Style (grid, cards…) means nothing here
  return JSON.stringify(keys.map((k) => obj[k])) !== before;
}
/** A readable list of what a copied look holds ("own colours, animation, timing"). */
export function lookSummary(clip) {
  if (!clip || !clip.look) return '';
  const L = clip.look, out = [];
  if (clip.kind === 'page') { if (L.layout) out.push('layout'); if (L.text && L.text.custom) out.push('own text colours'); if (L.header && L.header.custom) out.push('own header'); return out.join(', ') || 'whole-site look'; }
  if (L.style && L.style.custom) out.push('own colours and sizes');
  if (L.bgPic || L.cardBg) out.push('background');
  if (L.anim && Object.keys(L.anim).length || L.imgfx && Object.keys(L.imgfx).length) out.push('animation');
  if (L.bgfx && L.bgfx.type && L.bgfx.type !== 'default') out.push('background effect');
  if (L.headStyle || L.headIn) out.push('heading style');
  if (L.headIconPos || L.headIconSize || L.headIconColor || L.headIconAnim) out.push('icon placement');
  if (L.timing && Object.keys(L.timing).length) out.push('timing');
  if (['edgeTop', 'edgeBottom', 'edgeSize', 'edgeFlip'].some((k) => L[k] !== undefined && L[k] !== '')) out.push('edge shapes');
  return out.join(', ') || 'whole-site look';
}

/* ---------- several sections at once ---------- */
/** The sections picked, in list order. */
const picked = (list, ids) => list.filter((s) => s && ids.has(s.id));
/** Hides or shows the picked sections. Returns how many changed. */
export function bulkHide(list, ids, hidden = true) { let n = 0; picked(list, ids).forEach((s) => { if (!!s.hidden !== hidden) { s.hidden = hidden; n++; } }); return n; }
/** A copy right below each picked section (new ids, labels get "-copy"). Returns the new ids. */
export function bulkDuplicate(list, ids) {
  const out = [];
  picked(list, ids).forEach((s) => { const c = copyJson(s); c.id = rid('s'); if (c.anchor) c.anchor = P(c.anchor) + '-copy'; list.splice(list.indexOf(s) + 1, 0, c); out.push(c.id); });
  return out;
}
/** Removes the picked sections. Returns them, in order. */
export function bulkRemove(list, ids) { const gone = picked(list, ids); gone.forEach((s) => list.splice(list.indexOf(s), 1)); return gone; }
/** Moves the picked sections, in order, to the end of another page or modal. Carousels stay when the target is a modal. */
export function bulkMove(cfg, list, ids, key) {
  const to = hostList(cfg, key); if (!to || to === list) return [];
  const go = picked(list, ids).filter((s) => !(s.type === 'heroCarousel' && String(key).startsWith('modal:')));
  go.forEach((s) => { list.splice(list.indexOf(s), 1); to.push(s); });
  return go;
}
/** Moves the picked sections together to one spot ("top" | "bottom" | before index), keeping their order. */
export function bulkGather(list, ids, where = 'top') {
  const go = picked(list, ids); if (!go.length) return 0;
  const rest = list.filter((s) => !ids.has(s.id));
  const at = where === 'bottom' ? rest.length : where === 'top' ? 0 : Math.max(0, Math.min(+where, rest.length));
  list.splice(0, list.length, ...rest.slice(0, at), ...go, ...rest.slice(at));
  return go.length;
}

/* ---------- recipes: several sections in one go ---------- */
/** Ready-made runs of sections for the ＋ gallery. Parts are template ids, or "@type" for a plain section. */
export const RECIPES = [
  { id: 'r-services', label: 'Services run: cards, steps, questions', hint: 'What you offer, how it works, and the usual questions.', parts: ['cards-3', 'steps', 'faq'] },
  { id: 'r-about', label: 'About run: picture and text, numbers, team, logos', hint: 'Who you are, in four parts.', parts: ['image-left', 'stats', 'team', 'logo-wall'] },
  { id: 'r-story', label: 'Story run: picture and text twice, testimonials', hint: 'Two alternating picture-and-text parts, then what clients say.', parts: ['image-left', 'image-right', 'quotes'] },
  { id: 'r-work', label: 'Work run: photo grid with filters, logos, call to action', hint: 'Show projects, who you worked with, then invite a message.', parts: ['gallery-filter', 'logo-wall', 'cta'] },
  { id: 'r-event', label: 'Event run: picture and text, steps, mosaic, call to action', hint: 'For an event or activation: the idea, the plan, the photos, the ask.', parts: ['image-big', 'steps-cards', 'gallery-mosaic', 'cta'] },
  { id: 'r-contact', label: 'Contact run: questions, contact form', hint: 'Answer the common questions before the form.', parts: ['faq', 'contact'] },
  { id: 'r-quote', label: 'Quote run: steps, quote request form', hint: 'How ordering works, then the quote form.', parts: ['steps', '@quote'] },
  { id: 'r-glance', label: 'Service at a glance: details, before and after, related, WhatsApp', hint: 'One service: picture and what is included, a before and after, related items and a WhatsApp band. For a page that fills itself from the services tree, use Create from services → A service page at a glance.', parts: ['service-detail', 'compare', 'related-auto', 'cta-whatsapp'] },
  { id: 'r-papersizes', label: 'Paper sizes guide: A sizes, envelopes, Ask about a size', hint: 'The A sizes drawn to scale, the envelope sizes, then a short brief form with the picked size written in.', parts: ['paper-sizes-3d', 'paper-sizes-envelopes', 'brief-size'] },
  { id: 'r-papertypes', label: 'Paper types: nine common papers, Ask about a paper', hint: 'Coated, offset, duplex, kraft and more with filter chips, then a short brief form.', parts: ['paper-types-3d', 'brief-paper'] },
  { id: 'r-materials', label: 'Materials showcase: materials, Ask about this finish', hint: 'Materials with filter chips and soft-edged photos, then a short brief form.', parts: ['materials-soft', 'brief-finish'] },
  { id: 'r-project', label: 'Project story strip: before and after, steps, photos, quote', hint: 'Before and after, how it went, the photos (set the gallery to the project\'s Library category) and the client\'s words.', parts: ['compare', 'project-steps', 'gallery-latest', 'quotes'] },
  { id: 'r-campaign', label: 'Campaign landing: cut-out hero, planner, brief form, WhatsApp', hint: 'Everything a campaign page needs, top to bottom.', parts: ['fl-hero-cutout', 'planner-tiles', 'brief-campaign', 'cta-whatsapp'] },
  { id: 'r-trust', label: 'Trust band: client logos, numbers since 2000, moving services', hint: 'A logo strip that fills from a Library category, the numbers band (put real figures) and the services gliding past.', parts: ['logo-marquee', 'stats-since', 'strip-words'] },
  { id: 'r-offer', label: 'Seasonal offer: moving strip, offer poster, WhatsApp', hint: 'A moving strip, the offer poster and a WhatsApp button. The end date says [To be supplied] until you write it.', parts: ['strip-offer', 'fl-poster-offer', 'cta-whatsapp-offer'] }
];
/** The sections of a recipe (fresh ids). blanks = SECTION_BLANK. */
export function recipeSections(id, blanks) {
  const r = RECIPES.find((x) => x.id === id); if (!r) return [];
  return r.parts.map((p) => {
    if (p[0] === '@') { const t = p.slice(1), mk = blanks && blanks[t]; return mk ? { id: rid('s'), type: t, ...mk() } : null; }
    return sectionFromTemplate(p);
  }).filter(Boolean);
}

/* ---------- earlier versions of one section ---------- */
/** Where a section with this id is in a settings object: the list and index (or the block holding it). */
export function findSection(cfg, id) {
  if (!cfg || !id) return null;
  for (const p of cfg.pages || []) { const l = p && p.sections, i = Array.isArray(l) ? l.findIndex((s) => s && s.id === id) : -1; if (i >= 0) return { list: l, index: i, sec: l[i], where: 'page:' + p.id }; }
  for (const m of cfg.modals || []) { const l = m && m.sections, i = Array.isArray(l) ? l.findIndex((s) => s && s.id === id) : -1; if (i >= 0) return { list: l, index: i, sec: l[i], where: 'modal:' + m.id }; }
  for (const b of cfg.blocks || []) if (b && b.section && b.section.id === id) return { block: b, sec: b.section, where: 'block:' + b.id };
  return null;
}
/**
 * The different versions of one section: from the published site and from earlier moments of this editing session.
 * snaps: [{ at: time in ms, json: the whole draft as text }], oldest first. Newest first out, each { at, label, sec },
 * leaving out versions equal to the section as it is now, and repeats.
 */
export function sectionVersions(cur, id, snaps = [], live = null) {
  const key = (x) => JSON.stringify(canon(x)); // defaults an editor fills in when opened don't count as a change
  const now = cur ? findSection(cur, id) : null, seen = new Set(now ? [key(now.sec)] : []), out = [];
  for (let i = snaps.length - 1; i >= 0; i--) {
    let cfg = null; try { cfg = JSON.parse(snaps[i].json); } catch { continue; }
    const f = findSection(cfg, id); if (!f) continue;
    const j = key(f.sec); if (seen.has(j)) continue; seen.add(j);
    out.push({ at: snaps[i].at, label: 'Earlier today', sec: f.sec });
  }
  const lf = live ? findSection(live, id) : null;
  if (lf) { const j = key(lf.sec); if (!seen.has(j)) out.push({ at: 0, label: 'As published (what visitors see)', sec: lf.sec }); }
  return out;
}
/** Puts an earlier version back in place of the section with the same id. Returns true when it was found. */
export function restoreSection(cfg, version) {
  const f = version && findSection(cfg, version.id); if (!f) return false;
  const v = copyJson(version);
  if (f.block) f.block.section = v; else f.list[f.index] = v;
  return true;
}
