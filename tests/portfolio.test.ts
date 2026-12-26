import { describe, it, expect } from 'vitest';
import { normalizePortfolio, pagesOf, unitsOf, moveUnit, photosFor, layPhotos, dpiAt, quality, spread, siteWords, setWords, photoScale, fileName, portfolioNotes, isPortfolio, defaultServices } from '../src/studio/portfolio';
import { portfolioHtml, portfolioColours, contrast, placedPhotos } from '../src/studio/portfoliodoc';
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
      expect(html.match(/class="sheet"/g)).toHaveLength(pagesOf(c, p).length);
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
