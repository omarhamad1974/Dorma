import { describe, expect, it } from 'vitest';
import { normalize, OPT, SECTION_TYPES } from '../src/studio/data';
import { surprise, makePage, gather, makeSection } from '../src/studio/surprise';
import { levelOf, LEVELS, cleanLean } from '../src/studio/surprisewow';
import { WILD_MOODS, WILD_PAGE_PLANS, wildDress, wildColours, varyColour, washFor, wildNeighbours, hslOf, hexFromHsl } from '../src/studio/surprisewild';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const seeded = (seed = 11) => { let x = seed; return () => { x = (x * 16807) % 2147483647; return (x - 1) / 2147483646; }; };
let n = 0; const uid = (p: string) => p + '-wd' + (n++);
const hex = (v: string) => /^#[\da-f]{6}$/i.test(v);
const ids = (l: string[][]) => l.map((o) => o[0]);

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
/** Every key name anywhere inside a value. */
const keysOf = (v: Any, out: string[] = []): string[] => { if (Array.isArray(v)) v.forEach((x) => keysOf(x, out)); else if (v && typeof v === 'object') Object.keys(v).forEach((k) => { out.push(k); keysOf(v[k], out); }); return out; };

describe('Wild level', () => {
  it('is a level of its own and Wow is untouched', () => {
    expect(levelOf('wild')).toBe('wild');
    expect(ids(LEVELS as Any).includes('wild')).toBe(true);
    expect((cleanLean({ level: 'wild' }) as Any).level).toBe('wild');
    expect(levelOf('nonsense')).toBe('bold');
  });

  it('every wild mood only uses ids the studio really has', () => {
    const O = OPT as Any;
    WILD_MOODS.forEach((m: Any) => {
      m.cardLook.forEach((v: string) => expect(ids(O.cardLook)).toContain(v));
      m.round.forEach((v: string) => expect(ids(O.cardRound)).toContain(v));
      m.btn.forEach((v: string) => expect(ids(O.btnLook)).toContain(v));
      m.arrange.forEach((v: string) => expect(ids(O.cardArrange)).toContain(v));
    });
  });

  it('colour variations stay near the site colour, lively, and valid', () => {
    const rng = seeded(3);
    for (let i = 0; i < 200; i++) {
      const v = varyColour('#ff4fa3', rng), [, s, l] = hslOf(v);
      expect(hex(v)).toBe(true);
      expect(s).toBeGreaterThanOrEqual(0.39); expect(l).toBeGreaterThanOrEqual(0.4); expect(l).toBeLessThanOrEqual(0.72);
      const w = washFor('#ff4fa3', rng); expect(w.bgAlpha).toBeLessThanOrEqual(0.22); expect(hex(w.bg)).toBe(true);
    }
    expect(varyColour('red', seeded())).toBe('');
    expect(wildColours({ accent: '', ink: '' }, seeded())).toBe(null);
    expect(hexFromHsl(0, 1, 0.5)).toBe('#ff0000');
  });

  it('never sets a font, never touches title or text colours, heroes stay clean', () => {
    const rng = seeded(9), colors = { accent: '#2d9cff', ink: '#101828' };
    for (let i = 0; i < 400; i++) {
      const type = ['cards', 'about', 'hero3d', 'bento', 'imageText', 'features', 'hero'][i % 7], md = WILD_MOODS[i % WILD_MOODS.length];
      const s: Any = wildDress({ type, items: [{}, {}, {}], style: { custom: false } }, md, rng, { pics: true, colors, button: { label: { en: 'Go', ar: 'اذهب' }, action: { type: 'none', target: '' } } });
      keysOf(s).forEach((k) => expect(/font/i.test(k)).toBe(false));
      if (s.style) { expect(s.style.title).toBeUndefined(); expect(s.style.text).toBeUndefined(); expect(s.style.titleFont).toBeUndefined(); }
      if (type === 'hero3d' || type === 'hero') { expect(s.style && s.style.accent).toBeFalsy(); expect(s.style && s.style.titleSize).toBeFalsy(); expect(s.cardLook).toBeUndefined(); expect(s.btnLook).toBeUndefined(); }
    }
  });

  it('gives cards a look, corners and a new layout', () => {
    const rng = seeded(21), seenLook = new Set<string>(), seenArr = new Set<string>();
    for (let i = 0; i < 300; i++) {
      const s: Any = wildDress({ type: 'cards', items: [{}, {}, {}, {}] }, WILD_MOODS[i % WILD_MOODS.length], rng, { pics: true, colors: { accent: '#e11d48', ink: '#111' } });
      expect(ids(OPT.cardLook as Any)).toContain(s.cardLook); expect(ids(OPT.cardRound as Any)).toContain(s.cardRound); seenLook.add(s.cardLook); seenArr.add(s.arrange);
    }
    expect(seenLook.size).toBeGreaterThanOrEqual(5); expect(seenArr.size).toBeGreaterThanOrEqual(4);
  });

  it('a wild page uses its plans, keeps neighbours in check and never sets a font', () => {
    const cfg = site(), M = gather(cfg, { category: 'print' });
    WILD_PAGE_PLANS.forEach((p) => expect(p.length).toBeGreaterThanOrEqual(5));
    for (let k = 1; k < 25; k++) {
      const r: Any = makePage({ ...M, colors: { accent: cfg.theme.accent || '#ff4fa3', ink: cfg.theme.ink || '#111111' } }, { rng: seeded(k * 131 + 7), types: SECTION_TYPES, uid, level: 'wild' });
      expect(r.sections.length).toBeGreaterThanOrEqual(4);
      keysOf(r.sections).forEach((key) => expect(/font/i.test(key)).toBe(false));
      let moving = 0, run = 0;
      r.sections.forEach((s: Any) => { const m = !!((s.bgfx && s.bgfx.type) || (s.shape && s.shape !== 'none')); if (m) { moving++; run++; expect(run).toBeLessThanOrEqual(2); } else run = 0; });
      expect(moving).toBeLessThanOrEqual(5);
      expect(r.sections[0].edgeTop).toBeUndefined();
    }
  });

  it('surprise me at Wild gives a labelled mix with the colour variation on the site\'s own colour', () => {
    const cfg = site(); cfg.theme.accent = '#ff4fa3';
    let withColour = 0;
    for (let k = 1; k < 40; k++) {
      const r: Any = surprise(cfg, { kind: 'section', level: 'wild', from: { category: 'print' } }, { rng: seeded(k * 7919 + 5), types: SECTION_TYPES, uid });
      expect(r.section).toBeTruthy();
      keysOf(r.section).forEach((key) => expect(/font/i.test(key)).toBe(false));
      if (r.section.style && r.section.style.accent) { withColour++; expect(hex(r.section.style.accent)).toBe(true); expect(r.section.style.custom).toBe(true); }
    }
    expect(withColour).toBeGreaterThan(0);
  });

  it('neighbour rule thins out three moving sections in a row', () => {
    const s = [1, 2, 3, 4].map(() => ({ bgfx: { type: 'aurora' } }));
    const out: Any[] = wildNeighbours(s as Any);
    expect(out.map((x) => !!x.bgfx)).toEqual([true, true, false, true]);
  });
});
