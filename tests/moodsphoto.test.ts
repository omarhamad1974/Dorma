// @ts-nocheck
import { describe, it, expect } from 'vitest';
import { mainColours, palettesFromColours, paletteFrom, fitTo } from '../src/studio/photopalette.js';
import { paletteChecks, contrast, luminance, rgbOf, PALETTE, inUse } from '../src/studio/palettes.js';
import { MOODS, applyMood, restoreMood, moodInUse, moodLines } from '../src/studio/moods.js';
import { STARTER, OPT } from '../src/studio/data.js';

const px = (list) => { const out = []; list.forEach(([hex, n, a = 255]) => { const [r, g, b] = rgbOf(hex); for (let i = 0; i < n; i++) out.push(r, g, b, a); }); return new Uint8ClampedArray(out); };
const readable = p => {
  const all = [...paletteChecks(p.dark), ...paletteChecks(p.light, { light: true })];
  all.filter(c => c.id.startsWith('text') || c.id === 'title').forEach(c => expect(c.ratio, p.name + ' ' + c.label).toBeGreaterThanOrEqual(4.5));
  all.filter(c => c.id.startsWith('pop')).forEach(c => expect(c.ratio, p.name + ' ' + c.label).toBeGreaterThanOrEqual(4.5));
  expect(luminance(p.dark.page)).toBeLessThan(0.05); expect(luminance(p.light.page)).toBeGreaterThan(0.75);
};

describe('palette from a photo or logo', () => {
  it('finds the main colours, most used first, and skips see-through pixels', () => {
    const c = mainColours(px([['#0072bc', 500], ['#0a74ba', 100], ['#ffcb08', 200], ['#ed0677', 50], ['#000000', 900, 0]]));
    expect(c[0].hex).toMatch(/^#0[0-9a-f]7/); expect(c[0].share).toBeGreaterThan(0.7);
    expect(c.length).toBe(3); expect(c[0].words).toMatch(/blue/); expect(c[1].words).toMatch(/yellow/);
    expect(mainColours(px([['#ffffff', 10, 0]]))).toEqual([]);
  });
  it('makes readable dark and light palettes from a logo on white', () => {
    const cols = mainColours(px([['#ffffff', 700], ['#0072bc', 200], ['#ffcb08', 60], ['#ed0677', 40]]));
    const pals = palettesFromColours(cols, { label: 'the logo' });
    expect(pals.length).toBeGreaterThanOrEqual(2);
    pals.forEach(readable);
    expect(pals[0].note).toMatch(/blue/);
    expect(new Set(pals.map(p => p.id)).size).toBe(pals.length);
  });
  it('copes with grey photos, very dark or very pale pop colours', () => {
    [['#777777', '#888888'], ['#101010', '#202020'], ['#f8f8f8', '#ffffee'], ['#ff0000', '#00ff00'], ['#ffff00', '#ffff66']].forEach(([a, b]) => {
      const pals = palettesFromColours(mainColours(px([[a, 300], [b, 100]])));
      expect(pals.length).toBeGreaterThanOrEqual(1); pals.forEach(readable);
    });
    readable(paletteFrom('#000000', '#000000'));
  });
  it('moves a colour until it reads on a page', () => {
    expect(contrast(fitTo('#0a0a40', '#050510', 4.5), '#050510')).toBeGreaterThanOrEqual(4.5);
    expect(contrast(fitTo('#ffee88', '#ffffff', 4.5), '#ffffff')).toBeGreaterThanOrEqual(4.5);
  });
});

describe('moods', () => {
  it('each mood uses a ready palette, studio fonts and known options', () => {
    expect(MOODS.length).toBeGreaterThanOrEqual(6);
    ['corporate', 'playful', 'luxury'].forEach(id => expect(MOODS.some(m => m.id === id)).toBe(true));
    const has = (list, v) => list.some(o => o[0] === v);
    MOODS.forEach(m => {
      expect(PALETTE[m.palette], m.id).toBeTruthy();
      expect(OPT.fonts).toContain(m.fonts.display); expect(OPT.fonts).toContain(m.fonts.body); expect(OPT.arabicFonts).toContain(m.fonts.arabic);
      expect(has(OPT.cardLook, m.deco.cardLook), m.id).toBe(true); expect(has(OPT.cardRound, m.deco.cardRound)).toBe(true);
      expect(has(OPT.btnLook, m.deco.btnLook)).toBe(true); expect(has(OPT.cardHover, m.deco.cardHover)).toBe(true); expect(has(OPT.headStyles, m.deco.headStyle)).toBe(true);
      expect(has(OPT.ease, m.motion.ease)).toBe(true); expect(has(OPT.transition, m.motion.transition)).toBe(true);
      expect(has(OPT.titleReveal, m.motion.titleReveal)).toBe(true); expect(has(OPT.scrollReveal, m.motion.scrollReveal)).toBe(true);
      expect(has(OPT.edgeShapes, m.edges.edgeBottom)).toBe(true);
      expect(moodLines(m).length).toBe(4);
    });
  });
  it('applies colours, fonts, shapes and motion together, and Undo puts everything back', () => {
    const cfg = JSON.parse(JSON.stringify(STARTER)); cfg.theme.type.headingFont = 'Syne';
    const before = JSON.stringify({ t: cfg.theme, m: cfg.motion }), pagesBefore = JSON.stringify(cfg.pages);
    const snap = applyMood(cfg, 'playful');
    expect(cfg.theme.display).toBe('Poppins'); expect(cfg.theme.type.arabic).toBe('Readex Pro'); expect(cfg.theme.type.headingFont).toBe('');
    expect(cfg.motion.deco.btnLook).toBe('lifted'); expect(cfg.motion.deco.cardRound).toBe('pill'); expect(cfg.theme.sections.edgeBottom).toBe('wave');
    expect(cfg.motion.ease).toBe('back'); expect(inUse(cfg.theme, PALETTE['purple-yellow'])).toBe(true);
    expect(moodInUse(cfg)).toBe('playful'); expect(JSON.stringify(cfg.pages)).toBe(pagesBefore);
    cfg.motion.deco.cardLook = 'flat'; expect(moodInUse(cfg)).toBe('');
    restoreMood(cfg, snap); expect(JSON.stringify({ t: cfg.theme, m: cfg.motion })).toBe(before);
  });
});
