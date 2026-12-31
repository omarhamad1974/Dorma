/* ================= LANGUAGE CHECK (plain helpers) =================
   Studio › Writing help › Missing texts, and the "Missing words" marks in the live preview.
   Finds every text a visitor can see that has its English but not its Arabic yet, or its Arabic but not its English:
   page titles, sections (and their items, slides and buttons), modals, flows, published blog posts and the site's
   own words (footer, bottom menu…). By default only shown parts count: hidden sections, items, slides and parts
   (Hide title / text / small label / buttons), pages and modals nothing opens, and draft posts are left out, and can be
   included with a switch. No DOM and no network, so tests/langcheck.test.ts can check it. */
import { editSlots } from './pagetools';
import { siteEyebrowsHidden, galleryTitlesHidden, GALLERY_TITLE_TYPES } from './eyebrows';
import { SKIP_KEYS, readBox, modalFields } from './translate';
import { connections } from './connections';
import { boxRole } from './fillmissing';
import { blockById } from './blocks';
import { withoutTest } from './testpage';
import { savedPanel } from './adcarousels';

const isTx = (v) => !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length > 0 && Object.keys(v).every((k) => k === 'en' || k === 'ar');
const P = (v) => (isTx(v) ? String(v.en || v.ar || '') : v == null ? '' : String(v));
/** Words in English (Latin letters) or Arabic, not only numbers, codes or symbols. */
export const hasLatin = (s) => /[A-Za-z]{2,}/.test(String(s ?? ''));
export const hasArabic = (s) => /[؀-ۿ]{2,}/.test(String(s ?? ''));
const words = (s) => hasLatin(s) || hasArabic(s);

/* parts a section, item or slide hides with Hide title / Hide small label / Hide text (extras.js hideParts) */
const ITEM_SUB = { chapters: ['caption'], accordion: ['tags'], quotes: ['role'] };
function partHidden(sec, slot, hostEyebrows, hostGalleryTitles) {
  const k = slot.key;
  if (slot.parent && slot.pkey && (sec.hideButtons || slot.parent.hideButtons || (slot.owners || []).some((o) => o && o.item && o.item.hideButtons))) return true; // Hide the buttons (hidebuttons.js)
  if (hostEyebrows && ['eyebrow', 'kicker'].includes(k)) return true;
  if (slot.obj === sec) {
    if ((sec.hideTitle || (hostGalleryTitles && GALLERY_TITLE_TYPES.includes(sec.type))) && k === 'title') return true;
    if (sec.hideSub && ['eyebrow', 'num', 'caption'].includes(k)) return true;
    if (sec.hideText && ['text', 'lede', 'body'].includes(k)) return true;
    return false;
  }
  const it = slot.obj;
  if (it && typeof it === 'object') {
    if (it.hideTitle && k === 'title') return true;
    if (it.hideText && ['text', 'bullets', 'lede'].includes(k)) return true;
    if (Array.isArray(sec.slides) && sec.slides.includes(it)) { // a carousel slide: the carousel's own "on every slide" switches
      if (sec.hideSlideTitle && k === 'title') return true;
      if (sec.hideSlideText && k === 'lede') return true;
      if (sec.hideSlideSub && k === 'eyebrow') return true;
    }
    if (it.hideSub && ((ITEM_SUB[sec.type] || []).includes(k) || k === 'eyebrow')) return true;
  }
  return false;
}

/** The language a box is missing: 'ar', 'en' or '' (both there, or nothing written). */
export function missingLang(v, kind) {
  const r = readBox(v, kind);
  const en = r.en.trim(), ar = r.ar.trim();
  if (en && !ar && words(en)) return hasArabic(en) && !hasLatin(en) ? 'en' : 'ar'; // Arabic typed in the English box
  if (ar && !en && words(ar)) return 'en';
  return '';
}

/**
 * Every visitor-facing text box with one language missing.
 * Each row: { id, obj, key, kind, label, where:[…], go:{panel,sel,section}, page, modal, sec, hidden, need:'ar'|'en', text }
 *   text: the words that are there (to show, and for the preview to find the part on the page).
 * @param {any} cfg the draft settings  @param {Record<string,any>} types SECTION_TYPES
 * @returns {{ rows: any[], off: boolean }} off: the site is in one language only (nothing to check)
 */
