/* ================= SHOP · MODEL =================
   Pure helpers (no DOM, imports only the pure libcats.js; tested in tests/shop.test.ts).

   Products are one catalogue for the whole site: cfg.products = [{ id:"p-xxxxxx", title, text, body, type, priceFrom, priceTo,
   priceNote, unit, moq, hidePrice, media:[library ids, photos and videos], videos:[YouTube links], sku, link (https, "More information"), linkLabel, hidden, sample }].
   Shop settings: cfg.shop = { currency, showPrices, bands:[{ id, min, max }], wish:{…}, ld }.
   A product's "type" is a category id from the site's one category list (cfg.categories, Pages and content → Services and categories). Older
   saves had product types of the Shop's own (cfg.shop.types); shopTypesToCategories() moves them into the list once.
   A Shop section (type "shop") shows some of them: all, some categories, or picked ones, in one of five layouts.
   Sample products show only in the studio's draft preview, never to visitors (and the database refuses them in a wish list).
   Visitors keep a wish list of { id, qty } lines; the database copies names and prices from the published products
   (supabase/migrations/0013_shop_wishlists.sql), so this file only decides what the site shows. */

import { shownCategories, inCategory, catChain } from './libcats';
import { LOGO_DEFAULTS, normalizeLogo, logoHeld } from './logopreview';
const P = (v) => (v && typeof v === 'object' ? v.en || v.ar || '' : String(v ?? ''));
const T2 = (en, ar) => ({ en, ar });
const rid = (p) => p + '-' + Math.random().toString(36).slice(2, 8);
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
/** A number from a studio field, or null when it is empty or not a number. */
export const num = (v) => (v === '' || v == null || typeof v === 'boolean' || isNaN(+v) ? null : +v);

export const LAYOUTS = [
  ['grid', 'Grid of cards'], ['list', 'List (picture beside the text)'], ['cards', 'Large cards (two across)'],
  ['compact', 'Compact catalogue (rows, like a price list)'], ['strip', 'Featured strip (one row, slides on phones)']
];
export const FILTER_PLACES = [['top', 'Above the products'], ['side', 'On the side (left, right in Arabic)'], ['none', 'No filters']];
export const SOURCES = [['all', 'Every product'], ['types', 'Only some categories'], ['pick', 'Products I pick'], ['catalogue', 'One of my catalogues']];
export const SORTS = [['manual', 'As ordered in Pages and content → Products'], ['name', 'By name'], ['low', 'Price, lowest first'], ['high', 'Price, highest first']];
export const PRICE_MODES = [['', 'Site setting (Pages and content → Products)'], ['show', 'Show prices'], ['hide', 'Hide prices'], ['none', 'Say nothing about prices']];
/** How visitors add a product on its card. */
export const WISH_LOOKS = [['', 'Quantity and a button'], ['heart', 'A heart on the picture (quantities come later, in the list)']];

export const WISH_DEFAULTS = () => ({
  on: true, guests: true,
  title: T2('Wish list', 'قائمة الرغبات'),
  intro: T2('Choose quantities and send the list. We reply with prices and availability.', 'اختر الكميات وأرسل القائمة. سنرد عليك بالأسعار والتوفر.'),
  thanks: T2('Thank you. Your wish list has reached us and we\'ll get back to you soon.', 'شكراً لك. وصلتنا قائمتك وسنعود إليك قريباً.')
});
/** Product photo backdrop: photos sit on a tile of this colour and their white background takes the tile's colour
    (multiply blend), so products shot on white look the same everywhere. whole = show the whole product (no cropping). */
