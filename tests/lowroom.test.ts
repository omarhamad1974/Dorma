import { describe, it, expect } from 'vitest';
import { VIDEO_SIZES, LOW_ROOM, lowRoom, normalizeVideo, storySources, slidesFromStory } from '../src/studio/maker.js';
import { normalizeFilm, filmedCarousel, hasFlows, filmSig } from '../src/studio/carouselfilmplan.js';
import { carouselTimes } from '../src/studio/carouseltime.js';
import { normalizeQuick } from '../src/studio/quickpost.js';
import { readSet } from '../src/studio/carouselsets.js';
type Any = any;

const T = (en: string, ar = '') => ({ en, ar });
const cfg: Any = { motion: {}, media: [], pages: [], modals: [], categories: [], flows: [
  { id: 'f1', name: 'One', items: [{ id: 'a', label: T('Cards', 'بطاقات'), detail: T('Thick paper.', 'ورق سميك.'), media: 'p9' }, { id: 'b', label: T('Leaflets') }, { id: 'c', label: T('Gone'), hidden: true }] },
  { id: 'f2', items: [{ id: 'd', label: T('Booths') }] }] };
const car = (o: Any = {}): Any => ({ id: 'ad-1', type: 'heroCarousel', name: 'Mine', slides: [{ title: T('Print'), media: 'p1', flowId: 'f1' }, { title: T('Events'), media: 'p2', flowId: 'f2' }, { title: T('Bare'), media: 'p3' }], ...o });

describe('the bottom of a tall video', () => {
  it('stays free on 9:16 only, and only while the switch is on', () => {
    VIDEO_SIZES.forEach(([k, , w, h]: Any) => expect(lowRoom(w, h)).toBe(k === 'vertical' ? Math.round(1920 * LOW_ROOM) : 0));
    expect(lowRoom(1080, 1920, false)).toBe(0);
  });
  it('is on for every video made before, and can be switched off', () => {
    expect(normalizeVideo({}).lowFree).toBe(true); expect(normalizeVideo({ lowFree: false }).lowFree).toBe(false);
    expect(normalizeQuick({}).video.lowFree).toBe(true); expect(normalizeQuick({ video: { lowFree: false } }).video.lowFree).toBe(false);
    expect(normalizeFilm({}).lowFree).toBe(true); expect((filmedCarousel(cfg, car(), normalizeFilm({ lowFree: false }), 'en') as Any)._low).toBe(false);
  });
});

describe('a carousel’s flows in a video of it', () => {
  const steps = (f: Any, sec = car()) => carouselTimes(cfg, filmedCarousel(cfg, sec, normalizeFilm(f), 'en')).rows.map((r: Any) => [r.steps, r.lines.find((l: Any) => l.key === 'flow').shown]);
  it('shows them as the page does, one by one, or not at all, and never changes the carousel', () => {
    const a = car(), before = JSON.stringify(a);
    expect(steps({}, a)).toEqual([[0, true], [0, true], [0, false]]);
    expect(steps({ flows: 'steps' }, a)).toEqual([[2, true], [1, true], [0, false]]);
    expect(steps({ flows: 'off' }, a)).toEqual([[0, false], [0, false], [0, false]]);
    expect(steps({ flows: 'off' }, car({ steps: 'stay' }))[0]).toEqual([0, false]);
    expect(JSON.stringify(a)).toBe(before); expect(normalizeFilm({ flows: 'x' }).flows).toBe('');
  });
  it('only asks when there is something to ask, and a changed answer makes the video old', () => {
    expect(hasFlows(cfg, car())).toBe(true); expect(hasFlows(cfg, car({ hideButtons: true }))).toBe(false); expect(hasFlows(cfg, car({ slides: [{ title: 'x' }] }))).toBe(false);
    expect(hasFlows(cfg, { source: 'tree' })).toBe(true); const f = normalizeFilm({}); expect(filmSig(car(), { ...f, flows: 'off' }, 'en')).not.toBe(filmSig(car(), f, 'en'));
    expect((readSet(cfg, car(), { film: normalizeFilm({ flows: 'steps' }) }) as Any).film.flows).toBe('steps');
  });
  it('makes them slides of their own in Video maker, or leaves them out', () => {
    const st: Any = storySources({ ...cfg, adCarousels: [car()] }).find((s: Any) => s.key === 'ad:ad-1');
    expect(slidesFromStory(st, {}).map((s: Any) => s.title.en)).toEqual(['Print', 'Events', 'Bare']);
    const all: Any = slidesFromStory(st, { flows: true });
    expect(all.map((s: Any) => s.title.en)).toEqual(['Print', 'Cards', 'Leaflets', 'Events', 'Booths', 'Bare']);
    expect(all[1]).toMatchObject({ title: { ar: 'بطاقات' }, text: { en: 'Thick paper.', ar: 'ورق سميك.' }, image: 'p9' }); expect(all[2].image).toBe('p1');
  });
  it('tells a flow the whole carousel shares once', () => {
    const st: Any = storySources({ ...cfg, adCarousels: [car({ flowId: 'f2', slides: [{ title: T('A'), media: 'p1' }, { title: T('B'), media: 'p2' }] })] }).find((s: Any) => s.key === 'ad:ad-1');
    expect(slidesFromStory(st, { flows: true }).map((s: Any) => s.title.en)).toEqual(['A', 'Booths', 'B']);
  });
  it('remembers the choice for “Update from the site”', () => { expect((normalizeVideo({ from: { key: 'ad:x', flows: true } }).from as Any).flows).toBe(true); });
});
