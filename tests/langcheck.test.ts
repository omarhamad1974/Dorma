import { describe, expect, it } from 'vitest';
import { languageGaps, missingLang, groupGaps, gapCounts, fillGap, previewMarks } from '../src/studio/langcheck';
import { SECTION_TYPES } from '../src/studio/data';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const site = (over: Any = {}): Any => ({
  site: { languages: 'both', homePage: 'home', footer: { en: '© Dorma', ar: '' } },
  pages: [
    { id: 'home', nav: true, title: { en: 'Home', ar: 'الرئيسية' }, sections: [
      { id: 's1', type: 'hero', eyebrow: 'Since 2000', title: { en: 'We print', ar: 'نطبع' }, lede: { en: '', ar: 'طباعة رقمية' }, button: { label: 'Get a quote', action: { type: 'modal', target: 'm1' } } },
      { id: 's2', type: 'hero', hidden: true, title: 'Hidden section' },
      { id: 's3', type: 'hero', hideTitle: true, title: 'Title hidden by the part switch', lede: { en: 'Both', ar: 'كلاهما' } },
      { id: 's4', type: 'accordion', items: [{ title: 'Booths', text: { en: 'We build booths.', ar: 'نبني الأجنحة' } }, { hidden: true, title: 'Gone' }] },
    ] },
    { id: 'old', nav: false, title: 'Old page', sections: [] },
  ],
  modals: [
    { id: 'm1', type: 1, title: { en: 'Quote', ar: 'عرض سعر' }, text: 'Tell us more', media: [] },
    { id: 'm2', type: 1, title: 'Nobody opens me', text: '', media: [] },
  ],
  flows: [], posts: [{ id: 'p1', published: false, title: 'Draft post' }], blocks: [],
  ...over,
});

describe('language check', () => {
  it('off on a one-language site', () => {
    expect(languageGaps(site({ site: { languages: 'en' } }), SECTION_TYPES).off).toBe(true);
  });
  it('which language a box is missing', () => {
    expect(missingLang('Hello there', 'text')).toBe('ar');
    expect(missingLang({ en: '', ar: 'مرحبا' }, 'text')).toBe('en');
    expect(missingLang({ en: 'Hi', ar: 'مرحبا' }, 'text')).toBe('');
    expect(missingLang('2024', 'text')).toBe('');
    expect(missingLang('', 'text')).toBe('');
  });
  it('lists shown texts missing a language, and leaves hidden ones out', () => {
    const { rows } = languageGaps(site(), SECTION_TYPES);
    const names = rows.map((r) => r.where[0] + ' | ' + r.field + ' | ' + r.need);
    expect(names).toContain('Page: Home | Small line above the title | ar');
    expect(names.some((n) => /Subtitle|paragraph|Lede/i.test(n) && n.endsWith('| en'))).toBe(true);
    expect(rows.some((r) => r.text === 'Get a quote')).toBe(true);
    expect(rows.some((r) => r.text === 'Tell us more')).toBe(true); // m1 is opened by the hero button
    expect(rows.some((r) => r.text === 'Hidden section')).toBe(false);
    expect(rows.some((r) => r.text === 'Title hidden by the part switch')).toBe(false);
    expect(rows.some((r) => r.text === 'Gone')).toBe(false);
    expect(rows.some((r) => r.text === 'Old page')).toBe(false); // nothing opens it
    expect(rows.some((r) => r.text === 'Nobody opens me')).toBe(false);
    expect(rows.some((r) => r.text === 'Draft post')).toBe(false);
    expect(rows.some((r) => r.where[0] === 'Site basics' && r.text === '© Dorma')).toBe(true);
  });
  it('includes hidden parts when asked', () => {
    const { rows } = languageGaps(site(), SECTION_TYPES, { hidden: true });
    ['Hidden section', 'Title hidden by the part switch', 'Gone', 'Old page', 'Nobody opens me', 'Draft post'].forEach((t) => expect(rows.some((r) => r.text === t && r.hidden)).toBe(true));
  });
  it('groups, counts and preview marks', () => {
    const { rows } = languageGaps(site(), SECTION_TYPES);
    const g = groupGaps(rows);
    expect(g[0].name).toBe('Page: Home');
    const c = gapCounts(rows); expect(c.all).toBe(c.ar + c.en);
    const marks = previewMarks(rows, { page: 'home' });
    expect(marks.every((m: Any) => m.sec)).toBe(true);
    expect(marks.find((m: Any) => m.text === 'Since 2000')?.sec).toBe('s1');
  });
  it('writes the missing language and keeps the other', () => {
    const cfg = site();
    const { rows } = languageGaps(cfg, SECTION_TYPES);
    const r = rows.find((x) => x.text === 'Since 2000')!;
    fillGap(r, 'منذ ٢٠٠٠');
    expect(cfg.pages[0].sections[0].eyebrow).toEqual({ en: 'Since 2000', ar: 'منذ ٢٠٠٠' });
    const e = rows.find((x) => x.need === 'en' && x.text === 'طباعة رقمية')!;
    fillGap(e, 'Digital printing');
    expect(cfg.pages[0].sections[0].lede).toEqual({ en: 'Digital printing', ar: 'طباعة رقمية' });
    expect(languageGaps(cfg, SECTION_TYPES).rows.some((x) => x.text === 'Since 2000')).toBe(false);
  });
});
