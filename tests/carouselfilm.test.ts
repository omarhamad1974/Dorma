import { describe, it, expect } from 'vitest';
import { normalizeFilm, filmLangs, filmSize, filmSig, filmLength, formatFor, FILM_DEFAULTS } from '../src/studio/carouselfilmplan.js';
import { carouselTimes } from '../src/studio/carouseltime.js';
import { VIDEO_SIZES, normalizeMaker } from '../src/studio/maker.js';
import { FORMATS } from '../src/studio/social.js';

describe('a carousel as a video', () => {
  it('starts from the carousel’s own shape and the site’s languages, and mends what is broken', () => {
    expect(normalizeFilm(null)).toMatchObject({ ...FILM_DEFAULTS, post: {} });
    expect(normalizeFilm({}, { like: 'square' }).shape).toBe('square'); expect(normalizeFilm({}, { like: 'site' }).shape).toBe('vertical');
    expect(normalizeFilm({ lang: 'both' }, { langs: ['en'] }).lang).toBe('en'); expect(normalizeFilm({ lang: 'both' }, { langs: ['en', 'ar'] }).lang).toBe('both');
    expect(normalizeFilm({ shape: 'round', volume: 7, musicStart: -3, music: null, logo: false })).toMatchObject({ shape: 'vertical', volume: 1, musicStart: 0, music: '', logo: false });
  });
  it('makes one video per language', () => {
    expect(filmLangs({ lang: 'both' }, ['en', 'ar'])).toEqual(['en', 'ar']); expect(filmLangs({ lang: 'ar' }, ['en', 'ar'])).toEqual(['ar']);
  });
  it('shows the carousel in exactly the video’s proportions, in every shape', () => {
    VIDEO_SIZES.forEach(([k]) => { const { w, h, view } = filmSize(k as string); expect(view![0]).toBe(k); expect(+(view![2]) / +(view![3])).toBeCloseTo(+w / +h, 6); expect(+h % 2).toBe(0); });
  });
  it('knows when a video no longer shows the carousel, and leaves the captions out of that', () => {
    const a = { id: 'ad-1', slides: [{ title: 'x' }] }, f = normalizeFilm({}), s = filmSig(a, f, 'en');
    expect(filmSig(a, { ...f, lang: 'both', post: { date: '2027-01-01' } }, 'en')).toBe(s);
    expect(filmSig({ ...a, slides: [{ title: 'y' }] }, f, 'en')).not.toBe(s); expect(filmSig(a, { ...f, music: 'm' }, 'en')).not.toBe(s); expect(filmSig(a, f, 'ar')).not.toBe(s);
  });
  it('works out about how long it takes, steps included and hidden slides left out', () => {
    const cfg: any = { motion: { slideDuration: 6 }, flows: [{ id: 'f', items: [{ label: 'a' }, { label: 'b' }] }] }, len = (sec: any) => filmLength(carouselTimes(cfg, sec).rows, cfg.motion, sec);
    const one = len({ slides: [{ title: 'a' }] }), two = len({ slides: [{ title: 'a' }, { title: 'b' }] });
    expect(one).toBeGreaterThan(6); expect(two - one).toBeGreaterThan(6); expect(len({ slides: [{ title: 'a' }, { title: 'b', hidden: true }] })).toBe(one);
    expect(len({ steps: 'stay', flowId: 'f', timing: { first: 4, step: 3, change: 1 }, slides: [{ title: 'a' }] })).toBeGreaterThanOrEqual(4 + 2 * 3 + 2); expect(filmLength([])).toBe(0);
  });
  it('picks the nearest post format of each network, and the social plan keeps the choices', () => {
    Object.values(FORMATS).forEach((l: any) => expect(l.map((x: any) => x[0])).toContain(formatFor(l, 'vertical')));
    expect(formatFor([['feed', 'Feed', 1080, 1350], ['story', 'Story', 1080, 1920]], 'vertical')).toBe('story');
    expect(normalizeMaker({ films: { 'ad-1': { shape: 'square' } } }).films['ad-1'].shape).toBe('square'); expect(normalizeMaker({}).films).toEqual({});
  });
});
