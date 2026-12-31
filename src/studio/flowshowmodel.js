/* The "Big and moving" look of a flow, rules only (no page needed, tests/flowshow.test.ts).
   A flow's design stays what it was (Circle, Vertical timeline, Step path, or the Tabs behaviour); its look says how it is drawn:
     flow.look  ''      follows the site (motion.deco.flowLook: '' = simple, as always, 'show' = big)
                'show'  big and moving, with every item's picture (flowshow.js)
                'plain' simple: small buttons, as always
   flow.auto = seconds each item stays before the next one (0 = waits for a tap); flow.picSide = '' start / 'end'. */

export const FLOW_SHOW = { orbit: 'wheel', path: 'road', timeline: 'story', tabs: 'panels', comb: 'comb', gears: 'gears' };
/** What a flow is drawn as: 'wheel' | 'road' | 'story' | 'panels' | 'comb' | 'gears', or '' for the simple look. */
export function showKind(cfg, flow, display = '') {
  if (!flow || !(flow.items || []).length) return '';
  if (['comb', 'gears'].includes(flow.design) && flow.look !== 'plain' && !['tabs', 'reveal'].includes(display || flow.display || 'row')) return flow.design; // these have no small look of their own
  const site = cfg && cfg.motion && cfg.motion.deco && cfg.motion.deco.flowLook, look = flow.look || site || '';
  if (look !== 'show') return '';
  const mode = display || flow.display || 'row';
  return mode === 'tabs' ? 'panels' : mode === 'reveal' ? '' : FLOW_SHOW[flow.design] || '';
}
/** Seconds an item stays; 0 = it waits. The story follows the scroll, so it has none. */
export function autoSecs(flow, kind) {
  if (kind === 'story' || kind === 'comb') return 0;
  const v = flow && flow.auto; if (v === '' || v == null || isNaN(+v)) return kind === 'gears' ? 3 : 5;
  return +v <= 0 ? 0 : Math.min(60, Math.max(1.5, +v));
}
/** The turn of the wheel (degrees) that brings item i to the pointer, by the shortest way from the turn it has now. */
export function wheelTurn(i, n, now = 0) {
  const want = -(i / Math.max(1, n)) * 360, d = (((want - now) % 360) + 540) % 360 - 180;
  return now + (d === -180 ? 180 : d);
}
/** A smooth line through points [{x,y}]. side = the points go across the page, otherwise down it. */
export function roadPath(pts, side = true) {
  if (!pts.length) return '';
  const r = (v) => Math.round(v * 10) / 10; let d = `M${r(pts[0].x)} ${r(pts[0].y)}`;
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    d += side ? ` C${r(mx)} ${r(a.y)} ${r(mx)} ${r(b.y)} ${r(b.x)} ${r(b.y)}` : ` C${r(a.x)} ${r(my)} ${r(b.x)} ${r(my)} ${r(b.x)} ${r(b.y)}`; }
  return d;
}
/** Does the step path fit across this width, or does it run down the page? */
export const roadAcross = (width, n) => width >= 720 && width / Math.max(1, n) >= 165;

/* ---------- Gearbox: gears that really fit into each other ---------- */
const TEETH = [20, 24, 18, 22, 19, 23];
/** Across the page when every hub can hold its name, otherwise down it with the words beside the gears. */
export const gearsAcross = (width, n) => width >= 760 && width / Math.max(1, n) >= 190;
/**
 * The gears of n steps in a place `width` wide: [{ x, y, r (to the middle of the teeth), z teeth, m (size of a tooth), rest (degrees) }].
 * All teeth have one size, so the middles stand exactly r + r apart, and `rest` puts a tooth into the gap of the gear before.
 * flip = right to left (the first gear on the right). Returns { gears, w, h, across }.
 */
export function gearTrain(n, width, { across = gearsAcross(width, n), flip = false, most = 24 } = {}) {
  const z = Array.from({ length: n }, (_, i) => TEETH[i % TEETH.length]), pts = [{ x: 0, y: 0 }], way = [];
  for (let i = 1; i < n; i++) { const d = (z[i - 1] + z[i]) / 2, s = i % 2 ? 1 : -1, a = across ? s * 0.2 : Math.PI / 2 - s * 0.22; way.push(a); const p = pts[i - 1]; pts.push({ x: p.x + d * Math.cos(a), y: p.y + d * Math.sin(a) }); }
  const out = (i) => z[i] / 2 + 1.1, x0 = Math.min(...pts.map((p, i) => p.x - out(i))), x1 = Math.max(...pts.map((p, i) => p.x + out(i))), y0 = Math.min(...pts.map((p, i) => p.y - out(i))), y1 = Math.max(...pts.map((p, i) => p.y + out(i)));
  const m = Math.min(across ? most : 7.4, width / (x1 - x0)), w = (x1 - x0) * m, rest = [0];
  /* a tooth of one stands where the other has a gap: the two phases along the line between them add up to a half */
  for (let i = 1; i < n; i++) { const a = flip ? Math.PI - way[i - 1] : way[i - 1], p = ((a - rest[i - 1]) * z[i - 1]) / (2 * Math.PI); rest.push(a + Math.PI - ((0.5 - p) * 2 * Math.PI) / z[i]); }
  return { across, w, h: (y1 - y0) * m, gears: pts.map((p, i) => { const x = (p.x - x0) * m; return { x: flip ? w - x : x, y: (p.y - y0) * m, r: (z[i] / 2) * m, z: z[i], m, rest: (rest[i] * 180) / Math.PI }; }) };
}
/** How far gear i has turned (degrees) when the first one has turned `turn`: every next one the other way, by its teeth. */
export const gearTurn = (gears, i, turn) => gears[i].rest + ((i % 2 ? -1 : 1) * turn * gears[0].z) / gears[i].z;
/** The outline of a gear around 0,0; a tooth points to the right at 0 degrees. */
export function gearPath(z, m) {
  const R = (z / 2) * m, top = R + m, low = R - 1.15 * m, step = (2 * Math.PI) / z, f = (v) => Math.round(v * 100) / 100, at = (r, a) => `${f(r * Math.cos(a))} ${f(r * Math.sin(a))}`; let d = '';
  for (let i = 0; i < z; i++) { const a = i * step; d += `${i ? 'L' : 'M'}${at(low, a - step * 0.31)}L${at(top, a - step * 0.13)}L${at(top, a + step * 0.13)}L${at(low, a + step * 0.31)}`; }
  return d + 'Z';
}
