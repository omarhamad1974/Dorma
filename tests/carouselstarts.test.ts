import { describe, it, expect } from 'vitest';
import { carouselStarts, startSection, planCarousel, savePlan, linesToSlides, placeOn, openingOf, MAX_SLIDES } from '../src/studio/carouselstarts.js';
import { adCarousels } from '../src/studio/adcarousels.js';
import { applyServicesTree } from '../src/studio/servicesfill.js';
import { expandBlocks, placement } from '../src/studio/blocks.js';
import { normalize } from '../src/studio/data.js';

const cfg = (): any => { const c: any = normalize({}); c.flows = []; c.adCarousels = [];
  c.categories = [{ id: 'co', label: { en: 'Print', ar: 'طباعة' }, kind: 'service' }, { id: 'g', label: 'Packaging', parent: 'co', text: 'Boxes' }, { id: 'h', label: 'Books', parent: 'co' },
    { id: 's1', label: 'Boxes', parent: 'g', text: 'Folded and flat', page: 'boxes' }, { id: 's2', label: 'Bags', parent: 'g' }];
  c.media = ['g', 's1', 's1', 's2', 'h'].map((k, i) => ({ id: 'm' + i, kind: 'image', src: 'x.jpg', category: k }));
  c.pages = [{ id: 'home', title: 'Home', sections: [{ id: 'x', type: 'hero', title: 'Hi' }] }, { id: 'boxes', title: 'Boxes', category: 's1', sections: [{ id: 'y', type: 'cards', title: { en: 'Made to size', ar: 'حسب المقاس' }, text: 'Any size', items: [] }, { id: 'z', type: 'contact', title: 'Contact' }] }]; return c; };

describe('a new carousel', () => {
  it('offers every ready hero carousel, his own templates, and blank last', () => {
    const c = cfg(); c.adCarousels = [{ id: 'ad-1', type: 'heroCarousel', name: 'Mine', tpl: true, change: 'dots', slides: [{ title: 'a' }] }, { id: 'ad-2', type: 'heroCarousel', name: 'Other', slides: [] }];
    const l = carouselStarts(c), ids = l.map((s: any) => s.id);
    expect(ids).toEqual(expect.arrayContaining(['hero-classic', 'hero-centre', 'hero-circle-dark', 'hero-steps-dots', 'own:ad-1'])); expect(ids).not.toContain('own:ad-2'); expect(ids[ids.length - 1]).toBe('blank');
    expect(startSection(c, 'own:ad-1')).toMatchObject({ change: 'dots' }); expect(startSection(c, 'own:ad-1').tpl).toBeUndefined();
    l.forEach((s: any) => expect(startSection(c, s.id).type).toBe('heroCarousel'));
  });
  it('fills with a service: a slide for each part under it, buttons included, and draws on a page', () => {
    const c = cfg(), p = planCarousel(c, 'hero-classic', { kind: 'service', id: 'g' });
    expect(p.name).toBe('Packaging'); expect(p.section.slides.map((s: any) => s.title.en)).toEqual(['Boxes', 'Bags']); expect(p.section.slides[0].media).toBeTruthy();
    expect(c.flows).toHaveLength(0); expect(c.adCarousels).toHaveLength(0); // planning saves nothing
    const a = savePlan(c, p); expect(adCarousels(c)).toHaveLength(1); expect(c.flows.length).toBe(p.flows.length);
    a.slides.filter((s: any) => s.flowId).forEach((s: any) => expect(c.flows.some((f: any) => f.id === s.flowId)).toBe(true));
    c.pages[0].sections.unshift(placement(a.id)); expect(applyServicesTree(expandBlocks(c)).pages[0].sections[0].slides).toHaveLength(2);
  });
  it('makes services the steps when the template keeps its steps on the slide', () => {
    const c = cfg(), p = planCarousel(c, 'hero-steps-dots', { kind: 'service', id: 'co' });
    expect(p.section.source).toBeUndefined(); expect(p.section.steps).toBe('stay'); expect(p.section.slides[0].title.en).toBe('Packaging');
    expect(p.flows.find((f: any) => f.id === p.section.slides[0].flowId)!.items).toHaveLength(2);
    expect(planCarousel(c, 'hero-steps-dots', {} as any).section.slides.length).toBeGreaterThan(0);
  });
  it('fills with a page or typed lines, never more than fits', () => {
    const c = cfg(), p = planCarousel(c, 'hero-centre', { kind: 'page', id: 'boxes' });
    expect(p.section.slides).toHaveLength(1); expect(p.section.slides[0].title.ar).toBe('حسب المقاس'); expect(p.section.slides[0].media).toBeTruthy(); expect(p.flows).toHaveLength(1);
    const w = planCarousel(c, 'hero-classic', { kind: 'words', text: 'One: first line\nTwo', pics: 'g' }); expect(w.section.slides.map((s: any) => s.title.en)).toEqual(['One', 'Two']); expect(w.section.slides.every((s: any) => s.media)).toBe(true);
    c.categories.push(...Array.from({ length: 12 }, (_, i) => ({ id: 'k' + i, label: 'K' + i, parent: 'g' }))); expect(planCarousel(c, 'hero-classic', { kind: 'service', id: 'g' }).section.slides).toHaveLength(MAX_SLIDES);
  });
  it('reads typed lines in both languages', () => {
    expect(linesToSlides('1. Boxes | Any size\n- علب: بأي مقاس\nBags / أكياس\n\n')).toMatchObject([{ title: { en: 'Boxes' }, lede: { en: 'Any size' } }, { title: { en: '', ar: 'علب' }, lede: { ar: 'بأي مقاس' } }, { title: { en: 'Bags', ar: 'أكياس' } }]);
    expect(linesToSlides('Open 9:30 to 17:00')[0].title.en).toBe('Open 9:30 to 17:00');
  });
  it('goes on a page in place of its opening, which stays there hidden', () => {
    const c = cfg(), page = c.pages[0]; expect(openingOf(page).id).toBe('x'); expect(openingOf(c.pages[1])).toBeNull();
    const old = placeOn(page, placement('ad-1'), 'instead'); expect(old).toMatchObject({ id: 'x', hidden: true }); expect(page.sections.map((s: any) => s.type)).toEqual(['block', 'hero']);
    placeOn(page, { id: 'e', type: 'cta' }, 'end'); expect(page.sections[2].id).toBe('e');
  });
});
