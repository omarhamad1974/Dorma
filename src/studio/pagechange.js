/* ================= PAGE CHANGES · RULES (pure) =================
   Design → Motion → Page changes (cfg.motion.pageChange) and Pages → a page → Page theme → Page change (page.pageChange):
   what visitors see while the site moves from one page to another. A cover closes over the screen, the page is swapped
   behind it, and the cover opens on the new page. The site never reloads, so nothing flashes white.
   This file holds the choices, which one a page gets, and the outlines of the cover at every moment (SVG paths in
   screen pixels). pagechangesite.js draws them with GSAP. No DOM. Tested in tests/pagechange.test.ts. */

export const PAGE_CHANGES = [
  ['none', 'Straight away (no animation)'],
  ['curve', 'Curved curtain rising'],
  ['slant', 'Slanted sweep across'],
  ['columns', 'Columns one after the other'],
  ['ink', 'Ink spreading from where they clicked'],
  ['shape', 'Closing and opening through a shape'],
  ['plates', 'Three colour sheets, like print plates'],
  ['fade', 'Soft fade'],
];
export const PAGE_CHANGES_OWN = [['', 'Same as the site'], ...PAGE_CHANGES];
export const CHANGE_SHOW = [['logo', 'The logo'], ['title', 'The name of the page they are going to'], ['none', 'Nothing']];
export const CHANGE_SHAPES = [['circle', 'Circle'], ['drop', 'Ink drop'], ['diamond', 'Diamond'], ['star', 'Star']];
export const PAGE_CHANGE_DEFAULTS = { style: 'none', color: '', plate1: '#00aeef', plate2: '#ec008c', show: 'logo', shape: 'circle', time: 1.3, phones: true };

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const hex = (v) => typeof v === 'string' && /^#[\da-f]{6}$/i.test(v);
const pick = (v, list, d) => (list.some((x) => x[0] === v) ? v : d);
const clamp = (v, lo, hi, d) => { const n = +v; return v !== '' && v != null && Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };

/**
 * The page an address opens: { id, title }, the same way renderSite reads it ("page/section", "post/…", unknown = home).
 * null = not a page of the site (the studio, a client's page, a price request).
 */
export function pageAt(cfg, address) {
  const id = String(address || '');
  if (/^(admin|for|client|rfq|drop|dish|_blk|_ad)(\/|$)/.test(id)) return null;
  const pages = (cfg && cfg.pages) || [];
  if (/^post\//.test(id)) { const p = ((cfg && cfg.posts) || []).find((x) => x && (x.slug || x.id) === id.slice(5)); return { id, title: (p && p.title) || '' }; }
  const exact = pages.find((p) => p.id === id);
  const base = exact || pages.filter((p) => id.startsWith(p.id + '/')).sort((a, b) => b.id.length - a.id.length)[0];
  return base || pages.find((p) => p.id === ((cfg && cfg.site) || {}).homePage) || pages[0] || null;
}

/**
 * The change to play on the way to a page, or null for none.
 * @param {any} cfg
 * @param {any} page  the page being opened; its own choice wins over the site's
 * @param {{ phone?: boolean, still?: boolean }} [o]  still: this visitor or this page asks for no motion
 */
export function changeFor(cfg, page, { phone = false, still = false } = {}) {
  const M = (cfg && cfg.motion) || {}, S = { ...PAGE_CHANGE_DEFAULTS, ...(isObj(M.pageChange) ? M.pageChange : {}) }, T = (cfg && cfg.theme) || {};
  const style = pick(page && page.pageChange, PAGE_CHANGES, '') || pick(S.style, PAGE_CHANGES, 'none');
  if (style === 'none' || still || (phone && S.phones === false)) return null;
  const color = hex(S.color) ? S.color : hex(T.accent) ? T.accent : '#0072bc';
  return { style, color, colors: style === 'plates' ? [hex(S.plate1) ? S.plate1 : '#00aeef', hex(S.plate2) ? S.plate2 : '#ec008c', color] : [color],
    show: pick(S.show, CHANGE_SHOW, 'logo'), shape: pick(S.shape, CHANGE_SHAPES, 'circle'), time: clamp(S.time, 0.5, 3, 1.3) };
}

const n = (v) => Math.round(v * 10) / 10;
const cl = (v) => Math.max(0, Math.min(1, v));
const box = (x, y, w, h) => `M${n(x)} ${n(y)}H${n(x + w)}V${n(y + h)}H${n(x)}Z`;
/** One layer's own progress: later layers start later and all of them end together. */
export const step = (p, i, count, spread = 0.35) => (count < 2 ? cl(p) : cl((p - (i / (count - 1)) * spread) / (1 - spread)));

/* How far each shape reaches inside its radius: it must be that much bigger to clear the corners of the screen. */
const REACH = { circle: 1, drop: 0.6, diamond: 0.7, star: 0.42 };
/** An outline of a shape around a point; r = its radius. */
export function shapePath(shape, x, y, r) {
  if (r <= 0) return '';
  if (shape === 'diamond') return `M${n(x)} ${n(y - r)}L${n(x + r)} ${n(y)}L${n(x)} ${n(y + r)}L${n(x - r)} ${n(y)}Z`;
  if (shape === 'star') { let d = ''; for (let i = 0; i < 10; i++) { const a = (Math.PI / 5) * i - Math.PI / 2, q = i % 2 ? r * 0.5 : r; d += (i ? 'L' : 'M') + n(x + Math.cos(a) * q) + ' ' + n(y + Math.sin(a) * q); } return d + 'Z'; }
  if (shape === 'drop') { const k = r * 0.75; return `M${n(x)} ${n(y - r)}C${n(x + k * 0.45)} ${n(y - r * 0.62)} ${n(x + k)} ${n(y - r * 0.25)} ${n(x + k)} ${n(y + k * 0.33)}A${n(k)} ${n(k)} 0 1 1 ${n(x - k)} ${n(y + k * 0.33)}C${n(x - k)} ${n(y - r * 0.25)} ${n(x - k * 0.45)} ${n(y - r * 0.62)} ${n(x)} ${n(y - r)}Z`; }
  return `M${n(x - r)} ${n(y)}A${n(r)} ${n(r)} 0 1 1 ${n(x + r)} ${n(y)}A${n(r)} ${n(r)} 0 1 1 ${n(x - r)} ${n(y)}Z`;
}
/** A round ink spot with a wobbly edge; the edge calms down as it grows. */
export function inkPath(x, y, r, wobble = 0.16) {
  if (r <= 0) return '';
  const N = 14, pts = [];
  for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, q = r * (1 + wobble * (Math.sin(i * 2.4 + 1) * 0.6 + Math.sin(i * 5.1) * 0.4)); pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); }
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  let d = ''; for (let i = 0; i < N; i++) { const m = mid(pts[i], pts[(i + 1) % N]); if (!i) { const s = mid(pts[N - 1], pts[0]); d = `M${n(s[0])} ${n(s[1])}`; } d += `Q${n(pts[i][0])} ${n(pts[i][1])} ${n(m[0])} ${n(m[1])}`; }
  return d + 'Z';
}
/** The distance from a point to the furthest corner of the screen. */
export const farCorner = (x, y, w, h) => Math.hypot(Math.max(x, w - x), Math.max(y, h - y));

