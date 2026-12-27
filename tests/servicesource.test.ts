import { describe, it, expect } from 'vitest';
import { depthChoices, depthOr, servicesAt, fillVoices, keepVoices, voicesToKeep, voiceOf, setServiceVoice, brings, sentencePairs, slideWords, folderChoices, folderCounts, isFolder } from '../src/studio/servicesource.js';
import { planCarousel, MAX_SLIDES, MAX_DEEP } from '../src/studio/carouselstarts.js';
import { normalizeFilm, withVoices, voiceCount, filmParts, filmedParts, filmLength } from '../src/studio/carouselfilmplan.js';
import { carouselTimes } from '../src/studio/carouseltime.js';
import { normalize } from '../src/studio/data.js';

const cfg = (): any => { const c: any = normalize({}); c.flows = []; c.motion.slideDuration = 5;
  c.categories = [{ id: 'co', label: { en: 'Print', ar: 'طباعة' }, kind: 'service', text: 'All print' }, { id: 'g', label: 'Packaging', parent: 'co', text: { en: 'Boxes and bags', ar: 'علب وحقائب' } }, { id: 'h', label: 'Books', parent: 'co', text: 'Bound' },
    { id: 's1', label: 'Boxes', parent: 'g', text: { en: 'Folded and *flat*', ar: 'مطوية' }, desc: { en: 'We cut boxes to your size. They arrive flat and ready.', ar: 'نقص العلب حسب مقاسك تماما. تصلك مسطحة وجاهزة للاستخدام.' }, voice: { line: { en: 'Boxes, made to fit.' }, file: { en: 'v1' }, secs: { en: 9 } } },
    { id: 's2', label: 'Bags', parent: 'g' }, { id: 's3', label: 'Old', parent: 'g', off: true }, { id: 'lib', label: 'Logos' }];
  c.media = ['g', 's1', 's1', 's2', 'h'].map((k, i) => ({ id: 'm' + i, kind: 'image', src: 'x.jpg', category: k })).concat([{ id: 'v1', kind: 'audio', src: 'v.mp3', category: 'voiceover' }] as any); return c; };
const svc = (c: any, id: string) => c.categories.find((x: any) => x.id === id);

