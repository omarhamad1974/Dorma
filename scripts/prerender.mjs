/* ================= PRE-RENDER THE STATIC PAGES =================
   Runs after "npm run build" in .github/workflows/pages.yml (after every merge, every Publish and when a scheduled
   blog post's time comes). It takes the published site (Supabase, or the copy already on the site if Supabase is
   down), opens the built site in a headless browser, and saves each page as ready-made HTML:

     dist/index.html               home page          dist/about/index.html      a page
     dist/post/<slug>/index.html   a blog post        dist/ar/…                  the Arabic version (both languages)
     dist/sitemap.xml, robots.txt  for search engines dist/site-data.json        the content copy visitors fall back on
     dist/prerender.json           what was built and when (studio → Site care → Search and sharing)

   Every page still loads the normal site script, which takes over as before (modals, flows, carousels, the news
   schedule, the language switch). Client presentations (#for/…) and client sign-ins (#client) are never built.

   While a Spotlight page keeps the site private (src/studio/spotlight.js) every address gets that page instead, kept out of
   search, and site-data.json holds only what that page needs.

   Safe: everything is written to a separate folder first and copied into dist/ only when the whole run worked. If
   anything fails, dist/ is left exactly as the normal build made it. A page that fails is tried a second time.
   PRERENDER_STRICT=1 (pages.yml): one page still failing fails the run, the workflow does not deploy, and the
   last good version stays on the site.

   Run: npx vite-node scripts/prerender.mjs   (needs the playwright package and its Chromium)
   Local test with a saved settings file: PRERENDER_DATA=live.json npx vite-node scripts/prerender.mjs
   Another site (scripts/sites.mjs, deliver.yml): PRERENDER_SITE=<id> takes that site's live copy instead of Dorma's.
   Client hosting (.github/workflows/deliver.yml): PRERENDER_SITE_URL=https://client.com/ uses that address in every
   canonical link, share link, the sitemap and robots.txt instead of the one in Site care → Search and sharing. */
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, writeFileSync, existsSync, rmSync, cpSync, statSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fromSupabase, fromSite } from './livedata.mjs';
import { withoutTest } from '../src/studio/testpage.js';
import { hiddenBy, spotCopy, moveHolding } from '../src/studio/spotlight.js';
import { spotPlan, spotSitemap, spotRobots } from '../src/studio/spotbuild.js';
import { buildPlan, sitemapXml, robotsTxt, seoOf, withSiteUrl } from '../src/studio/seo.js';

const DIST = process.env.DIST || 'dist';
const SETTLE = +(process.env.PRERENDER_SETTLE || 1400); // ms for a page's entrance to finish
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.webm': 'video/webm', '.pdf': 'application/pdf' };

function serve(dir) {
  return new Promise((ok) => {
    const srv = createServer((req, res) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (p.endsWith('/')) p += 'index.html';
      const f = join(dir, p);
      if (!f.startsWith(join(dir)) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': TYPES[extname(f).toLowerCase()] || 'application/octet-stream' });
      res.end(readFileSync(f));
    });
    srv.listen(0, '127.0.0.1', () => ok(srv));
  });
}

/* In the page: the rendered site, with the inline styles entrance animations leave halfway removed. */
function capture() {
  const app = document.getElementById('app').cloneNode(true);
  app.querySelectorAll('.studio-pill, .toast, script').forEach((n) => n.remove());
  app.querySelectorAll('[style]').forEach((el) => {
    ['opacity', 'visibility', 'transform', 'translate', 'rotate', 'scale', 'filter', 'will-change'].forEach((k) => el.style.removeProperty(k));
    if (!el.getAttribute('style').trim()) el.removeAttribute('style');
  });
  app.querySelectorAll('video').forEach((v) => { v.removeAttribute('src'); v.setAttribute('preload', 'none'); });
  const head = [...document.head.querySelectorAll('style, link[rel="stylesheet"], script[type="application/ld+json"]:not(#page-ld)')].map((n) => n.outerHTML);
  const root = document.documentElement;
  return { app: app.innerHTML, head, html: { style: root.getAttribute('style') || '', class: root.className || '', theme: root.dataset.theme || '', mode: root.dataset.mode || '' }, body: { style: document.body.getAttribute('style') || '', class: document.body.className || '' } };
}

