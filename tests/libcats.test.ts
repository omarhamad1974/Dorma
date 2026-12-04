import { describe, expect, it } from 'vitest';
import { catSlug, catUse, addCategory, moveCategory, setCategoryHidden, removeCategory, folderCategory, folderWanted, shownCategories } from '../src/studio/libcats';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const site = (): Any => ({
  categories: [{ id: 'brand', label: 'Brand' }, { id: 'print', label: { en: 'Print', ar: 'طباعة' } }, { id: 'news', label: 'News' }],
  media: [{ id: 'm1', category: 'print', path: 'print/a.jpg' }, { id: 'm2', category: 'print' }, { id: 'm3', category: 'brand' }],
  posts: [{ id: 'p1', category: 'news' }],
  pages: [{ id: 'home', sections: [{ id: 's1', type: 'blog', category: 'news', media: 'm1' }] }],
  social: { maker: { categories: { video: 'print', image: 'brand' } } },
  catMoved: {},
});

describe('library categories', () => {
  it('makes folder-safe ids', () => {
    expect(catSlug('Gifts & Displays')).toBe('gifts-and-displays');
    expect(catSlug('Café Signs')).toBe('cafe-signs');
    expect(catSlug('هدايا')).toBe('');
  });
  it('counts what uses a category', () => {
    expect(catUse(site(), 'print')).toEqual({ media: 2, posts: 0, products: 0, pages: 0, subs: 0, other: 1, total: 3 });
    expect(catUse(site(), 'news')).toEqual({ media: 0, posts: 1, products: 0, pages: 0, subs: 0, other: 1, total: 2 });
  });
  it('adds with a unique id and refuses a repeated name', () => {
    const c = site();
    expect(addCategory(c, 'Signage')).toBe('signage');
    expect(addCategory(c, 'signage')).toBe('');
    expect(addCategory(c, 'هدايا')).toBe('category');
    expect(addCategory(c, '  ')).toBe('');
    c.categories.push({ id: 'events', label: 'Old' });
    expect(addCategory(c, 'Events')).toBe('events-2');
  });
  it('re-adding a removed id clears its removal record', () => {
    const c = site(); c.catMoved = { signage: 'print' };
    addCategory(c, 'Signage');
    expect(folderWanted(c, 'signage')).toBe(true);
  });
  it('reorders', () => {
    const c = site();
    expect(moveCategory(c, 'news', -1)).toBe(true);
    expect(c.categories.map((x: Any) => x.id)).toEqual(['brand', 'news', 'print']);
    expect(moveCategory(c, 'brand', -1)).toBe(false);
    expect(moveCategory(c, 'brand', 0, { to: 2 })).toBe(true);
    expect(c.categories.map((x: Any) => x.id)).toEqual(['news', 'print', 'brand']);
  });
  it('hides without touching items', () => {
    const c = site();
    setCategoryHidden(c, 'print', true);
    expect(shownCategories(c).map((x: Any) => x.id)).toEqual(['brand', 'news']);
    expect(shownCategories(c, 'print').map((x: Any) => x.id)).toEqual(['brand', 'print', 'news']);
    expect(c.media[0].category).toBe('print');
    setCategoryHidden(c, 'print', false);
    expect(c.categories[1].hidden).toBeUndefined();
  });
  it('needs a target for a category in use, and moves everything there', () => {
    const c = site();
    expect(removeCategory(c, 'print').ok).toBe(false);
    expect(removeCategory(c, 'print', 'print').ok).toBe(false);
    const r = removeCategory(c, 'print', 'brand');
    expect(r.ok).toBe(true); expect(r.moved).toBe(3);
    expect(c.media.map((m: Any) => m.category)).toEqual(['brand', 'brand', 'brand']);
    expect(c.social.maker.categories.video).toBe('brand');
    expect(c.media[0].path).toBe('print/a.jpg'); // the file itself never moves, so the picture keeps working
    expect(c.pages[0].sections[0].media).toBe('m1');
    expect(c.categories.map((x: Any) => x.id)).toEqual(['brand', 'news']);
    expect(folderWanted(c, 'print')).toBe(false);
    expect(folderCategory(c, 'print', 'image')).toBe('brand');
  });
  it('undo puts everything back', () => {
    const c = site(), before = JSON.stringify(c);
    const r = removeCategory(c, 'news', 'brand');
    expect(c.posts[0].category).toBe('brand'); expect(c.pages[0].sections[0].category).toBe('brand');
    r.undo!();
    expect(JSON.stringify(c)).toBe(before);
  });
  it('removes an empty category and sends later GitHub files to a default', () => {
    const c = site(); c.categories.push({ id: 'gifts', label: 'Gifts' });
    const r = removeCategory(c, 'gifts');
    expect(r.ok).toBe(true);
    expect(folderWanted(c, 'gifts')).toBe(false);
    expect(folderCategory(c, 'gifts', 'image')).toBe('content');
    expect(folderCategory(c, 'gifts', 'pdf')).toBe('documents');
    expect(folderCategory(c, 'brand', 'image')).toBe('brand');
  });
  it('follows chains of removals', () => {
    const c = site();
    removeCategory(c, 'print', 'news');
    removeCategory(c, 'news', 'brand');
    expect(folderCategory(c, 'print', 'image')).toBe('brand');
    expect(c.catMoved.print).toBe('brand');
  });
});
