/* Ads only carousels (Social → Ads only carousels).
   A carousel made for ads: a copy of a site carousel that is edited freely and never shown on the site.
   Data: cfg.adCarousels = [heroCarousel section + { id:"ad-…", name, from:{page,sec}, linkPage, made }].
   The site renders pages only, so these never reach visitors; Video maker, Carousel posts, Create posts and One click
   list them (maker.js storySources, social.js socialSources). The studio preview shows one at #_ad/<id>.
   This file has no DOM code and imports nothing (tests/adcarousels.test.ts). */

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const P = (v) => (v && typeof v === 'object' ? v.en || v.ar || '' : String(v ?? ''));
const rid = (p) => p + '-' + Math.random().toString(36).slice(2, 8);

/** The preview address of an ads only carousel (draft preview only). */
const AD_PREVIEW = /^_ad\/(.+)$/;
const adPreviewId = (pageId) => { const m = AD_PREVIEW.exec(String(pageId || '')); return m ? m[1] : null; };

/** Every ads only carousel (skips anything broken). */
function adCarousels(cfg) {
  return (Array.isArray(cfg && cfg.adCarousels) ? cfg.adCarousels : []).filter((a) => isObj(a) && a.id && a.type === 'heroCarousel');
}
const adById = (cfg, id) => adCarousels(cfg).find((a) => a.id === id) || null;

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

/** The name an ads only carousel shows in the studio and in the Social pickers. */
function adName(a) {
  return P(a && a.name).trim() || carouselName(a) || 'Ads carousel';
}

/** Makes an ads only copy of the site carousel with this section id (or of another ads only carousel).
    Everything is copied (slides, timing, colours, flows, sound); the copy is new and is never placed on a page.
    Returns the copy, or null when no carousel has that id. */
function makeAdCopy(cfg, secId, { now = new Date().toISOString().slice(0, 10) } = {}) {
  if (!cfg) return null;
  const site = siteCarousels(cfg).find((x) => x.s.id === secId), ad = site ? null : adById(cfg, secId);
  const src = site ? site.s : ad; if (!src) return null;
  const copy = JSON.parse(JSON.stringify(src));
  const base = site ? carouselName(site.s, site.p) : adName(ad);
  copy.id = rid('ad'); copy.type = 'heroCarousel';
  copy.name = site ? 'Ads · ' + base : base + ' (copy)';
  copy.from = site ? { page: site.p.id, sec: site.s.id } : { ...(ad.from || {}) };
  copy.linkPage = site ? site.p.id : ad.linkPage || '';
  copy.made = now;
  delete copy.hidden; delete copy.previewOnly; delete copy.anchor;
  if (!Array.isArray(cfg.adCarousels)) cfg.adCarousels = [];
  cfg.adCarousels.push(copy);
  return copy;
}

/** Removes an ads only carousel. Returns true when one was removed. */
function deleteAd(cfg, id) {
  const list = Array.isArray(cfg && cfg.adCarousels) ? cfg.adCarousels : [];
  const i = list.findIndex((a) => a && a.id === id); if (i < 0) return false;
  list.splice(i, 1); return true;
}

/** Where the ad came from, in words (for the studio). */
function adFrom(cfg, a) {
  const f = (a && a.from) || {}; if (!f.sec) return 'Made from scratch';
  const site = siteCarousels(cfg).find((x) => x.s.id === f.sec);
  return site ? 'Copied from “' + carouselName(site.s, site.p) + '” on ' + (P(site.p.title) || site.p.id) : 'Copied from a carousel that is no longer on the site';
}

/* ---------- preview shapes ---------- */
/** How the studio previews an ads only carousel: as on the site, or in an ad's shape (same sizes as Video maker).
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

export { AD_PREVIEW, adPreviewId, adCarousels, adById, siteCarousels, carouselName, adName, makeAdCopy, deleteAd, adFrom,
  SOUND, SLIDE_SOUND, slideSound, slideVolume, AD_SHAPES, adShape, shapeFit };
