import { describe, it, expect } from 'vitest';
import { ownLook, lookStatus, makeDefault, resetLook, customPlaces, resetAll, itemsWithOwnLook, getPath } from '../src/studio/sitestyle.js';

const make = (): any => ({
  theme: { heading: '', accent: '#ffc93c', iconColor: '', type: { headingSize: 1, subColor: '' }, sections: { pad: 1, bg: '', bgAlpha: 0, bgfx: { type: 'none' } }, modals: { width: 980 }, header: {}, slide: {} },
  motion: { deco: { headStyle: 'none', iconSize: 0.9 }, sectionFx: { in: 'none' }, imageFx: {} },
  pages: [
    { id: 'home', title: { en: 'Home' }, text: { custom: true, heading: '#ff0000', subSize: '' }, header: { custom: false, bg: '#000000' }, sections: [
      { id: 's1', type: 'division', title: { en: 'Services' }, headIconColor: '#00ff00', headIconPos: 'above', headStyle: 'glow', itemTitleSize: 1.3,
        style: { custom: true, title: '#123456', titleSize: '1.4', bgAlpha: 0.5 }, anim: { in: 'fade', out: '' }, bgfx: { type: 'grid', color: '#fff' },
        items: [{ title: 'A', headIconColor: '#abcdef', headIconSize: 2 }, { title: 'B' }] },
      { id: 's2', type: 'text', style: { custom: false, title: '#999999' }, headIn: '', cardHover: 'default' },
      { id: 'hc', type: 'heroCarousel', look: { custom: true, title: '#eeeeee', overlay: { mode: 'default' } }, slides: [{ look: { custom: true } }, { look: { custom: false } }] },
      { id: 'b1', type: 'block', blockId: 'x', style: { custom: true, title: '#111111' } },
    ] },
    { id: 'plain', title: { en: 'Plain' }, sections: [{ id: 's3', type: 'text' }] },
  ],
  modals: [{ id: 'm1', name: 'Agency', look: { custom: true, width: 700, corners: 'false', bg: '' , bgAlpha: 0.2 }, anim: { open: 'fade', close: '' }, sections: [] }],
});

describe('ownLook', () => {
  it('lists a section\'s own settings with the Design setting each replaces', () => {
    const cfg = make(), s = cfg.pages[0].sections[0];
    const rows = ownLook(cfg, { kind: 'section', sec: s });
    const ids = rows.map((r) => r.id);
    expect(ids).toEqual(expect.arrayContaining(['style.title', 'style.titleSize', 'headIconColor', 'headIconPos', 'headStyle', 'itemTitleSize', 'anim.in', 'bgfx']));
    expect(ids).not.toContain('style.bgAlpha'); // no own background colour, so its strength means nothing
    expect(ids).not.toContain('anim.out');
    expect(rows.find((r) => r.id === 'style.title')!.global).toBe('theme.heading');
    expect(rows.find((r) => r.id === 'headIconPos')!.global).toBe('motion.deco.iconPos');
  });
  it('ignores values kept under a look that is switched to Use global', () => {
    const cfg = make();
    expect(ownLook(cfg, { kind: 'section', sec: cfg.pages[0].sections[1] })).toEqual([]);
    expect(ownLook(cfg, { kind: 'page', page: cfg.pages[0] }).map((r) => r.id)).toEqual(['text.heading']);
  });
  it('marks values that already match Design', () => {
    const cfg = make(); cfg.theme.heading = '#123456';
    const r = ownLook(cfg, { kind: 'section', sec: cfg.pages[0].sections[0] }).find((x) => x.id === 'style.title')!;
    expect(r.same).toBe(true);
  });
  it('covers modals and items', () => {
    const cfg = make();
    expect(ownLook(cfg, { kind: 'modal', modal: cfg.modals[0] }).map((r) => r.id)).toEqual(['look.width', 'look.corners', 'anim.open']);
    const it = cfg.pages[0].sections[0].items[0];
    expect(ownLook(cfg, { kind: 'item', sec: cfg.pages[0].sections[0], item: it }).map((r) => r.global)).toEqual(['motion.deco.itemIconColor', 'motion.deco.itemIconSize']);
  });
});

