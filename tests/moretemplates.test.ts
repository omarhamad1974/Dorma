import { describe, it, expect } from 'vitest';
import { TEMPLATES, MODAL_TEMPLATES, PAGE_STARTERS, modalTemplateSections, starterSections, templateById } from '../src/studio/blocks.js';
import { RECIPES, recipeSections } from '../src/studio/pagetools.js';
import { makeFromCategory, MAKE_WHAT } from '../src/studio/servicesfill.js';
import { SECTION_BLANK } from '../src/studio/data.js';

let n = 0; const uid = (p: string) => p + '-' + (++n);

describe('the 7 extra templates and special cases', () => {
  it('every recipe, pop-up and page starter is made of real templates', () => {
    RECIPES.forEach((r: any) => r.parts.forEach((p: string) => { if (p[0] !== '@') expect(templateById(p), r.id + ' ' + p).toBeTruthy(); }));
    RECIPES.forEach((r: any) => expect(recipeSections(r.id, SECTION_BLANK).length, r.id).toBe(r.parts.length));
    MODAL_TEMPLATES.forEach((m: any) => expect(modalTemplateSections(m.id).length, m.id).toBe(m.parts.length));
    PAGE_STARTERS.forEach((p: any) => expect(starterSections(p.id).length, p.id).toBe(p.parts.length));
  });
  it('starters that bring their own hero start with it', () => {
    PAGE_STARTERS.filter((p: any) => p.noHero).forEach((p: any) => {
      const first: any = starterSections(p.id)[0]; expect(['freeLayout', 'heroCarousel', 'styleDots', 'modelHero', 'tableAsk', 'tableTalk', 'tableHero', 'pressHero', 'pressIntro', 'pressFollow', 'streetGate', 'streetHero', 'streetFull', 'screenOpen', 'screenIntro', 'showOpen', 'showIntro', 'wallOpen', 'wallIntro', 'coverOpen', 'coverIntro'], p.id).toContain(first.type);
    });
  });
  it('keeps facts only Dorma can give as placeholders', () => {
    const offer = JSON.stringify(modalTemplateSections('mt-seasonal'));
    expect(offer).toContain('[To be supplied by Dorma]'); expect(offer).toContain('[تُضاف من قِبل دورما]');
    expect(offer).not.toMatch(/\d+%/);
  });
  it('the WhatsApp offer message is in both languages', () => {
    const s: any = templateById('cta-whatsapp-offer')!.make();
    expect(s.button.action.type).toBe('whatsapp'); expect(s.button.action.message.ar).toBeTruthy();
  });
  it('Create from services makes a service page at a glance', () => {
    expect(MAKE_WHAT.map((m: any) => m[0])).toContain('glance');
    const cfg: any = { pages: [], categories: [{ id: 'svc', label: { en: 'Signage', ar: 'اللافتات' }, kind: 'service', text: { en: 'Short', ar: 'قصير' }, desc: { en: 'Long', ar: 'طويل' }, icon: 'd-sign' }] };
    const r: any = makeFromCategory(cfg, cfg.categories[0], { what: 'glance' }, uid);
    expect(r.ok).toBe(true);
    const types = cfg.pages[0].sections.map((s: any) => s.type);
    expect(types).toEqual(['pageBanner', 'about', 'beforeAfter', 'related', 'gallery', 'cta']);
    expect(cfg.pages[0].sections[1].headIcon).toBe('d-sign');
    const cta = cfg.pages[0].sections[5]; expect(cta.button.action.type).toBe('whatsapp'); expect(cta.title.ar).toContain('اللافتات');
    expect(cfg.categories[0].page).toBe(cfg.pages[0].id);
  });
  it('adds posters to the gallery', () => {
    ['fl-poster-overlap', 'fl-poster-since', 'fl-poster-ring', 'fl-poster-offer'].forEach((id) => expect(TEMPLATES.some((t: any) => t.id === id), id).toBe(true));
  });
});
