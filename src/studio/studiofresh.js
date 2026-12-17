/* ================= STUDIO › RELOAD FRESH, OPEN THE LIVE SITE FRESH, "A NEWER STUDIO IS OUT" =================
   - reloadFresh: saves what is waiting, then loads the studio again straight from the server (an address the
     browser has not kept, so it cannot hand back an older copy of the studio's files).
   - openLiveFresh: the public site the same way, in a new tab, so you see what visitors get.
   - watchStudioVersion: version.json (written by every build, vite.config.ts) names the studio on the server;
     when it is newer than the one this window runs, the studio shows "A newer studio is ready: Reload".
   - staticCopyLag: is the copy of the content that ships with the site (site-data.json, rebuilt after a Publish)
     older than the live site? Then visitors on a slow connection may see the older version for a while. */
import { Store, saveDraft, saveSocial, Social } from './store';
import { studioOutdated, freshUrl, lagOf } from './draftsync';
export { freshUrl, lagOf };

const RUNNING = typeof __BUILD_ID__ === 'string' ? __BUILD_ID__ : 'dev';
const FRESH = 'fresh';

/** Takes ?fresh=… away again once the page has loaded (keeps the address tidy and shareable). */
export function tidyFreshUrl() {
  try {
    const u = new URL(location.href);
    if (!u.searchParams.has(FRESH)) return;
    u.searchParams.delete(FRESH);
    history.replaceState(history.state, '', u.pathname + u.search + u.hash);
  } catch { /* the address stays as it is */ }
}

/** Save what is waiting, empty any stored copies the browser keeps for this site, and load the studio again. */
export async function reloadFresh() {
  try { if (Store.status === 'pending' || Store.queued) await saveDraft(); } catch { /* reload anyway */ }
  try { if (Social.status === 'pending') await saveSocial(); } catch { /* reload anyway */ }
  try { if (typeof caches !== 'undefined') { const keys = await caches.keys(); await Promise.all(keys.map((k) => caches.delete(k))); } } catch { /* no stored copies */ }
  location.replace(freshUrl(location.href));
}

/** The public site, fresh, in a new tab (the page the studio shows, else the home page). */
export function openLiveFresh(page = '') {
  const u = new URL(freshUrl(location.href));
  u.hash = page ? '#' + page : '';
  if (Store.siteId) u.searchParams.set('site', Store.siteId);
  window.open(u.href, '_blank', 'noopener');
}

/** What version.json on the server says, or null (no file: a dev server, or offline). */
async function serverBuild() {
  try {
    const r = await fetch(new URL('version.json', document.baseURI).href + '?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) return null;
    const d = await r.json();
    return d && typeof d.build === 'string' ? d.build : null;
  } catch { return null; }
}
let watching = false;
/** Checks now, when the tab comes back, and every 5 minutes; calls onNewer once when a newer studio is on the server. */
export function watchStudioVersion(onNewer) {
  if (watching || RUNNING === 'dev') return; watching = true;
  let told = false;
  const check = async () => {
    if (told || document.visibilityState !== 'visible') return;
    const b = await serverBuild();
    if (studioOutdated(RUNNING, b)) { told = true; onNewer(); }
  };
  void check();
  document.addEventListener('visibilitychange', () => { void check(); });
  setInterval(() => { void check(); }, 5 * 60 * 1000);
}

/** null when fine or unknown; else { copy, live } times in words: the copy shipped with the site is older than the live site. */
export async function staticCopyLag() {
  if (Store.mode !== 'db' || Store.siteId) return null;
  try {
    const r = await fetch(new URL('prerender.json', document.baseURI).href + '?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) return null;
    const d = await r.json();
    return lagOf(d && d.updated_at, Store.liveAt);
  } catch { return null; }
}
