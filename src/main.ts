import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './styles.css';
import { initLoader, finishLoader } from './loader';
import { Store, initStore, normalize, route, catchCampaignTag } from './studio/store';
import { bootEmbed, isEmbed } from './studio/embed';
import { setLang } from './studio/core';
import { siteParam, ownAddress } from './config';
import { tidyFreshUrl } from './studio/studiofresh';
import { Site } from './studio/site';
import { goPage } from './studio/pagechangesite';

gsap.registerPlugin(ScrollTrigger);

/* The address changed: draw its page, with the site's page change if it has one (Design → Motion → Page changes). */
const go = (): void => goPage({ cfg: Site.preview && Store.draft ? Store.draft : Store.live, now: Site.page, draw: route });

/* A pre-rendered page (scripts/prerender.mjs) lives at its own address (about/, ar/about/) and has <base href> pointing
   at the site's root, so "#…" links resolve to the root page. Follow them here without reloading: the address becomes
   the root one with its "#…", like everywhere else on the site. */
function staticPageLinks(): void {
  const root = document.documentElement;
  if (root.dataset.route == null) return;
  if (root.dataset.lang) setLang(root.dataset.lang); // ar/about/ opens in Arabic
  const base = new URL(document.baseURI);
  let path = location.pathname;
  document.addEventListener('click', (e) => {
    const a = (e.target as Element | null)?.closest?.('a[href^="#"]') as HTMLAnchorElement | null;
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank') return;
    if (location.pathname === base.pathname) return; // already on the root page: the browser handles "#…"
    e.preventDefault();
    history.pushState(null, '', base.pathname + a.getAttribute('href'));
    path = location.pathname; go();
  });
  // Back and forward between the pre-rendered address and the root one (same-address "#…" changes are hashchange's job).
  addEventListener('popstate', () => { if (location.pathname !== path) { path = location.pathname; go(); } });
}

async function boot(): Promise<void> {
  // Another site made in the studio (?site=…): never show Dorma's pre-rendered page underneath while it loads.
  if (siteParam() && !ownAddress()) { const app = document.getElementById('app'); if (app && document.documentElement.dataset.route != null) app.textContent = ''; }
  tidyFreshUrl(); // ?fresh=… from "Reload fresh" has done its job once the page loads
  initLoader();
  staticPageLinks();
  // Never leave visitors on the loader: after 6 s show the starter site and keep loading.
  const fallback = setTimeout(() => {
    if (!Store.live && document.documentElement.dataset.holding != null) { document.getElementById('loader')?.remove(); return; } // the Spotlight page is already underneath
    if (!Store.live) { Store.live = normalize(null); route(); finishLoader(Store.live); }
  }, 6000);
  try { await initStore(); } catch (e) { console.error('Could not load the site settings', e); Store.live = Store.live || normalize(null); }
  clearTimeout(fallback);
  if (location.hash !== '#admin') catchCampaignTag(); // ?c=<tag>: which campaign link brought this visitor (campaigntags.js)
  addEventListener('hashchange', go);
  route();
  finishLoader(Store.live);
}

/* The pre-render step opens the built site in a browser with the published settings and asks for each page in turn. */
async function bootPrerender(cfg: unknown): Promise<void> {
  document.getElementById('loader')?.remove();
  const [{ renderSite }, { hiddenBy }] = await Promise.all([import('./studio/site'), import('./studio/spotlight')]);
  Store.live = normalize(cfg);
  const w = window as unknown as Record<string, unknown>;
  w.__dormaRender = (id: string, lang: string) => { setLang(lang); renderSite(Store.live, (hiddenBy(Store.live) || { id }).id); };
  w.__dormaReady = true;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const PRERENDER = (window as any).__DORMA_PRERENDER__;
// The studio's live preview window loads this page in a frame and sends it the draft.
if (PRERENDER) void bootPrerender(PRERENDER.config); else if (isEmbed()) bootEmbed(); else void boot();
