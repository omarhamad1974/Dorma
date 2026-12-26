/* ================= PORTFOLIO PDF · RULES (pure) =================
   A portfolio is a set of A4 landscape pages made from the services tree and the Library, for one client or for anyone.
   Studio: Clients and messages → Portfolio PDF (portfoliopanel.js). Drawing: portfoliodoc.js + portfolio.css.
   Saved as a row in the presentations table with data.kind 'portfolio', always switched off: it holds client names, so it
   never goes into the site's (public) settings. data.portfolio is the record described in portfolioDefaults().
   Units are the parts Omar orders and hides: cover, about, contents, one per service (svc:<category id>), pages of his own
   (x-…), clients, contact. pagesOf() turns them into pages; a service takes one page plus as many as its photos need.
   Words and pictures he changes sit in own[unit id] and win; everything else follows the services tree and the Library.
   Tested in tests/portfolio.test.ts. No DOM. */
import { rulePool } from './smartfill';
import { catFamily, childCategories, isServiceCat, topCategories, catDepth, catChain } from './libcats';
import { offCategories } from './serviceoff';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const has = (v) => (isObj(v) ? !!(String(v.en || '').trim() || String(v.ar || '').trim()) : typeof v === 'string' && !!v.trim());
const T = (en = '', ar = '') => ({ en, ar });
const txOf = (v) => (isObj(v) ? T(String(v.en || ''), String(v.ar || '')) : T(typeof v === 'string' ? v : ''));
const strs = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x) : []);
const hex = (v) => typeof v === 'string' && /^#[\da-f]{6}$/i.test(v);
const pickOf = (list, v, d) => (list.some((x) => x[0] === v) ? v : d);
/** The words in one language; the other language when that one is empty. */
export const say = (v, lang) => (isObj(v) ? String((lang === 'ar' ? v.ar || v.en : v.en || v.ar) || '') : String(v || '')).trim();

export const PAGE = { w: 297, h: 210 };
/** Print shop version: 3 mm of colour past the cut, and 10 mm around the page for the crop marks. */
export const BLEED = { bleed: 3, slug: 10 };
/** The templates. id = the site style (stylekit.js) whose colours and fonts it takes. */
export const TEMPLATES = [
  { id: 'cover', label: 'On the cover', say: 'Calm and elegant, like a printed magazine. Good for corporate clients.' },
  { id: 'press', label: 'On press', say: 'White paper, ink colours and big bold titles. Good for print and production.' },
  { id: 'screen', label: 'On screen', say: 'Dark and cinematic, led by the photos. Good for events, film and design.' },
];
export const DENSITY = [['calm', 'Few, large photos (up to 2 a page)'], ['normal', 'Balanced (up to 4 a page)'], ['full', 'Many photos (up to 6 a page)']];
const PER_PAGE = { calm: 2, normal: 4, full: 6 };
export const PER_SERVICE = [['3', 'Up to 3'], ['6', 'Up to 6'], ['10', 'Up to 10'], ['16', 'Up to 16'], ['30', 'Up to 30']];
export const LANG_OPTS = [['en', 'English'], ['ar', 'Arabic']];
export const WORK_LABEL = 'Dorma work';

/** Fixed words on the pages. */
export const WORDS = {
  title: T('Portfolio', 'سابقة أعمالنا'), forClient: T('Prepared for', 'أُعدّ خصيصاً لـ'), contents: T('Contents', 'المحتويات'), about: T('About us', 'من نحن'),
  clients: T('Some of our clients', 'من عملائنا'), contact: T("Let's talk about your project", 'لنتحدث عن مشروعك'),
  phone: T('Phone', 'الهاتف'), whatsapp: T('WhatsApp', 'واتساب'), email: T('Email', 'البريد الإلكتروني'), web: T('Website', 'الموقع'), both: T('Phone and WhatsApp', 'الهاتف وواتساب'), extra: T('Your title', 'العنوان'),
};