const attr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function compose(tpl, row, got, origin, defaultLangPrefixed, paths, hold) {
  const depth = row.path.split('/').filter(Boolean).length;
  const fix = (s) => s.split(origin + '/').join('').split(origin).join('');
  let out = tpl;
  const htmlAttrs = [`lang="${row.lang}"`, `dir="${row.meta.dir}"`, `data-route="${attr(row.route)}"`, defaultLangPrefixed ? `data-lang="${row.lang}"` : '', 'data-prerendered=""', hold ? 'data-holding=""' : '',
    got.html.style ? `style="${attr(got.html.style)}"` : '', got.html.class ? `class="${attr(got.html.class)}"` : '', got.html.theme ? `data-theme="${attr(got.html.theme)}"` : '', got.html.mode ? `data-mode="${attr(got.html.mode)}"` : ''].filter(Boolean).join(' ');
  const need = (re, what) => { if (!re.test(out)) throw new Error('index.html has no ' + what); };
  need(/<html[^>]*>/, '<html>'); need(/<meta charset="utf-8">/, 'charset'); need(/<div id="app"><\/div>/, '#app'); need(/<\/head>/, '</head>');
  out = out.replace(/<html[^>]*>/, `<html ${htmlAttrs}>`);
  out = out.replace('<meta charset="utf-8">', '<meta charset="utf-8">' + (depth ? `\n<base href="${'../'.repeat(depth)}">` : ''));
  out = out.replace(/<title>[\s\S]*?<\/title>\n?/, '').replace(/<meta name="description"[^>]*>\n?/, '');
  const extra = got.head.map(fix).filter((x) => !tpl.includes(x));
  out = out.replace('</head>', `${row.head}\n${extra.join('\n')}\n<noscript><style>#loader{display:none!important}</style></noscript>\n</head>`);
  if (got.body.style || got.body.class) out = out.replace(/<body([^>]*)>/, `<body$1${got.body.class ? ` class="${attr(got.body.class)}"` : ''}${got.body.style ? ` style="${attr(got.body.style)}"` : ''}>`);
  // "#about" links point at the static pages, so search engines (and visitors without JavaScript) can follow them.
  // The site script replaces this markup on load and its links work with "#…" as before.
  const app = fix(got.app).replace(/href="#([^"]*)"/g, (m, id) => { let k = id; try { k = decodeURIComponent(id); } catch { /* keep */ } return paths.has(k) ? `href="${paths.get(k) || './'}"` : m; });
  out = out.replace('<div id="app"></div>', () => `<div id="app">${app}</div>`);
  return out;
}

