/* ================= EVERY SITE ITS OWN ADDRESS =================
   Runs in .github/workflows/pages.yml after "npm run build" and BEFORE Dorma's own pre-render (it copies the plain
   build). For every published site of Site care → Sites and kits it makes

     dist/site/<id>/              a full copy of the site that opens that site (window.__DORMA_SITE__ in its index.html)
     dist/site/<id>/about/ …      its static pages, sitemap.xml and content copy (scripts/prerender.mjs, run for that site)
     dist/dorma-x/                the short address of Dorma X (dormax.js): a page that opens its studio, nothing else
     dist/sites.json              which sites were built and from which Publish (the 15-minute check and the studio read it)

   So <Dorma address>/site/al-noor-clinic/ is the site's own address, with its own canonical links and sitemap.
   A site whose Search and sharing → Site address is set (its own domain, through Client hosting) uses that address
   in its links instead. If a site's static pages fail, its copy still works (the content loads from Supabase).

   Run: npx vite-node scripts/sites.mjs   (the static pages need the playwright package and its Chromium)
   Local test: SITES_DATA=sites.json (a list of { id, published_at, config }) npx vite-node scripts/sites.mjs */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { publishedSites, SITE_URL } from './livedata.mjs';
import { siteMarker, siteOwnUrl } from '../src/studio/sitekits.js';
import { SYSTEM_ID, SYSTEM_NAME, doorPage } from '../src/studio/dormax.js';

const DIST = process.env.DIST || 'dist';
const SKIP_PAGES = process.env.SITES_NO_PRERENDER === '1';

async function main() {
  if (!existsSync(join(DIST, 'index.html'))) throw new Error(DIST + '/index.html is missing: run npm run build first');
  mkdirSync(join(DIST, SYSTEM_ID), { recursive: true }); writeFileSync(join(DIST, SYSTEM_ID, 'index.html'), doorPage(SYSTEM_ID, SYSTEM_NAME)); // first, so it is there even when the sites can't be read
  const sites = await publishedSites();
  const out = join(DIST, 'site');
  rmSync(out, { recursive: true, force: true });
  const built = [];
  if (!sites.length) console.log('No other published sites.');
  const top = readdirSync(DIST).filter((f) => f !== 'site' && f !== 'sites.json' && f !== SYSTEM_ID);
  for (const s of sites) {
    const dir = join(out, s.id), url = siteOwnUrl(SITE_URL, s.id);
    mkdirSync(dir, { recursive: true });
    for (const f of top) cpSync(join(DIST, f), join(dir, f), { recursive: true });
    const idx = join(dir, 'index.html');
    writeFileSync(idx, siteMarker(readFileSync(idx, 'utf8'), s.id));
    let pages = false;
    if (!SKIP_PAGES) {
      const r = spawnSync('npx', ['vite-node', 'scripts/prerender.mjs'], { stdio: 'inherit', env: { ...process.env, DIST: dir, PRERENDER_SITE: s.id, SITE_URL: url, PRERENDER_SITE_URL: '', PRERENDER_DEFAULT_URL: url } });
      pages = r.status === 0;
      if (!pages) console.warn('::warning::Static pages for ' + s.id + ' were not built; its address still works.');
    }
    built.push({ id: s.id, published_at: s.published_at, url, pages });
    console.log('✓ ' + url + (pages ? ' (with static pages)' : ''));
  }
  writeFileSync(join(DIST, 'sites.json'), JSON.stringify({ built_at: new Date().toISOString(), sites: built }, null, 1));
}

main().catch((e) => { console.error('::warning::The other sites were not built this time: ' + (e && e.message || e)); process.exit(1); });
