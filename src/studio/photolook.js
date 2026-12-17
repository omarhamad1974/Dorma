/* ================= PHOTO LOOKS (blend, glows, frosted frame, black and white, duotone, cut-out) =================
   Pure rules (no DOM). Live picture effects the browser draws on top of the real photo, so no Photoshop and no new files
   (the cut-out is the one exception: it is made once in the studio, saved next to the photo as m.cutout).
   One look is an object of keys, each "" (or missing) = follow the next level:
     tone        none | bw | duotone | sepia | muted | vivid
     duoDark, duoLight   duotone colours (empty: page background / pop colour)
     blend       none | multiply | screen | soft-light | overlay | luminosity | color
     blendColor  the colour the photo mixes with (empty: the page background)
     glow        none | inside | around
     glowA, glowB, glowSize   the two glow colours (empty: pop colour / hover colour) and how big (10–100)
     glass       none | thin | thick   frosted glass frame (not on full-screen backgrounds)
     cutout      off | blur | colour | glow | rings | bwBack   what sits behind the cut-out subject (needs m.cutout)
   Levels: Library picture m.look (everywhere it shows), then a section's sec.imgfx.look (its pictures, and its hero,
   banner or carousel background), then the site's motion.imageFx.look (pictures in sections and pop-ups only, never
   full-screen backgrounds). Arabic pages mirror the glow positions. */

export const PHOTO_TONES = [
  ['none', 'Natural colours'],
  ['bw', 'Black and white'],
  ['duotone', 'Two colours (duotone)'],
  ['sepia', 'Warm old photo (sepia)'],
  ['muted', 'Soft, quiet colours'],
  ['vivid', 'Rich, strong colours'],
];
export const PHOTO_BLENDS = [
  ['none', 'No blend'],
  ['multiply', 'Melt into the colour, darker (multiply)'],
  ['screen', 'Melt into the colour, lighter (screen)'],
  ['soft-light', 'Soft mix with the colour (soft light)'],
  ['overlay', 'Strong mix with the colour (overlay)'],
  ['luminosity', 'Photo light and shade on the colour (luminosity)'],
  ['color', 'Tint the photo with the colour'],
];
export const PHOTO_GLOWS = [
  ['none', 'No glow'],
  ['inside', 'Colour glows over the photo'],
  ['around', 'Soft colour glow around the picture'],
];
export const PHOTO_GLASS = [
  ['none', 'No frame'],
  ['thin', 'Thin frosted glass frame'],
  ['thick', 'Wide frosted glass frame'],
];
export const CUTOUT_BACKS = [
  ['off', 'Whole photo (no cut-out)'],
  ['colour', 'Subject on a plain colour'],
  ['glow', 'Subject on colour glows'],
  ['rings', 'Subject with glows and orbit rings behind'],
  ['blur', 'Subject sharp, photo blurred behind'],
  ['bwBack', 'Subject in colour, photo behind in black and white'],
];
export const LOOK_KEYS = ['tone', 'duoDark', 'duoLight', 'blend', 'blendColor', 'glow', 'glowA', 'glowB', 'glowSize', 'glass', 'cutout'];
export const GLOW_DEFAULT_SIZE = 55;
const SETS = {
  tone: new Set(PHOTO_TONES.map((o) => o[0])), blend: new Set(PHOTO_BLENDS.map((o) => o[0])), glow: new Set(PHOTO_GLOWS.map((o) => o[0])),
  glass: new Set(PHOTO_GLASS.map((o) => o[0])), cutout: new Set(CUTOUT_BACKS.map((o) => o[0])),
};
const COLOUR_KEYS = new Set(['duoDark', 'duoLight', 'blendColor', 'glowA', 'glowB']);
export const hexOk = (v) => typeof v === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v.trim());
const has = (v) => v !== '' && v != null && v !== 'default';

/** Whether one key's value is a usable setting (not empty, known option, real colour). */
export function validKey(k, v) {
  if (!has(v)) return false;
  if (SETS[k]) return SETS[k].has(v);
  if (COLOUR_KEYS.has(k)) return hexOk(v);
  if (k === 'glowSize') return !isNaN(+v);
  return false;
}

/** A look with only its valid keys (for counting what a level sets). */
export function cleanLook(o) {
  const out = {};
  if (!o || typeof o !== 'object') return out;
  LOOK_KEYS.forEach((k) => { if (validKey(k, o[k])) out[k] = k === 'glowSize' ? clampGlow(o[k]) : o[k]; });
  return out;
}
export const clampGlow = (v) => { const n = +v; return v === '' || v == null || isNaN(n) ? GLOW_DEFAULT_SIZE : Math.max(10, Math.min(100, Math.round(n))); };

/** The look for one picture. bleed = a full-screen background (hero, banner, carousel slide): the site default skips it.
    Returns every key filled ('none'/'off'/'' when nothing sets it) plus from: {key: 'item'|'section'|'site'}. */
