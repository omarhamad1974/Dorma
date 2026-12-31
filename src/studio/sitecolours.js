/* ================= USE MY SITE COLOURS =================
   One press takes the own colours of a section, a page or a pop-up away, so it shows the site's colours again. Only
   colours change: sizes, fonts, spacing, layout, motion, words and pictures stay (that is "Reset to site style",
   sitestyle.js). Meant for new designs from Da Vinci, whose wilder levels bring colours of their own.
   - toSiteColours(cfg, target): { n: how many colours went, linked: linked saved sections left alone }.
     target = { kind:'section', sec } | { kind:'page', page } | { kind:'modal', modal }, as in sitestyle.js.
   - A colour left empty in the studio means "the site's colour"; every such setting is emptied. Colours that belong to a
     thing (a paper bag, the shade over a picture, the background picture) stay.
   - A site style (On the wall, On screen…) may bring colours of its own for all its pages: `theme.<style>.site` turns
     them off (stylekit.js styleColours). ownStyleColours() says whether a style has any.
   Pure: no DOM. Tested in tests/sitecolours.test.ts. */
import { SECTION_TYPES } from './data';
import { ownLook, clearOwnValue } from './sitestyle';
import { sectionColour, clearSectionColour } from './quickbg';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const hexOk = (v) => typeof v === 'string' && /^#[\da-f]{3,8}$/i.test(v);
const list = (v) => (Array.isArray(v) ? v.filter(isObj) : []);

/** Empties colour keys of an object. */
function empty(o, keys) { let n = 0; if (isObj(o)) keys.forEach((k) => { if (hexOk(o[k])) { o[k] = ''; n++; } }); return n; }
/** A colour filter with colours of its own follows the site's filter again. */
function plainFilter(o, key) { if (!isObj(o) || !isObj(o[key]) || !o[key].mode || o[key].mode === 'default' || o[key].mode === 'none') return 0; o[key] = { mode: 'default' }; return 1; }
/** A card's own colour goes; its own picture stays. */
function cardColour(holder, key) { const b = isObj(holder) && holder[key]; if (!isObj(b) || !hexOk(b.color)) return 0; if (b.media) b.color = ''; else delete holder[key]; return 1; }

/** The colours among the own look settings (sitestyle.js) of a target. */
function lookColours(t, holder) {
  let n = 0;
  ownLook(null, t).forEach((r) => {
    if (r.how === 'color') { clearOwnValue(holder, r.id); n++; } else if (r.id.endsWith('overlay')) { clearOwnValue(holder, r.id); n++; } else if (r.id.endsWith('.bgAlpha')) clearOwnValue(holder, r.id);
  });
  return n;
}

/** The colour settings a section type offers, in its lists too. */
function fieldColours(o, fields) {
  let n = 0;
  (fields || []).forEach(([key, kind, , opts]) => {
    if (kind === 'color' && opts && opts.optional) n += empty(o, [key]);
    else if (kind === 'overlay') n += plainFilter(o, key);
    else if (kind === 'list' && opts && opts.fields) list(o[key]).forEach((it) => { n += fieldColours(it, opts.fields); });
  });
  return n;
}

function sectionColours(sec) {
  if (!isObj(sec) || sec.type === 'block') return 0;
  let n = 0;
  if (sectionColour(sec)) { clearSectionColour(sec); n++; }
  n += lookColours({ kind: 'section', sec }, sec);
  n += empty(sec, ['shapeColor', 'lineColor']) + empty(sec.bgfx, ['color', 'color2']) + empty(sec.backdrop, ['color', 'color2']);
  if (isObj(sec.imgfx)) n += empty(sec.imgfx.look, ['duoDark', 'duoLight', 'blendColor', 'glowA', 'glowB']);
  n += cardColour(sec, 'cardBg');
  if (isObj(sec.cardOwn)) { Object.keys(sec.cardOwn).forEach((k) => { n += cardColour(sec.cardOwn, k); }); if (!Object.keys(sec.cardOwn).length) delete sec.cardOwn; }
  if (sec.freshPaint === 'own' || sec.freshPaint === 'orange') { sec.freshPaint = ''; n++; }
  empty(sec, ['freshA', 'freshB', 'freshC']);
  n += fieldColours(sec, (SECTION_TYPES[sec.type] || {}).fields);
  const items = [...list(sec.items), ...list(sec.groups).flatMap((g) => list(g.items))];
  items.forEach((it) => { n += empty(it, ['headIconColor', 'iconColor']) + plainFilter(it, 'imageOverlay') + cardColour(it, 'cardBg'); });
  if (sec.type === 'heroCarousel') list(sec.slides).forEach((x) => { if (isObj(x.look)) n += lookColours({ kind: 'section', sec: { type: 'heroCarousel', look: x.look } }, x); });
  if (sec.type === 'freeLayout') list(sec.boxes).forEach((b) => { n += empty(b, ['color']); });
  return n;
}

export function toSiteColours(cfg, t) {
  if (!t) return { n: 0, linked: 0 };
  if (t.kind === 'section') return { n: sectionColours(t.sec), linked: 0 };
  const o = t.kind === 'page' ? t.page : t.modal; if (!isObj(o)) return { n: 0, linked: 0 };
  let n = lookColours(t, o) + empty(o.backdrop, ['color', 'color2']);
  if (isObj(o.deco)) ['itemIconColor', 'itemTitleColor'].forEach((k) => { if (hexOk(o.deco[k])) { delete o.deco[k]; n++; } });
  list(o.sections).forEach((s) => { n += sectionColours(s); });
  return { n, linked: list(o.sections).filter((s) => s.type === 'block').length };
}
