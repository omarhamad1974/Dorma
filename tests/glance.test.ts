import { describe, it, expect } from 'vitest';
import { glanceRows, setGlance, GLANCE_ROWS, GLANCE_GROUPS, GLANCE_MIXED, GLANCE_OWN } from '../src/studio/glance';
import { PALETTES, inUse } from '../src/studio/palettes';
import { STARTER, normalize } from '../src/studio/data';

const fresh = () => normalize(JSON.parse(JSON.stringify(STARTER)));

describe('Site at a glance (glance.js)', () => {
  it('lists every row once, in its group, with the current value among the options', () => {
    const cfg = fresh(), rows = glanceRows(cfg);
    expect(rows.length).toBe(GLANCE_ROWS.length);
    expect(new Set(rows.map((r) => r.id)).size).toBe(rows.length);
    rows.forEach((r: { id: string; group: string; tab: string; value: string; options: string[][] }) => {
      expect(GLANCE_GROUPS).toContain(r.group);
      expect(r.options.some((o: string[]) => o[0] === r.value), r.id).toBe(true);
      expect(r.tab, r.id).toBeTruthy();
    });
  });

  it('writes the same keys as the Design tabs', () => {
    const cfg = fresh();
    expect(setGlance(cfg, 'cardLook', 'glass')).toBe(true);
    expect(cfg.motion.deco.cardLook).toBe('glass');
    setGlance(cfg, 'btnLook', 'print'); expect(cfg.motion.deco.btnLook).toBe('print');
    setGlance(cfg, 'cardDesc', 'hide'); expect(cfg.motion.deco.cardDesc).toBe('hide');
    setGlance(cfg, 'level', 'subtle'); expect(cfg.motion.level).toBe('subtle');
    setGlance(cfg, 'captions', 'hide'); expect(cfg.theme.captions).toBe('hide');
    setGlance(cfg, 'numbers', 'show'); expect(cfg.site.showNumbers).toBe(true);
    setGlance(cfg, 'scale', 'strong'); expect(cfg.theme.type.scale.preset).toBe('strong');
    setGlance(cfg, 'display', 'Inter'); expect(cfg.theme.display).toBe('Inter');
  });

  it('keeps the rest of a section background and sets both edges', () => {
    const cfg = fresh();
    cfg.theme.sections.backdrop = { kind: 'dots', color: '#ff0000', strength: 50 };
    setGlance(cfg, 'backdrop', 'grid');
    expect(cfg.theme.sections.backdrop.kind).toBe('grid');
    expect(cfg.theme.sections.backdrop.color).toBe('#ff0000');
    setGlance(cfg, 'edges', 'wave');
    expect([cfg.theme.sections.edgeTop, cfg.theme.sections.edgeBottom]).toEqual(['wave', 'wave']);
    cfg.theme.sections.edgeBottom = 'curve';
    const row = glanceRows(cfg).find((r) => r.id === 'edges')!;
    expect(row.value).toBe(GLANCE_MIXED);
    expect(setGlance(cfg, 'edges', GLANCE_MIXED)).toBe(false);
  });

  it('puts a palette on the theme and knows it is in use', () => {
    const cfg = fresh(), p = PALETTES[2];
    expect(setGlance(cfg, 'palette', p.id)).toBe(true);
    expect(inUse(cfg.theme, p)).toBe(true);
    expect(glanceRows(cfg).find((r) => r.id === 'palette')!.value).toBe(p.id);
    cfg.theme.accent = '#123456';
    expect(glanceRows(cfg).find((r) => r.id === 'palette')!.value).toBe(GLANCE_OWN);
    expect(setGlance(cfg, 'palette', GLANCE_OWN)).toBe(false);
  });

  it('shows a value the list does not know as "Now: …" instead of dropping it', () => {
    const cfg = fresh();
    cfg.motion.deco.cardLook = 'something-old';
    const row = glanceRows(cfg).find((r) => r.id === 'cardLook')!;
    expect(row.options[0]).toEqual(['something-old', 'Now: something-old']);
  });
});
