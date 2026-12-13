import { describe, expect, it } from 'vitest';
import { normalize } from '../src/studio/data';
import { applySmart, rulePool, pageCategory, previewSection, freezeSection, hasSmart, SLOT_RULE, logoFill } from '../src/studio/smartfill';
import { catFamily, setCategoryParent, groupByDivision, removeCategory, topCategories, catUse } from '../src/studio/libcats';
import { shopTypesToCategories, shopProducts, typesIn, typeName } from '../src/studio/shop';
import { galleryPhotos } from '../src/studio/blocks';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const img = (id: string, category: string, added: string, kind = 'image') => ({ id, label: id, kind, category, added });
const site = (): Any => ({
  categories: [{ id: 'print', label: 'Print' }, { id: 'packaging', label: 'Packaging', parent: 'print' }, { id: 'brand', label: 'Brand' }],
  media: [img('p1', 'print', '2026-01-01'), img('p2', 'print', '2026-03-01'), img('k1', 'packaging', '2026-02-01'), img('b1', 'brand', '2026-01-05'), img('v1', 'print', '2026-04-01', 'video')],
  pages: [
    { id: 'print-page', title: 'Print', category: 'print', sections: [
      { id: 'hero', type: 'hero', title: 'x', media: 'p2' },
      { id: 'cards', type: 'cards', items: [{ title: 'a', media: '' }, { title: 'b', media: '' }], autoPics: { on: true, category: '', kinds: 'image', order: 'newest', unusedFirst: true } },
    ] },
    { id: 'packaging', title: 'Packaging', sections: [{ id: 'one', type: 'hero', title: 'y', media: '', mediaAuto: SLOT_RULE('') }] },
  ],
  modals: [], blocks: [], posts: [], products: [],
});

describe('one category list', () => {
  it('keeps two levels and takes sub-categories with the main one', () => {
    const c = site();
    expect([...catFamily(c, 'print')]).toEqual(['print', 'packaging']);
    expect(setCategoryParent(c, 'print', 'brand')).toBe(false); // has a sub-category
    expect(setCategoryParent(c, 'brand', 'packaging')).toBe(false); // under a sub-category
    expect(setCategoryParent(c, 'brand', 'print')).toBe(true);
    expect(topCategories(c).map((x: Any) => x.id)).toEqual(['print']);
  });
  it('groups the starter categories under the two divisions, with undo', () => {
    const c = normalize({});
    const r = groupByDivision(c);
    expect(r.added).toEqual(['agency', 'print-production']);
    expect(c.categories.find((x: Any) => x.id === 'gifts').parent).toBe('print-production');
    expect(c.categories.find((x: Any) => x.id === 'brand').parent).toBe('agency');
    const i = c.categories.findIndex((x: Any) => x.id === 'agency');
    expect(c.categories[i + 1].parent).toBe('agency');
    r.undo();
    expect(c.categories.some((x: Any) => x.id === 'agency' || x.parent)).toBe(false);
  });
  it('removing a main category frees its sub-categories, and undo puts them back', () => {
    const c = site();
    const r: Any = removeCategory(c, 'print', 'brand');
    expect(r.ok).toBe(true);
    expect(c.categories.find((x: Any) => x.id === 'packaging').parent).toBe('brand');
    expect(c.pages[0].category).toBe('brand');
    r.undo();
    expect(c.categories.find((x: Any) => x.id === 'packaging').parent).toBe('print');
    expect(c.pages[0].category).toBe('print');
  });
  it('moves the Shop product types into the list once', () => {
    const c: Any = { categories: [{ id: 'gifts', label: 'Gifts & Displays' }], shop: { types: [{ id: 't-1', label: { en: 'Gifts & Displays', ar: '' } }, { id: 't-2', label: { en: 'Pens', ar: 'أقلام' } }] },
      products: [{ id: 'p', type: 't-1' }, { id: 'q', type: 't-2' }], pages: [{ id: 'h', sections: [{ id: 's', type: 'shop', source: 'types', types: ['t-2'] }] }] };
    expect(shopTypesToCategories(c)).toEqual({ 't-1': 'gifts', 't-2': 'pens' });
    expect(c.products.map((p: Any) => p.type)).toEqual(['gifts', 'pens']);
    expect(c.pages[0].sections[0].types).toEqual(['pens']);
    expect(c.shop.types).toEqual([]);
    expect(typeName(c, 'pens')).toEqual({ en: 'Pens', ar: 'أقلام' });
    expect(catUse(c, 'pens').products).toBe(1);
    expect(shopTypesToCategories(c)).toEqual({});
  });
  it('a Shop section with a main category shows the products of its sub-categories', () => {
    const c: Any = { categories: [{ id: 'print', label: 'Print' }, { id: 'pens', label: 'Pens', parent: 'print' }], products: [{ id: 'a', type: 'pens', title: 'A' }, { id: 'b', type: '', title: 'B' }], shop: {} };
    expect(shopProducts(c, { source: 'types', types: ['print'] }).map((p: Any) => p.id)).toEqual(['a']);
    expect(typesIn(c, c.products).map((t: Any) => t.id)).toEqual(['pens']);
  });
});

