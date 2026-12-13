import { describe, it, expect } from 'vitest';
import { applySmart } from '../src/studio/smartfill';
import { stripItems } from '../src/studio/moremodel';

const base = (sec: any): any => ({
  categories: [{ id: 'logos', label: 'Client logos' }, { id: 'other', label: 'Other' }],
  media: [{ id: 'l1', kind: 'image', category: 'logos', added: '2026-01-02' }, { id: 'l2', kind: 'image', category: 'logos', added: '2026-01-01' }, { id: 'o1', kind: 'image', category: 'other' }],
  pages: [{ id: 'home', sections: [sec] }], modals: [], blocks: [],
});

describe('logo walls and moving strips that fill from a category', () => {
  it('a logo wall set to fill itself takes every logo in its categories', () => {
    const out = applySmart(base({ id: 'a', type: 'logoWall', source: 'library', categories: ['logos'], items: [] }));
    expect(out.pages[0].sections[0].smartIds).toEqual(['l1', 'l2']);
  });
  it('an empty logo wall with a category of its own fills from it', () => {
    const out = applySmart(base({ id: 'a', type: 'logoWall', category: 'logos', items: [] }));
    expect(out.pages[0].sections[0].smartIds).toEqual(['l1', 'l2']);
  });
  it('logos added by hand win over the category', () => {
    const out = applySmart(base({ id: 'a', type: 'logoWall', category: 'logos', items: [{ media: 'o1' }] }));
    expect(out.pages[0].sections[0].smartIds).toBeUndefined();
  });
  it('a moving strip with no items and its own category fills too', () => {
    const out = applySmart(base({ id: 'a', type: 'marquee', source: 'pick', category: 'logos', items: [] }));
    expect(stripItems(out.pages[0].sections[0]).map((x: any) => x.media)).toEqual(['l1', 'l2']);
  });
});
