/* ================= NEW SITE WIZARD · SITE KITS (model) =================
   Pure helpers (no DOM; tested in tests/sitekits.test.ts). The studio side is sitespanel.js.

   A kit is a ready website to start from: about five pages, a contact pop-up, a flow, colours and type.
   - Built-in kits (BUILTIN_KITS) are made from the section templates (blocks.js) with placeholder words in
     [square brackets], English and Arabic. Their picture places name a "slot" ("@hero", "@work"…) instead of a category.
   - Saved kits are whole site settings saved from any site, Dorma included ("Save this site as a kit").

   buildSite() makes a new site from a kit and the wizard's answers:
   brand (name, line, logo, two colours, languages, contact) and, for each slot, the Library category whose pictures
   fill it. Carousels, page headers and photo grids use the auto pictures of smartfill.js, so they fill themselves
   (pictures nobody uses yet first). The pictures of the chosen categories are copied into the new site's Library list
   (the files themselves stay where they are). A slot left empty gets a new category of its own to upload into.

   Placeholder words: any "[…]" left in the site's text (not "[[picture]]" links). placeholders() lists them, and the
   studio warns before Publish while a site made from a built-in kit still has some. */
import { BUILTIN_KITS, CONTACT, S } from './kitsready';
import { factBlanks } from './companyfacts';
import { sheetBlanks } from './factsheet';

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const clone = (o) => JSON.parse(JSON.stringify(o));
const rid = (p) => p + '-' + Math.random().toString(36).slice(2, 8);
const T = (en, ar) => ({ en, ar });
const A = (type = 'none', target = '') => ({ type, target });
const P = (v) => (isObj(v) ? v.en || v.ar || '' : String(v ?? ''));

/* ---------- site types ---------- */
export const SITE_TYPES = [
  ['company', 'Company and services', 'A business that sells services: agencies, consultants, contractors, printers.'],
  ['shop', 'Shop and products', 'Products with filters and a wish list that visitors send to you.'],
  ['restaurant', 'Restaurant or café', 'Menu highlights, the place, and bookings.'],
  ['clinic', 'Clinic or practice', 'Services, the team, how a visit works, and appointments.'],
  ['portfolio', 'Portfolio or studio', 'Work first: big pictures, projects and a short story.'],
  ['saved', 'From a saved site', 'A copy of a site you saved as a kit, Dorma included.'],
];
export const typeName = (id) => (SITE_TYPES.find((t) => t[0] === id) || [id, 'Other'])[1];

const page = (id, title, sections, nav = true) => ({ id, title, nav, layout: 'cinematic', sections });

/* ---------- built-in kits (kitsready.js) ---------- */
export { BUILTIN_KITS };
export const kitById = (id) => BUILTIN_KITS.find((k) => k.id === id) || null;
/** The kit's picture slots: [{ key, label }]. */
export const kitSlots = (kit) => ((kit && kit.slots) || []).map(([key, label]) => ({ key, label }));

/* ---------- names and addresses ---------- */
/** A site address word from its name: "Al Noor Clinic" → "al-noor-clinic". Arabic-only names give "site". */
export function siteIdFrom(name, taken = []) {
  let base = String(name || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 36).replace(/-+$/, '');
  if (base.length < 3) base = 'site' + (base ? '-' + base : '');
  if (['dorma', 'live', 'draft', 'admin'].includes(base)) base += '-site';
  let id = base, n = 2;
  while (taken.includes(id)) id = base + '-' + n++;
  return id;
}
export const siteIdOk = (id) => /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(String(id || '')) && !['dorma', 'dorma-x', 'live', 'draft', 'admin'].includes(id); // dorma-x is the shared system (dormax.js)
/** A site's own address on GitHub Pages: <Dorma address>/site/<id>/ (built by scripts/sites.mjs after its first Publish). */
export function siteOwnUrl(root, id) { return String(root || '').replace(/\/?$/, '/') + 'site/' + id + '/'; }
/** The built index.html with the site named in it, so the copy at site/<id>/ opens that site (config.ts siteParam). */
export function siteMarker(html, id) {
  if (!siteIdOk(id)) throw new Error('Not a site id: ' + id);
  if (!/<meta charset="utf-8">/.test(html)) throw new Error('index.html has no charset');
  return html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<script>window.__DORMA_SITE__=' + JSON.stringify(id) + '</script>');
}
/**
 * Do the other sites need building again? built: sites.json on the site (or null), now: [{ id, published_at }].
 * Returns why (words) or "".
 */