describe('a service as the source', () => {
  it('offers only the depths a service has, hidden ones left out', () => {
    const c = cfg(), keys = (id: string) => depthChoices(c, id).map((x: any) => [x.key, x.n]);
    expect(keys('co')).toEqual([['self', 1], ['1', 2], ['all', 3]]); expect(keys('g')).toEqual([['self', 1], ['1', 2]]); expect(keys('s1')).toEqual([['self', 1]]); expect(keys('gone')).toEqual([]);
    expect(servicesAt(c, 'co', 'all').map((x: any) => x.id)).toEqual(['s1', 's2', 'h']); expect(servicesAt(c, 'co', '1').map((x: any) => x.id)).toEqual(['g', 'h']);
    expect(depthOr(c, 'g', 'all')).toBe('1'); expect(depthOr(c, 's1', 'all')).toBe('self'); expect(depthOr(c, 'co', '', 'all')).toBe('all');
  });
  it('makes the slides the depth says, with their pictures and texts', () => {
    const c = cfg(), at = (id: string, depth: string) => planCarousel(c, 'hero-classic', { kind: 'service', id, depth }).section.slides, names = (l: any[]) => l.map((s) => s.title.en);
    expect(names(at('co', '1'))).toEqual(['Packaging', 'Books']); expect(names(at('co', 'all'))).toEqual(['Boxes', 'Bags', 'Books']); expect(at('co', '1')[0]).toMatchObject({ lede: { ar: 'علب وحقائب' }, category: 'g' });
    expect(at('co', 'self')[0]).toMatchObject({ title: { en: 'Print' }, category: 'co' });
    const one = at('s1', 'self'); expect(one).toHaveLength(2); expect(one[0].lede.en).toContain('Folded'); expect(one[1].lede).toEqual({ en: 'We cut boxes to your size.', ar: 'نقص العلب حسب مقاسك تماما.' }); expect(one[1].category).toBeUndefined();
    c.categories.push(...Array.from({ length: 30 }, (_, i) => ({ id: 'k' + i, label: 'K' + i, parent: 'g' })));
    expect(at('g', '1')).toHaveLength(MAX_DEEP); expect(at('g', '')).toHaveLength(MAX_SLIDES);
  });
  it('makes a slide of every picture of a folder, with the words typed for it', () => {
    const c = cfg(); c.categories.push({ id: 'office', label: 'Office' }, { id: 'm3', label: '3D' }, { id: 'voiceover', label: 'Voices' });
    expect(folderChoices(c).find((x: any) => x.id === 'office')).toMatchObject({ n: 0, why: 'empty' }); expect(folderChoices(c).some((x: any) => x.id === 'voiceover' || x.id === 's1')).toBe(false);
    for (let i = 0; i < 7; i++) c.media.push({ id: 'o' + i, kind: i === 6 ? 'video' : 'image', src: 'x', category: 'office', title: i === 6 ? 'The floor' : '', added: '2026-0' + (i + 1) });
    c.media.push({ id: 'cube', kind: 'model', src: 'c.glb', category: 'm3', title: 'A box' });
    const at = (about: any) => planCarousel(c, 'hero-classic', { kind: 'service', ...about }).section; expect(isFolder(c, 'office')).toBe(true); expect(isFolder(c, 's1')).toBe(false); expect(folderCounts(c, 'office')).toEqual([3, 5, 7]);
    const s = at({ id: 'office', n: 3, lines: '\nOur studio: where it starts' }).slides; expect(s.map((x: any) => [x.media, x.title.en])).toEqual([['o6', 'Our studio'], ['o5', ''], ['o4', '']]); expect(s[0].lede.en).toBe('where it starts'); expect(s[0].category).toBe('office');
    expect(at({ id: 'office' }).slides).toHaveLength(5); expect(at({ id: 'office', n: 3 }).slides[0].title.en).toBe('The floor');
    expect(at({ id: 'm3' })).toMatchObject({ object: 'slide', objBehind: 'colour', slides: [{ model: 'cube', media: '', title: { en: 'A box' } }] });
    /* a folder about an event has its own texts, cover and voice */
    Object.assign(svc(c, 'office'), { label: 'Open day', text: 'Our doors, open', desc: 'Visitors saw the presses. They took a print home.', cover: 'o2', voice: { line: { en: 'Come in' }, file: { en: 'v1' }, secs: { en: 4 } } });
    const e = at({ id: 'office', n: 3 }).slides; expect(e.map((x: any) => [x.media, x.title.en, x.lede.en])).toEqual([['o2', 'Open day', 'Our doors, open'], ['o6', 'The floor', 'Visitors saw the presses.'], ['o5', '', 'They took a print home.']]);
    fillVoices(c, e); expect(e[0].vo.file.en).toBe('v1'); expect(e[1].vo.file.en).toBe('');
  });
  it('pairs sentences of both languages only when they match', () => {
    expect(sentencePairs({ en: 'One long sentence. Another long one!', ar: '' })).toHaveLength(2); expect(sentencePairs({ en: 'One long sentence. Another long one!', ar: 'جملة طويلة واحدة فقط.' })).toEqual([]);
  });
  it('gives each slide its service’s voice, else its own words, and never touches a voice that is there', () => {
    const c = cfg(), s = planCarousel(c, 'hero-classic', { kind: 'service', id: 'g', depth: '1' }).section.slides;
    expect(fillVoices(c, s)).toBe(2); expect(s[0].vo).toMatchObject({ line: { en: 'Boxes, made to fit.', ar: 'مطوية' }, file: { en: 'v1', ar: '' }, secs: { en: 9 } }); expect(s[1].vo.line.en).toBe('Bags');
    s[0].vo.line.en = 'Mine'; expect(fillVoices(c, s)).toBe(0); expect(s[0].vo.line.en).toBe('Mine'); expect(slideWords({ title: '**Hi**' }, 'en')).toBe('Hi');
    expect(brings(s)).toMatchObject({ slides: 2, pictures: 2, texts: 1, voices: { en: 1, ar: 0 }, bare: [] });
  });
  it('keeps a recording with its service for the next video', () => {
    const c = cfg(), s = planCarousel(c, 'hero-classic', { kind: 'service', id: 'g', depth: '1' }).section.slides; fillVoices(c, s); expect(voicesToKeep(c, s)).toEqual([]);
    s[1].vo.file.ar = 'v2'; s[1].vo.line.ar = 'حقائب'; expect(keepVoices(c, s)).toBe(1); expect(voiceOf(svc(c, 's2'))).toMatchObject({ file: { ar: 'v2', en: '' }, line: { ar: 'حقائب', en: '' } }); expect(voicesToKeep(c, s)).toEqual([]);
    setServiceVoice(svc(c, 's2'), {}); expect(svc(c, 's2').voice).toBeUndefined();
  });
});
describe('a carousel’s video with a voice', () => {
  const made = () => { const c = cfg(), sec = planCarousel(c, 'hero-classic', { kind: 'service', id: 'g', depth: '1' }).section; fillVoices(c, sec.slides); return { c, sec }; };
  it('keeps a slide on for its whole voice, in that language only, and leaves the carousel alone', () => {
    const { c, sec } = made(), f = normalizeFilm({ voice: { on: true } }), was = JSON.stringify(sec), en = withVoices(c, sec, f, 'en'), stay = (s: any) => carouselTimes(c, s).rows.map((r: any) => r.stay);
    expect(stay(en)[0]).toBeGreaterThanOrEqual(10); expect(stay(en)[1]).toBe(stay(sec)[1]); expect(stay(withVoices(c, sec, f, 'ar'))).toEqual(stay(sec)); expect(JSON.stringify(sec)).toBe(was);
    expect(withVoices(c, sec, normalizeFilm({}), 'en')).toBe(sec); expect(voiceCount(sec, f, 'en')).toEqual({ files: 1, lines: 1 }); expect(normalizeFilm({}).voice).toMatchObject({ on: false, caption: false });
  });
  it('knows where each slide’s voice starts, before and after filming', () => {
    const { c, sec } = made(), P = filmParts(c, sec); expect(P.parts).toHaveLength(2); expect(P.parts[0].start).toBe(0); expect(P.parts[1].start + P.parts[1].dur).toBeCloseTo(P.total, 1); expect(P.total).toBe(filmLength(carouselTimes(c, sec).rows, c.motion, sec));
    const F = filmedParts(c, sec, [{ slide: 0, at: 0 }, { slide: 1, at: 8 }], 15); expect(F.parts[0].start).toBe(0); expect(F.parts[1].start).toBeGreaterThan(8); expect(F.parts[1].start + F.parts[1].dur).toBe(15); expect(F.parts[1].index).toBe(1);
  });
});
