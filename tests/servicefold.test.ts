import { describe, it, expect } from 'vitest';
import { foldableIds, hiddenByFold, belowCount, foldToLevel, serviceOutline, outlineCounts, outlineText, outlineMatch } from '../src/studio/servicefold';
import { shownCategories, isServiceCat } from '../src/studio/libcats';

const cfg = () => ({
  pages: [{ id: 'web-page' }],
  categories: [
    { id: 'agency', label: { en: 'Agency', ar: 'الوكالة' }, kind: 'service', icon: 'd-bulb', color: '#2a7' },
    { id: 'dm', label: { en: 'Digital Marketing', ar: 'التسويق الرقمي' }, parent: 'agency' },
    { id: 'web', label: { en: 'Websites', ar: 'المواقع' }, parent: 'dm', page: 'web-page' },
    { id: 'social', label: 'Social media', parent: 'dm' },
    { id: 'print', label: { en: 'Print', ar: 'الطباعة' }, kind: 'service', off: true },
    { id: 'signs', label: { en: 'Signage', ar: '' }, parent: 'print' },
    { id: 'office', label: 'Office' },
    { id: 'desk', label: 'Desk', parent: 'office' },
  ],
});
const svcRows = (c: any) => shownCategories(c, '', { all: true }).filter((x) => isServiceCat(c, x.id));

describe('folding the services list', () => {
  it('only rows with something under them fold', () => {
    const c = cfg();
    expect(foldableIds(c, svcRows(c))).toEqual(['agency', 'dm', 'print']);
    expect(foldableIds(c, shownCategories(c, '', { all: true }).filter((x) => !isServiceCat(c, x.id)))).toEqual(['office']);
  });
  it('a folded company hides every level under it', () => {
    const c = cfg(), rows = svcRows(c);
    expect([...hiddenByFold(c, rows, new Set(['agency']))].sort()).toEqual(['dm', 'social', 'web']);
    expect([...hiddenByFold(c, rows, new Set(['dm']))].sort()).toEqual(['social', 'web']);
    expect(hiddenByFold(c, rows, new Set()).size).toBe(0);
  });
  it('fold all and groups only', () => {
    const c = cfg(), rows = svcRows(c);
    expect([...foldToLevel(c, rows, 0)].sort()).toEqual(['agency', 'dm', 'print']);
    expect([...foldToLevel(c, rows, 1)]).toEqual(['dm']);
    expect(belowCount(c, 'agency')).toBe(3);
  });
});

describe('the tree at a glance', () => {
  it('nests the services tree with English, Arabic and marks', () => {
    const c = cfg(), t = serviceOutline(c);
    expect(t.map((x) => x.id)).toEqual(['agency', 'print']);
    expect(t[0]).toMatchObject({ en: 'Agency', ar: 'الوكالة', icon: 'd-bulb', color: '#2a7', depth: 0 });
    expect(t[0].kids[0].kids.map((x: any) => [x.id, x.page])).toEqual([['web', true], ['social', false]]);
    expect(t[1].kids[0]).toMatchObject({ id: 'signs', off: true, ar: '' });
    expect(outlineCounts(t)).toEqual({ companies: 2, groups: 2, services: 2, types: 0, off: 2 });
  });
  it('copies as indented text', () => {
    expect(outlineText(serviceOutline(cfg())).split('\n')).toEqual([
      'Agency / الوكالة', '  - Digital Marketing / التسويق الرقمي', '    - Websites / المواقع', '    - Social media',
      'Print / الطباعة (hidden for now)', '  - Signage (hidden for now)']);
  });
  it('finds in English or Arabic, keeping the branch', () => {
    const [agency, print] = serviceOutline(cfg());
    expect(outlineMatch(agency, 'websit')).toBe(true);
    expect(outlineMatch(agency, 'مواقع')).toBe(true);
    expect(outlineMatch(print, 'websit')).toBe(false);
    expect(outlineMatch(print, '')).toBe(true);
  });
});
