/* ================= THREE MOVING SECTIONS · RULES (pure) =================
   styleDots     an opening drawn with moving dots (a word, your logo or a picture)
   styleScreens  your work on a computer, a tablet and a phone
   styleReveal   printed cards whose ink clears to show the picture
   They work on every page and take the colours of the page's site style. Fields are in styletypes.js, drawn by motionsite.js. */

/** Where the dots stand: reads the pixels of a drawing (RGBA) and returns up to `max` places [{x, y, r, g, b}] with x and y from 0 to 1.
    Empty (see-through) parts are left out; a picture without see-through parts keeps the parts that differ from its edge colour. */
export function dotPlaces(px, w, h, max = 3000) {
  if (!px || w < 1 || h < 1) return [];
  const at = (x, y) => (y * w + x) * 4, corners = [at(0, 0), at(w - 1, 0), at(0, h - 1), at(w - 1, h - 1)], solid = corners.every((i) => px[i + 3] > 200);
  const edge = [0, 1, 2].map((k) => corners.reduce((n, i) => n + px[i + k], 0) / 4), flat = solid && corners.every((i) => [0, 1, 2].every((k) => Math.abs(px[i + k] - edge[k]) < 26));
  const on = (i) => px[i + 3] > 120 && (!flat || Math.abs(px[i] - edge[0]) + Math.abs(px[i + 1] - edge[1]) + Math.abs(px[i + 2] - edge[2]) > 70);
  let n = 0; for (let i = 0; i < w * h * 4; i += 4) if (on(i)) n++;
  if (!n) return [];
  const gap = Math.max(1, Math.sqrt(n / Math.max(1, max * 0.9))), out = [];
  for (let y = gap / 2; y < h; y += gap) for (let x = gap / 2; x < w; x += gap) { const i = at(Math.floor(x), Math.floor(y)); if (on(i)) out.push({ x: x / w, y: y / h, r: px[i], g: px[i + 1], b: px[i + 2] }); }
  return out.length > max ? out.filter((_, i) => Math.floor((i * max) / out.length) !== Math.floor(((i - 1) * max) / out.length)) : out;
}
/** A colour that would vanish on the background is moved away from it: [r, g, b] in, css out. */
export function dotColour([r, g, b], dark) {
  const l = (0.299 * r + 0.587 * g + 0.114 * b) / 255, k = dark ? Math.max(0, 0.42 - l) : Math.max(0, l - 0.62), to = dark ? 255 : 0;
  return `rgb(${[r, g, b].map((v) => Math.round((v + (to - v) * Math.min(1, k * 1.5)) / 16) * 16).map((v) => Math.min(255, v)).join(',')})`;
}
/** What the dots draw: the chosen kind, or the word when that kind has nothing to show. */
export const dotSource = (sec) => (sec.draw === 'picture' && sec.media ? 'picture' : sec.draw === 'logo' ? 'logo' : 'word');

/** The screens to draw: [{kind, media}] in the order large to small. Empty ones take Library pictures; `show` picks which devices. */
export function screenList(sec, pictures = []) {
  const pool = pictures.filter((m) => ![sec.computer, sec.tablet, sec.phone].includes(m)); let n = 0;
  return ['computer', 'tablet', 'phone'].filter((k) => sec[k + 'Off'] !== true).map((kind) => ({ kind, media: sec[kind] || pool[n++] || '' }));
}

/** Places for `n` dots that fill a box in even rows: { cols, rows, gap, at: [{x, y}] } in the same units as the box, never more than n. */
export function boxPlaces(n, { x, y, w, h }) {
  if (n < 1 || !(w > 0) || !(h > 0)) return { cols: 0, rows: 0, gap: 0, at: [] };
  const cols = Math.max(1, Math.floor(Math.sqrt((n * w) / h))), rows = Math.max(1, Math.floor(n / cols)), at = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) at.push({ x: x + ((c + .5) * w) / cols, y: y + ((r + .5) * h) / rows });
  return { cols, rows, gap: Math.min(w / cols, h / rows), at };
}
