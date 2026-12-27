import { describe, it, expect } from 'vitest';
import { divisionFilter, setDivision, filesFor } from '../src/studio/mediadivision.js';
describe('whose file is it', () => {
  it('starts not sorted, and shared files show under each division', () => {
    const media: Record<string, unknown>[] = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]; expect(media.filter((m) => divisionFilter(m, 'none')).length).toBe(3);
    expect(setDivision(media, ['a', 'b'], 'both')).toBe(2); setDivision(media, ['b'], 'print');
    const see = (f: string) => media.filter((m) => divisionFilter(m, f)).map((m) => m.id).join('');
    expect([see(''), see('print'), see('agency'), see('both'), see('none')]).toEqual(['abc', 'ab', 'a', 'a', 'c']);
    expect(setDivision(media, ['a'], '')).toBe(1); expect(media[0]).toEqual({ id: 'a' }); expect(setDivision(media, ['c'], 'other')).toBe(0);
  });
  it('makes copies for another site once, with a free id and a category that site has', () => {
    const to = { media: [{ id: 'a' }, { id: 'x', copyOf: 'c' }], categories: [{ id: 'web' }] };
    const from = [{ id: 'a', category: 'web', label: 'A', assetId: '2026/a.webp', cutoutId: 'z', division: 'both' }, { id: 'b', category: 'signs', thumb: 'u', thumbId: 't' }, { id: 'c' }];
    expect(filesFor(to, from)).toEqual([{ id: 'a-2', copyOf: 'a', category: 'web', label: 'A', assetId: '2026/a.webp', division: 'both' }, { id: 'b', copyOf: 'b', category: 'unclassified' }]);
    expect(from[0].cutoutId).toBe('z'); expect(to.media.length).toBe(2);
  });
});
