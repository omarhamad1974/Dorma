/* ================= WHERE EACH SETTING COMES FROM =================
   Edit on page → a section → "Where each setting comes from". For the look settings that pass down from the site to a
   page (or pop-up) to a section, it says which level the value in use comes from:
     This section · This page (or This pop-up) · Site style (Design) · As designed (nothing set anywhere)
   and "Use the inherited value" clears the section's (or page's) own value, so the next level shows through.
   Words, pictures, links and timing are never touched. Pure: no DOM. Tested in tests/settingsource.test.ts. */
import { getPath, ownValue, clearOwnValue } from './sitestyle';
import { cleanLook, lookWords, photoLookFor } from './photolook';
import { RHYTHMS, rhythmOf } from './rhythm';
import { scaleOf, PRESETS } from './typescale';
import { cleanBackdrop, backdropWords } from './backdrops';
import { MOTION_LEVELS } from './motionlevel';
import { themeWords } from './pagethemes';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const has = (v) => v !== undefined && v !== null && v !== '' && v !== 'default';

/* Each chain: id, label, group, how (color·num·text·opt·obj·look), option list name, the Design tab to change the site value,
   and its levels, nearest first: ['section', own path] · ['page', path on a page] · ['modal', path on a pop-up] · ['site', path in the settings].
   A level a chain leaves out is skipped (a pop-up has no card look of its own, for example). */
const C = (id, label, group, how, opts, tab, levels) => ({ id, label, group, how, opts, tab, levels });
export const CHAINS = [
  C('title', 'Title colour', 'Colours', 'color', '', 'theme', [['section', 'style.title'], ['page', 'text.heading'], ['modal', 'look.heading'], ['site', 'theme.heading']]),
  C('sub', 'Small line colour', 'Colours', 'color', '', 'text', [['section', 'style.sub'], ['page', 'text.sub'], ['modal', 'look.sub'], ['site', 'theme.type.subColor']]),
  C('text', 'Text colour', 'Colours', 'color', '', 'text', [['section', 'style.text'], ['page', 'text.text'], ['modal', 'look.text'], ['site', 'theme.type.textColor']]),
  C('icon', 'Icon colour', 'Colours', 'color', '', 'iconLook', [['section', 'headIconColor'], ['section', 'style.icon'], ['page', 'text.icon'], ['modal', 'look.icon'], ['site', 'theme.iconColor']]),
  C('accent', 'Accent colour', 'Colours', 'color', '', 'theme', [['section', 'style.accent'], ['site', 'theme.accent']]),
  C('bg', 'Section background colour', 'Colours', 'color', '', 'layout', [['section', 'style.bg'], ['site', 'theme.sections.bg']]),
  C('titleSize', 'Title size', 'Text', 'num', '', 'text', [['section', 'style.titleSize'], ['page', 'text.headingSize'], ['modal', 'look.titleSize'], ['site', 'theme.type.headingSize']]),
  C('bodySize', 'Body text size', 'Text', 'num', '', 'text', [['section', 'style.bodySize'], ['page', 'text.bodySize'], ['modal', 'look.bodySize'], ['site', 'theme.type.bodySize']]),
  C('titleFont', 'Title font', 'Text', 'text', '', 'text', [['section', 'style.titleFont'], ['page', 'text.headingFont'], ['modal', 'look.titleFont'], ['site', 'theme.type.headingFont']]),
  C('scale', 'Title and text scale', 'Text', 'scale', '', 'text', [['site', 'theme.type.scale']]),
  C('headStyle', 'Heading style', 'Headings and cards', 'opt', 'headStyles', 'text', [['section', 'headStyle'], ['site', 'motion.deco.headStyle']]),
  C('cardLook', 'Card look', 'Headings and cards', 'opt', 'cardLook', 'cards', [['section', 'cardLook'], ['page', 'deco.cardLook'], ['site', 'motion.deco.cardLook']]),
  C('cardRound', 'Card corners', 'Headings and cards', 'opt', 'cardRound', 'cards', [['section', 'cardRound'], ['page', 'deco.cardRound'], ['site', 'motion.deco.cardRound']]),
  C('cardSpace', 'Card padding', 'Headings and cards', 'opt', 'cardSpace', 'cards', [['section', 'cardSpace'], ['page', 'deco.cardSpace'], ['site', 'motion.deco.cardSpace']]),
  C('cardSpacePhone', 'Card padding on phones', 'Headings and cards', 'opt', 'cardSpacePhone', 'cards', [['section', 'cardSpacePhone'], ['page', 'deco.cardSpacePhone'], ['site', 'motion.deco.cardSpacePhone']]),
  C('cardDesc', 'Short descriptions on cards', 'Headings and cards', 'opt', 'cardDesc', 'cards', [['section', 'cardDesc'], ['page', 'deco.cardDesc'], ['site', 'motion.deco.cardDesc']]),
  C('cardHover', 'Card hover', 'Headings and cards', 'opt', 'cardHover', 'cards', [['section', 'cardHover'], ['site', 'motion.deco.cardHover']]),
  C('btnLook', 'Button look', 'Headings and cards', 'opt', 'btnLook', 'buttons', [['section', 'btnLook'], ['page', 'deco.btnLook'], ['site', 'motion.deco.btnLook']]),
  C('pad', 'Spacing above and below', 'Spacing', 'opt', 'pads', 'layout', [['section', 'style.pad'], ['site', 'theme.sections.pad']]),
  C('width', 'Width on computers', 'Spacing', 'opt', 'secWidths', 'layout', [['section', 'style.width'], ['site', 'theme.sections.width']]),
  C('rhythm', 'Page rhythm', 'Spacing', 'rhythm', '', 'pages', [['page', 'rhythm']]),
  C('motionLevel', 'Motion level', 'Motion', 'level', '', 'motion', [['page', 'motionLevel'], ['site', 'motion.level']]),
  C('pageChange', 'Page change', 'Motion', 'opt', 'pageChanges', 'motion', [['page', 'pageChange'], ['site', 'motion.pageChange.style']]),
  C('pageTheme', 'Page theme', 'Spacing', 'theme', '', 'pages', [['page', 'pageTheme']]),
  C('backdrop', 'Section background', 'Background and edges', 'backdrop', '', 'layout', [['section', 'backdrop'], ['page', 'backdrop'], ['site', 'theme.sections.backdrop']]),
  C('animIn', 'Entrance as it scrolls in', 'Motion', 'opt', 'sectionIn', 'layout', [['section', 'anim.in'], ['site', 'motion.sectionFx.in']]),
  C('animOut', 'Exit as it leaves', 'Motion', 'opt', 'sectionOut', 'layout', [['section', 'anim.out'], ['site', 'motion.sectionFx.out']]),
  C('reveal', 'Picture reveal', 'Pictures', 'opt', 'imageReveal', 'pictures', [['section', 'imgfx.reveal'], ['site', 'motion.imageFx.reveal']]),
  C('imgHover', 'Picture hover', 'Pictures', 'opt', 'imageHover', 'pictures', [['section', 'imgfx.hover'], ['site', 'motion.imageFx.hover']]),
  C('feather', 'Picture soft edges', 'Pictures', 'opt', 'featherStyles', 'pictures', [['section', 'imgfx.feather'], ['site', 'motion.imageFx.feather']]),
  C('photoLook', 'Photo look', 'Pictures', 'look', '', 'pictures', [['section', 'imgfx.look'], ['site', 'motion.imageFx.look']]),
  C('bgfx', 'Background effect', 'Background and edges', 'obj', '', 'layout', [['section', 'bgfx'], ['site', 'theme.sections.bgfx']]),
  C('edgeTop', 'Top edge shape', 'Background and edges', 'opt', 'edgeShapes', 'layout', [['section', 'edgeTop'], ['site', 'theme.sections.edgeTop']]),
  C('edgeBottom', 'Bottom edge shape', 'Background and edges', 'opt', 'edgeShapes', 'layout', [['section', 'edgeBottom'], ['site', 'theme.sections.edgeBottom']]),
];

