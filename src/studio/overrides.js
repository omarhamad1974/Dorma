/* ================= WHERE A GLOBAL SETTING IS OVERRIDDEN =================
   Design tabs show "Overridden in N places · Show" under a global setting: the pages, sections, modals, flows,
   carousels, services and Library items that use their own value instead. Each place says where to go to change it:
   { label, panel, sel, section } (the studio opens panel, selects sel and opens the section).
   Pure: no DOM. Tested in tests/overrides.test.ts. */

import { ownBackdrop, backdropWords } from './backdrops';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const hexOk = (c) => typeof c === 'string' && /^#[\da-f]{3,8}$/i.test(c);
const P = (v) => (isObj(v) ? v.en || v.ar || '' : v == null ? '' : String(v)).replace(/<[^>]*>/g, '').trim();
const has = (o) => isObj(o) && Object.keys(o).some((k) => o[k] !== '' && o[k] != null && o[k] !== 'default' && !(k === 'custom' && o[k] === false));
const secName = (s) => s.name || P(s.title) || P(s.eyebrow) || s.type || 'Section';
const pageName = (p) => P(p.title) || p.name || p.id;
const modalName = (m) => m.name || P(m.title) || m.id;

/** Every section on pages and in modals, with where it lives. */
function eachSection(cfg, fn) {
  ((cfg && cfg.pages) || []).forEach((p) => p && (p.sections || []).forEach((s) => isObj(s) && fn(s, { panel: 'pages', sel: p.id, host: pageName(p) })));
  ((cfg && cfg.modals) || []).forEach((m) => m && (m.sections || []).forEach((s) => isObj(s) && fn(s, { panel: 'modals', sel: m.id, host: modalName(m) })));
}
const at = (s, w, extra = '') => ({ label: w.host + ' · ' + secName(s) + (extra ? ' · ' + extra : ''), panel: w.panel, sel: w.sel, section: s.id });

const ITEM_KEYS = [['items', 'headIconColor'], ['items', 'iconColor']];

