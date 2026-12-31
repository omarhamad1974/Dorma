/* ================= THE TEST PAGE (rules) =================
   One page of the draft (`tryout: true`) for trying a new section or carousel full screen before it goes on a real page.
   Visitors never get it: it is left out of the public site, the menu, the static pages, search engines, the checks and the
   list of changes, even after Publish. It wears the look of the home page, so a trial looks as it will on the site.
   The bar on it (Edit, Put it on a page, Save for later, Throw it away) is testpagebar.js. No DOM. */

export const TEST_ID = 'test-page';
/** Is this the Test page? */
export const isTest = (p) => !!p && typeof p === 'object' && p.tryout === true;
/** The settings as visitors, checks and searches should see them: without the Test page. */
export function withoutTest(cfg) {
  return cfg && Array.isArray(cfg.pages) && cfg.pages.some(isTest) ? { ...cfg, pages: cfg.pages.filter((p) => !isTest(p)) } : cfg;
}
/* What gives a page its look; the Test page takes them from the home page. */
const LOOK = ['pageTheme', 'skin', 'deco', 'backdrop', 'rhythm', 'motionLevel', 'text', 'header'];
const copy = (v) => JSON.parse(JSON.stringify(v));

/** The Test page of this draft, made when it isn't there yet, in the home page's look. */
export function testPage(cfg) {
  cfg.pages = Array.isArray(cfg.pages) ? cfg.pages : [];
  let p = cfg.pages.find(isTest);
  if (!p) {
    let id = TEST_ID, n = 2; while (cfg.pages.some((x) => x && x.id === id)) id = TEST_ID + '-' + n++;
    p = { id, tryout: true, title: { en: 'Test page', ar: 'صفحة التجربة' }, nav: false, layout: 'cinematic', hideCrumbs: true, sections: [] };
    cfg.pages.push(p);
  }
  const home = cfg.pages.find((x) => x && x.id === (cfg.site || {}).homePage && !isTest(x));
  if (home) LOOK.forEach((k) => { if (home[k] === undefined) delete p[k]; else p[k] = copy(home[k]); });
  p.sections = Array.isArray(p.sections) ? p.sections : [];
  return p;
}
/** Puts one section (or several) at the top of the Test page. Returns { page, section } (the first one). */
export function tryOn(cfg, what) {
  const p = testPage(cfg), first = Array.isArray(what) ? what[0] : what;
  p.sections.unshift(...(Array.isArray(what) ? what : [what])); return { page: p, section: first };
}
/** Where on a page a trial can go: [[place, words]]. place = "top", "end" or "after:<section id>". */
export function placesOn(page, nameOf) {
  const list = (page && page.sections) || [];
  return [['end', 'At the end'], ['top', 'At the top'], ...list.slice(0, -1).map((s) => ['after:' + s.id, 'After “' + nameOf(s) + '”'])];
}
/** Moves a trial from the Test page to a real page. Returns true when it moved. */
export function putOnPage(cfg, secId, pageId, place = 'end') {
  const from = (cfg.pages || []).find(isTest), to = (cfg.pages || []).find((p) => p && p.id === pageId && !isTest(p)); if (!from || !to) return false;
  const i = from.sections.findIndex((s) => s && s.id === secId); if (i < 0) return false;
  to.sections = Array.isArray(to.sections) ? to.sections : [];
  const after = place.startsWith('after:') ? to.sections.findIndex((s) => s && s.id === place.slice(6)) : -1;
  const [s] = from.sections.splice(i, 1);
  to.sections.splice(place === 'top' ? 0 : after >= 0 ? after + 1 : to.sections.length, 0, s);
  return true;
}
/** Takes a trial off the Test page. Returns it, or null. */
export function throwAway(cfg, secId) {
  const p = (cfg.pages || []).find(isTest), i = p ? p.sections.findIndex((s) => s && s.id === secId) : -1;
  return i < 0 ? null : p.sections.splice(i, 1)[0];
}
