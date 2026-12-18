import { describe, expect, it } from 'vitest';
import { languageGaps, gapCounts, gapPlaces, fillGap, siteTexts } from '../src/studio/langcheck';
import { SECTION_TYPES } from '../src/studio/data';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const site = (): Any => ({
  site: { languages: 'both', homePage: 'home' },
  pages: [
    { id: 'home', nav: true, title: { en: 'Home', ar: 'الرئيسية' }, sections: [
      { id: 's1', type: 'hero', eyebrow: '', title: { en: '', ar: '' }, lede: { en: 'We print', ar: '' }, num: '' },
      { id: 's2', type: 'accordion', title: { en: 'FAQ', ar: 'أسئلة' }, items: [{ title: { en: '', ar: 'سؤال' }, text: '' }] },
      { id: 's3', type: 'hero', ctaBlock: { show: false, text: 'Talk to us' }, title: { en: 'X', ar: 'س' } },
    ] },
  ],
  modals: [], flows: [], posts: [], blocks: [],
});

describe('missing texts', () => {
  it('lists empty boxes only when asked, and never fact or optional boxes by default', () => {
    expect(languageGaps(site(), SECTION_TYPES).rows.some((r: Any) => r.need === 'both')).toBe(false);
    const { rows } = languageGaps(site(), SECTION_TYPES, { empty: true });
    const empty = rows.filter((r: Any) => r.need === 'both');
    expect(empty.some((r: Any) => r.sec === 's1' && r.key === 'title')).toBe(true);
    expect(empty.some((r: Any) => r.key === 'num')).toBe(false); // a fact
    expect(empty.some((r: Any) => r.key === 'eyebrow')).toBe(false); // optional
    expect(languageGaps(site(), SECTION_TYPES, { empty: true, optional: true }).rows.some((r: Any) => r.need === 'both' && r.key === 'eyebrow')).toBe(true);
  });
  it('rows carry the list entries around a box, for Go there', () => {
    const { rows } = languageGaps(site(), SECTION_TYPES, { empty: true });
    const q = rows.find((r: Any) => r.sec === 's2' && r.need === 'en');
    expect(q).toBeTruthy();
    expect(q.owners.length).toBe(1);
    expect(q.owners[0]).toBe(q.obj); // the card that holds the box
  });
  it('counts, places and writing one language at a time', () => {
    const { rows } = languageGaps(site(), SECTION_TYPES, { empty: true });
    const c = gapCounts(rows);
    expect(c.all).toBe(c.ar + c.en + c.both);
    expect(gapPlaces(rows)[0].name).toBe('Page: Home');
    const e = rows.find((r: Any) => r.need === 'both' && r.key === 'title');
    fillGap(e, 'Hello', 'en'); fillGap(e, 'مرحبا', 'ar');
    expect(e.obj.title).toEqual({ en: 'Hello', ar: 'مرحبا' });
  });
  it('a hidden call to action does not break the list', () => {
    expect(() => siteTexts(site(), SECTION_TYPES)).not.toThrow();
    expect(siteTexts(site(), SECTION_TYPES, { hidden: true }).some((r: Any) => r.en === 'Talk to us')).toBe(true);
  });
});

import { fillPlan, requestsNeeded } from '../src/studio/fillmissing';
describe('whole site fill', () => {
  it('counts requests one place at a time', () => {
    const box = (i: number, top: string): Any => ({ id: 'b' + i, obj: {}, key: 'text', kind: 'area', label: 'Text', where: top, top, en: '', ar: '' });
    const boxes = [box(1, 'Page: A'), box(2, 'Page: B'), box(3, 'Page: C')];
    const { rows } = fillPlan(boxes, { arabic: false });
    expect(requestsNeeded(rows, { arabic: false })).toBe(1);
    expect(requestsNeeded(rows, { arabic: false, by: (r: Any) => r.box.top })).toBe(3);
  });
  it('a flow panel button label can stay empty', () => {
    const { rows } = fillPlan([{ id: 'x', obj: {}, key: 'ctaLabel', kind: 'text', label: 'Panel button label', where: 'Flow', en: '', ar: '' }] as Any);
    expect(rows[0].role).toBe('optional');
  });
});

import { wordCount, partWords, PARTS } from '../src/studio/svctexts';
import { applyWritten } from '../src/studio/svcrefs.js';
describe('service texts', () => {
  it('counts words and reads the ranges', () => {
    expect(wordCount('We plan, **print** and build.')).toBe(5);
    expect(wordCount('نطبع ونصمم')).toBe(2);
    expect(wordCount('')).toBe(0);
    expect(partWords('text', { svcWrite: { brief: [20, 30] } })).toEqual([20, 30]); // older saves
    expect(partWords('text', { lengths: { brief: { en: [20, 30], ar: [15, 25] } } }, 'ar')).toEqual([15, 25]);
    expect(partWords('desc', {})).toEqual([100, 150]);
    expect(partWords('short', {})).toBe(null);
    expect(PARTS.map((p) => p.write)).toEqual(['nameAr', 'short', 'brief', 'desc']);
  });
  it('fill only keeps words already written', () => {
    const cfg: Any = { categories: [{ id: 's', label: 'Print', text: { en: 'Mine', ar: '' } }] };
    applyWritten(cfg, [{ id: 's', part: 'brief', en: 'AI English', ar: 'عربي', use: true }], { arabic: true, fillOnly: true });
    expect(cfg.categories[0].text).toEqual({ en: 'Mine', ar: 'عربي' });
  });
});
