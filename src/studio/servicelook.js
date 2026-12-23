/* ================= SERVICE ICONS: one icon and one colour per service =================
   A service is a page marked as a service (page.service = { on, icon, color }, set in Pages and content → Services).
   Everything that points to that service (its page, or its pop-up) shows the service's icon and colour:
   linked items and cards, Services sections, moving strips and tile grids, flow buttons, the pop-up's title
   and, if switched on, the title at the top of the service page.
   The rules run on a copy of the settings when the site is drawn (site.js renderSite), so nothing saved changes:
   change the icon once in Pages and content → Services and every place follows.
   A pop-up's title icon is modal.titleIcon / titleIconColor (headIcon there colours a Services pop-up's items).
   Where it shows and what wins: cfg.site.serviceLook (SERVICE_LOOK_DEFAULTS). An item with ownIcon keeps its own.
   Since the services tree (Pages and content → Services and categories), a service's one record is its tree entry: c.icon and c.color
   on a category under a company marked Service. Its page is c.page and its pop-ups are the ones about it (modal.category,
   the automatic "_svc-<id>" ones, or one that names its page). Pages marked by hand (page.service) that no tree entry
   links to still work: they are "old" services, listed in Categories so they can be linked to the tree.
   No DOM: tested in tests/serviceicons.test.ts. */
import { isServiceCat } from './libcats';

export const SERVICE_LOOK_DEFAULTS = () => ({
  on: true,
  wins: 'service', // 'service': the service icon replaces an icon set on the item; 'own': an icon set on the item stays
  items: true,     // linked items, cards, rows, chapters, Services sections, moving strips, tile grids
  flows: true,     // flow buttons and icons
  modals: true,    // the pop-up's title
  pageTop: false   // the title at the top of the service page (its hero or page banner)
});

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const hexOk = (c) => typeof c === 'string' && /^#[\da-f]{3,8}$/i.test(c);

/** The look settings, with defaults for missing keys. */
export function serviceLookSettings(cfg) {
  const s = cfg && cfg.site && isObj(cfg.site.serviceLook) ? cfg.site.serviceLook : {};
  return { ...SERVICE_LOOK_DEFAULTS(), ...s };
}

/** The pages marked as services by hand (page.service), in page order. */
export function servicePages(cfg) {
  return ((cfg && cfg.pages) || []).filter((p) => p && p.id && isObj(p.service) && p.service.on !== false);
}

/**
 * Every service, one record each: { key, name, holder, page, cat, old }. holder is the object that keeps its icon and
 * colour (the tree entry, or page.service for an old service). Tree entries come first, in tree list order.
 */
export function serviceRecords(cfg) {
  const pages = new Map(((cfg && cfg.pages) || []).filter((p) => p && p.id).map((p) => [p.id, p]));
  const recs = ((cfg && cfg.categories) || []).filter((c) => c && c.id && isServiceCat(cfg, c.id))
    .map((c) => ({ key: 'cat:' + c.id, name: c.label || c.id, holder: c, page: c.page && pages.has(c.page) ? c.page : '', cat: c.id, old: false }));
  const linked = new Set(recs.map((r) => r.page).filter(Boolean));
  servicePages(cfg).forEach((p) => { if (!linked.has(p.id)) recs.push({ key: 'page:' + p.id, name: p.title || p.id, holder: p.service, page: p.id, cat: '', old: true }); });
  return recs;
}
/** Is this page about a service (a tree entry's page, or marked by hand)? */
export function isServicePage(cfg, p) {
  if (!p) return false;
  if (isObj(p.service) && p.service.on !== false) return true;
  return ((cfg && cfg.categories) || []).some((c) => c && c.page === p.id && isServiceCat(cfg, c.id));
}
/**
 * Older saves kept a service's icon and colour on its page (page.service). The tree entry that links to that page takes
 * them (when it has none of its own), so each service has one record. Returns how many moved.
 */
export function moveLooksToTree(cfg) {
  let n = 0;
  ((cfg && cfg.categories) || []).forEach((c) => {
    if (!c || !c.page || !isServiceCat(cfg, c.id)) return;
    const p = ((cfg && cfg.pages) || []).find((x) => x && x.id === c.page); const sv = p && isObj(p.service) ? p.service : null;
    if (!sv || (!sv.icon && !sv.color)) return;
    if (!c.icon && sv.icon) c.icon = sv.icon;
    if (!c.color && hexOk(sv.color)) c.color = sv.color;
    delete sv.icon; delete sv.color; n++;
  });
  return n;
}

/** The page id a pop-up belongs to: its own setting (modal.servicePage), else the page whose id matches "md-<page id>". */
export function modalServicePage(cfg, md) {
  if (!md) return '';
  if (md.servicePage) return md.servicePage;
  const m = /^md-(.+)$/.exec(md.id || '');
  return m && ((cfg && cfg.pages) || []).some((p) => p && p.id === m[1]) ? m[1] : '';
}

