import { describe, expect, it } from 'vitest';
import { biggest, helpOf, kindOf, lookOf, parseSize, pilesFor, roleOf, sampleOf, stuffOf, valueOf, viewFor } from '../src/studio/printvisual.js';
import { STANDARD, shownProducts } from '../src/studio/printforms.js';
import { TEMPLATES } from '../src/studio/blocks.js';
import { choiceArt } from '../src/studio/printicons.js';

const by = (id: string): any => STANDARD().find((p: any) => p.id === id);

describe('print in 3D: what the answers look like', () => {
  it('every standard product can be drawn, as the right object', () => {
    const kinds = Object.fromEntries(STANDARD().map((p: any) => [p.id.slice(3), kindOf(p)]));
    expect(kinds).toMatchObject({ booklets: 'booklet', brochures: 'fold', cards: 'card', folders: 'folder', envelopes: 'envelope', stickers: 'sticker', posters: 'sign', large: 'sign', flyers: 'card', letterheads: 'card' });
    expect(kindOf({ ...by('pf-booklets'), v3: { kind: 'off' } })).toBe(''); expect(kindOf({ ...by('pf-booklets'), v3: { kind: 'card' } })).toBe('card');
  });
  it('every choice of a standard product has a look, except sizes and pages it reads', () => {
    STANDARD().forEach((p: any) => p.groups.forEach((g: any) => { const r = roleOf(g); if (r) g.options.forEach((o: any) => expect([p.id, g.id, o.id, !!valueOf(r, o)]).toEqual([p.id, g.id, o.id, true])); }));
  });
  it('reads sizes in both languages and units', () => {
    expect(parseSize('A4 (21 × 29.7 cm)')).toEqual({ w: 21, h: 29.7 }); expect(parseSize('9 x 5 سم')).toEqual({ w: 9, h: 5 }); expect(parseSize('3 × 2 m')).toEqual({ w: 300, h: 200 }); expect(parseSize('90 × 50 mm')).toEqual({ w: 9, h: 5 }); expect(parseSize('A5')).toEqual({ w: 14.8, h: 21 }); expect(parseSize('Other')).toBeNull();
  });
  it('follows the answers, and shows a first choice before there is one', () => {
    const p = by('pf-booklets'), empty: any = lookOf(p, { picks: {} }); expect(empty.w).toBeGreaterThan(0); expect(empty.bind).toBeTruthy(); expect(empty.finish).toEqual([]);
    const g = p.groups.find((x: any) => roleOf(x) === 'bind'), o = g.options[g.options.length - 1]; expect((lookOf(p, { picks: { [g.id]: [o.id] } }) as any).bind).toBe(valueOf('bind', o));
    expect((lookOf(p, { picks: {}, other: '1,500 copies' }) as any).qty).toBe(1500); expect((biggest(p) as any).w).toBeGreaterThan(0);
  });
  it('an editor can say what a choice looks like and what it says', () => {
    expect(valueOf('paper', { label: 'House special', shows: 'kraft' })).toBe('kraft'); expect(valueOf('paper', { label: 'Kraft', shows: 'none' })).toBe('');
    expect(helpOf('paper', { label: 'Kraft', help: { en: 'Ours', ar: '' } })).toEqual({ en: 'Ours', ar: '' }); expect((helpOf('paper', { label: 'Kraft' }) as any).ar).toBeTruthy();
  });
  it('piles never pass 30 and hold the whole quantity', () => {
    const L: any = lookOf(by('pf-cards'), { picks: {} }); [1, 50, 1000, 100000].forEach((n) => { const P = pilesFor(L, n); expect(P.piles).toBeLessThanOrEqual(30); expect(P.each * (P.piles - 1) + P.last).toBe(n); expect(P.cols).toBeLessThanOrEqual(P.piles); });
  });
  it('samples: by the drawn sheet, by name, or nothing', () => {
    expect(sampleOf({ paper: 'foil' })).toMatchObject({ paper: 'matte', finish: ['foil'] }); expect(sampleOf({ title: 'Kraft paper' })).toMatchObject({ paper: 'kraft', finish: [] }); expect(sampleOf({ title: 'Wood' })).toBeNull();
    expect(stuffOf('matte', ['glam']).shine).toBeGreaterThan(stuffOf('matte').shine); expect(viewFor('card', 'paper').near).toBeGreaterThan(0); expect(choiceArt('paper', 'kraft')).toContain('pi-kraft');
  });
});
describe('print in 3D: ready sections', () => {
  const made = (id: string): any => (TEMPLATES as any[]).find((t) => t.id === id).make();
  it('3D ones say so, flat ones stay flat, each names a real product', () => {
    const list = (TEMPLATES as any[]).filter((t) => /3d/.test(t.id) && ['printForms', 'paperSizes', 'materials'].includes(t.type)); expect(list.length).toBe(13);
    list.forEach((t) => { const s = t.make(); expect(s.look).toBe('3d'); expect(s.title.ar).toBeTruthy(); if (s.product) expect(by(s.product)).toBeTruthy(); if (t.type === 'materials') s.items.forEach((it: any) => expect(sampleOf(it)).toBeTruthy()); });
    ['print-forms', 'paper-sizes', 'paper-types', 'materials-soft'].forEach((id) => expect(made(id).look).toBe(''));
  });
  it('a product that is not on the site yet shows as the standard one; a hidden one stays hidden', () => {
    expect(shownProducts({ shop: { print: { products: [] } } }, 'pf-large').map((p: any) => p.id)).toEqual(['pf-large']); expect(shownProducts({ shop: { print: { products: [{ ...by('pf-large'), hidden: true }] } } }, 'pf-large')).toEqual([]); expect(shownProducts({ shop: { print: { products: [] } } })).toEqual([]);
  });
});