async function main() {
  const t0 = Date.now();
  if (!existsSync(join(DIST, 'index.html'))) throw new Error(DIST + '/index.html is missing: run npm run build first');
  let data, source = 'supabase';
  try { data = await fromSupabase(); } catch (e) {
    console.warn('Supabase did not answer (' + e.message + '). Using the copy on the site.');
    data = await fromSite(); source = 'site copy';
    if (!data) throw new Error('No published content: Supabase and the site copy are both unreachable');
  }
  // PRERENDER_DEFAULT_URL (scripts/sites.mjs): a site's own address, used when its Search and sharing has none of its own
  data.config = withSiteUrl(data.config, process.env.PRERENDER_SITE_URL || (seoOf(data.config).siteUrl ? '' : process.env.PRERENDER_DEFAULT_URL || ''));
  data.config = moveHolding(structuredClone(data.config)); // published before Spotlight pages
  const spot = hiddenBy(data.config), hold = !!spot, cfg = hold ? spotCopy(data.config, spot) : withoutTest(data.config), S = seoOf(cfg), built_at = new Date().toISOString();
  const plan = hold ? spotPlan(data.config, spot) : buildPlan(cfg);
  const stage = join(tmpdir(), 'dorma-prerender-' + process.pid);
  rmSync(stage, { recursive: true, force: true }); mkdirSync(stage, { recursive: true });
  const write = (p, s) => { const f = join(stage, p); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, s); };
  const manifest = { built_at, updated_at: data.updated_at, source, prerender: plan.on, holding: hold, offline: S.offline !== false, pages: [], errors: [] };

  if (S.offline !== false || hold) write('site-data.json', JSON.stringify({ updated_at: data.updated_at, built_at, ...(hold ? { holding: true } : {}), config: cfg }));

  if (plan.on) {
    const tpl = readFileSync(join(DIST, 'index.html'), 'utf8');
    const { chromium } = await import('playwright');
    const srv = await serve(DIST), origin = `http://127.0.0.1:${srv.address().port}`;
    const browser = await chromium.launch();
    try {
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
      await ctx.addInitScript((c) => { window.__DORMA_PRERENDER__ = { config: c }; }, cfg);
      const page = await ctx.newPage();
      const errs = [];
      page.on('pageerror', (e) => errs.push(String(e.message || e)));
      // Nothing outside the site is needed to lay a page out; skipping it keeps the build quick and offline-safe.
      await page.route('**/*', (r) => { const u = r.request().url(); return u.startsWith(origin) || u.startsWith('data:') ? r.continue() : r.abort(); });
      await page.goto(origin + '/', { waitUntil: 'load' });
      await page.waitForFunction(() => window.__dormaReady === true, null, { timeout: 30000 });
      const multi = (cfg.site && cfg.site.languages) === 'both';
      for (const row of plan.rows) {
        for (let attempt = 1; attempt <= 2; attempt++) try {
          errs.length = 0;
          await page.evaluate(([id, lang]) => window.__dormaRender(id, lang), [row.route, row.lang]);
          await page.waitForTimeout(SETTLE);
          const got = await page.evaluate(capture);
          if (!got.app || got.app.length < 200) throw new Error('the page came out empty' + (errs.length ? ': ' + errs[0] : ''));
          const prefixed = multi && row.path.startsWith(row.lang + '/');
          const paths = new Map(plan.rows.filter((r) => r.lang === row.lang).map((r) => [r.route, r.path]));
          paths.set((cfg.site && cfg.site.homePage) || 'home', paths.get(''));
          write(row.path + 'index.html', compose(tpl, row, got, origin, prefixed, paths, hold));
          manifest.pages.push({ path: row.path, id: row.id, lang: row.lang, include: row.include, title: row.meta.title, bytes: got.app.length });
          console.log('✓ /' + row.path + (row.include ? '' : '  (not in search)'));
          break;
        } catch (e) {
          if (attempt === 1) { console.warn('… /' + row.path + ': trying again (' + (e.message || e) + ')'); continue; }
          manifest.errors.push({ path: row.path, error: String(e.message || e).slice(0, 300) });
          console.warn('✗ /' + row.path + ': ' + (e.message || e));
        }
      }
    } finally { await browser.close(); srv.close(); }
    const strict = process.env.PRERENDER_STRICT === '1';
    if (!manifest.pages.length || manifest.errors.length > (strict ? 0 : manifest.pages.length)) throw new Error('Too many pages failed: ' + JSON.stringify(manifest.errors.slice(0, 3)));
    write('sitemap.xml', hold ? spotSitemap(cfg) : sitemapXml(cfg, plan.entries, data.updated_at));
    write('robots.txt', hold ? spotRobots() : robotsTxt(cfg));
  }
  manifest.seconds = Math.round((Date.now() - t0) / 1000);
  write('prerender.json', JSON.stringify(manifest, null, 1));
  cpSync(stage, DIST, { recursive: true }); // only now does dist/ change
  rmSync(stage, { recursive: true, force: true });
  console.log(`Pre-rendered ${manifest.pages.length} page(s) from ${source} (published ${data.updated_at}) in ${manifest.seconds}s, ${manifest.errors.length} skipped.`);
}

main().catch((e) => { console.error('::warning::Static pages were not built: ' + (e && e.message || e)); process.exit(1); });
