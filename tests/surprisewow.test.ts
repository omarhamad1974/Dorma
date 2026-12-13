import { describe, expect, it } from 'vitest';
import { normalize, SECTION_TYPES } from '../src/studio/data';
import { surprises, surprise, makePage, gather, makeSection, useSurprise, kindsFor } from '../src/studio/surprise';
import { WOW_MOODS, wowDress, cleanLean, CHOICES, setLean, choose, wowNeighbours, wordOf } from '../src/studio/surprisewow';
import { cleanDesignRef, designRefBody, readDesignRef, htmlOutline } from '../supabase/functions/ai-write/designref';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const seeded = (seed = 7) => { let x = seed; return () => { x = (x * 16807) % 2147483647; return (x - 1) / 2147483646; }; };
let n = 0; const uid = (p: string) => p + '-w' + (n++);

function site(): Any {
  const cfg: Any = normalize({});
  cfg.categories = [
    { id: 'print', label: { en: 'Print', ar: 'طباعة' }, kind: 'service' },
    { id: 'offset', parent: 'print', label: { en: 'Offset', ar: 'أوفست' }, text: { en: 'Big runs', ar: 'كميات كبيرة' }, icon: 'i-print' },
    { id: 'digital', parent: 'print', label: { en: 'Digital', ar: 'رقمي' }, text: '' },
    { id: 'large', parent: 'print', label: { en: 'Large format', ar: 'طباعة كبيرة' }, text: { en: 'Banners', ar: 'لافتات' } },
  ];
  cfg.media = [...(cfg.media || []), ...[1, 2, 3, 4, 5].map((i) => ({ id: 'p' + i, kind: 'image', category: i < 3 ? 'offset' : 'large', added: '2026-12-0' + i }))];
  return cfg;
}
const moving = (s: Any) => !!((s.bgfx && s.bgfx.type) || (s.shape && s.shape !== 'none'));
const loudOf = (s: Any) => [s.bgfx && s.bgfx.type, s.shape && s.shape !== 'none', s.line && s.line !== 'none', ['gradient', 'shimmer', 'glow', 'cmyk', 'outline', 'marker'].includes(s.headStyle),
  s.imgfx && s.imgfx.shape && s.imgfx.shape !== 'none', s.edgeTop || s.edgeBottom].filter(Boolean).length;