export const BACKDROP_DEFAULTS = () => ({ on: false, color: '#f1f2f4', whole: true, pad: 6 });
export const SHOP_DEFAULTS = () => ({ types: [], currency: '', showPrices: true, bands: [], ld: true, catPics: true, wish: WISH_DEFAULTS(), backdrop: BACKDROP_DEFAULTS(), logo: LOGO_DEFAULTS() });
/** The backdrop to use, or null when it is off. The colour is a #rgb/#rrggbb hex (anything else falls back). */
export function photoBackdrop(cfg) {
  const b = isObj(cfg && cfg.shop) && isObj(cfg.shop.backdrop) ? cfg.shop.backdrop : null;
  if (!b || !b.on) return null;
  const color = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(String(b.color || '').trim()) ? String(b.color).trim() : BACKDROP_DEFAULTS().color;
  const pad = Math.max(0, Math.min(20, Math.round(+b.pad || 0)));
  return { color, whole: b.whole !== false, pad };
}
export const PRODUCT_BLANK = () => ({
  id: rid('p'), title: T2('New product', 'منتج جديد'), text: '', body: '', type: '', priceFrom: '', priceTo: '', priceNote: '', unit: '', moq: '',
  hidePrice: false, media: [], videos: [], sku: '', link: '', linkLabel: '', hidden: false, sample: false, page: '', catOnly: false
});
/** The section's own defaults (data.js SECTION_BLANK.shop). */
export const SHOP_SECTION_BLANK = () => ({
  eyebrow: '', title: T2('Products', 'المنتجات'), text: '', source: 'all', types: [], picks: [], layout: 'grid', filters: 'top', search: true,
  cols: 3, ratio: '1/1', prices: '', showType: true, showMoq: true, showText: true, sort: 'manual', limit: 0, wish: true, wishLook: '', catalogue: ''
});
/** The defaults of "Your picks" (type picks): what the visitor hearted, and a button to ask about it. */
export const PICKS_SECTION_BLANK = () => ({
  eyebrow: '', title: T2('Your picks', 'اختياراتك'), text: '', emptyTitle: T2('Nothing picked yet', 'لم تختر شيئاً بعد'), emptyText: T2('Tap the heart on anything you like. It waits for you here.', 'اضغط القلب على ما يعجبك، وستجده هنا.'),
  showSend: true, sendLabel: '', showWhatsapp: true, waLabel: '', waMessage: T2('Hello, I would like to ask about:', 'مرحباً، أود الاستفسار عن:')
});
/** The visitor's picks in words, one per line: "2 × Roll-up banner". name(p) gives a product's name in their language. */
export const picksNote = (cfg, lines, name = (p) => P(p.title)) => (lines || []).map((l) => ({ l, p: productById(cfg, l && l.id) })).filter((x) => x.p)
  .map(({ l, p }) => (l.qty > 1 ? l.qty + ' × ' : '') + String(name(p)).trim()).join('\n');

/** Fills gaps in older saves: the shop settings and every product's fields. Changes cfg in place. */
export function normalizeShop(cfg) {
  const d = SHOP_DEFAULTS(), s = isObj(cfg.shop) ? cfg.shop : {};
  cfg.shop = { ...d, ...s, wish: { ...d.wish, ...(isObj(s.wish) ? s.wish : {}) }, backdrop: { ...d.backdrop, ...(isObj(s.backdrop) ? s.backdrop : {}) }, logo: normalizeLogo(s.logo) };
  cfg.shop.types = (Array.isArray(cfg.shop.types) ? cfg.shop.types : []).filter((t) => isObj(t) && typeof t.id === 'string');
  cfg.shop.bands = (Array.isArray(cfg.shop.bands) ? cfg.shop.bands : []).filter(isObj);
  cfg.products = (Array.isArray(cfg.products) ? cfg.products : []).filter((p) => isObj(p) && typeof p.id === 'string')
    .map((p) => ({ ...PRODUCT_BLANK(), ...p, media: Array.isArray(p.media) ? p.media.filter(Boolean) : [], videos: Array.isArray(p.videos) ? p.videos.filter(Boolean) : [] }));
  cfg.shop.selection = { ...SELECTION_WORDS(), ...(isObj(cfg.shop.selection) ? cfg.shop.selection : {}) };
  cfg.catalogues = (Array.isArray(cfg.catalogues) ? cfg.catalogues : []).filter((c) => isObj(c) && typeof c.id === 'string').map(normalizeCatalogue);
  return cfg;
}

/** The Library pictures a product shows: its own; with none and "Products without photos take them from their
    category" on (cfg.shop.catPics, the default), up to n pictures of its category and every category under it, the
    same ones each time for the same product (a different start per product, so cards next to each other differ). */
export function productPictures(cfg, p, n = 6) {
  if (!isObj(p)) return [];
  const byId = new Map((cfg.media || []).filter(isObj).map((m) => [m.id, m]));
  const own = (p.media || []).filter((id) => id && (!byId.size || byId.has(id))); // a removed picture doesn't count as a photo
  if (own.length || (p.videos || []).length || !p.type || (cfg.shop && cfg.shop.catPics === false)) return own;
  const pool = (cfg.media || []).filter((m) => isObj(m) && !m.hidden && m.kind === 'image' && inCategory(cfg, m.category, p.type)).map((m) => m.id);
  if (!pool.length) return [];
  let k = 0; for (const ch of String(p.id || '')) k = (k * 31 + ch.charCodeAt(0)) >>> 0;
  const start = k % pool.length;
  return [...pool.slice(start), ...pool.slice(0, start)].slice(0, Math.max(1, n));
}

