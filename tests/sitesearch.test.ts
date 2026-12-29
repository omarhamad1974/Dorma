import { describe, it, expect } from 'vitest';
import { searchKinds, searchItems, searchResults, startItems, kindCounts, filterKind, queryReady, pageWords } from '../src/studio/sitesearch.js';
import { foldText, fuzzyFind } from '../src/studio/searchtext.js';
import { SECTION_TYPES, SECTION_BLANK } from '../src/studio/data.js';
import { TEMPLATES } from '../src/studio/blocks.js';
import { CONCEPT_PLANS } from '../src/studio/concepts.js';

const cfg: any = {
  categories: [
    { id: 'co', label: 'Dorma', kind: 'service' },
    { id: 'signs', label: 'Signage', parent: 'co', page: 'signage', text: 'Signs for shops and offices' },
    { id: 'led', label: 'LED signs', parent: 'signs' },
    { id: 'print', label: 'Printing', parent: 'co' },
    { id: 'old', label: 'Old', parent: 'signs', off: true },
  ],
  pages: [
    { id: 'home', title: 'Home' },
    { id: 'signage', title: 'Signage', category: 'signs' },
    { id: 'led-page', title: 'LED', category: 'led' },
    { id: 'printing', title: 'Printing', category: 'print', sections: [{ title: 'Offset printing' }, { title: 'Hidden', hidden: true }, { text: { en: 'Brochures and flyers', ar: 'كتيبات ونشرات' } }] },
    { id: 'old-page', title: 'Old', category: 'old' },
    { id: 'thanks', title: 'Thank you', nav: false },
    { id: 'case-1', title: 'Case study', nav: false },
    { id: 'about', title: { en: 'About us', ar: 'من نحن' } },
    { id: 'signage-previous', title: 'Old copy', nav: false, category: 'signs' },
  ],
  posts: [
    { id: 'p1', slug: 'new-led', title: 'New LED work', excerpt: 'A gallery of our latest signs', category: 'led' },
    { id: 'p2', title: { en: 'Paper guide', ar: 'دليل الورق' }, excerpt: { en: 'Choosing paper', ar: 'اختيار الورق' }, body: { en: 'Coated and uncoated', ar: 'ورق مصقول وغير مصقول' }, tags: ['paper', { en: 'print', ar: 'طباعة' }] },
    { id: 'p3', title: '' },
  ],
  products: [{ id: 'x1', title: 'Shop sign kit', type: 'shop', media: ['m1'] }, { id: 'x2', title: 'Sample', sample: true }, { id: 'x3', title: 'Hidden', hidden: true }],
};
const items = searchItems(cfg, {});
const find = (q: string, o: any = {}) => searchResults(items, q, { fold: foldText, ...o });
const names = (r: any[]) => r.map((x) => x.kind + ':' + x.id);

describe('site search: what can be found', () => {
  it('searches news, services and pages by default, products only when switched on', () => {
    expect(searchKinds({})).toEqual(['news', 'services', 'pages']);
    expect(searchKinds({ showProducts: true })).toEqual(['news', 'services', 'pages', 'products']);
    expect(searchKinds({ showNews: false })).toEqual(['services', 'pages']);
    expect(searchKinds({ kinds: ['pages', 'nope'] })).toEqual(['pages']);
  });
  it('indexes services that have a page, menu pages and posts with a title', () => {
    expect(items.filter((i: any) => i.kind === 'services').map((i: any) => i.id).sort()).toEqual(['led', 'print', 'signs']);
    expect(items.filter((i: any) => i.kind === 'pages').map((i: any) => i.id)).toEqual(['about']);
    expect(items.filter((i: any) => i.kind === 'news').map((i: any) => i.id)).toEqual(['new-led', 'p2']);
  });
  it('never lists the home page, old copies, off services or a page twice', () => {
    const ids = items.map((i: any) => i.href || '');
    expect(ids).not.toContain('#home'); expect(ids).not.toContain('#signage-previous'); expect(ids).not.toContain('#old-page');
    expect(new Set(ids.filter(Boolean)).size).toBe(ids.filter(Boolean).length);
  });
  it('can include pages that are not in the menu, except the home page', () => {
    const all = searchItems(cfg, { hiddenPages: true }).filter((i: any) => i.kind === 'pages').map((i: any) => i.id);
    expect(all).toEqual(expect.arrayContaining(['about', 'thanks', 'case-1']));
    expect(all).not.toContain('home');
  });
  it('lists only live products, by their id', () => {
    const p = searchItems(cfg, { showProducts: true }).filter((i: any) => i.kind === 'products');
    expect(p.map((i: any) => i.product)).toEqual(['x1']);
    expect(p[0].media).toBe('m1');
  });
  it('reads the words a page holds, without hidden sections', () => {
    expect(pageWords(cfg.pages[3])).toContain('Offset printing');
    expect(pageWords(cfg.pages[3])).not.toContain('Hidden');
    expect(pageWords(null)).toBe('');
  });
});

