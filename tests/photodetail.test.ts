import { describe, it, expect } from 'vitest';
import { coverFit, toBox, toPicture, placedOn, hotPoints, lensItems, lensMax, lensZoom, lensShift } from '../src/studio/photodetail';
import { SECTION_TYPES, SECTION_BLANK } from '../src/studio/data';
import { TEMPLATES } from '../src/studio/blocks';

describe('points on a photo', () => {
  it('a point stays on the same thing whatever the crop', () => {
    const fit = coverFit(2000, 1000, 500, 500, 0.5, 0.5); // square crop of a wide photo: the middle half shows
    expect(fit).toMatchObject({ w: 1000, h: 500, x: -250 });
    expect(toBox([0.5, 0.2], fit, 500, 500)).toMatchObject({ x: 0.5, y: 0.2, seen: true });
    expect(toBox([0.1, 0.5], fit, 500, 500).seen).toBe(false);
    expect(toPicture(0.75, 0.3, fit, 500, 500)).toEqual([0.625, 0.3]);
    expect(coverFit(2000, 1000, 500, 500, 0, 0.5).x).toBeCloseTo(0); // focus point on the left
  });
  it('a point placed on another photo is not drawn', () => {
    const p = { title: 'Sign', at: [0.2, 0.3], on: 'a' };
    expect(placedOn(p, 'a')).toEqual([0.2, 0.3]); expect(placedOn(p, 'b')).toBeNull(); expect(placedOn({ at: null }, 'a')).toBeNull(); expect(placedOn({ at: [2, 0] }, 'a')).toBeNull();
    expect(hotPoints({ points: [p, { title: '' }, { title: { en: '', ar: 'لافتة' } }, { title: 'x', hidden: true }] })).toHaveLength(2);
  });
});
describe('magnifying glass', () => {
  it('never enlarges past what the photo holds', () => {
    expect(lensMax(2400, 1200)).toBe(3.2); expect(lensMax(800, 1200)).toBe(0); expect(lensMax(0, 100)).toBe(0); expect(lensMax(9000, 300)).toBe(6);
    expect(lensZoom(5, 3.2)).toBe(3.2); expect(lensZoom(2, 3.2)).toBe(2); expect(lensZoom(3, 0)).toBe(0);
  });
  it('shows under its middle what is under its middle', () => {
    const fit = { w: 1000, h: 500, x: -100, y: 0 }, s = lensShift(300, 200, fit, 3, 240);
    expect((120 - s.x) / s.w).toBeCloseTo((300 + 100) / 1000); expect((120 - s.y) / s.h).toBeCloseTo(200 / 500);
    expect(lensItems({ items: [{ media: 'a' }, { media: '' }, { media: 'b', hidden: true }] })).toHaveLength(1);
  });
});
it('both sections are in the studio with ready designs', () => {
  for (const [type, id] of [['hotspots', 'photo-points'], ['magnifier', 'photo-lens']]) {
    const b: any = (SECTION_BLANK as any)[type](), keys = (SECTION_TYPES as any)[type].fields.map((f: any) => f[0]);
    Object.keys(b).forEach((k) => expect(keys, k).toContain(k)); expect((TEMPLATES as any).find((t: any) => t.id === id).type).toBe(type);
  }
});
