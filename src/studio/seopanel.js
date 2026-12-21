/* ================= STUDIO › SITE CARE › SEARCH AND SHARING =================
   The static pages built after every Publish (scripts/prerender.mjs): whether they are up to date, Update now, and
   what search engines and link previews (WhatsApp, LinkedIn, X…) show for the site and for each page.
   Settings: cfg.site.seo (seo.js). Changes here go live with Publish, then the next build. */
import { summary as pubSummary } from './pubtime';
import './care.css';
import { h, plain } from './core';
import { Store, requestRebuild } from './store';
import { card, fieldsFor, toast, openPanel } from './admin';
import { SEO_DEFAULTS, DEFAULT_SITE_URL, seoPages, pageMeta, siteUrl, siteLangs } from './seo';
import { REPO_URL } from '../config';

const ACTIONS_URL = REPO_URL + '/actions/workflows/pages.yml';
const API_RUNS = REPO_URL.replace('https://github.com/', 'https://api.github.com/repos/') + '/actions/workflows/pages.yml/runs?per_page=1&branch=main';
const when = t => { const d = Date.parse(t || ''); return isNaN(d) ? '' : new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); };
const ago = t => { const ms = Date.now() - Date.parse(t || ''); if (isNaN(ms)) return ''; const m = Math.round(ms / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' days ago'; };
const SV = { stamp: undefined, run: undefined, setup: undefined, open: {}, filter: 'all' };

async function loadStamp() {
  try { const r = await fetch(new URL('prerender.json', document.baseURI).href + '?t=' + Date.now(), { cache: 'no-store' }); SV.stamp = r.ok ? await r.json() : null; } catch { SV.stamp = null; }
}
async function loadRun() {
  try { const r = await fetch(API_RUNS, { headers: { Accept: 'application/vnd.github+json' } }); const d = r.ok ? await r.json() : null; SV.run = d && d.workflow_runs && d.workflow_runs[0] || null; } catch { SV.run = null; }
}
function seoObj(D) {
  D.site.seo = { ...SEO_DEFAULTS, ...(D.site.seo && typeof D.site.seo === 'object' ? D.site.seo : {}) };
  if (!D.site.seo.pages || typeof D.site.seo.pages !== 'object') D.site.seo.pages = {};
  return D.site.seo;
}

function statusCard() {
  const box = h('div', { class: 'seo-status' });
  const draw = () => {
    box.textContent = '';
    const st = SV.stamp, liveAt = Store.liveAt, run = SV.run;
    const lines = h('div', { class: 'seo-lines' });
    if (st === undefined) lines.append(h('p', { class: 'hint', text: 'Checking the site…' }));
    else if (!st) lines.append(h('p', {}, h('b', { text: 'No static pages on the site yet. ' }), 'They are built by the next deploy (after this change is merged, or after the next Publish).'));
    else {
      const same = !liveAt || Math.abs(Date.parse(st.updated_at) - liveAt) < 2000; // no Publish time known (offline copy): nothing to compare
      const n = (st.pages || []).length, inSearch = (st.pages || []).filter(p => p.include).length;
      lines.append(h('p', { class: 'seo-state ' + (same ? 'ok' : 'wait') }, h('i', { class: 'hc-dot lv-' + (same ? 'info' : 'warn') }),
        h('b', { text: same ? 'Up to date. ' : 'Waiting for the next build. ' }),
        same ? 'The static pages show the last Publish (' + when(st.updated_at) + ').' : 'They show the Publish of ' + when(st.updated_at) + '; your last Publish (' + when(new Date(liveAt).toISOString()) + ') is added by the next build, within 15 minutes, or press Update now.'));
      lines.append(h('p', { class: 'hint', text: `Last built ${ago(st.built_at)} (${when(st.built_at)}) from ${st.source === 'site copy' ? 'the copy on the site, because Supabase did not answer' : 'Supabase'}: ${st.prerender === false ? 'static pages are off' : n + ' page' + (n === 1 ? '' : 's') + ', ' + inSearch + ' in search'}${(st.errors || []).length ? ', ' + st.errors.length + ' skipped' : ''}. ${st.offline === false ? 'No content copy.' : 'Content copy kept.'}` }));
      (st.errors || []).slice(0, 5).forEach(e => lines.append(h('p', { class: 'hint', text: 'Skipped /' + e.path + ': ' + e.error })));
    }
    if (run) lines.append(h('p', { class: 'hint' }, 'Latest GitHub build: ', h('b', { text: run.status === 'completed' ? (run.conclusion === 'success' ? 'finished' : run.conclusion || 'finished') : run.status === 'in_progress' ? 'running now' : 'waiting to start' }), ' · ' + ago(run.created_at) + ' · ', h('a', { href: run.html_url, target: '_blank', rel: 'noopener', text: 'open' })));
    if (Store.rebuild) lines.append(h('p', { class: 'hint', text: 'After your last Publish (' + ago(new Date(Store.rebuild.at).toISOString()) + '): ' + (Store.rebuild.reply.ok ? 'a build was started.' : Store.rebuild.reply.code === 'setup' ? 'picked up by the 15-minute check.' : Store.rebuild.reply.message || 'no build started.') }));
    { const pt = pubSummary(Store.pubLog); if (pt.lines.length) lines.append(h('div', { class: 'hint' }, h('b', { text: 'How long Publish takes' }), ...pt.lines.map(t => h('p', { text: t })), h('p', { text: pt.advice }))); }
    const bar = h('div', { class: 'seo-bar' },
      h('button', { class: 'btn primary sm', type: 'button', text: 'Update now', onclick: async e => {
        const b = e.currentTarget; b.disabled = true; const r = await requestRebuild('run'); b.disabled = false;
        if (r.ok) { toast(r.message || 'Build started.'); setTimeout(() => { void loadRun().then(draw); }, 4000); }
        else if (r.code === 'setup') { SV.setup = false; draw(); toast('Instant updates need a one-time setup (below). Or start it on GitHub.'); }
        else toast(r.message || 'No build started.'); } }),
      h('button', { class: 'btn sm', type: 'button', text: 'Check again', onclick: async () => { SV.stamp = undefined; draw(); await Promise.all([loadStamp(), loadRun()]); draw(); } }),
      h('a', { class: 'btn sm', href: ACTIONS_URL, target: '_blank', rel: 'noopener', text: 'Builds on GitHub' }),
      st ? h('a', { class: 'btn sm', href: new URL('sitemap.xml', document.baseURI).href, target: '_blank', rel: 'noopener', text: 'Sitemap' }) : null);
    box.append(lines, bar);
    if (SV.setup === false) box.append(h('div', { class: 'seo-setup' },
      h('b', { text: 'One-time setup for instant updates (free, optional)' }),
      h('ol', {},
        h('li', {}, 'On GitHub: your picture → Settings → Developer settings → Fine-grained tokens → Generate new token. Repository access: only Dorma. Permissions: Actions → Read and write. Pick an expiry date and copy the token.'),
        h('li', {}, 'In Supabase: the Dorma project → Edge Functions → Secrets → Add new secret. Name: DORMA_GITHUB_TOKEN, value: the token.'),
        h('li', {}, 'Press Update now here. From then on every Publish starts a build straight away.')),
      h('p', { class: 'hint', text: 'Until then nothing is missing: the site checks for a new Publish every 15 minutes. Visitors always see the newest Publish right away anyway; the static pages are what search engines and link previews read.' }),
      h('a', { href: ACTIONS_URL, target: '_blank', rel: 'noopener', text: 'Or start a build by hand: open the workflow on GitHub and press "Run workflow".' })));
  };
  draw();
  if (SV.stamp === undefined) void Promise.all([loadStamp(), loadRun()]).then(draw);
  if (SV.setup === undefined && Store.mode === 'db') void requestRebuild('status').then(r => { SV.setup = r.ok ? !!r.configured : r.code === 'not_deployed' ? undefined : SV.setup; if (r.ok && !r.configured) draw(); });
  return card('Static pages', h('p', { class: 'adm-intro', text: 'After every Publish the site is also saved as ready-made pages: one per page, blog post and language, with a sitemap for search engines. They open fast, show their own title, text and picture when shared, and still work if the database is down. Visitors see each Publish immediately; the static copy follows within a few minutes.' }), box);
}

function settingsCard(D) {
  const S = seoObj(D);
  return card('Settings', fieldsFor(S, [
    ['prerender', 'toggle', 'Build static pages after every Publish (search engines, link previews, visitors without JavaScript)'],
    ['offline', 'toggle', 'Keep a copy of the content with the site (it opens with its real content when the database is slow or down)'],
    ['siteUrl', 'text', 'Site address (for search engines and shared links)', { placeholder: DEFAULT_SITE_URL, wide: true }],
  ], () => {}), h('p', { class: 'hint', text: 'Change the address only if the site moves, for example to its own domain. Changes here go live with Publish.' }),
    h('p', { class: 'hint' }, 'The site description and share picture are in ', h('button', { type: 'button', class: 'linkish', text: 'Pages and content → Site basics', onclick: () => openPanel('site') }), '.'));
}
/** Pages and content → Site basics: what a search result or a shared link shows for the whole site (cfg.site.seo). */
export function shareCard(D, more = null) {
  const S = seoObj(D);
  return card('Google and shared links', h('p', { class: 'adm-intro', style: 'margin:0', text: 'What a search result or a link shared on WhatsApp, LinkedIn or X shows, when a page has nothing of its own. Goes live with Publish.' }),
    fieldsFor(S, [
      ['description', 'area', 'Site description', { wide: true }],
      ['image', 'media', 'Share picture', { wide: true }]
    ], () => {}),
    more ? h('p', { class: 'hint', style: 'margin:0' }, 'Each page\'s own description and picture, and the static pages: ', h('button', { type: 'button', class: 'linkish', text: 'Site basics → Google and sharing', onclick: more }), '.') : null);
}

/* one page: in search or not, its own description and share picture, and how it looks in a search result */
function pageRow(D, e) {
  const S = seoObj(D), id = e.id, o = S.pages[id] ? S.pages[id] : { index: 'auto', description: '', image: '' };
  const keep = () => { S.pages[id] = o; };
  const lang = siteLangs(D)[0];
  const head = h('summary', {});
  const prev = h('div', { class: 'seo-snip' });
  const draw = () => {
    const list = seoPages(D), cur = list.find(x => x.id === id) || e, m = pageMeta(D, cur, lang);
    head.textContent = '';
    head.append(h('span', { class: 'seo-name', text: (cur.kind === 'post' ? 'Blog: ' : '') + (plain(cur.kind === 'post' ? cur.post.title : cur.page.title) || id) }),
      h('span', { class: 'seo-path mono', text: '/' + (cur.route ? cur.route + '/' : '') }),
      h('span', { class: 'seo-tag ' + (cur.include ? 'in' : 'out'), text: cur.include ? 'In search' : 'Not in search' }),
      h('span', { class: 'hint', text: cur.why }));
    prev.textContent = '';
    prev.append(h('img', { src: m.image, alt: '', loading: 'lazy', onerror: ev => { ev.target.style.visibility = 'hidden'; } }),
      h('div', {}, h('small', { class: 'mono', text: m.url }), h('b', { text: m.title }), h('span', { text: m.description || 'No text found on this page: add a description.' })));
  };
  const fields = fieldsFor(o, [
    ['index', 'select', 'Search engines', { options: e.kind === 'post' ? [['auto', 'Include (published post)'], ['no', 'Leave out']] : [['auto', 'Automatic: include when the menu or a button opens it'], ['yes', 'Always include'], ['no', 'Leave out']] }],
    ['description', 'area', 'Description (empty: the first paragraph of the page)', { wide: true }],
    ['image', 'media', 'Share picture (empty: the page\'s first picture)', { wide: true }]
  ], () => { keep(); draw(); });
  const d = h('details', { class: 'seo-page', ontoggle: () => { SV.open[id] = d.open; } }, head, h('div', { class: 'seo-body' }, prev, fields));
  d.open = !!SV.open[id];
  draw();
  return d;
}

function pagesCard(D) {
  const list = seoPages(D), out = h('div', { class: 'seo-pages' });
  const draw = () => {
    out.textContent = '';
    const shown = list.filter(e => SV.filter === 'all' || (SV.filter === 'in' ? e.include : !e.include));
    shown.forEach(e => out.append(pageRow(D, e)));
    if (!shown.length) out.append(h('p', { class: 'hint', text: 'Nothing here.' }));
  };
  const sel = h('select', { 'aria-label': 'Show', onchange: ev => { SV.filter = ev.target.value; draw(); } },
    ...[['all', 'All pages and posts (' + list.length + ')'], ['in', 'In search (' + list.filter(e => e.include).length + ')'], ['out', 'Not in search (' + list.filter(e => !e.include).length + ')']].map(([v, l]) => h('option', { value: v, text: l, selected: SV.filter === v })));
  draw();
  return card('Pages in search and sharing', h('p', { class: 'adm-intro' }, 'Each page and published blog post with what a search result or a shared link shows. Pages nothing on the site opens (old versions, for example) are left out of search automatically; they still get a static page. ',
    siteLangs(D).length > 1 ? 'Arabic pages are at ' + siteUrl(D) + 'ar/… with the same settings in Arabic. ' : '',
    'Client presentations and client sign-ins are never included. Page names are edited on each page, or in ', h('button', { type: 'button', class: 'linkish', text: 'Site map', onclick: () => openPanel('outline') }), '.'),
  h('div', { class: 'seo-bar' }, sel), out);
}

export function panelSeo(body) {
  const D = Store.draft;
  body.append(h('p', { class: 'adm-intro', text: 'How the site appears in Google and other search engines and when its links are shared, and the ready-made static pages built after every Publish.' }));
  body.append(statusCard(), settingsCard(D), pagesCard(D));
}
