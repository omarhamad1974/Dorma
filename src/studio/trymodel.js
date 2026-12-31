/* ================= TRY BEFORE YOU PICK · WHAT THE FLOATING PREVIEW SHOWS =================
   Pure rules (no DOM; tests/trymodel.test.ts) for trypanel.js: while a list of looks is open in the studio, a small
   floating preview shows the choice under the pointer on a real part of the site. The draft is never changed here.

   - FAMILIES: which lists get a preview, and what kind of section shows that choice best (cards, buttons, titles…).
   - locate(cfg, obj): where the setting being changed lives: a section, a page, a pop-up, a saved section or the site.
   - tryCopy(cfg, change, undo): a copy of the draft with the choice in it (the change is made, copied and taken back).
   - tryScene(cfg, where, family): that copy with one extra page holding only the part that shows the choice. */
import { sectionFromTemplate } from './blocks';
import { styleKind } from './secstyle';
import { samplePics, fillPics } from './styleguide';

/** The preview page's id (never saved). */
export const TRY_PAGE = 'try-preview';

/** Visual list (typepick.js kind) → what its choices change. Lists that are not here open as before, without a preview. */
export const FAMILIES = {
  cardLook: 'cards', cardRound: 'cards', cardSpace: 'cards', cardSpacePhone: 'cards', cardDesc: 'cards', cardHover: 'cardHover',
  btnLook: 'buttons', ctaStyle: 'buttons',
  headStyle: 'titles',
  imageShape: 'pictures', imageHover: 'picHover', featherStyle: 'pictures', frame: 'pictures',
  photoTone: 'pictures', photoBlend: 'pictures', photoGlow: 'pictures', photoGlass: 'pictures',
  edgeShape: 'edges', rhythm: 'page',
};
/** Choices that only show on phones open at phone width; hover choices play the hover by themselves. */
export const isPhoneKind = (kind) => kind === 'cardSpacePhone';
export const isHoverFamily = (f) => f === 'cardHover' || f === 'picHover';

/* Section types that show a family well, best first. */
const SHOWS = {
  cards: ['cards', 'grid', 'features'], cardHover: ['cards', 'grid', 'features'],
  buttons: ['cta', 'imageText', 'about', 'division'], titles: ['about', 'cta', 'cards', 'grid', 'features'],
  pictures: ['imageText', 'about', 'division', 'cards', 'grid'], picHover: ['imageText', 'about', 'division', 'cards', 'grid'],
};
/* The built-in samples used when the site has no section of that kind yet (block templates, sample words only). */
const SAMPLES = {
  cards: ['cards-3'], cardHover: ['cards-3'], buttons: ['cta'], titles: ['about-statement'], pictures: ['image-left'], picHover: ['image-left'],
  edges: ['cards-3', 'cta'], look: ['image-left', 'cards-3', 'cta'], page: ['image-left', 'cards-3', 'cta'],
};
/** Own look keys taken off a borrowed section, so a site or page choice shows on it (a section's own look would hide it). */
const OWN = ['cardLook', 'cardRound', 'cardSpace', 'cardSpacePhone', 'cardDesc', 'cardHover', 'btnLook', 'headStyle', 'headIn', 'imgfx', 'backdrop', 'edgeTop', 'edgeBottom', 'edgeSize', 'edgeFlip', 'cardOwn', 'cardBg', 'bgPic', 'arrange'];

const OPENERS = new Set(['hero', 'heroCarousel', 'hero3d', 'modelHero', 'forCover', 'spotCover', 'pageBanner']);
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const clone = (o) => JSON.parse(JSON.stringify(o));
const words = (v) => (isObj(v) ? v.en || v.ar || '' : v || '');

/** Is `obj` this object or anywhere inside it? */
function holds(root, obj, depth = 0) {
  if (root === obj) return true;
  if (!root || typeof root !== 'object' || depth > 9) return false;
  return Object.values(root).some((v) => v && typeof v === 'object' && holds(v, obj, depth + 1));
}

/**
 * Where the settings object being edited lives in the draft.
 * @returns {{ level: 'section'|'page'|'modal'|'block'|'site'|'none', page?: string, sec?: string, modal?: string, block?: string }}
 */
