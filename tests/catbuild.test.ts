import { describe, expect, it } from 'vitest';
import { buildEntries, buildFromCategory, buildWhat, listField, suggestCount } from '../src/studio/catbuild';
import { applySmart } from '../src/studio/smartfill';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const img = (id: string, category: string, added: string) => ({ id, label: id, kind: 'image', category, added });
const L = (id: string, en: string, ar = '') => ({ id, text: { en, ar } });
const site = (): Any => ({
  categories: [
    { id: 'print', label: { en: 'Printing', ar: 'الطباعة' }, kind: 'service', text: { en: 'Print of every kind', ar: '' }, lines: [L('l1', 'Sharp colour, on time'), L('l2', 'From one copy to thousands')] },
    { id: 'offset', label: { en: 'Offset printing', ar: 'طباعة أوفست' }, parent: 'print', page: 'offset-page', lines: [L('o1', 'Big runs, steady colour')] },
    { id: 'digital', label: { en: 'Digital printing', ar: '' }, parent: 'print' },
    { id: 'hidden', label: 'Hidden', parent: 'print', off: true },
    { id: 'brand', label: 'Brand' },
  ],
  media: [img('o1', 'offset', '2026-01-01'), img('o2', 'offset', '2026-02-01'), img('o3', 'offset', '2026-03-01'), img('d1', 'digital', '2026-01-02'), img('h1', 'hidden', '2026-05-01'), img('b1', 'brand', '2026-01-03')],
  pages: [{ id: 'offset-page', title: 'Offset', sections: [] }, { id: 'p', title: 'P', category: 'print', sections: [
    { id: 'img', type: 'imageText', title: '', text: '', media: '' },
    { id: 'cards', type: 'cards', items: [{ title: 'x', media: '' }] },
  ] }],
  modals: [], blocks: [], flows: [],
});

describe('build from a category', () => {
  it('spreads the pictures over the categories under it, never the hidden ones', () => {
    const E = buildEntries(site(), 'print', 4);
    expect(E.map((e: Any) => e.media)).toEqual(['o3', 'd1', 'o2', 'o1']);
    expect(E[0].title.en).toBe('Offset printing');
    expect(E[0].group.en).toBe('Printing');
    expect(E[0].text.en).toBe('Big runs, steady colour');
    expect(E[0].page).toBe('offset-page');
    // a category without sentences borrows its parent's
    expect(['Sharp colour, on time', 'From one copy to thousands']).toContain(E[1].text.en);
  });
  it('gives no more than it has', () => {
    expect(buildEntries(site(), 'print', 20).length).toBe(4);
    expect(buildEntries(site(), 'brand', 3).map((e: Any) => e.media)).toEqual(['b1']);
  });
  it('builds a carousel with that many slides, words included', () => {
    const c = site(), car: Any = { id: 'car', type: 'heroCarousel', slides: [{ id: 's1', title: 'Old', media: 'b1', flowId: 'f1' }] };
    const r = buildFromCategory(c, car, 'carousel', 'print', 3, (p: string) => p + Math.random());
    expect(r.ok).toBe(true);
    expect(car.slides.length).toBe(3);
    expect(car.slides[0].flowId).toBe('f1');
    expect(car.slides[0].title.en).toBe('Offset printing');
    expect(car.slides[1].media).toBe('d1');
    expect(car.category).toBe('print');
  });
  it('builds cards, a gallery, a flow and a single picture', () => {
    const c = site(), uid = (p: string) => p + 1;
    const cards = c.pages[1].sections[1];
    buildFromCategory(c, cards, 'section', 'print', 2, uid);
    expect(cards.items.map((i: Any) => i.media)).toEqual(['o3', 'd1']);
    expect(cards.items[1].title.en).toBe('Digital printing');
    const g: Any = { id: 'g', type: 'gallery', source: 'library', photos: [] };
    buildFromCategory(c, g, 'section', 'print', 3, uid);
    expect(g.source).toBe('pick'); expect(g.photos.length).toBe(3);
    const f: Any = { id: 'f', items: [{ id: 'a', kind: 'text', label: 'A' }] };
    buildFromCategory(c, f, 'flow', 'print', 2, uid);
    expect(f.items.length).toBe(2); expect(f.items[0].kind).toBe('text'); expect(f.items[0].action).toEqual({ type: 'page', target: 'offset-page' });
    const one = c.pages[1].sections[0];
    buildFromCategory(c, one, 'section', 'print', 1, uid);
    expect(one.media).toBe('o2') // pictures not used yet come first; expect(one.title.en).toBe('Printing');
  });
  it('turns a Services section to follow the tree', () => {
    const s: Any = { id: 's', type: 'services', groups: [] };
    expect(buildFromCategory(site(), s, 'section', 'print', 3).ok).toBe(true);
    expect(s.source).toBe('tree'); expect(s.category).toBe('print');
  });
  it('knows what to ask', () => {
    expect(buildWhat('carousel', 'heroCarousel')).toBe('slides');
    expect(buildWhat('section', 'cards')).toBe('cards');
    expect(buildWhat('section', 'imageText')).toBe('');
    expect(buildWhat('section', 'cta')).toBe(null);
    expect(listField('team')).toEqual({ key: 'items', media: 'media', title: 'name', text: 'text' });
    expect(suggestCount({ type: 'cards', items: [{}] }, 'section')).toBe(3);
  });
});

describe('sections follow their page category by default', () => {
  it('fills pictures a section needs from the page category, not optional ones, unless switched off', () => {
    const c = site();
    c.pages[1].sections.push({ id: 'off', type: 'imageText', title: '', media: '', autoPics: { on: false, off: true } });
    c.pages[1].sections.push({ id: 'opt', type: 'about', text: '', media: '' });
    const done = applySmart(c), S = done.pages[1].sections;
    expect(S[0].media).toBeTruthy();
    expect(S[1].items[0].media).toBe(''); // cards' picture is optional
    expect(S[2].media).toBe('');
    expect(S[3].media).toBe('');
  });
});

describe('placeholders', () => {
  it('a section on a category page swaps a placeholder picture for a real one', () => {
    const c = site();
    c.media.push({ id: 'm-nebula', label: 'Placeholder · Nebula', kind: 'scene', category: 'backgrounds' });
    c.pages[1].sections.push({ id: 'h', type: 'hero', title: 't', media: 'm-nebula' });
    c.pages[1].sections.push({ id: 'car', type: 'heroCarousel', slides: [{ title: 'a', media: 'm-nebula' }, { title: 'b', media: 'b1' }] });
    c.pages.push({ id: 'plain', title: 'Plain', sections: [{ id: 'h0', type: 'hero', title: 't', media: 'm-nebula' }] }); // no category: left alone
    const done = applySmart(c);
    expect(done.pages[1].sections[2].media).not.toBe('m-nebula');
    expect(done.pages[1].sections[3].slides[0].media).not.toBe('m-nebula');
    expect(done.pages[1].sections[3].slides[1].media).toBe('b1');
    expect(done.pages[2].sections[0].media).toBe('m-nebula');
    expect(done.pages[0].sections.length).toBe(0);
  });
});

describe('picture titles', () => {
  it('uses a picture title from the Library when it has one, not a file name', () => {
    const c = site();
    c.media[2].title = { en: 'Annual report, 5,000 copies', ar: '' };
    c.media[1].caption = 'IMG_2201.jpg';
    const E = buildEntries(c, 'offset', 3);
    expect(E[0].title.en).toBe('Annual report, 5,000 copies');
    expect(E[0].group.en).toBe('Offset printing');
    expect(E[1].title.en).toBe('Offset printing');
  });
});