export function languageGaps(cfg, types, { hidden: withHidden = false, empty = false, optional = false } = {}) {
  const langs = cfg && cfg.site && cfg.site.languages;
  if (langs !== 'both') return { rows: [], off: true };
  const rows = siteTexts(cfg, types, { empty, optional, hidden: withHidden }).filter((r) => r.need && (withHidden || !r.hidden)).map((r, i) => ({ ...r, id: 'g' + i, text: r.need === 'en' ? r.ar : r.need === 'both' ? '' : r.en }));
  return { rows, off: false };
}

/**
 * Every visitor-facing text box of the site, once each (the same places Language check looks at), whatever its
 * languages: { obj, key, kind, label, where:[…], go, page, modal, sec, hidden, need:'ar'|'en'|'', en, ar, field }.
 * Linked saved sections are read from the block itself (one box however many pages show it).
 * Used by Language check and by "Arabic for the whole site" (sitearabic.js).
 * With empty on, boxes with no words in either language are listed too (need:'both'), but only the ones a page
 * normally fills (fillmissing.js boxRole "main"; "optional" ones such as eyebrows and second buttons with optional on).
 * Boxes for facts only Dorma knows (numbers, names, prices…) are never listed as empty.
 * Each row also carries owners (the list entries around the box, outermost first) and parent/pkey (a button's
 * words), so the studio can open the exact box (reveal.js).
 * @param {any} cfg the draft settings  @param {Record<string,any>} types SECTION_TYPES
 * @param {{ empty?: boolean, optional?: boolean, hidden?: boolean }} [o]
 */
