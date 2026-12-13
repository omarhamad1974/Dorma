/* ================= STUDIO › PAGES › SELECT SEVERAL (pure) =================
   Tick several pages, then delete, duplicate, or put them in or out of the menu together.
   No DOM, so it is tested (tests/pagebulk.test.ts). The panel is in pagebulkpanel.js.
   The home page is never deleted. Buttons and links on the rest of the site that open a deleted page
   can go to the home page instead, be cleared, or be left as they are (Site care → Health check lists them). */
import { collectLinks } from './connections';
import { duplicatePage } from './outlinemodel';

const isTx = (v) => !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length > 0 && Object.keys(v).every((k) => k === 'en' || k === 'ar');
const P = (v) => (isTx(v) ? (String(v.en ?? '').trim() ? v.en : (v.ar ?? '')) : (v == null ? '' : String(v)));

/** The ticked pages that still exist, in site order. */
export function pickedPages(cfg, ids) {
  const set = ids instanceof Set ? ids : new Set(ids || []);
  return (cfg.pages || []).filter((p) => p && set.has(p.id));
}

/** Every {type:"page", target} anywhere in the settings, once each. */
function eachPageAction(cfg, fn) {
  const seen = new Set();
  const walk = (v) => {
    if (!v || typeof v !== 'object' || seen.has(v)) return; seen.add(v);
    if (Array.isArray(v)) { v.forEach(walk); return; }
    if (v.type === 'page' && typeof v.target === 'string') fn(v);
    Object.values(v).forEach(walk);
  };
  walk(cfg);
}

/**
 * What deleting these pages would touch, for the question before it.
 * links: buttons, cards, flow items and menus elsewhere that open one of them ({ where, kind, label, target })
 * menu: how many of them are in the menu · children: other pages that name one of them as breadcrumb parent
 * home: the home page, if it was ticked (it is kept)
 */
export function deleteImpact(cfg, ids) {
  const pages = pickedPages(cfg, ids), homeId = (cfg.site || {}).homePage;
  const home = pages.find((p) => p.id === homeId) || null;
  const gone = new Set(pages.filter((p) => p !== home).map((p) => p.id));
  const links = collectLinks(cfg)
    .filter((l) => l.type === 'page' && gone.has(l.target))
    .filter((l) => !(l.from.go && l.from.go.panel === 'pages' && gone.has(l.from.go.sel))) // links on a page that goes too
    .map((l) => ({ where: l.from.where || l.from.group || 'Site', kind: l.kind, label: P(l.label), target: l.target }));
  const children = (cfg.pages || []).filter((p) => p && !gone.has(p.id) && gone.has(p.parent)).map((p) => p.id);
  return { pages: pages.filter((p) => p !== home), home, links, menu: pages.filter((p) => p !== home && p.nav).length, children };
}

/**
 * Deletes the ticked pages (never the home page).
 * links: "home" sends buttons that opened them to the home page, "clear" makes them do nothing, "keep" leaves them.
 * Pages that had a deleted page as breadcrumb parent lose that parent. Returns { removed: ids, relinked: n }.
 */
export function deletePages(cfg, ids, { links = 'home' } = {}) {
  const homeId = (cfg.site || {}).homePage;
  const gone = new Set(pickedPages(cfg, ids).filter((p) => p.id !== homeId).map((p) => p.id));
  if (!gone.size) return { removed: [], relinked: 0 };
  cfg.pages = cfg.pages || [];
  for (let i = cfg.pages.length - 1; i >= 0; i--) if (cfg.pages[i] && gone.has(cfg.pages[i].id)) cfg.pages.splice(i, 1);
  cfg.pages.forEach((p) => { if (p && gone.has(p.parent)) delete p.parent; });
  let relinked = 0;
  if (links !== 'keep') eachPageAction(cfg, (a) => {
    if (!gone.has(a.target)) return;
    relinked++;
    if (links === 'home' && homeId) { a.target = homeId; delete a.section; } else { a.type = 'none'; a.target = ''; delete a.section; }
  });
  return { removed: [...gone], relinked };
}

/** Copies each ticked page right after its original (out of the menu, new address). Returns the copies. */
export function duplicatePages(cfg, ids, newId) {
  return pickedPages(cfg, ids).map((p) => duplicatePage(cfg, p, newId));
}

/** Puts the ticked pages in the menu (on=true) or takes them out. Returns how many changed. */
export function setPagesInMenu(cfg, ids, on) {
  let n = 0;
  pickedPages(cfg, ids).forEach((p) => { if (!!p.nav !== !!on) { p.nav = !!on; n++; } });
  return n;
}