/** Places with their own icon colour (beats Design → Text and icons → Icons → Every icon). */
function iconColour(cfg) {
  const out = [];
  ((cfg.pages) || []).forEach((p) => { if (p && isObj(p.service) && p.service.on !== false && hexOk(p.service.color)) out.push({ label: 'Service · ' + pageName(p), panel: 'categories' }); });
  ((cfg.categories) || []).forEach((c) => { if (c && hexOk(c.color)) out.push({ label: 'Service · ' + (P(c.label) || c.id), panel: 'categories' }); });
  eachSection(cfg, (s, w) => {
    if (hexOk(s.headIconColor)) out.push(at(s, w, 'icon colour'));
    if (hexOk(s.itemIconColor)) out.push(at(s, w, 'item icon colour'));
    let n = 0;
    (s.items || []).forEach((it) => { if (isObj(it) && ITEM_KEYS.some(([, k]) => hexOk(it[k]))) n++; });
    (s.groups || []).forEach((g) => isObj(g) && (g.items || []).forEach((it) => { if (isObj(it) && hexOk(it.iconColor)) n++; }));
    if (n) out.push(at(s, w, n + (n === 1 ? ' item' : ' items')));
  });
  ((cfg.pages) || []).forEach((p) => { if (p && isObj(p.text) && p.text.custom && hexOk(p.text.icon)) out.push({ label: 'Page · ' + pageName(p), panel: 'pages', sel: p.id }); });
  ((cfg.modals) || []).forEach((m) => { if (m && isObj(m.look) && m.look.custom && hexOk(m.look.icon)) out.push({ label: 'Pop-up · ' + modalName(m), panel: 'modals', sel: m.id }); });
  ((cfg.flows) || []).forEach((f) => { if (f && isObj(f.custom) && f.custom.colors && isObj(f.colors) && hexOk(f.colors.icon)) out.push({ label: 'Flow · ' + (f.name || f.id), panel: 'flows', sel: f.id }); });
  return out;
}
/** Pages, modals and sections with their own text colours, sizes or fonts. */
function textLook(cfg) {
  const out = [];
  ((cfg.pages) || []).forEach((p) => { if (p && isObj(p.text) && p.text.custom) out.push({ label: 'Page · ' + pageName(p), panel: 'pages', sel: p.id }); });
  ((cfg.modals) || []).forEach((m) => { if (m && isObj(m.look) && m.look.custom) out.push({ label: 'Pop-up · ' + modalName(m), panel: 'modals', sel: m.id }); });
  eachSection(cfg, (s, w) => { if (isObj(s.style) && s.style.custom) out.push(at(s, w)); });
  return out;
}
/** Sections with their own look (spacing, width, background). */
function sectionLook(cfg) { const out = []; eachSection(cfg, (s, w) => { if (isObj(s.style) && s.style.custom) out.push(at(s, w)); }); return out; }
/** Sections with their own background effect. */
function sectionFx(cfg) { const out = []; eachSection(cfg, (s, w) => { if (isObj(s.bgfx) && s.bgfx.type && s.bgfx.type !== 'default') out.push(at(s, w)); }); return out; }
/** Pages (often through a page theme) and sections with their own still pattern or texture, or "None here". */
function backdrop(cfg) {
  const out = ((cfg.pages) || []).filter((p) => p && ownBackdrop(p)).map((p) => ({ label: 'Page · ' + pageName(p) + ' · ' + backdropWords(p.backdrop), panel: 'pages', sel: p.id }));
  eachSection(cfg, (s, w) => { if (ownBackdrop(s)) out.push(at(s, w, backdropWords(s.backdrop))); });
  return out;
}
/** Sections with their own top or bottom edge shape, its height or mirroring. */
const EDGE_KEYS = ['edgeTop', 'edgeBottom', 'edgeSize', 'edgeFlip'];
function sectionEdges(cfg) { const out = []; eachSection(cfg, (s, w) => { if (EDGE_KEYS.some((k) => s[k] !== undefined && s[k] !== '' && s[k] !== null && s[k] !== 'default')) out.push(at(s, w)); }); return out; }
/** Sections with their own entrance or exit. */
function sectionAnim(cfg) { const out = []; eachSection(cfg, (s, w) => { if (has(s.anim)) out.push(at(s, w)); }); return out; }
/** Sections with their own picture reveal, shape or hover. */
function imageFx(cfg) { const out = []; eachSection(cfg, (s, w) => { if (has(s.imgfx)) out.push(at(s, w)); }); return out; }
/** Sections with their own heading style, icon size or place, or list item look. */
const DECO_KEYS = ['headStyle', 'headIn', 'cardHover', 'cardDesc', 'cardLook', 'cardRound', 'cardSpace', 'cardSpacePhone', 'btnLook', 'iconAnim', 'iconSize', 'iconPos', 'itemIconSize', 'itemIconPos', 'itemTitleSize', 'itemTextSize', 'itemTitleColor'];
function decoLook(cfg) { const out = []; eachSection(cfg, (s, w) => { if (DECO_KEYS.some((k) => s[k] !== undefined && s[k] !== '' && s[k] !== null && s[k] !== 'default')) out.push(at(s, w)); }); return out; }
/** Flows with their own colours (colors) or animation (anim). */
function flows(cfg, which) {
  return ((cfg.flows) || []).filter((f) => f && isObj(f.custom) && f.custom[which]).map((f) => ({ label: 'Flow · ' + (f.name || f.id), panel: 'flows', sel: f.id }));
}
/** Carousels and slides with their own colours, titles or filter. */
function slides(cfg) {
  const out = [];
  ((cfg.pages) || []).forEach((p) => p && (p.sections || []).forEach((s) => {
    if (!isObj(s) || s.type !== 'heroCarousel') return;
    const nm = pageName(p) + ' · ' + secName(s);
    if (isObj(s.look) && s.look.custom) out.push({ label: nm, panel: 'pages', sel: p.id, section: s.id });
    (s.slides || []).forEach((x, i) => { if (isObj(x) && isObj(x.look) && x.look.custom) out.push({ label: nm + ' · slide ' + (i + 1), panel: 'pages', sel: p.id, section: s.id }); });
  }));
  return out;
}
/** Modals with their own look or opening and closing. */
function modals(cfg, which) {
  return ((cfg.modals) || []).filter((m) => m && (which === 'anim' ? has(m.anim) : isObj(m.look) && m.look.custom)).map((m) => ({ label: 'Pop-up · ' + modalName(m), panel: 'modals', sel: m.id }));
}
/** Library items that show or hide their caption on their own. */
function captions(cfg) {
  return ((cfg.media) || []).filter((m) => m && (m.captionMode === 'show' || m.captionMode === 'hide')).map((m) => ({ label: 'Library · ' + (P(m.title) || m.name || m.id), panel: 'media', sel: m.id }));
}
/** Pages with their own header colours. */
function headers(cfg) { return ((cfg.pages) || []).filter((p) => p && isObj(p.header) && p.header.custom).map((p) => ({ label: 'Page · ' + pageName(p), panel: 'pages', sel: p.id })); }

const WHAT = { iconColour, textLook, sectionLook, sectionFx, backdrop, sectionEdges, sectionAnim, imageFx, decoLook, slides, captions, headers,
  flowColours: (c) => flows(c, 'colors'), flowAnim: (c) => flows(c, 'anim'), modalLook: (c) => modals(c, 'look'), modalAnim: (c) => modals(c, 'anim') };
export const OVERRIDE_KINDS = Object.keys(WHAT);

/** The places that use their own value instead of a global setting. kind: one of OVERRIDE_KINDS. */
export function overridePlaces(cfg, kind) {
  const f = WHAT[kind];
  return f && isObj(cfg) ? f(cfg) : [];
}