export function siteTexts(cfg, types, { empty = false, optional = false, hidden: withHidden = false } = {}) {
  if (!cfg || typeof cfg !== 'object') return [];
  cfg = withoutTest(cfg);
  const rows = [], seen = new WeakMap();
  let reach = null;
  try { reach = connections(cfg).reverse; } catch { reach = []; }
  const opened = new Map(); // "page:id" → true when something shown opens it (or it's in the menu / home)
  reach.forEach((x) => opened.set(x.key, !x.orphan && (x.inMenu || x.isHome || x.listed || x.from.some((l) => !l.from.hidden))));
  const isOpen = (type, id) => opened.get(type + ':' + id) !== false;

  const add = (slot, base) => {
    if (!slot || !slot.obj || slot.media || SKIP_KEYS.has(slot.key) || slot.kind === 'code') return;
    const keys = seen.get(slot.obj) || new Set(); if (keys.has(slot.key)) return; keys.add(slot.key); seen.set(slot.obj, keys);
    let need = missingLang(slot.obj[slot.key], slot.kind);
    const r = readBox(slot.obj[slot.key], slot.kind);
    if (!r.en.trim() && !r.ar.trim()) {
      if (!empty || !EMPTY_KINDS.has(slot.kind)) return;
      const role = boxRole({ key: slot.key, label: slot.label, parent: slot.parent });
      if (role === 'fact' || (role === 'optional' && !optional)) return;
      need = 'both';
    }
    const hid = !!(base.hidden || slot.hidden);
    rows.push({ obj: slot.obj, key: slot.key, kind: slot.kind, label: slot.label, where: [...base.where, ...(slot.path || []).slice(0, -1)].filter(Boolean), go: base.go, page: base.page || '', modal: base.modal || '', sec: base.sec || '', hidden: hid, need, en: r.en, ar: r.ar, field: slot.label,
      owners: (slot.owners || []).map((o) => o && o.item).filter(Boolean), parent: slot.parent || null, pkey: slot.pkey || '' });
  };

  const sectionRows = (sec, base, hostEyebrows) => {
    if (!sec || typeof sec !== 'object') return;
    let s = sec, go = { ...base.go, section: sec.id }, where = base.where;
    if (sec.type === 'block') { // a linked saved section: its words live in the block, shown here
      const b = blockById(cfg, sec.blockId); if (!b || !b.section) return;
      s = b.section; go = { panel: savedPanel(b.id), sel: b.id }; where = [...where, (b.carousel ? 'Carousel: ' : 'Saved section: ') + (P(b.name) || b.id)];
    }
    const T = types[s.type]; if (!T) return;
    const name = P(s.title) || P(s.eyebrow) || T.label || s.type;
    const hid = base.hidden || !!sec.hidden;
    const b2 = { ...base, go, where: [...where, name], sec: sec.id, hidden: hid };
    editSlots(s, T.fields, []).forEach((slot) => add({ ...slot, hidden: slot.hidden || partHidden(s, slot, hostEyebrows, galleryTitlesHidden(cfg)) }, b2));
    const cta = s.ctaBlock && typeof s.ctaBlock === 'object' ? s.ctaBlock : null;
    if (cta && (cta.show || withHidden)) {
      const b3 = s.hideButtons || !cta.show ? { ...b2, hidden: true } : b2;
      add({ obj: cta, key: 'text', kind: 'area', label: 'Call to action text', path: ['Call to action text'] }, b3);
      if (cta.button && typeof cta.button === 'object') add({ obj: cta.button, key: 'label', kind: 'text', label: 'Call to action button', path: ['Call to action button'] }, b3);
    }
  };

  const siteEye = siteEyebrowsHidden(cfg);
  (cfg.pages || []).forEach((p) => {
    if (!p || typeof p !== 'object') return;
    const hidden = !isOpen('page', p.id) || /-previous$/.test(p.id);
    const base = { where: ['Page: ' + (P(p.title) || p.id)], go: { panel: 'pages', sel: p.id }, page: p.id, hidden };
    add({ obj: p, key: 'title', kind: 'text', label: 'Page title', path: ['Page title'] }, base);
    (p.sections || []).forEach((s) => sectionRows(s, base, !!p.hideEyebrows || siteEye));
  });
  (cfg.modals || []).forEach((m) => {
    if (!m || typeof m !== 'object') return;
    const hidden = !isOpen('modal', m.id);
    const base = { where: ['Pop-up: ' + (P(m.name) || P(m.title) || m.id)], go: { panel: 'modals', sel: m.id }, modal: m.id, hidden };
    editSlots(m, modalFields(m), []).forEach((slot) => add({ ...slot, hidden: slot.hidden || ((m.hideEyebrows || siteEye) && slot.key === 'kicker') }, base));
    (m.sections || []).forEach((s) => sectionRows(s, base, !!m.hideEyebrows || siteEye));
  });
  (cfg.flows || []).forEach((f) => {
    if (!f || typeof f !== 'object') return;
    const base = { where: ['Flow: ' + (P(f.name) || f.id)], go: { panel: 'flows', sel: f.id }, hidden: !isOpen('flow', f.id) };
    (f.items || []).forEach((it, i) => {
      if (!it || typeof it !== 'object') return;
      const nm = P(it.label) || 'Item ' + (i + 1);
      add({ obj: it, key: 'label', kind: 'text', label: 'Label', path: [nm, 'Label'] }, base);
      add({ obj: it, key: 'detail', kind: 'area', label: 'Panel text', path: [nm, 'Panel text'] }, base);
      add({ obj: it, key: 'ctaLabel', kind: 'text', label: 'Panel button label', path: [nm, 'Panel button label'] }, base);
    });
  });
  (cfg.needs || []).forEach((n) => { // client needs (needs.js): the solution finder's cards and pop-ups
    if (!n || typeof n !== 'object') return;
    const base = { where: ['Client need: ' + (P(n.title) || n.id)], go: { panel: 'needs', sel: n.id }, hidden: !!n.hidden };
    [['title', 'text', 'Name'], ['text', 'area', 'Short line'], ['desc', 'area', 'Longer text']].forEach(([key, kind, label]) => add({ obj: n, key, kind, label, path: [label] }, base));
  });
  (cfg.categories || []).forEach((c) => { // a service's own kind of pop-up (tablemodel.js)
    const p = c && c.popKind && c.pop; if (!p || typeof p !== 'object') return;
    const base = { where: ['Service: ' + (P(c.label) || c.id), 'Its pop-up'], go: { panel: 'categories', sel: c.id }, hidden: !!c.off };
    const keys = { compare: [['beforeLabel', 'text', 'Before words'], ['afterLabel', 'text', 'After words']], name: [['plate', 'text', 'Words on the picture'], ['ask', 'text', 'Line over the box']] }[c.popKind] || [];
    keys.forEach(([key, kind, label]) => { if (P(p[key])) add({ obj: p, key, kind, label, path: [label] }, base); }); // empty = the built-in words
    if (c.popKind === 'pick' || c.popKind === 'steps') (p.items || []).forEach((it) => { if (!it || typeof it !== 'object') return; [['title', 'text', 'Name'], ['text', 'area', 'Line']].forEach(([key, kind, label]) => { if (P(it[key])) add({ obj: it, key, kind, label, path: [P(it.title) || label, label] }, { ...base, hidden: base.hidden || !!it.hidden }); }); });
  });
  (cfg.branches || []).forEach((b) => { // company branches (branches.js)
    if (!b || typeof b !== 'object') return;
    const base = { where: ['Branch: ' + (P(b.title) || b.id)], go: { panel: 'branches', sel: b.id }, hidden: !!b.hidden };
    [['title', 'text', 'Name'], ['what', 'text', 'What it is'], ['address', 'area', 'Address'], ['hours', 'area', 'Working hours']].forEach(([key, kind, label]) => { if (P(b[key])) add({ obj: b, key, kind, label, path: [label] }, base); }); // empty ones are the editor's own facts, never something to write
  });
  (((cfg.shop || {}).print || {}).products || []).forEach((p) => { // print order forms (printforms.js)
    const nm = P(p.title) || p.id, base = { where: ['Print order form: ' + nm], go: { panel: 'printForms', sel: p.id }, hidden: !!p.hidden };
    [['title', 'text', 'Name'], ['text', 'area', 'Short line']].forEach(([key, kind, label]) => add({ obj: p, key, kind, label, path: [label] }, base));
    if (p.v3 && P(p.v3.name)) add({ obj: p.v3, key: 'name', kind: 'text', label: 'Name printed on it', path: ['In 3D'] }, base);
    (p.groups || []).forEach((g) => { const b = { ...base, hidden: base.hidden || !!g.hidden };
      add({ obj: g, key: 'label', kind: 'text', label: 'Question', path: [P(g.label), 'Question'] }, b);
      (g.options || []).forEach((o) => { if (P(o.help)) add({ obj: o, key: 'help', kind: 'text', label: 'Line under a choice', path: [P(g.label), P(o.label)] }, { ...b, hidden: b.hidden || !!o.hidden }); });
      (g.options || []).forEach((o) => { if (P(o.why)) add({ obj: o, key: 'why', kind: 'text', label: 'Why it can\'t be chosen', path: [P(g.label), P(o.label)] }, { ...b, hidden: b.hidden || !!o.hidden }); });
      if (P(g.help)) add({ obj: g, key: 'help', kind: 'text', label: 'Help', path: [P(g.label), 'Help'] }, b);
      (g.options || []).forEach((o) => { if (/[^\d\s.,×x+-]/.test(P(o.label))) add({ obj: o, key: 'label', kind: 'text', label: 'Choice', path: [P(g.label), 'Choice'] }, { ...b, hidden: b.hidden || !!o.hidden }); }); });
  });
  if (cfg.shop && cfg.shop.print && P(cfg.shop.print.note)) add({ obj: cfg.shop.print, key: 'note', kind: 'text', label: 'Price note', path: ['Price note'] }, { where: ['Print order forms'], go: { panel: 'printForms' }, hidden: false });
  (cfg.posts || []).forEach((p) => {
    if (!p || typeof p !== 'object') return;
    const base = { where: ['Blog: ' + (P(p.title) || p.slug || p.id)], go: { panel: 'blog', sel: p.id }, hidden: !p.published };
    [['title', 'text', 'Title'], ['excerpt', 'area', 'Short summary'], ['body', 'prose', 'Body']].forEach(([key, kind, label]) => add({ obj: p, key, kind, label, path: [label] }, base));
  });
  /* the site's own words: footer, brand line, bottom menu labels… (any two-language box under these parts) */
  const own = (obj, where, go, path = []) => {
    if (!obj || typeof obj !== 'object') return;
    Object.keys(obj).forEach((k) => {
      const v = obj[k];
      if (isTx(v) && !SKIP_KEYS.has(k)) add({ obj, key: k, kind: Array.isArray(v.en) || Array.isArray(v.ar) ? 'strings' : 'text', label: pretty(k), path: [...path, pretty(k)] }, { where, go, hidden: false });
      else if (v && typeof v === 'object' && !isTx(v)) own(v, where, go, Array.isArray(obj) ? [...path, 'Item ' + (+k + 1)] : [...path, pretty(k)]);
    });
  };
  own(cfg.site, ['Site basics'], { panel: 'site' });
  if (cfg.bottomBar && cfg.bottomBar.show) own(cfg.bottomBar, ['Phone bottom menu'], { panel: 'bottomBar' });
  if (cfg.waButton && cfg.waButton.show) own(cfg.waButton, ['WhatsApp button'], { panel: 'waButton' });
  return rows;
}
/** Kinds of box that can be listed as empty (one line, a paragraph, long text). */
const EMPTY_KINDS = new Set(['text', 'area', 'prose']);
const pretty = (k) => String(k).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase());

