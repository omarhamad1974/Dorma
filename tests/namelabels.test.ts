import { describe, it, expect } from 'vitest';
import { sectionGo, pageGo, sectionName, flowName, modalName, studioSectionName, autoSectionName } from '../src/studio/namelabels';
import { SECTION_TYPES } from '../src/studio/data';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const cfg: Any = { pages: [{ id: 'home', title: 'Home', sections: [] }], blocks: [{ id: 'b1', name: 'Contact strip' }], flows: [{ id: 'f1', name: 'Services flow' }] };

describe('name labels', () => {
  it('opens a page section on its page, with the section open', () => {
    expect(sectionGo({ kind: 'page', id: 'home' }, { id: 's1', type: 'about' }, cfg)).toEqual({ panel: 'pages', sel: 'home', section: 's1', rename: true });
  });
  it('opens a linked block in Blocks, a carousel in Carousels, a modal section in its modal', () => {
    expect(sectionGo({ kind: 'page', id: 'home' }, { id: 's1', type: 'cta', _block: 'b1' }, cfg)).toEqual({ panel: 'blockLib', sel: 'b1', rename: true });
    expect(sectionGo({ kind: 'page', id: 'home' }, { id: 'c1', type: 'heroCarousel' }, cfg)).toEqual({ panel: 'pages', sel: 'home', section: 'c1', rename: true });
    expect(sectionGo({ kind: 'modal', id: 'md-1' }, { id: 's2', type: 'about' }, cfg)).toEqual({ panel: 'modals', sel: 'md-1', section: 's2', rename: true });
  });
  it('opens a blog post in Blog', () => {
    expect(sectionGo({ kind: 'post', id: 'p1' }, { id: 'ph', type: 'hero' }, cfg)).toEqual({ panel: 'blog', sel: 'p1', rename: true });
    expect(pageGo({ id: 'post/x', isPost: true, postId: 'p1' })).toEqual({ panel: 'blog', sel: 'p1', rename: true });
    expect(pageGo({ id: 'home' })).toEqual({ panel: 'pages', sel: 'home', rename: true });
  });
  it('names sections with their name in the studio, else the same words the studio lists show', () => {
    const banner = sectionName(cfg, { id: 'pb', type: 'pageBanner', title: { en: 'Printing', ar: 'طباعة' } }, SECTION_TYPES);
    expect(banner.kind).toBe('Banner'); expect(banner.text).toBe('Printing'); expect(banner.id).toBe('pb');
    expect(sectionName(cfg, { id: 'a1', type: 'about', name: 'Who we are (home)', title: 'About us' }, SECTION_TYPES).text).toBe('Who we are (home)');
    expect(sectionName(cfg, { id: 'a2', type: 'about' }, SECTION_TYPES).text).toBe(SECTION_TYPES.about.label);
    expect(sectionName(cfg, { id: 'c1', type: 'heroCarousel', slides: [{ title: 'Print that sells' }] }, SECTION_TYPES)).toMatchObject({ kind: 'Carousel', text: 'Print that sells' });
    const b = sectionName(cfg, { id: 'x', type: 'cta', _block: 'b1' }, SECTION_TYPES);
    expect(b.kind).toBe('Saved section'); expect(b.text).toBe('Contact strip'); expect(b.id).toBe('b1');
    expect(flowName(cfg, 'f1')).toBe('Services flow');
    expect(modalName({ id: 'md-q', name: 'Quote form' })).toBe('Quote form');
  });
  it('matches the studio name for placed blocks and falls back to the automatic name', () => {
    expect(studioSectionName({ type: 'block', blockId: 'b1' }, SECTION_TYPES, cfg.blocks)).toBe('↻ Contact strip');
    expect(studioSectionName({ type: 'block', blockId: 'gone' }, SECTION_TYPES, cfg.blocks)).toBe('↻ Missing saved section');
    expect(autoSectionName({ type: 'about', eyebrow: 'Since 2000' }, SECTION_TYPES)).toBe('Since 2000');
  });
});