export function portfolioDefaults() {
  return {
    name: '',            // name in the studio
    style: 'cover',      // TEMPLATES id
    lang: 'en',          // the language of the PDF
    colours: { pop: '', paper: '', deep: '' }, // '' = the style's own
    services: null,      // category ids; null = the main service groups (defaultServices)
    label: WORK_LABEL,   // only photos with this Library label; '' = every photo of the service
    perService: '6', density: 'normal',
    numbers: true,       // the About page shows the site's own numbers
    clients: false,      // the client logos page
    clientsCat: 'client-logos',
    contact: { person: T(), phone: '', whatsapp: '', email: '', web: '' }, // '' = the site's
    extra: [],           // pages of his own: unit ids x-…, their words and photos in own
    order: [], hide: [], own: {}, // own[unit] = { title, text, media:[ids] | undefined, captions:{ mediaId: {en,ar} } }
  };
}
export function normalizePortfolio(raw) {
  const s = isObj(raw) ? raw : {}, d = portfolioDefaults(), c = isObj(s.contact) ? s.contact : {}, col = isObj(s.colours) ? s.colours : {};
  const own = {};
  Object.entries(isObj(s.own) ? s.own : {}).forEach(([k, v]) => { if (!isObj(v)) return;
    const o = { title: txOf(v.title), text: txOf(v.text), captions: {} };
    if (Array.isArray(v.media)) o.media = strs(v.media);
    Object.entries(isObj(v.captions) ? v.captions : {}).forEach(([m, t]) => { o.captions[m] = txOf(t); });
    own[k] = o; });
  return { ...d,
    name: typeof s.name === 'string' ? s.name : '', style: TEMPLATES.some((t) => t.id === s.style) ? s.style : d.style, lang: s.lang === 'ar' ? 'ar' : 'en',
    colours: Object.fromEntries(['pop', 'paper', 'deep'].map((k) => [k, hex(col[k]) ? col[k] : ''])),
    services: Array.isArray(s.services) ? strs(s.services) : null, label: typeof s.label === 'string' ? s.label : d.label,
    perService: pickOf(PER_SERVICE, String(s.perService), d.perService), density: pickOf(DENSITY, s.density, d.density),
    numbers: s.numbers !== false, clients: s.clients === true, clientsCat: typeof s.clientsCat === 'string' && s.clientsCat ? s.clientsCat : d.clientsCat,
    contact: { person: txOf(c.person), ...Object.fromEntries(['phone', 'whatsapp', 'email', 'web'].map((k) => [k, typeof c[k] === 'string' ? c[k] : ''])) },
    extra: strs(s.extra), order: strs(s.order), hide: strs(s.hide), own };
}
/** Is this row of the presentations table a portfolio? Lists of presentations leave them out. */
export const isPortfolio = (row) => !!(row && isObj(row.data) && row.data.kind === 'portfolio');

/* ---------- services ---------- */
/** The services tree as the studio lists it: [{ c, depth }], without the services that are hidden for now. */
export function serviceTree(cfg) {
  const off = offCategories(cfg), out = [];
  const walk = (c) => { if (off.has(c.id) || c.hidden) return; out.push({ c, depth: catDepth(cfg, c.id) }); childCategories(cfg, c.id).forEach(walk); };
  topCategories(cfg).filter((c) => isServiceCat(cfg, c.id)).forEach(walk);
  return out;
}
/** A new portfolio shows the groups under each company (or the company itself when it has none). */
export function defaultServices(cfg) {
  const tree = serviceTree(cfg), ids = new Set(tree.map((x) => x.c.id));
  return tree.filter(({ c, depth }) => depth === 1 || (depth === 0 && !childCategories(cfg, c.id).some((k) => ids.has(k.id)))).map((x) => x.c.id);
}
/** The chosen services in tree order, only those that still exist and are not switched off. */
export function chosenServices(cfg, p) {
  const want = new Set(p.services || defaultServices(cfg));
  return serviceTree(cfg).map((x) => x.c).filter((c) => want.has(c.id));
}

