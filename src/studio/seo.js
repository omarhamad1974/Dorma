/* ================= STATIC PAGES · SEARCH AND SHARING (pure) =================
   What the pre-render step builds after every Publish: one ready-made HTML page per site page and blog post
   (and per language), each with its own title, description, share picture, canonical address, language links and
   structured data, plus sitemap.xml and robots.txt. Settings: cfg.site.seo (Studio → Pages and content → Site basics → Google and sharing).

   No DOM here, so the studio panel, the site (window.__dormaPrerender in prerender mode) and the tests share it
   (tests/seo.test.ts). Client presentations (#for/…) and the client sign-in (#client) are never listed: they live in
   their own tables, not in the site settings, and are private. */
import { connections } from './connections';
import { postLive } from './schedule';
import { branchPlaces } from './branches';
import { isTest } from './testpage';
import { isSpot, spotOf, spotPages } from './spotlight';
import { markAllows } from './webmark';
import { withPostCovers } from './smartfill';
import { resolvePlacement } from './blocks';
import { applyServicesOff } from './serviceoff';

export const DEFAULT_SITE_URL = 'https://omarhamad1974.github.io/Dorma/';
/** The built-in Dorma logo in Supabase Storage (media/brand/, uploaded from public/brand/ by the Supabase workflow).
 *  A plain address because this file also runs in Node (prerender), without the browser's config. */
export const BRAND_LOGO_URL = 'https://uhytsroauemdkuanwdoh.supabase.co/storage/v1/object/public/media/brand/dorma-logo.png';
export const SEO_DEFAULTS = { prerender: true, offline: true, siteUrl: '', description: '', image: '', pages: {} };

const isTx = v => !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length > 0 && Object.keys(v).every(k => k === 'en' || k === 'ar');
const blank = v => v == null || String(v).trim() === '';
/** A text in one language, else the other language. */
export function tx(v, lang = 'en') {
  if (!isTx(v)) return v == null ? '' : typeof v === 'string' || typeof v === 'number' ? String(v) : '';
  const a = v[lang], b = v[lang === 'ar' ? 'en' : 'ar'];
  return String(blank(a) ? (blank(b) ? '' : b) : a);
}
/** Plain words from a heading or paragraph: no HTML, markdown marks or doubled spaces. */
export function plainText(s) {
  return String(s || '').replace(/<[^>]*>/g, ' ').replace(/!\[[^\]]*\]\([^)]*\)/g, ' ').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`#>~|]+/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
}
/** Cut at a word boundary, ending with "…" when shortened. */
export function clip(s, max = 160) {
  s = plainText(s); if (s.length <= max) return s;
  const cut = s.slice(0, max - 1), sp = cut.lastIndexOf(' ');
  return (sp > max * 0.6 ? cut.slice(0, sp) : cut).replace(/[\s,.;:–-]+$/, '') + '…';
}
export const escAttr = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function seoOf(cfg) {
  const s = (cfg && cfg.site && cfg.site.seo) || {};
  return { ...SEO_DEFAULTS, ...s, pages: s.pages && typeof s.pages === 'object' ? s.pages : {} };
}
/** The site's public address, always ending in "/". */
export function siteUrl(cfg) {
  let u = String(seoOf(cfg).siteUrl || '').trim() || DEFAULT_SITE_URL;
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
  return u.replace(/[?#].*$/, '').replace(/\/?$/, '/');
}
/** A copy of the settings with another site address (client hosting builds); the same object when url is empty. */
export function withSiteUrl(cfg, url) {
  if (!String(url || '').trim()) return cfg;
  const site = { ...(cfg && cfg.site) };
  site.seo = { ...((cfg && cfg.site && cfg.site.seo) || {}), siteUrl: String(url).trim() };
  return { ...cfg, site };
}
export function siteLangs(cfg) { const l = cfg && cfg.site && cfg.site.languages; return l === 'ar' ? ['ar'] : l === 'both' ? ['en', 'ar'] : ['en']; }
export function defaultLang(cfg) { const ls = siteLangs(cfg), d = cfg && cfg.site && cfg.site.defaultLang; return ls.includes(d) ? d : ls[0]; }

/** A library or upload item's full web address (or ""). */
export function mediaAbs(cfg, id, base) {
  const m = ((cfg && cfg.media) || []).find(x => x && x.id === id); if (!m) return '';
  if (m.kind && m.kind !== 'image') return m.embed && m.embed.provider === 'youtube' && m.embed.id ? `https://i.ytimg.com/vi/${m.embed.id}/hqdefault.jpg` : '';
  if (m.path) return base + 'library/' + String(m.path).split('/').map(encodeURIComponent).join('/');
  const u = m.ext || m.url || '';
  return /^https:\/\//.test(u) ? u : '';
}

