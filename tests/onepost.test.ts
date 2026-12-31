import { describe, it, expect } from 'vitest';
import { STARTER, normalize } from '../src/studio/data';
import { normalizeSocial } from '../src/studio/social';
import { POST_TEMPLATES } from '../src/studio/maker';
import { OWN, postSources, normalizeCompose, startFrom, sourceNow, wordsOn, picturesOf, wearDesign, designOf, captionOf, videoOf, pictureSig, fromSaved } from '../src/studio/onepost';

type Any = any;
const cfg: Any = normalize(JSON.parse(JSON.stringify(STARTER)));
cfg.categories.push({ id: 'co', label: { en: 'Company', ar: 'الشركة' }, kind: 'service' },
  { id: 'uv', label: { en: 'UV printing', ar: 'طباعة UV' }, parent: 'co', text: { en: 'Print on anything.', ar: 'اطبع على أي شيء.' }, desc: { en: 'UV printing puts ink on wood, glass and metal. It dries at once.', ar: '' } },
  { id: 'gone', label: { en: 'Old service', ar: '' }, parent: 'co', off: true });
const S: Any = normalizeSocial(null);
const list: Any[] = postSources(cfg), uv = list.find((s) => s.key === 'svc:uv');

describe('a video look on a post', () => {
  it('gives the video its layout and changes; size, seconds and closing words stay the post’s', () => {
    const cfg: any = { site: {}, theme: {}, media: [], pages: [], posts: [], categories: [] }, P: any = normalizeCompose({ video: { look: 'dv-press', perSlide: 5, size: 'square' } } as any, {} as any); expect(P.video.look).toBe('dv-press');
    const src: any = { key: 'x', title: { en: 'Hello', ar: 'أهلا' }, summary: { en: 'Hi.', ar: '' }, slides: [], points: [], image: '', link: '' }, v: any = videoOf(P, cfg, { site: '' } as any, src, 'en');
    expect(v.layout).toBe('stripe'); expect(v.anim).toBe('stripes'); expect(v.perSlide).toBe(5); expect(v.size).toBe('square'); expect(v.outro.title).toEqual(P.video.outro); P.video.look = 'gone'; expect((videoOf(P, cfg, { site: '' } as any, src, 'en') as any).layout).toBe(P.video.layout);
  });
});

describe('What a post can start from', () => {
  it('lists the services on the tree, never the company itself or a hidden one', () => {
    expect(uv).toMatchObject({ group: 'Services', topic: 'uv' });
    expect(list.some((s) => s.key === 'svc:co' || s.key === 'svc:gone')).toBe(false);
    expect(uv.summary.ar).toBe('اطبع على أي شيء.');
  });
  it('has each thing once and keeps every group together', () => {
    expect(new Set(list.map((s) => s.key)).size).toBe(list.length);
    const runs = list.filter((s, i) => !i || list[i - 1].group !== s.group).map((s) => s.group);
    expect(new Set(runs).size).toBe(runs.length);
  });
});

describe('The post', () => {
  it('takes over the choices of One click and Post pictures the first time, and leaves them alone', () => {
    const quick: Any = { style: 'blue', cta: { en: 'Ask us', ar: '' }, captions: 'site', eyebrow: 'none', pictures: [{ id: 'a', net: 'facebook', format: 'square', layout: 'quote' }], video: { slides: 2 } };
    const old: Any = { source: 'own-thing', title: { en: 'My words', ar: '' }, image: 'm1', style: 'yellow' }, was = JSON.stringify([quick, old]);
    const p: Any = normalizeCompose(null, { quick, post: old });
    expect(p).toMatchObject({ style: 'blue', capWay: 'site', line: 'none', image: 'm1' });
    expect(p.words.title.en).toBe('My words');
    expect(p.button.en).toBe('Ask us');
    expect(p.pictures.map((x: Any) => x.net + x.format)).toEqual(['facebooksquare']);
    expect(p.video.slides).toBe(2);
    expect(JSON.stringify([quick, old])).toBe(was);
    expect(normalizeCompose(JSON.parse(JSON.stringify(p)))).toEqual(p); // saved and read back: the same
    expect((normalizeSocial({ compose: p }) as Any).compose).toEqual(p);
  });
  it('fills its words from what you pick, and keeps your words when you go on by yourself', () => {
    const p: Any = startFrom(normalizeCompose(null), cfg, uv);
    expect(p.words.title).toEqual({ en: 'UV printing', ar: 'طباعة UV' });
    p.captions = { facebook: { en: 'Mine' } };
    startFrom(p, cfg, null);
    expect(p.source).toBe(OWN); expect(p.words.title.en).toBe('UV printing'); expect(p.captions).toEqual({});
  });
  it('writes the captions from the full text until the text is changed', () => {
    const p: Any = startFrom(normalizeCompose(null), cfg, uv);
    expect(sourceNow(p, cfg, uv).summary.en).toContain('It dries at once');
    p.words.text.en = 'Any surface, one day.'; p.words.title.en = 'Print it';
    const now: Any = sourceNow(p, cfg, uv);
    expect(now.summary.en).toBe('Any surface, one day.');
    expect(captionOf(p, cfg, S, now, 'linkedin', 'en')).toContain('Any surface, one day.');
    p.captions.linkedin = { en: '' };
    expect(captionOf(p, cfg, S, now, 'linkedin', 'en')).toBe(''); // emptied on purpose stays empty
    const v: Any = videoOf(p, cfg, S, now, 'en');
    expect(v.slides[0].title.en).toBe('Print it'); expect(v.slides[0].text.en).toBe('Any surface, one day.');
  });
  it('wears a ready design on every picture; a story stays a story', () => {
    const p: Any = startFrom(normalizeCompose(null), cfg, uv), offer: Any = POST_TEMPLATES.find((t: Any) => t.id === 'offer');
    const before = pictureSig(p, picturesOf(p, ['en'])[0]);
    wearDesign(p, offer);
    expect(p.pictures.every((x: Any) => x.layout === 'stripe')).toBe(true);
    expect(p.pictures.some((x: Any) => x.format === 'story')).toBe(true);
    expect(p.words.title.en).toBe('UV printing');
    expect(p.template).toBe('offer');
    expect(pictureSig(p, picturesOf(p, ['en'])[0])).not.toBe(before);
    expect((designOf(p) as Any).per.instagram.layout).toBe('stripe');
  });
  it('opens a picture saved from the old Post pictures screen', () => {
    const p: Any = fromSaved(normalizeCompose(null), { source: '', title: { en: 'Saved one', ar: '' }, nets: ['linkedin'], per: { linkedin: { layout: 'quote', format: 'square', logoSpot: 'br' } }, captions: { linkedin: { en: 'Hello', ar: '' } }, style: 'night' });
    expect((wordsOn(p, 'en') as Any).title).toBe('Saved one');
    expect(p.pictures).toMatchObject([{ net: 'linkedin', layout: 'quote', format: 'square' }]);
    expect(p.captions).toEqual({ linkedin: { en: 'Hello' }, facebook: {}, instagram: {} });
    expect(p.style).toBe('night');
  });
});