describe('site search: matching', () => {
  it('needs at least two letters', () => {
    expect(queryReady('a')).toBe(false); expect(queryReady(' ال ')).toBe(true);
    expect(find('l')).toEqual([]); expect(find('')).toEqual([]);
  });
  it('puts title matches before text matches and needs every word', () => {
    const r = find('led');
    expect(names(r)[0]).toMatch(/^(services:led|news:new-led)$/);
    expect(names(find('latest signs'))).toEqual(['news:new-led']);
    expect(find('led zebra')).toEqual([]);
  });
  it('finds a page by what its sections say', () => {
    expect(names(find('offset'))).toContain('services:print');
    expect(names(find('flyers'))).toContain('services:print');
  });
  it('finds in both languages, with Arabic letter forms and the ال prefix folded', () => {
    expect(names(find('الورق'))).toContain('news:p2');
    expect(names(find('ورق'))).toContain('news:p2');
    expect(names(find('paper'))).toContain('news:p2');
    expect(names(find('طباعة'))).toContain('news:p2');
    expect(names(find('نحن'))).toContain('pages:about');
    expect(names(find('about'))).toContain('pages:about');
  });
  it('forgives a small typo, but only when nothing matches exactly', () => {
    expect(names(find('gallary', { fuzzy: fuzzyFind }))).toContain('news:new-led');
    let called = 0; const spy = (...a: any[]) => { called++; return (fuzzyFind as any)(...a); };
    find('led', { fuzzy: spy }); expect(called).toBe(0);
    find('gallary', { fuzzy: spy }); expect(called).toBe(1);
  });
  it('limits the number of results and is safe with odd input', () => {
    expect(find('s', { limit: 1 })).toEqual([]);
    expect(find('sign', { limit: 1 })).toHaveLength(1);
    expect(searchResults(null as any, 'sign')).toEqual([]);
  });
  it('counts and filters by kind, in a fixed order', () => {
    const r = find('sign');
    const c = kindCounts(r); expect(c.map((x: any) => x.kind)).toEqual(['news', 'services'].filter((k) => r.some((x: any) => x.kind === k)));
    expect(filterKind(r, 'news').every((x: any) => x.kind === 'news')).toBe(true);
    expect(filterKind(r, '')).toBe(r);
  });
  it('shows the latest articles before anything is typed, or nothing', () => {
    expect(names(startItems(items, {}))).toEqual(['news:new-led', 'news:p2']);
    expect(startItems(items, { limit: 1 })).toHaveLength(1);
    expect(startItems(items, { startWith: 'none' })).toEqual([]);
  });
});

describe('site search: the section', () => {
  it('is a registered section type with a blank and a ready design that the Knowledge Hub uses', () => {
    const T: any = (SECTION_TYPES as any).siteSearch;
    expect(T.fields.map((f: any) => f[0])).toEqual(expect.arrayContaining(['title', 'placeholder', 'showNews', 'startWith', 'limit']));
    expect((SECTION_BLANK as any).siteSearch().showProducts).toBe(false);
    const t: any = TEMPLATES.find((x: any) => x.id === 'site-search');
    expect(t.type).toBe('siteSearch');
    expect(t.make().limit).toBe(9);
    expect(CONCEPT_PLANS['concept:knowledge'].find((r: any) => r.id === 'search')!.tid).toBe('site-search');
  });
});
