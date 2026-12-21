/* ================= PAGE BANNER =================
   A shorter band at the top of a page instead of the full hero: a picture or a plain colour, a title, an optional
   subtitle and button, its own height. It is a section ("pageBanner"; the older "banner" type is the Wide banner picture strip), so it can be added from the ＋ gallery like any other,
   and Pages → a page → "Top of the page" switches between Hero, Banner and nothing: the one not used is hidden, not
   deleted, so switching back brings its words and picture back. No imports: tested in tests/banner.test.ts. */

export const BANNER_HEIGHTS = [['s', 'Small (about 280 px)'], ['m', 'Medium (about 400 px)'], ['l', 'Large (about 560 px)']];
export const BANNER_PX = { s: 280, m: 400, l: 560 };
export const bannerBlank = () => ({ eyebrow: '', title: 'Page title', lede: '', button: { label: '', action: { type: 'none', target: '' } },
  media: '', bg: '', fg: '', shade: 0.45, height: 'm', heightPx: '', align: 'start' });

const HERO = new Set(['hero', 'heroCarousel', 'forCover']);
/** What the top of a page is now: "hero", "banner" or "none" (the first section visitors see). */
export function topKind(page) {
  const s = ((page && page.sections) || []).find((x) => x && !x.hidden);
  return !s ? 'none' : HERO.has(s.type) ? 'hero' : s.type === 'pageBanner' ? 'banner' : 'none';
}
/** The banner's height in px: its exact height when set, else its size. */
export function bannerHeight(sec) {
  const n = +((sec && sec.heightPx) ?? '');
  if (sec && sec.heightPx !== '' && sec.heightPx != null && Number.isFinite(n) && n > 0) return Math.max(160, Math.min(1000, Math.round(n)));
  return BANNER_PX[(sec && sec.height) || 'm'] || BANNER_PX.m;
}
/** Hero carousel height choices: empty = full screen as before. */
export const CAROUSEL_HEIGHTS = [['', 'Full screen (as before)'], ['xl', 'Tall (about 80% of the screen)'], ['l', 'Large (about 640 px)'], ['m', 'Medium (about 480 px)'], ['s', 'Small (about 360 px)']];
const CAROUSEL_PX = { l: 640, m: 480, s: 360 };
/** The hero carousel's height as a CSS value, or "" to keep full screen. Never taller than the screen. */
export function carouselHeight(sec) {
  if (!sec) return '';
  const n = +(sec.heightPx ?? '');
  if (sec.heightPx !== '' && sec.heightPx != null && Number.isFinite(n) && n > 0) return 'min(' + Math.max(200, Math.min(1400, Math.round(n))) + 'px,100svh)';
  if (sec.height === 'xl') return 'min(80svh,900px)';
  return CAROUSEL_PX[sec.height] ? 'min(' + CAROUSEL_PX[sec.height] + 'px,100svh)' : '';
}
/** Is a colour light (so text and the header over it should be dark)? */
export function isLight(hex) {
  if (typeof hex !== 'string' || !/^#[\da-f]{6}$/i.test(hex)) return false;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.6;
}
const words = (s) => {
  if (!s) return {};
  if (s.type === 'heroCarousel') { const sl = (s.slides || []).find((x) => x && !x.hidden) || {}; return { eyebrow: sl.eyebrow, title: sl.title, lede: sl.lede, media: sl.media || s.defaultMedia }; }
  return { eyebrow: s.eyebrow, title: s.title, lede: s.lede, media: s.media, button: s.button };
};
const has = (v) => v != null && v !== '' && !(typeof v === 'object' && !Array.isArray(v) && !v.en && !v.ar && !v.label);

/**
 * Switch the top of a page to "hero", "banner" or "none". Changes page.sections in place and returns what happened:
 * { changed, made } (made: the new section, when one had to be added). make(type) gives a new section of that type
 * (the studio's blank, with an id). The section that stops being the top is hidden, never deleted.
 */
export function switchTop(page, to, make) {
  const list = page.sections || (page.sections = []);
  const now = topKind(page);
  if (now === to) return { changed: false, made: null };
  const first = list.find((x) => x && !x.hidden);
  const from = now !== 'none' ? first : null;
  if (from) from.hidden = true;
  if (to === 'none') return { changed: true, made: null };
  const want = (x) => x && (to === 'hero' ? HERO.has(x.type) : x.type === 'pageBanner');
  let sec = list.find((x) => want(x) && x.hidden), made = null;
  if (sec) { sec.hidden = false; list.splice(list.indexOf(sec), 1); }
  else {
    sec = made = make(to === 'hero' ? 'hero' : 'pageBanner');
    const w = words(from); // carry the words and picture over from the one being hidden
    ['eyebrow', 'title', 'lede', 'media'].forEach((k) => { if (has(w[k])) sec[k] = w[k]; });
    if (w.button && w.button.label) sec.button = JSON.parse(JSON.stringify(w.button));
  }
  list.unshift(sec);
  return { changed: true, made };
}
