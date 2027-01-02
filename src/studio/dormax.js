/* ================= DORMA X: THE PARTS EVERY SITE CAN TAKE (plain helpers) =================
   Dorma X is not a website. It is one row of the table "sites" (id `dorma-x`) whose private draft holds the global parts:
   services with their texts, sentences and facts, a general Library, approved wording and icons. It is never published
   (this studio refuses, and so does migration 0037), so it has its own studio with fewer tabs and no Publish.

   Starting copy: what is general in a company's site comes over, what is only that company's stays home (its work photos,
   client logos, social pictures, pages, numbers). Where a text names the company, the name becomes {company}, so a site
   that takes the text later gets its own name there. Files are not copied: both show the same stored file.
   Nothing here changes the site it reads. Pure: no DOM. tests/dormax.test.ts. */
import { catRoot } from './libcats';
import { markShared } from './sharedlib';
import { socialCats, isSocialFile } from './socialfiles';

export const SYSTEM_ID = 'dorma-x';
export const SYSTEM_NAME = 'Dorma X';
export const COMPANY = '{company}';
export const isSystem = (id) => id === SYSTEM_ID;
/** The page at its own short address (<Dorma address>/dorma-x/): opens its studio. Search engines stay out. */
export const doorPage = (id, name) => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width"><title>${name}</title><script>location.replace('../?site=${id}#admin')</script></head><body><a href="../?site=${id}#admin">Open ${name}</a></body></html>\n`;
/** The tabs its studio has. */
export const SYSTEM_TABS = new Set(['categories', 'import', 'ai', 'svcRefs', 'glossary', 'replace', 'langcheck', 'media', 'stock', 'icons', 'blockLib', 'carouselLib', 'sites']);

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const clone = (v) => JSON.parse(JSON.stringify(v));
const both = (v) => (isObj(v) ? [v.en, v.ar] : [v]).filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim());
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/* ---------- the company's name ---------- */
/** Every way the site writes its company's name, longest first: the brand, its short name, and the brand's first word. */
export function companyNames(cfg) {
  const c = (cfg && cfg.company) || {}, full = [...both(cfg && cfg.site && cfg.site.brand), ...both(c.short)];
  const first = full.map((n) => n.split(/\s+/)[0]).filter((w) => w.length > 3);
  return [...new Set([...full, ...first])].sort((a, b) => b.length - a.length);
}
/** A test for "this text names the company", and the swap to {company}. Arabic joins small words to a name (لدورما), Latin does not. */
export function nameFinder(names) {
  if (!names.length) return { has: () => false, swap: (s) => s };
  const src = names.map((n) => (/[a-z]/i.test(n) ? '(?<![A-Za-z0-9])' + esc(n) + '(?![A-Za-z0-9])' : esc(n) + '(?![\\u0621-\\u064A])')).join('|');
  const one = new RegExp(src, 'i'), all = new RegExp(src, 'gi');
  return { has: (s) => one.test(String(s || '')), swap: (s) => s.replace(all, COMPANY) };
}
/* ids, addresses and links are not words */
const NOT_WORDS = new Set(['id', 'url', 'path', 'assetId', 'parent', 'icon', 'page', 'num', 'color', 'kind', 'file']);
function swapIn(v, find, tally) {
  if (typeof v === 'string') { const out = find.swap(v); if (out !== v) tally.n++; return out; }
  if (Array.isArray(v)) return v.map((x) => swapIn(x, find, tally));
  if (isObj(v)) { const out = {}; for (const k of Object.keys(v)) out[k] = NOT_WORDS.has(k) ? v[k] : swapIn(v[k], find, tally); return out; }
  return v;
}

