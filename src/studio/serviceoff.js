/* ================= SERVICES "HIDDEN FOR NOW" =================
   A category in the services tree can be switched to "Hidden for now" (c.off = true) in Pages and content → Services and categories.
   Then that service, and every service under it, disappears from the site until it is switched back on:
   - its page (c.page, or a page whose own category is in it) leaves the site, the menu and the search-engine pages,
   - its pop-up (modal.servicePage, "md-<page id>", or a pop-up whose category is in it) leaves the site,
   - every item, card, slide, flow button or section button that opens that page or pop-up is left out,
   - sections set to one of its categories are left out, and so are products filed under it.
   Nothing saved changes: the rules run on a copy when the site is drawn (site.js renderSite) and when Publish builds
   the static pages (seo.js buildPlan). Pure (imports pure modules only); tested in tests/serviceoff.test.ts. */
import { catFamily } from './libcats';
import { modalServicePage } from './servicelook';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

/** Every category hidden for now, with everything under it. */
export function offCategories(cfg) {
  const out = new Set();
  ((cfg && cfg.categories) || []).forEach((c) => { if (c && c.off) catFamily(cfg, c.id).forEach((x) => out.add(x)); });
  return out;
}

/** { cats, pages, modals }: the ids that leave the site. */
export function offParts(cfg) {
  const cats = offCategories(cfg), pages = new Set(), modals = new Set();
  if (!cats.size) return { cats, pages, modals };
  (cfg.categories || []).forEach((c) => { if (c && cats.has(c.id) && c.page) pages.add(c.page); });
  (cfg.pages || []).forEach((p) => { if (p && p.category && cats.has(p.category)) pages.add(p.id); });
  const home = cfg.site && cfg.site.homePage; if (home) pages.delete(home); // the home page always stays
  (cfg.modals || []).forEach((m) => { if (!m) return; const pid = modalServicePage(cfg, m); if ((pid && pages.has(pid)) || (m.category && cats.has(m.category))) modals.add(m.id); });
  return { cats, pages, modals };
}

/** Does this click open something that is hidden for now? */
export function opensOff(a, parts) {
  if (!isObj(a) || !a.target) return false;
  if (a.type === 'page') { const t = String(a.target); return parts.pages.has(t) || [...parts.pages].some((p) => t.startsWith(p + '/')); }
  if (a.type === 'modal') return parts.modals.has(a.target);
  return false;
}
const clickOf = (o) => (isObj(o.action) ? o.action : isObj(o.more) && isObj(o.more.action) ? o.more.action : null);

/* Leaves out, at any depth, list entries whose click opens a hidden page or pop-up, and buttons that do.
   Returns the same object when nothing changed. */
function prune(v, parts) {
  if (Array.isArray(v)) {
    let changed = false; const out = [];
    v.forEach((x) => { if (isObj(x) && opensOff(clickOf(x), parts)) { changed = true; return; } const y = prune(x, parts); if (y !== x) changed = true; out.push(y); });
    return changed ? out : v;
  }
  if (!isObj(v)) return v;
  let out = v;
  Object.keys(v).forEach((k) => {
    const x = v[k]; let y;
    if (k === 'button' && isObj(x) && opensOff(clickOf(x), parts)) y = { ...x, label: '' }; // an empty label hides a button
    else y = prune(x, parts);
    if (y !== x) { if (out === v) out = { ...v }; out[k] = y; }
  });
  return out;
}
const keepSection = (s, parts) => !(isObj(s) && typeof s.category === 'string' && parts.cats.has(s.category));
const pruneSections = (list, parts) => { if (!Array.isArray(list)) return list; const kept = list.filter((s) => keepSection(s, parts)); const out = prune(kept, parts); return out === kept && kept.length === list.length ? list : out; };

/**
 * The settings without the services hidden for now (see the top of this file). The settings passed in are not
 * changed; with nothing hidden they come back as they are.
 */
export function applyServicesOff(cfg) {
  if (!isObj(cfg)) return cfg;
  const parts = offParts(cfg); if (!parts.cats.size) return cfg;
  const out = { ...cfg };
  out.pages = (cfg.pages || []).filter((p) => !(p && parts.pages.has(p.id))).map((p) => { if (!isObj(p)) return p; const s = pruneSections(p.sections, parts); return s === p.sections ? p : { ...p, sections: s }; });
  out.modals = (cfg.modals || []).filter((m) => !(m && parts.modals.has(m.id))).map((m) => { if (!isObj(m)) return m; const o = prune(m, parts); const s = pruneSections(o.sections, parts); return s === o.sections ? o : { ...o, sections: s }; });
  if (Array.isArray(cfg.flows)) out.flows = prune(cfg.flows, parts);
  if (Array.isArray(cfg.products)) out.products = cfg.products.filter((p) => !(p && p.type && parts.cats.has(p.type)));
  if (isObj(cfg.site)) out.site = prune(cfg.site, parts); // header buttons, bottom menu and other site-wide links
  return out;
}

/** How many places a hidden-for-now category takes off the site (for the studio's note). */
export function offCount(cfg, id) {
  const one = { ...cfg, categories: (cfg.categories || []).map((c) => (c && c.id === id ? { ...c, off: true } : c && c.off ? { ...c, off: false } : c)) };
  const p = offParts(one);
  return { services: p.cats.size, pages: p.pages.size, modals: p.modals.size };
}
