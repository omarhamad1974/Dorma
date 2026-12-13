/* ================= BUILT-IN ICONS (studio) =================
   About 230 line icons for an advertising agency and a print house (printing, signage, packaging, gifts, events,
   branding, digital marketing, video and 3D, web, business), from Tabler Icons (MIT licence, free on any website).
   The drawings live in iconpackdata.js (made by scripts/iconpack.mjs) and load with the studio only.
   - Every icon picker finds them by English or Arabic words ("طباعة", "banner", "stikr"…) next to the site's own icons.
   - Picking one copies it into the site (cfg.icons, id "d-<name>"), so the live site never needs this file and the
     copy can be renamed or redrawn in Building blocks → Icon library like any other icon.
   - suggestIcon gives a service (a category name in English and Arabic) the icon whose words fit it best.
   Pure: no DOM, so tests import it. */
import { PACK_ROWS } from './iconpackdata';
import { foldText, fuzzyFind } from './searchtext';

export const PACK_PREFIX = 'd-';
export const PACK = PACK_ROWS.map(([n, label, group, en, ar, inner]) => ({ id: PACK_PREFIX + n, label, group, en, ar, svg: '<svg viewBox="0 0 24 24">' + inner + '</svg>' }));
export const PACK_GROUPS = [...new Set(PACK.map((x) => x.group))];
const BY_ID = new Map(PACK.map((x) => [x.id, x]));

/** The built-in icon with this id, or null. */
export const packIcon = (id) => BY_ID.get(id) || null;

/** Puts a built-in icon into the site's icons (once). Returns its id, or '' when the id is neither the site's nor built in. */
export function ensureIcon(D, id) {
  if (!D || !id) return '';
  D.icons = Array.isArray(D.icons) ? D.icons : [];
  if (D.icons.some((i) => i && i.id === id)) return id;
  const p = BY_ID.get(id); if (!p) return '';
  D.icons.push({ id: p.id, label: p.label, svg: p.svg, group: p.group, source: 'Tabler Icons', licence: 'MIT' });
  return id;
}

/** Built-in icons the site doesn't have yet (optionally only one group). */
export function packNotInSite(D, group = '') {
  const have = new Set(((D && D.icons) || []).map((i) => i && i.id));
  return PACK.filter((p) => !have.has(p.id) && (!group || p.group === group));
}

/** Every word an icon is found by: its name, group and, for built-in ones, the English and Arabic words. */
export function iconWords(ic) {
  if (!ic) return '';
  const p = BY_ID.get(ic.id);
  return [ic.label, ic.group || (p ? '' : 'Dorma'), p && p.label !== ic.label ? p.label : '', p && p.group, p && p.en, p && p.ar].filter(Boolean).join(' ');
}

/** Icons matching the search words, forgiving: every word found somewhere (English or Arabic, any letter forms) first,
 *  then near spellings ("stikr", "brocure"). An empty search keeps the list as it is. */
export function matchIcons(list, q) {
  list = list || [];
  const words = foldText(q).split(' ').filter(Boolean);
  if (!words.length) return list.slice();
  const exact = list.filter((ic) => { const t = foldText(iconWords(ic)); return words.every((w) => t.includes(w)); });
  if (exact.length >= 6) return exact;
  const more = fuzzyFind(list, q, [{ name: 'label', weight: 2, get: (ic) => ic.label }, { name: 'words', get: iconWords }], { limit: 40 });
  return [...exact, ...more.filter((ic) => !exact.includes(ic))];
}

/* words that say nothing about which picture fits */
const STOP = new Set(['and', 'the', 'of', 'for', 'services', 'service', 'solutions', 'other', 'all', 'more', 'new', 'و', 'خدمات', 'خدمه', 'حلول', 'اخري', 'كل', 'من', 'في', 'ما', 'حسب']);

/* each built-in icon's own words, and how many icons share each word (a word many icons have, like "printing", says less) */
const OWN = new Map(PACK.map((p) => [p.id, { all: foldText(p.label + ' ' + p.en + ' ' + p.ar).split(' ') }]));
const DF = new Map();
OWN.forEach(({ all }) => new Set(all).forEach((w) => DF.set(w, (DF.get(w) || 0) + 1)));
const rare = (w) => 1 / Math.sqrt(DF.get(w) || 1);

/** How well a built-in icon's words fit a name (0 = not at all). Whole words count most, then word starts. */
function fit(p, nameWords) {
  const { all } = OWN.get(p.id);
  let s = 0;
  nameWords.forEach((w) => {
    if (all.includes(w)) s += 3 * rare(w);
    else if (w.length >= 4) { const o = all.find((o) => o.length >= 4 && (o.startsWith(w) || w.startsWith(o))); if (o) s += 1.5 * rare(o); }
  });
  return s;
}

/**
 * The built-in icon that fits a service best, from its name ({ en, ar } or text). '' when nothing fits.
 * opts.avoid: ids already given to other services, used only when nothing else fits as well.
 */
export function suggestIcon(name, opts = {}) {
  const text = name && typeof name === 'object' ? [name.en, name.ar].filter(Boolean).join(' ') : String(name || '');
  const words = foldText(text.replace(/[&/,|()·:+-]/g, ' ')).split(' ').filter((w) => w && !STOP.has(w));
  if (!words.length) return '';
  const avoid = new Set(opts.avoid || []);
  let best = '', score = 0;
  PACK.forEach((p) => { const s = fit(p, words) - (avoid.has(p.id) ? 0.5 : 0); if (s > score) { score = s; best = p.id; } });
  return score >= 0.9 ? best : '';
}

/**
 * Icons for services that have none: [{ id, icon }] for each category in `cats` (the services tree, in order) without
 * c.icon whose name fits a built-in icon. Each icon goes to one service while others fit as well (so a group's
 * services don't all get the same picture). opts.all: also services that have an icon already.
 */
export function planServiceIcons(cats, opts = {}) {
  const used = (cats || []).map((c) => c && c.icon).filter(Boolean);
  const plan = [];
  (cats || []).forEach((c) => {
    if (!c || !c.id || (c.icon && !opts.all)) return;
    const icon = suggestIcon(c.label, { avoid: used });
    if (icon && icon !== c.icon) { plan.push({ id: c.id, icon }); used.push(icon); }
  });
  return plan;
}

/** Applies planServiceIcons to the draft: copies the icons into the site and sets them. Returns { n, undo }. */
export function giveServiceIcons(D, cats, opts = {}) {
  const plan = planServiceIcons(cats, opts), before = [], hadIcons = ((D && D.icons) || []).map((i) => i && i.id);
  plan.forEach(({ id, icon }) => { const c = cats.find((x) => x && x.id === id); if (!c) return; before.push([c, c.icon]); ensureIcon(D, icon); c.icon = icon; });
  return { n: before.length, undo: () => { before.forEach(([c, v]) => { if (v) c.icon = v; else delete c.icon; }); D.icons = (D.icons || []).filter((i) => i && (hadIcons.includes(i.id) || !packIcon(i.id) || (D.categories || []).some((c) => c && c.icon === i.id))); } };
}
