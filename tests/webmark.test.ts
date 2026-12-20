import { describe, it, expect } from 'vitest';
import { isMarked, markMany, preferMarked, markFilter, unmarkedInUse, onlyMarkedOn } from '../src/studio/webmark';
import { rulePool } from '../src/studio/smartfill';
import { picsOf, coverOf } from '../src/studio/servicesfill';

const base = (only: boolean): any => ({
  motion: { deco: only ? { picsMarked: 'only' } : {} },
  categories: [{ id: 'uv', label: 'UV', parent: '' }],
  media: [
    { id: 'a', kind: 'image', category: 'uv', added: '2026-01-03', forSite: true },
    { id: 'b', kind: 'image', category: 'uv', added: '2026-01-05' },
    { id: 'c', kind: 'image', category: 'uv', added: '2026-01-04', forSite: true },
  ]
});

describe('For the website mark', () => {
  it('marks and unmarks in bulk and reports changes', () => {
    const cfg = base(false); expect(markMany(cfg.media, ['a', 'b'], true)).toBe(1);
    expect(isMarked(cfg.media[1])).toBe(true);
    expect(markMany(cfg.media, ['a', 'b', 'zzz'], false)).toBe(2);
    expect('forSite' in cfg.media[0]).toBe(false);
  });
  it('filter', () => {
    const [a, b] = base(false).media;
    expect(markFilter(a, 'marked')).toBe(true); expect(markFilter(b, 'marked')).toBe(false);
    expect(markFilter(b, 'unmarked')).toBe(true); expect(markFilter(a, '')).toBe(true);
  });
  it('setting off: nothing changes', () => {
    const cfg = base(false); expect(onlyMarkedOn(cfg)).toBe(false);
    expect(preferMarked(cfg, cfg.media)).toBe(cfg.media);
    expect(picsOf(cfg, cfg.categories[0], 6).sort()).toEqual(['a', 'b', 'c']);
  });
  it('setting on: auto pictures use only marked ones, newest first', () => {
    const cfg = base(true);
    expect(picsOf(cfg, cfg.categories[0], 6)).toEqual(['c', 'a']);
    expect(coverOf(cfg, cfg.categories[0])).toBe('c');
    expect(rulePool(cfg, { cats: ['uv'] }).map((m: any) => m.id)).toEqual(['c', 'a']);
  });
  it('setting on but nothing marked in the group: uses everything, no hole', () => {
    const cfg = base(true); cfg.media.forEach((m: any) => delete m.forSite);
    expect(picsOf(cfg, cfg.categories[0], 6).sort()).toEqual(['a', 'b', 'c']);
  });
  it('lists unmarked pictures in use, only once marking has started', () => {
    const cfg = base(false), usage = new Map([['b', 1], ['a', 1]]);
    expect(unmarkedInUse(cfg, usage).map((m: any) => m.id)).toEqual(['b']);
    cfg.media.forEach((m: any) => delete m.forSite);
    expect(unmarkedInUse(cfg, usage)).toEqual([]);
  });
});
