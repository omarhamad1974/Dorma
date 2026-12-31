/* ================= PUZZLE · RULES =================
   The checklist drawn as puzzle pieces (checklist.js, `look: 'puzzle'`): what is chosen snaps together on the board, the
   rest waits loose under it. Pieces go by turns: one with knobs at its sides, the next with knobs above and below, so any
   piece fits beside or under any other, in both reading directions. Pure (tests/puzzle.test.ts); drawn by puzzlesite.js.
   A piece is 100 wide and high; a knob stands KNOB outside it. */
import { inkOn } from './honeycomb';

export const KNOB = 19;
export const PIECE_COLOURS = ['#1787c9', '#f2a516', '#e5287b', '#7440c4', '#2f9e6b', '#e2632c'];
/** Do the knobs stand at the sides (1) or above and below (0)? cell = its place, counted from the start of the board. */
export const sideKnobs = (i, cols) => (Math.floor(i / cols) + (i % cols)) % 2;
/** How many pieces stand beside each other: two on a phone, and never so many that a name can't be read. */
export const boardCols = (width, { least = 190, most = 5 } = {}) => Math.max(2, Math.min(most, Math.floor(width / least)));
/** One side from (0,0) to (100,0); out = 1 a knob outwards (up), -1 a hole. */
const SIDE = (o) => [['C', 14, 2.5, 30, 3.5, 38, 2], ['C', 44, 0.8, 42.5, -4 * o, 40.5, -7 * o], ['C', 37, -13 * o, 42, -KNOB * o, 50, -KNOB * o], ['C', 58, -KNOB * o, 63, -13 * o, 59.5, -7 * o], ['C', 57.5, -4 * o, 56, 0.8, 62, 2], ['C', 70, 3.5, 86, 2.5, 100, 0]];
const r = (v) => Math.round(v * 100) / 100;
/** The outline. Two pieces beside each other share one line exactly: the hole is the knob seen from the other side. */
export function piecePath(sides) {
  const turn = [(x, y) => [x, y], (x, y) => [100 - y, x], (x, y) => [100 - x, 100 - y], (x, y) => [y, 100 - x]]; let d = 'M0 0';
  turn.forEach((at, k) => { const knob = k % 2 ? sides : !sides;
    /* a hole's line is the neighbour's knob turned round, bend and all */
    const line = SIDE(1), list = knob ? line : line.map((_, i) => { const now = line[line.length - 1 - i], before = line[line.length - 2 - i]; return ['C', 100 - now[3], -now[4], 100 - now[1], -now[2], 100 - (before ? before[5] : 0), -(before ? before[6] : 0)]; });
    list.forEach((c) => { const p = [at(c[1], c[2]), at(c[3], c[4]), at(c[5], c[6])]; d += 'C' + p.map((q) => q.map(r).join(' ')).join(' '); }); });
  return d + 'Z';
}
const isHex = (v) => /^#[\da-f]{6}$/i.test(String(v || ''));
/** A piece's colour and the colour of the words on it. colours: '' the ready ones, own = the service's, site = one colour. */
export function pieceColour(row, i, colours = '') {
  if (colours === 'site') return { color: '', ink: '' };
  const color = colours === 'own' && isHex(row.color) ? row.color : PIECE_COLOURS[i % PIECE_COLOURS.length]; return { color, ink: inkOn(color) };
}
