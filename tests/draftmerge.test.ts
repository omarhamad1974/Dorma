import { describe, expect, it } from 'vitest';
import { merge3, patchInPlace, same, clashText } from '../src/studio/draftmerge';

describe('combining edits from two devices', () => {
  it('takes each side where only that side changed', () => {
    const base = { a: 1, b: { x: 1, y: 2 }, c: 'k' };
    const r = merge3(base, { a: 2, b: { x: 1, y: 2 }, c: 'k' }, { a: 1, b: { x: 1, y: 3 }, c: 'k', d: true });
    expect(r.clashes).toEqual([]); expect(r.value).toEqual({ a: 2, b: { x: 1, y: 3 }, c: 'k', d: true });
  });
  it('reports a clash when both changed the same value differently, and keeps mine there', () => {
    const r = merge3({ t: 'a' }, { t: 'pc' }, { t: 'phone' });
    expect(r.clashes).toEqual(['t']); expect(r.value).toEqual({ t: 'pc' });
  });
  it('the same change on both sides is no clash', () => {
    expect(merge3({ t: 'a' }, { t: 'b' }, { t: 'b' }).clashes).toEqual([]);
  });
  it('deleting on one side is kept; deleting what the other side edited is a clash', () => {
    expect(merge3({ a: 1, b: 2 }, { a: 1 }, { a: 5, b: 2 }).value).toEqual({ a: 5 });
    expect(merge3({ a: 1, b: 2 }, { a: 1 }, { a: 1, b: 3 }).clashes).toEqual(['b']);
  });
  it('combines lists with ids entry by entry: edits, additions on both sides, removals', () => {
    const base = [{ id: 's1', t: 'one' }, { id: 's2', t: 'two' }, { id: 's3', t: 'three' }];
    const mine = [{ id: 's1', t: 'ONE' }, { id: 's2', t: 'two' }, { id: 'm', t: 'mine' }, { id: 's3', t: 'three' }];
    const theirs = [{ id: 's1', t: 'one' }, { id: 's3', t: 'THREE' }, { id: 'p', t: 'phone' }];
    const r = merge3(base, mine, theirs);
    expect(r.clashes).toEqual([]);
    expect(r.value).toEqual([{ id: 's1', t: 'ONE' }, { id: 'm', t: 'mine' }, { id: 's3', t: 'THREE' }, { id: 'p', t: 'phone' }]);
  });
  it('takes the new order from the side that moved entries; both moving differently is a clash', () => {
    const base = [{ id: 1 }, { id: 2 }, { id: 3 }];
    expect(merge3(base, base, [{ id: 3 }, { id: 1 }, { id: 2 }]).value).toEqual([{ id: 3 }, { id: 1 }, { id: 2 }]);
    expect(merge3(base, [{ id: 2 }, { id: 1 }, { id: 3 }], [{ id: 3 }, { id: 1 }, { id: 2, x: 1 }]).clashes).toEqual([' (order)']);
  });
  it('lists without ids are one value', () => {
    expect(merge3({ l: [1, 2] }, { l: [1, 2, 3] }, { l: [0, 1, 2] }).clashes).toEqual(['l']);
    expect(merge3({ l: [1, 2] }, { l: [1, 2, 3] }, { l: [1, 2] }).value).toEqual({ l: [1, 2, 3] });
  });
  it('a clash deep in a list names the place in words', () => {
    const r = merge3({ pages: [{ id: 'home', title: 'a' }] }, { pages: [{ id: 'home', title: 'b' }] }, { pages: [{ id: 'home', title: 'c' }] });
    expect(r.clashes).toEqual(['pages[home].title']); expect(clashText(r.clashes[0])).toBe('pages › home › title');
  });
  it('patchInPlace keeps objects and list entries by id', () => {
    const sec = { id: 's1', t: 'old' }, t = { pages: [{ id: 'p', sections: [sec] }], gone: 1 } as Record<string, unknown>;
    const pages = t.pages;
    patchInPlace(t, { pages: [{ id: 'p', sections: [{ id: 's0' }, { id: 's1', t: 'new' }] }] });
    expect(t.pages).toBe(pages); expect('gone' in t).toBe(false);
    const secs = (t.pages as Array<{ sections: unknown[] }>)[0].sections;
    expect(secs[1]).toBe(sec); expect(sec.t).toBe('new'); expect(secs.length).toBe(2);
  });
  it('same ignores key order', () => { expect(same({ a: 1, b: [1, { c: 2, d: 3 }] }, { b: [1, { d: 3, c: 2 }], a: 1 })).toBe(true); });
});