/* ---------- photos ---------- */
const area = (m) => (+m.w || 0) * (+m.h || 0);
/** Photos a service can use: carry the label, filed under it or below it, but not under another chosen service below it. */
export function servicePool(cfg, p, id, chosen) {
  const fam = catFamily(cfg, id), other = new Set();
  chosen.forEach((k) => { if (k !== id && fam.has(k)) catFamily(cfg, k).forEach((x) => other.add(x)); });
  return rulePool(cfg, { cats: [id], tag: p.label }).filter((m) => !other.has(m.category))
    .map((m, i) => ({ m, i })).sort((a, b) => (b.m.forSite === true) - (a.m.forSite === true) || (area(b.m) >= 1.4e6) - (area(a.m) >= 1.4e6) || a.i - b.i).map((x) => x.m);
}
const wide = (m) => (+m.w || 4) / (+m.h || 3);
/** A picture for the cover: a wide one, as large as there is. */
const bestWide = (list) => list.filter((m) => wide(m) >= 1.2).sort((a, b) => (b.forSite === true) - (a.forSite === true) || Math.min(area(b), 3e6) - Math.min(area(a), 3e6))[0] || null;
/** Every unit's photos: { unit id: [library items] }. The cover and the About page don't repeat a service's photo when that service has others. */
export function photosFor(cfg, p) {
  const byId = new Map((cfg.media || []).filter((m) => m && m.id).map((m) => [m.id, m]));
  const mine = (u) => (p.own[u] && p.own[u].media ? p.own[u].media.map((id) => byId.get(id)).filter((m) => m && m.kind === 'image') : null);
  const chosen = chosenServices(cfg, p).map((c) => c.id), out = {}, used = new Set(), auto = {};
  chosen.forEach((id) => { const o = mine('svc:' + id); if (o) { out['svc:' + id] = o; o.forEach((m) => used.add(m.id)); } else auto[id] = servicePool(cfg, p, id, chosen); });
  p.extra.forEach((u) => { out[u] = mine(u) || []; });
  const spare = () => Object.values(auto).filter((l) => l.length > 3).flat().filter((m) => !used.has(m.id));
  const all = () => [...Object.values(auto).flat(), ...Object.values(out).flat()];
  ['cover', 'about'].forEach((u) => {
    const own = mine(u); if (own) { out[u] = own.slice(0, 1); return; }
    const m = bestWide(spare()) || bestWide(all()) || all()[0]; out[u] = m ? [m] : []; if (m) used.add(m.id);
  });
  Object.entries(auto).forEach(([id, l]) => { const free = l.filter((m) => !used.has(m.id)); out['svc:' + id] = (free.length ? free : l).slice(0, +p.perService); });
  const shown = new Set(Object.values(out).flat().map((m) => m.id)), left = Object.values(auto).flat().filter((m) => !shown.has(m.id));
  const tall = (l) => l.find((m) => wide(m) < 1), inside = Object.entries(out).filter(([k]) => k !== 'cover' && k !== 'about').flatMap(([, l]) => l).reverse();
  const c = mine('contents') ? mine('contents')[0] : tall(left) || left[0] || tall(inside) || inside[0]; out.contents = c ? [c] : [];
  if (p.clients) out.clients = mine('clients') || (cfg.media || []).filter((m) => m && m.kind === 'image' && !m.hidden && m.category === p.clientsCat);
  return out;
}

