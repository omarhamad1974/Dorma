import { describe, it, expect } from 'vitest';
import { ROLES, getColour, setColour, painters, partsOf, sampleColours, seeThrough, makeSolid, roleNote, effectiveRole } from '../src/studio/colourmap.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const theme = (): any => ({ ink: '#040915', panel: '#0b1630', accent: '#ffc93c', fg: '#eef2fa', heading: '', iconColor: '', mutedOpacity: 0.66, lineOpacity: 0.14,
  type: { subColor: '', textColor: '' }, header: { bg: '#040915', bgAlpha: 0 }, sections: { bg: '', bgAlpha: 0 },
  light: { ink: '#f4f6fb', panel: '#ffffff', fg: '#0b1630', heading: '', accent: '#0072bc', sectionBg: '', headerBg: '' } });

describe('colour map', () => {
  it('lists every role with a dark and a light place', () => {
    ROLES.forEach(r => { expect(r.dark.length).toBeGreaterThan(0); expect(r.light.length).toBeGreaterThan(0); expect(r.label).toBeTruthy(); });
  });
  it('reads and writes the right keys per mode', () => {
    const t = theme();
    setColour(t, 'accent', 'dark', '#FF0000'); setColour(t, 'accent', 'light', '#00ff00');
    expect(t.accent).toBe('#ff0000'); expect(t.light.accent).toBe('#00ff00');
    setColour(t, 'sub', 'dark', '#123456'); expect(t.type.subColor).toBe('#123456');
    setColour(t, 'icon', 'light', '#abcdef'); expect(t.light.icon).toBe('#abcdef');
    expect(getColour(t, 'icon', 'light')).toBe('#abcdef');
    setColour(t, 'icon', 'light', ''); expect(getColour(t, 'icon', 'light')).toBe('');
  });
  it('never empties a base colour and ignores bad codes', () => {
    const t = theme(); setColour(t, 'ink', 'dark', ''); setColour(t, 'panel', 'dark', 'blue');
    expect(t.ink).toBe('#040915'); expect(t.panel).toBe('#0b1630');
  });
  it('empty colours follow another role', () => {
    const t = theme(), p = painters(t, 'dark');
    expect(p.heading).toBe('fg'); expect(p.cardIcon).toBe('accent'); expect(p.eyebrow).toBe('fg'); expect(p.section).toBe('ink'); expect(p.header).toBe('ink');
    t.heading = '#ffffff'; t.iconColor = '#00aeef';
    const q = painters(t, 'dark'); expect(q.heading).toBe('heading'); expect(q.cardTitle).toBe('heading'); expect(q.cardIcon).toBe('icon');
    expect(partsOf(t, 'panel', 'dark')).toEqual(['card', 'modal']);
    expect(partsOf(t, 'accent', 'dark')).toContain('button');
  });
  it('a see-through header or section uses the page colour until made solid', () => {
    const t = theme(); t.sections.bg = '#112233';
    expect(seeThrough(t, 'section', 'dark')).toBe(true); expect(effectiveRole(t, 'section', 'dark')).toBe('ink');
    expect(roleNote(t, 'section', 'dark')).toMatch(/See-through/);
    makeSolid(t, 'section', 'dark'); expect(t.sections.bgAlpha).toBe(1); expect(painters(t, 'dark').section).toBe('section');
    expect(sampleColours(t, 'dark').section).toBe('rgba(17,34,51,1)');
  });
  it('light mode uses its own colours and its header rules', () => {
    const t = theme(); t.light.headerBg = '#ffffff';
    expect(painters(t, 'light').header).toBe('ink'); // the header strength is 0
    t.header.bgAlpha = 1; expect(painters(t, 'light').header).toBe('header');
    t.light.sectionBg = '#eeeeee'; expect(painters(t, 'light').section).toBe('section');
    const c = sampleColours(t, 'light'); expect(c.ink).toBe('#f4f6fb'); expect(c.accent).toBe('#0072bc'); expect(c.heading).toBe('#0b1630');
    expect(getColour({}, 'panel', 'light')).toBe('#ffffff');
    expect(roleNote(t, 'heading', 'light')).toBe('Empty: uses Base text');
  });
});
