import { describe, it, expect } from 'vitest';
import { makeStyles, cleanStyle, wearStyle, applyLook, keepStyle, myStyles, styleDrawing } from '../src/studio/davincistyle';
import { clearPageTheme, applyPageTheme, restore, themeWords } from '../src/studio/pagethemes';
import { contrast } from '../src/studio/palettes';
import { toneVars } from '../src/studio/quickbg';

const cfg: any = { theme: { ink: '#002a52', panel: '#06386a', accent: '#ffd23f', fg: '#e6f0fa', heading: '#ffffff', light: { ink: '#ffffff', panel: '#f4f8fd', accent: '#9a5f00', heading: '#00508f', fg: '#14213d' } } };
const page = (): any => ({ id: 'p', title: 'P', sections: [{ id: 'a', type: 'hero' }, { id: 'b', type: 'cards' }, { id: 'c', type: 'features' }, { id: 'd', type: 'cta', style: { custom: true, bg: '#123456' } }, { id: 'e', type: 'faq', edgeBottom: 'cmyk', headStyle: 'none' }, { id: 'f', type: 'pressCards' }] });

describe('Da Vinci page styles', () => {
  it('makes three different styles', () => { for (let s = 0; s < 40; s++) { const l = makeStyles(); expect(l).toHaveLength(3); expect(new Set(l.map((x: any) => x.name)).size).toBe(3); } });
  it('dresses the page without changing its saved sections, and words stay readable', () => {
    for (let s = 0; s < 40; s++) makeStyles().forEach((e: any) => {
      const p = page(), before = JSON.stringify(p.sections); wearStyle(p, { ...e, id: 'x' });
      const out: any = applyLook(cfg, p); expect(JSON.stringify(p.sections)).toBe(before);
      expect(out.sections[0]).toBe(p.sections[0]); expect(out.sections[5]).toBe(p.sections[5]);
      expect(out.sections[1].style.bg).toMatch(/^#/); expect(out.sections[3].style.bg).toBe('#123456'); expect(out.sections[4].edgeBottom).toBe('cmyk');
      const v = toneVars(cfg.theme, out.sections[2].style.bg).vars; expect(contrast(v['--fg'], v['--ink'])).toBeGreaterThanOrEqual(4.5);
    });
  });
  it('can be undone, taken off and replaced', () => {
    const p = page(), was = JSON.stringify(p), e = { id: 'x', ...makeStyles()[0] }, snap = wearStyle(p, e);
    expect(themeWords(p)).toBe(e.name + ' (made by Da Vinci)'); restore(p, snap); expect(JSON.stringify(p)).toBe(was);
    wearStyle(p, e); clearPageTheme(p); expect(p.look).toBeUndefined(); expect(applyLook(cfg, p)).toBe(p);
    wearStyle(p, e); applyPageTheme(p, 'calm'); expect(p.look).toBeUndefined(); expect(p.pageTheme).toBe('calm');
  });
  it('refuses unknown values and keeps styles once', () => {
    expect(cleanStyle({ grounds: ['red'] })).toBeNull(); const s: any = cleanStyle({ grounds: ['paper'], card: 'x', backdrop: 'nope' }); expect([s.card, s.backdrop.kind]).toEqual(['', 'none']);
    const c: any = {}, e = { name: 'N', style: s }; expect(keepStyle(c, e, () => 'y1')).toBe(keepStyle(c, e, () => 'y2')); expect(myStyles(c)).toHaveLength(1); expect(styleDrawing(s, cfg.theme)).toContain('<svg');
  });
});
