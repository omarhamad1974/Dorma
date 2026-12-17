import { describe, it, expect } from 'vitest';
import { cleanTag, tagFromUrl, withoutTag, tagLink, baseTag, currentTag, rememberTag, resultRows, rangeDays } from '../src/studio/campaigntags.js';

describe('campaign tags', () => {
  it('cleans tags to small letters, numbers and dashes', () => {
    expect(cleanTag('Spring Signs 2027!')).toBe('spring-signs-2027');
    expect(cleanTag('  Café ')).toBe('cafe');
    expect(cleanTag('عرض')).toBe('');
    expect(cleanTag('x'.repeat(60))).toHaveLength(40);
  });
  it('reads, removes and makes tagged links', () => {
    expect(tagFromUrl('https://a.io/Dorma/?c=Spring-Signs#home')).toBe('spring-signs');
    expect(tagFromUrl('https://a.io/Dorma/#home')).toBe('');
    expect(withoutTag('https://a.io/Dorma/?site=x&c=t#about')).toBe('/Dorma/?site=x#about');
    expect(tagLink('https://a.io/Dorma/', { page: 'go-signs', tag: 'spring', network: 'instagram' })).toBe('https://a.io/Dorma/?c=spring-ig#go-signs');
    expect(tagLink('https://a.io/Dorma/', { page: 'home', tag: 'spring' })).toBe('https://a.io/Dorma/?c=spring');
    expect(baseTag('spring-ig')).toBe('spring');
  });
  it('remembers a tag for 30 days', () => {
    const m = new Map<string, string>(); const st = { get: (k: string) => m.get(k) ?? null, set: (k: string, v: string) => { m.set(k, v); } };
    expect(rememberTag(st, 'spring', 1000)).toBe(true);
    expect(currentTag(st, 1000 + 864e5)).toBe('spring');
    expect(currentTag(st, 1000 + 31 * 864e5)).toBe('');
    expect(rememberTag(st, 'Bad Tag', 1000)).toBe(false);
  });
  it('adds up rows, names campaigns and groups networks', () => {
    const rows = [{ tag: 'spring-ig', visits: 10, messages: 1, wishlists: 0, deals: 1, won: 0 }, { tag: 'spring-li', visits: 30, messages: 2, wishlists: 1, deals: 1, won: 1 }, { tag: 'bad tag', visits: 5 }];
    const r = resultRows(rows, [{ tag: 'spring', name: 'Spring signs' }], { group: true });
    expect(r.rows).toHaveLength(1);
    expect(r.rows[0]).toMatchObject({ tag: 'spring', name: 'Spring signs', visits: 40, messages: 3, wishlists: 1, won: 1, rate: 10 });
    expect(resultRows(rows, []).rows.map((x: any) => x.tag)).toEqual(['spring-li', 'spring-ig']);
    expect((r.total as any).visits).toBe(40);
  });
  it('gives date ranges', () => {
    expect(rangeDays(7, new Date('2026-12-17T10:00:00Z'))).toEqual({ from: '2026-12-11', to: '2026-12-17' });
  });
});
