import { describe, it, expect } from 'vitest';
import { piecePath, sideKnobs, boardCols, pieceColour, PIECE_COLOURS, KNOB } from '../src/studio/puzzle';
import { gearTrain, gearTurn, gearPath, gearsAcross, showKind, autoSecs } from '../src/studio/flowshowmodel';
import { inkOn } from '../src/studio/honeycomb';

const nums = (d: string) => (d.match(/-?[\d.]+/g) || []).map(Number);
/** The points of one side (0 top, 1 right, 2 bottom, 3 left), handles included. */
const side = (d: string, k: number) => { const v = nums(d), pts: number[][] = []; for (let i = 0; i < v.length; i += 2) pts.push([v[i], v[i + 1]]); return pts.slice(k * 18, k * 18 + 19); };
describe('puzzle', () => {
  it('every piece fits beside and under its neighbour, exactly', () => {
    const near = (a: number[][], b: number[][]) => a.forEach((p, i) => { expect(p[0]).toBeCloseTo(b[i][0], 1); expect(p[1]).toBeCloseTo(b[i][1], 1); });
    [0, 1].forEach((s) => { const a = piecePath(s), b = piecePath(1 - s);
      near(side(a, 1), side(b, 3).map(([x, y]) => [x + 100, y]).reverse()); near(side(a, 2), side(b, 0).map(([x, y]) => [x, y + 100]).reverse()); });
    expect(Math.max(...nums(piecePath(1)))).toBeCloseTo(100 + KNOB, 0);
  });
  it('neighbours are always of the other kind, also on the next row', () => {
    for (const cols of [2, 3, 4, 5]) for (let i = 0; i < 20; i++) { if ((i + 1) % cols) expect(sideKnobs(i, cols)).not.toBe(sideKnobs(i + 1, cols)); expect(sideKnobs(i, cols)).not.toBe(sideKnobs(i + cols, cols)); }
    expect(boardCols(340)).toBe(2); expect(boardCols(1200)).toBe(5); expect(boardCols(0)).toBe(2);
  });
  it('colours can be read', () => {
    PIECE_COLOURS.forEach((c, i) => expect(pieceColour({}, i)).toEqual({ color: c, ink: inkOn(c) })); expect(pieceColour({ color: '#112233' }, 0, 'own').color).toBe('#112233'); expect(pieceColour({ color: 'x' }, 1, 'own').color).toBe(PIECE_COLOURS[1]); expect(pieceColour({}, 0, 'site').color).toBe('');
  });
});
describe('gearbox', () => {
  it('gears touch without running into each other, a tooth in every gap, whatever they turn', () => {
    for (const across of [true, false]) for (const flip of [true, false]) for (let n = 1; n <= 9; n++) { const t = gearTrain(n, 1100, { across, flip }), g = t.gears; expect(g).toHaveLength(n); expect(t.w).toBeLessThanOrEqual(1100.01);
      g.forEach((a, i) => { expect(a.x - a.r).toBeGreaterThanOrEqual(-0.01); expect(a.x + a.r).toBeLessThanOrEqual(t.w + 0.01); expect(a.y + a.r).toBeLessThanOrEqual(t.h + 0.01);
        g.slice(i + 1).forEach((b, j) => { const d = Math.hypot(a.x - b.x, a.y - b.y); if (j) expect(d).toBeGreaterThan(a.r + b.r + a.m * 2); else { expect(d).toBeCloseTo(a.r + b.r);
          [0, 37, 200].forEach((turn) => { const way = Math.atan2(b.y - a.y, b.x - a.x), ph = (k: number, w: number) => ((w - (gearTurn(g, k, turn) * Math.PI) / 180) * g[k].z) / (2 * Math.PI), s = ph(i, way) + ph(i + 1, way + Math.PI); expect(Math.abs(s - Math.floor(s) - 0.5)).toBeLessThan(1e-6); }); } }); }); }
  });
  it('is a design of its own, runs by itself, goes down the page on phones', () => {
    const f = { design: 'gears', items: [{}] }; expect(showKind({}, f)).toBe('gears'); expect(showKind({}, { ...f, look: 'plain' })).toBe(''); expect(autoSecs({}, 'gears')).toBe(3); expect(autoSecs({ auto: 0 }, 'gears')).toBe(0);
    expect(gearsAcross(1100, 5)).toBe(true); expect(gearsAcross(360, 3)).toBe(false); expect(gearPath(20, 5).match(/L|M/g)).toHaveLength(80);
  });
});
