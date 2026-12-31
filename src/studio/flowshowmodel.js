/* The "Big and moving" look of a flow, rules only (no page needed, tests/flowshow.test.ts).
   A flow's design stays what it was (Circle, Vertical timeline, Step path, or the Tabs behaviour); its look says how it is drawn:
     flow.look  ''      follows the site (motion.deco.flowLook: '' = simple, as always, 'show' = big)
                'show'  big and moving, with every item's picture (flowshow.js)
                'plain' simple: small buttons, as always
   flow.auto = seconds each item stays before the next one (0 = waits for a tap); flow.picSide = '' start / 'end'. */

export const FLOW_SHOW = { orbit: 'wheel', path: 'road', timeline: 'story', tabs: 'panels', comb: 'comb' };
/** What a flow is drawn as: 'wheel' | 'road' | 'story' | 'panels', or '' for the simple look. */
export function showKind(cfg, flow, display = '') {
  if (!flow || !(flow.items || []).length) return '';
  if (flow.design === 'comb' && flow.look !== 'plain' && !['tabs', 'reveal'].includes(display || flow.display || 'row')) return 'comb'; // a honeycomb has no small look of its own
  const site = cfg && cfg.motion && cfg.motion.deco && cfg.motion.deco.flowLook, look = flow.look || site || '';
  if (look !== 'show') return '';
  const mode = display || flow.display || 'row';
  return mode === 'tabs' ? 'panels' : mode === 'reveal' ? '' : FLOW_SHOW[flow.design] || '';
}
/** Seconds an item stays; 0 = it waits. The story follows the scroll, so it has none. */
export function autoSecs(flow, kind) {
  if (kind === 'story' || kind === 'comb') return 0;
  const v = flow && flow.auto; if (v === '' || v == null || isNaN(+v)) return 5;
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
