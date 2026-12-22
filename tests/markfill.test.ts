import { describe, it, expect } from 'vitest';
import { holdUnmarked, applyMarkedOnly } from '../src/studio/markfill';
import { runHealth } from '../src/studio/health';

const img = (id: string, category: string, forSite = false, kind = 'image') => ({ id, kind, category, label: id, ...(forSite ? { forSite } : {}) });
const site = (rule = 'strict'): any => ({
  site: { homePage: 'home' }, motion: { deco: { picsMarked: rule } },
  categories: [{ id: 'shop', label: 'Shop' }, { id: 'bind', label: 'Binding' }, { id: 'logos', label: 'Logos' }],
  media: [img('s0', 'shop'), img('s1', 'shop', true), img('s2', 'shop', true), img('v1', 'shop', false, 'video'), img('b0', 'bind'), img('l0', 'logos')],
  modals: [{ id: 'm', title: 'M', media: ['b0', 's0', 's1'], sections: [] }], blocks: [], flows: [{ id: 'f', name: 'F', items: [{ id: 'i', label: 'x', media: 's0' }] }],
  posts: [{ id: 'p', slug: 'p', title: 'P', cover: 'b0' }],
  pages: [{ id: 'home', title: 'Home', sections: [
    { id: 'c', type: 'heroCarousel', slides: [{ title: 'a', media: 's2' }, { title: 'b', media: 's0', mobileMedia: 's0' }, { title: 'c', media: 'b0' }] },
    { id: 'l', type: 'logoWall', items: [{ media: 'l0', name: 'L' }] },
    { id: 't', type: 'team', items: [{ media: 's0', name: 'Someone' }] },
    { id: 'v', type: 'banner', media: 'v1' },
  ] }]
});

describe('Only marked: hand-picked pictures', () => {
  it('does nothing with the other choices, or in a client presentation', () => {
    for (const r of ['', 'only']) { const c = site(r); expect(applyMarkedOnly(c)).toBe(c); }
    const p = { ...site(), __proposal: true }; expect(applyMarkedOnly(p)).toBe(p);
  });
  it('swaps for a marked one from the category, else leaves it empty, and keeps the saved picks', () => {
    const c = site(), before = JSON.stringify(c), s = applyMarkedOnly(c).pages[0].sections[0].slides;
    expect(s.map((x: any) => x.media)).toEqual(['s2', 's1', '']);
    expect(s[1].mobileMedia).toBe('');
    expect(JSON.stringify(c)).toBe(before);
  });
  it('keeps hand-added logos and article covers; never swaps a person; a video is not replaced by a photo', () => {
    const o = applyMarkedOnly(site()), S = o.pages[0].sections;
    expect(S[1].items[0].media).toBe('l0'); expect(o.posts[0].cover).toBe('b0');
    expect(S[2].items[0].media).toBe(''); expect(S[3].media).toBe('');
  });
  it('a pop-up list has no gaps and no picture twice; flows are covered', () => {
    const o = applyMarkedOnly(site()), list = o.modals[0].media;
    expect(new Set(list).size).toBe(list.length); expect(list).toContain('s1'); expect(list).not.toContain('b0'); expect(list).not.toContain('s0');
    expect(['s1', 's2']).toContain(o.flows[0].items[0].media);
  });
  it('no unmarked file is left outside the exceptions, and marking one brings it back', () => {
    const c = site(); expect([...holdUnmarked(c).held.keys()].sort()).toEqual(['b0', 's0', 'v1']);
    c.media.find((m: any) => m.id === 'b0').forSite = true;
    expect(applyMarkedOnly(c).pages[0].sections[0].slides[2].media).toBe('b0');
  });
  it('Health check says what is kept back, with a Mark it button', () => {
    const rows = runHealth(site()).issues.filter((x: any) => x.id.startsWith('img:held:'));
    expect(rows.map((x: any) => x.mark).sort()).toEqual(['b0', 's0', 'v1']);
    expect(rows.find((x: any) => x.mark === 'b0')!.detail).toMatch(/left empty/);
  });
});
