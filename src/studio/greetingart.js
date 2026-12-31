/* ================= SOCIAL › THE GREETING TEMPLATE, DRAWN =================
   A greeting is drawn like something printed: the decoration is made of ink dots in cyan, magenta and yellow, each ink
   on its own screen angle, and the big number (2027) is three ink plates that slide into place. t = seconds since the
   slide came on; null = the finished picture. Used by makerart.js drawCard for the layout "greeting". */
import { CMYK } from './maker';
import { countAt } from './occasions';

const clamp01 = (x) => Math.max(0, Math.min(1, x)), out = (x) => 1 - Math.pow(1 - clamp01(x), 3), TAU = Math.PI * 2;
/** Always the same number from 0 to 1 for the same n, so every recording looks the same. */
const rnd = (n) => { const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(String(hex).slice(i, i + 2), 16) || 0);
/** The inks that can be seen on this paper. */
const inks = (L) => { const b = rgb(L.bg); return [...CMYK, L.text].filter((c) => rgb(c).reduce((s, v, i) => s + Math.abs(v - b[i]), 0) > 150); };

/* ---------- decorations as amounts of ink: (u, v) from -1 to 1 gives [cyan, magenta, yellow], 0 to 1 ---------- */
const NO = [0, 0, 0];
/** A five-pointed star: under 1 = inside. */
const star5 = (u, v, r) => { const d = Math.hypot(u, v), a = Math.abs(((((Math.atan2(v, u) + Math.PI / 2) / TAU) * 5 + 10.5) % 1) - 0.5) * 2; return d / (r * (1 - 0.56 * a)); };
const star = (u, v, r) => { const a = Math.max(Math.abs(u), Math.abs(v)), b = (Math.abs(u) + Math.abs(v)) * Math.SQRT1_2; return Math.min(a, b) / r; }; // two squares, one turned: under 1 = inside
const SHAPES = {
  moon(u, v) {
    const r = Math.hypot(u, v), k = Math.hypot(u - 0.36, v + 0.2);
    if (r < 0.95 && k > 0.76) { const d = clamp01((k - 0.76) / 0.5), low = clamp01((v + 0.7) / 1.6); return [0.55 * low * d, 0.3 + 0.6 * low, 0.35 + 0.65 * d]; }
    const s = star(u - 0.42, v + 0.2, 0.17); return s < 1 ? [0, 0.25, 1] : NO;
  },
  star(u, v) {
    const s = star(u, v, 0.68); if (s > 1) return NO; const r = Math.hypot(u, v);
    if (s > 0.86) return [0, 0.2, 1]; if (s > 0.78) return NO;
    if (r < 0.2) return [0, 0.2, 1]; if (star(u, v, 0.34) < 1) return star(u, v, 0.28) < 1 ? [0.15, 0.95, 0.2] : NO;
    return [0.95, 0.25 + 0.5 * r, 0.1];
  },
  lantern(u, v) {
    const x = Math.abs(u), pane = (w) => x < w * 0.12 || (x > w * 0.42 && x < w * 0.52) || x > w * 0.9;
    if (v < -0.8) return Math.abs(Math.hypot(u, v + 0.9) - 0.075) < 0.035 ? [0, 0.3, 1] : NO;
    if (v < -0.42) { const w = 0.08 + (v + 0.8) * 0.95; return x < w ? [0.1, 0.35 + 0.5 * (v + 0.8), 0.9] : NO; }
    if (v < -0.34) return x < 0.52 ? [0.9, 0.3, 0] : NO;
    if (v < 0.42) { const w = 0.46 - 0.12 * ((v + 0.34) / 0.76); if (x > w) return NO; if (pane(w)) return [0.9, 0.5, 0]; const g = clamp01(1 - Math.hypot(u * 1.6, v - 0.05) / 0.75); return [0, 0.85 - 0.75 * g, 0.55 + 0.45 * g]; }
    if (v < 0.5) return x < 0.42 ? [0.9, 0.3, 0] : NO;
    if (v < 0.72) return x < 0.38 - (v - 0.5) * 1.1 ? [0.1, 0.6, 0.9] : NO;
    return v < 0.95 && x < 0.035 ? [0, 0.3, 1] : NO;
  },
  tree(u, v) {
    if (star5(u, v + 0.77, 0.2) < 1) return [0, 0.2, 1];
    for (const [a, b, w] of [[-0.68, -0.18, 0.36], [-0.36, 0.24, 0.52], [0.02, 0.7, 0.7]]) if (v > a && v < b && Math.abs(u) < ((v - a) / (b - a)) * w) {
      for (const [x, y] of [[-0.1, -0.3], [0.14, 0.06], [-0.24, 0.12], [-0.34, 0.56], [0.06, 0.42], [0.4, 0.58]]) if (Math.hypot(u - x, v - y) < 0.06) return [0, 1, 0.25];
      return [0.95, 0, 0.35 + 0.65 * ((v - a) / (b - a))]; }
    return v >= 0.7 && v < 0.92 && Math.abs(u) < 0.08 ? [0, 0.7, 0.9] : NO;
  },
  flower(u, v) {
    const r = Math.hypot(u, v), a = Math.atan2(v, u); if (r < 0.2) return [0, 0.25, 1];
    const p = 0.3 + 0.65 * Math.pow(Math.abs(Math.cos(a * 3)), 0.6); if (r > p) { const q = 0.25 + 0.62 * Math.pow(Math.abs(Math.sin(a * 3)), 0.8); return r < q ? [0.85, 0.35, 0] : NO; }
    return [0.05, 0.45 + 0.55 * (1 - r), 0.1 + 0.5 * (1 - r)];
  },
};
const ANGLES = [15, 75, 0].map((d) => (d * Math.PI) / 180);
/** Prints a decoration in dots around (cx, cy); q 0 to 1 = how much of the ink is on, spreading out from the middle. */
function print(g, shape, cx, cy, R, q, turn = 0) {
  const cell = R / 25, n = Math.ceil((R * 1.45) / cell), tc = Math.cos(-turn), ts = Math.sin(-turn);
  [2, 0, 1].forEach((i) => {
    const c = Math.cos(ANGLES[i]), s = Math.sin(ANGLES[i]), on = q * 1.7 - 0.12 * i; g.fillStyle = CMYK[i]; g.beginPath();
    for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) {
      const x = (a * c - b * s) * cell, y = (a * s + b * c) * cell, u = (x * tc - y * ts) / R, v = (x * ts + y * tc) / R; if (Math.abs(u) > 1 || Math.abs(v) > 1) continue;
      const k = shape(u, v)[i]; if (k <= 0.03) continue; const r = cell * 0.62 * Math.sqrt(k) * out((on - Math.hypot(u, v) * 0.7) / 0.5); if (r < 0.3) continue;
      g.moveTo(cx + x + r, cy + y); g.arc(cx + x, cy + y, r, 0, TAU);
    }
    g.fill();
  });
}

