import { describe, it, expect } from 'vitest';
import { shownCategories, inCategory, isSubCategory } from '../src/studio/libcats';
import { sectionShows } from '../src/studio/schedule';
import { filterProducts, typesIn } from '../src/studio/shop';
import { galleryPhotos } from '../src/studio/blocks';

const cfg = () => ({
  categories: [
    { id: 'agency', label: 'Agency' },
    { id: 'print', label: 'Print', parent: 'printing' },
    { id: 'brand', label: 'Brand', parent: 'agency' },
    { id: 'printing', label: 'Printing' },
    { id: 'signs', label: 'Signs', parent: 'printing' },
    { id: 'old', label: 'Old', hidden: true },
    { id: 'events', label: 'Events', parent: 'agency', hidden: true },
  ],
  media: [
    { id: 'm1', kind: 'image', category: 'brand', added: '2' },
    { id: 'm2', kind: 'image', category: 'print', added: '1' },
    { id: 'm3', kind: 'image', category: 'agency', added: '3' },
  ],
  products: [{ id: 'p1', type: 'print' }, { id: 'p2', type: 'signs' }, { id: 'p3', type: 'brand' }],
});

describe('one category tree everywhere', () => {
  it('lists each main category with its sub-categories right after it', () => {
    expect(shownCategories(cfg()).map((c) => c.id)).toEqual(['agency', 'brand', 'printing', 'print', 'signs']);
  });
  it('keeps the chosen hidden category, or all of them on request', () => {
    expect(shownCategories(cfg(), 'events').map((c) => c.id)).toEqual(['agency', 'brand', 'events', 'printing', 'print', 'signs']);
    expect(shownCategories(cfg(), '', { all: true }).length).toBe(7);
  });
  it('knows sub-categories and what a main category holds', () => {
    const c = cfg();
    expect(isSubCategory(c, c.categories[1])).toBe(true);
    expect(isSubCategory(c, c.categories[0])).toBe(false);
    expect(inCategory(c, 'brand', 'agency')).toBe(true);
    expect(inCategory(c, 'agency', 'agency')).toBe(true);
    expect(inCategory(c, 'print', 'agency')).toBe(false);
    expect(inCategory(c, 'agency', 'brand')).toBe(false); // a sub-category does not take its main one's items
    expect(inCategory(c, 'x', '')).toBe(true);
  });
});

describe('sections include sub-categories', () => {
  it('Blog posts "Only this category" takes sub-category posts', () => {
    const c = cfg();
    expect(sectionShows({ category: 'agency' }, { category: 'brand' }, c)).toBe(true);
    expect(sectionShows({ category: 'agency' }, { category: 'print' }, c)).toBe(false);
    expect(sectionShows({ category: 'brand' }, { category: 'brand' })).toBe(true);
  });
  it('Shop filter buttons: a main one takes its sub-categories, and shows when it groups two of them', () => {
    const c = cfg();
    expect(filterProducts(c, c.products, { type: 'printing' }).map((p: any) => p.id)).toEqual(['p1', 'p2']);
    expect(typesIn(c, c.products).map((t) => t.id)).toEqual(['brand', 'printing', 'print', 'signs']);
  });
  it('Photo grid from the Library takes sub-category pictures', () => {
    const c = cfg();
    expect(galleryPhotos(c, { source: 'library', categories: ['agency'] }).map((p: any) => p.media)).toEqual(['m3', 'm1']);
  });
});
