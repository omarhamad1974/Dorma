import { describe, expect, it } from 'vitest';
import { normalize } from '../src/studio/data';
import { normalizeSocial } from '../src/studio/social';
import { makerSources, normalizeVideo, normalizeMaker, normalizePost, videoTimeline, partAt, videoBitrate, pickVideoType, musicLevel, styleColors, slideFrom, archiveItem, makerFileName, LIMITS, edgeMargins, topIsLight } from '../src/studio/maker';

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

import { storySources, slidesFromStory, POST_TEMPLATES, applyTemplate, templateFrom, normalizeTemplate, VIDEO_LAYOUTS as VL, LAYOUTS as LL } from '../src/studio/maker';
describe('slider or flow as a video', () => {
  const c: Any = normalize(null);
  c.flows = [{ id: 'f1', name: 'How we work', items: [{ id: 'a', kind: 'button', label: { en: 'Brief', ar: 'الموجز' }, detail: { en: 'We listen', ar: 'نستمع' } }, { id: 'b', kind: 'button', label: 'Design', detail: '' }, { id: 'c', kind: 'button', label: 'Hidden', hidden: true }] }];
  c.pages = [{ id: 'home', title: 'Home', sections: [{ id: 's1', type: 'heroCarousel', flowId: 'f1', timing: {}, slides: [{ title: { en: 'One', ar: 'واحد' }, lede: 'First slide', media: 'm-a', timing: { duration: 12 } }, { title: 'Two', lede: '', media: '' }, { title: 'Gone', hidden: true }] }] }];
  it('lists carousels and flows with their slides in order', () => {
    const all = storySources(c);
    const car = all.find((s: Any) => s.kind === 'carousel'), fl = all.find((s: Any) => s.kind === 'flow');
    expect(car.slides.map((x: Any) => x.title.en)).toEqual(['One', 'Two']);
    expect(car.slides[0].seconds).toBe(12);
    expect(car.slides[0].flowLine.en).toBe('Brief · Design');
    expect(fl.slides.map((x: Any) => x.title.en)).toEqual(['Brief', 'Design']);
    expect(fl.slides[0].title.ar).toBe('الموجز');
  });
  it('turns one into video slides with the chosen words and timing', () => {
    const car = storySources(c).find((s: Any) => s.kind === 'carousel');
    const a = slidesFromStory(car, { text: 'lede', timing: true });
    expect(a[0].text.en).toBe('First slide'); expect(a[0].seconds).toBe(12); expect(a[0].image).toBe('m-a');
    const b = slidesFromStory(car, { text: 'flow', timing: false });
    expect(b[0].text.en).toBe('Brief · Design'); expect(b[0].seconds).toBe('');
    const n = slidesFromStory(car, { text: 'none' });
    expect(n[0].showText).toBe(false);
    const tl = videoTimeline({ slides: a, perSlide: 3, intro: { on: false }, outro: { on: false } });
    expect(tl.parts[0].dur).toBe(12);
  });
  it('keeps where the video came from and the steps layout', () => {
    const v: Any = normalizeVideo({ layout: 'steps', from: { key: 'flow:f1', kind: 'flow', label: 'How we work', text: 'odd' }, stepsTitle: { en: 'Our steps', ar: '' } });
    expect(v.layout).toBe('steps'); expect(v.from.text).toBe('lede'); expect(v.from.label.en).toBe('How we work'); expect(v.stepsTitle.en).toBe('Our steps');
    expect(VL.some((l: Any) => l[0] === 'steps')).toBe(true);
    expect(LL.some((l: Any) => l[0] === 'steps')).toBe(false);
  });
  it('makes each slide and step pickable on its own', () => {
    const keys = makerSources(c).map((s: Any) => s.key);
    expect(keys).toContain('cs:home:s1:0'); expect(keys).toContain('fs:f1:a');
  });
});

describe('ready post designs', () => {
  it('every template sets a valid layout, size and logo spot for each network', () => {
    for (const t of POST_TEMPLATES) {
      const n: Any = normalizeTemplate({ ...t, id: t.id });
      expect(n.per).toEqual(t.per);
    }
  });
  it('sets the look but keeps the words, filling only an empty small line', () => {
    const P: Any = normalizePost({ title: { en: 'Printing', ar: 'طباعة' }, eyebrow: { en: 'Mine', ar: '' } });
    applyTemplate(P, POST_TEMPLATES.find((t: Any) => t.id === 'spotlight'));
    expect(P.title.en).toBe('Printing'); expect(P.eyebrow.en).toBe('Mine'); expect(P.eyebrow.ar).toBe('خدماتنا');
    expect(P.style).toBe('site'); expect(P.per.instagram.layout).toBe('split'); expect(P.template).toBe('spotlight');
    expect(normalizePost(P).template).toBe('spotlight');
  });
  it('saves your own design and keeps it through a reload', () => {
    const P: Any = normalizePost({ style: 'blue' }); P.per.facebook.layout = 'stripe';
    const t = templateFrom(P, 'Monday');
    const m = normalizeMaker({ templates: [t, { nope: 1 }] });
    expect(m.templates).toHaveLength(1); expect(m.templates[0].per.facebook.layout).toBe('stripe'); expect(m.templates[0].style).toBe('blue');
  });
});

describe('space around the edges', () => {
  it('keeps the logo and words well inside every size', () => {
    [[1200, 627], [1200, 630], [1080, 1080], [1080, 1350], [1080, 1920], [1920, 1080]].forEach(([w, h]) => {
      const e = edgeMargins(w, h);
      expect(e.x / w).toBeGreaterThanOrEqual(0.08);
      expect(e.y / h).toBeGreaterThanOrEqual(0.065);
    });
  });
  it('follows the setting, fills older saves and stays in range', () => {
    expect(edgeMargins(1080, 1080, 1.5).x).toBeCloseTo(edgeMargins(1080, 1080).x * 1.5);
    expect(normalizePost({}).edgeSpace).toBe(1);
    expect(normalizeVideo({}).edgeSpace).toBe(1);
    expect(normalizePost({ edgeSpace: 9 }).edgeSpace).toBe(2);
  });
  it('is kept in a saved design', () => {
    const t = templateFrom(normalizePost({ edgeSpace: 1.4 }), 'Roomy');
    expect((applyTemplate(normalizePost({}), t) as Any).edgeSpace).toBe(1.4);
  });
  it('knows a light part of a picture from a dark one', () => {
    const px = (v: number[]) => Array.from({ length: 20 }, () => [...v, 255]).flat();
    expect([px([240, 240, 235]), px([20, 90, 200]), px([170, 20, 20]), []].map((p) => topIsLight(p))).toEqual([true, false, false, false]);
  });
});
