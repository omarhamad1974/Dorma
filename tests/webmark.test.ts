import { describe, it, expect } from 'vitest';
import { isMarked, markMany, preferMarked, markFilter, unmarkedInUse, onlyMarkedOn, strictMarked, markAllows } from '../src/studio/webmark';
import { runHealth } from '../src/studio/health';
import { buildEntries } from '../src/studio/catbuild';
import { rulePool } from '../src/studio/smartfill';
import { picsOf, coverOf } from '../src/studio/servicesfill';

const base = (only: boolean | string): any => ({
  motion: { deco: only ? { picsMarked: only === true ? 'only' : only } : {} },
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
  it('strict: only marked ones, even when that leaves none', () => {
    const cfg = base('strict');
    expect(onlyMarkedOn(cfg)).toBe(true); expect(strictMarked(cfg)).toBe(true);
    expect(rulePool(cfg, { cats: ['uv'] }).map((m: any) => m.id)).toEqual(['c', 'a']);
    cfg.media.forEach((m: any) => delete m.forSite);
    expect(rulePool(cfg, { cats: ['uv'] })).toEqual([]);
    expect(picsOf(cfg, cfg.categories[0], 6)).toEqual([]);
    expect(coverOf(cfg, cfg.categories[0])).toBe('');
  });
  it('strict: a hand-set service cover that is not marked is skipped', () => {
    const cfg = base('strict'); cfg.categories[0].cover = 'b';
    expect(coverOf(cfg, cfg.categories[0])).toBe('c');
    expect(markAllows(cfg, cfg.media[1])).toBe(false); expect(markAllows(base('only'), cfg.media[1])).toBe(true);
    expect(coverOf(base('only'), { ...cfg.categories[0] })).toBe('b');
  });
  it('strict: Build from a category takes marked pictures only', () => {
    const cfg = base('strict');
    const ids = buildEntries(cfg, 'uv', 5).map((e: any) => e.media);
    expect(ids.length).toBeGreaterThan(0); expect(ids.every((id: string) => id === 'a' || id === 'c')).toBe(true);
  });
  it('lists unmarked ones once the setting is on, even with nothing marked', () => {
    const cfg = base(true), usage = new Map([['b', 1]]); cfg.media.forEach((m: any) => delete m.forSite);
    expect(unmarkedInUse(cfg, usage).map((m: any) => m.id)).toEqual(['b']);
  });
});

describe('Health check: pictures not marked For the website', () => {
  const site = (rule: string): any => {
    const cfg = base(rule || false);
    cfg.site = { homePage: 'home' };
    cfg.pages = [{ id: 'home', title: { en: 'Home' }, sections: [{ id: 's1', type: 'photo', media: 'b' }] }];
    return cfg;
  };
  it('one row per unmarked file the site shows, with where it shows and a Mark it action', () => {
    const rows = runHealth(site('')).issues.filter((x: any) => x.id.startsWith('img:unmarked'));
    expect(rows.map((x: any) => x.id)).toEqual(['img:unmarked:b']);
    expect(rows[0].mark).toBe('b'); expect(rows[0].level).toBe('info');
    expect(rows[0].detail).toMatch(/Home/); expect(rows[0].go).toEqual({ panel: 'media', sel: 'b' });
  });
  it('is a warning when automatic pictures prefer marked ones', () => {
    const rows = runHealth(site('only')).issues.filter((x: any) => x.id.startsWith('img:unmarked'));
    expect(rows[0].level).toBe('warn');
  });
  it('"Only marked": the hand-picked file is kept back, so its row says that instead', () => {
    const rows = runHealth(site('strict')).issues;
    expect(rows.some((x: any) => x.id.startsWith('img:unmarked'))).toBe(false);
    expect(rows.find((x: any) => x.id === 'img:held:b')).toMatchObject({ level: 'warn', mark: 'b' });
  });
  it('setting on but nothing marked: one clear row', () => {
    const cfg = site('strict'); cfg.media.forEach((m: any) => delete m.forSite);
    const r = runHealth(cfg).issues.find((x: any) => x.id === 'img:nomarks');
    expect(r && r.level).toBe('error');
  });
});
