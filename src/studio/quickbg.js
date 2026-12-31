/* ================= QUICK BACKGROUND: SECTION, ALL CARDS, ONE CARD =================
   The rules behind the "Background" box (quickbgpanel.js): first thing in Edit on page and at the top of every section
   in Pages. One place for the colour or picture behind a section, behind every card in it, or behind one card.
   Where it is kept:
   - section colour: `sec.style.bg` / `bgAlpha` (the section's own Look, as before), `style.tone:'auto'` = words adapt
   - section picture: `sec.bgPic {media, shade, shadeColor, blur, tone}`
   - every card in the section: `sec.cardBg {color, media, shade, shadeColor, blur, tone}`
   - one card: the same object on the item (`item.cardBg`), or `sec.cardOwn[<service id>]` for cards that fill themselves
     from the services tree.
   Words on it stay readable: toneVars() gives the text, line, panel and pop colours of the site's dark or light side,
   whichever reads best on the new background. A colour the section sets itself always wins. `tone:'off'` leaves them alone.
   Pure: no DOM. Drawn by quickbgsite.js. Tested in tests/quickbg.test.ts. */
import { hexOk, contrast, rgbOf, shade as shadeHex } from './palettes';
import { globalText } from './textlook';
import { lookStyle, styleKind } from './secstyle';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const clamp = (v, a, b, d) => { const n = +v; return v === '' || v == null || isNaN(n) ? d : Math.max(a, Math.min(b, n)); };
const rgba = (hex, a) => 'rgba(' + rgbOf(hex).join(',') + ',' + a + ')';

/** The shade over a picture when no colour is chosen. */
export const DARK_SHADE = '#05070c';
export const LIGHT_SHADE = '#ffffff';
/** Sections that are a full picture already: their own picture is the background. */
const FULL = new Set(['hero', 'heroCarousel', 'hero3d', 'forCover', 'spotCover', 'pageBanner', 'banner', 'block']);
/** Sections made of cards. */
const CARDS = new Set(['grid', 'cards', 'features', 'quotes', 'catalog', 'blog', 'team', 'steps', 'bento', 'services', 'shop', 'related', 'materials', 'finder', 'printForms', 'branches']);
/** Sections whose cards are typed one by one (sec.items), so one card can have its own. */
const ITEMS = new Set(['grid', 'cards', 'features', 'quotes', 'catalog', 'team', 'steps', 'bento']);

export const canSectionBg = (sec) => !!sec && !FULL.has(sec.type);
export const canCardBg = (sec) => !!sec && CARDS.has(sec.type) && !(sec.type === 'services' && ['hub', 'index', 'zigzag', 'numbers', 'honeycomb', 'folders'].includes(sec.layout)); // those Services designs are rows or a map, not cards
/** Designs where a card can be one full photo with white words on it: that photo stays the card's background. */
export const photoCards = (sec) => !!sec && ((sec.type === 'services' && ['tiles', 'mosaic', 'feature', 'panels'].includes(sec.layout)) || (sec.type === 'bento' && !['below', 'panel'].includes(sec.look)) || (sec.type === 'cards' && styleKind(sec) === 'overlay'));
export const canItemBg = (sec, item) => !!sec && ITEMS.has(sec.type) && Array.isArray(sec.items) && (item === undefined || sec.items.includes(item));

/** A background with every key valid, or null when it has neither a colour nor a picture. */
export function cleanBg(o) {
  if (!isObj(o)) return null;
  const color = hexOk(o.color) ? o.color : '', media = typeof o.media === 'string' ? o.media : '';
  if (!color && !media) return null;
  return { color, media, shade: clamp(o.shade, 0, 0.95, 0.5), shadeColor: hexOk(o.shadeColor) ? o.shadeColor : DARK_SHADE, blur: clamp(o.blur, 0, 20, 0), tone: o.tone === 'off' ? 'off' : 'auto' };
}

/**
 * The background of one card: its own, else the one for every card in the section.
 * @param {any} sec @param {{ item?: any, svc?: string }} at
 */