/** A product's category (or, in a save not yet moved over, its old Shop product type). */
export const typeById = (cfg, id) => (id && ((cfg.categories || []).find((c) => c && c.id === id) || ((cfg.shop && cfg.shop.types) || []).find((t) => t && t.id === id))) || null;
const slug = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');
/**
 * Moves the Shop's own product types into the site's category list, once: a type whose English name matches a
 * category joins it, any other becomes a new category. Products and Shop sections then name the category. Changes cfg
 * in place; returns { typeId: categoryId }.
 */
export function shopTypesToCategories(cfg) {
  const types = (cfg.shop && Array.isArray(cfg.shop.types)) ? cfg.shop.types.filter((t) => isObj(t) && typeof t.id === 'string') : [];
  if (!types.length) return {};
  cfg.categories = Array.isArray(cfg.categories) ? cfg.categories : [];
  const map = {}, L = cfg.categories;
  types.forEach((t) => {
    const en = P(t.label).trim(), hit = en && L.find((c) => c && P(c.label).trim().toLowerCase() === en.toLowerCase());
    if (hit) { map[t.id] = hit.id; return; }
    if (L.some((c) => c && c.id === t.id)) { map[t.id] = t.id; return; }
    const base = slug(en) || 'products'; let id = base, n = 2;
    while (L.some((c) => c && c.id === id)) id = base + '-' + (n++);
    L.push({ id, label: isObj(t.label) ? { en: t.label.en || '', ar: t.label.ar || '' } : String(t.label || en || id) }); map[t.id] = id;
  });
  (cfg.products || []).forEach((p) => { if (isObj(p) && map[p.type]) p.type = map[p.type]; });
  const fix = (s) => { if (isObj(s) && s.type === 'shop' && Array.isArray(s.types)) s.types = [...new Set(s.types.map((x) => map[x] || x))]; };
  (cfg.pages || []).forEach((p) => isObj(p) && (p.sections || []).forEach(fix));
  (cfg.modals || []).forEach((m) => isObj(m) && (m.sections || []).forEach(fix));
  (cfg.blocks || []).forEach((b) => isObj(b) && fix(b.section));
  cfg.shop.types = [];
  return map;
}
export const typeName = (cfg, id) => { const t = typeById(cfg, id); return t ? t.label : ''; };
export const productById = (cfg, id) => (cfg.products || []).find((p) => p && p.id === id) || null;

/* ---------- prices ---------- */
/** The product's price as numbers: { lo, hi } (either can be null), or null when it has none. */
export function priceRange(p) {
  let lo = num(p && p.priceFrom), hi = num(p && p.priceTo);
  if (lo == null && hi == null) return null;
  if (lo != null && hi != null && hi < lo) [lo, hi] = [hi, lo];
  return { lo, hi };
}
/** Whether this product's price shows here: the product can hide its own; else the section's choice; else the site's. */
export function priceShown(cfg, sec, p) {
  if (p && p.hidePrice) return false;
  const m = sec && sec.prices;
  if (m === 'show') return true;
  if (m === 'hide' || m === 'none') return false;
  return !cfg.shop || cfg.shop.showPrices !== false;
}
/** Prices are shown somewhere in this section (so the price filter makes sense). */
export const sectionShowsPrices = (cfg, sec, list) => (list || []).some((p) => priceShown(cfg, sec, p) && priceRange(p));
export const fmtMoney = (v) => (v == null ? '' : (+v).toLocaleString('en-US', { maximumFractionDigits: 2 }));
const withCur = (cur, v) => (cur ? cur + ' ' + fmtMoney(v) : fmtMoney(v));
/** "AED 10 – 20 / piece", "From AED 10", "Up to AED 20", or the price note (or "Price on request"). ui translates words. */
export function priceText(p, cur, ui = (s) => s) {
  const r = priceRange(p), note = P(p && p.priceNote).trim(), unit = P(p && p.unit).trim();
  if (!r) return note || ui('Price on request');
  let s;
  if (r.lo != null && r.hi != null) s = r.lo === r.hi ? withCur(cur, r.lo) : withCur(cur, r.lo) + ' – ' + fmtMoney(r.hi);
  else if (r.lo != null) s = ui('From') + ' ' + withCur(cur, r.lo);
  else s = ui('Up to') + ' ' + withCur(cur, r.hi);
  if (unit) s += ' / ' + unit;
  if (note) s += ' · ' + note;
  return s;
}

