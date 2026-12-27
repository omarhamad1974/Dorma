/* Carousels made on their own (Building blocks → My carousels), once called Ads only carousels.
   A carousel with a name: started from a template or from a carousel on a page, edited on a timeline, then used as you
   like: on pages (linked, or as a copy), as a video, as swipe pictures.
   Data: cfg.adCarousels = [heroCarousel section + { id:"ad-…", name, from:{page,sec}, linkPage, made, previewShape, tpl }].
   A page shows one linked with the same placement a saved block uses ({type:"block",blockId:"ad-…"}, blocks.js blockById),
   so an edit here shows on every such page. Unplaced ones never reach visitors. Video maker, Carousel posts, Create posts
   and One click list them all. The studio preview shows one at #_ad/<id>.
   This file has no DOM code and imports nothing (tests/adcarousels.test.ts). */

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const P = (v) => (v && typeof v === 'object' ? v.en || v.ar || '' : String(v ?? ''));
const rid = (p) => p + '-' + Math.random().toString(36).slice(2, 8);

/** The preview address of a carousel (draft preview only). */
const AD_PREVIEW = /^_ad\/(.+)$/;
const adPreviewId = (pageId) => { const m = AD_PREVIEW.exec(String(pageId || '')); return m ? m[1] : null; };

/** Every carousel of the list (skips anything broken). */
function adCarousels(cfg) {
  return (Array.isArray(cfg && cfg.adCarousels) ? cfg.adCarousels : []).filter((a) => isObj(a) && a.id && a.type === 'heroCarousel');
}
const adById = (cfg, id) => adCarousels(cfg).find((a) => a.id === id) || null;

/* ---------- on pages, like a saved block ---------- */
/** What belongs to the list and never to the section a page draws. */
const LIST_KEYS = ['from', 'linkPage', 'made', 'previewShape', 'tpl'];
/** The plain section inside a carousel of the list (a shallow copy). */
function plainCarousel(a) { const s = { ...a }; LIST_KEYS.forEach((k) => delete s[k]); return s; }
/** A carousel in the shape of a saved block. section is the carousel itself, so an edit to it is an edit everywhere. */
const asSaved = (a) => (a ? { id: a.id, name: adName(a), section: a, carousel: true } : null);
/** Everything a page can show linked: the saved blocks, then the carousels. */
const savedParts = (cfg) => [...((cfg && cfg.blocks) || []).filter(Boolean), ...adCarousels(cfg).map(asSaved)];
/** The studio tab a linked part is edited in. */
const savedPanel = (id) => (/^ad-/.test(String(id || '')) ? 'carouselLib' : 'blockLib');

/** Adds a carousel to the list from a section (copied), with a name nobody else has. */
function addCarousel(cfg, section, { name = '', from = null, linkPage = '', now = new Date().toISOString().slice(0, 10) } = {}) {
  const c = JSON.parse(JSON.stringify(plainCarousel(section || {})));
  c.id = rid('ad'); c.type = 'heroCarousel'; c.name = freeName(cfg, name || carouselName(c)); c.linkPage = linkPage; c.made = now;
  if (from) c.from = from;
  ['hidden', 'previewOnly', 'anchor', '_block'].forEach((k) => delete c[k]);
  if (!Array.isArray(cfg.adCarousels)) cfg.adCarousels = [];
  cfg.adCarousels.push(c); return c;
}
function freeName(cfg, name) {
  const base = P(name).trim() || 'New carousel', used = new Set(adCarousels(cfg).map(adName)); let n = base, i = 2;
  while (used.has(n)) n = base + ' (' + i++ + ')';
  return n;
}

/** Every carousel on the site's pages: [{ p, s }] (hidden ones too, so an old one can still be copied). */
function siteCarousels(cfg) {
  const out = [];
  ((cfg && cfg.pages) || []).forEach((p) => { if (isObj(p)) (p.sections || []).forEach((s) => { if (isObj(s) && s.type === 'heroCarousel') out.push({ p, s }); }); });
  return out;
}

/** A carousel's name for lists: its own name, else its first slide's title, else where it sits. */
function carouselName(s, p) {
  const own = P(s && s.name).trim(); if (own) return own;
  const first = ((s && s.slides) || []).find((x) => x && P(x.title));
  return first ? P(first.title) : 'Carousel' + (p ? ' · ' + (P(p.title) || p.id) : '');
}