export function sitesChanged(built, now) {
  const had = new Map(((built && built.sites) || []).map((s) => [s.id, s.published_at]));
  if (!built && !(now || []).length) return '';
  for (const s of now || []) {
    if (!had.has(s.id)) return 'New site to build: ' + s.id;
    if (Date.parse(s.published_at || '') > Date.parse(had.get(s.id) || '')) return 'Published since the last build: ' + s.id;
  }
  const ids = new Set((now || []).map((s) => s.id));
  for (const id of had.keys()) if (!ids.has(id)) return 'Taken off line or deleted: ' + id;
  return '';
}
/** Is this site's own address built yet? sites.json from the Dorma address (or null). */
export const builtSite = (built, id) => ((built && built.sites) || []).find((s) => s.id === id) || null;
/** The address visitors use for a site before its own address is built: the Dorma address with ?site=<id>. */
export function siteAddress(base, id) {
  const u = new URL(base); u.search = id ? '?site=' + encodeURIComponent(id) : ''; u.hash = ''; return u.href;
}

/* ---------- categories for the slots ---------- */
/** A category and its sub-categories (two levels, as in libcats.js). */
function family(cats, id) { const out = new Set([id]); let grew = true; while (grew) { grew = false; (cats || []).forEach((c) => { if (c && out.has(c.parent) && !out.has(c.id)) { out.add(c.id); grew = true; } }); } return out; } // every level under it
/** Pictures in a category (and its sub-categories) of a site: how many, for the wizard. */
export function categoryCount(cfg, id) {
  const fam = family(cfg.categories, id);
  return (cfg.media || []).filter((m) => m && !m.hidden && (m.kind === 'image' || m.kind === 'video') && fam.has(m.category)).length;
}
/** A first guess for each slot: the category whose name or id shares a word with the slot, else none (empty). */
export function guessSlots(cfg, kit) {
  const out = {}, used = new Set();
  const words = { hero: ['hero', 'background', 'cover', 'banner', 'content', 'photo'], work: ['work', 'project', 'portfolio', 'event', 'exhibit', 'brand', 'print'], team: ['team', 'people', 'staff', 'office'],
    products: ['product', 'shop', 'gift', 'item'], place: ['place', 'shop', 'store', 'interior', 'office', 'clinic', 'restaurant'], food: ['food', 'dish', 'menu', 'drink', 'kitchen'], me: ['portrait', 'me', 'studio', 'team'] };
  kitSlots(kit).forEach((s) => {
    const w = words[s.key] || [s.key];
    const c = (cfg.categories || []).filter((x) => x && !x.parent && !used.has(x.id) && categoryCount(cfg, x.id) > 0)
      .find((x) => w.some((k) => (x.id + ' ' + P(x.label)).toLowerCase().includes(k)));
    out[s.key] = c ? c.id : ''; if (c) used.add(c.id);
  });
  return out;
}

/* ---------- building the site ---------- */
/** Replaces every "@slot" string in a tree (in place). */
function mapSlots(v, map) {
  if (Array.isArray(v)) { v.forEach((x, i) => { if (typeof x === 'string' && x[0] === '@' && x.slice(1) in map) v[i] = map[x.slice(1)]; else mapSlots(x, map); }); return; }
  if (!isObj(v)) return;
  Object.keys(v).forEach((k) => { const x = v[k]; if (typeof x === 'string' && x[0] === '@' && x.slice(1) in map) v[k] = map[x.slice(1)]; else mapSlots(x, map); });
}
const hexOk = (v) => /^#[0-9a-f]{6}$/i.test(String(v || ''));
const LANGS = ['en', 'ar', 'both'];
/** The wizard's brand answers, cleaned. */
export function cleanBrand(b = {}) {
  const s = (v, n = 160) => String(v ?? '').trim().slice(0, n);
  return { name: s(b.name, 80) || 'New site', nameAr: s(b.nameAr, 80), line: s(b.line, 160), lineAr: s(b.lineAr, 160), logo: s(b.logo, 80), logoLight: s(b.logoLight, 80),
    colour: hexOk(b.colour) ? b.colour.toLowerCase() : '', colour2: hexOk(b.colour2) ? b.colour2.toLowerCase() : '',
    languages: LANGS.includes(b.languages) ? b.languages : 'both', defaultLang: b.defaultLang === 'ar' ? 'ar' : 'en',
    phone: s(b.phone, 40), whatsapp: s(b.whatsapp, 40), email: s(b.email, 120), address: s(b.address, 200), about: s(b.about, 1200) };
}
const bi = (en, ar) => (ar ? T(en, ar) : T(en, en));