/** A map of page id → service, plus pop-up id → service (and tree entry id → service). */
export function serviceIndex(cfg) {
  const byPage = new Map(), byModal = new Map(), byCat = new Map();
  const pages = new Map(((cfg && cfg.pages) || []).filter((p) => p && p.id).map((p) => [p.id, p]));
  serviceRecords(cfg).forEach((r) => {
    const ps = r.page && pages.get(r.page), legacy = ps && isObj(ps.service) ? ps.service : {}; // a tree entry not yet given its page's old look
    const look = { page: r.page, cat: r.cat, name: r.name, holder: r.holder, icon: r.holder.icon || legacy.icon || '', color: hexOk(r.holder.color) ? r.holder.color : hexOk(legacy.color) ? legacy.color : '' };
    if (r.cat) byCat.set(r.cat, look);
    if (r.page && !byPage.has(r.page)) byPage.set(r.page, look);
  });
  ((cfg && cfg.modals) || []).forEach((m) => {
    if (!m || !m.id) return;
    const pid = modalServicePage(cfg, m);
    const look = (pid && byPage.get(pid)) || (m.category && byCat.get(m.category)) || null;
    if (look) byModal.set(m.id, look);
  });
  return { byPage, byModal, byCat };
}

/** The service an action opens (a page, a label on a page, or a pop-up), or null. */
export function serviceForAction(idx, a) {
  if (!isObj(a) || !a.target) return null;
  if (a.type === 'page') return idx.byPage.get(String(a.target).split('/')[0]) || idx.byPage.get(a.target) || null;
  if (a.type === 'modal') return idx.byModal.get(a.target) || null;
  return null;
}

/** The icon and colour one thing shows, given what it has itself and its service. */
export function resolveLook(own, svc, wins) {
  const icon = own.icon || '', color = hexOk(own.color) ? own.color : '';
  if (!svc || (!svc.icon && !svc.color)) return { icon, color };
  if (wins === 'own' && icon) return { icon, color: color || svc.color };
  return { icon: svc.icon || icon, color: svc.color || color };
}

/* Items in each section type: the list, where the icon goes, and where its click is. */
const HEAD = ['headIcon', 'headIconColor'], PLAIN = ['icon', 'iconColor'];
const ITEM_LISTS = { chapters: HEAD, grid: HEAD, accordion: HEAD, division: HEAD, marquee: PLAIN, bento: PLAIN };
/** Item list section types → [icon key, colour key] on their items. */
export const ITEM_ICON_KEYS = ITEM_LISTS;
const actOf = (it) => (it && isObj(it.action) && it.action.target ? it.action : it && isObj(it.more) && isObj(it.more.action) ? it.more.action : null);

function lookItem(it, keys, idx, S) {
  if (!isObj(it) || it.ownIcon) return it;
  const svc = serviceForAction(idx, actOf(it)); if (!svc) return it;
  const r = resolveLook({ icon: it[keys[0]], color: it[keys[1]] }, svc, S.wins);
  if (r.icon === (it[keys[0]] || '') && r.color === (it[keys[1]] || '')) return it;
  return { ...it, [keys[0]]: r.icon, [keys[1]]: r.color };
}
const mapList = (list, fn) => { if (!Array.isArray(list)) return list; let changed = false; const out = list.map((x) => { const y = fn(x); if (y !== x) changed = true; return y; }); return changed ? out : list; };

function lookSection(sec, idx, S, topOf) {
  if (!isObj(sec)) return sec;
  let out = sec;
  const set = (k, v) => { if (v !== out[k]) { if (out === sec) out = { ...sec }; out[k] = v; } };
  if (S.items) {
    const keys = ITEM_LISTS[sec.type];
    if (keys) set('items', mapList(sec.items, (it) => lookItem(it, keys, idx, S)));
    if (sec.type === 'services') set('groups', mapList(sec.groups, (g) => {
      if (!isObj(g)) return g; const items = mapList(g.items, (it) => lookItem(it, PLAIN, idx, S));
      return items === g.items ? g : { ...g, items };
    }));
  }
  if (topOf && !sec.ownIcon) { // the first section of a service page: its title icon
    const r = resolveLook({ icon: sec.headIcon, color: sec.headIconColor }, topOf, S.wins);
    set('headIcon', r.icon); set('headIconColor', r.color);
  }
  return out;
}
const lookSections = (list, idx, S, topOf) => mapList(list, (s) => lookSection(s, idx, S, topOf && list && s === list.find((x) => x && !x.hidden) ? topOf : null));

/**
 * Returns the settings with every service's icon and colour filled in where the service shows.
 * The settings passed in are not changed (only the changed parts are copied).
 */
