import { describe, it, expect } from 'vitest';
import { cleanBg, canSectionBg, canCardBg, photoCards, canItemBg, cardBgFor, wordsOn, sectionWordsOn, toneVars, withoutOwn, setSectionColour, clearSectionColour, sectionColour, bgStore, bgSummary, clearAllBg, DARK_SHADE } from '../src/studio/quickbg.js';
import { contrast, PALETTES, applyPalette } from '../src/studio/palettes.js';
import { STARTER, mediaSlots, mediaUsage } from '../src/studio/data.js';
import { copyLook, pasteLook } from '../src/studio/pagetools.js';
import { cardAt } from '../src/studio/embedtools.js';

const theme: any = { ink: '#040915', panel: '#0b1630', fg: '#eef2fa', accent: '#ffc93c', type: {}, light: { ink: '#f4f6fb', panel: '#ffffff', fg: '#0b1630', accent: '#0072bc' } };

describe('Background box: rules', () => {
  it('cleans values and drops empty ones', () => {
    expect(cleanBg({})).toBeNull(); expect(cleanBg({ color: 'red' })).toBeNull();
    expect(cleanBg({ color: '#ff0000', shade: 9, blur: -3 })).toMatchObject({ color: '#ff0000', shade: 0.95, blur: 0, tone: 'auto' });
    expect(cleanBg({ media: 'm1' })).toMatchObject({ media: 'm1', shade: 0.5, shadeColor: DARK_SHADE });
  });
  it('is offered where there is a background to set', () => {
    expect(canSectionBg({ type: 'cards' })).toBe(true); expect(canSectionBg({ type: 'heroCarousel' })).toBe(false);
    expect(canCardBg({ type: 'services' })).toBe(true); expect(canCardBg({ type: 'about' })).toBe(false);
    expect(canCardBg({ type: 'services', layout: 'numbers' })).toBe(false); expect(photoCards({ type: 'services', layout: 'mosaic' })).toBe(true); expect(photoCards({ type: 'cards', style: 'plain' })).toBe(false);
    const it1 = {}; expect(canItemBg({ type: 'cards', items: [it1] }, it1)).toBe(true); expect(canItemBg({ type: 'cards', items: [it1] }, {})).toBe(false);
  });
  it('one card wins over all cards', () => {
    const sec: any = { type: 'services', cardBg: { color: '#111111' }, cardOwn: { print: { color: '#222222' } } };
    expect(cardBgFor(sec, { item: { cardBg: { color: '#333333' } } })!.color).toBe('#333333');
    expect(cardBgFor(sec, { svc: 'print' })!.color).toBe('#222222');
    expect(cardBgFor(sec, { svc: 'other' })!.color).toBe('#111111');
  });
  it('keeps words readable on any colour, with every palette', () => {
    const solid = (v: string) => { const m = /^rgba\((\d+),(\d+),(\d+)/.exec(v); return m ? '#' + m.slice(1).map((n) => (+n).toString(16).padStart(2, '0')).join('') : v; };
    PALETTES.forEach((p: any) => { const t: any = JSON.parse(JSON.stringify(theme)); applyPalette(t, p);
      ['#000000', '#ffffff', '#ffc93c', '#0072bc', '#808080', '#e5484d', '#1f7a4d', '#f4f6fb'].forEach((bg) => {
        const { vars } = toneVars(t, bg);
        expect(contrast(vars['--fg'], bg), p.id + bg).toBeGreaterThanOrEqual(4.5);
        expect(contrast(vars['--heading'], bg), p.id + bg).toBeGreaterThanOrEqual(4.5);
        expect(contrast(vars['--accent'], bg), p.id + bg).toBeGreaterThanOrEqual(3);
        expect(contrast(vars['--fg'], vars['--panel']), 'cards ' + p.id + bg).toBeGreaterThanOrEqual(3);
        expect(contrast(solid(vars['--text-c']), bg), p.id + bg).toBeGreaterThanOrEqual(4.5);
      }); });
  });
  it('knows what words sit on, and leaves them alone when asked', () => {
    expect(wordsOn({ color: '#ffffff' })).toBe('#ffffff'); expect(wordsOn({ color: '#ffffff', tone: 'off' })).toBe('');
    expect(wordsOn({ color: '#ffffff', media: 'm', shade: .5 })).toBe(DARK_SHADE);
    expect(sectionWordsOn({ style: { custom: true, bg: '#ffffff', bgAlpha: 1 } })).toBe(''); // colours set before this box: as they were
    expect(sectionWordsOn({ style: { custom: true, bg: '#ffffff', bgAlpha: .3, tone: 'auto' } })).toBe('');
    expect(sectionWordsOn({ style: { custom: true, bg: '#ffffff', tone: 'auto' } })).toBe('#ffffff');
  });
  it('a colour the section sets itself wins', () => {
    const v = withoutOwn(toneVars(theme, '#ffffff').vars, { style: { custom: true, title: '#ff0000' }, headIconColor: '#00ff00' });
    expect(v['--heading']).toBeUndefined(); expect(v['--icon-c']).toBeUndefined(); expect(v['--fg']).toBeTruthy();
  });
});

describe('Background box: changing it', () => {
  it('sets and clears a section colour without losing its Style word or other own settings', () => {
    const s: any = { type: 'cards', style: 'overlay' };
    setSectionColour(s, '#ffc93c'); expect(s.style).toMatchObject({ kind: 'overlay', custom: true, bg: '#ffc93c', bgAlpha: 1, tone: 'auto' });
    clearSectionColour(s); expect(s.style).toEqual({ kind: 'overlay', custom: false }); expect(sectionColour(s)).toBe('');
    const own: any = { type: 'cards', style: { custom: true, titleSize: 1.4 } };
    setSectionColour(own, '#ffffff'); clearSectionColour(own); expect(own.style).toEqual({ custom: true, titleSize: 1.4 });
    const old: any = { type: 'cards', style: { custom: false, title: '#ff0000' } };
    setSectionColour(old, '#ffffff'); expect(old.style.title).toBeUndefined(); // an unused old Look does not come back
  });
  it('stores all cards, one card and one service card, and drops empty ones', () => {
    const it1: any = { title: 'A' }, s: any = { type: 'cards', items: [it1] };
    bgStore(s).write({ color: '#111111' }); bgStore(s, { item: it1 }).write({ media: 'm1' }); bgStore(s, { svc: 'print' }).write({ color: '#222222' }); bgStore(s, { pic: true }).write({ media: 'm2' });
    expect([s.cardBg.color, it1.cardBg.media, s.cardOwn.print.color, s.bgPic.media]).toEqual(['#111111', 'm1', '#222222', 'm2']);
    expect(bgSummary(s).words).toBe('own picture, cards: own colour, 2 cards of their own');
    bgStore(s, { svc: 'print' }).write({ color: '' }); expect(s.cardOwn).toBeUndefined();
    clearAllBg(s); expect(s).toEqual({ type: 'cards', items: [{ title: 'A' }] }); expect(bgSummary(s).words).toBe('same as the site');
  });
  it('its pictures are known to the Library, and Copy look carries the background', () => {
    const cfg: any = JSON.parse(JSON.stringify(STARTER)), id = cfg.media[0].id;
    cfg.pages = [{ id: 'p', title: 'P', sections: [{ id: 's', type: 'cards', bgPic: { media: 'gone' }, cardBg: { media: id }, items: [] }] }];
    expect(mediaSlots(cfg).some((x: any) => x.obj === cfg.pages[0].sections[0].bgPic && x.state === 'missing')).toBe(true);
    expect(mediaUsage(cfg).get(id).join()).toContain('behind the cards');
    const b: any = { type: 'cards' }; pasteLook(b, copyLook(cfg.pages[0].sections[0])); expect(b.cardBg.media).toBe(id);
  });
  it('a tap finds the card', () => {
    const el = { closest: () => ({ dataset: { carditem: '2' } }) };
    expect(cardAt(el)).toEqual({ card: 2, cardSvc: '' }); expect(cardAt({ closest: () => null })).toEqual({ card: -1, cardSvc: '' });
  });
});