/* ---------- units and their order ---------- */
/** All units in order: [{ id, kind, hidden, c }]. The cover always comes first. New ones join at their natural place. */
export function unitsOf(cfg, p) {
  const base = [{ id: 'cover', kind: 'cover' }, { id: 'about', kind: 'about' }, { id: 'contents', kind: 'contents' },
    ...chosenServices(cfg, p).map((c) => ({ id: 'svc:' + c.id, kind: 'service', c })), ...p.extra.map((id) => ({ id, kind: 'extra' })),
    ...(p.clients ? [{ id: 'clients', kind: 'clients' }] : []), { id: 'contact', kind: 'contact' }];
  const m = new Map(base.map((u) => [u.id, u])), out = p.order.filter((id, i, a) => m.has(id) && a.indexOf(id) === i).map((id) => m.get(id));
  base.forEach((u, i) => { if (out.includes(u)) return; const before = base.slice(0, i).reverse().find((x) => out.includes(x)); out.splice(before ? out.indexOf(before) + 1 : 0, 0, u); });
  return [...out.filter((u) => u.kind === 'cover'), ...out.filter((u) => u.kind !== 'cover')].map((u) => ({ ...u, hidden: p.hide.includes(u.id) }));
}
/** Moves a unit one place up or down; returns false at the ends (the cover stays first). */
export function moveUnit(cfg, p, id, dir) {
  const ids = unitsOf(cfg, p).map((u) => u.id), i = ids.indexOf(id), j = i + dir;
  if (i < 1 || j < 1 || j >= ids.length) return false;
  [ids[i], ids[j]] = [ids[j], ids[i]]; p.order = ids; return true;
}

/* ---------- placing photos ---------- */
const compositions = (n) => { const out = []; const go = (left, row) => { if (!left) { out.push(row); return; } for (let k = 1; k <= left; k++) go(left - k, [...row, k]); }; go(n, []); return out; };
const clampR = (r) => Math.max(0.5, Math.min(2.4, r || 1.33));
/**
 * Fills a W × H box with photos in rows (or columns), each close to its own shape, so little is cut off.
 * Returns [{ x, y, w, h }] in the order given, millimetres from the start edge and the top.
 */
export function layPhotos(ratios, W, H, gap = 4) {
  const n = ratios.length; if (!n) return [];
  const rs = ratios.map(clampR), sum = (a) => a.reduce((x, y) => x + y, 0);
  let best = null;
  const tryIt = (cols) => compositions(n).forEach((comp) => {
    const L = cols ? H : W, D = cols ? W : H, sizes = []; let i = 0; // L: along a line, D: across the lines
    comp.forEach((k) => { const q = rs.slice(i, i + k).map((r) => (cols ? 1 / r : r)); i += k; sizes.push({ q, d: (L - gap * (k - 1)) / sum(q) }); });
    if (sizes.some((s) => L - gap * (s.q.length - 1) <= 0)) return;
    const room = D - gap * (sizes.length - 1), total = sum(sizes.map((s) => s.d)); if (room <= 0) return;
    const depths = sizes.map((s) => s.d), score = Math.abs(Math.log(total / room)) + 0.08 * Math.log(Math.max(...depths) / Math.min(...depths)) + (cols ? 0.01 : 0);
    if (!best || score < best.score) best = { score, sizes, cols, k: room / total, L };
  });
  tryIt(false); tryIt(true);
  const out = []; let across = 0;
  best.sizes.forEach(({ q, d }) => { const depth = d * best.k, len = best.L - gap * (q.length - 1); let along = 0;
    q.forEach((r) => { const l = len * r / sum(q); out.push(best.cols ? { x: across, y: along, w: depth, h: l } : { x: along, y: across, w: l, h: depth }); along += l + gap; });
    across += depth + gap; });
  return out;
}
/** Print quality of a photo filling a place of w × h mm (the photo is cut to fit): dots per inch, 0 when its size isn't known. */
export function dpiAt(m, w, h) {
  if (!m || !(+m.w > 0) || !(+m.h > 0) || !(w > 0) || !(h > 0)) return 0;
  return Math.round(25.4 / Math.max(w / m.w, h / m.h));
}
/** good (150 and more), fair (100 to 149, fine at arm's length) or soft; '' when unknown. */
export const quality = (dpi) => (!dpi ? '' : dpi >= 150 ? 'good' : dpi >= 100 ? 'fair' : 'soft');
/**
 * How much of each photo's own size the PDF needs: Map id → { m, k } with k from 0 to 1. dpi 0 = keep every photo whole.
 * A photo used twice keeps the size of its largest place.
 */
