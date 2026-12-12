import { describe, expect, it } from 'vitest';
import { siteArabicPlan, boxPrint, batchContext, keepBefore, putBack, requestsLine } from '../src/studio/sitearabic';
import { siteTexts, languageGaps } from '../src/studio/langcheck';
import { applyBatch, batchRequest } from '../src/studio/translate';
import { SECTION_TYPES } from '../src/studio/data';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const site = (): Any => ({
  site: { languages: 'both', homePage: 'home', footer: { en: '© Dorma printing', ar: '' } },
  pages: [
    { id: 'home', nav: true, title: { en: 'Home', ar: 'الرئيسية' }, sections: [
      { id: 's1', type: 'hero', eyebrow: 'Since 2000', title: { en: 'We print', ar: 'نطبع' }, lede: 'Digital printing', button: { label: 'Get a quote', action: { type: 'modal', target: 'm1' } } },
      { id: 's2', type: 'hero', hidden: true, title: 'Hidden section' },
      { id: 'b1', type: 'block', blockId: 'blk' },
    ] },
    { id: 'about', nav: true, title: 'About', sections: [{ id: 'b2', type: 'block', blockId: 'blk' }] },
  ],
  modals: [{ id: 'm1', type: 1, title: { en: 'Quote', ar: 'عرض سعر' }, text: 'Tell us more', media: [] }],
  flows: [], posts: [], blocks: [{ id: 'blk', name: 'Call us', section: { id: 'bs', type: 'hero', title: 'Call us today' } }],
});

describe('Arabic for the whole site', () => {
  it('fill missing: only shown texts with English and no Arabic, linked blocks once', () => {
    const cfg = site();
    const p = siteArabicPlan(cfg, SECTION_TYPES);
    const en = p.todo.map((b: Any) => b.en);
    expect(en).toContain('Digital printing');
    expect(en).toContain('Tell us more');
    expect(en).toContain('About');
    expect(en).toContain('© Dorma printing');
    expect(en.filter((x: string) => x === 'Call us today')).toHaveLength(1);
    expect(en).not.toContain('Hidden section');
    expect(en).not.toContain('We print');
    expect(p.kept.map((b: Any) => b.en)).toContain('We print');
    expect(p.parts.length).toBe(1);
    // the same count as Language check's "No Arabic yet"
    expect(p.todo.length).toBe(languageGaps(cfg, SECTION_TYPES).rows.filter((r: Any) => r.need === 'ar' && /[A-Za-z]{2,}/.test(r.text)).length);
  });
  it('hidden parts on request; update all includes Arabic already there', () => {
    const cfg = site();
    expect(siteArabicPlan(cfg, SECTION_TYPES, { hidden: true }).todo.map((b: Any) => b.en)).toContain('Hidden section');
    const all = siteArabicPlan(cfg, SECTION_TYPES, { overwrite: true });
    expect(all.todo.map((b: Any) => b.en)).toEqual(expect.arrayContaining(['We print', 'Quote', 'Home', 'Digital printing']));
    expect(all.kept).toHaveLength(0);
  });
  it('resume leaves out boxes already done', () => {
    const cfg = site();
    const all = siteArabicPlan(cfg, SECTION_TYPES, { overwrite: true });
    const done = all.todo.slice(0, 3).map(boxPrint);
    const left = siteArabicPlan(cfg, SECTION_TYPES, { overwrite: true, done });
    expect(left.todo.length).toBe(all.todo.length - 3);
    expect(left.skipped).toBe(3);
  });
  it('writes Arabic in and Undo puts back only those boxes', () => {
    const cfg = site();
    const p = siteArabicPlan(cfg, SECTION_TYPES);
    const before: Any[] = [];
    keepBefore(p.parts[0], before);
    const { keeps } = batchRequest(p.parts[0], { context: batchContext(p.parts[0]) });
    const items: Record<string, string> = {};
    p.parts[0].forEach((b: Any) => { items[b.id] = 'نص عربي'; });
    applyBatch(p.parts[0], items, keeps);
    expect(cfg.pages[0].sections[0].lede).toEqual({ en: 'Digital printing', ar: 'نص عربي' });
    expect(cfg.blocks[0].section.title).toEqual({ en: 'Call us today', ar: 'نص عربي' });
    expect(siteArabicPlan(cfg, SECTION_TYPES).todo).toHaveLength(0);
    putBack(before);
    expect(cfg.pages[0].sections[0].lede).toBe('Digital printing');
    expect(cfg.pages[0].sections[0].title).toEqual({ en: 'We print', ar: 'نطبع' });
    expect(cfg.blocks[0].section.title).toBe('Call us today');
  });
  it('context and request words', () => {
    expect(batchContext([{ top: 'Page: Home' }, { top: 'Page: Home' }, { top: 'Modal: Quote' }])).toBe('Website. Parts: Page: Home; Modal: Quote');
    expect(requestsLine(3, { used: 10, limit: 150 })).toMatch(/^This takes 3 AI requests \(140 of 150 left today\)/);
    expect(requestsLine(30, { used: 140, limit: 150 })).toMatch(/run out/);
    expect(requestsLine(1, null)).toMatch(/^This takes 1 AI request\./);
  });
  it('siteTexts lists every box once', () => {
    const rows = siteTexts(site(), SECTION_TYPES);
    expect(rows.filter((r: Any) => r.en === 'Call us today')).toHaveLength(1);
  });
});