/** Words for each level. */
export const FROM_WORDS = { section: 'This section', page: 'This page', modal: 'This pop-up', site: 'Site style', designed: 'As designed' };

/** Adds a chain (used by later features: motion levels, section backgrounds, page themes). */
export function addChain(chain) { if (chain && chain.id && !CHAINS.some((c) => c.id === chain.id)) CHAINS.push(chain); }

/* The kind of value, for the own-value test (sitestyle.js understands color/num/text/opt/obj/bool). */
const kindFor = (how) => (how === 'look' || how === 'rhythm' || how === 'scale' || how === 'level' || how === 'theme' ? 'text' : how);
const LEVELS = new Set(['static', 'subtle', 'standard', 'cinematic']);

/** The value a level sets, or undefined when it follows the next one. */
function levelValue(cfg, ctx, at, path, how) {
  if (how === 'backdrop') {
    const o = at === 'section' ? ctx.sec : at === 'site' ? cfg : (ctx.host && ctx.host.kind === at ? ctx.host.obj : null);
    if (!isObj(o)) return undefined;
    const b = cleanBackdrop(getPath(o, path)); return b ? b : undefined;
  }
  if (how === 'level') {
    const o = at === 'site' ? cfg : (ctx.host && ctx.host.kind === at ? ctx.host.obj : null);
    const v = isObj(o) ? getPath(o, path) : undefined; return LEVELS.has(v) ? v : undefined;
  }
  if (at === 'section') {
    if (!isObj(ctx.sec)) return undefined;
    if (how === 'look') { const L = cleanLook(getPath(ctx.sec, path)); return Object.keys(L).length ? L : undefined; }
    return ownValue(ctx.sec, path, kindFor(how), 'section');
  }
  if (at === 'page' || at === 'modal') {
    const host = ctx.host; if (!host || host.kind !== at || !isObj(host.obj)) return undefined;
    if (how === 'rhythm') return rhythmOf(host.obj) || undefined;
    return ownValue(host.obj, path, kindFor(how), at);
  }
  /* site */
  const v = getPath(cfg || {}, path);
  if (how === 'look') { const L = cleanLook(v); return Object.keys(L).length ? L : undefined; }
  if (how === 'scale') { const s = scaleOf(cfg || {}); return s.preset ? s : undefined; }
  if (how === 'obj') return isObj(v) && (has(v.type) || (has(v.mode) && v.mode !== 'none')) ? v : undefined;
  if (how === 'color') return typeof v === 'string' && /^#[\da-f]{3,8}$/i.test(v) ? v : undefined;
  return has(v) ? v : undefined;
}