export function locate(cfg, obj) {
  if (!isObj(obj)) return { level: 'none' };
  for (const p of (cfg && cfg.pages) || []) {
    if (!holds(p, obj)) continue;
    const s = (p.sections || []).find((x) => holds(x, obj));
    return s ? { level: 'section', page: p.id, sec: s.id } : { level: 'page', page: p.id };
  }
  for (const m of (cfg && cfg.modals) || []) {
    if (!holds(m, obj)) continue;
    const s = (m.sections || []).find((x) => holds(x, obj));
    return s ? { level: 'section', modal: m.id, sec: s.id } : { level: 'modal', modal: m.id };
  }
  const b = ((cfg && cfg.blocks) || []).find((x) => holds(x, obj));
  if (b) return { level: 'block', block: b.id };
  return holds(cfg && cfg.theme, obj) || holds(cfg && cfg.motion, obj) ? { level: 'site' } : { level: 'none' }; // a Library picture, a Social post…: no page shows it
}

/** A copy of the draft with a choice in it: change() is made on the draft itself, copied, and undo() takes it straight back. */
export function tryCopy(cfg, change, undo) {
  try { change(); return clone(cfg); } finally { undo(); }
}
/** The same for one key of one settings object (obj[key] = value). */
export function tryValue(cfg, obj, key, value) {
  const had = Object.prototype.hasOwnProperty.call(obj, key), was = obj[key];
  return tryCopy(cfg, () => { obj[key] = value; }, () => { if (had) obj[key] = was; else delete obj[key]; });
}

const hasPicture = (s) => !!s.media || (s.items || []).some((i) => i && i.media);
const hasButton = (s) => !!(s.button && words(s.button.label));
/** Does this section show the family (it has cards, a picture, a button, a title…)? */
function shows(s, family) {
  const types = SHOWS[family];
  if (!isObj(s) || s.hidden || s.previewOnly || !types || !types.includes(s.type)) return false;
  if (family === 'cards' || family === 'cardHover') return (s.items || []).filter((i) => i && !i.hidden && (i.media || words(i.text) || words(i.desc))).length > 1; // bare rows of words show a card look badly
  if (family === 'buttons') return hasButton(s) && !s.hideButtons && !['link', 'text'].includes(styleKind(s));
  if (family === 'titles') return !!words(s.title);
  return hasPicture(s);
}
/** The best section for a family in one list, or null. */
function bestIn(list, family) {
  for (const t of SHOWS[family] || []) { const s = (list || []).find((x) => x && x.type === t && shows(x, family)); if (s) return s; }
  return null;
}

/** A section borrowed for a site or page choice: a copy with a few items and no look of its own for these settings. */
function borrow(s, id) {
  const x = clone(s);
  OWN.forEach((k) => { delete x[k]; });
  if (isObj(x.style)) { if (x.style.kind) x.style = x.style.kind; else delete x.style; }
  if (Array.isArray(x.items) && x.items.length > 3) x.items = x.items.slice(0, 3);
  delete x.anchor; delete x.previewOnly; x.hidden = false; x.id = id;
  return x;
}
function samples(cfg, family) {
  const pics = samplePics(cfg);
  return (SAMPLES[family] || SAMPLES.cards).map((t, i) => { const s = sectionFromTemplate(t); return s ? { ...fillPics(s, pics, i * 3), id: 'try-s' + i } : null; }).filter(Boolean);
}
/** Sections for a site choice: the site's own when it has a fitting one (home page first), else the built-in sample. */
function siteSections(cfg, family) {
  const home = cfg.site && cfg.site.homePage;
  const pages = [...(cfg.pages || [])].filter((p) => p && p.id !== TRY_PAGE && !p.spot).sort((a, b) => (b.id === home ? 1 : 0) - (a.id === home ? 1 : 0));
  const all = pages.flatMap((p) => p.sections || []);
  if (SHOWS[family]) { const s = bestIn(all, family); return s ? [borrow(s, 'try-s0')] : samples(cfg, family); }
  const parts = family === 'edges' || family === 'backdrop' ? ['cards', 'buttons'] : ['cards', 'buttons', 'pictures'];
  const used = new Set();
  return parts.map((f, i) => { const s = bestIn(all.filter((x) => !used.has(x)), f); if (s) { used.add(s); return borrow(s, 'try-s' + i); } const t = samples(cfg, f)[0]; return t ? { ...t, id: 'try-s' + i } : null; }).filter(Boolean);
}
/** Sections for a choice about one page: its own first ones, or the fitting one. */
function pageSections(cfg, page, family) {
  const vis = (page.sections || []).filter((s) => isObj(s) && !s.hidden && !s.previewOnly);
  if (family === 'page' || family === 'look') { // page themes and rhythm leave the big opening pictures alone: start below them
    const rest = vis.filter((s) => !OPENERS.has(s.type)); return rest.length > 1 ? rest.slice(0, 5) : [...rest, ...siteSections(cfg, 'page')];
  }
  if (family === 'edges' || family === 'backdrop') return vis.length > 1 ? vis.slice(0, 3) : siteSections(cfg, family);
  const s = bestIn(vis, family);
  return s ? [borrow(s, 'try-s0')] : siteSections(cfg, family);
}