export function photoScale(placed, dpi) {
  const out = new Map();
  placed.forEach((q) => { const has1 = dpiAt(q.m, q.w, q.h), k = dpi && has1 ? Math.min(1, dpi / has1) : 1, was = out.get(q.m.id); if (!was || k > was.k) out.set(q.m.id, { m: q.m, k }); });
  return out;
}
/** The name the browser suggests for the file: "Dorma Portfolio - Client - EN". */
export function fileName(cfg, p, client, shop) {
  const c = say(client && client.name, 'en').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();
  return [(say((cfg.site || {}).brand, 'en') + ' Portfolio').trim(), c, p.lang.toUpperCase(), shop ? 'print' : ''].filter(Boolean).join(' - ');
}
/** Splits photos over pages of at most `size`, evenly, so no page is left with a single small photo by accident. */
export function spread(list, size) {
  const n = Math.ceil(list.length / size), out = []; let i = 0;
  for (let k = 0; k < n; k++) { const take = Math.ceil((list.length - i) / (n - k)); out.push(list.slice(i, i + take)); i += take; }
  return out;
}

/* ---------- the site's own words ---------- */
/** About: the About page's opening text and the first numbers on it. */
export function aboutOf(cfg) {
  const pages = (cfg.pages || []).filter(Boolean), pg = pages.find((x) => x.id === 'about') || pages.find((x) => /^about/i.test(x.id || '')) || null;
  const secs = ((pg && pg.sections) || []).filter((s) => s && !s.hidden);
  const hero = secs.find((s) => has(s.lede) || has(s.text)) || {}, st = secs.find((s) => s.type === 'stats' && Array.isArray(s.items));
  return { title: has(hero.title) ? hero.title : '', text: has(hero.lede) ? hero.lede : hero.text || '',
    stats: ((st && st.items) || []).filter((x) => x && !x.hidden && x.value != null && x.value !== '').slice(0, 4).map((x) => ({ value: String(x.value) + String(x.suffix || ''), label: x.label })) };
}
export function contactOf(cfg, p) {
  const c = ((cfg.site || {}).contact) || {}, o = p.contact;
  return { person: o.person, phone: o.phone || c.phone || '', whatsapp: o.whatsapp || c.whatsapp || '', email: o.email || c.email || '', web: o.web || ((cfg.site || {}).seo || {}).siteUrl || '',
    branches: (cfg.branches || []).filter((b) => b && !b.hidden && has(b.address)).slice(0, 3) };
}
/** A photo's caption: written here, else its Library title or caption. File names are never shown. */
export function captionOf(p, unit, m, lang) {
  const o = p.own[unit] && p.own[unit].captions[m.id]; if (has(o)) return say(o, lang);
  return say(has(m.title) ? m.title : m.caption, lang);
}

/** The words a unit has before anyone changes them here, in both languages: { title, text }. u: { id, kind, c }. */
export function siteWords(cfg, u) {
  const a = u.kind === 'about' ? aboutOf(cfg) : null, c = u.c || {};
  if (a) return { title: txOf(has(a.title) ? a.title : WORDS.about), text: txOf(a.text) };
  if (u.kind === 'service') return { title: txOf(c.label), text: txOf(has(c.desc) ? c.desc : c.text) };
  return { title: txOf({ cover: WORDS.title, contents: WORDS.contents, clients: WORDS.clients, contact: WORDS.contact }[u.kind]), text: T() };
}
/** Keeps changed words for this portfolio; words the same as the site's are not kept, so they go on following it. */
export function setWords(p, u, site, now) {
  const o = p.own[u.id] = p.own[u.id] || { title: T(), text: T(), captions: {} };
  ['title', 'text'].forEach((k) => { const v = txOf(now[k]), s = site[k]; o[k] = T(v.en === s.en ? '' : v.en, v.ar === s.ar ? '' : v.ar); });
}

/* ---------- pages ---------- */
/**
 * The pages of the PDF in order: [{ id, unit, kind, no, title, text, … photos:[library items] }].
 * kind: cover, about, contents, service (words + up to 3 photos), photos, clients, contact.
 */