/**
 * The outline of one layer of the cover (fill rule evenodd).
 * @param {string} style  one of PAGE_CHANGES
 * @param {'in'|'out'} phase  closing over the old page, or opening on the new one
 * @param {number} p  0 to 1. 'in' ends, and 'out' starts, with the whole screen covered
 * @param {{ w: number, h: number, x?: number, y?: number, i?: number, count?: number, rtl?: boolean, shape?: string }} o
 */
export function coverPath(style, phase, p, { w, h, x = w / 2, y = h / 2, i = 0, count = 1, rtl = false, shape = 'circle' }) {
  const full = box(0, 0, w, h), open = phase === 'out';
  const q = cl(p);
  if (open ? q <= 0 : q >= 1) return full;
  if (open ? q >= 1 : q <= 0) return '';
  if (style === 'curve') {
    const e = h * (1 - q), b = Math.sin(Math.PI * q) * Math.min(h * 0.22, w * 0.4);
    return open ? `M0 0H${w}V${n(e)}Q${n(w / 2)} ${n(e + b)} 0 ${n(e)}Z` : `M0 ${h}V${n(e)}Q${n(w / 2)} ${n(e - b)} ${w} ${n(e)}V${h}Z`;
  }
  if (style === 'slant') {
    const s = Math.min(w, h) * 0.45, e = q * (w + s), X = (v) => n(rtl ? w - v : v);
    return open ? `M${X(e)} 0L${X(w + s)} 0L${X(w + s)} ${h}L${X(e - s)} ${h}Z` : `M${X(-s)} 0L${X(e)} 0L${X(e - s)} ${h}L${X(-s)} ${h}Z`;
  }
  if (style === 'columns') {
    const N = w < 700 ? 4 : 7, X = (k) => Math.round((k / N) * w); let d = ''; // whole pixels, so no thin lines show between the columns
    for (let k = 0; k < N; k++) { const f = step(q, rtl ? N - 1 - k : k, N, 0.5), t = open ? h * (1 - f) : h * f; if (t > 0) d += box(X(k), open ? 0 : h - t, X(k + 1) - X(k), t); }
    return d;
  }
  if (style === 'plates') {
    const f = step(q, open ? count - 1 - i : i, count), t = open ? h * (1 - f) : h * f;
    return t > 0 ? box(0, open ? 0 : h - t, w, t) : '';
  }
  if (style === 'ink') {
    const cx = open ? w / 2 : x, cy = open ? h / 2 : y, r = farCorner(cx, cy, w, h) * 1.35 * q;
    return open ? full + inkPath(cx, cy, r) : inkPath(cx, cy, r);
  }
  if (style === 'shape') {
    const r = (farCorner(w / 2, h / 2, w, h) / (REACH[shape] || 1)) * 1.04 * (open ? q : 1 - q);
    return full + shapePath(shape, w / 2, h / 2, r);
  }
  return full; // fade: the whole screen, its strength is what changes
}