/**
 * What the floating preview shows.
 * @param {any} cfg a copy with the choice in it (tryCopy / tryValue); it is changed here
 * @param {ReturnType<typeof locate>} where
 * @param {string} family from FAMILIES, or 'look' (whole palette or style)
 * @param {{ mode?: 'dark'|'light' }} [o] show the site in this colour mode
 * @returns {{ cfg: any, page: string, sec: string }} sec = the section that carries the choice
 */
export function tryScene(cfg, where, family, { mode = '' } = {}) {
  const page = (cfg.pages || []).find((p) => p && p.id === where.page) || null;
  let secs = [], at = '', host = {};
  if (where.level === 'section' || where.level === 'block') {
    const m = where.modal ? (cfg.modals || []).find((x) => x && x.id === where.modal) : null;
    const list = where.level === 'block' ? [{ id: 'try-b', type: 'block', blockId: where.block }] : ((page || m || {}).sections || []);
    const i = where.level === 'block' ? 0 : list.findIndex((s) => s && s.id === where.sec), s = list[i];
    if (s) {
      if (page) host = page;
      const near = (d) => { for (let n = i + d; n >= 0 && n < list.length; n += d) if (list[n] && !list[n].hidden && !list[n].previewOnly) return [list[n]]; return []; };
      secs = family === 'edges' ? [...near(-1), s, ...near(1)] : [s];
      at = s.id;
    }
  } else if (where.level === 'page' && page) { host = page; secs = pageSections(cfg, page, family); }
  if (!secs.length) secs = siteSections(cfg, family);
  secs = secs.map((s) => { const x = clone(s); x.hidden = false; delete x.anchor; delete x.previewOnly; return x; });
  if (family === 'edges' && secs.length > 1 && !secs.some((s) => isObj(s.style) && s.style.bg)) tint(cfg, secs[secs.length > 2 ? 1 : 0]);
  const hoverish = isHoverFamily(family);
  const one = { ...clone({ ...host, sections: [] }), id: TRY_PAGE, title: { en: 'Preview', ar: 'معاينة' }, nav: false, hideCrumbs: true, layout: 'cinematic', motionLevel: hoverish ? 'subtle' : 'static', sections: secs };
  delete one.spot; delete one.slug; delete one.banner;
  cfg.pages = [...(cfg.pages || []).filter((p) => p && p.id !== TRY_PAGE), one];
  if (mode) cfg.colorMode = { ...(cfg.colorMode || {}), toggle: false, default: mode };
  return { cfg, page: TRY_PAGE, sec: at || secs[0].id };
}
/* An edge between two sections of one colour can't be seen: the first one gets the site's panel colour in the preview only. */
function tint(cfg, s) {
  const T = cfg.theme || {};
  s.style = { ...(isObj(s.style) ? s.style : typeof s.style === 'string' ? { kind: s.style } : {}), custom: true, bg: T.accent || '#2a8fe0', bgAlpha: .3 };
}

