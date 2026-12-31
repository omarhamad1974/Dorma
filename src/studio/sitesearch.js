/* ================= SITE SEARCH (section "siteSearch") · MODEL =================
   Pure (no DOM; tested in tests/sitesearch.test.ts). A search box for visitors over what the site already has:
   news and articles, services that have their own page, pages in the menu, and (when switched on) products.
   Nothing is copied: the index is built from the settings each time the section is drawn, so a change in the
   studio is searchable at once. Matching is forgiving in English and Arabic: both languages of every title and
   text are searched, with the studio's one spelling (searchtext.js foldText: Arabic letter forms, no harakat, the
   ال prefix taken off) and, only when nothing matches exactly, a typo-tolerant second pass (fuzzyFind). The two
   helpers are handed in (loaded only when a visitor types), so the public page does not carry Fuse until then.
   sec = { kinds? | showNews/showServices/showPages (on unless false), showProducts (off unless true), hiddenPages,
   startWith 'latest'|'none', limit, placeholder, noneText }. Drawn by sitesearchsite.js. */
import { productLive } from './shop';
import { isServiceCat, catFamily } from './libcats';

export const SEARCH_KINDS = [['news', 'Articles and news'], ['services', 'Services'], ['pages', 'Pages'], ['products', 'Products']];
const KIND_ORDER = SEARCH_KINDS.map((k) => k[0]);