/* ---------- price ranges for the filter ---------- */
const nice = (v) => { if (v <= 0) return 0; const e = Math.pow(10, Math.floor(Math.log10(v))), f = v / e; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e; };
/** Up to four ranges made from the products' prices (round numbers), when the studio has none of its own. */
export function autoBands(list) {
  const lows = (list || []).map(priceRange).filter(Boolean).map((r) => (r.lo != null ? r.lo : r.hi)).sort((a, b) => a - b);
  if (lows.length < 2 || lows[0] === lows[lows.length - 1]) return [];
  const cuts = [];
  [0.25, 0.5, 0.75].forEach((q) => { const v = nice(lows[Math.min(lows.length - 1, Math.floor(q * lows.length))]); if (v > lows[0] && v <= lows[lows.length - 1] && !cuts.includes(v)) cuts.push(v); });
  if (!cuts.length) return [];
  const out = []; let lo = 0;
  cuts.forEach((c, i) => { out.push({ id: 'a' + i, min: lo, max: c }); lo = c; });
  out.push({ id: 'a' + cuts.length, min: lo, max: null });
  return out;
}
/** The ranges the filter offers: the studio's own (Pages and content → Products → Price ranges), else automatic ones. */
export function bandsFor(cfg, list) {
  const own = ((cfg.shop && cfg.shop.bands) || []).map((b, i) => ({ id: b.id || 'b' + i, min: num(b.min) ?? 0, max: num(b.max), label: b.label || '' }))
    .filter((b) => b.max == null || b.max > b.min);
  return own.length ? own : autoBands(list);
}
/** A product is in a range when its price range touches it. Products without a price match only "on request" (band id "none"). */
export function inBand(p, b) {
  const r = priceRange(p);
  if (b && b.id === 'none') return !r;
  if (!r || !b) return false;
  const lo = r.lo != null ? r.lo : r.hi, hi = r.hi != null ? r.hi : r.lo;
  return hi >= b.min && (b.max == null || lo < b.max);
}
export function bandLabel(b, cur, ui = (s) => s) {
  if (P(b.label)) return P(b.label);
  if (b.max == null) return withCur(cur, b.min) + '+';
  if (!b.min) return ui('Under') + ' ' + withCur(cur, b.max);
  return withCur(cur, b.min) + ' – ' + fmtMoney(b.max);
}

/* ---------- which products a section shows ---------- */
/** Visitors can see this product: not hidden, not a sample, and its logo set up when it carries one (logopreview.js).
    A client's presentation shows the copy it was made with. */