describe('surprise me: Tidy, Bold and Wow', () => {
  it('Wow keeps its rules: at most four loud effects, one moving thing behind, never shape with soft edges, heroes stay clean', () => {
    const rng = seeded(5);
    for (let i = 0; i < 300; i++) {
      const type = ['cards', 'about', 'hero3d', 'bento', 'imageText'][i % 5];
      const s: Any = wowDress({ type, items: [] }, WOW_MOODS[i % WOW_MOODS.length], rng, { pics: true, button: { label: { en: 'Go', ar: 'اذهب' }, action: { type: 'none', target: '' } } });
      expect(loudOf(s)).toBeLessThanOrEqual(4);
      expect(!!(s.bgfx && s.shape)).toBe(false);
      if (s.imgfx) expect(s.imgfx.shape !== 'none' && s.imgfx.feather).toBeFalsy();
      if (s.imgfx && (s.cardHover === 'zoom' || s.cardHover === 'tilt')) expect(s.imgfx.hover).toBeUndefined();
      if (type === 'hero3d') { expect(s.imgfx).toBeUndefined(); expect(moving(s)).toBe(false); expect(s.ctaBlock).toBeUndefined(); }
      ['shapeColor', 'lineColor', 'color'].forEach((k) => expect(s[k]).toBeUndefined()); // site colours stay
    }
  });

  it('Wow uses the new kinds: 3D slider, 3D hero, picture in a word, moving strip, flows to explore, timeline', () => {
    const cfg = site(), M = gather(cfg, { category: 'print' });
    expect(kindsFor(M)).toEqual(expect.arrayContaining(['slider3d', 'hero3d', 'photo', 'marquee', 'flowStrip', 'timeline']));
    const flows: Any[] = [];
    const ph: Any = makeSection(M, 'photo', { rng: seeded(3), uid, level: 'wow', flows });
    expect(ph.type).toBe('photo'); expect(ph.maskWord).toBe('PRINT');
    if (ph.overlay.mode !== 'default') [ph.overlay.c1, ph.overlay.c2].forEach((c: string) => expect([cfg.theme.accent, cfg.theme.ink]).toContain(c)); // only the site's own colours
    const fs: Any = makeSection(M, 'flowStrip', { rng: seeded(4), uid, level: 'wow', flows });
    const f = flows.find((x) => x.id === fs.flowId);
    expect(f).toBeTruthy(); expect(['tabs', 'reveal']).toContain(f.display);
    expect(f.items.every((it: Any) => typeof it.media === 'string')).toBe(true);
    const sl: Any = makeSection(M, 'slider3d', { rng: seeded(6), uid, level: 'wow', flows });
    expect(sl.items.length).toBeGreaterThanOrEqual(3);
    const seen = new Set<string>();
    for (let k = 1; k < 60; k++) { const r: Any = surprise(cfg, { kind: 'section', level: 'wow', from: { category: 'print' } }, { rng: seeded(k * 7919 + 13), types: SECTION_TYPES, uid }); seen.add(r.section.type); expect(r.label).toMatch(/Wow$/); }
    expect([...seen].some((t) => ['slider3d', 'hero3d', 'photo', 'marquee', 'flowStrip', 'timeline'].includes(t))).toBe(true);
  });

  it('Tidy stays calm and Bold never picks the Wow kinds on its own', () => {
    const cfg = site();
    for (let k = 1; k < 40; k++) {
      const t: Any = surprise(cfg, { kind: 'section', level: 'tidy', from: { category: 'print' } }, { rng: seeded(k), types: SECTION_TYPES, uid });
      expect(['calm', 'soft', 'print']).toContain(t.mood);
      expect([t.section.bgfx && t.section.bgfx.type, ['gradient', 'shimmer', 'glow', 'cmyk', 'outline', 'marker'].includes(t.section.headStyle), t.section.imgfx && t.section.imgfx.shape && t.section.imgfx.shape !== 'none'].filter(Boolean).length).toBeLessThanOrEqual(1);
      const b: Any = surprise(cfg, { kind: 'section', level: 'bold', from: { category: 'print' } }, { rng: seeded(k), types: SECTION_TYPES, uid });
      expect(['slider3d', 'hero3d', 'photo', 'marquee', 'flowStrip', 'timeline']).not.toContain(b.section.type);
    }
  });

  it('a Wow page keeps neighbours apart and brings its flows', () => {
    const M = gather(site(), { category: 'print' });
    for (let k = 1; k < 30; k++) {
      const pg = makePage(M, { rng: seeded(k), types: SECTION_TYPES, uid, level: 'wow' });
      let count = 0;
      pg.sections.forEach((s: Any, i: number) => {
        const prev: Any = pg.sections[i - 1];
        if (moving(s)) { count++; if (prev && moving(prev)) throw new Error('two moving backgrounds in a row'); }
        if (prev && prev.edgeBottom && s.edgeTop) throw new Error('two edges on one boundary');
        const fid = s.flowId || (s.flowUnder && s.flowUnder.flowId);
        if (fid) expect(pg.flows.some((f: Any) => f.id === fid)).toBe(true);
      });
      expect(count).toBeLessThanOrEqual(3);
    }
    expect(wowNeighbours([{ bgfx: { type: 'aurora' } }, { shape: 'blob' }] as Any)[1].shape).toBeUndefined();
  });

  it('saves a section or a carousel as a block without touching any page', () => {
    const cfg = site(), before = JSON.stringify(cfg.pages);
    const [c]: Any = surprises(cfg, { kind: 'carousel', level: 'wow', from: { category: 'print' } }, { n: 1, rng: seeded(8), types: SECTION_TYPES, uid });
    const r = useSurprise(cfg, c, { asBlock: true }, uid);
    expect(r.ok).toBe(true);
    expect(JSON.stringify(cfg.pages)).toBe(before);
    expect(cfg.blocks[cfg.blocks.length - 1].section.id).toBe(c.section.id);
    c.flows.forEach((f: Any) => expect(cfg.flows.some((x: Any) => x.id === f.id)).toBe(true));
  });

  it('leans towards a reference, and forgets it afterwards', () => {
    const lean = cleanLean({ mood: ['kinetic', 'nope'], bgfx: ['tiles'], kind: ['bento', 'hack'], order: ['hero3d', 'bento', 'cta'], level: 'wow', junk: ['x'] });
    expect(lean).toEqual({ mood: ['kinetic'], bgfx: ['tiles'], kind: ['bento'], order: ['hero3d', 'bento', 'cta'], level: 'wow' });
    const cfg = site(); let kinetic = 0;
    for (let k = 1; k < 60; k++) { const r: Any = surprise(cfg, { kind: 'section', from: { category: 'print' }, lean }, { rng: seeded(k * 7919 + 13), types: SECTION_TYPES, uid }); if (r.mood === 'kinetic') kinetic++; expect(r.level).toBe('wow'); }
    expect(kinetic).toBeGreaterThan(25);
    setLean(null); const rng = seeded(2);
    expect(new Set(Array.from({ length: 40 }, () => choose('mood', ['a', 'b'], rng))).size).toBe(2);
    expect(wordOf({ title: { en: 'Large format', ar: '' } } as Any)).toBe('LARGE');
  });
});

