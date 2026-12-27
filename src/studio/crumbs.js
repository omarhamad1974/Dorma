/* ================= BREADCRUMBS =================
   A small "Home › Page" trail at the top of every page, and "Home › Page › Modal" at the top of every modal.
   Studio: Pages and content → Site basics → Breadcrumbs (cfg.site.crumbs) switches them on or off for the whole site;
   Pages → a page → "Hide the breadcrumbs on this page" (page.hideCrumbs) and "Parent page in the breadcrumbs"
   (page.parent, e.g. Home › Services › Printing); Modals → a modal → "Hide the breadcrumbs in this modal" (modal.hideCrumbs).
   The trail is pure data (crumbTrail) so it can be tested; crumbsNav draws it. Arabic: the page is right to left and the
   separator is mirrored in CSS. */

export const CRUMB_DEFAULTS = { show: true, inModals: true, onHome: false, current: true, homeLabel: '', sep: 'chevron' };
export const CRUMB_SEPS = [['chevron', 'Chevron  ›'], ['slash', 'Slash  /'], ['dot', 'Dot  ·'], ['arrow', 'Arrow  →']];
const txt = (v) => (typeof v === 'string' ? v : v && typeof v === 'object' ? String(v.en || v.ar || '') : v == null ? '' : String(v));
export const crumbSettings = (cfg) => ({ ...CRUMB_DEFAULTS, ...(((cfg && cfg.site) || {}).crumbs || {}) });

/**
 * The trail for a page (or for a modal open over that page).
 * Returns [] when breadcrumbs are off there; otherwise [{ label, page }...] ending with the current page (or modal),
 * which has current:true. A page's own parent chain is followed (page.parent), stopping at the home page or a loop.
 * Blog posts sit under the news page (opts.blogHome).
 * @param {any} cfg @param {any} page @param {{modal?:any, blogHome?:string, homeWord?:string}} [opts]
 * @returns {Array<{label:string, page?:string, modal?:string, current?:boolean}>}
 */
export function crumbTrail(cfg, page, { modal = null, blogHome = '', homeWord = 'Home' } = {}) {
  const S = crumbSettings(cfg), pages = (cfg && cfg.pages) || [];
  if (!S.show || !page || (cfg && cfg.__proposal)) return [];
  if (/^_(blk|ad)\//.test(page.id || '')) return []; // the studio's preview of a single saved section
  if (modal ? S.inModals === false || modal.hideCrumbs : page.hideCrumbs) return [];
  const homeId = (cfg.site && cfg.site.homePage) || (pages[0] && pages[0].id) || 'home';
  const byId = (id) => pages.find((p) => p && p.id === id);
  const name = (p) => txt(p.title) || p.id;
  // the chain of pages above this one, nearest last
  const chain = [], seen = new Set([homeId]);
  if (page.id !== homeId) {
    seen.add(page.id);
    let up = page.isPost || page.id === 'post-missing' ? byId(blogHome) : byId(page.parent);
    while (up && !seen.has(up.id) && chain.length < 6) { seen.add(up.id); chain.unshift(up); up = byId(up.parent); }
  }
  /** @type {Array<{label:string, page?:string, modal?:string, current?:boolean}>} */
  const out = [{ label: txt(S.homeLabel) || homeWord, page: homeId }];
  chain.forEach((p) => out.push({ label: name(p), page: p.id }));
  if (page.id !== homeId) out.push({ label: name(page), page: page.id });
  if (modal) {
    const m = txt(modal.title) || txt(modal.kicker) || txt(modal.name) || '';
    if (m) out.push({ label: m, modal: modal.id });
  } else if (out.length === 1 && !S.onHome) return []; // the home page itself: only when asked for
  if (S.current === false && out.length > 1) out.pop(); // "Show the current page's name at the end" off
  else out[out.length - 1].current = true;
  return out;
}
export const SEP_CHAR = { chevron: '›', slash: '/', dot: '·', arrow: '→' };