export function cardBgFor(sec, { item = null, svc = '' } = {}) {
  return cleanBg(item && item.cardBg) || cleanBg(svc && isObj(sec.cardOwn) ? sec.cardOwn[svc] : null) || cleanBg(sec && sec.cardBg);
}

/** The solid colour that words sit on, or '' when the words should be left alone. */
export function wordsOn(bg) {
  const b = cleanBg(bg); if (!b || b.tone === 'off') return '';
  if (b.media) return b.shade > 0 ? b.shadeColor : DARK_SHADE;
  return b.color;
}
/** The same for a whole section: its picture, else its own colour when that is nearly solid and asked to adapt. */
export function sectionWordsOn(sec) {
  const pic = cleanBg(sec && sec.bgPic);
  if (pic && pic.media) return wordsOn(pic);
  const s = sec && sec.style;
  return isObj(s) && s.custom && s.tone === 'auto' && hexOk(s.bg) && clamp(s.bgAlpha, 0, 1, 1) >= 0.6 ? s.bg : '';
}

const best = (bg, min, list) => list.find((c) => hexOk(c) && contrast(c, bg) >= min);
/**
 * CSS variables that keep words, lines, cards and buttons readable on a solid colour. The site's own dark or light
 * colours are used where they read well; else white or near black.
 * @param {any} theme cfg.theme
 * @param {string} bg the colour behind the words
 * @returns {{ light: boolean, vars: Record<string,string> }} light: true when the background is a light one
 */
export function toneVars(theme, bg) {
  const T = theme || {}, L = isObj(T.light) ? T.light : {};
  const light = contrast('#0b1630', bg) >= contrast('#ffffff', bg);
  const D = light ? { fg: L.fg, heading: L.heading, panel: hexOk(L.panel) ? L.panel : '#ffffff', accent: hexOk(L.accent) ? L.accent : '#0072bc' }
    : { fg: T.fg, heading: T.heading, panel: hexOk(T.panel) ? T.panel : '#0b1630', accent: T.accent };
  const fg = best(bg, 4.5, [D.fg, light ? '#0b1630' : '#ffffff']) || (light ? '#000000' : '#ffffff');
  const accent = best(bg, 3, [D.accent, light ? T.accent : L.accent]) || fg;
  const g = globalText(T, light), sub = best(bg, 4.5, [g.sub]), text = best(bg, 4.5, [g.text]), icon = best(bg, 3, [g.icon]);
  /* a mid-tone background leaves little room: softer text only where the contrast allows it */
  const soft = contrast(fg, bg) >= 8 ? 0.74 : 0.92;
  return { light, vars: {
    '--ink': bg, '--panel': D.panel, '--fg': fg, '--heading': best(bg, 4.5, [D.heading]) || fg,
    '--muted': rgba(fg, soft), '--faint': rgba(fg, 0.2), '--glass': rgba(fg, 0.07),
    '--accent': accent, '--on-accent': best(accent, 4.5, ['#0b1630', '#ffffff']) || '#000000', '--hover': accent, '--accent-soft': rgba(accent, 0.14), '--accent-line': rgba(accent, 0.55), '--accent-glow': rgba(accent, 0.4),
    '--sub-c': sub || rgba(fg, soft), '--text-c': text || rgba(fg, soft), '--icon-c': icon || accent } };
}
/** Leaves out what the section sets itself (its Look's colours and its icon colour). */
export function withoutOwn(vars, sec) {
  const s = sec && isObj(sec.style) && sec.style.custom ? sec.style : {}, out = { ...vars };
  const drop = (on, ...keys) => { if (hexOk(on)) keys.forEach((k) => delete out[k]); };
  drop(s.title, '--heading'); drop(s.text, '--fg', '--muted', '--text-c'); drop(s.sub, '--sub-c');
  drop(s.accent, '--accent', '--hover', '--accent-soft', '--accent-line', '--accent-glow');
  drop(s.icon, '--icon-c'); drop(sec && sec.headIconColor, '--icon-c');
  return out;
}

