/* ================= HONEYCOMB · RULES =================
   Where the hexagons stand: a middle one with the others around it, wide enough for a page and never more than three rows;
   on a narrow place two by two. Hexagons have a point at each side; the unit is one hexagon's width across and one
   hexagon's height down. Pure (tests/honeycomb.test.ts); drawn by honeycombsite.js for the Services design "Honeycomb"
   and the flow design "Honeycomb". Also: which folders the Services design "Folders" shows and their colours. */

/** A hexagon's height for a width of 1. */
export const HEX = 0.866;
/** Hexagons smaller than this (px) can't hold a name: the narrow plan is used. */
export const SMALLEST = 168;
const RING = [[-1, -0.5], [1, -0.5], [-1, 0.5], [1, 0.5], [0, -1], [0, 1]];

/** The places of n hexagons around a middle one: [col, row], the middle is [0, 0]. */
function around(n) {
  if (n === 1) return [[1, 0.5]];
  if (n === 2) return [[-1, -0.5], [1, 0.5]];
  if (n === 3) return [[-1, -0.5], [1, -0.5], [0, 1]];
  const out = RING.slice(0, Math.min(n, 6));
  for (let c = 2; out.length < n; c++) (c % 2 ? [-0.5, 0.5] : [0, -1, 1]).forEach((r) => { out.push([-c, r], [c, r]); });
  return out.slice(0, n);
}
const finish = (cells) => {
  const xs = cells.map((c) => c[0] * 0.75), ys = cells.map((c) => c[1]), x0 = Math.min(...xs), y0 = Math.min(...ys);
  return { cells: cells.map((c, i) => ({ x: xs[i] - x0, y: ys[i] - y0 })), w: Math.max(...xs) - x0 + 1, h: Math.max(...ys) - y0 + 1 };
};
/** cells[0] is the middle one (when `middle`), then the n others in order. w and h = the whole, in hexagons. */
export function combPlan(n, middle = true) {
  if (n < 1 && !middle) return { cells: [], w: 0, h: 0 };
  if (middle) return finish([[0, 0], ...around(n)]);
  const cols = Math.max(1, Math.ceil(n / 2)); // no middle: two rows that fit into each other
  return finish(Array.from({ length: n }, (_, i) => { const c = i % cols, r = Math.floor(i / cols); return [c, r + (c % 2 ? 0.5 : 0)]; }));
}
/** The same for a narrow place: two columns that fit into each other. */
export const combNarrow = (n) => (n < 1 ? { cells: [], w: 0, h: 0 } : finish(Array.from({ length: n }, (_, i) => [i % 2, Math.floor(i / 2) + (i % 2 ? 0.5 : 0)])));
/** The plan for this width, with the size of one hexagon in px. */
export function combFor(n, middle, width, { most = 330 } = {}) {
  const wide = combPlan(n, middle), size = width / wide.w;
  if (size >= SMALLEST || n + (middle ? 1 : 0) < 2) return { ...wide, size: Math.min(most, size), narrow: false };
  const slim = combNarrow(n + (middle ? 1 : 0)); return { ...slim, size: Math.min(most, width / slim.w), narrow: true };
}

/* ---------- folders ---------- */
export const FOLDER_COLOURS = ['#8fc3e8', '#f6cf5b', '#c8393f', '#3f8f6d', '#b79ad6', '#e8895a'];
const isHex = (v) => /^#[\da-f]{6}$/i.test(String(v || ''));
/** Dark or white words on a folder's colour. */
export function inkOn(hex) {
  const l = (v) => { const c = parseInt(v, 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }, h = String(hex).slice(1);
  const L = 0.2126 * l(h.slice(0, 2)) + 0.7152 * l(h.slice(2, 4)) + 0.0722 * l(h.slice(4, 6));
  return 1.05 / (L + 0.05) >= (L + 0.05) / 0.0553 ? '#ffffff' : '#0b1630';
}
/**
 * The folders: one per group. When everything is in one group, each service with its own services becomes a folder.
 * trees = [{ group, tree: [{ item, subs }] }] -> [{ title, text, icon, color, ink, of, tree }]
 */
export function folderList(trees, { colours = '' } = {}) {
  let list = trees.map(({ group, tree }) => ({ of: group, tree }));
  if (list.length === 1 && list[0].tree.filter((t) => t.subs.length).length > 1) {
    const rest = list[0].tree.filter((t) => !t.subs.length);
    list = [...list[0].tree.filter((t) => t.subs.length).map(({ item, subs }) => ({ of: item, tree: subs.map((s) => ({ item: s, subs: [] })) })), ...(rest.length ? [{ of: { ...list[0].of, title: list[0].of.title || '' }, tree: rest }] : [])];
  }
  return list.filter((f) => f.tree.length).map((f, i) => { const own = colours === 'own' && isHex(f.of.iconColor) ? f.of.iconColor : '', color = colours === 'site' ? '' : own || FOLDER_COLOURS[i % FOLDER_COLOURS.length]; return { ...f, color, ink: color ? inkOn(color) : '' }; });
}
