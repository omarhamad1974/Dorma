import { describe, expect, it } from 'vitest';
import { filterCategories } from '../src/studio/libcats';
import { relatedPosts, categoryNear } from '../src/studio/news';
import { PRODUCT_BLANK, productPictures, productJsonLd } from '../src/studio/shop';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
/* a services tree: agency › digital › web / social; agency › design; print (2 levels) › offset */
const cats = [
  { id: 'agency', label: 'Agency', kind: 'service' }, { id: 'digital', label: 'Digital', parent: 'agency' },
  { id: 'web', label: 'Web', parent: 'digital' }, { id: 'social', label: 'Social', parent: 'digital' },
  { id: 'design', label: 'Design', parent: 'agency' }, { id: 'print', label: 'Print' }, { id: 'offset', label: 'Offset', parent: 'print' }
];
const cfg: Any = { categories: cats as Any, media: [], shop: {} };

describe('visitor filter buttons follow the tree', () => {
  it('lists the categories items use, in tree order, when nothing is chosen', () => {
    expect(filterCategories(cfg as Any, ['offset', 'web', 'web', '', 'agency'])).toEqual(['agency', 'web', 'offset']);
  });
  it('with one category to start from, offers its sub-categories that hold items (at any depth)', () => {
    expect(filterCategories(cfg as Any, ['web', 'design'], { base: 'agency' })).toEqual(['digital', 'design']);
    expect(filterCategories(cfg as Any, ['web'], { picked: ['agency'] })).toEqual(['digital']);
    expect(filterCategories(cfg as Any, ['offset'], { base: 'agency' })).toEqual([]);
  });
  it('with several ticked, offers the ticked ones that hold items', () => {
    expect(filterCategories(cfg as Any, ['social', 'offset'], { picked: ['digital', 'print', 'design'] })).toEqual(['digital', 'print']);
  });
});

describe('related posts count near categories', () => {
  it('scores same, under and sibling categories', () => {
    expect(categoryNear(cfg, 'web', 'web')).toBe(10);
    expect(categoryNear(cfg, 'web', 'agency')).toBe(6);
    expect(categoryNear(cfg, 'web', 'social')).toBe(4);
    expect(categoryNear(cfg, 'web', 'offset')).toBe(0);
    expect(categoryNear(null, 'web', 'agency')).toBe(0);
  });
  it('puts a post in a sister category before an unrelated one', () => {
    const posts: Any[] = [{ id: 'a', category: 'offset' }, { id: 'b', category: 'social' }, { id: 'me', category: 'web' }];
    expect(relatedPosts(posts, posts[2], 2, cfg).map((p: Any) => p.id)).toEqual(['b', 'a']);
    expect(relatedPosts(posts, posts[2], 2).map((p: Any) => p.id)).toEqual(['a', 'b']); // old behaviour without cfg
  });
});

describe('products without photos take them from their category', () => {
  const media = [
    { id: 'm1', kind: 'image', category: 'web' }, { id: 'm2', kind: 'image', category: 'social' },
    { id: 'm3', kind: 'image', category: 'offset' }, { id: 'm4', kind: 'video', category: 'web' }, { id: 'm5', kind: 'image', category: 'web', hidden: true }
  ];
  const c: Any = { categories: cats, media, shop: {} };
  const prod = (o: Any) => ({ ...PRODUCT_BLANK(), ...o });
  it('keeps a product\'s own photos', () => {
    expect(productPictures(c, prod({ id: 'p1', type: 'digital', media: ['m3'] }))).toEqual(['m3']);
  });
  it('takes pictures from its category and the ones under it, the same each time', () => {
    const p = prod({ id: 'p2', type: 'digital' });
    const got = productPictures(c, p);
    expect([...got].sort()).toEqual(['m1', 'm2']);
    expect(productPictures(c, p)).toEqual(got);
    expect(productPictures(c, p, 1).length).toBe(1);
  });
  it('can be switched off, and leaves products with videos or no category alone', () => {
    expect(productPictures({ ...c, shop: { catPics: false } }, prod({ id: 'p3', type: 'digital' }))).toEqual([]);
    expect(productPictures(c, prod({ id: 'p4', type: 'digital', videos: ['https://youtu.be/x'] }))).toEqual([]);
    expect(productPictures(c, prod({ id: 'p5', type: '' }))).toEqual([]);
  });
  it('gives search engines the borrowed picture', () => {
    const cc: Any = { ...c, products: [prod({ id: 'p6', title: 'Site', type: 'web' })] };
    const ld: Any = productJsonLd(cc, [{ type: 'shop', source: 'all' }], { img: (id: string) => (id ? 'u/' + id : '') } as Any);
    expect(ld.itemListElement[0].item.image).toBe('u/m1');
  });
});
