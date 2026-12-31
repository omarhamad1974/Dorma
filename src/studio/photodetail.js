/* ================= LOOK CLOSER AT A PHOTO · RULES =================
   Two sections made of ordinary photos: `hotspots` (points to tap on a photo) and `magnifier` (a magnifying glass).
   Pure, no DOM; drawn by photodetailsite.js, places chosen in photoplaces.js. Tested in tests/photodetail.test.ts.
   A place is at = [x, y], 0 to 1 of the WHOLE picture from its left and top edge, so it stays on the same thing however
   the section crops the picture. `on` = the Library id it was placed on: with another picture in the section the point is
   only listed, never drawn somewhere wrong. */
const num = (v, lo, hi, d) => { const n = +v; return v !== '' && v != null && Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
const mid = (v) => num(v, 0, 1, 0.5);

export const HOT_LAYOUTS = [['side', 'Beside the photo, in a list'], ['under', 'Under the photo, in columns'], ['over', 'On the photo (phones: a list under it)']];
export const PIN_LOOKS = [['plus', 'Plus signs (numbers on phones)'], ['number', 'Numbers']];
export const LENS_SIZES = [['s', 'Small'], ['m', 'Medium'], ['l', 'Large']];
export const LENS_START = [0.66, 0.46];
/** The picture may be stretched this much inside the lens before it looks soft. */
export const SOFT = 1.6;
/** Less than this is not worth a lens. */
export const LEAST = 1.3;

export const placeOf = (p) => (p && Array.isArray(p.at) && p.at.length === 2 && p.at.every((v) => v !== null && Number.isFinite(+v) && +v >= 0 && +v <= 1) ? [+p.at[0], +p.at[1]] : null);
/** Where a point stands on this picture, or null (not placed, or placed on another picture). */
export const placedOn = (p, media) => { const at = placeOf(p); return at && media && (!p.on || p.on === media) ? at : null; };

/** How a picture (nw x nh) fills a box (w x h) without gaps, keeping its focus point: size and position of the whole picture. */
export function coverFit(nw, nh, w, h, fx, fy) {
  if (!(nw > 0 && nh > 0 && w > 0 && h > 0)) return { w, h, x: 0, y: 0 };
  const k = Math.max(w / nw, h / nh), W = nw * k, H = nh * k;
  return { w: W, h: H, x: (w - W) * mid(fx), y: (h - H) * mid(fy) };
}
/** A place on the picture as a place in the box (0 to 1), and whether the crop still shows it. */
export function toBox(at, fit, w, h) {
  const x = (fit.x + at[0] * fit.w) / w, y = (fit.y + at[1] * fit.h) / h;
  return { x, y, seen: x >= 0.01 && x <= 0.99 && y >= 0.01 && y <= 0.99 };
}
/** The other way: a tap in the box as a place on the picture. */
export function toPicture(x, y, fit, w, h) {
  const r = (v) => Math.round(Math.max(0, Math.min(1, v)) * 1000) / 1000;
  return [r((x * w - fit.x) / fit.w), r((y * h - fit.y) / fit.h)];
}

/** Points a visitor sees: not hidden, with a name or words. */
export const hotPoints = (sec) => (Array.isArray(sec && sec.points) ? sec.points : []).filter((p) => p && typeof p === 'object' && !p.hidden && (word(p.title) || word(p.text)));
const word = (v) => !!(v && typeof v === 'object' ? String(v.en || '') + String(v.ar || '') : String(v ?? '')).trim();
/** Photos of the magnifying glass a visitor sees. */
export const lensItems = (sec) => (Array.isArray(sec && sec.items) ? sec.items : []).filter((x) => x && typeof x === 'object' && !x.hidden && x.media);

/** The closest zoom this picture can take in a picture drawn `shown` px wide. 0 = too small for a lens. */
export function lensMax(naturalWidth, shown) {
  if (!(naturalWidth > 0 && shown > 0)) return 0;
  const z = (naturalWidth / shown) * SOFT;
  return z < LEAST ? 0 : Math.min(6, Math.round(z * 10) / 10);
}
export const lensZoom = (want, max) => (max ? Math.min(max, num(want, LEAST, 6, 3)) : 0);
/** Where the enlarged picture stands inside a round lens (d px) whose middle is at (x, y) px in the box. */
export const lensShift = (x, y, fit, zoom, d) => ({ x: d / 2 - (x - fit.x) * zoom, y: d / 2 - (y - fit.y) * zoom, w: fit.w * zoom, h: fit.h * zoom });
