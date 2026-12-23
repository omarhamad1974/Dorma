/* The static files while a Spotlight page keeps the site private (scripts/prerender.mjs). Apart from spotlight.js because
   data.js needs that one and seo.js needs data.js. Pure: tests/spotlight.test.ts. */
import { seoPages, pathFor, siteLangs, siteUrl, headTags, clip, tx, sitemapXml, BRAND_LOGO_URL } from './seo';
import { coverIn } from './spotlight';

/** The same page at every address the site has, kept out of search engines. */
export function spotPlan(cfg, page, now = Date.now()) {
  const cover = coverIn(page) || {}, base = siteUrl(cfg), found = seoPages(cfg, now);
  const entries = found.some((e) => e.route === '') ? found : [{ id: 'home', route: '' }, ...found];
  const rows = entries.flatMap((e) => siteLangs(cfg).map((lang) => {
    const brand = tx(cfg.site && cfg.site.brand, lang) || 'Site', title = brand + ' · ' + tx(page.title, lang), path = pathFor(cfg, e, lang);
    const meta = { title, description: clip(tx(cover.text, lang)), image: BRAND_LOGO_URL, url: base + pathFor(cfg, { route: '' }, lang), lang, dir: lang === 'ar' ? 'rtl' : 'ltr', alternates: [], noindex: true, type: 'website', brand };
    return { id: 'spotlight', route: e.route, lang, path, include: false, meta, head: headTags(meta, { '@context': 'https://schema.org', '@type': 'WebSite', name: brand, url: base }) };
  }));
  return { on: true, entries: [], rows };
}
/** An empty site map, so an older one is not left in place. */
export const spotSitemap = (cfg) => sitemapXml(cfg, [], '');
export const spotRobots = () => 'User-agent: *\nAllow: /\n';
