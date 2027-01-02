/* ================= MAKE A SITE THE MAIN WEBSITE =================
   Pure (tests/mainsite.test.ts); the button is in sitespanel.js. Dorma's own settings hold more than its pages: the whole
   Library, every service (Social, clients' presentations and other sites read them) and the studio's shared settings. So a
   site never replaces them as a whole: its pages, pop-ups, flows, articles, menus and design come over, the rest stays.
   Services the new site doesn't show stay in the tree, Hidden for now. Spotlight pages (Coming soon, greetings) stay as
   they are, on or off. */
import { fileKey, FROM_DORMA } from './sharedlib';
import { catRoot } from './libcats';

const arr = (v) => (Array.isArray(v) ? v : []), isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v), copy = (v) => JSON.parse(JSON.stringify(v));
/** The studio's own, never a website's: kept from the main site. */
const STAYS = ['proposalKit', 'uploads', 'mockups', 'stock', 'health', 'backups', 'libIgnore', 'carouselSets', 'davinci', 'version', 'contentVersion'];
/** Lists that stay as long as the new site brings none of its own. */
const IF_NONE = ['needs', 'styles', 'products', 'catalogues'];

/** Every block id used inside v. */
const blocksIn = (v, out = new Set()) => { if (Array.isArray(v)) v.forEach((x) => blocksIn(x, out)); else if (isObj(v)) { if (v.type === 'block' && v.blockId) out.add(v.blockId); Object.values(v).forEach((x) => blocksIn(x, out)); } return out; };
const swapIds = (v, map) => { if (Array.isArray(v)) return v.map((x) => swapIds(x, map)); if (isObj(v)) { Object.keys(v).forEach((k) => { v[k] = swapIds(v[k], map); }); return v; } return typeof v === 'string' && map.has(v) ? map.get(v) : v; };

/** The main site's settings with the site `next` on top. Neither is changed. */
export function takeOver(main, next) {
  const m = copy(main); let n = copy(next);
  /* files: the main Library stays whole; what the site took from it is that same file again */
  const lib = arr(m.media), byId = new Map(lib.map((x) => [x.id, x])), byFile = new Map(lib.filter(fileKey).map((x) => [fileKey(x), x])), map = new Map(), fresh = [];
  arr(n.media).forEach((x) => {
    if (!x || !x.id) return; const same = byFile.get(fileKey(x)) || (fileKey(x) ? null : byId.get(x.id));
    if (same) { if (same.id !== x.id) map.set(x.id, same.id); return; }
    const y = { ...x }; delete y.from; delete y.sys; if (byId.has(y.id)) { const id = y.id + '-new'; map.set(y.id, id); y.id = id; } fresh.push(y); });
  delete n.media; if (map.size) n = swapIds(n, map);
  const out = { ...m, ...n, media: [...lib, ...fresh] };
  STAYS.forEach((k) => { if (k in m) out[k] = m[k]; else delete out[k]; });
  IF_NONE.forEach((k) => { if (!arr(n[k]).length && k in m) out[k] = m[k]; });
  /* services and folders: the site's tree first, then what only the main site has */
  const mine = arr(n.categories).filter((c) => c && c.id !== FROM_DORMA), have = new Set(mine.map((c) => c.id)), rest = arr(m.categories).filter((c) => c && !have.has(c.id));
  rest.forEach((c) => { const r = catRoot(m, c.id); if (r && r.kind === 'service' && (!c.parent || have.has(c.parent))) c.off = true; });
  out.categories = [...mine, ...rest]; const all = new Set(out.categories.map((c) => c.id)); out.media.forEach((x) => { if (x.category && !all.has(x.category)) x.category = 'unclassified'; });
  /* spotlight pages and the saved sections they use */
  const ids = new Set(arr(n.pages).map((p) => p && p.id)), spots = arr(m.pages).filter((p) => p && p.spot && !ids.has(p.id)); out.pages = [...arr(n.pages), ...spots];
  const need = blocksIn(spots), got = new Set(arr(n.blocks).map((b) => b && b.id)); out.blocks = [...arr(n.blocks), ...arr(m.blocks).filter((b) => b && need.has(b.id) && !got.has(b.id))];
  /* writing settings the new site left empty (house rules, service references) */
  const empty = (v) => v == null || v === '' || (typeof v === 'object' && !Object.keys(v).length);
  out.ai = { ...n.ai }; Object.entries(m.ai || {}).forEach(([k, v]) => { if (empty(out.ai[k])) out.ai[k] = v; });
  /* icons both have, and the studio's link settings */
  if (isObj(m.icons) && isObj(n.icons)) out.icons = { ...m.icons, ...n.icons }; else if (Array.isArray(m.icons)) { const k = new Set(arr(n.icons).map((i) => i && i.id)); out.icons = [...arr(n.icons), ...m.icons.filter((i) => i && !k.has(i.id))]; }
  out.adCarousels = arr(n.adCarousels); out.campaigns = arr(m.campaigns); delete out.libLinks; delete out.sysTake;
  out.site = { ...n.site, seo: { ...(n.site && n.site.seo), siteUrl: ((m.site || {}).seo || {}).siteUrl || '' } }; delete out.site.kit;
  out.categories.forEach((c) => { delete c.sys; }); arr(out.glossary && out.glossary.terms).forEach((t) => { if (t) delete t.sys; });
  return out;
}
/** For the question before it: what goes, what stays. */
export function takeOverWords(main, next) {
  const out = takeOver(main, next), n = (k) => arr(main[k]).length, many = (c, w) => c + ' ' + w + (c === 1 ? '' : 's'), keep = new Set(out.pages.map((p) => p && p.id)), spots = arr(main.pages).filter((p) => p && p.spot), on = spots.find((p) => p.spot.on && p.spot.mode !== 'before');
  const gone = arr(main.pages).filter((p) => p && !(p.spot && keep.has(p.id))).length;
  return { goes: [many(gone, 'page'), many(n('modals'), 'pop-up'), many(n('flows'), 'flow'), many(arr(main.posts).length, 'article')], comes: [many(arr(next.pages).length, 'page'), many(arr(next.posts).length, 'article')], files: out.media.length, comingSoon: !!on };
}
