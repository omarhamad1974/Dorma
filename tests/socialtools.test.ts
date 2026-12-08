import { describe, expect, it } from 'vitest';
import { normalize } from '../src/studio/data';
import { normalizeSocial, socialSources } from '../src/studio/social';
import { normalizeMaker, archiveItem } from '../src/studio/maker';
import { captionBrief, captionFacts, splitTags, finishCaption, normalizeAiCaptions, wordRoom, PLATFORM_AI } from '../src/studio/socialai';
import { normalizeQuick, quickSources, quickPlan, quickVideo, quickWords, videoLangs, bodyPictures, QUICK_DEFAULTS } from '../src/studio/quickpost';
import { normalizeCarousel, carouselSources, slidesFor, slideNumber, slideImage, layoutFor, jpegPdf, jpegSize } from '../src/studio/carousel';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const cfg: Any = normalize(null);
const S: Any = normalizeSocial(null);
const anySrc: Any = socialSources(cfg).find((s: Any) => s.type === 'page' && s.summary.en);

describe('AI captions', () => {
  it('keeps settings within limits and old saves working', () => {
    expect(normalizeAiCaptions({ tags: 50 }).tags).toBe(10);
    expect(normalizeAiCaptions(null).tags).toBe(3);
    expect(normalizeSocial({ aiCaptions: { tags: 0 } }).aiCaptions.tags).toBe(0);
    expect(S.platforms.linkedin.ai).toBe('');
  });
  it('briefs each platform in its own style and asks for TAGS only when wanted', () => {
    const b = captionBrief(S, 'instagram', ['en', 'ar']);
    expect(b).toContain(PLATFORM_AI.instagram);
    expect(b).toContain('TAGS:');
    expect(b).toMatch(/each language/);
    const own = { ...S, platforms: { ...S.platforms, linkedin: { ...S.platforms.linkedin, ai: 'Formal, no emojis.' } }, aiCaptions: { tags: 0 } };
    const b2 = captionBrief(own, 'linkedin', ['en']);
    expect(b2).toContain('Formal, no emojis.');
    expect(b2).not.toContain('TAGS:');
    expect(wordRoom(S, 'instagram')).toBeGreaterThan(100);
  });
  it('gives the AI the facts in both languages, never more than the cap', () => {
    const f = captionFacts(cfg, anySrc);
    expect(f).toContain('English title');
    expect(captionFacts(cfg, anySrc, { max: 50 }).length).toBeLessThanOrEqual(50);
  });
  it('splits suggested hashtags from the words', () => {
    expect(splitTags('Hello there.\n\nTAGS: #Print #Signs')).toEqual({ body: 'Hello there.', tags: ['#Print', '#Signs'] });
    expect(splitTags('مرحبا\nالوسوم: #طباعة، #لافتات').tags).toEqual(['#طباعة', '#لافتات']);
    expect(splitTags('Words\n#a #b').tags).toEqual(['#a', '#b']);
    expect(splitTags('No tags here.').tags).toEqual([]);
  });
  it('adds the call to action, link and approved hashtags, then the AI ones without repeats', () => {
    const src = { ...anySrc, topic: 'print', cats: [] };
    const r = finishCaption(cfg, S, src, 'linkedin', 'en', 'Big idea.\nTAGS: #Printing #NewTag #Other #Fourth');
    expect(r.text.startsWith('Big idea.')).toBe(true);
    expect(r.text).toContain('Learn more or request a quote:');
    expect(r.text).toContain('#DormaAdvertising');
    expect(r.text.match(/#Printing/g)?.length).toBe(1);
    expect(r.aiTags).toEqual(['#NewTag', '#Other', '#Fourth']);
    const short = finishCaption(cfg, { ...S, platforms: { ...S.platforms, linkedin: { ...S.platforms.linkedin, max: 200 } } }, src, 'linkedin', 'en', 'A sentence here. '.repeat(40));
    expect(short.length).toBeLessThanOrEqual(200);
  });
});

describe('One click', () => {
  it('fills the defaults and keeps choices valid', () => {
    const q = normalizeQuick(null);
    expect(q.pictures.length).toBe(QUICK_DEFAULTS.pictures.length);
    expect(q.pictures.some((p: Any) => p.net === 'instagram' && p.format === 'story')).toBe(true);
    const bad = normalizeQuick({ pictures: [{ net: 'tiktok', format: 'x', layout: 'y' }], video: { slides: 99, size: 'huge' } });
    expect(bad.pictures[0].net).toBe('instagram');
    expect(bad.video.slides).toBe(10);
    expect(bad.video.size).toBe('vertical');
  });
  it('lists news first, then blog posts, then pages; no flows', () => {
    const c: Any = { ...cfg, posts: [
      { id: 'a', slug: 'a', title: { en: 'Old article', ar: '' }, excerpt: { en: 'An article.', ar: '' }, body: { en: '', ar: '' }, kind: 'article', date: '2026-01-01', published: true },
      { id: 'n1', slug: 'n1', title: { en: 'Older news', ar: '' }, excerpt: { en: 'News one.', ar: '' }, body: { en: '', ar: '' }, kind: 'news', date: '2026-02-01', published: true },
      { id: 'n2', slug: 'n2', title: { en: 'New news', ar: '' }, excerpt: { en: 'News two.', ar: '' }, body: { en: '', ar: '' }, kind: 'news', date: '2026-03-01', published: true },
    ] };
    const list = quickSources(c);
    expect(list.slice(0, 3).map((s: Any) => s.key)).toEqual(['post:n2', 'post:n1', 'post:a']);
    expect(list[0].group).toBe('News');
    expect(list.some((s: Any) => s.type === 'flow')).toBe(false);
  });
  it('plans each picture in each language, and the words on it', () => {
    const q = normalizeQuick(null);
    const plan = quickPlan(q, ['en', 'ar']);
    expect(plan.length).toBe(q.pictures.length * 2);
    expect(plan.find((p: Any) => p.format === 'story')).toMatchObject({ w: 1080, h: 1920 });
    q.pictures[0].on = false;
    expect(quickPlan(q, ['en']).length).toBe(q.pictures.length - 1);
    const w = quickWords(cfg, q, anySrc, 'en');
    expect(w.title).toBe(anySrc.title.en);
    expect(w.text.length).toBeLessThanOrEqual(150);
    expect(quickWords(cfg, { ...q, eyebrow: 'none' }, anySrc, 'en').eyebrow).toBe('');
  });
  it('makes video settings from the source: title slide first, at most the slides asked for', () => {
    const q = normalizeQuick({ video: { slides: 3 } });
    const v = quickVideo(cfg, S, q, anySrc, 'en');
    expect(v.slides.length).toBeLessThanOrEqual(3);
    expect(v.slides[0].title.en).toBe(anySrc.title.en);
    expect(v.size).toBe('vertical');
    expect(v.outro.line.en).not.toMatch(/^https?:/);
    expect(videoLangs(q, ['en', 'ar'])).toEqual(['en']);
    expect(videoLangs({ ...q, video: { ...q.video, langs: 'each' } }, ['en', 'ar'])).toEqual(['en', 'ar']);
  });
  it('finds Library pictures placed in a post body', () => {
    const c: Any = { ...cfg, media: [...cfg.media, { id: 'm-x1', kind: 'image', url: 'x.jpg' }], posts: [{ id: 'p', slug: 'p', title: { en: 'T', ar: '' }, body: { en: 'Hi\n\n[[m-x1|A caption]]', ar: '' }, published: true }] };
    expect(bodyPictures(c, { type: 'post', key: 'post:p' })).toEqual(['m-x1']);
  });
});

describe('Carousel posts', () => {
  it('normalizes and is kept in the maker settings', () => {
    const c = normalizeCarousel({ size: 'odd', numbers: 'step', slides: [{ role: 'x', title: 'Hi' }] });
    expect(c.size).toBe('portrait');
    expect(c.numbers).toBe('step');
    expect(c.slides[0]).toMatchObject({ role: 'step', title: { en: 'Hi', ar: '' } });
    expect(normalizeMaker({ carousel: { size: 'square' } }).carousel.size).toBe('square');
    const a = archiveItem({ kind: 'carousel', files: ['a', 'b', 3] as Any, pdf: 'p' } as Any);
    expect(a).toMatchObject({ kind: 'carousel', files: ['a', 'b'], pdf: 'p' });
  });
  it('can start from flows and sliders', () => {
    const list = carouselSources(cfg);
    expect(list.some((s: Any) => s.kind === 'flow')).toBe(true);
    expect(list.every((s: Any) => s.steps.length >= 1)).toBe(true);
    expect(new Set(list.map((s: Any) => s.key)).size).toBe(list.length);
  });
  it('makes a cover, steps and end slide within the most slides', () => {
    const src = carouselSources(cfg).find((s: Any) => s.steps.length >= 3) as Any;
    const sl = slidesFor({ ...S, carousel: { ...S.carousel, max: 4 } }, src);
    expect(sl.length).toBe(4);
    expect(sl[0].role).toBe('cover');
    expect(sl[sl.length - 1].role).toBe('end');
    expect(slidesFor(S, src, { cover: false, end: false }).every((x: Any) => x.role === 'step')).toBe(true);
    const C = normalizeCarousel({ pictures: 'cover' });
    expect(slideNumber(C, sl, 1, 'en')).toBe('01 / 02');
    expect(slideNumber({ ...C, numbers: 'step' }, sl, 2, 'ar')).toBe('الخطوة 2');
    expect(slideNumber(C, sl, 0, 'en')).toBe('');
    sl[0].image = 'cov'; sl[1].image = 'own'; sl[2].image = '';
    expect(slideImage(C, sl, 1)).toBe('');
    expect(slideImage({ ...C, pictures: 'each' }, sl, 1)).toBe('own');
    expect(slideImage({ ...C, pictures: 'each' }, sl, 2)).toBe('cov');
    expect(slideImage({ ...C, pictures: 'none' }, sl, 0)).toBe('');
    expect(layoutFor(C, 'cover')).toBe('poster');
  });
  it('writes a PDF with one JPEG page per slide', () => {
    // smallest JPEG header: SOI, SOF0 (height 20, width 10, 3 components), EOI
    const jpg = new Uint8Array([0xFF, 0xD8, 0xFF, 0xC0, 0x00, 0x11, 0x08, 0x00, 0x14, 0x00, 0x0A, 0x03, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1, 0xFF, 0xD9]);
    expect(jpegSize(jpg)).toEqual({ w: 10, h: 20, gray: false });
    const pdf = jpegPdf([{ bytes: jpg }, { bytes: jpg }], { title: 'Test (1)' });
    const s = new TextDecoder('latin1').decode(pdf);
    expect(s.startsWith('%PDF-1.4')).toBe(true);
    expect(s).toContain('/Count 2');
    expect(s).toContain('/MediaBox [0 0 7.5 15]');
    expect(s.trimEnd().endsWith('%%EOF')).toBe(true);
    const at = +s.slice(s.lastIndexOf('startxref') + 10).trim().split('\n')[0];
    expect(s.slice(at, at + 4)).toBe('xref');
    expect(() => jpegPdf([{ bytes: new Uint8Array([1, 2, 3]) }])).toThrow();
  });
});
