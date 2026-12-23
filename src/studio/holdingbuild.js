/* The static files while the Coming soon page is on (scripts/prerender.mjs). Apart from holding.js because data.js needs
   that one and seo.js needs data.js. Pure: tests/holding.test.ts. */
import { seoPages, pathFor, siteLangs, siteUrl, headTags, clip, tx, sitemapXml, BRAND_LOGO_URL } from './seo';
import { holdingOf } from './holding';

/** The static files while the page is on: the same page at every address the site has, kept out of search engines. */
export function holdingPlan(cfg, now = Date.now()) {
  const H = holdingOf(cfg), base = siteUrl(cfg), found = seoPages(cfg, now);
  const entries = found.some((e) => e.route === '') ? found : [{ id: 'home', route: '' }, ...found];
  const rows = entries.flatMap((e) => siteLangs(cfg).map((lang) => {
    const brand = tx(cfg.site && cfg.site.brand, lang) || 'Site', title = brand + ' · ' + tx(H.title, lang), path = pathFor(cfg, e, lang);
    const meta = { title, description: clip(tx(H.text, lang)), image: BRAND_LOGO_URL, url: base + pathFor(cfg, { route: '' }, lang), lang, dir: lang === 'ar' ? 'rtl' : 'ltr', alternates: [], noindex: true, type: 'website', brand };
    return { id: 'holding', route: e.route, lang, path, include: false, meta, head: headTags(meta, { '@context': 'https://schema.org', '@type': 'WebSite', name: brand, url: base }) };
  }));
  return { on: true, entries: [], rows };
}
/** An empty site map, so an older one is not left in place. */
export const holdingSitemap = (cfg) => sitemapXml(cfg, [], '');
export const holdingRobots = () => 'User-agent: *\nAllow: /\n';