const str = (v) => (typeof v === 'string' ? v : v && typeof v === 'object' ? v.en || v.ar || '' : '');
/** Both languages of a text, so an Arabic visitor finds an English-only title and the other way round. */
const both = (v) => (typeof v === 'string' ? v : v && typeof v === 'object' ? [v.en, v.ar].filter((x) => typeof x === 'string' && x).join(' ') : '');
const strip = (s) => String(s || '').replace(/<[^>]*>/g, ' ').replace(/[#*_`>\[\]()-]+/g, ' ').replace(/\s+/g, ' ').trim();
const clip = (s, n) => (s.length > n ? s.slice(0, n) : s);

/** The kinds a section searches: sec.kinds when given, else the switches (products only when showProducts is true). */
export function searchKinds(sec = {}) {
  if (Array.isArray(sec.kinds) && sec.kinds.length) return sec.kinds.filter((k) => KIND_ORDER.includes(k));
  const sw = { news: 'showNews', services: 'showServices', pages: 'showPages' };
  return KIND_ORDER.filter((k) => (k === 'products' ? sec.showProducts === true : sec[sw[k]] !== false));
}

const offSet = (cfg) => { const s = new Set(); (cfg.categories || []).forEach((c) => { if (c && c.off) catFamily(cfg, c.id).forEach((x) => s.add(x)); }); return s; };
const oldCopy = (p) => p.nav === false && /-previous/.test(p.id || '');

/** The words a page holds: the titles and short texts of its sections (not hidden), so a page is found by what it says. */
export function pageWords(page) {
  const out = [];
  (page && page.sections || []).forEach((s) => {
    if (!s || typeof s !== 'object' || s.hidden || out.length >= 24) return;
    [s.title, s.text, s.eyebrow].forEach((v) => { const t = strip(both(v)); if (t) out.push(t); });
  });
  return clip(out.join(' '), 1800);
}

/**
 * What can be found: [{ kind, id, title, text, media, icon, color, href | product, hay: { title, text } }].
 * opts.posts = the visible posts (newest first; default cfg.posts), opts.preview = studio preview (products not live yet show).
 */
export function searchItems(cfg, sec = {}, { posts = null, preview = false } = {}) {
  const kinds = searchKinds(sec), out = [];
  const off = offSet(cfg), pages = new Map((cfg.pages || []).filter((p) => p && p.id && !p.spot).map((p) => [p.id, p]));
  const used = new Set(['home']);
  if (kinds.includes('services')) (cfg.categories || []).forEach((c) => {
    if (!c || off.has(c.id) || !isServiceCat(cfg, c.id)) return;
    const pg = (c.page && pages.get(c.page)) || [...pages.values()].find((p) => p.category === c.id);
    if (!pg || used.has(pg.id) || oldCopy(pg)) return;
    used.add(pg.id);
    const title = (typeof c.short === 'string' && c.short) || c.label || c.id;
    out.push({ kind: 'services', id: c.id, title, text: c.text || '', media: c.cover || '', icon: c.icon || '', color: c.color || '', href: '#' + pg.id,
      hay: { title: both(title) + ' ' + both(c.label), text: strip(both(c.text) + ' ' + both(c.desc)) + ' ' + pageWords(pg) } });
  });
  if (kinds.includes('pages')) pages.forEach((p) => {
    if (used.has(p.id) || oldCopy(p) || p.noSearch === true || (p.category && off.has(p.category))) return;
    if (p.nav === false && sec.hiddenPages !== true) return; // pages in the menu, unless the section says all
    used.add(p.id);
    out.push({ kind: 'pages', id: p.id, title: p.title || p.id, text: '', media: '', href: '#' + p.id, hay: { title: both(p.title) || p.id, text: pageWords(p) } });
  });
  if (kinds.includes('news')) (posts || cfg.posts || []).forEach((p) => {
    if (!p || !str(p.title) || (p.category && off.has(p.category))) return;
    const tags = Array.isArray(p.tags) ? p.tags.map(both).join(' ') : '';
    out.push({ kind: 'news', id: p.slug || p.id, title: p.title, text: p.excerpt || '', media: p.cover || '', href: '#post/' + encodeURIComponent(p.slug || p.id),
      hay: { title: both(p.title), text: strip(both(p.excerpt) + ' ' + tags + ' ' + clip(both(p.body), 2000)) } });
  });
  if (kinds.includes('products')) (cfg.products || []).forEach((p) => {
    if (!p || p.hidden || (!preview && !productLive(cfg, p)) || !str(p.title) || (p.type && off.has(p.type))) return;
    out.push({ kind: 'products', id: p.id, title: p.title, text: p.text || p.desc || '', media: (Array.isArray(p.media) && p.media[0]) || '', product: p.id, hay: { title: both(p.title), text: strip(both(p.text) + ' ' + both(p.desc)) } });
  });
  return out;
}

const plainFold = (s) => String(s == null ? '' : s).toLowerCase().replace(/\s+/g, ' ').trim();
/** Shortest search: two letters (an Arabic word can be that short). */
export const MIN_QUERY = 2;
export const queryReady = (q) => plainFold(q).replace(/ /g, '').length >= MIN_QUERY;

/**
 * The matches for what a visitor typed, best first. Every word must be found, in a title (worth more, most when the
 * title or one of its words starts with it) or in the text. opts.fold = the folding function (default: lower case),
 * opts.fuzzy = fuzzyFind from searchtext.js for a second pass when nothing matches exactly. Never more than opts.limit.
 */
export function searchResults(items, q, { fold = plainFold, fuzzy = null, limit = 24 } = {}) {
  const query = fold(q);
  if (!Array.isArray(items) || query.replace(/ /g, '').length < MIN_QUERY) return [];
  const words = query.split(' ').filter(Boolean), scored = [];
  items.forEach((it, i) => {
    const t = fold(it.hay && it.hay.title), x = fold(it.hay && it.hay.text); let s = 0;
    for (const w of words) {
      const inT = t.includes(w), inX = x.includes(w);
      if (!inT && !inX) return;
      s += inT ? (t.startsWith(w) || t.includes(' ' + w) ? 4 : 3) : 1;
    }
    scored.push({ s, i, it });
  });
  scored.sort((a, b) => b.s - a.s || KIND_ORDER.indexOf(a.it.kind) - KIND_ORDER.indexOf(b.it.kind) || a.i - b.i);
  let out = scored.map((r) => r.it);
  if (!out.length && typeof fuzzy === 'function') out = fuzzy(items, q, [{ name: 't', weight: 2, get: (it) => it.hay.title }, { name: 'x', weight: 1, get: (it) => it.hay.text }]);
  return out.slice(0, Math.max(1, limit));
}

/** [{ kind, count }] for the chips, in the fixed kind order. */
export const kindCounts = (results) => KIND_ORDER.map((kind) => ({ kind, count: results.filter((r) => r.kind === kind).length })).filter((c) => c.count > 0);
export const filterKind = (results, kind) => (kind ? results.filter((r) => r.kind === kind) : results);

/** What shows before anything is typed: the newest articles (items come newest first), unless the section says nothing. */
export function startItems(items, sec = {}) {
  if (sec.startWith === 'none') return [];
  const n = Math.max(1, Math.min(24, +sec.limit || 9));
  return (items || []).filter((it) => it.kind === 'news').slice(0, n);
}
