import { describe, it, expect } from 'vitest';
import { bankOf, pickLine, lineById, applyBankLines, lineCount } from '../src/studio/sentencebank';
import { applyServicesTree, carouselFromCategory } from '../src/studio/servicesfill';
import { subtitleFor, SUB_SAMPLE } from '../src/studio/videotemplates';

const cfg = (): any => ({
  categories: [
    { id: 'agency', label: 'Agency', kind: 'service' },
    { id: 'digital', label: 'Digital', parent: 'agency', lines: [{ id: 'l1', text: { en: 'Grow online', ar: 'انمُ على الإنترنت' } }, { id: 'l2', text: { en: 'Be found', ar: 'كن ظاهراً' } }, { id: 'l3', text: '', hidden: false }] },
    { id: 'web', label: 'Web', parent: 'digital', text: 'Sites' },
    { id: 'seo', label: 'SEO', parent: 'digital', lines: [{ id: 'l4', text: { en: 'Top of search', ar: 'أول البحث' } }, { id: 'l5', text: { en: 'Hidden', ar: '' }, hidden: true }] },
  ],
  media: [], modals: [], flows: [],
  pages: [{ id: 'p', category: 'digital', sections: [{ id: 'c1', type: 'heroCarousel', slides: [{ title: 'a', lede: 'typed', bankLine: 'auto' }, { title: 'b', lede: 'x', bankLine: 'l4' }, { title: 'c', lede: 'keep' }] }] }],
});

describe('sentence bank', () => {
  it('uses its own sentences, else borrows from above; skips empty and hidden ones', () => {
    expect(bankOf(cfg(), 'seo').map((l: any) => l.id)).toEqual(['l4']);
    expect(bankOf(cfg(), 'web').map((l: any) => l.id)).toEqual(['l1', 'l2']);
    expect(bankOf(cfg(), 'agency')).toEqual([]);
    expect(lineCount(cfg().categories[1])).toBe(2);
  });
  it('automatic picks go round and differ from slide to slide', () => {
    const a = pickLine(cfg(), 'web', 0, 's'), b = pickLine(cfg(), 'web', 1, 's');
    expect(a).not.toEqual(b); expect(pickLine(cfg(), 'web', 2, 's')).toEqual(a);
    expect(pickLine(cfg(), 'agency', 0)).toBeNull();
    expect(lineById(cfg(), 'l4')).toEqual({ en: 'Top of search', ar: 'أول البحث' });
  });
  it('fills hand-made slides that take a sentence, without changing the settings passed in', () => {
    const c = cfg(); const out = applyBankLines(c);
    const sl = out.pages[0].sections[0].slides;
    expect(['Grow online', 'Be found']).toContain(sl[0].lede.en);
    expect(sl[1].lede.en).toBe('Top of search'); expect(sl[2].lede).toBe('keep');
    expect(c.pages[0].sections[0].slides[0].lede).toBe('typed');
    const none = { ...cfg(), categories: [{ id: 'x' }] }; expect(applyBankLines(none)).toBe(none);
  });
  it('tree carousels take a sentence per service, else its short line', () => {
    const c = cfg(); let n = 0; const uid = (p: string) => p + n++;
    c.pages[0].sections = [carouselFromCategory(c, c.categories[1], uid)];
    const s = applyServicesTree(c).pages[0].sections[0].slides;
    expect(['Grow online', 'Be found']).toContain(s[0].lede.en); // web borrows its group's
    expect(s[1].lede.en).toBe('Top of search');
    c.pages[0].sections[0].lineFrom = 'short';
    expect(applyServicesTree(c).pages[0].sections[0].slides[0].lede).toBe('Sites');
  });
  it('video templates put a sentence from the bank under the title', () => {
    expect(subtitleFor(cfg(), cfg().categories[3], 0, '')).toEqual({ en: 'Top of search', ar: 'أول البحث' });
    expect(subtitleFor(cfg(), cfg().categories[0], 0, '')).toEqual(SUB_SAMPLE);
  });
});