describe('lookStatus', () => {
  it('says Custom with what it covers, or Site style', () => {
    const cfg = make();
    const st = lookStatus(cfg, { kind: 'section', sec: cfg.pages[0].sections[0] });
    expect(st.custom).toBe(true);
    expect(st.items).toBe(1);
    expect(st.words).toEqual(expect.arrayContaining(['colours', 'icons', 'heading style', 'animation', 'background effect', '1 item']));
    expect(lookStatus(cfg, { kind: 'section', sec: cfg.pages[0].sections[1] }).custom).toBe(false);
    expect(lookStatus(cfg, { kind: 'page', page: cfg.pages[1] }).custom).toBe(false);
  });
  it('counts a page\'s sections with their own look (not linked blocks)', () => {
    const cfg = make();
    const st = lookStatus(cfg, { kind: 'page', page: cfg.pages[0] });
    expect(st.sections).toBe(2); // s1 and the carousel
    expect(st.own).toBe(1);
  });
  it('counts carousel slides with their own look', () => {
    const cfg = make();
    expect(lookStatus(cfg, { kind: 'section', sec: cfg.pages[0].sections[2] }).slides).toBe(1);
  });
});

describe('makeDefault', () => {
  it('copies the picked settings into Design and the place follows Design again', () => {
    const cfg = make(), s = cfg.pages[0].sections[0];
    const r = makeDefault(cfg, { kind: 'section', sec: s }, ['style.title', 'style.titleSize', 'headIconPos', 'bgfx']);
    expect(r.changed).toBe(4);
    expect(cfg.theme.heading).toBe('#123456');
    expect(cfg.theme.type.headingSize).toBe(1.4); // text from a box becomes a number
    expect(cfg.motion.deco.iconPos).toBe('above');
    expect(cfg.theme.sections.bgfx).toEqual({ type: 'grid', color: '#fff' });
    expect(s.style.title).toBeUndefined();
    expect(s.style.custom).toBe(false); // nothing of its own left in the look
    expect(s.headIconPos).toBeUndefined();
    expect(s.headStyle).toBe('glow'); // not picked: kept
  });
  it('turns "true"/"false" choices into switches', () => {
    const cfg = make();
    makeDefault(cfg, { kind: 'modal', modal: cfg.modals[0] });
    expect(cfg.theme.modals.corners).toBe(false);
    expect(cfg.theme.modals.width).toBe(700);
    expect(cfg.motion.modalOpen).toBe('fade');
    expect(lookStatus(cfg, { kind: 'modal', modal: cfg.modals[0] }).custom).toBe(false);
  });
  it('an item\'s icon colour becomes the colour of every item icon', () => {
    const cfg = make(), sec = cfg.pages[0].sections[0], it = sec.items[0];
    makeDefault(cfg, { kind: 'item', sec, item: it });
    expect(cfg.motion.deco.itemIconColor).toBe('#abcdef');
    expect(it.headIconColor).toBeUndefined();
    expect(itemsWithOwnLook(sec)).toEqual([]);
  });
  it('keeps the Custom switch on while other own values remain', () => {
    const cfg = make(), s = cfg.pages[0].sections[0];
    makeDefault(cfg, { kind: 'section', sec: s }, ['style.title']);
    expect(s.style.custom).toBe(true);
    expect(getPath(cfg, 'theme.heading')).toBe('#123456');
  });
});

describe('resetLook', () => {
  it('clears every own look on a section, its items and its slides; words stay', () => {
    const cfg = make(), s = cfg.pages[0].sections[0];
    const n = resetLook(cfg, { kind: 'section', sec: s });
    expect(n).toBeGreaterThan(5);
    expect(lookStatus(cfg, { kind: 'section', sec: s }).custom).toBe(false);
    expect(s.title).toEqual({ en: 'Services' });
    expect(s.items[0].title).toBe('A');
    const hc = cfg.pages[0].sections[2];
    resetLook(cfg, { kind: 'section', sec: hc });
    expect(hc.look.custom).toBe(false);
    expect(hc.slides[0].look.custom).toBe(false);
  });
  it('a page reset clears the page and its sections, but not linked blocks', () => {
    const cfg = make(), p = cfg.pages[0];
    resetLook(cfg, { kind: 'page', page: p });
    expect(lookStatus(cfg, { kind: 'page', page: p }).custom).toBe(false);
    expect(p.text.custom).toBe(false);
    expect(p.sections[3].style.custom).toBe(true);
  });
  it('can leave the sections alone', () => {
    const cfg = make(), p = cfg.pages[0];
    resetLook(cfg, { kind: 'page', page: p }, { sections: false });
    expect(lookStatus(cfg, { kind: 'page', page: p }).sections).toBe(2);
  });
});

describe('customPlaces and resetAll', () => {
  it('lists and resets every place on the site', () => {
    const cfg = make();
    const list = customPlaces(cfg);
    expect(list.map((x) => x.kind)).toEqual(['page', 'section', 'section', 'modal']);
    expect(resetAll(cfg)).toBe(4);
    expect(customPlaces(cfg)).toEqual([]);
  });
});