/** Puts the brand on a site (name, line, logo, colours, languages, contact). Used for built-in kits and copies alike. */
export function applyBrand(cfg, brand, { colours = true } = {}) {
  const b = cleanBrand(brand), year = new Date().getFullYear();
  cfg.site = cfg.site || {};
  cfg.site.brand = b.name;
  cfg.site.footer = bi('© ' + year + ' ' + b.name, b.nameAr ? '© ' + year + ' ' + b.nameAr : '');
  cfg.site.languages = b.languages; cfg.site.defaultLang = b.languages === 'ar' ? 'ar' : b.languages === 'en' ? 'en' : b.defaultLang;
  cfg.site.quoteEmail = b.email;
  cfg.site.contact = { phone: b.phone, whatsapp: b.whatsapp, email: b.email }; // what empty Call / WhatsApp / email buttons use (contact.js)
  cfg.site.logo = b.logo; cfg.site.logoLight = b.logoLight || '';
  cfg.site.logoMode = b.logo ? 'image' : 'text';
  if (isObj(cfg.site.logos)) { cfg.site.logos.white = ''; cfg.site.logos.colour = ''; cfg.site.logos.versions = []; }
  cfg.site.seo = { ...(isObj(cfg.site.seo) ? cfg.site.seo : {}), siteUrl: '', description: b.line, image: '', pages: {} };
  if (isObj(cfg.loader)) Object.assign(cfg.loader, { mark: 'wordmark', text: b.name.toUpperCase().slice(0, 24), sub: '', logo: '', image: '' });
  if (colours && cfg.theme) {
    const c1 = b.colour || cfg.theme.accent, c2 = b.colour2 || c1;
    cfg.theme.accent = c1; cfg.theme.light = { ...(cfg.theme.light || {}), accent: c1 };
    cfg.theme.swatches = [{ name: 'Main colour', hex: c1, note: 'buttons, links and highlights' }, { name: 'Second colour', hex: c2, note: 'second accent' }];
    cfg.theme.imageOverlay = { ...(cfg.theme.imageOverlay || {}), c1, c2 };
  }
  cfg.company = { ...sheetBlanks(), what: T(b.line, b.lineAr) }; cfg.site.facts = factBlanks(); // never another company's sheet or numbers
  if (isObj(cfg.ai)) { cfg.ai.brand = [b.name + (b.nameAr ? ' (' + b.nameAr + ')' : '') + (b.line ? '. ' + b.line : '.'), b.about].filter(Boolean).join('\n'); cfg.ai.arabic = b.nameAr ? 'Write the name as ' + b.nameAr + '.' : ''; cfg.ai.refs = []; }
  return cfg;
}

/**
 * A new site from a built-in kit.
 * @param {any} starter  normalize(null): every default setting (the caller passes it, so this stays pure)
 * @param {any} source   the site the wizard runs in: its Library and categories are offered for the slots
 * @param {{ kit: string, brand: object, slots?: Record<string,string> }} o   slots: slot key → source category id ("" = new empty category)
 */
