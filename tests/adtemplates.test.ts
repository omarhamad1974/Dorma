import { describe, expect, it } from 'vitest';
import { normalize } from '../src/studio/data';
import { AD_TEMPLATES, normalizeAd, fmtEnds, applyAdTemplate, adTemplateFrom, normalizeAdTemplate, pairSlides, storiesFor } from '../src/studio/adtemplates';
import { normalizeVideo, normalizeMaker, storySources, VIDEO_LAYOUTS, SLIDE_ANIMS, LOGO_ANIMS, PIC_MOTIONS, TEXT_ANIMS, normalizeSticker, contactFromSite, STICKER_WORDS } from '../src/studio/maker';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const has = (list: Any[], k: string) => list.some((x: Any) => x[0] === k);

describe('ad templates', () => {
  it('has the ready templates, each using choices the Video maker knows', () => {
    expect(AD_TEMPLATES.map(t => t.id)).toEqual(['spotlight', 'reveal', 'countdown', 'list', 'quote', 'logoonly', 'cinematic', 'highlight', 'duo', 'pip']);
    AD_TEMPLATES.forEach((t: Any) => {
      expect(has(VIDEO_LAYOUTS, t.set.layout)).toBe(true);
      expect(has(SLIDE_ANIMS, t.set.anim)).toBe(true);
      expect(has(LOGO_ANIMS, t.set.logoAnim)).toBe(true);
      expect(has(PIC_MOTIONS, t.set.motion) && has(TEXT_ANIMS, t.set.textAnim)).toBe(true);
    });
  });
  it('writes every sample word in English and Arabic, with no numbers (nothing invented)', () => {
    const words: Any[] = [];
    AD_TEMPLATES.forEach((t: Any) => {
      ['intro', 'outro'].forEach(p => ['title', 'line'].forEach(k => { if (t.set[p] && t.set[p][k]) words.push(t.set[p][k]); }));
      Object.values(t.ad || {}).forEach((v: Any) => { if (v && typeof v === 'object') words.push(v); });
    });
    STICKER_WORDS.forEach(w => words.push(w));
    words.forEach(w => { expect(w.en).toBeTruthy(); expect(w.ar).toBeTruthy(); expect(/\d/.test(w.en + w.ar)).toBe(false); });
  });
  it('puts a template on a video, keeping words the editor wrote', () => {
    const v: Any = normalizeVideo({ outro: { title: { en: 'Mine', ar: '' } } });
    applyAdTemplate(v, AD_TEMPLATES[2]);
    const n = normalizeVideo(v);
    expect(n.layout).toBe('offer'); expect(n.logoAnim).toBe('countdown'); expect(n.style).toBe('cmyk');
    expect(n.outro.title.en).toBe('Mine'); expect(n.outro.title.ar).toBe('لا تفوّت العرض');
    expect(n.ad.badge.en).toBe('Limited offer'); expect(n.ad.template).toBe('countdown');
    applyAdTemplate(v, AD_TEMPLATES[0], { replaceWords: true });
    expect(v.outro.title.en).toBe('Ask us about it');
  });
  it('saves and reloads an own template', () => {
    const v: Any = normalizeVideo({ layout: 'reveal', anim: 'wipe', motion: 'kenburns', textAnim: 'pop', ad: { ends: '2026-12-31', cta: { en: 'Go', ar: 'اذهب' } } });
    const t = adTemplateFrom(v, 'Mine');
    expect(t.own).toBe(true); expect(t.pair).toBe(true); expect(t.ad.ends).toBeUndefined();
    const back: Any = normalizeAdTemplate(JSON.parse(JSON.stringify(t)));
    const w: Any = normalizeVideo(applyAdTemplate(normalizeVideo({}), back));
    expect([w.layout, w.anim, w.motion, w.textAnim, w.ad.cta.ar]).toEqual(['reveal', 'wipe', 'kenburns', 'pop', 'اذهب']);
    expect(normalizeMaker({ adTemplates: [t, null, { name: 'no id' }] }).adTemplates.length).toBe(1);
  });
  it('pairs slides for before/after', () => {
    const s = (k: string, img: string, en = '') => ({ key: k, title: { en, ar: '' }, text: { en: '', ar: '' }, image: img });
    const out = pairSlides([s('a', 'm1', 'Shop front'), s('b', 'm2'), s('c', 'm3', 'Odd')]);
    expect(out.length).toBe(2);
    expect(out[0]).toMatchObject({ key: 'a', image: 'm1', after: 'm2' });
    expect(out[0].title.en).toBe('Shop front');
    expect(out[1].after).toBe('');
  });
  it('formats the offer end date in both languages, and ignores a bad one', () => {
    expect(fmtEnds('2026-12-31', 'en')).toBe('31 Dec');
    expect(fmtEnds('2026-12-31', 'ar')).toMatch(/31/);
    expect(fmtEnds('31/12', 'en')).toBe('');
    expect(normalizeAd({ ends: 'soon', count: 40 })).toMatchObject({ ends: '', count: 9 });
  });
});

