import { describe, expect, it } from 'vitest';
import * as Sets from '../src/studio/carouselsets';
import { carouselTimes } from '../src/studio/carouseltime';
import { planCarousel } from '../src/studio/carouselstarts';

const { applySet, carouselSets, dropSet, filmWith, readSet, saveSet, setWords } = Sets as any;
const T = (en: string, ar = '') => ({ en, ar });
const cfg = (): any => ({ motion: { slideDuration: 7 }, flows: [], pages: [], media: ['a1', 'a2', 'a3', 'a4', 'b1'].map((id) => ({ id, kind: 'image', url: id, category: id[0] })),
  categories: [{ id: 'top', kind: 'service', label: T('Print') }, { id: 'a', parent: 'top', label: T('Offset'), text: T('Long runs.'), desc: T('First sentence here now. Second sentence here now. Third sentence here now.') }, { id: 'b', parent: 'top', label: T('Digital'), text: T('Short runs.') }] });
const car = (): any => ({ type: 'heroCarousel', change: 'dots', slides: [{ title: T('One'), media: 'a1', category: 'a', timing: { duration: 4 } }, { title: T('Two'), media: 'b1', category: 'b', timing: { duration: 4, title: 2 } }] });

describe('saved settings', () => {
  it('puts the timing and the change on another carousel, and leaves its slides alone', () => {
    const c = cfg(), s = saveSet(c, 'Reels, fast', readSet(c, car(), { film: { shape: 'vertical', music: 'm1', volume: 0.5, post: { x: 1 } } })), other: any = { type: 'heroCarousel', change: 'wipe', slides: [{ title: T('Mine'), media: 'a2', timing: { duration: 12 } }, { title: T('Too'), media: 'a3' }] };
    applySet(c, other, s); expect(other.change).toBe('dots'); expect(carouselTimes(c, other).rows.map((r: any) => r.stay)).toEqual([4, 4]); expect(other.slides.map((x: any) => x.media)).toEqual(['a2', 'a3']); expect(other.slides[0].title.en).toBe('Mine');
    expect((s.film as any).post).toBeUndefined(); expect(filmWith({ shape: 'square', post: { day: 1 } }, s)).toEqual({ shape: 'vertical', music: 'm1', volume: 0.5, post: { day: 1 } });
    expect(setWords(s, { changes: [['dots', 'Printed dots']], shapes: [['vertical', '9:16 · Reels']] as any })).toBe('4 s per slide · Printed dots · 9:16 · with music');
  });
  it('the same name replaces it and keeps its video part; removing works', () => {
    const c = cfg(); saveSet(c, 'Fast', readSet(c, car(), { film: { shape: 'square' } })); saveSet(c, 'fast', readSet(c, { ...car(), change: 'wipe' }));
    expect(carouselSets(c)).toHaveLength(1); expect(c.carouselSets[0].look.change).toBe('wipe'); expect(c.carouselSets[0].film.shape).toBe('square'); expect(dropSet(c, c.carouselSets[0].id)).toBe(true); expect(carouselSets(c)).toHaveLength(0);
  });
});
it('pictures per service: each service gives that many slides, with its own sentences', () => {
  const c = cfg(), one = planCarousel(c, 'blank', { kind: 'service', id: 'top', depth: '1' }).section.slides, three = planCarousel(c, 'blank', { kind: 'service', id: 'top', depth: '1', per: 3 }).section.slides;
  expect(one).toHaveLength(2); expect(three.map((s: any) => s.category)).toEqual(['a', 'a', 'a', 'b']); expect(new Set(three.map((s: any) => s.media)).size).toBe(4); expect(three[1].lede.en).toBe('First sentence here now.');
  expect(readSet(c, { slides: three }).per).toBe(3);
});
