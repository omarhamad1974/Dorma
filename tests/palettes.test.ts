// @ts-nocheck
import { describe, it, expect } from 'vitest';
import { PALETTES, PALETTE_ROLES, paletteChecks, colourWords, contrast, hoverFor, matchingColours, applyPalette, usePalette, paletteFromTheme, upgradeSaved, inUse,
  shade, tuneColour, tuneBase, sectionShade, STRENGTHS, strengthOf, setStrength, paletteWords, luminance } from '../src/studio/palettes.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const theme = (): any => ({ ink: '#040915', panel: '#0b1630', accent: '#ffc93c', fg: '#eef2fa', heading: '', iconColor: '#123456', mutedOpacity: 0.66,
  type: { subColor: '#111111', textColor: '#222222' }, header: { bg: '#040915', bgAlpha: 0, text: '#ffffff' }, sections: { bg: '', bgAlpha: 0 },
  slide: { accent: '#ff0000' }, flow: { accent: '#00ff00', text: '#0000ff' }, modals: { bg: '#333333', bgAlpha: 0.88 },
  light: { ink: '#f4f6fb', panel: '#ffffff', fg: '#0b1630', heading: '', accent: '#0072bc', sectionBg: '', headerBg: '', icon: '#abcdef' } });

describe('palettes', () => {
  it('has many palettes with unique ids, every colour in both modes', () => {
    expect(PALETTES.length).toBeGreaterThanOrEqual(15);
    expect(new Set(PALETTES.map(p => p.id)).size).toBe(PALETTES.length);
    PALETTES.forEach(p => ['dark', 'light'].forEach(m => PALETTE_ROLES.forEach(r => expect(p[m][r.id], p.id + ' ' + m + ' ' + r.id).toMatch(/^#[\da-f]{6}$/))));
    expect(PALETTES.filter(p => p.group === 'dorma').length).toBeGreaterThanOrEqual(3);
    expect(PALETTES.filter(p => p.safe).length).toBeGreaterThanOrEqual(6);
  });
  it('every palette is easy to read in dark and light mode', () => {
    PALETTES.forEach(p => {
      const d = paletteChecks(p.dark), l = paletteChecks(p.light, { light: true }), all = [...d, ...l];
      all.filter(c => c.id.startsWith('text') || c.id === 'title').forEach(c => expect(c.ratio, p.id + ' ' + c.label).toBeGreaterThanOrEqual(4.5));
      all.filter(c => c.id.startsWith('pop')).forEach(c => expect(c.ratio, p.id + ' ' + c.label).toBeGreaterThanOrEqual(3));
      expect(luminance(p.dark.page)).toBeLessThan(0.05); expect(luminance(p.light.page)).toBeGreaterThan(0.75);
    });
  });
  it('describes colours in words', () => {
    expect(colourWords('#040915')).toMatch(/navy|near black/);
    expect(colourWords('#ffffff')).toBe('white');
    expect(colourWords('#ffc93c')).toMatch(/yellow/);
    expect(colourWords('#0072bc')).toMatch(/blue/);
    expect(colourWords('#e69f00')).toMatch(/orange|yellow/);
    expect(colourWords('#777777')).toBe('grey');
    expect(paletteWords(PALETTES[0].dark)).toMatch(/page, .* text, .* pop$/);
  });
  it('works out a hover colour that still stands out', () => {
    PALETTES.forEach(p => {
      const hd = hoverFor(p.dark.pop, p.dark.page), hl = hoverFor(p.light.pop, p.light.page);
      expect(hd).not.toBe(p.dark.pop); expect(contrast(hd, p.dark.page)).toBeGreaterThanOrEqual(3);
      expect(contrast(hl, p.light.page)).toBeGreaterThanOrEqual(3);
    });
  });
  it('suggests matching colours from colour theory', () => {
    const m = matchingColours(PALETTES[0]);
    expect(m.map(x => x.id)).toEqual(['tint', 'shade', 'complement', 'analog1', 'analog2', 'triad']);
    m.forEach(x => { expect(x.hex).toMatch(/^#[\da-f]{6}$/); expect(x.words).toBeTruthy(); expect(x.onDark.words).toBeTruthy(); });
  });
  it('applies a palette to both modes and resets colours that followed the old ones', () => {
    const t = theme(), p = PALETTES.find(x => x.id === 'blue-orange')!;
    applyPalette(t, p);
    expect(t.ink).toBe(p.dark.page); expect(t.accent).toBe(p.dark.pop); expect(t.heading).toBe(p.dark.title); expect(t.fg).toBe(p.dark.text);
    expect(t.sections.bg).toBe(p.dark.section); expect(t.sections.bgAlpha).toBe(0.55); expect(t.header.bgAlpha).toBe(0.88);
    expect(t.iconColor).toBe(''); expect(t.type.textColor).toBe(''); expect(t.header.text).toBe(''); expect(t.slide.accent).toBe(''); expect(t.flow.accent).toBe(''); expect(t.modals.bg).toBe('');
    expect(t.light.ink).toBe(p.light.page); expect(t.light.accent).toBe(p.light.pop); expect(t.light.sectionBg).toBe(p.light.section); expect(t.light.icon).toBe('');
    expect(inUse(t, p)).toBe(true); expect(inUse(t, PALETTES[0])).toBe(false);
  });
  it('saves the current colours and reads old saved palettes', () => {
    const t = theme(); applyPalette(t, PALETTES[2]);
    const s = paletteFromTheme(t, 'Mine'); expect(s.dark.pop).toBe(PALETTES[2].dark.pop); expect(s.light.page).toBe(PALETTES[2].light.page);
    const old = upgradeSaved({ name: 'Old', accent: '#ff0000', ink: '#000000', panel: '#111111', fg: '#eeeeee' })!;
    expect(old.light).toBeNull(); const t2 = theme(); applyPalette(t2, old); expect(t2.accent).toBe('#ff0000'); expect(t2.light.ink).toBe('#f4f6fb');
    expect(upgradeSaved({})).toBeNull();
  });
  it('lighter / darker sliders start from the palette and come back to it', () => {
    expect(shade('#808080', 0)).toBe('#808080'); expect(shade('#808080', 1)).toBe('#cccccc'); expect(shade('#808080', -1)).toBe('#333333');
    const t = theme(), p = PALETTES[0]; usePalette(t, p);
    tuneColour(t, 'dark', 'section', 0.5); expect(t.sections.bg).not.toBe(p.dark.section);
    tuneColour(t, 'dark', 'section', 0); expect(t.sections.bg).toBe(p.dark.section);
    tuneColour(t, 'light', 'pop', -0.3); expect(t.light.accent).toBe(shade(p.light.pop, -0.3)); expect(tuneBase(t).light.pop).toBe(p.light.pop);
    const s = STRENGTHS[0]; setStrength(t, 'light', s, 0.4); expect(t.light.sectionAlpha).toBe(0.4); expect(strengthOf(t, 'light', s)).toBe(0.4);
  });
  it('a section can be lighter or darker than the site section colour', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const st: any = {}; sectionShade(st, '#336699', 0.5); expect(st.bg).toBe(shade('#336699', 0.5)); expect(st.bgBase).toBe('#336699');
    sectionShade(st, '#000000', 0); expect(st.bg).toBe('#336699');
  });
});