export const productLive = (cfg, p) => !!p && !p.hidden && !p.sample && (!!cfg.__proposal || !logoHeld(cfg, p));
/** The products a Shop section shows, in order. Hidden ones never; samples and products still waiting for their logo only in the draft preview. */
export function shopProducts(cfg, sec, { preview = false } = {}) {
  const all = (cfg.products || []).filter((p) => p && !p.hidden && (preview || productLive(cfg, p)));
  let list;
  const by = () => new Map(all.map((p) => [p.id, p]));
  if (sec.source === 'pick') { const m = by(); list = (sec.picks || []).map((id) => m.get(id)).filter(Boolean); }
  else if (sec.source === 'catalogue') { const m = by(), c = catalogueById(cfg, sec.catalogue); list = c ? c.items.map((id) => m.get(id)).filter(Boolean) : []; }
  else if (sec.source === 'types' && (sec.types || []).length) { // a category also takes the products of every category under it
    list = all.filter((p) => !p.catOnly && sec.types.some((t) => inCategory(cfg, p.type, t))); }
  else list = all.filter((p) => !p.catOnly); // "only in catalogues" products show where they are picked or in a catalogue
  const low = (p) => { const r = priceRange(p); return r ? (r.lo != null ? r.lo : r.hi) : null; };
  if (sec.sort === 'name') list.sort((a, b) => P(a.title).localeCompare(P(b.title)));
  else if (sec.sort === 'low' || sec.sort === 'high') {
    const dir = sec.sort === 'low' ? 1 : -1;
    list.sort((a, b) => { const x = low(a), y = low(b); if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1; return (x - y) * dir; });
  }
  const lim = +sec.limit || 0; if (lim > 0) list = list.slice(0, lim);
  return list;
}
/** The categories used by these products, in the order of Pages and content → Services and categories (sub-categories after their main one). */
export function typesIn(cfg, list) {
  const used = new Set((list || []).map((p) => p.type).filter(Boolean));
  // a main category gets its own button when the products span two or more of its parts (itself or its sub-categories)
  const cats = shownCategories(cfg, '', { all: true }), parts = {};
  const usedNow = [...used]; // each category above a used one counts how many of the used ones sit in it
  usedNow.forEach((id) => catChain(cfg, id).slice(1).forEach((a) => { parts[a.id] = (parts[a.id] || 0) + 1; }));
  cats.forEach((c) => { if (parts[c.id] && (parts[c.id] + (used.has(c.id) ? 1 : 0)) > 1) used.add(c.id); });
  return [...cats, ...((cfg.shop && cfg.shop.types) || [])].filter((t) => t && used.has(t.id) && (used.delete(t.id) || true));
}
/** Visitor filters: { type, band, q }. Search looks in the name, short line, code and type name. */
export function filterProducts(cfg, list, f = {}, bands = []) {
  const q = String(f.q || '').trim().toLowerCase(), band = f.band ? (f.band === 'none' ? { id: 'none' } : bands.find((b) => b.id === f.band)) : null;
  return (list || []).filter((p) => (!f.type || inCategory(cfg, p.type, f.type)) && (!band || inBand(p, band))
    && (!q || [p.title, p.text, p.sku, typeName(cfg, p.type)].map((x) => P(x).toLowerCase()).some((s) => s.includes(q))));
}

/* ---------- quantities and the wish list ---------- */
export const MAX_QTY = 1000000;
/** The smallest quantity a visitor can ask for: the product's MOQ, at least 1. */
export const minQty = (p) => Math.max(1, Math.min(MAX_QTY, Math.round(num(p && p.moq) || 1)));
/** A quantity the database will keep: a whole number from the MOQ up to a million. */
export const cleanQty = (p, q) => { const n = Math.round(num(q) ?? minQty(p)); return Math.max(minQty(p), Math.min(MAX_QTY, n)); };
/** Wish list lines with this product added (or its quantity raised). Lines: [{ id, qty }]. Returns a new list. */
export function wishAdd(lines, p, qty, { replace = false } = {}) {
  const out = (lines || []).map((l) => ({ ...l })), i = out.findIndex((l) => l.id === p.id);
  if (i < 0) out.push({ id: p.id, qty: cleanQty(p, qty) });
  else out[i].qty = cleanQty(p, replace ? qty : out[i].qty + (num(qty) || 0));
  return out.slice(0, 100);
}
/** Lines whose product is still on the site, with quantities checked against today's MOQ. */
export function wishClean(cfg, lines, { preview = false } = {}) {
  const seen = new Set();
  return (Array.isArray(lines) ? lines : []).filter((l) => l && typeof l.id === 'string').map((l) => {
    const p = productById(cfg, l.id); if (!p || p.hidden || (!preview && !productLive(cfg, p)) || seen.has(l.id)) return null;
    seen.add(l.id); return { id: l.id, qty: cleanQty(p, l.qty) };
  }).filter(Boolean).slice(0, 100);
}
export const wishCount = (lines) => (lines || []).length;

