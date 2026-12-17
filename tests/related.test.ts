import { describe, it, expect } from 'vitest';
import { relatedItems, relatedKinds, nearness, pageCategory, relatedSummary } from '../src/studio/related.js';
import { shownMaterials, materialFilters, filterMaterials, factPairs, materialGaps } from '../src/studio/materials.js';
import { typeOf, buildPages } from '../src/studio/mdimport.js';

const cfg: any = {
  categories: [
    { id: 'co', label: 'Dorma', kind: 'service' },
    { id: 'signs', label: 'Signage', parent: 'co', page: 'signage' },
    { id: 'shop', label: 'Shop signs', parent: 'signs', short: 'Shop', icon: 'd-sign' },
    { id: 'led', label: 'LED signs', parent: 'signs' },
    { id: 'print', label: 'Printing', parent: 'co' },
    { id: 'old', label: 'Old', parent: 'signs', off: true },
    { id: 'pics', label: 'Pictures' },
  ],
  pages: [
    { id: 'home', title: 'Home', category: 'signs' },
    { id: 'signage', title: 'Signage' },
    { id: 'shop-signs', title: 'Shop signs', category: 'shop' },
    { id: 'led-page', title: 'LED', category: 'led' },
    { id: 'printing', title: 'Printing', category: 'print' },
    { id: 'old-page', title: 'Old', category: 'old' },
    { id: 'signage-previous', title: 'Old copy', nav: false, category: 'shop' },
  ],
  posts: [{ id: 'p1', slug: 'new-led', title: 'New LED work', category: 'led', cover: 'm1' }, { id: 'p2', title: 'Paper', category: 'print' }],
  products: [{ id: 'x1', title: 'Shop sign kit', type: 'shop' }, { id: 'x2', title: 'Sample', type: 'shop', sample: true }, { id: 'x3', title: 'Hidden', type: 'shop', hidden: true }],
};
const page = cfg.pages[1];

describe('related items', () => {
  it('scores categories by how near they are', () => {
    expect(nearness(cfg, 'signs', 'signs')).toBe(10);
    expect(nearness(cfg, 'signs', 'shop')).toBe(6);
    expect(nearness(cfg, 'shop', 'led')).toBe(4);
    expect(nearness(cfg, 'shop', 'pics')).toBe(0);
  });
  it('takes the page category from the tree when the page has none', () => {
    expect(pageCategory(cfg, page)).toBe('signs');
    expect(pageCategory(cfg, cfg.pages[2])).toBe('shop');
  });
  it('lists services with pages, posts and products near the page, never itself, hidden, old copies or home', () => {
    const r = relatedItems(cfg, {}, { page });
    const ids = r.map((x: any) => x.kind + ':' + x.id);
    expect(ids).toEqual(['services:shop', 'services:led', 'news:new-led', 'products:x1', 'services:print', 'news:p2'].slice(0, 6));
    expect(r[0]).toMatchObject({ title: 'Shop', href: '#shop-signs', icon: 'd-sign' });
    expect(ids.some((x: string) => /signage|old|home|x2|x3/.test(x))).toBe(false);
  });
  it('drops far items, follows the switches and the limit, hand picks first', () => {
    const sec = { showServices: false, showNews: false, limit: 3, items: [{ title: 'Our catalogue', action: { type: 'page', target: 'printing' } }, { title: '' }] };
    const r = relatedItems(cfg, sec, { page });
    expect(r.map((x: any) => x.kind)).toEqual(['pick', 'pages', 'pages']);
    expect(r[0].action).toEqual({ type: 'page', target: 'printing' });
    expect(relatedKinds({ showPages: false })).toEqual(['services', 'news', 'products']);
    expect(relatedKinds({ kinds: ['news', 'bad'] })).toEqual(['news']);
  });
  it('shows sample products only in preview, and nothing without a category', () => {
    expect(relatedItems(cfg, { kinds: ['products'] }, { page, preview: true }).map((x: any) => x.id)).toEqual(['x1', 'x2']);
    expect(relatedItems(cfg, {}, { page: { id: 'z' } as any })).toEqual([]);
    expect(relatedSummary(relatedItems(cfg, { limit: 3 }, { page }))).toBe('3 to show: 2 services, 1 news post');
  });
});

describe('materials explorer', () => {
  const sec = { items: [
    { title: 'Vinyl', uses: ['Outdoor', 'Shop windows'], facts: ['Finish: Gloss', 'Cut to shape'] },
    { title: 'Acrylic', uses: ['outdoor', ''], media: 'm2', text: 'Clear sheet' },
    { title: '', uses: ['Ghost'] }, { title: 'Hidden', hidden: true, uses: ['Indoor'] },
  ] };
  it('builds filter chips from the uses, joining the same words', () => {
    const items = shownMaterials(sec);
    expect(items.map((x: any) => x.title)).toEqual(['Vinyl', 'Acrylic']);
    expect(materialFilters(items)).toEqual([{ key: 'outdoor', label: 'Outdoor', count: 2 }, { key: 'shop windows', label: 'Shop windows', count: 1 }]);
    expect(filterMaterials(items, 'Shop windows').map((x: any) => x.title)).toEqual(['Vinyl']);
    expect(filterMaterials(items, '').length).toBe(2);
  });
  it('reads facts as Label: value, plain points and both languages', () => {
    expect(factPairs(['Finish: Gloss', 'Cut to shape', ''])).toEqual([{ label: 'Finish', value: 'Gloss' }, { label: '', value: 'Cut to shape' }]);
    expect(factPairs([{ en: 'Finish: Gloss', ar: 'اللمسة: لامع' }])[0]).toEqual({ label: { en: 'Finish', ar: 'اللمسة' }, value: { en: 'Gloss', ar: 'لامع' } });
  });
  it('lists what each material still lacks, never numbers', () => {
    expect(materialGaps(sec)).toEqual([{ title: 'Vinyl', missing: ['picture', 'a line about it'] }]);
  });
});

describe('page templates', () => {
  it('imports both new sections from Markdown', () => {
    expect(typeOf('You may also like')).toBe('related');
    expect(typeOf('Materials and finishes explorer')).toBe('materials');
    const c: any = { pages: [] };
    buildPages(c, '---\nPage: Test\n---\nSection: Materials and finishes explorer\nHeading: Materials\nMaterials:\n- Material: Vinyl\n');
    const s = c.pages[0].sections[0];
    expect(s.type).toBe('materials');
    expect(s.items[0].title.en || s.items[0].title).toBe('Vinyl');
  });
});