describe('auto pictures', () => {
  it('orders a pool, newest first, with sub-categories and kinds', () => {
    const c = site();
    expect(rulePool(c, { cats: ['print'] }).map((m: Any) => m.id)).toEqual(['p2', 'k1', 'p1']);
    expect(rulePool(c, { cats: ['print'], kinds: 'both', order: 'oldest' }).map((m: Any) => m.id)).toEqual(['p1', 'k1', 'p2', 'v1']);
    expect(rulePool(c, { cats: ['packaging'] }).map((m: Any) => m.id)).toEqual(['k1']);
  });
  it('a page follows the category that names it as its page', () => {
    const c = site(); (c.categories[1] as Any).page = 'packaging';
    expect(pageCategory(c, c.pages[1])).toBe('packaging');
  });
  it('fills empty pictures, unused first, never the same twice while others are left', () => {
    const c = site(); (c.categories[1] as Any).page = 'packaging';
    const out: Any = applySmart(c);
    const cards = out.pages[0].sections[1].items.map((x: Any) => x.media);
    expect(cards).toEqual(['k1', 'p1']); // p2 is used by hand in the hero
    expect(out.pages[1].sections[0].media).toBe('k1'); // packaging only has k1: it comes back rather than a hole
    expect(c.pages[0].sections[1].items[0].media).toBe(''); // the draft is left alone
  });
  it('leaves a site without rules exactly as it was', () => {
    const c = site(); c.pages[0].sections[1].autoPics.on = false; delete c.pages[1].sections[0].mediaAuto; delete c.pages[0].category; // a category alone now fills pictures a section needs
    expect(hasSmart(c)).toBe(false);
    expect(applySmart(c)).toBe(c);
  });
  it('a Photo grid that fills itself follows the page category and its options', () => {
    const c = site();
    c.pages[0].sections.push({ id: 'g', type: 'gallery', source: 'library', categories: [], kinds: 'image', order: 'oldest', limit: 0 });
    const out: Any = applySmart(c);
    expect(galleryPhotos(out, out.pages[0].sections[2]).map((p: Any) => p.media)).toEqual(['p1', 'k1', 'p2']);
  });
  it('previews and freezes a section', () => {
    const c = site();
    expect(previewSection(c, 'cards').map((x: Any) => x.id)).toEqual(['k1', 'p1']);
    expect(freezeSection(c, 'cards')).toBe(2);
    expect(c.pages[0].sections[1].items.map((x: Any) => x.media)).toEqual(['k1', 'p1']);
    expect(c.pages[0].sections[1].autoPics.on).toBe(false);
    c.pages[1].category = 'packaging';
    expect(freezeSection(c, 'one')).toBe(1);
    expect(c.pages[1].sections[0].mediaAuto).toBeUndefined();
  });
});

