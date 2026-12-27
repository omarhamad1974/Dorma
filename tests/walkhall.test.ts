import { describe, it, expect } from 'vitest';
import { floorDots, hallPlan, hallSettings, picturesNear, printAt, standAt, walkAt } from '../src/studio/walkhall';

describe('A hero carousel that walks through a hall (walkhall.js)', () => {
  const plan = hallPlan([2, 0, 1]);
  it('hangs one print for each slide and step, left and right in turn, with a gate before each new slide', () => {
    expect(plan.prints.map((q) => [q.slide, q.step])).toEqual([[0, -1], [0, 0], [0, 1], [1, -1], [2, -1], [2, 0]]);
    plan.prints.slice(1).forEach((q, i) => { expect(Math.sign(q.x)).toBe(-Math.sign(plan.prints[i].x)); expect(q.z).toBeLessThan(plan.prints[i].z); });
    expect(plan.gates.map((g) => g.slide)).toEqual([1, 2]);
    plan.gates.forEach((g) => { const n = printAt(plan, g.slide, -1); expect(g.z).toBeLessThan(plan.prints[n - 1].z); expect(g.z).toBeGreaterThan(plan.prints[n].z); });
    expect(printAt(plan, 2, 0)).toBe(5); expect(printAt(plan, 9, 9)).toBe(0); expect(floorDots(plan).length).toBe(30);
  });
  it('is mirrored in Arabic', () => { const ar = hallPlan([2, 0, 1], { rtl: true }); expect(ar.prints[0].x).toBe(-plan.prints[0].x); expect(standAt(ar, 0, 1.7, { rtl: true }).x).toBeCloseTo(-standAt(plan, 0, 1.7).x); });
  it('stands far enough to see the whole print, farther on a narrow screen', () => {
    const wide = standAt(plan, 1, 1.8), tall = standAt(plan, 1, 0.8); expect(wide.z).toBeGreaterThan(plan.prints[1].z + 8); expect(tall.z).toBeGreaterThan(wide.z);
  });
  it('knows where the visitor is at any moment', () => {
    const a = standAt(plan, 0, 1.7), b = standAt(plan, 1, 1.7);
    expect(walkAt(a, b, 0)).toMatchObject({ there: false, veil: 0 }); expect(walkAt(a, b, 0).z).toBeCloseTo(a.z); expect(walkAt(a, b, 1)).toMatchObject({ ...b, there: true });
    expect(walkAt(a, b, 0.499, { far: true }).veil).toBeGreaterThan(0.95); expect(walkAt(a, b, 0.25, { still: true }).z).toBe(a.z); expect(walkAt(null, b, 0)).toMatchObject(b);
  });
  it('loads only the pictures around the visitor, and cleans its settings', () => { expect(picturesNear(plan, 0)).toEqual([0, 1, 2, 3, 4]); expect(hallSettings({ hallBg: 'blue', hallDots: false })).toEqual({ bg: '', gates: true, dots: false, mirror: true }); });
});
