import { describe, it, expect } from 'vitest';
import { scaleOf, scaleOn, scaleSizes, scaleVars, fluid, phoneRatio, customSizePlaces, backToScale, allBackToScale, globalSizesSet, decoForScale, LEVELS } from '../src/studio/typescale.js';

const cfg = (scale: any = {}): any => ({
  theme: { type: { titleSize: 1.2, headingSize: 1, subSize: 1, bodySize: 1, labelSize: 1, scale }, modals: { titleSize: 1 } },
  motion: { deco: { itemTitleSize: 1.3, itemTextSize: '', groupTitleSize: '', itemTitleColor: '#ff0000' } },
  pages: [
    { id: 'home', title: { en: 'Home' }, text: { custom: true, headingSize: 1.4, heading: '#ffffff' }, sections: [
      { id: 's1', type: 'division', title: { en: 'Services' }, style: { custom: true, titleSize: '1.3' }, itemTitleSize: 1.2 },
      { id: 's2', type: 'text', style: { custom: false, titleSize: 2 } },
      { id: 'hc', type: 'heroCarousel', look: { custom: true, titleSize: 0.8 }, slides: [{ title: { en: 'Hello' }, look: { custom: true, titleSize: 1.1 } }, { look: { custom: true } }] },
      { id: 'b', type: 'block', style: { custom: true, titleSize: 3 } },
    ] },
    { id: 'about', text: { custom: true, headingSize: 1.2 } },
  ],
  modals: [{ id: 'm1', title: { en: 'Print' }, look: { custom: true, titleSize: 0.9 }, sections: [] }],
});

describe('type scale settings', () => {
  it('is off until a preset is picked', () => {
    expect(scaleOn(cfg())).toBe(false);
    expect(scaleOn(cfg({ preset: 'nope' }))).toBe(false);
    expect(scaleOn(cfg({ preset: 'balanced' }))).toBe(true);
    expect(scaleOf({})).toEqual({ preset: '', base: 17, top: 6, phone: 'gentle' });
    expect(scaleOf(cfg({ preset: 'strong', base: 99, top: 1, phone: 'same' }))).toEqual({ preset: 'strong', base: 22, top: 4, phone: 'same' });
  });
  it('gives no variables while off, so the designed sizes stay', () => {
    const v = scaleVars(cfg());
    expect(Object.values(v).every((x) => x === null)).toBe(true);
    expect(Object.keys(v)).toHaveLength(LEVELS.length);
  });
});

describe('sizes', () => {
  it('keeps every level in order, biggest first, on computers and phones', () => {
    for (const preset of ['gentle', 'balanced', 'strong', 'dramatic']) {
      const s = scaleSizes({ preset, base: 17, top: 6, phone: 'gentle' });
      for (let i = 1; i < s.length; i++) {
        expect(s[i].desk).toBeLessThanOrEqual(s[i - 1].desk);
        expect(s[i].phone).toBeLessThanOrEqual(s[i - 1].phone);
      }
      expect(s.find((x) => x.id === 'body')!.desk).toBe(17);
    }
  });
  it('uses base × ratio^steps', () => {
    const s = scaleSizes({ preset: 'balanced', base: 16, top: 6 });
    expect(s.find((x) => x.id === 'section')!.desk).toBeCloseTo(16 * 1.25 ** 4, 1);
    expect(s.find((x) => x.id === 'hero')!.desk).toBeCloseTo(16 * 1.25 ** 6, 1);
  });
  it('makes phones gentler and never bigger than computers', () => {
    expect(phoneRatio(1.5)).toBeCloseTo(1.3);
    expect(phoneRatio(1.5, 'same')).toBe(1.5);
    const s = scaleSizes({ preset: 'dramatic', base: 18, top: 8 });
    s.forEach((x) => expect(x.phone).toBeLessThanOrEqual(x.desk));
    expect(s[0].desk).toBeLessThanOrEqual(144); // biggest titles are capped
  });
  it('writes fluid CSS sizes between phone and computer', () => {
    expect(fluid(16, 16)).toBe('1rem');
    const f = fluid(32, 64);
    expect(f.startsWith('clamp(2rem,')).toBe(true);
    expect(f.endsWith(', 4rem)')).toBe(true);
    const v: any = scaleVars(cfg({ preset: 'balanced' }));
    expect(v['--sc-hero']).toMatch(/^clamp\(/);
  });
});

describe('places with their own size', () => {
  it('lists pages, sections, carousels, slides and pop-ups that are set to Custom', () => {
    const list = customSizePlaces(cfg());
    const ids = list.map((p) => p.kind + ':' + p.id);
    expect(ids).toEqual(['page:home', 'section:s1', 'section:hc', 'slide:hc:0', 'page:about', 'modal:m1']);
    expect(list.find((p) => p.id === 's1')!.sizes.map((s) => s.key)).toEqual(['style.titleSize', 'itemTitleSize']);
    expect(list.find((p) => p.id === 's1')!.where).toBe('Home');
  });
  it('Back to scale clears only the sizes and keeps other own settings', () => {
    const c = cfg();
    const home = customSizePlaces(c)[0];
    expect(backToScale(home)).toBe(1);
    expect(c.pages[0].text).toEqual({ custom: true, heading: '#ffffff' }); // the colour stays, so it stays Custom
    const about = customSizePlaces(c).find((p) => p.id === 'about')!;
    backToScale(about);
    expect(c.pages[1].text.custom).toBe(false); // nothing left: follows the site again
    const s1 = customSizePlaces(c).find((p) => p.id === 's1')!;
    backToScale(s1);
    expect(c.pages[0].sections[0].itemTitleSize).toBe('');
  });
  it('puts every place back on the scale', () => {
    const c = cfg();
    expect(allBackToScale(c)).toEqual({ places: 6, sizes: 7 });
    expect(customSizePlaces(c)).toEqual([]);
  });
  it('lists Design size settings the scale replaces', () => {
    expect(globalSizesSet(cfg()).map((x) => x.path)).toEqual(['theme.type.titleSize', 'motion.deco.itemTitleSize']);
  });
  it('item sizes from Design give way while the scale is on', () => {
    const c = cfg();
    expect(decoForScale(c, c.motion.deco)).toBe(c.motion.deco);
    const on = cfg({ preset: 'gentle' });
    const d = decoForScale(on, on.motion.deco);
    expect(d.itemTitleSize).toBe('');
    expect(d.itemTitleColor).toBe('#ff0000');
  });
});
import { placeFor } from '../src/studio/typescale.js';
describe('placeFor', () => {
  it('reads one holder', () => {
    const c = cfg();
    expect(placeFor(c.pages[0].sections[2], 'section').sizes.map((s: any) => s.key)).toEqual(['look.titleSize']);
    expect(placeFor(c.modals[0], 'modal').sizes).toHaveLength(1);
    expect(placeFor(c.pages[0].sections[1], 'section').sizes).toHaveLength(0);
  });
});
