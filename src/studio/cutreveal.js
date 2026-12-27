/* ================= PRINT AND CUT · RULES (pure) =================
   Artwork is printed, a cutter follows its outline, the paper around it peels away and the sticker lands on a sample. The site calls it contour cutting and
   names no material. The outline is a ready shape, or one read from an SVG file: only its path numbers are kept (readOutline), never the file. */
import { clamp01, effectBlank, effectFields } from './effectbase';
import { seg } from './cmykreveal';

/* every ready shape fills a square of 100 × 100 */
const wave = (n, r, d) => { let s = ''; for (let i = 0; i <= n * 12; i++) { const a = (i / (n * 12)) * Math.PI * 2, k = r + d * Math.cos(a * n); s += (i ? 'L' : 'M') + (50 + k * Math.sin(a)).toFixed(1) + ' ' + (50 - k * Math.cos(a)).toFixed(1); } return s + 'Z'; };
export const CUT_SHAPES = {
  circle: ['Circle', 'M50 2A48 48 0 0 1 50 98A48 48 0 0 1 50 2Z'],
  rounded: ['Rounded square', 'M18 2H82A16 16 0 0 1 98 18V82A16 16 0 0 1 82 98H18A16 16 0 0 1 2 82V18A16 16 0 0 1 18 2Z'],
  badge: ['Badge with a wavy edge', wave(14, 45.5, 2.5)],
  shield: ['Shield', 'M50 2C64 11 80 14 94 14V48C94 73 75 90 50 98C25 90 6 73 6 48V14C20 14 36 11 50 2Z'],
  drop: ['Speech bubble', 'M16 6H84A14 14 0 0 1 98 20V62A14 14 0 0 1 84 76H46L26 95V76H16A14 14 0 0 1 2 62V20A14 14 0 0 1 16 6Z'],
};
export const SAMPLES = [['bag', 'A shopping bag'], ['box', 'A box'], ['door', 'A glass door'], ['', 'Nothing: just the sticker']];
export const CUT_FIELDS = ({ words, tone }) => [...words, ['media', 'media', 'Artwork on the sticker', { wide: true, allowNone: true }],
  ['shape', 'select', 'Outline', { options: [...Object.entries(CUT_SHAPES).map(([k, [l]]) => [k, l]), ['own', 'Your own outline (an SVG file)']], preview: false }], ['outline', 'cutOutline', 'Your outline', { wide: true, when: (o) => o.shape === 'own' }],
  ['sample', 'select', 'It lands on', { options: SAMPLES, preview: false }], ['flip', 'toggle', 'Sticker on the other side'],
  ...effectFields('It plays'), ['edge', 'toggle', 'White edge around the artwork'], ['steps', 'toggle', 'Names of the steps under it'], tone];
export const CUT_BLANK = () => ({ media: '', shape: 'circle', outline: null, sample: 'bag', flip: false, ...effectBlank(), seconds: 5, edge: true, steps: true, tone: '' });

