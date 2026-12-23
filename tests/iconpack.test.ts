import { describe, it, expect } from 'vitest';
import { PACK, PACK_GROUPS, packIcon, ensureIcon, packNotInSite, matchIcons, suggestIcon, planServiceIcons, giveServiceIcons } from '../src/studio/iconpack.js';

describe('built-in icons', () => {
  it('has many icons with unique ids, words in both languages and clean drawings', () => {
    expect(PACK.length).toBeGreaterThan(200);
    expect(new Set(PACK.map((p: any) => p.id)).size).toBe(PACK.length);
    expect(PACK_GROUPS).toContain('Printing');
    PACK.forEach((p: any) => {
      expect(p.id.startsWith(p.style === 'duo' ? 'd2-' : 'd-')).toBe(true);
      expect(p.en.length).toBeGreaterThan(0);
      expect(/[؀-ۿ]/.test(p.ar)).toBe(true);
      expect(p.svg).toMatch(p.source === 'Phosphor Icons' ? /^<svg viewBox="0 0 256 256"><g fill="currentColor"/ : /^<svg viewBox="0 0 24 24">/);
      expect(p.svg).not.toMatch(/script|on\w+=|NaN|undefined/i);
      if (p.style === 'line') expect(p.svg).not.toMatch(/stroke="none"/);
      else expect(p.svg).toMatch(/opacity="\.25"/); // the soft tint
    });
  });
  it('copies a picked icon into the site once', () => {
    const D: any = { icons: [{ id: 'i-print', label: 'Print', svg: '<svg/>' }] };
    expect(ensureIcon(D, 'd-printer')).toBe('d-printer');
    expect(ensureIcon(D, 'd-printer')).toBe('d-printer');
    expect(D.icons.filter((i: any) => i.id === 'd-printer').length).toBe(1);
    expect(D.icons[1]).toMatchObject({ group: 'Printing', licence: 'MIT' });
    expect(ensureIcon(D, 'i-print')).toBe('i-print');
    expect(ensureIcon(D, 'd-nothing')).toBe('');
    expect(packNotInSite(D).some((p: any) => p.id === 'd-printer')).toBe(false);
    expect(packIcon('d-printer')?.label).toBe('Printer');
  });
  it('finds icons by English, Arabic and near spellings', () => {
    const ids = (q: string) => matchIcons(PACK, q).map((p: any) => p.id);
    expect(ids('banner')).toContain('d-panorama-horizontal');
    expect(ids('لافتة')).toContain('d-sign-right');
    expect(ids('الطباعة')).toContain('d-printer'); // Arabic "the" taken off
    expect(ids('stiker')).toContain('d-sticker');
    expect(ids('brocure')).toContain('d-file-description');
    expect(ids('')).toHaveLength(PACK.length);
  });
  it('suggests a fitting icon for service names', () => {
    expect(suggestIcon({ en: 'Offset printing', ar: 'طباعة الأوفست' })).toBe('d-color-filter');
    expect(suggestIcon({ en: 'Vehicle branding' })).toBe('d-car');
    expect(suggestIcon({ en: 'SEO' })).toBe('d-seo');
    expect(suggestIcon({ ar: 'الحجوزات' })).toBe('d-calendar-check');
    expect(suggestIcon({ en: 'Lamination' })).toBe('d-stack-3');
    expect(suggestIcon('zzzz qqqq')).toBe('');
  });
  it('has a two-tone icon for every kind of Dorma service, each a different one', () => {
    const want: [string, string][] = [['Print & Production', 'print-colours'], ['Commercial Printing & Finishing', 'printer'], ['Digital Printing', 'digital-print'], ['Offset Printing', 'offset-press'],
      ['Print Finishing & Binding', 'binding'], ['Large Format & Specialty Printing', 'wide-printer'], ['Large Format Printing', 'billboard'], ['UV Printing', 'uv-lamp'], ['Print & Cut — Stickers & Labels', 'cut-sticker'],
      ['UV DTF Printing — Transfer Stickers', 'transfer-sticker'], ['Signage & Branding', 'hanging-sign'], ['Signage & Wayfinding', 'signpost'], ['Shop & Office Branding', 'storefront'], ['Vehicle & Fleet Branding', 'wrapped-van'],
      ['Booth Design & Production', 'booth'], ['Boxes & Bags', 'box-bag'], ['Sleeves & Inserts', 'sleeve'], ['Giveaways & Personalization', 'gift'], ['DTF Printing & Textile Branding', 'printed-tee'],
      ['Laser Cutting & Engraving', 'laser'], ['Social Media Management', 'chats-circle'], ['SEO', 'search-rank']];
    const cats: any[] = want.map(([en], i) => ({ id: 's' + i, label: { en }, icon: 'i-old' }));
    expect(planServiceIcons(cats, { all: true, style: 'duo' }).map((x: any) => x.icon)).toEqual(want.map(([, n]) => 'd2-' + n));
  });
  it('gives only the ticked services a two-tone icon, then new services follow that style', () => {
    const cats: any[] = [{ id: 'a', label: { en: 'Offset Printing' }, icon: 'i-a' }, { id: 'b', label: { en: 'UV Printing' }, icon: 'i-b' }];
    const D: any = { icons: [], categories: cats };
    const r = giveServiceIcons(D, cats, { all: true, style: 'duo', only: ['a'] });
    expect([r.n, cats[0].icon, cats[1].icon]).toEqual([1, 'd2-offset-press', 'i-b']);
    expect(D.icons).toHaveLength(1);
    r.undo();
    expect([cats[0].icon, D.icons.length]).toEqual(['i-a', 0]);
    expect(planServiceIcons([{ id: 'a', icon: 'd2-uv-lamp', label: {} }, { id: 'c', label: { en: 'Packaging' } }])[0].icon).toBe('d2-package');
    expect(planServiceIcons([{ id: 'a', icon: 'd-sun', label: {} }, { id: 'c', label: { en: 'Packaging' } }])[0].icon).toMatch(/^d-/);
  });
  it('gives services without an icon one, spreads them, and undoes', () => {
    const cats: any[] = [{ id: 'a', label: { en: 'Printing' } }, { id: 'b', label: { en: 'Digital printing' } }, { id: 'c', label: { en: 'Packaging' }, icon: 'i-box' }];
    const plan = planServiceIcons(cats);
    expect(plan.map((x: any) => x.id)).toEqual(['a', 'b']);
    expect(plan[0].icon).not.toBe(plan[1].icon);
    const D: any = { icons: [], categories: cats };
    const r = giveServiceIcons(D, cats);
    expect(r.n).toBe(2);
    expect(cats[0].icon).toBe(plan[0].icon);
    expect(D.icons.length).toBe(2);
    r.undo();
    expect(cats[0].icon).toBeUndefined();
    expect(cats[2].icon).toBe('i-box');
    expect(D.icons.length).toBe(0);
  });
});