/** One firework in dots: e 0 to 1 through its life. */
function burst(g, x, y, R, e, cols, seed, quiet) {
  const grow = out(e * 1.5), fade = 1 - clamp01((e - 0.62) / 0.38), rays = 22; if (fade <= 0) return;
  g.save(); g.globalAlpha *= fade;
  for (let i = 0; i < rays; i++) { const a = (i / rays) * TAU + seed, len = i % 2 ? 1 : 0.68; g.fillStyle = cols[(i + seed) % cols.length | 0]; g.beginPath();
    for (let j = 2; j <= 9; j++) { const d = (j / 9) * len * R * grow, r = R * 0.03 * (0.35 + (j / 9) * 0.9), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d + R * 0.1 * e * e * (j / 9); const z = r * quiet(px, py); if (z < 0.4) continue; g.moveTo(px + z, py); g.arc(px, py, z, 0, TAU); }
    g.fill(); }
  g.restore();
}
const SKY = [[0.16, 0.16, 0.3], [0.84, 0.12, 0.26], [0.93, 0.42, 0.22], [0.05, 0.48, 0.2], [0.5, 0.07, 0.17], [0.15, 0.9, 0.24], [0.86, 0.88, 0.27]];
function fireworks(g, W, H, t, L, quiet) {
  const m = Math.min(W, H), cols = inks(L);
  SKY.forEach(([x, y, r], i) => { const life = 2.6, at = t == null ? 0.42 + rnd(i) * 0.16 : ((t - i * 0.38) % (life + 0.9)) / life; if (at <= 0 || at >= 1) return; burst(g, x * W, y * H, r * m, at, cols, i * 2, quiet); });
}
/** Cut paper falling (or lying still). */
function confetti(g, W, H, t, L, quiet, n = 90) {
  const m = Math.min(W, H), cols = inks(L);
  for (let i = 0; i < n; i++) { const s = m * (0.012 + 0.016 * rnd(i + 5)), fall = t == null ? 0 : (t * (0.05 + 0.06 * rnd(i + 9))), y = (((rnd(i + 40) + fall) % 1.1) - 0.05) * H, x = rnd(i + 80) * W + (t == null ? 0 : Math.sin(t * 1.4 + i) * m * 0.02), k = quiet(x, y); if (k <= 0.05) continue;
    g.save(); g.globalAlpha *= k * (t == null ? 1 : clamp01(t * 2 - rnd(i))); g.translate(x, y); g.rotate(rnd(i + 3) * TAU + (t || 0) * (rnd(i) - 0.5) * 3); g.fillStyle = cols[i % cols.length];
    if (i % 3) g.fillRect(-s, -s * 0.45, s * 2, s * 0.9); else { g.beginPath(); g.arc(0, 0, s * 0.7, 0, TAU); g.fill(); } g.restore(); }
}
/** Small dots like stars, twinkling. */
function dust(g, W, H, t, L, quiet) {
  const m = Math.min(W, H), cols = inks(L);
  for (let i = 0; i < 70; i++) { g.save(); g.globalAlpha *= quiet(rnd(i + 20) * W, rnd(i + 60) * H) * (0.3 + 0.5 * rnd(i)) * (t == null ? 1 : clamp01(t * 1.5 - rnd(i + 7)) * (0.65 + 0.35 * Math.sin(t * 2.2 + i * 1.7))); g.fillStyle = cols[i % cols.length]; g.beginPath(); g.arc(rnd(i + 20) * W, rnd(i + 60) * H, m * (0.0025 + 0.005 * rnd(i + 90)), 0, TAU); g.fill(); g.restore(); }
}

