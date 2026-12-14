import { describe, it, expect } from 'vitest';
import { shownCategories, inCategory, catFamily, catDepth, setCategoryParent, setCategoryKind, canSetParent, orderSiblings, removeCategory, levelMark } from '../src/studio/libcats';
import { TREE_PLAN, applyTree, previewTree, hasServiceTree } from '../src/studio/servicetree';
import { shopProducts, typesIn } from '../src/studio/shop';

const tree = () => ({
  categories: [
    { id: 'agency', label: 'Agency', kind: 'service' },
    { id: 'dm', label: 'Digital Marketing', parent: 'agency' },
    { id: 'web', label: 'Website design', parent: 'dm' },
    { id: 'social', label: 'Social media design', parent: 'dm' },
    { id: 'office', label: 'Office' },
    { id: 'desk', label: 'Desk', parent: 'office' },
  ],
  media: [{ id: 'm1', category: 'web' }, { id: 'm2', category: 'dm' }],
  products: [{ id: 'p1', type: 'web' }, { id: 'p2', type: 'social' }],
});

describe('three levels for services, two for others', () => {
  it('lists the tree in order and marks levels', () => {
    const c = tree();
    expect(shownCategories(c).map((x) => x.id)).toEqual(['agency', 'dm', 'web', 'social', 'office', 'desk']);
    expect(catDepth(c, 'web')).toBe(2);
    expect(levelMark(c, c.categories[2])).toBe('    › ');
  });
  it('a company or group holds everything under it', () => {
    const c = tree();
    expect([...catFamily(c, 'agency')].sort()).toEqual(['agency', 'dm', 'social', 'web']);
    expect(inCategory(c, 'web', 'agency')).toBe(true);
    expect(inCategory(c, 'dm', 'web')).toBe(false);
  });
  it('refuses a fourth level, a third level outside services and loops', () => {
    const c = tree();
    expect(canSetParent(c, 'desk', 'web')).toBe(true); // services may have a 4th level (type)
    c.categories.push({ id: 'blog', label: 'Blog', parent: 'office' } as any);
    expect(canSetParent(c, 'office', 'web')).toBe(false); // would be level 5
    expect(canSetParent(c, 'social', 'desk')).toBe(false); // other trees have two levels
    expect(canSetParent(c, 'dm', 'web')).toBe(false); // under its own child
    expect(setCategoryParent(c, 'desk', 'dm')).toBe(true); // a service now
    expect(catDepth(c, 'desk')).toBe(2);
  });
  it('a main category with three levels stays a Service', () => {
    const c = tree();
    expect(setCategoryKind(c, 'agency', '')).toBe(false);
    expect(setCategoryKind(c, 'office', 'service')).toBe(true);
    expect(setCategoryKind(c, 'dm', 'service')).toBe(false); // only main categories
  });
  it('reorders sisters only', () => {
    const c = tree();
    expect(orderSiblings(c, ['social', 'web'])).toBe(true);
    expect(shownCategories(c).map((x) => x.id)).toEqual(['agency', 'dm', 'social', 'web', 'office', 'desk']);
  });
  it('removing a group moves its services to the new home when they fit', () => {
    const c: any = tree(); c.categories.push({ id: 'ev', label: 'Events', parent: 'agency' });
    const r = removeCategory(c, 'dm', 'ev');
    expect(r.ok).toBe(true);
    expect(c.categories.find((x: any) => x.id === 'web').parent).toBe('ev');
    expect(c.media[1].category).toBe('ev');
    r.undo!();
    expect(c.categories.find((x: any) => x.id === 'web').parent).toBe('dm');
  });
  it('shop sections and filter buttons follow every level', () => {
    const c = tree();
    expect(shopProducts(c, { source: 'types', types: ['agency'] }).map((p: any) => p.id)).toEqual(['p1', 'p2']);
    expect(typesIn(c, c.products).map((t: any) => t.id)).toEqual(['agency', 'dm', 'web', 'social']);
  });
});

const dorma = () => ({
  categories: [
    { id: 'agency', label: { en: 'Agency', ar: 'الوكالة' }, page: 'agency' },
    { id: 'brand', label: 'Brand & Identity', parent: 'agency' },
    { id: 'events', label: { en: 'Events & Activations', ar: '' }, parent: 'agency' },
    { id: 'digital', label: 'Digital & Social', parent: 'agency' },
    { id: 'print-production', label: 'Printing & Production' },
    { id: 'print', label: 'Print & Packaging', parent: 'print-production' },
    { id: 'signage', label: 'Signage & Fabrication', parent: 'print-production' },
    { id: 'gifts', label: 'Giveaways', parent: 'print-production' },
    { id: 'video-production', label: 'Video production' },
    { id: 'design', label: 'Design' },
    { id: 'music', label: 'Music' },
  ],
  pages: [{ id: 'packaging', title: { en: 'Packaging', ar: 'التغليف' } }, { id: 'creative-design', title: { en: 'Creative & Design', ar: '' } }],
  media: [{ id: 'm1', category: 'design' }, { id: 'm2', category: 'video-production' }, { id: 'm3', category: 'music' }],
  posts: [{ id: 'p1', category: 'brand' }],
});

describe("Dorma's services tree", () => {
  it('previews without changing anything', () => {
    const c = dorma(), before = JSON.stringify(c);
    const p = previewTree(c);
    expect(JSON.stringify(c)).toBe(before);
    expect(p.merge).toEqual([{ from: 'design', to: 'brand' }]);
    expect(p.link).toEqual(expect.arrayContaining([{ id: 'packaging', page: 'packaging' }, { id: 'brand', page: 'creative-design' }]));
  });
  it('makes three levels, keeps content, and Undo puts it all back', () => {
    const c: any = dorma(), before = JSON.stringify(c);
    const r = applyTree(c, TREE_PLAN);
    expect(hasServiceTree(c)).toBe(true);
    const by = (id: string) => c.categories.find((x: any) => x.id === id);
    expect(by('agency').kind).toBe('service');
    expect(by('agency').label.en).toBe('Agency services');
    expect(by('brand').label.en).toBe('Design & Creative');
    expect(by('video-production').parent).toBe('digital');
    expect(by('packaging')).toMatchObject({ parent: 'print-production', page: 'packaging', label: { en: 'Packaging', ar: 'التغليف' } });
    expect(by('lamination').parent).toBe('post-print');
    expect(by('signage-displays')).toBeUndefined();
    expect(by('content-generation').parent).toBe('digital');
    expect(by('design')).toBeUndefined();
    expect(c.media[0].category).toBe('brand');
    expect(c.posts[0].category).toBe('brand');
    expect(by('music').parent).toBeUndefined();
    expect(by('general')).toBeTruthy();
    expect(catDepth(c, 'uv-printing')).toBe(2);
    expect(by('printing-finishing')).toBeUndefined();
    expect(by('kit-assembly').parent).toBe('packaging');
    expect(inCategory(c, 'booth-production', 'print-production')).toBe(true);
    expect(c.categories.every((x: any) => catDepth(c, x.id) <= 2)).toBe(true);
    // running it again changes nothing more
    const again = previewTree(c);
    expect(again.add.length + again.rename.length + again.move.length + again.merge.length).toBe(0);
    r.undo();
    expect(JSON.stringify(c)).toBe(before);
  });
});
