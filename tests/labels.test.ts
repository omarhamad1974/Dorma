import { describe, it, expect } from 'vitest';
// @ts-ignore
import { allLabels, addLabel, removeLabel, labelMany, hasLabel } from '../src/studio/labels';
// @ts-ignore
import { rulePool } from '../src/studio/smartfill';

const cfg = () => ({ categories: [{ id: 'c1', label: 'Work' }], media: [
  { id: 'a', kind: 'image', category: 'c1', tags: ['Hero', 'office'], added: '2026-01-01' },
  { id: 'b', kind: 'image', category: 'c1', tags: ['hero'], added: '2026-01-02' },
  { id: 'c', kind: 'image', category: 'c1', tags: [], added: '2026-01-03' },
] });
describe('picture labels', () => {
  it('lists labels once, case-insensitively, with counts', () => {
    expect(allLabels(cfg().media)).toEqual([{ label: 'Hero', count: 2 }, { label: 'office', count: 1 }]);
  });
  it('adds and removes without duplicates', () => {
    const m: any = { tags: ['Hero'] };
    expect(addLabel(m, 'hero')).toBe(false); expect(addLabel(m, 'Team')).toBe(true); expect(m.tags).toEqual(['Hero', 'Team']);
    expect(removeLabel(m, 'HERO')).toBe(true); expect(hasLabel(m, 'Hero')).toBe(false);
  });
  it('labels several items at once', () => {
    const c = cfg(); expect(labelMany(c.media, ['b', 'c'], 'Hero')).toBe(1); expect(labelMany(c.media, ['a', 'c'], 'Hero', false)).toBe(2);
  });
  it('an Auto rule uses only labelled pictures, and falls back to the category when none match', () => {
    const c = cfg();
    expect(rulePool(c, { cats: ['c1'], tag: 'hero', soft: true }).map((m: any) => m.id).sort()).toEqual(['a', 'b']);
    expect(rulePool(c, { cats: ['c1'], tag: 'nothing', soft: true }).length).toBe(3);
    expect(rulePool(c, { cats: ['c1'], tag: 'nothing' }).length).toBe(0); // a Photo grid stays strict
  });
});