let plate = null;
/** The big number or word: three plates of ink sliding into place, a hair out of register at the end. */
function plates(g, text, box, t, L, font) {
  const lay = (s) => { g.font = font(s); return g.measureText(text); }; let s = box.h * 0.98; const w0 = lay(s).width; if (w0 > box.w) s *= box.w / w0;
  const w = lay(s).width, cw = Math.ceil(w + s), ch = Math.ceil(s * 1.8), p = t == null ? 1 : out((t - 0.1) / 1.3), off = s * (0.022 + 0.55 * (1 - p));
  plate = plate || document.createElement('canvas'); plate.width = cw; plate.height = ch;
  const k = plate.getContext('2d'); k.font = font(s); k.textAlign = 'center'; k.textBaseline = 'middle'; k.globalAlpha = clamp01(p * 2.5);
  k.globalCompositeOperation = L.light ? 'multiply' : 'screen';
  CMYK.forEach((c, i) => { const a = -Math.PI / 2 + (i * TAU) / 3; k.fillStyle = c; k.fillText(text, cw / 2 + Math.cos(a) * off, ch / 2 + Math.sin(a) * off); });
  g.drawImage(plate, box.x + (box.w - cw) / 2, box.y + (box.h - ch) / 2);
}

/** The number while it counts: every figure in a place of its own, so nothing jumps sideways, the plates apart while it runs. */
function counting(g, k, box, t, L, font) {
  const wide = (s) => { g.font = font(s); return Math.max(...[...'0123456789', ...k.text].map((c) => g.measureText(c).width)) * 0.97; }, figs = [...k.text], at0 = box.h * 0.98, s = Math.min(at0, (at0 * box.w) / (wide(at0) * figs.length)), cell = wide(s);
  const on = out((t - 0.1) / 0.6), hit = t >= k.land ? 1 - clamp01((t - k.land) / 0.7) : 0, off = s * (0.022 + 0.4 * (1 - on) + 0.05 * k.speed + 0.16 * hit * hit), cw = Math.ceil(cell * figs.length + s), ch = Math.ceil(s * 1.8);
  plate = plate || document.createElement('canvas'); plate.width = cw; plate.height = ch;
  const c = plate.getContext('2d'); c.font = font(s); c.textAlign = 'center'; c.textBaseline = 'middle'; c.globalAlpha = clamp01(on * 2); c.globalCompositeOperation = L.light ? 'multiply' : 'screen';
  /* once it has landed the figures close up, as in the finished picture */
  const close = out((t - k.land) / 0.8), ws = figs.map((f) => c.measureText(f).width), all = ws.reduce((x, y) => x + y, 0); let left = -all / 2;
  const at = ws.map((w, j) => { const own = left + w / 2; left += w; return (j - (figs.length - 1) / 2) * cell * (1 - close) + own * close; });
  CMYK.forEach((ink, i) => { const a = -Math.PI / 2 + (i * TAU) / 3; c.fillStyle = ink; figs.forEach((f, j) => c.fillText(f, cw / 2 + at[j] + Math.cos(a) * off, ch / 2 + Math.sin(a) * off)); });
  const z = 1 + 0.07 * hit * hit; g.drawImage(plate, box.x + box.w / 2 - (cw * z) / 2, box.y + box.h / 2 - (ch * z) / 2, cw * z, ch * z);
}
/** Under it while it counts: a short line and one ink dot for every step (forty at most). They go when it lands. */
function track(g, k, box, t, L, line, font, rtl) {
  const q = clamp01((t - 0.3) / 0.5) * (1 - clamp01((t - k.land + 0.1) / 0.35)); if (q <= 0) return;
  const n = Math.min(40, k.of + 1), on = Math.round(k.p * (n - 1)), step = box.w / n, r = Math.min(step * 0.3, box.m * 0.011), s = box.m * 0.05;
  g.save(); g.globalAlpha *= q;
  if (line) { g.font = font(s); g.fillStyle = L.text; g.textAlign = 'center'; g.textBaseline = 'top'; g.direction = rtl ? 'rtl' : 'ltr'; g.fillText(line, box.x + box.w / 2, box.y, box.w); }
  const y = box.y + (line ? s * 2.1 : s * 0.5); for (let i = 0; i < n; i++) { const lit = i <= on; g.fillStyle = lit ? CMYK[i % 3] : L.text; g.globalAlpha = q * (lit ? 1 : 0.22); g.beginPath(); g.arc(box.x + step * ((rtl ? n - 1 - i : i) + 0.5), y, lit ? r * (i === on ? 1.7 : 1.15) : r * 0.7, 0, TAU); g.fill(); }
  g.restore();
}