describe('design references (ai-write designRef)', () => {
  const html = `<html><head><title>Studio X</title><script src="/swiper-bundle.js"></script><script src="gsap.min.js"></script></head><body>
    <header class="top"><nav>menu</nav></header><section class="hero hero--video"><h1>We make things</h1><video src="a.mp4"></video></section>
    <section id="work" class="bento-grid"><h2>Work</h2><img src="1.jpg"><img src="2.jpg"><img src="3.jpg"></section><footer class="foot">bye</footer></body></html>`;
  it('outlines a page by its structure', () => {
    const o = htmlOutline(html);
    expect(o).toMatch(/Page title: Studio X/);
    expect(o).toMatch(/3D or swipe slider/);
    expect(o).toMatch(/scroll animation/);
    expect(o).toMatch(/section · hero hero--video · heading "We make things" · 1 videos/);
    expect(o).toMatch(/3 pictures/);
  });
  it('checks the request and keeps only the studio ids in the answer', () => {
    expect(typeof cleanDesignRef({ action: 'designRef', choices: CHOICES })).toBe('string'); // no link, no screenshot
    const r: Any = cleanDesignRef({ action: 'designRef', url: 'https://example.com', note: 'big pictures', choices: CHOICES });
    expect(r.choices.kind).toContain('slider3d');
    const body: Any = designRefBody({ ...r, outline: htmlOutline(html) }, 'gemini-2.5-flash');
    expect(body.systemInstruction.parts[0].text).toMatch(/Never copy/);
    expect(body.generationConfig.responseSchema.properties.bgfx.type).toBe('ARRAY');
    const json = { candidates: [{ content: { parts: [{ text: JSON.stringify({ summary: 'Big photos and calm motion.', name: 'Big calm pictures', level: 'bold', order: ['hero', 'bento', 'gallery', 'evil'], mood: ['gallery', 'x'], kind: ['bento'], bgfx: ['<script>'] }) }] } }] };
    const got: Any = readDesignRef(r, json);
    expect(got.name).toBe('Big calm pictures');
    expect(got.lean).toEqual({ mood: ['gallery'], kind: ['bento'], order: ['hero', 'bento', 'gallery'], level: 'bold' });
    expect(readDesignRef(r, { promptFeedback: { blockReason: 'x' } })).toEqual({ error: 'blocked' });
  });
});
