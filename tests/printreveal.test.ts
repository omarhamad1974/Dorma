import { describe, it, expect } from 'vitest';
import { easeEffect, effectMode, effectSeconds, isWeak, scrollAt, scrollFits } from '../src/studio/effectbase.js';
import { coverClip, curveOf, passesOf, printAt, sheetClip } from '../src/studio/printreveal.js';
import { SECTION_BLANK, SECTION_TYPES } from '../src/studio/data.js';
import { TEMPLATES } from '../src/studio/blocks.js';

type Any = any;
const ys = (s: string) => [...s.matchAll(/[\d.]+px ([\d.]+)px/g)].map((m) => +m[1]);

describe('print effects: when they play', () => {
  it('shows the finished part at once with less motion, on a weak device, in the ready-made pages, and on phones when switched off', () => {
    for (const plays of ['', 'scroll', 'tap']) for (const o of [{ reduced: true }, { weak: true }, { prerender: true }]) expect(effectMode({ plays }, o)).toBe('still');
    expect(effectMode({ phones: 'off' }, { phone: true })).toBe('still'); expect(effectMode({ phones: 'off' })).toBe('view');
    expect(effectMode({ plays: 'tap' })).toBe('tap'); expect(effectMode({ plays: 'odd' })).toBe('view');
  });
  it('knows a device to spare', () => { expect(isWeak({ connection: { saveData: true } })).toBe(true); expect(isWeak({ hardwareConcurrency: 2 })).toBe(true); expect(isWeak({ deviceMemory: 4, hardwareConcurrency: 8 })).toBe(false); expect(isWeak(undefined)).toBe(false); });
  it('never takes longer than 4 seconds on a phone', () => { expect(effectSeconds({ seconds: 7 }, true)).toBe(4); expect(effectSeconds({ seconds: 7 })).toBe(7); expect(effectSeconds({ seconds: '' })).toBe(3.2); });
  it('runs from 0 to 1 without going back', () => { let last = 0; for (let i = 0; i <= 100; i++) { const v = easeEffect(i / 100); expect(v).toBeGreaterThanOrEqual(last - 1e-9); last = v; } expect(easeEffect(0)).toBe(0); expect(easeEffect(1)).toBeCloseTo(1); });
  it('follows the scroll, and is finished at the end of the page', () => {
    expect(scrollAt(800, 600, 800)).toBe(0); expect(scrollAt(260, 600, 800)).toBeCloseTo(.5); expect(scrollAt(-100, 600, 800)).toBe(1); expect(scrollAt(500, 600, 800, true)).toBe(1);
    expect(scrollFits(100, 400, 800)).toBe(false); expect(scrollFits(900, 400, 800)).toBe(true);
  });
});
describe('print the webpage', () => {
  const o = { w: 1000, h: 500, dip: 40, passes: 10 };
  it('the printed line only goes down, the paper is never behind it and never leaves the sheet', () => {
    for (const stepped of [true, false]) { let last = -1; for (let i = 0; i <= 200; i++) { const m = printAt(i / 200, { ...o, stepped }); expect(m.line).toBeGreaterThanOrEqual(last - 1e-9); last = m.line; expect(m.end).toBeGreaterThanOrEqual(m.line - 1e-9); expect(m.end).toBeLessThanOrEqual(o.h); expect(m.head).toBeGreaterThanOrEqual(0); expect(m.head).toBeLessThanOrEqual(1); } }
  });
  it('starts with nothing and ends with everything', () => { expect(Math.max(...ys(sheetClip(printAt(0, o))))).toBe(0); const m = printAt(1, o); expect(m.line).toBe(500); expect(Math.min(...ys(sheetClip(m)).slice(2))).toBe(500); expect(new Set(ys(coverClip(m)))).toEqual(new Set([500])); });
  it('the content and the blank paper end on the same curve', () => { const m = printAt(.5, o); expect(ys(sheetClip(m)).slice(2)).toEqual(ys(coverClip(m)).slice(2)); expect(Math.max(...ys(sheetClip(m)))).toBeCloseTo(m.end + m.dip, 0); });
  it('curve 0 is straight, and a faster head crosses more often', () => { expect(curveOf({ curve: 0 }, 900)).toBe(0); expect(curveOf({ curve: 100 }, 340)).toBe(34); expect(passesOf({ speed: 'fast' }, 3)).toBeGreaterThan(passesOf({ speed: 'calm' }, 3)); });
  it('every setting in the studio has a starting value, and both ready sections exist', () => {
    const b = (SECTION_BLANK as Any).printReveal(); (SECTION_TYPES as Any).printReveal.fields.forEach(([k]: Any) => expect(b, k).toHaveProperty(k));
    expect((TEMPLATES as Any[]).filter((t) => t.type === 'printReveal').map((t) => t.id)).toEqual(['print-part', 'print-opening']);
  });
});