export function buildFromKit(starter, source, { kit, brand, slots = {} }) {
  const K = kitById(kit); if (!K) throw new Error('Unknown kit ' + kit);
  const b = cleanBrand(brand), out = clone(starter), made = K.build(b);
  out.contentVersion = starter.contentVersion; // never pull in Dorma's starter pages
  out.pages = made.pages; out.modals = made.modals; out.flows = made.flows;
  out.site = { ...out.site, homePage: 'home', cta: { label: T('Contact us', 'تواصل معنا'), action: CONTACT }, showNumbers: false };
  out.blocks = []; out.posts = []; out.products = []; out.styles = []; out.libIgnore = []; out.catMoved = {};
  out.stock = { ...(out.stock || {}), rejected: [] };
  out.health = { ...(out.health || {}), ignore: [] };
  if (isObj(out.glossary)) out.glossary = { ...out.glossary, terms: [], closings: [] };
  if (isObj(out.bottomBar) && Array.isArray(out.bottomBar.items)) { // keep the menu on with the new brand's own number, never Dorma's
    const own = { call: b.phone || '', whatsapp: b.whatsapp || b.phone || '', email: b.email || '' };
    const pids = new Set(out.pages.map((p) => p && p.id)), mids = new Set(out.modals.map((m) => m && m.id));
    out.bottomBar.items = out.bottomBar.items
      .filter((it) => !(it && it.action && ((it.action.type === 'page' && !pids.has(it.action.target)) || (it.action.type === 'modal' && !mids.has(it.action.target)))))
      .map((it) => it && it.action && it.action.type in own ? { ...it, action: { ...it.action, target: own[it.action.type] } } : it);
  }
  if (isObj(out.waButton)) out.waButton = { ...out.waButton, show: false, number: '' }; // a new site never opens Dorma's WhatsApp
  out.theme = { ...out.theme, ink: K.colours.ink, panel: K.colours.panel, fg: K.colours.fg, display: K.fonts.display, body: K.fonts.body, myPalettes: [],
    header: { ...(out.theme.header || {}), bg: K.colours.ink }, [K.style]: { ...(isObj(out.theme[K.style]) ? out.theme[K.style] : {}), ...K.colours.own } };
  out.theme.light = { ...(out.theme.light || {}), ink: K.colours.own.paper, panel: '#ffffff', fg: K.colours.ink, heading: '' };
  out.colorMode = { ...(out.colorMode || {}), default: K.mode, toggle: true }; // opens in the kit's own mode; visitors can switch
  if (isObj(out.motion)) out.motion.pageChange = { ...(out.motion.pageChange || {}), style: K.change };
  applyBrand(out, { ...b, colour: b.colour || K.colours.accent, colour2: b.colour2 || K.colours.second });
  // Library: the generated scenes stay (they show while a category is empty); each slot gets its category
  const srcCats = (source && source.categories) || [], srcMedia = (source && source.media) || [];
  out.categories = []; out.media = (out.media || []).filter((m) => m && m.kind === 'scene');
  const map = {}, addCat = (c) => { if (!out.categories.some((x) => x.id === c.id)) out.categories.push(clone(c)); };
  kitSlots(K).forEach((s) => {
    const pick = slots[s.key] || '', from = pick && srcCats.find((c) => c && c.id === pick);
    if (from) {
      const fam = family(srcCats, from.id);
      srcCats.filter((c) => c && fam.has(c.id)).forEach((c) => addCat({ ...c, page: '' }));
      srcMedia.filter((m) => m && fam.has(m.category) && !out.media.some((x) => x.id === m.id)).forEach((m) => out.media.push(clone(m)));
      map[s.key] = from.id;
    } else {
      let id = s.key, n = 2; while (out.categories.some((c) => c.id === id) || srcCats.some((c) => c && c.id === id && !Object.values(slots).includes(id))) id = s.key + '-' + n++;
      addCat({ id, label: s.label }); map[s.key] = id;
    }
  });
  if (!out.categories.some((c) => c.id === 'backgrounds')) out.categories.push({ id: 'backgrounds', label: 'Backgrounds & Textures' });
  mapSlots(out.pages, map); mapSlots(out.modals, map);
  if (b.logo && !out.media.some((m) => m.id === b.logo)) { const m = srcMedia.find((x) => x && x.id === b.logo); if (m) { out.media.push(clone(m)); addCat({ id: m.category, label: (srcCats.find((c) => c.id === m.category) || {}).label || m.category }); } }
  if (b.logoLight && !out.media.some((m) => m.id === b.logoLight)) { const m = srcMedia.find((x) => x && x.id === b.logoLight); if (m) out.media.push(clone(m)); }
  out.site.kit = { from: K.id, type: K.type, made: new Date().toISOString().slice(0, 10), placeholders: true };
  return out;
}

/**
 * A new site from a whole site's settings (a saved kit, or "Copy this site"). Blog posts, products and the
 * studio-only lists are left out unless asked; the pictures stay (they are the same files).
 */
export function buildFromCopy(config, { brand, keepColours = true, keepPosts = false, keepProducts = false, name = '' }) {
  const out = kitFromSite(config, { keepPosts, keepProducts });
  applyBrand(out, brand, { colours: !keepColours });
  out.site.kit = { from: name || 'copy', type: 'saved', made: new Date().toISOString().slice(0, 10), placeholders: false };
  return out;
}

/** Settings to keep as a kit: the whole site without what belongs to one business only. */
export function kitFromSite(cfg, { keepPosts = false, keepProducts = false } = {}) {
  const out = clone(cfg);
  if (!keepPosts) out.posts = [];
  if (!keepProducts) out.products = [];
  out.branches = []; // addresses and numbers belong to one business
  if (isObj(out.stock)) out.stock.rejected = [];
  if (isObj(out.ai)) out.ai.refs = [];
  if (isObj(out.site)) { delete out.site.kit; if (isObj(out.site.seo)) out.site.seo = { ...out.site.seo, siteUrl: '' }; }
  out.health = { ...(out.health || {}), ignore: [] };
  return out;
}

