import { describe, it, expect } from 'vitest';
import { makeAdCopy, deleteAd, adCarousels, adPreviewId, slideSound, slideVolume, adFrom } from '../src/studio/adcarousels.js';
import { storySources } from '../src/studio/maker.js';
import { carouselSources } from '../src/studio/carousel.js';
import { socialSources } from '../src/studio/social.js';
import { quickSources } from '../src/studio/quickpost.js';
import { keyArea, configAreas } from '../src/studio/roles.js';
import { normalize, mediaUsage } from '../src/studio/data.js';

const cfg = () => ({
  site: { homePage: 'home' }, motion: { slideDuration: 7 }, flows: [], posts: [], categories: [],
  media: [{ id: 'm-a', kind: 'image' }, { id: 'm-v', kind: 'video' }],
  pages: [{ id: 'home', title: 'Home', sections: [
    { id: 's-hc', type: 'heroCarousel', name: 'Home slides', hidden: false, slides: [
      { title: 'One', lede: 'First', media: 'm-a' }, { title: 'Two', lede: 'Second', media: 'm-v', sound: 'on' }, { title: 'Three', lede: 'Third' }] }] }],
});

describe('ads only carousels', () => {
  it('copies a site carousel without touching it', () => {
    const c: any = cfg();
    const a: any = makeAdCopy(c, 's-hc', { now: '2026-12-08' });
    expect(a.id).toMatch(/^ad-/); expect(a.name).toBe('Ads · Home slides');
    expect(a.from).toEqual({ page: 'home', sec: 's-hc' }); expect(a.linkPage).toBe('home');
    a.slides[0].title = 'Changed';
    expect(c.pages[0].sections[0].slides[0].title).toBe('One');
    expect(adCarousels(c)).toHaveLength(1);
    expect(adFrom(c, a)).toContain('Home slides');
  });
  it('duplicates an ads only carousel and deletes one', () => {
    const c: any = cfg(); const a: any = makeAdCopy(c, 's-hc'); const b: any = makeAdCopy(c, a.id);
    expect(b.name).toBe('Ads · Home slides (copy)'); expect(adCarousels(c)).toHaveLength(2);
    expect(deleteAd(c, a.id)).toBe(true); expect(adCarousels(c).map((x: any) => x.id)).toEqual([b.id]);
    expect(makeAdCopy(c, 'nope')).toBeNull();
  });
  it('never goes on a page', () => {
    const c: any = cfg(); makeAdCopy(c, 's-hc');
    expect(c.pages[0].sections).toHaveLength(1);
  });
  it('is listed by Video maker, Carousel posts, Create posts and One click', () => {
    const c: any = cfg(); const a: any = makeAdCopy(c, 's-hc');
    const st = storySources(c).find((x: any) => x.key === 'ad:' + a.id);
    expect(st && st.group).toBe('Ads only carousels'); expect(st.slides).toHaveLength(3);
    expect(carouselSources(c).filter((x: any) => x.key === 'ad:' + a.id)).toHaveLength(1);
    const so = socialSources(c).find((x: any) => x.key === 'ad:' + a.id);
    expect(so.title.en).toBe('One'); expect(so.slides.map((x: any) => x.title.en)).toEqual(['Two', 'Three']); expect(so.link).toBe('home');
    expect(quickSources(c).some((x: any) => x.key === 'ad:' + a.id)).toBe(true);
  });
  it('counts its pictures as used', () => {
    const c: any = cfg(); c.pages = []; const a: any = { id: 'ad-1', type: 'heroCarousel', slides: [{ title: 'x', media: 'm-a' }] }; c.adCarousels = [a];
    expect(mediaUsage(c).has('m-a')).toBe(true);
  });
  it('keeps the list through normalize and belongs to the Social area', () => {
    expect(normalize({}).adCarousels).toEqual([]);
    expect(keyArea('adCarousels')).toBe('social');
    expect(configAreas({ adCarousels: [] }, { adCarousels: [{ id: 'ad-1' }] })).toEqual(['social']);
  });
  it('reads the preview address', () => {
    expect(adPreviewId('_ad/ad-x1')).toBe('ad-x1'); expect(adPreviewId('home')).toBeNull();
  });
});

describe('video sound', () => {
  it('is muted unless the slide or carousel says otherwise', () => {
    expect(slideSound({}, {})).toBe('muted');
    expect(slideSound({ sound: 'on' }, {})).toBe('on');
    expect(slideSound({ sound: 'on' }, { sound: 'muted' })).toBe('muted');
    expect(slideSound({}, { sound: 'on' })).toBe('on');
  });
  it('volume follows slide, then carousel, then full', () => {
    expect(slideVolume({}, {})).toBe(1);
    expect(slideVolume({ volume: 0.4 }, {})).toBe(0.4);
    expect(slideVolume({ volume: 0.4 }, { volume: 0.2 })).toBe(0.2);
    expect(slideVolume({ volume: 3 }, { volume: '' })).toBe(1);
  });
});

describe('preview shapes', () => {
  it('follows the saved shape and fits the box', async () => {
    const { adShape, shapeFit } = await import('../src/studio/adcarousels.js');
    expect(adShape({})[0]).toBe('site'); expect(adShape({ previewShape: 'vertical' })[0]).toBe('vertical');
    const f = shapeFit(adShape({ previewShape: 'vertical' }), 600, 480);
    expect(f.scale).toBe(0.5); expect(f.outW).toBe(270); expect(f.outH).toBe(480);
    expect(shapeFit(adShape({ previewShape: 'square' }), 2000, 2000).scale).toBe(1);
  });
});
