/* ================= RELATED ITEMS (section "related", C04) · MODEL =================
   Pure (no DOM; tested in tests/related.test.ts). A "You may also like" section lists what shares a category with the
   page: services (tree entries that have their own page), other pages, news posts and products. Hand picks (sec.items,
   each with a button action) come first; the rest follow by how near their category is (same 10, under/over 6,
   same main group 4), then by kind order.
   sec = { from (category id, '' = the page's own), showServices/showPages/showNews/showProducts, limit, items:[{title,text,media,action}] }. */
import { productLive } from './shop';
import { catChain, catFamily, isServiceCat } from './libcats';

export const RELATED_KINDS = [['services', 'Services'], ['pages', 'Pages'], ['news', 'News posts'], ['products', 'Products']];
const KIND_ORDER = RELATED_KINDS.map((k) => k[0]);
const str = (v) => (typeof v === 'string' ? v : v && typeof v === 'object' ? v.en || v.ar || '' : '');

/** The kinds a section lists: sec.kinds when given, else the switches showServices/showPages/showNews/showProducts (on unless false). */
export function relatedKinds(sec = {}) {
  if (Array.isArray(sec.kinds) && sec.kinds.length) return sec.kinds.filter((k) => KIND_ORDER.includes(k));
  const sw = { services: 'showServices', pages: 'showPages', news: 'showNews', products: 'showProducts' };
  return KIND_ORDER.filter((k) => sec[sw[k]] !== false);
}

/** How near two categories are: 10 same, 6 one under the other, 4 same main group, 0 not related. */
export function nearness(cfg, a, b) {
  if (!a || !b) return 0; if (a === b) return 10;
  if (catFamily(cfg, a).has(b) || catFamily(cfg, b).has(a)) return 6;
  const pa = catChain(cfg, a), pb = catChain(cfg, b);
  return pa[1] && pb[1] && pa[1].id === pb[1].id ? 4 : 0;
}

/** The category a page stands for: its own, else a tree entry that names the page. */
export function pageCategory(cfg, page) {
  if (!page) return '';
  if (typeof page.category === 'string' && page.category) return page.category;
  const c = (cfg.categories || []).find((x) => x && x.page && x.page === page.id);
  return c ? c.id : '';
}

const offSet = (cfg) => { const s = new Set(); (cfg.categories || []).forEach((c) => { if (c && c.off) catFamily(cfg, c.id).forEach((x) => s.add(x)); }); return s; };
const oldCopy = (p) => p.nav === false && /-previous/.test(p.id || '');
const firstPic = (cfg, id) => { const c = (cfg.categories || []).find((x) => x && x.id === id); return c && c.cover ? c.cover : ''; };

/**
 * What the section shows: [{ kind, id, title, text, media, href | product | action, cat, score }].
 * opts.page = the page it sits on (left out of the list), opts.posts = visible posts (newest first; default cfg.posts).
 */
export function relatedItems(cfg, sec = {}, { page = null, posts = null, preview = false } = {}) {
  const kinds = relatedKinds(sec);
  const limit = Math.max(1, Math.min(24, +sec.limit || 6));
  const from = (typeof sec.from === 'string' && sec.from) || pageCategory(cfg, page);
  const out = [];
  (sec.items || []).filter((x) => x && !x.hidden && (str(x.title) || x.media)).forEach((x, i) => out.push({ kind: 'pick', id: 'pick-' + i, title: x.title, text: x.text || '', media: x.media || '', icon: x.icon || '', action: x.action || null, score: 100 }));
  if (!from) return out.slice(0, limit);
  const off = offSet(cfg), pages = new Map((cfg.pages || []).filter((p) => p && p.id && !p.spot && !p.tryout).map((p) => [p.id, p]));
  const here = page && page.id, used = new Set(here ? [here] : []);
  const add = (it) => { if (it.score > 0) out.push(it); };
  if (kinds.includes('services')) (cfg.categories || []).forEach((c) => {
    if (!c || off.has(c.id) || !isServiceCat(cfg, c.id) || c.id === from) return;
    const pg = (c.page && pages.get(c.page)) || [...pages.values()].find((p) => p.category === c.id);
    if (!pg || used.has(pg.id) || oldCopy(pg)) return;
    used.add(pg.id);
    add({ kind: 'services', id: c.id, title: (typeof c.short === 'string' && c.short) || c.label || c.id, text: c.text || '', media: c.cover || '', icon: c.icon || '', color: c.color || '', href: '#' + pg.id, cat: c.id, score: nearness(cfg, from, c.id) });
  });
  if (kinds.includes('pages')) pages.forEach((p) => {
    if (used.has(p.id) || oldCopy(p) || p.id === 'home') return;
    const cat = pageCategory(cfg, p); if (!cat || off.has(cat)) return;
    used.add(p.id);
    add({ kind: 'pages', id: p.id, title: p.title || p.id, text: '', media: firstPic(cfg, cat), href: '#' + p.id, cat, score: nearness(cfg, from, cat) });
  });
  if (kinds.includes('news')) (posts || cfg.posts || []).forEach((p) => {
    if (!p || !p.category || off.has(p.category)) return;
    add({ kind: 'news', id: p.slug || p.id, title: p.title || '', text: p.excerpt || '', media: p.cover || '', href: '#post/' + encodeURIComponent(p.slug || p.id), cat: p.category, score: nearness(cfg, from, p.category) });
  });
  if (kinds.includes('products')) (cfg.products || []).forEach((p) => {
    if (!p || p.hidden || (!preview && !productLive(cfg, p)) || !p.type || off.has(p.type)) return;
    add({ kind: 'products', id: p.id, title: p.title || '', text: p.text || '', media: (Array.isArray(p.media) && p.media[0]) || '', product: p.id, cat: p.type, score: nearness(cfg, from, p.type) });
  });
  const rank = (k) => (k === 'pick' ? -1 : kinds.indexOf(k));
  return out.map((it, i) => ({ it, i })).sort((a, b) => b.it.score - a.it.score || rank(a.it.kind) - rank(b.it.kind) || a.i - b.i).slice(0, limit).map((x) => x.it);
}

/** Studio line: what a related section would show on a page, e.g. "4 to show: 2 services, 1 page, 1 news post". */
export function relatedSummary(items) {
  const n = { pick: 0, services: 0, pages: 0, news: 0, products: 0 };
  (items || []).forEach((it) => { n[it.kind] = (n[it.kind] || 0) + 1; });
  const parts = [[n.pick, 'hand pick', 'hand picks'], [n.services, 'service', 'services'], [n.pages, 'page', 'pages'], [n.news, 'news post', 'news posts'], [n.products, 'product', 'products']]
    .filter((x) => x[0]).map((x) => x[0] + ' ' + (x[0] === 1 ? x[1] : x[2]));
  return (items || []).length ? (items.length + ' to show: ' + parts.join(', ')) : 'Nothing to show yet';
}
