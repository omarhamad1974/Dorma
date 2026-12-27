/* ================= CAROUSELS ARE SECTIONS =================
   A hero carousel is edited on its page like any other section (24 Dec, Omar): its slides first, then folds with the same
   names every section has. This file is the pure part: which fold each carousel setting sits in, and where a carousel is
   in the studio. admin.js carouselBody draws it; Design → Carousels holds what every carousel shares. */
import { WORD_KEYS_CAROUSEL } from './herowords';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

/** Fold → the keys of SECTION_TYPES.heroCarousel in it. A key no fold knows goes to Layout, so a new setting always shows. */
export const CAROUSEL_FOLDS = {
  slides: ['slides'],
  source: ['source', 'category', 'levels', 'ownChoice', 'linkTo', 'linkLabel', 'lineFrom'],
  words: WORD_KEYS_CAROUSEL,
  text: ['look', 'fresh', 'freshPaint', 'freshA', 'freshB', 'freshC'],
  pictures: ['defaultMedia', 'defaultMobileMedia', 'layout', 'sideShape', 'sideColor', 'sideBg', 'sideSize', 'useCutout'],
  motion: ['change', 'dotSize', 'hallBg', 'hallGates', 'hallDots', 'hallMirror', 'steps', 'autoplay', 'timing', 'replayFlow', 'sound', 'volume'],
  object: ['object', 'objModel', 'objSkins', 'objMove', 'objSide', 'objSize', 'objSizePhone', 'objBehind', 'objBg', 'objPhones'],
  layout: ['height', 'heightPx', 'controls', 'arrowsPhone', 'counter', 'nextLabel', 'hud'],
  link: ['flowId'],
};
/** The carousel's fields, sorted into the folds above. @param {any[]} fields @returns {Record<string, any[]>} */
export function carouselFolds(fields) {
  const known = new Set(Object.values(CAROUSEL_FOLDS).flat()), out = {};
  Object.entries(CAROUSEL_FOLDS).forEach(([k, keys]) => { out[k] = fields.filter((f) => keys.includes(f[0]) || (k === 'layout' && !known.has(f[0]))); });
  return out;
}

/** Where a carousel is edited: its page, with its section open. No id: the first carousel, the home page's when it has one. */
export function carouselPlace(cfg, id = '') {
  const pages = ((cfg && cfg.pages) || []).filter(isObj), home = cfg && cfg.site && cfg.site.homePage;
  const list = id ? pages : [...pages.filter((p) => p.id === home), ...pages.filter((p) => p.id !== home)];
  for (const p of list) {
    const s = (p.sections || []).find((x) => isObj(x) && x.type === 'heroCarousel' && (!id || x.id === id));
    if (s) return { panel: 'pages', sel: p.id, section: s.id };
  }
  return null;
}
/** A place in the studio, brought up to date: a carousel saved as recent or pinned while carousels had their own tab opens on
    its page; first:'heroCarousel' (how-tos, the Hero slides tile) finds the first carousel. */
export function placeNow(cfg, go) {
  if (!isObj(go)) return go;
  const { first, ...rest } = go;
  const at = go.panel === 'carousels' && go.sel ? carouselPlace(cfg, go.sel) : first === 'heroCarousel' ? carouselPlace(cfg) : null;
  return at ? { ...rest, ...at } : rest;
}
