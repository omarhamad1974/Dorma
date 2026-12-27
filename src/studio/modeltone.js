/* ================= 3D OBJECTS IN ONE COLOUR =================
   Design → Pictures → "Colours of 3D objects": theme.modelTone '' = the colours they came with, 'site' = shades of one
   colour (theme.modelToneColor, or the site's pop colour when empty). Artwork, logos and pictures the editor or a visitor
   puts on a surface keep their own colours; so do the ready shapes (box, bag, mug), whose colour the editor picks.
   toneOf() and shade() are pure. Drawn objects: turn3dgl.js. Still pictures of them: the CSS at the end of modelsections.css
   with the filter made here. */

const HEX = /^#[0-9a-f]{6}$/i;
const nums = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, k) => '#' + nums(a).map((v, i) => Math.round(v + (nums(b)[i] - v) * k).toString(16).padStart(2, '0')).join('');

export const TONE_OPTIONS = [['', 'Their own colours'], ['site', 'One colour, in light and dark shades']];

/** Where the colour itself stands between black (0) and white (1). */
export const MIDDLE = 0.75;
/** The shades: what was black, the colour itself, and what was white. null = own colours. */
export function toneOf(theme, light = false) {
  const t = theme || {}; if (t.modelTone !== 'site') return null;
  const c = [t.modelToneColor, light && t.light && t.light.accent, t.accent].find((x) => HEX.test(x || '')) || '#d8c3a0';
  return { dark: mix(c, '#000000', 0.84), mid: c.toLowerCase(), light: mix(c, '#ffffff', 0.72) };
}
/** One colour ([r, g, b], 0 to 1) in the shades of a tone. The shader in turn3dgl.js and the filter follow the same rule. */
export function shade(rgb, tone) {
  const y = Math.min(1, rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722), low = y < MIDDLE, a = nums(low ? tone.dark : tone.mid), b = nums(low ? tone.mid : tone.light), k = low ? y / MIDDLE : (y - MIDDLE) / (1 - MIDDLE);
  return a.map((v, i) => (v + (b[i] - v) * k) / 255);
}
/** The same rule for the filter: red, green and blue at 0, 1/4, 1/2, 3/4 and 1. */
export const ramp = (tone) => [0, 1, 2].map((i) => [0, 0.25, 0.5, 0.75, 1].map((y) => +shade([y, y, y], tone)[i].toFixed(3)).join(' '));

const NS = 'http://www.w3.org/2000/svg';
/** Puts the filter for the still pictures on the page, or takes the look away. */
export function applyModelTone(theme, light = false) {
  const tone = toneOf(theme, light), root = document.documentElement; root.classList.toggle('m3-tone', !!tone); if (!tone || !document.body) return;
  let svg = document.getElementById('m3-defs');
  if (!svg) {
    svg = document.createElementNS(NS, 'svg'); svg.id = 'm3-defs'; svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('style', 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none');
    const f = document.createElementNS(NS, 'filter'); f.id = 'm3-shades'; f.setAttribute('color-interpolation-filters', 'sRGB'); const grey = document.createElementNS(NS, 'feColorMatrix'), to = document.createElementNS(NS, 'feComponentTransfer'); grey.setAttribute('type', 'matrix'); grey.setAttribute('values', '.2126 .7152 .0722 0 0 .2126 .7152 .0722 0 0 .2126 .7152 .0722 0 0 0 0 0 1 0');
    ['R', 'G', 'B'].forEach((c) => { const n = document.createElementNS(NS, 'feFunc' + c); n.setAttribute('type', 'table'); to.append(n); }); f.append(grey, to); svg.append(f); document.body.append(svg);
  }
  ramp(tone).forEach((v, i) => svg.querySelector('feFunc' + 'RGB'[i]).setAttribute('tableValues', v));
}
