import { describe, it, expect } from 'vitest';
import { PAGE_KINDS, PAGE_GOALS, haveFor, haveTicks, suggestSections, moveRow, swapDesign, pageId, buildPlannedPage } from '../src/studio/pageplan.js';
import { TEMPLATES, sectionFromTemplate } from '../src/studio/blocks.js';

const ids = new Set(TEMPLATES.map((t: any) => t.id));
const allHave = { pictures: true, videos: true, pairs: true, logos: true, numbers: true, quotes: true, products: true, subs: true };
const cfg = () => ({
  categories: [{ id: 'signs', label: { en: 'Signage', ar: 'اللافتات' } }, { id: 'neon', label: { en: 'Neon', ar: 'نيون' }, parent: 'signs' }, { id: 'box', label: { en: 'Light boxes', ar: '' }, parent: 'signs' }],
  media: [
    ...[1, 2, 3, 4, 5].map((i) => ({ id: 'm' + i, kind: 'image', category: i < 3 ? 'neon' : 'signs' })),
    { id: 'b1', kind: 'image', category: 'neon', tags: ['before'] }, { id: 'a1', kind: 'image', category: 'neon', tags: ['After'] },
    { id: 'v1', kind: 'video', category: 'signs' }, { id: 'x', kind: 'image', category: 'other' },
  ],
  pages: [{ id: 'home', title: 'Home', sections: [{ type: 'stats', items: [{ value: 26 }] }, { type: 'quotes', items: [{ text: { en: 'Great', ar: '' } }], hidden: true }] }],
  products: [], motion: { deco: {} },
});

describe('plan a page with me', () => {
  it('every suggested design is a ready template', () => {
    for (const k of PAGE_KINDS) for (const g of PAGE_GOALS) for (const r of suggestSections({ kind: k.id, goal: g.id, have: allHave, length: 'full' })) {
      expect(ids.has(r.tid), r.tid).toBe(true);
      r.alts.forEach((a: string) => expect(ids.has(a), a).toBe(true));
    }
  });

  it('counts what the draft has for a category', () => {
    const h = haveFor(cfg() as any, 'signs');
    expect(h).toMatchObject({ pictures: 7, videos: 1, pairs: 1, numbers: 1, quotes: 0, subs: 2, products: 0 });
    expect(haveTicks(h)).toMatchObject({ pictures: true, videos: true, pairs: true, numbers: true, quotes: false, logos: false, subs: true });
    expect(haveFor(cfg() as any, '').pictures).toBe(0);
  });

  it('starts with the header, ends with the goal, fits the length', () => {
    const short = suggestSections({ kind: 'service', goal: 'whatsapp', have: allHave, length: 'short' });
    expect(short[0].id).toBe('hero');
    expect(short[short.length - 1]).toMatchObject({ id: 'action', tid: 'cta-whatsapp', on: true });
    expect(short.filter((r: any) => r.on)).toHaveLength(4);
    const full = suggestSections({ kind: 'service', goal: 'price', have: allHave, length: 'full' });
    expect(full.filter((r: any) => r.on).length).toBe(9);
  });

  it('never ticks what cannot be filled, and says why', () => {
    const rows = suggestSections({ kind: 'about', goal: 'brief', have: { pictures: true }, length: 'full' });
    const logos = rows.find((r: any) => r.id === 'logos');
    expect(logos).toMatchObject({ on: false, can: false });
    expect(logos.missing).toMatch(/client logos/);
    expect(rows.find((r: any) => r.id === 'numbers').on).toBe(false);
    expect(rows.find((r: any) => r.id === 'gallery').on).toBe(true);
  });

  it('wish list pages get the products', () => {
    const rows = suggestSections({ kind: 'campaign', goal: 'wishlist', have: {}, length: 'short' });
    expect(rows[1]).toMatchObject({ id: 'shop', on: true });
  });

  it('moves rows but keeps the header first, swaps designs', () => {
    const rows = suggestSections({ kind: 'guide', goal: 'read', have: {}, length: 'medium' });
    expect(moveRow(rows, 1, -1)[0].id).toBe('hero');
    expect(moveRow(rows, 2, -1)[1].id).toBe(rows[2].id);
    const i = rows.findIndex((r: any) => r.id === 'faq');
    const sw = swapDesign(rows, i, 'faq');
    expect(sw[i].tid).toBe('faq');
    expect(sw[i].alts).toContain('faq-2col');
    expect(swapDesign(rows, i, 'nope')[i].tid).toBe(rows[i].tid);
  });

  it('makes a unique address', () => {
    expect(pageId({ pages: [{ id: 'signage' }] }, { en: 'Signage', ar: '' })).toBe('signage-2');
    expect(pageId({ pages: [] }, { en: '', ar: 'اللافتات' })).toBe('new-page');
  });

  it('builds the page from the ticked rows, following the category', () => {
    const c: any = cfg();
    const rows = suggestSections({ kind: 'service', goal: 'price', have: haveTicks(haveFor(c, 'signs')), length: 'medium' });
    const page = buildPlannedPage(c, { rows, title: { en: 'Signage', ar: 'اللافتات' }, category: 'signs', kind: 'service' }, sectionFromTemplate);
    expect(c.pages).toContain(page);
    expect(page).toMatchObject({ id: 'signage', category: 'signs', nav: false });
    expect(page.sections.length).toBe(rows.filter((r: any) => r.on).length);
    expect(page.sections[0].title).toEqual({ en: 'Signage', ar: 'اللافتات' });
    const svc = page.sections.find((s: any) => s.type === 'services');
    expect(svc).toMatchObject({ source: 'tree', category: 'signs' });
    expect(page.sections[page.sections.length - 1].type).toBe('quote');
  });
});
