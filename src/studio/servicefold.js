/* ================= SERVICES TREE: FOLDING AND THE TREE AT A GLANCE (pure, no DOM) =================
   Pages and content → Services and categories: each company and service group folds and unfolds (Fold all / Unfold all),
   and "Your services tree at a glance" shows the whole tree in a few lines (English, Arabic, level, icon, hidden for now).
   Fold state is the editor's own view setting, kept in the browser per site (never in the site data). */
import { childCategories, catDepth, catFamily, isServiceCat, shownCategories } from './libcats';
import { foldText } from './searchtext';

const plainOf = (l) => String((l && typeof l === 'object' ? (l.en || l.ar) : l) || '').replace(/<[^>]*>/g, '').trim();
const arOf = (l) => String((l && typeof l === 'object' ? l.ar : '') || '').replace(/<[^>]*>/g, '').trim();

/** Ids in `rows` that have something under them (the ones that can fold). */
export function foldableIds(cfg, rows) {
  const ids = new Set(rows.map((c) => c && c.id));
  return rows.filter((c) => c && childCategories(cfg, c.id).some((k) => ids.has(k.id))).map((c) => c.id);
}

/** Ids of rows hidden because a category above them is folded. */
export function hiddenByFold(cfg, rows, folded) {
  const out = new Set(); if (!folded || !folded.size) return out;
  const byId = new Map((cfg.categories || []).filter(Boolean).map((c) => [c.id, c]));
  rows.forEach((c) => {
    const seen = new Set(); let p = c && c.parent ? byId.get(c.parent) : null;
    while (p && !seen.has(p.id)) { seen.add(p.id); if (folded.has(p.id)) { out.add(c.id); break; } p = p.parent ? byId.get(p.parent) : null; }
  });
  return out;
}

/** How many categories sit below this one, at every level. */
export const belowCount = (cfg, id) => Math.max(0, catFamily(cfg, id).size - 1);

/** Fold everything that can fold, down to `level` (0 = companies only show, 1 = companies and groups show). */
export function foldToLevel(cfg, rows, level) {
  return new Set(foldableIds(cfg, rows).filter((id) => catDepth(cfg, id) >= level));
}

const LEVEL = ['Company', 'Service group', 'Service', 'Type'];
const LEVEL_AR = ['شركة', 'مجموعة خدمات', 'خدمة', 'نوع'];
export const levelName = (d, ar = false) => (ar ? LEVEL_AR : LEVEL)[Math.min(3, Math.max(0, d))];

/**
 * The services tree as nested nodes: { id, en, ar, depth, icon, color, off (it or a service above it is hidden for now),
 * hidden (not in pickers), page (has a page), kids: [...] }.
 */
export function serviceOutline(cfg) {
  const svc = shownCategories(cfg, '', { all: true }).filter((c) => c && c.id && isServiceCat(cfg, c.id));
  const ids = new Set(svc.map((c) => c.id)), pages = new Set((cfg.pages || []).map((p) => p && p.id));
  const node = (c, offUp, seen) => {
    seen.add(c.id); const off = offUp || !!c.off;
    return { id: c.id, en: plainOf(c.label) || c.id, ar: arOf(c.label), depth: catDepth(cfg, c.id), icon: c.icon || '', color: c.color || '', off, hidden: !!c.hidden,
      page: !!(c.page && pages.has(c.page)), kids: childCategories(cfg, c.id).filter((k) => ids.has(k.id) && !seen.has(k.id)).map((k) => node(k, off, seen)) };
  };
  const seen = new Set();
  return svc.filter((c) => catDepth(cfg, c.id) === 0).map((c) => node(c, false, seen));
}

/** Counts per level: { companies, groups, services, types, off }. */
export function outlineCounts(tree) {
  const n = { companies: 0, groups: 0, services: 0, types: 0, off: 0 };
  const walk = (x) => { n[['companies', 'groups', 'services', 'types'][Math.min(3, x.depth)]]++; if (x.off) n.off++; x.kids.forEach(walk); };
  tree.forEach(walk); return n;
}

/** The tree as plain indented text, English then Arabic on each line (for copying into a message or a document). */
export function outlineText(tree) {
  const lines = [];
  const walk = (x) => { lines.push('  '.repeat(x.depth) + (x.depth ? '- ' : '') + x.en + (x.ar && x.ar !== x.en ? ' / ' + x.ar : '') + (x.off ? ' (hidden for now)' : '')); x.kids.forEach(walk); };
  tree.forEach(walk); return lines.join('\n');
}

/** Does a node or anything under it match the search words (English or Arabic, any case)? */
export function outlineMatch(x, q) {
  const s = foldText(String(q || '').trim()); if (!s) return true;
  return foldText(x.en + ' ' + x.ar + ' ' + x.id).includes(s) || x.kids.some((k) => outlineMatch(k, q));
}