export function photoLookFor(cfg, sec, mediaId, { bleed = false } = {}) {
  const m = mediaId && cfg && Array.isArray(cfg.media) ? cfg.media.find((x) => x && x.id === mediaId) : null;
  const levels = [['item', m && m.look], ['section', sec && sec.imgfx && sec.imgfx.look]];
  if (!bleed) levels.push(['site', cfg && cfg.motion && cfg.motion.imageFx && cfg.motion.imageFx.look]);
  const out = { tone: 'none', duoDark: '', duoLight: '', blend: 'none', blendColor: '', glow: 'none', glowA: '', glowB: '', glowSize: GLOW_DEFAULT_SIZE, glass: 'none', cutout: 'off', from: /** @type {Record<string, string>} */ ({}) };
  LOOK_KEYS.forEach((k) => {
    const at = levels.find(([, o]) => o && typeof o === 'object' && validKey(k, o[k]));
    if (at) { out[k] = k === 'glowSize' ? clampGlow(at[1][k]) : at[1][k]; out.from[k] = at[0]; }
  });
  if (bleed) { out.glass = 'none'; if (out.glow === 'around') out.glow = 'inside'; } // full-screen backgrounds have no edge to frame or glow around
  if (out.cutout !== 'off' && !(m && m.kind === 'image' && typeof m.cutout === 'string' && m.cutout)) out.cutout = 'off';
  return out;
}

/** Whether a resolved look changes anything. */
export const lookActive = (L) => !!L && (L.tone !== 'none' || L.blend !== 'none' || L.glow !== 'none' || L.glass !== 'none' || L.cutout !== 'off');

/** "#abc" / "#aabbcc" → [r,g,b] 0..1. */
export function rgb01(hex) {
  if (!hexOk(hex)) return null;
  let s = hex.trim().slice(1); if (s.length === 3) s = s.split('').map((c) => c + c).join('');
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
}
const r3 = (n) => Math.round(n * 1000) / 1000;

/** feColorMatrix values that turn a photo into two colours: its shadows become dark, its highlights light. */
export function duotoneMatrix(dark, light) {
  const d = rgb01(dark) || [0, 0, 0], l = rgb01(light) || [1, 1, 1], W = [0.2126, 0.7152, 0.0722];
  const row = (i) => [...W.map((w) => r3((l[i] - d[i]) * w)), 0, r3(d[i])].join(' ');
  return `${row(0)} ${row(1)} ${row(2)} 0 0 0 1 0`;
}
/** A stable id for one pair of duotone colours (the site keeps one SVG filter per pair). */
export function duotoneId(dark, light) {
  const k = (String(dark) + String(light)).toLowerCase().replace(/[^0-9a-f]/g, '');
  return 'pl-duo-' + (k || 'x');
}

/** The CSS filter for a tone (duotone needs its filter id). */
export function toneFilter(tone, filterId = '') {
  switch (tone) {
    case 'bw': return 'grayscale(1) contrast(1.12)';
    case 'sepia': return 'sepia(.75) contrast(1.05)';
    case 'muted': return 'saturate(.45) contrast(.95)';
    case 'vivid': return 'saturate(1.55) contrast(1.08)';
    case 'duotone': return filterId ? `url(#${filterId})` : 'grayscale(1)';
  }
  return '';
}

/** Glow blobs laid over a photo (or behind a cut-out subject): two soft radial colours, the first at the start side.
    size 10–100; rtl mirrors the sides. a, b are CSS colours. */
export function glowBackground(a, b, size = GLOW_DEFAULT_SIZE, { rtl = false } = {}) {
  const s = clampGlow(size), r = Math.round(30 + s * 0.7), x1 = rtl ? 82 : 18, x2 = rtl ? 18 : 82;
  return `radial-gradient(circle at ${x1}% 22%,${a} 0%,transparent ${r}%),radial-gradient(circle at ${x2}% 80%,${b} 0%,transparent ${r}%)`;
}
/** Soft colour light around a framed picture (box-shadow). */
export function glowShadow(a, b, size = GLOW_DEFAULT_SIZE, { rtl = false } = {}) {
  const s = clampGlow(size), blur = Math.round(30 + s * 1.4), off = Math.round(10 + s * 0.35), spread = Math.round(s * 0.12), sx = rtl ? 1 : -1;
  return `${sx * off}px ${-off}px ${blur}px ${spread}px ${a},${-sx * off}px ${off}px ${blur}px ${spread}px ${b}`;
}
/** Frosted frame width in px. */
export const glassWidth = (g) => (g === 'thick' ? 22 : g === 'thin' ? 10 : 0);

/** Orbit rings drawn behind a cut-out subject (SVG markup, colours as CSS strings). */
export function ringsSvg(a, b) {
  return `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke-linecap="round">`
    + `<ellipse cx="50" cy="38" rx="40" ry="11" transform="rotate(-14 50 38)" stroke="${a}" stroke-width=".7" opacity=".9"/>`
    + `<ellipse cx="50" cy="40" rx="31" ry="16" transform="rotate(18 50 40)" stroke="${b}" stroke-width=".5" opacity=".8"/>`
    + `<circle cx="86" cy="30" r="3.2" fill="${a}" stroke="none" opacity=".9"/><circle cx="16" cy="48" r="2" fill="${b}" stroke="none"/></g></svg>`;
}

/** What a look does, in a few plain words (studio summaries). */
export function lookWords(L) {
  if (!lookActive(L)) return 'Natural photo';
  const name = (list, v) => ((list.find((o) => o[0] === v) || [])[1] || v).replace(/ \(.*\)$/, '');
  const w = [];
  if (L.tone !== 'none') w.push(name(PHOTO_TONES, L.tone));
  if (L.blend !== 'none') w.push('blended');
  if (L.glow !== 'none') w.push('colour glow');
  if (L.glass !== 'none') w.push('frosted frame');
  if (L.cutout !== 'off') w.push('cut-out subject');
  return w.join(', ');
}