/* ---------- folders ---------- */
/* folders that hold one company's own things, whatever the site */
const OWN = { 'client-logos': 'client logos', 'social-media': 'made for social posts', voiceover: 'recorded voices', news: 'news pictures', 'agency-work': 'the company’s own work', unclassified: 'not sorted yet' };
const isService = (cfg, id) => { const r = catRoot(cfg, id); return !!r && r.kind === 'service'; };
const KINDS = new Set(['image', 'video', 'audio', 'pdf', 'lottie', 'model']);
/** Why a file stays with the company, or ''. */
function fileStays(m, find, social) {
  if (!m || !m.id || !KINDS.has(m.kind)) return 'not a file';
  if (m.hidden || m.fromGuest) return 'hidden in the Library';
  const tags = (Array.isArray(m.tags) ? m.tags : []).map((t) => String(t || ''));
  if (tags.some(find.has)) return 'labelled as the company’s work';
  if (tags.some((t) => t.trim().toLowerCase() === 'logo')) return 'logos';
  if (isSocialFile(m, social)) return 'made for social posts';
  if (!m.path || m.assetId) if ([m.label, m.title, m.alt, m.caption, m.summary].flatMap(both).some(find.has)) return 'with the company’s name on them';
  return '';
}
/** The Library folders (not services): [{ id, label, files, stay, on, why }]. on = general, so it is ticked to start with. */
export function folderPlan(cfg) {
  const find = nameFinder(companyNames(cfg)), social = socialCats(cfg);
  return ((cfg && cfg.categories) || []).filter((c) => c && c.id && !isService(cfg, c.id)).map((c) => {
    const mine = (cfg.media || []).filter((m) => m && m.category === c.id), go = mine.filter((m) => !fileStays(m, find, social)).length;
    const why = OWN[c.id] || ([c.id, ...both(c.label)].some(find.has) ? 'the company’s own pictures' : '');
    return { id: c.id, label: c.label, files: go, stay: mine.length - go, on: !why && go > 0, why };
  });
}

/* ---------- the parts ---------- */
/* what points at one website's pages, pop-ups or buttons */
const TIED = ['page', 'opens', 'popCtaOwn', 'popCta', 'moreBtn', 'pageBtn', 'popKind', 'pop', 'voice'];
function cleanService(c) {
  TIED.forEach((k) => { delete c[k]; });
  if (isObj(c.guide)) delete c.guide.action;
  return c;
}
/* settings of the AI writer that are about writing, not about one company */
const WRITER = ['svcRefs', 'lengths', 'svcWrite', 'avoid', 'presets'];
const addNew = (to, from) => { const had = new Set(to.map((x) => x && x.id)); const add = from.filter((x) => x && x.id && !had.has(x.id)); to.push(...add); return add; };

/**
 * Brings the general parts of a site into Dorma X. Only adds: what is in Dorma X already is never changed.
 * @param {object} sys  the settings of Dorma X
 * @param {object} cfg  the site they come from
 * @param {{ folders?: string[]|null }} [o] the Library folders to bring (null = the general ones)
 * @returns {{ config: any, added: { services: number, sentences: number, facts: number, folders: number, files: number, words: number, icons: number }, named: number, stayed: { why: string, n: number }[] }}
 */