/** Rows grouped by their first place (a page, modal, flow…), keeping the order. */
export function groupGaps(rows) {
  const g = new Map();
  rows.forEach((r) => { const k = r.where[0] || 'Site'; if (!g.has(k)) g.set(k, []); g.get(k).push(r); });
  return [...g.entries()].map(([name, list]) => ({ name, go: { ...list[0].go, section: undefined }, page: list[0].page, modal: list[0].modal, rows: list }));
}

/** Counts for the chips: { all, ar, en, both } (both = empty in both languages). */
export function gapCounts(rows) {
  const n = (k) => rows.filter((r) => r.need === k).length;
  return { all: rows.length, ar: n('ar'), en: n('en'), both: n('both') };
}

/** The places the rows come from, in order, for the "Show" picker: [{ name, n }]. */
export function gapPlaces(rows) {
  const m = new Map();
  rows.forEach((r) => { const k = r.where[0] || 'Site'; m.set(k, (m.get(k) || 0) + 1); });
  return [...m.entries()].map(([name, n]) => ({ name, n }));
}

/** Writes one language into a box (the other language is kept as it is). lang: 'en' or 'ar' (default: the one missing). */
export function fillGap(row, value, lang = row.need === 'both' ? 'en' : row.need) {
  const v = row.obj[row.key];
  const r = readBox(v, row.kind);
  const val = String(value ?? '');
  if (row.kind === 'strings') {
    const lines = val.split('\n').map((s) => s.trim()).filter(Boolean);
    const en = lang === 'en' ? lines : r.en.split('\n').filter(Boolean), ar = lang === 'ar' ? lines : r.ar.split('\n').filter(Boolean);
    if (Array.isArray(v) && v.some(isTx) && en.length === ar.length) { row.obj[row.key] = en.map((e, i) => ({ en: e, ar: ar[i] })); return; }
    row.obj[row.key] = { en, ar }; return;
  }
  row.obj[row.key] = lang === 'ar' ? { en: r.en, ar: val } : { en: val, ar: r.ar };
}

/** What the preview needs to mark the parts on a page or modal: [{ sec, text, need }] (text cut to 120 characters). */
export function previewMarks(rows, { page = '', modal = '' } = {}) {
  return rows.filter((r) => (modal ? r.modal === modal : r.page === page) && !r.hidden && r.text.trim())
    .map((r) => ({ sec: r.sec, modal: r.modal, text: r.text.replace(/\s+/g, ' ').trim().slice(0, 120), need: r.need }));
}