export function applyServiceLooks(cfg) {
  if (!isObj(cfg)) return cfg;
  const S = serviceLookSettings(cfg); if (!S.on) return cfg;
  const idx = serviceIndex(cfg); if (!idx.byPage.size && !idx.byModal.size) return cfg;
  const out = { ...cfg };
  out.pages = mapList(cfg.pages, (p) => {
    if (!isObj(p)) return p;
    const svc = S.pageTop ? idx.byPage.get(p.id) : null;
    const sections = lookSections(p.sections, idx, S, svc);
    return sections === p.sections ? p : { ...p, sections };
  });
  out.modals = mapList(cfg.modals, (m) => {
    if (!isObj(m)) return m;
    let o = m;
    const sections = lookSections(m.sections, idx, S, null);
    if (sections !== m.sections) o = { ...o, sections };
    const svc = S.modals && !m.ownIcon ? idx.byModal.get(m.id) : null;
    if (svc) { const r = resolveLook({ icon: m.titleIcon, color: m.titleIconColor }, svc, S.wins); if (r.icon !== (m.titleIcon || '') || r.color !== (m.titleIconColor || '')) o = { ...o, titleIcon: r.icon, titleIconColor: r.color }; }
    return o;
  });
  if (S.flows) out.flows = mapList(cfg.flows, (f) => {
    if (!isObj(f)) return f;
    const items = mapList(f.items, (it) => (isObj(it) && (it.kind || 'button') !== 'svg' ? lookItem(it, PLAIN, idx, S) : it));
    return items === f.items ? f : { ...f, items };
  });
  return out;
}

/* ---------- studio helpers ---------- */

/** Pages that look like services but are not marked yet: pages a Services section links to, and pages with a "md-<id>" pop-up. */
export function suggestServices(cfg) {
  const marked = new Set(servicePages(cfg).map((p) => p.id)), pages = new Set(((cfg && cfg.pages) || []).map((p) => p && p.id));
  const found = [];
  const add = (id) => { id = id && String(id).split('/')[0]; if (id && pages.has(id) && !marked.has(id) && !found.includes(id)) found.push(id); };
  const all = [];
  ((cfg && cfg.pages) || []).forEach((p) => p && all.push(...(p.sections || [])));
  ((cfg && cfg.modals) || []).forEach((m) => m && all.push(...(m.sections || [])));
  all.forEach((s) => { if (isObj(s) && s.type === 'services') (s.groups || []).forEach((g) => isObj(g) && (g.items || []).forEach((it) => { const a = isObj(it) && it.action; if (isObj(a) && a.type === 'page') add(a.target); })); });
  ((cfg && cfg.modals) || []).forEach((m) => { const m2 = m && /^md-(.+)$/.exec(m.id || ''); if (m2) add(m2[1]); });
  return found;
}

/** The icon most often set by hand on things that open this service (to start a new service with it). */
export function commonIcon(cfg, pageId) {
  const idx = { byPage: new Map([[pageId, { page: pageId }]]), byModal: new Map() };
  ((cfg && cfg.modals) || []).forEach((m) => { if (m && modalServicePage(cfg, m) === pageId) idx.byModal.set(m.id, { page: pageId }); });
  const count = new Map(), bump = (ic) => { if (ic) count.set(ic, (count.get(ic) || 0) + 1); };
  const look = (sec) => { if (!isObj(sec)) return; const keys = ITEM_LISTS[sec.type];
    if (keys) (sec.items || []).forEach((it) => { if (serviceForAction(idx, actOf(it))) bump(it[keys[0]]); });
    if (sec.type === 'services') (sec.groups || []).forEach((g) => isObj(g) && (g.items || []).forEach((it) => { if (serviceForAction(idx, actOf(it))) bump(it.icon); })); };
  ((cfg && cfg.pages) || []).forEach((p) => p && (p.sections || []).forEach(look));
  ((cfg && cfg.modals) || []).forEach((m) => m && (m.sections || []).forEach(look));
  ((cfg && cfg.flows) || []).forEach((f) => f && (f.items || []).forEach((it) => { if (serviceForAction(idx, actOf(it))) bump(it.icon); }));
  let best = '', n = 0; count.forEach((v, k) => { if (v > n) { best = k; n = v; } });
  return best;
}

/** How many places show this service (for the studio list). */
export function serviceUseCount(cfg, pageId) {
  const svc = { page: pageId, icon: 'x', color: '' };
  const idx = { byPage: new Map([[pageId, svc]]), byModal: new Map() };
  ((cfg && cfg.modals) || []).forEach((m) => { if (m && modalServicePage(cfg, m) === pageId) idx.byModal.set(m.id, svc); });
  let n = idx.byModal.size;
  const hit = (it) => isObj(it) && !it.ownIcon && serviceForAction(idx, actOf(it));
  const look = (sec) => { if (!isObj(sec)) return; if (ITEM_LISTS[sec.type]) (sec.items || []).forEach((it) => { if (hit(it)) n++; });
    if (sec.type === 'services') (sec.groups || []).forEach((g) => isObj(g) && (g.items || []).forEach((it) => { if (hit(it)) n++; })); };
  ((cfg && cfg.pages) || []).forEach((p) => p && (p.sections || []).forEach(look));
  ((cfg && cfg.modals) || []).forEach((m) => m && (m.sections || []).forEach(look));
  ((cfg && cfg.flows) || []).forEach((f) => f && (f.items || []).forEach((it) => { if (isObj(it) && !it.ownIcon && (it.kind || 'button') !== 'svg' && serviceForAction(idx, actOf(it))) n++; }));
  return n;
}