/* ---------- changing it (the studio box) ---------- */
const BG_STYLE = ['bg', 'bgAlpha', 'bgBase', 'bgShade', 'tone'];
/** The section's own colour in use, or ''. */
export const sectionColour = (sec) => (sec && isObj(sec.style) && sec.style.custom && hexOk(sec.style.bg) ? sec.style.bg : '');
/** Gives the section its own background colour. A Look that was following the site starts clean, so no old setting comes back with it. */
export function setSectionColour(sec, hex) {
  if (!hexOk(hex)) return;
  const s = lookStyle(sec);
  if (!s.custom) { Object.keys(s).forEach((k) => { if (k !== 'kind') delete s[k]; }); s.custom = true; }
  Object.assign(s, { bg: hex, bgBase: hex, bgShade: 0 });
  if (!(+s.bgAlpha > 0)) s.bgAlpha = 1;
  if (s.tone === undefined) s.tone = 'auto';
}
/** Takes the section's own colour away; its Look follows the site again when nothing else was set in it. */
export function clearSectionColour(sec) {
  const s = sec && sec.style; if (!isObj(s)) return;
  BG_STYLE.forEach((k) => delete s[k]);
  if (!Object.keys(s).some((k) => k !== 'custom' && k !== 'kind' && s[k] !== '' && s[k] != null)) s.custom = false;
}
/** Darker or lighter than the colour that was picked: amount -1 to 1. */
export function shadeOf(hex, amount) { return hexOk(hex) ? shadeHex(hex, clamp(amount, -1, 1, 0)) : ''; }

/**
 * Where a card's background is kept: read() gives the saved object, write(patch) changes it and drops it when it is empty.
 * @param {any} sec @param {{ item?: any, svc?: string, pic?: boolean }} at item or service = that card, pic = the section's picture, none = every card
 */
export function bgStore(sec, { item = null, svc = '', pic = false } = {}) {
  const holder = () => (item ? item : svc ? (isObj(sec.cardOwn) ? sec.cardOwn : {}) : sec), key = item ? 'cardBg' : svc || (pic ? 'bgPic' : 'cardBg');
  const read = () => (isObj(holder()[key]) ? holder()[key] : {});
  const clear = () => { const h = holder(); delete h[key]; if (svc && isObj(sec.cardOwn) && !Object.keys(sec.cardOwn).length) delete sec.cardOwn; };
  const write = (patch) => {
    if (svc && !isObj(sec.cardOwn)) sec.cardOwn = {};
    const next = { ...read(), ...patch };
    if (!cleanBg(next)) { clear(); return; }
    holder()[key] = next;
  };
  return { read, write, clear };
}
/** Everything the box can set on this section, gone: it follows the site again. */
export function clearAllBg(sec) {
  clearSectionColour(sec);
  ['bgPic', 'cardBg', 'cardOwn', 'backdrop'].forEach((k) => delete sec[k]);
  if (Array.isArray(sec.items)) sec.items.forEach((it) => { if (isObj(it)) delete it.cardBg; });
}
/** What is set, for the closed box: { colour, words }. */
export function bgSummary(sec) {
  const out = [], c = sectionColour(sec), pic = cleanBg(sec && sec.bgPic), all = cleanBg(sec && sec.cardBg);
  const own = ((sec && Array.isArray(sec.items) && sec.items) || []).filter((it) => it && cleanBg(it.cardBg)).length + Object.values((sec && isObj(sec.cardOwn) && sec.cardOwn) || {}).filter((b) => cleanBg(b)).length;
  if (pic && pic.media) out.push('own picture'); else if (c) out.push('own colour');
  if (sec && isObj(sec.backdrop) && sec.backdrop.kind && sec.backdrop.kind !== 'none') out.push('pattern');
  if (all) out.push(all.media ? 'cards: picture' : 'cards: own colour');
  if (own) out.push(own === 1 ? '1 card of its own' : own + ' cards of their own');
  return { colour: c, words: out.join(', ') || 'same as the site' };
}