/**
 * Every chain that applies here, with the level its value comes from.
 * @param {object} cfg the settings
 * @param {{ sec?: object, host?: { kind: 'page'|'modal', obj: object } }} ctx the section (optional) and its page or pop-up
 * @returns {{ id, label, group, how, opts, tab, from: string, fromWord: string, value: any, levels: { at: string, value: any, set: boolean }[], canInherit: boolean }[]}
 */
export function settingSources(cfg, ctx = {}) {
  const hostKind = ctx.host && ctx.host.kind;
  const out = [];
  CHAINS.forEach((c) => {
    const lv = c.levels.filter(([at]) => at === 'site' || (at === 'section' && ctx.sec) || at === hostKind);
    if (!lv.length) return;
    if (!ctx.sec && !lv.some(([at]) => at === hostKind) && c.levels.some(([at]) => at === 'section')) return; // a section-only setting, with no section picked
    const levels = lv.map(([at, path]) => { const value = levelValue(cfg, ctx, at, path, c.how); return { at, path, value, set: value !== undefined }; });
    const use = levels.find((l) => l.set);
    const from = use ? use.at : 'designed';
    out.push({ id: c.id, label: c.label, group: c.group, how: c.how, opts: c.opts, tab: c.tab, from, fromWord: FROM_WORDS[from], value: use ? use.value : undefined,
      levels, canInherit: c.how !== 'theme' && (from === 'section' || from === 'page' || from === 'modal') });
  });
  return out;
}

/** The rows grouped in the order the chains are listed: [[group, rows]]. */
export function groupRows(rows) {
  const map = new Map();
  rows.forEach((r) => { if (!map.has(r.group)) map.set(r.group, []); map.get(r.group).push(r); });
  return [...map.entries()];
}

/** How many settings here are set on the section itself, on its page or pop-up, and on the site. */
export function sourceCounts(rows) {
  const n = { section: 0, page: 0, modal: 0, site: 0, designed: 0 };
  rows.forEach((r) => { n[r.from] = (n[r.from] || 0) + 1; });
  return n;
}

/**
 * "Use the inherited value": clears the own value at the level in use (the section's, or the page's / pop-up's),
 * so the next level shows through. Returns the level cleared ('' when there was nothing to clear).
 */
export function useInherited(cfg, ctx, id) {
  const row = settingSources(cfg, ctx).find((r) => r.id === id);
  if (!row || !row.canInherit) return '';
  const lv = row.levels.find((l) => l.set);
  if (lv.at === 'section') {
    if (row.how === 'backdrop') { delete ctx.sec.backdrop; return 'section'; }
    if (row.how === 'look') { const box = ctx.sec.imgfx; if (isObj(box)) delete box.look; return 'section'; }
    clearOwnValue(ctx.sec, lv.path);
    if (row.id === 'icon') { clearOwnValue(ctx.sec, 'headIconColor'); clearOwnValue(ctx.sec, 'style.icon'); }
    return 'section';
  }
  const host = ctx.host.obj;
  if (row.how === 'rhythm') { delete host.rhythm; return lv.at; }
  if (row.how === 'backdrop' || row.how === 'level' || row.how === 'theme') { delete host[lv.path]; if (row.how === 'theme') { /* the theme's parts stay as they are; only its name goes */ } return lv.at; }
  clearOwnValue(host, lv.path);
  if (isObj(host.deco) && !Object.values(host.deco).some((v) => has(v))) delete host.deco;
  return lv.at;
}

/** A value in plain words (no option lists needed for the special kinds; the panel words option values itself). */
export function specialWords(row, value) {
  if (row.how === 'rhythm') { const r = RHYTHMS.find((x) => x[0] === value); return r ? r[1].split(':')[0] : 'Off'; }
  if (row.how === 'scale') { const p = isObj(value) ? PRESETS.find((x) => x.id === value.preset) : null; return p ? p.label || p.id : 'As designed'; }
  if (row.how === 'backdrop') return backdropWords(value);
  if (row.how === 'level') { const l = MOTION_LEVELS.find((x) => x[0] === value); return l ? l[1].split(':')[0] : 'Standard'; }
  if (row.how === 'theme') return themeWords({ pageTheme: value }) === 'Site style' ? 'None' : themeWords({ pageTheme: value }).replace(' (changed)', '');
  if (row.how === 'look') return value ? lookWords(photoLookFor({ motion: { imageFx: { look: value } } }, null, null)) : 'Natural photo';
  if (row.how === 'obj') return isObj(value) ? (value.type ? 'Effect: ' + value.type : 'Own filter') : 'None';
  return '';
}