describe('testimonials, effects, stickers and end card', () => {
  const c: Any = normalize(null);
  c.pages[0].sections.push({ id: 'q1', type: 'quotes', items: [{ id: 'x', quote: { en: 'Great work', ar: 'عمل رائع' }, name: 'Sam', role: 'Owner' }, { id: 'y', quote: '', name: 'Empty' }, { id: 'z', quote: 'Hidden', name: 'H', hidden: true }] });
  it('lists a Testimonials section as a story, and the quote template offers it first', () => {
    const all = storySources(c), q = all.find((s: Any) => s.kind === 'quotes');
    expect(q.slides.length).toBe(1);
    expect(q.slides[0].title.en).toBe('Sam · Owner'); expect(q.slides[0].text.ar).toBe('عمل رائع');
    expect(storiesFor(AD_TEMPLATES[4], all)[0].kind).toBe('quotes');
  });
  it('keeps per slide effects and stickers, dropping unknown values', () => {
    const v: Any = normalizeVideo({ motion: 'nope', textAnim: 'type', slides: [{ key: 'a', anim: 'blur', motion: 'shine', textAnim: 'bad', after: 'm2', sticker: { on: true, text: '-20%', shape: 'star', spot: 'br' } }] });
    expect(v.motion).toBe('auto'); expect(v.textAnim).toBe('type');
    expect(v.slides[0]).toMatchObject({ anim: 'blur', motion: 'shine', textAnim: '', after: 'm2' });
    expect(v.slides[0].sticker).toMatchObject({ on: true, text: { en: '-20%', ar: '' }, shape: 'burst', spot: 'br' });
    expect(normalizeSticker(null).on).toBe(false);
    expect(has(PIC_MOTIONS, 'kenburns') && has(TEXT_ANIMS, 'kinetic') && has(SLIDE_ANIMS, 'zoomthrough')).toBe(true);
  });
  it('keeps the end card button and contact lines, and finds contacts on the site', () => {
    const v: Any = normalizeVideo({ outro: { cta: { en: 'Call us', ar: 'اتصل بنا' }, contact: { phone: '+971 4 000', web: 5 } } });
    expect(v.outro.cta.ar).toBe('اتصل بنا'); expect(v.outro.contact).toEqual({ phone: '+971 4 000', whatsapp: '', web: '' });
    const d: Any = normalize(null);
    d.bottomBar.items.forEach((it: Any) => { if (it.action.type === 'call') it.action.target = '+971 1'; if (it.action.type === 'whatsapp') it.action.target = '+971 2'; });
    expect(contactFromSite(d, 'https://example.com/')).toEqual({ phone: '+971 1', whatsapp: '+971 2', web: 'example.com' });
  });
});

describe('switching templates', () => {
  it('swaps sample words but keeps the editor\'s own', () => {
    const v: Any = normalizeVideo({});
    applyAdTemplate(v, AD_TEMPLATES[2], { replaceWords: true });
    expect(v.ad.cta.en).toBe('Order now');
    applyAdTemplate(v, AD_TEMPLATES[4]);
    expect(v.ad.cta.en).toBe(''); expect(v.outro.title.en).toBe("Let's make it happen");
    v.ad.cta.en = 'Book a visit';
    applyAdTemplate(v, AD_TEMPLATES[0]);
    expect(v.ad.cta.en).toBe('Book a visit'); expect(v.ad.cta.ar).toBe('اطلب عرض سعر');
  });
});