const pageIdOk = id => typeof id === 'string' && /^[a-z0-9][a-z0-9_-]*$/i.test(id);
const slugOk = s => typeof s === 'string' && /^[a-z0-9][a-z0-9_-]*$/i.test(s);

/**
 * Every page that can get a static copy, with whether it is included and why.
 * route: the site's own address after "#" ("about", "post/new-booth"); home is "".
 */
export function seoPages(cfg, now = Date.now()) {
  const S = seoOf(cfg), home = (cfg.site && cfg.site.homePage) || 'home', out = [];
  let reach = null;
  try { const c = connections(cfg); reach = new Map(c.reverse.filter(x => x.type === 'page').map(x => [x.id, x])); } catch { reach = new Map(); }
  const pages = (cfg.pages || []).filter(p => p && !isSpot(p) && !isTest(p) && pageIdOk(p.id) && Array.isArray(p.sections)); // Spotlight pages (spotlight.js) come and go: no static page
  const homeId = pages.some(p => p.id === home) ? home : pages[0] && pages[0].id;
  pages.forEach(p => {
    const o = S.pages[p.id] || {}, r = reach.get(p.id), isHome = p.id === homeId;
    const auto = isHome || !!(r && (r.inMenu || r.from.length));
    const include = o.index === 'yes' ? true : o.index === 'no' ? false : auto;
    out.push({ kind: 'page', id: p.id, route: isHome ? '' : p.id, page: p, isHome, auto, include,
      why: o.index === 'yes' ? 'Always included' : o.index === 'no' ? 'Left out by you' : isHome ? 'Home page' : auto ? (r.inMenu ? 'In the menu' : 'Opened from the site') : 'Nothing on the site opens it' });
  });
  const blogShown = pages.some(p => p.sections.some(s => s && s.type === 'blog' && !s.hidden));
  withPostCovers(cfg).filter(p => p && postLive(p, now)).forEach(p => {
    const slug = p.slug || p.id; if (!slugOk(slug)) return;
    const o = S.pages['post/' + slug] || {};
    const include = o.index === 'no' ? false : true;
    out.push({ kind: 'post', id: 'post/' + slug, route: 'post/' + slug, post: p, isHome: false, auto: true, include, why: o.index === 'no' ? 'Left out by you' : blogShown ? 'Published post' : 'Published post (no blog list shows it)' });
  });
  return out;
}

/** The file path of an entry's static page ("" for the home page, "about/", "ar/about/"). */
export function pathFor(cfg, entry, lang) {
  const pre = siteLangs(cfg).length > 1 && lang !== defaultLang(cfg) ? lang + '/' : '';
  return pre + (entry.route ? entry.route + '/' : '');
}

/* Linked saved sections count with their saved content (page.sections may hold { type:"block" } places). */
const secsOf = (cfg, page) => (page.sections || []).map(s => resolvePlacement(cfg, s)).filter(Boolean);
function firstText(cfg, page, lang) {
  for (const s of secsOf(cfg, page)) {
    if (!s || s.hidden || s.previewOnly) continue;
    for (const k of ['lede', 'text', 'body', 'intro', 'subtitle']) { const t = plainText(tx(s[k], lang)); if (t.length > 30) return t; }
    if (Array.isArray(s.slides)) for (const sl of s.slides) { const t = sl && !sl.hidden && plainText(tx(sl.lede, lang)); if (t && t.length > 30) return t; }
  }
  return '';
}
function firstMedia(cfg, page) { // under "Only marked" an unmarked picture isn't the page's share picture either
  const ok = (id) => !!id && markAllows(cfg, (cfg.media || []).find((m) => m && m.id === id));
  for (const s of secsOf(cfg, page)) {
    if (!s || s.hidden || s.previewOnly) continue;
    if (ok(s.media)) return s.media;
    if (Array.isArray(s.slides)) { const sl = s.slides.find(x => x && !x.hidden && ok(x.media)); if (sl) return sl.media; }
  }
  return '';
}