/** The name a carousel of the list shows in the studio and in the Social pickers. */
function adName(a) {
  return P(a && a.name).trim() || carouselName(a) || 'Carousel';
}

/** Copies the site carousel with this section id (or another carousel of the list) into the list.
    Everything is copied (slides, timing, colours, flows, sound); the original stays as it is.
    Returns the copy, or null when no carousel has that id. */
function makeAdCopy(cfg, secId, { now = new Date().toISOString().slice(0, 10) } = {}) {
  if (!cfg) return null;
  const site = siteCarousels(cfg).find((x) => x.s.id === secId), ad = site ? null : adById(cfg, secId);
  if (site) return addCarousel(cfg, site.s, { name: carouselName(site.s, site.p), from: { page: site.p.id, sec: site.s.id }, linkPage: site.p.id, now });
  return ad ? addCarousel(cfg, ad, { name: adName(ad) + ' (copy)', from: { ...(ad.from || {}) }, linkPage: ad.linkPage || '', now }) : null;
}

/** Removes a carousel from the list (blocks.js deleteBlock first gives each page that shows it a copy). Returns true when one was removed. */
function deleteAd(cfg, id) {
  const list = Array.isArray(cfg && cfg.adCarousels) ? cfg.adCarousels : [];
  const i = list.findIndex((a) => a && a.id === id); if (i < 0) return false;
  list.splice(i, 1); return true;
}

/** Where it came from, in words (for the studio). */
function adFrom(cfg, a) {
  const f = (a && a.from) || {}; if (!f.sec) return 'Made here';
  const site = siteCarousels(cfg).find((x) => x.s.id === f.sec);
  return site ? 'Copied from “' + carouselName(site.s, site.p) + '” on ' + (P(site.p.title) || site.p.id) : 'Copied from a carousel that is no longer on the site';
}

/* ---------- preview shapes ---------- */
/** How the studio previews a carousel: as on the site, or in an ad's shape (same sizes as Video maker).
    [key, label, width, height] at the size the preview draws it (scaled down to fit the studio). */
const AD_SHAPES = [['site', 'As on the site', 1280, 720], ['vertical', '9:16 Reels, Stories', 540, 960], ['portrait', '4:5 Feed', 600, 750], ['square', '1:1 Square', 640, 640], ['landscape', '16:9 Wide', 960, 540]];
const adShape = (a) => AD_SHAPES.find((s) => s[0] === (a && a.previewShape)) || AD_SHAPES[0];
/** Scale and size for a preview frame of this shape inside a box (keeps the whole ad in view). */
function shapeFit(shape, boxW, boxH) {
  const [, , w, hh] = shape, k = Math.min(1, boxW / w, boxH / hh);
  return { width: w, height: hh, scale: k, outW: Math.round(w * k), outH: Math.round(hh * k) };
}

/* ---------- video sound ---------- */
/** Carousel sound choices (the carousel's default for its video slides). */
const SOUND = [['muted', 'Muted (no sound)'], ['on', 'With sound (visitors can turn it off)']];
/** A slide's own choice: empty follows the carousel. */
const SLIDE_SOUND = [['', 'Follow the carousel'], ['muted', 'Muted (no sound)'], ['on', 'With sound']];
/** Does this slide's video play with sound? Slide → carousel → muted. */
function slideSound(sec, slide) {
  const own = slide && slide.sound;
  if (own === 'on' || own === 'muted') return own;
  return sec && sec.sound === 'on' ? 'on' : 'muted';
}
/** The sound level (0 to 1) for a slide: slide → carousel → 1. */
function slideVolume(sec, slide) {
  const ok = (v) => v !== '' && v != null && isFinite(+v);
  const v = ok(slide && slide.volume) ? +slide.volume : ok(sec && sec.volume) ? +sec.volume : 1;
  return Math.max(0, Math.min(1, v));
}

export { plainCarousel, asSaved, savedParts, savedPanel, addCarousel, AD_PREVIEW, adPreviewId, adCarousels, adById, siteCarousels, carouselName, adName, makeAdCopy, deleteAd, adFrom,
  SOUND, SLIDE_SOUND, slideSound, slideVolume, AD_SHAPES, adShape, shapeFit };
