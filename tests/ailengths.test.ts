import { describe, it, expect } from 'vitest';
import { textLengths, setLength, cleanRange, lengthLine, boxWords, lengthPartOf, isCarouselSlide } from '../src/studio/ailengths';
import { svcWords } from '../src/studio/svcrefs';
import { cleanRequest, systemPrompt, cleanFill, fillUser, cleanBatch, batchUser, wordsRule } from '../supabase/functions/ai-write/prompt';
import { cleanService, serviceUser } from '../supabase/functions/ai-write/servicewrite';
import { writeRequest } from '../src/studio/fillmissing';
import { batchRequest } from '../src/studio/translate';

const slide = { title: { en: '', ar: '' }, lede: { en: '', ar: '' } };
const svc = { id: 'print', label: { en: 'Printing', ar: '' }, kind: 'service', text: '', desc: '' };
const cfg = (ai: any = {}) => ({
  ai, categories: [svc],
  pages: [{ id: 'home', sections: [{ id: 's1', type: 'heroCarousel', slides: [slide] }, { id: 's2', type: 'cards', items: [{ title: 'x' }] }] }],
  modals: [], blocks: [],
});

describe('text lengths (Lengths and style)', () => {
  it('fills defaults, English and Arabic the same', () => {
    const L = textLengths({});
    expect(L.brief).toEqual({ en: [25, 40], ar: [25, 40] });
    expect(L.desc).toEqual({ en: [100, 150], ar: [100, 150] });
    expect(L.slideTitle.en).toEqual([3, 8]);
    expect(L.slideText.ar).toEqual(L.slideText.en);
  });
  it('reads older saves (svcWrite.brief / desc) for both languages', () => {
    const L = textLengths({ svcWrite: { brief: [20, 30], desc: [80, 120] } });
    expect(L.brief).toEqual({ en: [20, 30], ar: [20, 30] });
    expect(L.desc).toEqual({ en: [80, 120], ar: [80, 120] });
  });
  it('keeps English and Arabic apart once set', () => {
    const ai: any = { svcWrite: { brief: [20, 30] } };
    setLength(ai, 'brief', 'ar', [15, 22]);
    expect(ai.lengths.brief).toEqual({ en: [20, 30], ar: [15, 22] });
    expect(textLengths(ai).desc.en).toEqual([100, 150]);
    expect(lengthLine(textLengths(ai), 'brief')).toBe('English 20–30 · Arabic 15–22 words');
    expect(lengthLine(textLengths(ai), 'desc')).toBe('100–150 words');
  });
  it('tidies ranges', () => {
    expect(cleanRange([30, 10], [1, 2])).toEqual([30, 30]);
    expect(cleanRange([0, 9999], [1, 2])).toEqual([1, 400]);
    expect(cleanRange('x', [5, 9])).toEqual([5, 9]);
  });
});

describe('which box follows which length', () => {
  it('finds carousel slides and services, nothing else', () => {
    const c = cfg();
    expect(isCarouselSlide(c, slide)).toBe(true);
    expect(lengthPartOf(c, slide, 'title')).toBe('slideTitle');
    expect(lengthPartOf(c, slide, 'lede')).toBe('slideText');
    expect(lengthPartOf(c, slide, 'eyebrow')).toBe('');
    expect(lengthPartOf(c, c.pages[0].sections[1].items![0], 'title')).toBe('');
    expect(lengthPartOf(c, svc, 'text', () => true)).toBe('brief');
    expect(lengthPartOf(c, svc, 'desc', () => true)).toBe('desc');
    expect(lengthPartOf(c, svc, 'text', () => false)).toBe('');
  });
  it('gives the ranges of the box', () => {
    const c = cfg({ lengths: { slideTitle: { en: [4, 6], ar: [3, 5] } } });
    expect(boxWords(c, slide, 'title')).toEqual({ en: [4, 6], ar: [3, 5] });
    expect(boxWords(c, {}, 'title')).toBe(null);
  });
});

describe('requests carry the lengths', () => {
  it('service writer: English and Arabic ranges', () => {
    const c = cfg({ lengths: { brief: { en: [20, 30], ar: [15, 25] } } });
    const w = svcWords(c);
    expect(w.words.brief).toEqual([20, 30]);
    expect(w.wordsAr.brief).toEqual([15, 25]);
    const req = cleanService({ action: 'serviceWrite', service: { en: 'Printing' }, want: ['brief', 'desc'], ...w });
    if (typeof req === 'string') throw new Error(req);
    const u = serviceUser(req);
    expect(u).toContain('20 to 30 words in English and 15 to 25 words in Arabic');
    expect(u).toContain('100 to 150 words in each language');
  });
  it('service writer: older requests without Arabic ranges use the English ones', () => {
    const req = cleanService({ action: 'serviceWrite', service: { en: 'Printing' }, want: ['brief'], words: { brief: [10, 20] } });
    if (typeof req === 'string') throw new Error(req);
    expect(serviceUser(req)).toContain('10 to 20 words in each language');
  });
  it('Write with AI: a LENGTH rule per language, the Length style left out', () => {
    const req = cleanRequest({ action: 'write', langs: ['en', 'ar'], brief: 'a slide', field: { label: 'Title', kind: 'text' }, tune: { length: 'long' }, words: { en: [3, 8], ar: [2, 6] } });
    if (typeof req === 'string') throw new Error(req);
    const sys = systemPrompt(req);
    expect(sys).toContain('English: 3 to 8 words. Arabic: 2 to 6 words.');
    const tr = cleanRequest({ action: 'translate', langs: ['en', 'ar'], text: { en: 'Print that sells' }, from: 'en', field: { label: 'Title', kind: 'text' }, words: { en: [3, 8], ar: [2, 6] } });
    if (typeof tr === 'string') throw new Error(tr);
    expect(systemPrompt(tr)).toContain('LENGTH');
    expect(systemPrompt(tr)).not.toContain('English: 3 to 8');
    const sh = cleanRequest({ action: 'shorten', langs: ['en'], text: { en: 'Some words here' }, field: { label: 'Title', kind: 'text' }, words: { en: [3, 8] } });
    if (typeof sh === 'string') throw new Error(sh);
    expect(systemPrompt(sh)).not.toContain('LENGTH');
    expect(wordsRule(undefined, ['en'])).toBe('');
  });
  it('Fill missing and translations: per box', () => {
    const c = cfg();
    const box = { id: 'b1', obj: slide, key: 'title', kind: 'text', label: 'Title', where: 'Home', ar: '' };
    const body = writeRequest([{ id: 'b1', box, step: 'write', near: '' }], { cfg: c });
    expect(body.items[0].words).toEqual([3, 8]);
    const f = cleanFill(body);
    if (typeof f === 'string') throw new Error(f);
    expect(fillUser(f)).toContain('LENGTH: 3 to 8 words');
    const { body: tb } = batchRequest([{ id: 'b1', obj: slide, key: 'title', kind: 'text', label: 'Title', en: 'Print that sells' }], { cfg: c });
    expect(tb.items[0].words).toEqual([3, 8]);
    const b = cleanBatch(tb);
    if (typeof b === 'string') throw new Error(b);
    expect(batchUser(b)).toContain('the Arabic in 3 to 8 words');
    const { body: plain } = batchRequest([{ id: 'b2', obj: {}, key: 'title', kind: 'text', label: 'Title', en: 'Hello' }], { cfg: c });
    expect(plain.items[0].words).toBeUndefined();
  });
});
