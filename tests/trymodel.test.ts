import { describe, expect, it } from 'vitest';
import { FAMILIES, TRY_PAGE, locate, tryCopy, tryScene, tryValue } from '../src/studio/trymodel';
import { OPT, normalize } from '../src/studio/data';
import { previewHtml, registerLists, kindOf } from '../src/studio/typepick';
import { applyPageTheme, PAGE_THEMES } from '../src/studio/pagethemes';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const cards = (id: string, extra: Any = {}) => ({ id, type: 'cards', title: 'Cards ' + id, items: [1, 2, 3, 4].map((n) => ({ title: 'Card ' + n, text: 't' })), ...extra });
const site = (): Any => {
  const c: Any = normalize(null);
  c.pages = [
    { id: 'other', title: 'Other', sections: [cards('o1')] },
    { id: 'home', title: 'Home', deco: { cardRound: 'pill' }, sections: [{ id: 'h0', type: 'hero', title: 'Hi' }, cards('h1', { cardLook: 'print', style: { custom: true, bg: '#ff0000' } }), { id: 'h2', type: 'about', title: 'About', text: 'x' }] },
  ];
  c.modals = [{ id: 'm1', title: 'Pop', sections: [cards('ms1')] }];
  c.blocks = [{ id: 'b1', name: 'Block', section: cards('bs') }];
  c.site.homePage = 'home'; return c;
};
const page = (r: Any) => r.cfg.pages.find((p: Any) => p.id === TRY_PAGE);

describe('try before you pick', () => {
  it('finds where a setting lives', () => {
    const c = site();
    expect(locate(c, c.pages[1].sections[1])).toEqual({ level: 'section', page: 'home', sec: 'h1' });
    expect(locate(c, c.pages[1].sections[1].style)).toEqual({ level: 'section', page: 'home', sec: 'h1' });
    expect(locate(c, c.pages[1].deco)).toEqual({ level: 'page', page: 'home' });
    expect(locate(c, c.modals[0].sections[0])).toEqual({ level: 'section', modal: 'm1', sec: 'ms1' });
    expect(locate(c, c.blocks[0].section)).toEqual({ level: 'block', block: 'b1' });
    expect(locate(c, c.motion.deco)).toEqual({ level: 'site' });
    expect(locate(c, { cardLook: '' }).level).toBe('none');
  });
  it('never changes the draft, also when the change fails', () => {
    const c = site(), before = JSON.stringify(c);
    const copy = tryValue(c, c.motion.deco, 'cardLook', 'glass');
    expect(copy.motion.deco.cardLook).toBe('glass');
    tryScene(copy, { level: 'site' }, 'cards');
    expect(tryValue(c, c.pages[0], 'rhythm', 'calm').pages[0].rhythm).toBe('calm');
    expect('rhythm' in c.pages[0]).toBe(false);
    const was = c.site.brand;
    expect(() => tryCopy(c, () => { c.site.brand = 'x'; throw new Error('no'); }, () => { c.site.brand = was; })).toThrow();
    expect(JSON.stringify(c)).toBe(before);
  });
  it('a site choice shows on a home page section without its own look', () => {
    const c = site(), r = tryScene(tryValue(c, c.motion.deco, 'cardLook', 'glass'), { level: 'site' }, 'cards'), p = page(r), s = p.sections[0];
    expect(words(s.title)).toContain('h1'); expect(s.cardLook).toBeUndefined(); expect(s.style).toBeUndefined(); expect(s.items).toHaveLength(3); expect(p.deco).toBeUndefined();
  });
  it('a section choice shows that section with its page around it', () => {
    const c = site(), sec = c.pages[1].sections[1], r = tryScene(tryValue(c, sec, 'cardLook', 'line'), locate(c, sec), 'cards'), p = page(r);
    expect(p.sections.map((s: Any) => s.id)).toEqual(['h1']); expect(p.sections[0].cardLook).toBe('line'); expect(p.sections[0].items).toHaveLength(4); expect(p.deco.cardRound).toBe('pill');
    expect(page(tryScene(tryValue(c, sec, 'edgeTop', 'wave'), locate(c, sec), 'edges')).sections.map((s: Any) => s.id)).toEqual(['h0', 'h1', 'h2']);
  });
  it('a page theme carries onto the preview page', () => {
    const c = site(), t = PAGE_THEMES[0]; applyPageTheme(c.pages[1], t.id);
    const p = page(tryScene(c, { level: 'page', page: 'home' }, 'page'));
    expect(p.pageTheme).toBe(t.id); expect(p.backdrop).toEqual(c.pages[1].backdrop); expect(p.sections.some((s: Any) => s.type === 'hero')).toBe(false);
  });
  it('falls back to the samples on an empty site, and shows every family', () => {
    for (const f of [...new Set(Object.values(FAMILIES)), 'look', 'backdrop']) {
      const c = site(); c.pages = []; c.modals = [];
      const p = page(tryScene(c, { level: 'site' }, f as string)); expect(p.sections.length, f as string).toBeGreaterThan(0); expect(p.motionLevel).toBe(/over$/i.test(f as string) ? 'subtle' : 'static');
    }
  });
  it('a block and the light mode', () => {
    const c = site(), r = tryScene(c, { level: 'block', block: 'b1' }, 'cards', { mode: 'light' });
    expect(page(r).sections[0].blockId).toBe('b1'); expect(r.cfg.colorMode).toMatchObject({ toggle: false, default: 'light' });
  });
  it('draws every card and button choice', () => {
    registerLists(OPT as Any);
    for (const k of ['cardLook', 'cardRound', 'cardSpace', 'cardSpacePhone', 'cardDesc', 'btnLook']) {
      expect(kindOf((OPT as Any)[k])).toBe(k);
      for (const [v] of (OPT as Any)[k]) expect(previewHtml(k, v), k + ': ' + v).toContain('tk');
    }
    expect(previewHtml('cardLook', '', 'Site default (Frosted glass)')).toContain('GLOBAL');
  });
});
const words = (v: Any) => (v && typeof v === 'object' ? v.en : v) || '';