import { socialSources, suggestSource, nextRhythmDate } from '../src/studio/social';
describe('social topics and categories', () => {
  it('sources carry their categories, and a rhythm day can name a category', () => {
    const c: Any = normalize({});
    c.categories.push({ id: 'pens', label: 'Pens', parent: 'print' });
    const p = c.pages.find((x: Any) => (x.sections || []).length > 1); p.category = 'pens';
    const src = socialSources(c).find((x: Any) => x.key === 'page:' + p.id);
    expect(src.cats).toEqual(['pens', 'print']);
    const S: Any = { rhythm: [{ day: 3, topics: ['print'] }] };
    expect(nextRhythmDate(S, ['other', 'print'], new Date(2026, 11, 7))).toBe('2026-12-09');
    const s2 = suggestSource([{ ...src, summary: { en: 'x', ar: '' } }], [], ['print']);
    expect(s2 && s2.key).toBe(src.key);
  });
});

describe('logo walls and moving strips fill from a category', () => {
  const media = [
    { id: 'l1', kind: 'image', category: 'logos', label: 'Beta', added: '2026-01-02' },
    { id: 'l2', kind: 'image', category: 'logos', label: 'Alpha', added: '2026-01-03' },
    { id: 'p1', kind: 'image', category: 'work', label: 'Photo', added: '2026-01-04' },
  ];
  const categories = [{ id: 'logos', name: 'Logos' }, { id: 'work', name: 'Work' }];
  const site = (sec: any) => ({ media, categories, pages: [{ id: 'home', sections: [sec] }], modals: [], blocks: [] });
  it('an empty logo wall given a category fills itself, A to Z', () => {
    const out: any = applySmart(site({ id: 's1', type: 'logoWall', category: 'logos', items: [] }));
    expect(out.pages[0].sections[0].source).toBe('library');
    expect(out.pages[0].sections[0].smartIds).toEqual(['l2', 'l1']);
  });
  it('a logo wall with logos added by hand keeps them', () => {
    const out: any = applySmart(site({ id: 's1', type: 'logoWall', category: 'logos', items: [{ media: 'p1', name: 'X' }] }));
    expect(out.pages[0].sections[0].smartIds).toBeUndefined();
  });
  it('a moving strip set to fill itself uses the ticked category, and nothing without one', () => {
    let out: any = applySmart(site({ id: 's1', type: 'marquee', source: 'library', categories: ['logos'], order: 'newest', items: [] }));
    expect(out.pages[0].sections[0].smartIds).toEqual(['l2', 'l1']);
    out = applySmart(site({ id: 's1', type: 'marquee', source: 'library', categories: [], items: [] }));
    expect(out.pages[0].sections[0].smartIds).toEqual([]);
  });
  it('an empty strip does not borrow the page category unless set to fill itself', () => {
    const cfg: any = site({ id: 's1', type: 'marquee', items: [] }); cfg.pages[0].category = 'work';
    expect(logoFill(cfg.pages[0].sections[0], 'work')).toBeNull();
  });
  it('a saved block given a category fills where it is placed', () => {
    const cfg: any = { media, categories, pages: [], modals: [], blocks: [{ id: 'b1', section: { id: 'bs', type: 'logoWall', style: 'marquee', category: 'logos', items: [] } }] };
    expect((applySmart(cfg) as any).blocks[0].section.smartIds).toEqual(['l2', 'l1']);
  });
  it('freeze turns the filled logos into fixed ones', () => {
    const cfg: any = site({ id: 's1', type: 'logoWall', category: 'logos', items: [] });
    expect(freezeSection(cfg, 's1')).toBe(2);
    expect(cfg.pages[0].sections[0].items.map((x: any) => [x.media, x.name])).toEqual([['l2', 'Alpha'], ['l1', 'Beta']]);
  });
});
