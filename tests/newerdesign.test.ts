import { describe, expect, it } from 'vitest';
import { FRESH } from '../src/studio/fresh';
import { bestFor, keepOld, newerFor, newerOn, waiting, wear } from '../src/studio/newerdesign';
import { normalize, SECTION_BLANK } from '../src/studio/data';

const keys = (l: any[]) => l.map((x) => x[0]);
describe('newer designs', () => {
  it('marks a section in an older look, and not one in a modern design', () => {
    expect(keys(newerFor({ type: 'cta', fresh: '' }))).toEqual(['block', 'ticket', 'line', 'burst']);
    expect(newerFor({ type: 'cta', fresh: 'ticket' })).toEqual([]); expect(newerFor({ type: 'video' })).toEqual([]); expect(newerFor(null)).toEqual([]);
  });
  it('leaves out designs the section can’t wear', () => {
    expect(newerFor({ type: 'heroCarousel', layout: 'side' })).toEqual([]); expect(newerFor({ type: 'services', layout: 'index' })).toEqual([]);
  });
  it('keeping the old look takes the mark away until a later design is added', () => {
    const s: any = { type: 'cta', fresh: '' }; keepOld(s); expect(newerFor(s)).toEqual([]); expect(s.fresh).toBe('');
    const later: any = { ...FRESH, cta: [...(FRESH as any).cta, ['neon', 'Later one']] };
    expect(keys(newerFor(s, later))).toEqual(['neon']); expect(keys(newerFor({ type: 'cta', fresh: 'block' }, later))).toEqual(['neon']);
  });
  it('suggests by what the section holds, always one it can wear', () => {
    expect(bestFor({ type: 'cards', items: [{ icon: 'i' }] })).toBe('icons'); expect(bestFor({ type: 'cards', items: [{ media: 'm' }] })).toBe('posters');
    expect(bestFor({ type: 'cards', items: [{ price: '10' }] })).toBe('tags'); expect(bestFor({ type: 'gallery', layout: 'masonry' })).toBe('wall');
    Object.keys(FRESH).forEach((t) => { const s: any = { type: t, ...(SECTION_BLANK as any)[t]() }, l = keys(newerFor(s)); if (l.length) expect(l, t).toContain(bestFor(s)); });
  });
  it('changes only the design', () => {
    const s: any = { type: 'faq', title: 'Q', items: [1], columns: '1' }; expect(wear(s, 'pads')).toBe(true); expect({ ...s, fresh: 0, freshSeen: 0 }).toEqual({ type: 'faq', title: 'Q', items: [1], columns: '1', fresh: 0, freshSeen: 0 });
    expect(newerFor(s)).toEqual([]); expect(wear(s, 'nope')).toBe(false);
  });
  it('lists pages and saved sections; a linked one counts on its page but once in the list', () => {
    const c: any = { pages: [{ id: 'home', title: 'Home', sections: [{ id: 'a', type: 'cta' }, { id: 'b', type: 'block', blockId: 'x' }] }, { id: 'test-page', tryout: true, sections: [{ id: 'c', type: 'cta' }] }], blocks: [{ id: 'x', name: 'Logos', section: { type: 'logoWall' } }], adCarousels: [] };
    expect(newerOn(c, c.pages[0]).map((r) => r.saved)).toEqual(['', 'x']); expect(waiting(c).map((g) => [g.kind, g.list.length])).toEqual([['page', 1], ['saved', 1]]);
  });
  it('the choice survives saving', () => {
    const d: any = normalize(null), s = d.pages[0].sections.find((x: any) => (FRESH as any)[x.type]) || d.pages[0].sections[0]; keepOld(s);
    const again: any = normalize(JSON.parse(JSON.stringify(d))); expect(again.pages[0].sections.find((x: any) => x.id === s.id).freshSeen).toEqual(s.freshSeen);
  });
});
