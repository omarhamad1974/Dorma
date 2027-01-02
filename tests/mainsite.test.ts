import { describe, expect, test } from 'vitest';
import { takeOver, takeOverWords } from '../src/studio/mainsite.js';
type Any = any;
const T = (en: string) => ({ en, ar: '' });
const main = (): Any => ({ site: { brand: T('Old'), seo: { siteUrl: 'https://old.example' } }, categories: [{ id: 'print', kind: 'service', label: T('Print') }, { id: 'agency', kind: 'service', label: T('Agency') }, { id: 'seo', parent: 'agency', label: T('SEO') }, { id: 'boxes', parent: 'print', label: T('Boxes') }, { id: 'music', label: T('Music') }],
  media: [{ id: 'a', assetId: 'f/a.webp', category: 'boxes' }, { id: 'b', assetId: 'f/b.webp', category: 'music' }], proposalKit: { trades: [1] }, styles: [{ id: 's' }], ai: { arabic: 'House rules', order: 1 },
  pages: [{ id: 'home', sections: [] }, { id: 'soon', spot: { on: true, mode: 'instead' }, sections: [{ type: 'block', blockId: 'k' }] }], posts: [{ id: 'p' }], modals: [{ id: 'm' }], flows: [], blocks: [{ id: 'k' }, { id: 'old' }], icons: [{ id: 'i1' }] });
const next = (): Any => ({ site: { brand: T('New'), kit: { from: 'x' }, seo: { siteUrl: '' } }, categories: [{ id: 'print', kind: 'service', label: T('Printing') }, { id: 'from-dorma', label: T('From Dorma') }], proposalKit: {}, styles: [], ai: { arabic: '', order: 2 }, libLinks: { folders: ['boxes'] },
  media: [{ id: 'z', assetId: 'f/a.webp', category: 'from-dorma', from: { site: 'dorma', id: 'a', file: 'f/a.webp' } }, { id: 'b', assetId: 'g/other.webp', category: 'gone' }],
  pages: [{ id: 'home', cover: 'z', sections: [{ media: 'b' }] }], posts: [], modals: [], flows: [], blocks: [], icons: [{ id: 'i2' }] });

describe('a site becomes the main website', () => {
  test('its pages and design come in; the Library, services and studio settings stay; nothing given is changed', () => {
    const m = main(), n = next(), before = JSON.stringify([m, n]), o: Any = takeOver(m, n); expect(JSON.stringify([m, n])).toBe(before);
    expect(o.pages.map((p: Any) => p.id)).toEqual(['home', 'soon']); expect(o.posts).toEqual([]); expect(o.modals).toEqual([]); expect(o.blocks).toEqual([{ id: 'k' }]);
    expect(o.site).toMatchObject({ brand: T('New'), seo: { siteUrl: 'https://old.example' } }); expect(o.site.kit).toBeUndefined(); expect(o.proposalKit).toEqual({ trades: [1] }); expect(o.styles).toHaveLength(1); expect(o.ai).toEqual({ arabic: 'House rules', order: 2 });
    expect(o.categories.map((c: Any) => [c.id, !!c.off])).toEqual([['print', false], ['agency', true], ['seo', false], ['boxes', true], ['music', false]]); expect(o.libLinks).toBeUndefined(); expect(o.icons.map((i: Any) => i.id).sort()).toEqual(['i1', 'i2']);
  });
  test('a file taken from the main Library is that file again; another file with the same id keeps its own', () => {
    const o: Any = takeOver(main(), next()); expect(o.media.map((x: Any) => x.id)).toEqual(['a', 'b', 'b-new']); expect(o.pages[0]).toMatchObject({ cover: 'a', sections: [{ media: 'b-new' }] }); expect(o.media[2].category).toBe('unclassified');
  });
  test('the question says what goes and comes', () => { expect(takeOverWords(main(), next())).toMatchObject({ goes: ['1 page', '1 pop-up', '0 flows', '1 article'], comes: ['1 page', '0 articles'], comingSoon: true }); });
});
