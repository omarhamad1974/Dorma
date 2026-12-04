import { describe, it, expect } from 'vitest';
import { sectionGo, pageGo, sectionName, flowName, modalName } from '../src/studio/namelabels';
import { SECTION_TYPES } from '../src/studio/data';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const cfg: Any = { pages: [{ id: 'home', title: 'Home', sections: [] }], blocks: [{ id: 'b1', name: 'Contact strip' }], flows: [{ id: 'f1', name: 'Services flow' }] };

describe('name labels', () => {
  it('opens a page section on its page, with the section open', () => {
    expect(sectionGo({ kind: 'page', id: 'home' }, { id: 's1', type: 'about' }, cfg)).toEqual({ panel: 'pages', sel: 'home', section: 's1' });
  });
  it('opens a linked block in Blocks, a carousel in Carousels, a modal section in its modal', () => {
    expect(sectionGo({ kind: 'page', id: 'home' }, { id: 's1', type: 'cta', _block: 'b1' }, cfg)).toEqual({ panel: 'blockLib', sel: 'b1' });
    expect(sectionGo({ kind: 'page', id: 'home' }, { id: 'c1', type: 'heroCarousel' }, cfg)).toEqual({ panel: 'carousels', sel: 'c1' });
    expect(sectionGo({ kind: 'modal', id: 'md-1' }, { id: 's2', type: 'about' }, cfg)).toEqual({ panel: 'modals', sel: 'md-1', section: 's2' });
  });
  it('opens a blog post in Blog', () => {
    expect(sectionGo({ kind: 'post', id: 'p1' }, { id: 'ph', type: 'hero' }, cfg)).toEqual({ panel: 'blog', sel: 'p1' });
    expect(pageGo({ id: 'post/x', isPost: true, postId: 'p1' })).toEqual({ panel: 'blog', sel: 'p1' });
    expect(pageGo({ id: 'home' })).toEqual({ panel: 'pages', sel: 'home' });
  });
  it('names sections by type and title, blocks by their saved name', () => {
    expect(sectionName(cfg, { type: 'pageBanner', title: { en: 'Printing', ar: 'طباعة' } }, SECTION_TYPES).text).toBe('Banner · Printing');
    expect(sectionName(cfg, { type: 'about', anchor: 'who-we-are' }, SECTION_TYPES).text).toBe('About · who-we-are');
    const b = sectionName(cfg, { type: 'cta', _block: 'b1' }, SECTION_TYPES);
    expect(b.kind).toBe('Block'); expect(b.text).toMatch(/^Contact strip · /);
    expect(flowName(cfg, 'f1')).toBe('Services flow');
    expect(modalName({ id: 'md-q', name: 'Quote form' })).toBe('Quote form');
  });
});
