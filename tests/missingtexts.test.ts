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