/** Title, description, picture and addresses for one static page in one language. */
export function pageMeta(cfg, entry, lang) {
  const S = seoOf(cfg), base = siteUrl(cfg), o = S.pages[entry.id] || {}, brand = tx(cfg.site && cfg.site.brand, lang) || 'Site';
  const own = (entry.kind === 'post' ? tx(entry.post.title, lang) : tx(entry.page.title, lang)).trim();
  const title = entry.isHome ? (own && own.toLowerCase() !== 'home' && own !== 'الرئيسية' ? brand + ' · ' + own : brand) : (own ? own + ' · ' + brand : brand);
  const auto = entry.kind === 'post' ? plainText(tx(entry.post.excerpt, lang)) || plainText(tx(entry.post.body, lang)) : firstText(cfg, entry.page, lang);
  const description = clip(tx(o.description, lang) || (entry.isHome ? tx(S.description, lang) : '') || auto || tx(S.description, lang), 160);
  const imgId = o.image || (entry.kind === 'post' ? entry.post.cover : firstMedia(cfg, entry.page)) || S.image;
  const image = mediaAbs(cfg, imgId, base) || mediaAbs(cfg, S.image, base) || BRAND_LOGO_URL;
  const url = base + pathFor(cfg, entry, lang);
  const alternates = siteLangs(cfg).length > 1 ? siteLangs(cfg).map(l => ({ lang: l, url: base + pathFor(cfg, entry, l) })).concat([{ lang: 'x-default', url: base + pathFor(cfg, entry, defaultLang(cfg)) }]) : [];
  return { title, description, image, url, lang, dir: lang === 'ar' ? 'rtl' : 'ltr', alternates, noindex: !entry.include, type: entry.kind === 'post' ? 'article' : 'website', brand };
}

/** Structured data (schema.org) for one page: the business, the website and the page or blog post. */
export function jsonLd(cfg, entry, meta) {
  const base = siteUrl(cfg), S = seoOf(cfg), lang = meta.lang;
  const org = { '@type': 'Organization', '@id': base + '#org', name: meta.brand, url: base, logo: BRAND_LOGO_URL };
  const desc = tx(S.description, lang); if (desc) org.description = clip(desc, 300);
  const email = cfg.site && cfg.site.quoteEmail; if (email && /^[^\s@]+@[^\s@]+$/.test(email)) org.email = email;
  const places = branchPlaces(cfg, lang); if (places.length) org.location = places; // Site basics → Branches
  const site = { '@type': 'WebSite', '@id': base + '#site', url: base, name: meta.brand, publisher: { '@id': base + '#org' }, inLanguage: siteLangs(cfg) };
  const graph = [org, site];
  if (entry.kind === 'post') {
    const p = entry.post, d = String(p.publishAt || p.date || '').slice(0, 10);
    graph.push({ '@type': 'BlogPosting', '@id': meta.url + '#post', headline: tx(p.title, lang), description: meta.description, image: meta.image, url: meta.url, inLanguage: lang,
      ...(d && /^\d{4}-\d\d-\d\d$/.test(d) ? { datePublished: d } : {}), ...(p.author ? { author: { '@type': 'Person', name: tx(p.author, lang) } } : { author: { '@id': base + '#org' } }), publisher: { '@id': base + '#org' }, isPartOf: { '@id': base + '#site' } });
  } else {
    graph.push({ '@type': 'WebPage', '@id': meta.url + '#page', url: meta.url, name: meta.title, description: meta.description, inLanguage: lang, isPartOf: { '@id': base + '#site' }, primaryImageOfPage: { '@type': 'ImageObject', url: meta.image } });
  }
  return { '@context': 'https://schema.org', '@graph': graph };
}

