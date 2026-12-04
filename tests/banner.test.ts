import { describe, it, expect } from 'vitest';
import { switchTop, topKind, bannerHeight, isLight, bannerBlank } from '../src/studio/banner';
import { SECTION_TYPES, SECTION_BLANK } from '../src/studio/data';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
let n = 0;
const make = (type: string): Any => ({ id: 's' + ++n, type, ...(SECTION_BLANK as Any)[type]() });
const page = (): Any => ({ id: 'p', sections: [
  { id: 'h1', type: 'hero', title: 'Big title', lede: 'Line', eyebrow: 'Print', media: 'm-1', button: { label: 'Go', action: { type: 'page', target: 'x' } } },
  { id: 'a1', type: 'about', text: 'About' }] });

describe('page banner', () => {
  it('is a section type with a blank', () => {
    expect((SECTION_TYPES as Any).pageBanner.label).toMatch(/Banner/);
    expect((SECTION_BLANK as Any).pageBanner()).toEqual(bannerBlank());
  });
  it('switches a hero page to a banner, carrying the words, hiding (not deleting) the hero', () => {
    const p = page(); expect(topKind(p)).toBe('hero');
    const r = switchTop(p, 'banner', make);
    expect(r.changed).toBe(true);
    expect(p.sections[0].type).toBe('pageBanner');
    expect(p.sections[0].title).toBe('Big title');
    expect(p.sections[0].media).toBe('m-1');
    expect(p.sections[0].button.label).toBe('Go');
    expect(p.sections.find((s: Any) => s.id === 'h1').hidden).toBe(true);
    expect(topKind(p)).toBe('banner');
  });
  it('switches back to the same hero, hiding the banner', () => {
    const p = page(); switchTop(p, 'banner', make);
    const bannerId = p.sections[0].id;
    const r = switchTop(p, 'hero', make);
    expect(r.made).toBe(null);
    expect(p.sections[0].id).toBe('h1');
    expect(p.sections[0].hidden).toBe(false);
    expect(p.sections.find((s: Any) => s.id === bannerId).hidden).toBe(true);
    // and to the banner again: the same banner comes back
    switchTop(p, 'banner', make);
    expect(p.sections[0].id).toBe(bannerId);
    expect(p.sections.length).toBe(3);
  });
  it('can start a page with nothing special, and add a banner to a plain page', () => {
    const p = page(); switchTop(p, 'none', make);
    expect(topKind(p)).toBe('none');
    const q: Any = { id: 'q', sections: [{ id: 'a', type: 'about' }] };
    const r = switchTop(q, 'banner', make);
    expect(r.made && r.made.type).toBe('pageBanner');
    expect(q.sections.map((s: Any) => s.type)).toEqual(['pageBanner', 'about']);
    expect(q.sections[1].hidden).toBeFalsy();
  });
  it('does nothing when the top is already that kind', () => {
    const p = page(); expect(switchTop(p, 'hero', make).changed).toBe(false);
  });
  it('takes a carousel slide\'s words', () => {
    const p: Any = { sections: [{ id: 'c', type: 'heroCarousel', slides: [{ title: 'Slide one', lede: 'x', media: 'm-9' }] }] };
    switchTop(p, 'banner', make);
    expect(p.sections[0].title).toBe('Slide one');
    expect(p.sections[0].media).toBe('m-9');
  });
  it('works out its height and light colours', () => {
    expect(bannerHeight({ height: 's' })).toBe(280);
    expect(bannerHeight({ height: 'l', heightPx: '' })).toBe(560);
    expect(bannerHeight({ height: 'l', heightPx: 330 })).toBe(330);
    expect(bannerHeight({ heightPx: 20 })).toBe(160);
    expect(isLight('#ffcb08')).toBe(true);
    expect(isLight('#0072bc')).toBe(false);
    expect(isLight('')).toBe(false);
  });
});