const DATA = /^[\sMmLlHhVvCcSsQqTtAaZz0-9eE.,+-]+$/, MOST = 30000;
const n = (v, d = 0) => { const x = parseFloat(v); return Number.isFinite(x) ? x : d; };
/** Reads the outline of an SVG file. → { outline: { d, box: [x, y, w, h] } } or { issue: why not }. Anything that is more than plain shapes is refused. */
export function readOutline(text) {
  const s = String(text || ''); if (!/<svg[\s>]/i.test(s)) return { issue: 'This is not an SVG file.' }; if (s.length > 300000) return { issue: 'This file is too large. Save only the outline.' };
  if (/<\s*(script|foreignObject|iframe|image|use|animate|set|a)[\s>/]|\son[a-z]+\s*=|javascript:|<!ENTITY|@import|url\(\s*['"]?(?!#)|\shref\s*=|:href\s*=/i.test(s)) return { issue: 'This file holds more than an outline (a script, a link or a picture). Save it again with only the shape.' };
  const body = s.replace(/<!--[\s\S]*?-->/g, '').replace(/<(defs|clipPath|mask|symbol|pattern|style)\b[\s\S]*?<\/\1\s*>/gi, '');
  if (/\stransform\s*=/i.test(body)) return { issue: 'The shape is moved or turned inside the file. In your drawing program, flatten or expand it and save it again.' };
  const ds = []; for (const m of body.matchAll(/<(path|rect|circle|ellipse|polygon)\b([^>]*)>/gi)) {
    const at = (k) => { const f = new RegExp('(?:^|\\s)' + k + '\\s*=\\s*(["\'])([\\s\\S]*?)\\1', 'i').exec(m[2]); return f ? f[2] : ''; }, tag = m[1].toLowerCase(); if (at('fill') === 'none' && !at('stroke')) continue;
    if (tag === 'path') ds.push(at('d'));
    else if (tag === 'polygon') { const q = at('points').trim().split(/[\s,]+/).map(Number); if (q.length > 5 && q.every(Number.isFinite)) ds.push('M' + q.join(' ') + 'Z'); }
    else if (tag === 'rect') { const [x, y, w, h] = ['x', 'y', 'width', 'height'].map((k) => n(at(k))); if (w > 0 && h > 0 && !/%/.test(at('width'))) ds.push(`M${x} ${y}h${w}v${h}h${-w}Z`); }
    else { const cx = n(at('cx')), cy = n(at('cy')), rx = n(at('rx') || at('r')), ry = n(at('ry') || at('r')); if (rx > 0 && ry > 0) ds.push(`M${cx} ${cy - ry}A${rx} ${ry} 0 0 1 ${cx} ${cy + ry}A${rx} ${ry} 0 0 1 ${cx} ${cy - ry}Z`); }
  }
  const d = ds.map((x) => x.trim()).filter(Boolean).join(' '); if (!d) return { issue: 'There is no shape in this file. Turn letters and lines into outlines first.' };
  if (!DATA.test(d) || !/^[Mm]/.test(d)) return { issue: 'This outline could not be read.' }; if (d.length > MOST) return { issue: 'This outline has too many points. Simplify it and save it again.' };
  const v = (/viewBox\s*=\s*["']([^"']+)/i.exec(s) || [])[1], b = v ? v.trim().split(/[\s,]+/).map(Number) : [0, 0, n((/<svg[^>]*\swidth\s*=\s*["']([^"']+)/i.exec(s) || [])[1]), n((/<svg[^>]*\sheight\s*=\s*["']([^"']+)/i.exec(s) || [])[1])];
  return b.length === 4 && b.every(Number.isFinite) && b[2] > 0 && b[3] > 0 ? { outline: { d, box: b } } : { issue: 'This file does not say how large the drawing is (viewBox).' };
}
/** The outline of a section: { d, k, x, y } = path data and how it is brought into a square of 100 × 100. Checked again here, because settings can be imported. */
export function outlineOf(sec) {
  const o = sec && sec.shape === 'own' && sec.outline, b = o && o.box;
  if (o && typeof o.d === 'string' && o.d.length <= MOST && DATA.test(o.d) && Array.isArray(b) && b.length === 4 && b.every(Number.isFinite) && b[2] > 0 && b[3] > 0) { const k = 96 / Math.max(b[2], b[3]); return { d: o.d, k, x: 50 - (b[0] + b[2] / 2) * k, y: 50 - (b[1] + b[3] / 2) * k }; }
  return { d: (CUT_SHAPES[sec && sec.shape] || CUT_SHAPES.circle)[1], k: 1, x: 0, y: 0 };
}
export const CUT_STEPS = ['Print', 'Cut', 'Peel', 'Apply'];
/** Moment p: ink = printed so far, cut = outline followed so far, peel = paper pulled away, land = on its way to the sample; each 0 to 1. */
export function cutAt(p) { const x = clamp01(p); return { ink: seg(x, 0, .2), cut: clamp01((x - .24) / .34), peel: seg(x, .6, .84), land: seg(x, .8, 1), step: x < .22 ? 0 : x < .6 ? 1 : x < .82 ? 2 : x < 1 ? 3 : 4 }; }
/** The part of a 100 × 100 sheet on one side of the fold (x + y = c): under = the side still lying down. */
function side(c, under) {
  const P = [[0, 0], [100, 0], [100, 100], [0, 100]], f = ([x, y]) => (under ? c - x - y : x + y - c), out = [];
  P.forEach((a, i) => { const b = P[(i + 1) % 4], u = f(a), v = f(b); if (u >= 0) out.push(a); if ((u >= 0) !== (v >= 0)) { const t = u / (u - v); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }); return out;
}
const poly = (L) => (L.length > 2 ? `polygon(${L.map(([x, y]) => x.toFixed(2) + '% ' + y.toFixed(2) + '%').join(',')})` : 'polygon(0 0)');
/** The sheet while its corner is pulled away: lying = what still lies there, roll = the band that curls up beside the fold. */
export function peelAt(q) {
  const c = 200 * (1 - clamp01(q)), wide = Math.min(34, (200 - c) * .5), band = side(c, true), low = c - wide;
  const cut = band.length > 2 ? band.reduce((out, a, i, L) => { const b = L[(i + 1) % L.length], u = a[0] + a[1] - low, v = b[0] + b[1] - low; if (u >= 0) out.push(a); if ((u >= 0) !== (v >= 0)) { const t = u / (u - v); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } return out; }, []) : [];
  return { lying: poly(side(low, true)), roll: poly(cut), at: (c - wide / 2) / 2 };
}