/** The <head> lines for one static page. */
export function headTags(meta, ld) {
  const a = escAttr, out = [
    `<title>${a(meta.title)}</title>`,
    `<meta name="description" content="${a(meta.description)}">`,
    `<link rel="canonical" href="${a(meta.url)}">`,
    meta.noindex ? '<meta name="robots" content="noindex">' : '',
    ...meta.alternates.map(x => `<link rel="alternate" hreflang="${a(x.lang)}" href="${a(x.url)}">`),
    `<meta property="og:type" content="${meta.type}">`,
    `<meta property="og:site_name" content="${a(meta.brand)}">`,
    `<meta property="og:title" content="${a(meta.title)}">`,
    `<meta property="og:description" content="${a(meta.description)}">`,
    `<meta property="og:url" content="${a(meta.url)}">`,
    `<meta property="og:image" content="${a(meta.image)}">`,
    `<meta property="og:locale" content="${meta.lang === 'ar' ? 'ar_AR' : 'en_US'}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    `<script type="application/ld+json" id="page-ld">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`
  ];
  return out.filter(Boolean).join('\n');
}

/** sitemap.xml: included pages in every language, with links between the languages. */
export function sitemapXml(cfg, entries, lastmod) {
  const langs = siteLangs(cfg), base = siteUrl(cfg), day = String(lastmod || '').slice(0, 10);
  const rows = [];
  entries.filter(e => e.include).forEach(e => langs.forEach(l => {
    const alts = langs.length > 1 ? langs.map(x => `    <xhtml:link rel="alternate" hreflang="${x}" href="${escAttr(base + pathFor(cfg, e, x))}"/>`).join('\n') + '\n' : '';
    rows.push(`  <url>\n    <loc>${escAttr(base + pathFor(cfg, e, l))}</loc>\n${alts}${/^\d{4}-\d\d-\d\d$/.test(day) ? `    <lastmod>${day}</lastmod>\n` : ''}  </url>`);
  }));
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${rows.join('\n')}\n</urlset>\n`;
}
export function robotsTxt(cfg) { return `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl(cfg)}sitemap.xml\n`; }

/** Everything the pre-render step writes: one row per page and language. */
export function buildPlan(cfg, now = Date.now()) {
  cfg = applyServicesOff(cfg); // services hidden for now get no static page
  const S = seoOf(cfg), entries = seoPages(cfg, now), rows = [];
  if (S.prerender === false) return { on: false, entries, rows };
  entries.forEach(e => siteLangs(cfg).forEach(l => { const meta = pageMeta(cfg, e, l); rows.push({ id: e.id, route: e.route, lang: l, path: pathFor(cfg, e, l), include: e.include, meta, head: headTags(meta, jsonLd(cfg, e, meta)) }); }));
  return { on: true, entries, rows };
}

/**
 * Should the scheduled check rebuild the static pages?
 * deployed: the site-data.json now on the site ({ updated_at, built_at }) or null; liveAt: the live row's updated_at;
 * cfg: the live settings (for post Show from / Hide after times that passed since the last build).
 */
export function needsRebuild(deployed, liveAt, cfg, now = Date.now()) {
  if (!deployed || !deployed.built_at) return { yes: true, why: 'No static copy on the site yet' };
  if (liveAt && Date.parse(liveAt) !== Date.parse(deployed.updated_at || '')) return { yes: true, why: 'A newer Publish' };
  const built = Date.parse(deployed.built_at);
  const due = ((cfg && cfg.posts) || []).filter(p => p && p.published).flatMap(p => [p.publishAt, p.hideAt]).map(t => Date.parse(t || '')).filter(t => Number.isFinite(t) && t > built && t <= now);
  if (due.length) return { yes: true, why: 'A scheduled post appeared or came down' };
  const spots = spotPages(cfg).map(spotOf).filter(s => s.on && s.hide && s.mode !== 'before').flatMap(s => [s.from, s.to]).map(t => Date.parse(t || '')).filter(t => t > built && t <= now);
  if (spots.length) return { yes: true, why: 'A Spotlight page that keeps the site private started or ended' };
  return { yes: false, why: 'Up to date' };
}
