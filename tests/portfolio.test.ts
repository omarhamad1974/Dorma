import { describe, it, expect } from 'vitest';
import { normalizePortfolio, pagesOf, unitsOf, moveUnit, photosFor, layPhotos, dpiAt, quality, spread, siteWords, setWords, photoScale, fileName, portfolioNotes, isPortfolio, defaultServices, newProfile, profileServices, itemsOf, setItems, sizeOf, isSquare, PARTS } from '../src/studio/portfolio';
import { portfolioHtml, portfolioColours, contrast, placedPhotos, regionOf } from '../src/studio/portfoliodoc';
import { normalizeProposal } from '../src/studio/proposals';

const t = (en: string, ar = '') => ({ en, ar });
const pic = (id: string, category: string, w = 3000, h = 2000, tags = ['Dorma work']) => ({ id, kind: 'image', category, w, h, tags, url: 'https://x.supabase.co/' + id + '.webp', label: 'IMG_' + id });
const cfg = () => ({
  site: { brand: t('Dorma', 'دورما'), contact: { phone: '+20 100', whatsapp: '+20100', email: 'a@b.c' } }, theme: {}, pages: [], branches: [],
  categories: [{ id: 'print', kind: 'service', label: t('Print', 'طباعة') }, { id: 'signs', parent: 'print', label: t('Signs', 'لافتات'), desc: t('We make signs.', 'نصنع اللافتات.') }, { id: 'boxes', parent: 'print', label: t('Boxes', 'علب') }, { id: 'neon', parent: 'signs', label: t('Neon') }],
  media: [...['a', 'b', 'c', 'd', 'e'].map((x) => pic(x, 'signs')), pic('n1', 'neon'), pic('stock', 'signs', 3000, 2000, []), pic('small', 'boxes', 400, 300)],
}) as any;

describe('portfolio.js', () => {
  it('fills the pages from the services, with labelled photos only', () => {
    const c = cfg(), pages = pagesOf(c, {}, { name: t('Acme') });
    expect(defaultServices(c)).toEqual(['signs', 'boxes']);
    expect(pages.map((x) => x.kind)).toEqual(expect.arrayContaining(['cover', 'about', 'contents', 'service', 'contact']));
    expect(pages[0]).toMatchObject({ kind: 'cover', client: 'Acme', no: 1 });
    expect(pages.flatMap((x) => x.photos).map((m: any) => m.id)).not.toContain('stock');
    expect(pages.find((x) => x.unit === 'svc:signs')!.text).toBe('We make signs.');
    const toc = pages.find((x) => x.kind === 'contents')!.list;
    toc.forEach((x: any) => expect(pages[x.no - 1].title).toBe(x.title));
  });
  it('a chosen service below another keeps its photos to itself', () => {
    const c = cfg(), p = normalizePortfolio({ services: ['signs', 'neon'] }), ph = photosFor(c, p) as any;
    expect(ph['svc:neon'].map((m: any) => m.id)).toEqual(['n1']);
    expect(ph['svc:signs'].map((m: any) => m.id)).not.toContain('n1');
  });
  it('moves and hides parts, the cover stays first', () => {
    const c = cfg(), p = normalizePortfolio({ hide: ['about'] });
    expect(moveUnit(c, p, 'cover', 1)).toBe(false);
    expect(moveUnit(c, p, 'about', -1)).toBe(false);
    expect(moveUnit(c, p, 'svc:boxes', -1)).toBe(true);
    expect(unitsOf(c, p).map((u) => u.id)).toEqual(['cover', 'about', 'contents', 'svc:boxes', 'svc:signs', 'contact']);
    expect(pagesOf(c, p).some((x) => x.kind === 'about')).toBe(false);
  });
  it('keeps only the words that differ from the site, each language by itself', () => {
    const c = cfg(), p = normalizePortfolio({}), u = unitsOf(c, p).find((x) => x.id === 'svc:signs')!, site = siteWords(c, u);
    setWords(p, u, site, { title: t('Our signs', 'لافتات'), text: site.text });
    expect((p.own as any)['svc:signs']).toMatchObject({ title: t('Our signs'), text: t('') });
    expect(pagesOf(c, p).find((x) => x.unit === 'svc:signs')!.title).toBe('Our signs');
    expect(pagesOf(c, { ...p, lang: 'ar' }).find((x) => x.unit === 'svc:signs')!.title).toBe('لافتات');
  });
  it('photos fill their box without leaving it or overlapping', () => {
    for (let n = 1; n <= 6; n++) { const b = layPhotos(Array.from({ length: n }, (_, i) => (i % 2 ? 0.7 : 1.5)), 200, 100, 4);
      expect(b).toHaveLength(n);
      b.forEach((x, i) => { expect(x.x + x.w).toBeLessThan(200.01); expect(x.y + x.h).toBeLessThan(100.01);
        b.slice(i + 1).forEach((y) => expect(x.x + x.w <= y.x + 0.01 || y.x + y.w <= x.x + 0.01 || x.y + x.h <= y.y + 0.01 || y.y + y.h <= x.y + 0.01).toBe(true)); }); }
    expect(spread([1, 2, 3, 4, 5], 4)).toEqual([[1, 2, 3], [4, 5]]);
  });
  it('tells print quality and says which pages are soft or empty', () => {
    expect(dpiAt({ w: 3000, h: 2000 }, 254, 100)).toBe(300);
    expect([quality(0), quality(90), quality(120), quality(200)]).toEqual(['', 'soft', 'fair', 'good']);
    const c = cfg(), p = normalizePortfolio({}); c.media = c.media.filter((m: any) => m.id !== 'small');
    const pages = pagesOf(c, p);
    expect(portfolioNotes(pages, []).map((x) => x.text).join()).toContain('Boxes has no photos yet');
    expect(portfolioNotes([], [{ page: 4, unit: 'x', m: { w: 400, h: 300 }, w: 200, h: 150 }])[0].text).toContain('Page 4');
  });
  it('makes photos no larger than the PDF needs, and whole for the print shop', () => {
    const m = { id: 'a', w: 4000, h: 3000 }, placed = [{ m, w: 100, h: 75 }, { m, w: 200, h: 150 }];
    expect(photoScale(placed, 220).get('a')!.k).toBeCloseTo(220 / dpiAt(m, 200, 150));
    expect(photoScale(placed, 0).get('a')!.k).toBe(1);
  });
  it('names the file and keeps its row private', () => {
    expect(fileName(cfg(), { lang: 'ar' }, { name: t('A/B: Co') }, true)).toBe('Dorma Portfolio - A B Co - AR - print');
    const d = normalizeProposal({ kind: 'portfolio', portfolio: { style: 'press' } });
    expect(isPortfolio({ data: d })).toBe(true); expect((d as any).portfolio.style).toBe('press');
  });
});