/* ---------- search engines ---------- */
/** schema.org ItemList of Products for the shop sections on a page. Prices only where they show and a currency is set. */
export function productJsonLd(cfg, sections, { url = (id) => '', img = () => '', preview = false } = {}) {
  const items = [], seen = new Set(), cur = String((cfg.shop && cfg.shop.currency) || '').trim().toUpperCase();
  if (cfg.shop && cfg.shop.ld === false) return null;
  (sections || []).filter((s) => s && s.type === 'shop' && !s.hidden).forEach((sec) => shopProducts(cfg, sec, { preview }).forEach((p) => {
    if (seen.has(p.id) || p.sample) return; seen.add(p.id);
    const o = { '@type': 'Product', name: P(p.title) };
    if (P(p.text)) o.description = P(p.text);
    const im = img(productPictures(cfg, p, 1)[0]); if (im) o.image = im;
    if (P(p.sku)) o.sku = P(p.sku);
    const tn = P(typeName(cfg, p.type)); if (tn) o.category = tn;
    const r = priceRange(p);
    if (r && /^[A-Z]{3}$/.test(cur) && priceShown(cfg, sec, p)) {
      const lo = r.lo != null ? r.lo : r.hi, hi = r.hi != null ? r.hi : r.lo;
      o.offers = { '@type': 'AggregateOffer', priceCurrency: cur, lowPrice: lo, highPrice: hi };
      if (num(p.moq)) o.offers.eligibleQuantity = { '@type': 'QuantitativeValue', minValue: num(p.moq) };
    }
    const u = url(p.id); if (u) o.url = u;
    items.push({ '@type': 'ListItem', position: items.length + 1, item: o });
  }));
  return items.length ? { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: items } : null;
}

