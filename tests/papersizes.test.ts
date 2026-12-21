import { describe, it, expect } from 'vitest';
import { A_SIZES, B_SIZES, ENVELOPE_SIZES, sizeEntry, shownSizes, fmtLength, sizeText, unitsFor, relations, layoutSizes, startIndex, briefNote, sizeGaps } from '../src/studio/papersizes.js';
import { TEMPLATES } from '../src/studio/blocks.js';

const sec = (extra = {}) => ({ sizes: A_SIZES.map(sizeEntry), ...extra });

describe('paper sizes guide', () => {
  it('keeps the ISO sizes in centimetres', () => {
    const a4 = A_SIZES.find((s: any) => s.name === 'A4')!;
    expect([a4.w, a4.h]).toEqual([21, 29.7]);
    expect(A_SIZES.map((s: any) => s.name)).toEqual(['A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7']);
    expect(B_SIZES.length).toBe(7);
    expect(ENVELOPE_SIZES.map((s: any) => s.name)).toContain('DL');
  });

  it('shows only complete sizes, short side first', () => {
    const list = shownSizes({ sizes: [{ name: 'X', w: 30, h: 20 }, { name: '', w: 1, h: 1 }, { name: 'H', w: 1, h: 2, hidden: true }, { name: 'Z', w: 0, h: 3 }] });
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ name: 'X', w: 20, h: 30 });
  });

  it('writes lengths in cm, mm and inches', () => {
    expect(fmtLength(29.7, 'cm')).toBe('29.7');
    expect(fmtLength(29.7, 'mm')).toBe('297');
    expect(fmtLength(21, 'in')).toBe('8.27');
    const a4 = { w: 21, h: 29.7 };
    expect(sizeText(a4)).toBe('21 × 29.7');
    expect(sizeText(a4, 'mm', 'landscape')).toBe('297 × 210');
  });

  it('centimetres are the main unit unless set', () => {
    expect(unitsFor({})).toEqual({ main: 'cm', also: [] });
    expect(unitsFor({ unit: 'cm', alsoUnits: 'mm, in, cm, zz' })).toEqual({ main: 'cm', also: ['mm', 'in'] });
  });

  it('finds the half and double neighbours', () => {
    const list = shownSizes(sec());
    const a4 = list.find((s: any) => s.name === 'A4')!;
    expect(relations(a4, list)).toEqual({ halfOf: 'A3', doubleOf: 'A5' });
    expect(relations(list[0], list)).toEqual({ halfOf: '', doubleOf: 'A1' });
  });

  it('draws to scale, nested from one corner or side by side', () => {
    const list = shownSizes(sec());
    const n = layoutSizes(list, { W: 600, H: 420 });
    expect(n.rects[0].name).toBe('A0');
    expect(n.rects.every((r: any) => r.x === 0 && Math.abs(r.y + r.h - 420) < 0.01)).toBe(true);
    const a4 = n.rects.find((r: any) => r.name === 'A4')!, a3 = n.rects.find((r: any) => r.name === 'A3')!;
    expect(a3.w * a3.h / (a4.w * a4.h)).toBeCloseTo(2, 1);
    const rtl = layoutSizes(list, { W: 600, H: 420, rtl: true });
    expect(rtl.rects.every((r: any) => Math.abs(r.x + r.w - 600) < 0.01)).toBe(true);
    const row = layoutSizes(list.slice(3), { view: 'row', W: 600, H: 420 });
    const last = row.rects[row.rects.length - 1];
    expect(last.x + last.w).toBeLessThanOrEqual(600.01);
    expect(layoutSizes([], {}).rects).toEqual([]);
  });

  it('starts on the chosen size, else A4, else the middle', () => {
    const list = shownSizes(sec());
    expect(list[startIndex({ start: 'a3' }, list)].name).toBe('A3');
    expect(list[startIndex({}, list)].name).toBe('A4');
    expect(startIndex({}, [{ name: 'X' }, { name: 'Y' }, { name: 'Z' }])).toBe(1);
  });

  it('hands a clear line to the brief form', () => {
    expect(briefNote({ name: 'A4', w: 21, h: 29.7 })).toBe('Paper size: A4 (21 × 29.7 cm, portrait)');
    expect(briefNote({ name: { en: 'A5', ar: 'A5' }, w: 14.8, h: 21 }, 'cm', 'landscape', { size: 'مقاس الورق', unit: 'سم', orient: 'عرضي' })).toBe('مقاس الورق: A5 (21 × 14.8 سم, عرضي)');
  });

  it('flags sizes the editor must finish', () => {
    expect(sizeGaps(sec())).toEqual([]);
    const g = sizeGaps({ sizes: [{ name: 'A4', w: 21, h: 29.7 }, { name: 'a4', w: 0, h: 1 }, { name: '', w: 1, h: 1 }] });
    expect(g.map((x: any) => x.why)).toEqual(['same name as another size', 'width and height in cm are needed', 'no name']);
  });

  it('ready templates: sizes guides and paper types without weights', () => {
    const ids = TEMPLATES.map((t: any) => t.id);
    for (const id of ['paper-sizes', 'paper-sizes-b', 'paper-sizes-envelopes', 'paper-types', 'brief-size', 'brief-paper']) expect(ids).toContain(id);
    const t: any = TEMPLATES.find((x: any) => x.id === 'paper-types');
    expect(t.type).toBe('materials');
    const s: any = t.make();
    expect(s.items).toHaveLength(9);
    expect(JSON.stringify(s.items)).not.toMatch(/gsm|g\/m|جم/i);
  });
});