describe('portfoliodoc.js', () => {
  const o = { css: '', src: (m: any) => m.url, logos: {}, words: { phone: 'P', whatsapp: 'W', email: 'E', web: 'S', both: 'B' } };
  it('draws every page in all three templates and both languages, with text escaped', () => {
    ['cover', 'press', 'screen'].forEach((style) => ['en', 'ar'].forEach((lang) => {
      const c = cfg(), p = normalizePortfolio({ style, lang }), html = portfolioHtml(c, p, { name: t('<b>X</b>') }, o);
      expect(html.match(/<section class="sheet/g)).toHaveLength(pagesOf(c, p).length);
      expect(html).toContain('dir="' + (lang === 'ar' ? 'rtl' : 'ltr') + '"'); expect(html).not.toContain('<b>X</b>'); expect(html).not.toContain('IMG_');
    }));
    expect(portfolioHtml(cfg(), {}, {}, { ...o, shop: true })).toContain('size:317mm 230mm');
  });
  it('words stay readable whatever colours are chosen', () => {
    ['cover', 'press', 'screen'].forEach((style) => { const k = portfolioColours(cfg(), normalizePortfolio({ style, colours: { pop: '#ffff00', paper: '#eeeeee', deep: '#dddddd' } }));
      expect(contrast(k.deep, k.paper)).toBeGreaterThan(4.5); expect(contrast(k.onPop, k.pop)).toBeGreaterThan(4.5); });
  });
  it('every photo stands inside its page', () => {
    ['cover', 'press', 'screen'].forEach((style) => { const c = cfg(), p = normalizePortfolio({ style });
      placedPhotos(p, pagesOf(c, p)).forEach((q: any) => { expect(q.x + q.w).toBeLessThan(297.01); expect(q.y + q.h).toBeLessThan(210.01); expect(q.h).toBeGreaterThan(10); }); });
  });
});

describe('company profile', () => {
  const withAgency = () => { const c = cfg(); c.categories.push({ id: 'agency', kind: 'service', label: t('Agency Services', 'خدمات الوكالة'), desc: t('We plan and design.') }, { id: 'seo', parent: 'agency', label: t('SEO') }); return c; };
  it('leaves portfolios made before it as they were', () => {
    const p = normalizePortfolio({ style: 'press' });
    expect([p.kind, p.format, p.parts, p.cases]).toEqual(['portfolio', 'a4', [], []]);
    expect(pagesOf(cfg(), p).map((x) => x.kind)).not.toEqual(expect.arrayContaining(['machines']));
  });
  it('starts with its parts on, letters of appreciation off, and never invents a machine', () => {
    const c = withAgency(), p = newProfile(c, 'inks'), pages = pagesOf(c, p) as any[];
    expect(p.numbers).toBe(true); // the site's own figures stand on the About page
    expect(p.parts).not.toContain('thanks'); expect(PARTS.map((x) => x[0])).toContain('thanks');
    expect(pages.map((x) => x.kind)).toEqual(expect.arrayContaining(['company', 'machines', 'workflow', 'contact']));
    pages.filter((x) => x.kind === 'machines').forEach((x) => x.items.forEach((k: any) => expect([k.title, k.text, k.m]).toEqual(['', '', null])));
    const html = portfolioHtml(c, p, {}, { css: '', src: () => 'x', logos: {} } as any);
    expect(html).toContain('Name and model to be added'); expect(html).toContain('Photo to be added');
    expect(portfolioNotes(pages).filter((n) => n.text.includes('still needs its photo, name and model and facts'))).toHaveLength(6);
  });
  it('each profile takes its own company, and the Agency one has no print colours or logo', () => {
    const c = withAgency();
    expect(profileServices(c, 'agency')).toEqual(['seo']); expect(profileServices(c, 'inks')).not.toContain('seo');
    const html = portfolioHtml(c, newProfile(c, 'agency'), {}, { css: '', src: () => 'x', logos: { light: 'logo.png', dark: 'logo.png' } } as any);
    expect(html).not.toMatch(/ed0677|0072bc|ffcb08|class="strip"|logo\.png/i); expect(html).toContain('We plan and design.');
  });
  it('is square only in the two profile templates, with every photo inside the page', () => {
    expect(isSquare(normalizePortfolio({ style: 'cover', format: 'square' }))).toBe(false);
    const c = withAgency(); ['inks', 'agency'].forEach((style) => ['a4', 'square'].forEach((format) => {
      const p = normalizePortfolio({ ...newProfile(c, style), format, cases: ['case-1'], parts: PARTS.map((x) => x[0]), own: { 'case-1': { media: ['a', 'b'] }, thanks: { media: ['a'] }, company: { media: ['a'] }, workflow: { media: ['b'] },
        printing: { items: [{ media: 'a' }, {}, { media: 'b' }, {}] } } }), size = sizeOf(p), pages = pagesOf(c, p);
      expect(size.w).toBe(format === 'square' ? 210 : 297);
      expect(portfolioHtml(c, p, {}, { css: '', src: () => 'x', logos: {} } as any)).toContain('@page{size:' + size.w + 'mm 210mm');
      placedPhotos(p, pages).forEach((q: any) => { expect(q.x + q.w).toBeLessThanOrEqual(size.w + 0.01); expect(q.y + q.h).toBeLessThanOrEqual(210.01); });
      expect(regionOf(style, { kind: 'cover', photos: [1] } as any, format === 'square')).toBeTruthy();
    })); });
  it('both languages: the English pages, then the Arabic ones, each with its own direction', () => {
    const c = cfg(), p = normalizePortfolio({ lang: 'both', parts: ['workflow'] }), pages = pagesOf(c, p), half = pages.length / 2;
    expect(pages.map((x) => x.no)).toEqual(pages.map((_, i) => i + 1));
    expect([pages[0].lang, pages[half].lang, pages[half].kind]).toEqual(['en', 'ar', 'cover']);
    const toc = pages.filter((x) => x.kind === 'contents')[1].list; toc.forEach((x: any) => expect(pages[x.no - 1].title).toBe(x.title));
    const html = portfolioHtml(c, p, {}, { css: '', src: () => 'x', logos: {} } as any);
    expect(html.match(/lang="ar" dir="rtl"/g)).toHaveLength(half); expect(fileName(c, p, {}, false)).toContain('EN + AR');
  });
  it('keeps changed lines only, and never uses a stock picture on its own', () => {
    const c = cfg(), p = newProfile(c, 'inks'), u = unitsOf(c, p).find((x) => x.id === 'company')!, items = itemsOf(c, p, u);
    setItems(c, p, u, items); expect((p.own as any).company.items).toBeUndefined();
    setItems(c, p, u, [{ ...items[0], title: t('New') }]); expect(itemsOf(c, normalizePortfolio(p), u)[0].title.en).toBe('New');
    const b = { ...pic('st', 'boxes', 3000, 2000, []), stock: { provider: 'unsplash' } }; c.media = [b];
    expect((photosFor(c, p) as any)['svc:boxes']).toEqual([]);
  });
});
