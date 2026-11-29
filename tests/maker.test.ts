import { describe, expect, it } from 'vitest';
import { normalize } from '../src/studio/data';
import { normalizeSocial } from '../src/studio/social';
import { makerSources, normalizeVideo, normalizeMaker, normalizePost, videoTimeline, partAt, videoBitrate, pickVideoType, musicLevel, styleColors, slideFrom, archiveItem, makerFileName, LIMITS } from '../src/studio/maker';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const cfg: Any = normalize(null);
const sum = (tl: Any) => tl.parts.reduce((s: number, p: Any) => s + p.dur, 0);

describe('maker sources', () => {
  it('lists each service item and the pages, with both languages and a picture', () => {
    const all = makerSources(cfg);
    expect(all.some((s: Any) => s.type === 'service')).toBe(true);
    expect(all.some((s: Any) => s.type === 'page')).toBe(true);
    expect(new Set(all.map((s: Any) => s.key)).size).toBe(all.length);
    const s = all.find((x: Any) => x.type === 'service');
    expect(typeof s.title.en).toBe('string');
    expect(slideFrom(s).title).toEqual(s.title);
  });
});

describe('video timing', () => {
  const slides = [{ key: 'a' }, { key: 'b' }, { key: 'c' }];
  it('adds up opening, slides and closing when the length comes from the slides', () => {
    const tl = videoTimeline({ slides, perSlide: 4, intro: { seconds: 2 }, outro: { seconds: 3 } });
    expect(tl.total).toBe(17);
    expect(tl.parts.map((p: Any) => p.type)).toEqual(['intro', 'slide', 'slide', 'slide', 'outro']);
    expect(tl.parts[2].start).toBe(6);
  });
  it('keeps a slide’s own seconds', () => {
    const tl = videoTimeline({ slides: [{ key: 'a', seconds: 6 }, { key: 'b' }], perSlide: 3, intro: { on: false }, outro: { on: false } });
    expect(tl.parts.map((p: Any) => p.dur)).toEqual([6, 3]);
  });
  it('fits a set length exactly', () => {
    for (const length of [10, 20, 45, 90]) {
      const tl = videoTimeline({ slides, auto: false, length });
      expect(Math.abs(tl.total - length)).toBeLessThan(0.05);
      expect(Math.abs(sum(tl) - length)).toBeLessThan(0.05);
    }
  });
  it('shortens the opening and closing before slides go under 1.5 s', () => {
    const tl = videoTimeline({ slides, auto: false, length: 6 });
    tl.parts.filter((p: Any) => p.type === 'slide').forEach((p: Any) => expect(p.dur).toBeGreaterThanOrEqual(LIMITS.slideMin));
    expect(tl.total).toBeCloseTo(6, 1);
  });
  it('clamps the length to 5–180 s', () => {
    expect(normalizeVideo({ length: 2 }).length).toBe(5);
    expect(normalizeVideo({ length: 999 }).length).toBe(180);
  });
  it('finds the part at a time and the one before it', () => {
    const tl = videoTimeline({ slides, perSlide: 4, intro: { seconds: 2 }, outro: { seconds: 3 } });
    expect(partAt(tl, 0).part.type).toBe('intro');
    const r = partAt(tl, 6.5);
    expect(r.part.index).toBe(1); expect(r.prev.index).toBe(0); expect(r.local).toBeCloseTo(0.5);
    expect(partAt(tl, 999).part.type).toBe('outro');
  });
  it('still makes something with nothing chosen', () => {
    const tl = videoTimeline({ slides: [], intro: { on: false }, outro: { on: false } });
    expect(tl.total).toBeGreaterThan(0);
  });
});

describe('recording', () => {
  it('keeps the file under the 25 MB Library limit', () => {
    for (const s of [6, 30, 90, 180]) expect(videoBitrate(s) * s / 8 + 128000 * s / 8).toBeLessThan(25 * 1024 * 1024);
    expect(videoBitrate(5)).toBe(8e6);
  });
  it('prefers MP4, then WebM, else nothing', () => {
    expect(pickVideoType((t: string) => t.startsWith('video/mp4'))!.ext).toBe('mp4');
    expect(pickVideoType((t: string) => t === 'video/webm')!.ext).toBe('webm');
    expect(pickVideoType(() => false)).toBeNull();
  });
  it('fades the music in and out', () => {
    expect(musicLevel(0, 20, 0.8)).toBe(0);
    expect(musicLevel(10, 20, 0.8)).toBe(0.8);
    expect(musicLevel(19, 20, 0.8)).toBeCloseTo(0.4);
    expect(musicLevel(19, 20, 0.8, false)).toBe(0.8);
  });
});

describe('settings', () => {
  it('cleans saved settings and keeps them in the social plan', () => {
    const m = normalizeMaker({ video: { size: 'nope', lang: 'ar', music: 'm1', slides: [{ key: 'x', title: 'T' }] }, archive: [{ id: 'a' }, 5] });
    expect(m.video.size).toBe('vertical');
    expect(m.video.lang).toBe('ar');
    expect(m.video.slides[0].title).toEqual({ en: 'T', ar: '' });
    expect(m.archive.length).toBe(1);
    expect(normalizeSocial({ maker: { video: { size: 'square' } } }).maker.video.size).toBe('square');
  });
  it('remembers a template, size and logo spot per network', () => {
    const p: Any = normalizePost({ per: { instagram: { layout: 'quote', format: 'story', logoSpot: 'tl' }, linkedin: { format: 'story' } } });
    expect(p.per.instagram).toEqual({ layout: 'quote', format: 'story', logoSpot: 'tl' });
    expect(p.per.linkedin.format).toBe('landscape'); // LinkedIn has no story size
  });
  it('uses the website colours or a style', () => {
    expect(styleColors(cfg, 'site').accent).toBe(cfg.theme.accent);
    expect(styleColors(cfg, 'light').light).toBe(true);
    expect(styleColors(cfg, 'custom', { bg: '#ffffff', text: '#000000' }).light).toBe(true);
  });
  it('archives a finished file with its settings and a readable name', () => {
    const a = archiveItem({ kind: 'video', name: 'Reel', media: 'm1', settings: { size: 'vertical' } as Any });
    expect(a.kind).toBe('video'); expect(a.settings).toEqual({ size: 'vertical' }); expect(a.id).toMatch(/^mk-/);
    expect(makerFileName(['Dorma', 'Printing & Packaging', '2026-11-29'])).toBe('dorma-printing-packaging-2026-11-29');
  });
});