export function pagesOf(cfg, raw, client = {}) {
  const p = normalizePortfolio(raw), L = p.lang, pics = photosFor(cfg, p), out = [], site = cfg.site || {}, brand = say(site.brand, L);
  /* each language by itself: a sentence changed in English only leaves the Arabic page on the site's words */
  const mine = (u, k) => { const o = p.own[u.id], d = siteWords(cfg, u)[k], v = o ? o[k] : T(); return say(T(v.en || d.en, v.ar || d.ar), L); };
  const units = unitsOf(cfg, p).filter((u) => !u.hidden);
  let n = 0;
  units.forEach((u) => {
    const photos = pics[u.id] || [];
    const add = (o) => out.push({ unit: u.id, id: u.id, photos: [], title: '', text: '', ...o });
    if (u.kind === 'cover') add({ kind: 'cover', brand, title: mine(u, 'title'), text: mine(u, 'text'), photos, client: say(client.name, L), forWord: say(WORDS.forClient, L) });
    else if (u.kind === 'about') { const a = aboutOf(cfg); add({ kind: 'about', title: mine(u, 'title'), text: mine(u, 'text'), stats: p.numbers ? a.stats.map((s) => ({ value: s.value, label: say(s.label, L) })) : [], photos }); }
    else if (u.kind === 'contents') add({ kind: 'contents', title: mine(u, 'title'), photos });
    else if (u.kind === 'service' || u.kind === 'extra') {
      n++;
      const c = u.c || {}, chain = u.c ? catChain(cfg, c.id) : [], up = chain[1], off = u.c ? offCategories(cfg) : new Set();
      const subs = u.c ? childCategories(cfg, c.id).filter((k) => !off.has(k.id) && !k.hidden).slice(0, 8).map((k) => say(k.label, L)) : [];
      const lead = photos.length <= 3 ? photos.length : 2;
      const head = { nth: n, title: mine(u, 'title') };
      add({ kind: 'service', ...head, text: mine(u, 'text'), above: up ? say(up.label, L) : '', subs, photos: photos.slice(0, lead) });
      spread(photos.slice(lead), PER_PAGE[p.density]).forEach((list, i) => add({ kind: 'photos', id: u.id + '~' + (i + 1), ...head, photos: list }));
    } else if (u.kind === 'clients') { spread(photos, 20).forEach((list, i) => add({ kind: 'clients', id: 'clients' + (i ? '~' + i : ''), title: mine(u, 'title'), photos: list })); }
    else add({ kind: 'contact', title: mine(u, 'title'), text: mine(u, 'text'), brand, contact: contactOf(cfg, p) });
  });
  out.forEach((x, i) => { x.no = i + 1; });
  const list = out.filter((x) => x.kind === 'service').map((x) => ({ title: x.title, above: x.above, no: x.no, nth: x.nth }));
  out.forEach((x) => { if (x.kind === 'contents' || x.kind === 'cover') x.list = list; });
  return out;
}

/** What needs a look before sending: [{ unit, page, text }]. `placed` = [{ page, unit, m, w, h }] from portfoliodoc.js. */
export function portfolioNotes(pages, placed = []) {
  const out = [];
  pages.filter((x) => x.kind === 'service' && !x.photos.length).forEach((x) => out.push({ unit: x.unit, page: x.no, text: x.title + ' has no photos yet. Its page shows words only.' }));
  pages.filter((x) => x.kind === 'service' && !x.text).forEach((x) => out.push({ unit: x.unit, page: x.no, text: x.title + ' has no text.' }));
  const soft = {}; placed.forEach((q) => { if (quality(dpiAt(q.m, q.w, q.h)) === 'soft') (soft[q.page] = soft[q.page] || { unit: q.unit, n: 0 }).n++; });
  Object.entries(soft).forEach(([page, s]) => out.push({ unit: s.unit, page: +page, text: 'Page ' + page + ': ' + (s.n === 1 ? 'a photo is' : s.n + ' photos are') + ' too small for this size and may print soft. It still looks fine on screen.' }));
  return out;
}