export function bringIn(sys, cfg, { folders = null } = {}) {
  const out = clone(sys), find = nameFinder(companyNames(cfg)), tally = { n: 0 }, social = socialCats(cfg);
  const want = new Set(folders || folderPlan(cfg).filter((f) => f.on).map((f) => f.id)), cats = (cfg.categories || []).filter((c) => c && c.id);
  ['categories', 'media', 'icons'].forEach((k) => { out[k] = Array.isArray(out[k]) ? out[k] : []; });

  /* services with everything under them, and the chosen folders (with the folder above one that is chosen) */
  cats.forEach((c) => { if (want.has(c.id) && c.parent) want.add(c.parent); });
  const going = cats.filter((c) => isService(cfg, c.id) || want.has(c.id)), ids = new Set(going.map((c) => c.id));
  const newCats = addNew(out.categories, going.map((c) => (isService(cfg, c.id) ? cleanService(swapIn(clone(c), find, tally)) : swapIn(clone(c), find, tally))));
  const services = newCats.filter((c) => isService(cfg, c.id));

  /* the files of those folders, still Dorma's stored files */
  const why = {}, files = [];
  (cfg.media || []).forEach((m) => {
    const stay = !m || !KINDS.has(m.kind) ? '' : fileStays(m, find, social) || (ids.has(m.category) ? '' : 'in folders you left out');
    if (stay) why[stay] = (why[stay] || 0) + 1; else if (m && KINDS.has(m.kind)) files.push(m);
  });
  const batch = files.map((m) => { const x = swapIn(clone(m), find, { n: 0 }); ['forSite', 'division', 'copyOf', 'from', 'fromPath'].forEach((k) => { delete x[k]; }); return x; });
  markShared({ media: batch });
  const newFiles = addNew(out.media, batch), has = new Set(out.media.map((m) => m.id));
  newFiles.forEach((m) => { // a picture, cover or artwork that stayed home
    if (m.cover && !has.has(m.cover)) delete m.cover;
    if (isObj(m.skins)) { Object.keys(m.skins).forEach((k) => { const s = m.skins[k]; if (isObj(s) && s.media && !has.has(s.media)) delete m.skins[k]; }); if (!Object.keys(m.skins).length) delete m.skins; }
  });
  newCats.forEach((c) => ['cover', 'cardMedia', 'model'].forEach((k) => { if (typeof c[k] === 'string' && c[k] && c[k] !== 'none' && !/\.glb$/.test(c[k]) && !has.has(c[k])) delete c[k]; }));

  const icons = addNew(out.icons, clone(cfg.icons || []));

  /* approved wording without the company's own name */
  const g = isObj(cfg.glossary) ? cfg.glossary : {}; out.glossary = isObj(out.glossary) ? out.glossary : {};
  const first = !Array.isArray(out.glossary.terms) || !out.glossary.terms.length;
  if (first) ['tone', 'check', 'enabled', 'closingUse'].forEach((k) => { if (g[k] !== undefined) out.glossary[k] = clone(g[k]); });
  out.glossary.terms = Array.isArray(out.glossary.terms) ? out.glossary.terms : [];
  const terms = (g.terms || []).filter((t) => t && ![t.en, t.ar].some(find.has)).map((t) => swapIn(clone(t), find, tally)), newTerms = addNew(out.glossary.terms, terms);

  const ai = isObj(cfg.ai) ? cfg.ai : {}; out.ai = isObj(out.ai) ? out.ai : {};
  if (!out.ai.fromSite) { WRITER.forEach((k) => { if (ai[k] !== undefined) out.ai[k] = swapIn(clone(ai[k]), find, tally); }); out.ai.fromSite = true; }

  return { config: out, named: tally.n, stayed: Object.entries(why).map(([w, n]) => ({ why: w, n })).sort((a, b) => b.n - a.n),
    added: { services: services.length, sentences: services.reduce((n, c) => n + (c.lines || []).length, 0), facts: services.filter((c) => isObj(c.ref) && (c.ref.brief || c.ref.briefAr)).length,
      folders: newCats.length - services.length, files: newFiles.length, words: newTerms.length, icons: icons.length } };
}

/** Empty settings for Dorma X, made from the studio's starter: no website in it, only the shape the studio needs. */
export function emptySystem(blank) {
  const out = clone(blank);
  ['pages', 'modals', 'flows', 'posts', 'products', 'blocks', 'media', 'categories', 'adCarousels', 'carouselSets', 'branches', 'needs', 'catalogues', 'campaigns'].forEach((k) => { out[k] = []; });
  out.site = { ...out.site, brand: { en: COMPANY, ar: COMPANY }, homePage: 'home', footer: { en: '', ar: '' }, logoMode: 'text', facts: {} }; // the AI writes {company} where a name belongs
  out.pages = [{ id: 'home', title: { en: SYSTEM_NAME, ar: SYSTEM_NAME }, nav: false, sections: [] }];
  out.company = {}; out.glossary = { ...(isObj(out.glossary) ? out.glossary : {}), terms: [] };
  out.ai = { ...(isObj(out.ai) ? out.ai : {}), brand: '', arabic: '', refs: [], svcRefs: {} }; delete out.ai.fromSite;
  out.loader = { ...(isObj(out.loader) ? out.loader : {}), enabled: false, text: '' };
  return out;
}
/** What Dorma X holds now, in a few numbers. */
export function contents(cfg) {
  const svc = ((cfg && cfg.categories) || []).filter((c) => c && isService(cfg, c.id));
  return { services: svc.length, sentences: svc.reduce((n, c) => n + (c.lines || []).length, 0), files: ((cfg && cfg.media) || []).filter((m) => m && KINDS.has(m.kind)).length, words: ((cfg && cfg.glossary && cfg.glossary.terms) || []).length };
}