/* ---------- studio ---------- */
/** Four neutral sample products, marked as samples: they show only in the draft preview and have no prices. */
export function sampleProducts(cfg) {
  cfg.shop = cfg.shop || SHOP_DEFAULTS();
  cfg.categories = Array.isArray(cfg.categories) ? cfg.categories : [];
  const types = cfg.categories;
  const ensure = (en, ar) => { let t = types.find((x) => x && P(x.label) === en); if (!t) { t = { id: slug(en), label: T2(en, ar) }; types.push(t); } return t.id; };
  const a = ensure('Sample type A', 'نوع تجريبي أ'), b = ensure('Sample type B', 'نوع تجريبي ب');
  const mk = (n, type) => ({ ...PRODUCT_BLANK(), title: T2('Sample product ' + n, 'منتج تجريبي ' + n), text: T2('One line about the product. Replace it.', 'سطر واحد عن المنتج. استبدله.'),
    body: T2('Write the full description here: material, sizes, colours, printing options and delivery.', 'اكتب الوصف الكامل هنا: الخامة والمقاسات والألوان وخيارات الطباعة والتسليم.'), type, sample: true });
  const list = [mk(1, a), mk(2, a), mk(3, b), mk(4, b)];
  cfg.products = [...(cfg.products || []), ...list];
  return list;
}
/** "12 Dec 2026, 14:05" style dates for the wish list table. */
export const STATUS = [['draft', 'Still choosing (not sent)'], ['new', 'New'], ['seen', 'Seen'], ['quoted', 'Quoted'], ['closed', 'Closed']];
export const statusName = (s) => (STATUS.find((x) => x[0] === s) || [s, s])[1];
/** One wish list as CSV rows (for Export). */
export function wishCsv(rows, { name = (r) => r.name || '' } = {}) {
  const q = (v) => { const s = String(v ?? ''); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const head = ['Sent', 'Status', 'From', 'Email', 'Phone', 'Company', 'Product', 'Code', 'Quantity', 'MOQ', 'Unit', 'Price from', 'Price to', 'Note'];
  const out = [head.map(q).join(',')];
  (rows || []).forEach((r) => (r.items || []).forEach((it, i) => out.push([
    (r.sent_at || r.updated_at || '').slice(0, 16).replace('T', ' '), statusName(r.status), name(r), r.email, r.phone, r.company,
    P(it.title), it.sku || '', it.qty, it.moq || '', P(it.unit), it.priceFrom ?? '', it.priceTo ?? '', i === 0 ? r.note : ''].map(q).join(','))));
  return out.join('\r\n');
}

/** A product's "More information" address: https only, or "". */
export const productLink = (p) => { const u = String((p && p.link) || '').trim(); return /^https:\/\/[^\s"'<>]+$/i.test(u) ? u : ''; };


/* ================= CATALOGUES =================
   A catalogue is a named, ordered choice of products made for a purpose or a client: cfg.catalogues = [{ id:"cat-xxxxxx",
   name (studio only), title, intro, items:[product ids], look:{ layout, cols, ratio, filters, search } }]. Products keep one
   price range everywhere (Omar 2026-12-11): a catalogue never has prices of its own. A service joins a catalogue as a
   product made from its page (productFromPage) that keeps the page's id in product.page; "catOnly" products show only
   in catalogues and in sections that pick them, never in "Every product" or category sections.
   A catalogue goes on a page as a Shop section ("One of my catalogues"), or to a client as a Presentation of kind
   "catalogue": the presentation keeps a copy of the products (catalogueSnapshot), so it works before Publish and the
   client sees what was sent. The client's picks come back as a wish list marked with the presentation, the catalogue
   and the team member it goes to (0022_catalogues.sql checks the lines against that copy). */
export const CATALOGUE_LOOK = () => ({ layout: 'grid', cols: 3, ratio: '1/1', filters: 'top', search: true });
export const CATALOGUE_BLANK = () => ({ id: rid('cat'), name: '', title: T2('', ''), intro: T2('', ''), items: [], look: CATALOGUE_LOOK() });
/** Words around a client's selection in a catalogue presentation (Content → Catalogues → Words for clients). */
export const SELECTION_WORDS = () => ({
  title: T2('My selection', 'اختياراتي'),
  intro: T2('Tick the products you like, set quantities and send your selection. We reply with prices and availability.', 'اختر المنتجات التي تعجبك وحدّد الكميات وأرسل اختياراتك. سنرد عليك بالأسعار والتوفر.'),
  addLabel: T2('Add to my selection', 'أضف إلى اختياراتي'), openLabel: T2('Open my selection', 'افتح اختياراتي'), sendLabel: T2('Send my selection', 'أرسل اختياراتي'),
  emptyText: T2('Nothing chosen yet. Add products from the catalogue.', 'لم تختر شيئاً بعد. أضف منتجات من الكتالوج.'),
  thanks: T2('Thank you. Your selection has reached us and we\'ll get back to you soon.', 'شكراً لك. وصلتنا اختياراتك وسنعود إليك قريباً.')
});
const txOf = (v) => (isObj(v) ? { en: String(v.en ?? ''), ar: String(v.ar ?? '') } : T2(typeof v === 'string' ? v : '', ''));
export function normalizeCatalogue(c) {
  const src = isObj(c) ? c : {}, lk = isObj(src.look) ? src.look : {}, d = CATALOGUE_LOOK();
  return { id: typeof src.id === 'string' && src.id ? src.id : rid('cat'), name: typeof src.name === 'string' ? src.name : '', title: txOf(src.title), intro: txOf(src.intro),
    items: [...new Set((Array.isArray(src.items) ? src.items : []).filter((x) => typeof x === 'string' && x))],
    look: { layout: LAYOUTS.some((l) => l[0] === lk.layout) ? lk.layout : d.layout, cols: Math.max(2, Math.min(5, Math.round(+lk.cols) || d.cols)),
      ratio: ['1/1', '4/3', '3/4', '16/9'].includes(lk.ratio) ? lk.ratio : d.ratio, filters: FILTER_PLACES.some((f) => f[0] === lk.filters) ? lk.filters : d.filters, search: lk.search !== false } };
}
export const catalogueById = (cfg, id) => (id && (cfg.catalogues || []).find((c) => c && c.id === id)) || null;
/** The catalogue's name in the studio: its own name, else its title, else "Untitled catalogue". */
export const catalogueName = (c) => (c && (String(c.name || '').trim() || P(c.title).trim())) || 'Untitled catalogue';
/** The catalogue's products in its order (hidden, missing and waiting-for-their-logo ones left out; samples only when asked). */
export function catalogueProducts(cfg, cat, { samples = false } = {}) {
  const by = new Map((cfg.products || []).filter((p) => p && !p.hidden && (samples || productLive(cfg, p))).map((p) => [p.id, p]));
  return ((cat && cat.items) || []).map((id) => by.get(id)).filter(Boolean);
}
/** A Shop section showing this catalogue with its own look (for pages and for presentations). */
export function catalogueSection(cat, extra = {}) {
  const c = normalizeCatalogue(cat);
  return { ...SHOP_SECTION_BLANK(), id: rid('s'), type: 'shop', title: c.title, text: c.intro, source: 'catalogue', catalogue: c.id,
    layout: c.look.layout, cols: c.look.cols, ratio: c.look.ratio, filters: c.look.filters, search: c.look.search, ...extra };
}

/* ---------- a service as a product ---------- */
const heroOf = (page) => ((page && page.sections) || []).find((s) => s && !s.hidden && (s.type === 'hero' || s.type === 'heroCarousel'));
/** Library ids of the pictures and videos a page shows (hero first, then items and section media), at most `max`. */
export function pagePictures(page, max = 8) {
  const out = [], add = (id) => { if (typeof id === 'string' && id && !out.includes(id) && out.length < max) out.push(id); };
  const hs = heroOf(page);
  if (hs) { add(hs.media); (hs.slides || []).forEach((sl) => sl && add(sl.media)); }
  ((page && page.sections) || []).forEach((s) => { if (!s || s.hidden) return; add(s.media); (Array.isArray(s.items) ? s.items : []).forEach((it) => it && add(it.media)); (Array.isArray(s.slides) ? s.slides : []).forEach((sl) => sl && add(sl.media)); });
  return out;
}
/** The page's short description: its hero's text, else the first section text. */
export function pageLine(page) {
  const hs = heroOf(page);
  if (hs && hs.type === 'hero' && hs.lede) return hs.lede;
  if (hs && hs.type === 'heroCarousel' && hs.slides && hs.slides[0] && hs.slides[0].text) return hs.slides[0].text;
  const s = ((page && page.sections) || []).find((x) => x && !x.hidden && x.text && P(x.text));
  return s ? s.text : '';
}
/** The product already made from this page, if any. */
export const productOfPage = (cfg, pageId) => (pageId && (cfg.products || []).find((p) => p && p.page === pageId)) || null;
/** A new product from a service page: its name, short line, pictures and a link back to the page. No price: the editor adds one. */
export function productFromPage(page, { onlyInCatalogues = true } = {}) {
  const line = pageLine(page);
  return { ...PRODUCT_BLANK(), title: txOf(page && page.title), text: isObj(line) ? txOf(line) : T2(String(line || ''), ''), media: pagePictures(page), page: (page && page.id) || '', catOnly: onlyInCatalogues };
}

/* ---------- the copy a catalogue presentation keeps ---------- */
const SNAP_KEYS = ['id', 'title', 'text', 'body', 'type', 'priceFrom', 'priceTo', 'priceNote', 'unit', 'moq', 'hidePrice', 'media', 'videos', 'sku', 'link', 'linkLabel', 'page'];
/** What a client gets: the catalogue's words and look, copies of its products (no samples, no hidden ones) and of the
    categories they are in, and the currency. `at` = when it was taken. */
export function catalogueSnapshot(cfg, cat, at = new Date().toISOString()) {
  const c = normalizeCatalogue(cat), prods = catalogueProducts(cfg, c);
  const products = prods.map((p) => JSON.parse(JSON.stringify(Object.fromEntries(SNAP_KEYS.filter((k) => p[k] != null).map((k) => [k, p[k]])))));
  const want = new Set(prods.map((p) => p.type).filter(Boolean));
  (cfg.categories || []).forEach((x) => { if (x && want.has(x.id) && x.parent) want.add(x.parent); });
  const cats = (cfg.categories || []).filter((x) => x && want.has(x.id)).map((x) => ({ id: x.id, label: x.label, ...(x.parent ? { parent: x.parent } : {}) }));
  return { at, id: c.id, title: c.title, intro: c.intro, look: c.look, products, cats, currency: String((cfg.shop && cfg.shop.currency) || '') };
}
/** Library ids a snapshot's products use (for the presentation's own copies of library items). */
export const snapshotMedia = (snap) => [...new Set(((snap && snap.products) || []).flatMap((p) => (Array.isArray(p.media) ? p.media : [])).filter((x) => typeof x === 'string' && x))];
/** Whether the catalogue changed since this copy was taken (products, prices, words or look). */
export function snapshotStale(cfg, cat, snap) {
  if (!snap || !cat) return !!cat;
  const now = catalogueSnapshot(cfg, cat, snap.at);
  return JSON.stringify({ ...now, at: '' }) !== JSON.stringify({ ...snap, at: '' });
}
/** Where a catalogue shows: page, pop-up and block Shop sections that use it ({ where, kind, id }). */
export function cataloguePlaces(cfg, catId) {
  const out = [], look = (list, kind, id, name) => (list || []).forEach((s) => { if (s && s.type === 'shop' && s.source === 'catalogue' && s.catalogue === catId) out.push({ kind, id, where: name, hidden: !!s.hidden }); });
  (cfg.pages || []).forEach((p) => p && look(p.sections, 'page', p.id, P(p.title) || p.id));
  (cfg.modals || []).forEach((m) => m && look(m.sections, 'modal', m.id, m.name || P(m.title) || m.id));
  (cfg.blocks || []).forEach((b) => b && b.section && look([b.section], 'block', b.id, P(b.name) || b.id));
  return out;
}