/**
 * The decoration, the big number and where the words go.
 * o: { art, big, t, x, y, w, h = the part that is free for words and logo, L, font(size), need(box) = how tall the words are, logo = the logo's box or null,
 *      count = the number it counts up from (occasions.js countAt), line = the words while it counts }
 * Gives the box for the words.
 */
export const hasHero = (o) => !!(o.big || SHAPES[o.art]);
export function greeting(g, W, H, o) {
  const { L, t } = o, shape = SHAPES[o.art], wide = W > H * 1.1, m = Math.min(W, H), hero = hasHero(o), gap = m * 0.05;
  let art = null, words = { x: o.x, y: o.y, w: o.w, h: o.h };
  if (!hero) { /* words alone in the middle */ }
  else
if (wide) { const aw = o.w * 0.44; art = { x: o.rtl ? o.x + o.w - aw : o.x, y: o.y, w: aw, h: o.h }; words = { x: o.rtl ? o.x : o.x + aw + gap, y: o.y, w: o.w - aw - gap, h: o.h }; }
  else { const need = o.need({ x: o.x, y: 0, w: o.w, h: H }), cap = o.big ? m * 0.36 : m * 0.62, ah = Math.min(cap, Math.max(o.h * (o.big ? 0.34 : 0.46), o.h - need - gap)), top = o.y + Math.max(0, (o.h - ah - gap - need) / 2);
    art = { x: o.x, y: top, w: o.w, h: ah }; words = { x: o.x, y: top + ah + gap, w: o.w, h: o.y + o.h - top - ah - gap }; }
  /* nothing flies through the words or the logo */
  const tall = Math.min(words.h, o.need(words)), clear = [{ x: words.x, y: wide || !hero ? words.y + (words.h - tall) / 2 : words.y, w: words.w, h: tall }, o.logo].filter(Boolean), soft = m * 0.06;
  const quiet = (x, y) => Math.min(1, ...clear.map((b) => Math.hypot(Math.max(b.x - x, 0, x - b.x - b.w), Math.max(b.y - y, 0, y - b.y - b.h)) / soft));
  const k = o.big && t != null ? countAt(o.count, o.big, t) : null, ft = k ? t - k.land + 0.25 : t; // the party starts when the number lands
  if (o.art === 'fireworks') fireworks(g, W, H, ft, L, quiet); else if (o.art === 'confetti') confetti(g, W, H, k ? Math.max(0, ft) : t, L, quiet); else if (shape) dust(g, W, H, t, L, quiet);
  if (!hero) return words;
  if (k) { counting(g, k, art, t, L, o.font); track(g, k, { x: words.x, y: wide ? words.y + words.h * 0.4 : words.y, w: words.w, m }, t, L, o.line, o.lineFont || o.font, o.rtl); }
  else if (o.big) plates(g, o.big, art, t, L, o.font);
  else { const R = Math.min(art.w, art.h) / 2, swing = o.art === 'lantern' && t != null ? Math.sin(t * 1.5) * 0.07 : 0; print(g, shape, art.x + art.w / 2, art.y + art.h / 2, R, t == null ? 1 : clamp01((t - 0.1) / 1.6), swing); }
  return { ...words, top: !wide };
}