/** Size of a settings object in KB (kits and sites are one row each; the free database holds 500 MB). */
export const sizeKB = (cfg) => Math.round(JSON.stringify(cfg || {}).length / 1024);

/* ---------- placeholder words ---------- */
const PH_RE = /(^|[^[])\[([^[\]\n]{2,120})\](?!\])/g;
/** The placeholder words in one string. */
export function placeholdersIn(s) { const out = []; String(s || '').replace(PH_RE, (_, a, w) => { out.push(w.trim()); return ''; }); return out; }
/**
 * Every placeholder word left on a site: [{ where, text, go }] (go opens the studio there: { panel, sel, section }).
 * Looks at the site settings, pages, modals, flows and saved sections; hidden sections count too (they are still there).
 */
export function placeholders(cfg) {
  const out = [];
  const walk = (v, where, go) => {
    if (typeof v === 'string') { placeholdersIn(v).forEach((text) => out.push({ where, text, go })); return; }
    if (Array.isArray(v)) { v.forEach((x) => walk(x, where, go)); return; }
    if (isObj(v)) Object.keys(v).forEach((k) => { if (k !== 'id' && k !== 'svg') walk(v[k], where, go); });
  };
  const site = cfg.site || {};
  ['brand', 'footer', 'cta'].forEach((k) => walk(site[k], 'Site basics', { panel: 'site' }));
  (cfg.pages || []).forEach((p) => { if (!isObj(p)) return; const pw = 'Page: ' + (P(p.title) || p.id);
    walk(p.title, pw, { panel: 'pages', sel: p.id });
    (p.sections || []).forEach((s) => isObj(s) && walk(s, pw, { panel: 'pages', sel: p.id, section: s.id })); });
  (cfg.modals || []).forEach((m) => isObj(m) && walk(m, 'Pop-up: ' + (m.name || P(m.title) || m.id), { panel: 'modals', sel: m.id }));
  (cfg.flows || []).forEach((f) => isObj(f) && walk(f.items, 'Flow: ' + (f.name || f.id), { panel: 'flows', sel: f.id }));
  (cfg.blocks || []).forEach((b) => isObj(b) && walk(b.section, 'Saved section: ' + (P(b.name) || b.id), { panel: 'blockLib', sel: b.id }));
  return out;
}
/** Placeholders grouped by place, for the studio list: [{ where, go, texts }] */
export function placeholderGroups(cfg) {
  const m = new Map();
  placeholders(cfg).forEach((x) => { const k = x.where + '|' + (x.go.section || ''); if (!m.has(k)) m.set(k, { where: x.where, go: x.go, texts: [] }); const g = m.get(k); if (!g.texts.includes(x.text)) g.texts.push(x.text); });
  return [...m.values()];
}
/** Should Publish warn? Sites made from a built-in kit, while any placeholder is left. */
export const publishWarning = (cfg) => (cfg && cfg.site && isObj(cfg.site.kit) && cfg.site.kit.placeholders ? placeholders(cfg).length : 0);

/* ---------- what visitors see when a site isn't published ---------- */
export function notPublished(starter, id = '') {
  const out = clone(starter);
  out.site = { ...out.site, brand: '', footer: T('', ''), cta: { label: T('', ''), action: A() }, logoMode: 'text', showStudioLink: true, homePage: 'home' };
  out.loader = { ...out.loader, enabled: false };
  out.pages = [page('home', T('Coming soon', 'قريبًا'), [{ ...S('cta', { title: T('This website is not published yet.', 'هذا الموقع غير منشور بعد.'), text: T(id ? 'Address: ' + id : '', ''), button: { label: T('', ''), action: A() } }), id: 'np' }])];
  out.modals = []; out.flows = []; out.posts = []; out.products = []; out.blocks = []; out.media = (out.media || []).filter((m) => m && m.kind === 'scene');
  out.contentVersion = starter.contentVersion;
  out.__notPublished = true;
  return out;
}

/** Page names of a kit, for the wizard. */
export const kitPages = (kit) => (kit && kit.build ? kit.build(cleanBrand({ name: 'Brand' })).pages.map((p) => P(p.title)) : []);
