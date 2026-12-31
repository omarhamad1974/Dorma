import { describe, it, expect } from 'vitest';
import { normalizePortfolio, pagesOf, chosenServices, fileName, contactOf, newProfile } from '../src/studio/portfolio';
import { portfolioHtml, placedPhotos } from '../src/studio/portfoliodoc';
import { PURPOSES, purposeOf, startPdf, withPurpose, withTrade, changesOf, copyFor, gapsOf, MOST_PAGES } from '../src/studio/portfoliopurpose';
import { TRADES, tradesOf, tradeNeeds, tradeTitle, tradeWhy } from '../src/studio/portfoliotrades';
import { withoutCompany, companyWords, findCompany, leaks, photoMark } from '../src/studio/portfoliowhite';
import { normalizeKit } from '../src/studio/proposals';

const t = (en: string, ar = '') => ({ en, ar });
const pic = (id: string, category: string, more = {}) => ({ id, kind: 'image', category, w: 3000, h: 2000, tags: ['Dorma work'], url: 'https://x.co/' + id + '.webp', label: 'IMG_' + id, ...more });
const cfg = () => ({
  site: { brand: t('Dorma Advertising', 'دورما للدعاية'), contact: { phone: '+20 127 166 6634', whatsapp: '+201271666634', email: 'hi@dorma-adv.com' }, seo: { siteUrl: 'https://www.dorma-adv.com/' } }, theme: {}, branches: [{ id: 'b', title: t('Head Office'), what: t('Dorma Production'), address: t('5 Some St') }],
  pages: [{ id: 'about', sections: [{ type: 'hero', title: 'About', text: t('We started in 2000.') }, { type: 'stats', items: [{ value: 25, label: 'years' }] }] }],
  categories: [{ id: 'print', kind: 'service', label: t('Print', 'طباعة') }, { id: 'digital-printing', parent: 'print', label: t('Digital Printing', 'الطباعة الرقمية'), desc: t('Short runs, fast. Dorma prints them in house. Sizes up to 3.5 m.', 'كميات قليلة. تطبعها دورما في مقرها. جودة عالية.') },
    { id: 'directional-sings', parent: 'print', label: t('Signage', 'لافتات') }, { id: 'in-store-branding', parent: 'print', label: t('Shop Branding', 'هوية المتاجر') }, { id: 'textile-branding', parent: 'print', label: t('Textile', 'منسوجات') }, { id: 'cardboard-boxes', parent: 'print', label: t('Boxes'), off: true }, { id: 'vehicle-branding', parent: 'print', label: t('Vehicles') }],
  media: [...['a', 'b', 'c', 'd'].map((x) => pic(x, 'in-store-branding')), pic('e', 'directional-sings', { title: t('Sign by Dorma') }), pic('f', 'digital-printing'), pic('v', 'vehicle-branding'), pic('w', 'in-store-branding', { watermark: { from: 'a' } }), pic('logo', 'brand', { tags: [] })],
}) as any;
const o = { css: '', src: () => 'x', logos: {} } as any;
const partner = { on: true, name: t('Blue Fox', 'بلو فوكس'), logo: 'logo' };

describe('purposes', () => {
  it('a PDF made before purposes is read the same way and changes nothing', () => {
    const c = cfg(), p = normalizePortfolio({ style: 'press' }); expect([p.purpose, p.trade, p.white.on]).toEqual(['', '', false]);
    expect(purposeOf(p)).toBe('full'); expect(purposeOf(newProfile(c, 'inks'))).toBe('profile');
  });
  it('each purpose makes the pages it promises, in both languages', () => {
    const c = cfg();
    PURPOSES.forEach((x) => ['en', 'both'].forEach((lang) => { const p = startPdf(c, { purpose: x.id, lang, service: 'print' }), pages = pagesOf(c, p); expect(purposeOf(p)).toBe(x.id); expect(pages[0].kind).toBe('cover'); expect(portfolioHtml(c, p, {}, o).match(/<section class="sheet/g)).toHaveLength(pages.length); }));
    const intro = pagesOf(c, startPdf(c, { purpose: 'intro' })); expect(intro.length).toBeLessThanOrEqual(MOST_PAGES); expect(intro.map((x) => x.kind)).toEqual(['cover', 'company', 'service', 'service', 'service', 'contact']);
    expect(pagesOf(c, startPdf(c, { purpose: 'works' })).filter((x) => x.kind === 'service').every((x) => x.photos.length)).toBe(true);
    expect(pagesOf(c, startPdf(c, { purpose: 'service', service: 'vehicle-branding' })).map((x) => x.unit)).toEqual(['cover', 'svc:vehicle-branding', 'contact']);
  });
  it('the client’s wishes are left out until somebody writes them', () => {
    const c = cfg(), p = startPdf(c, { purpose: 'presentation' }), at = () => pagesOf(c, p); expect(at().some((x) => x.unit === 'asked')).toBe(false);
    expect(gapsOf(c, p, at(), [], {}).map((x) => x.text).join()).toContain('What you asked for'); (p.own as any).asked = { title: t(''), text: t('A new shop front.'), captions: {} };
    expect(at().find((x) => x.unit === 'asked')!.text).toBe('A new shop front.');
  });
  it('changing the purpose keeps words, photos and look, and says what changes first', () => {
    const c = cfg(), a = normalizePortfolio({ style: 'press', own: { 'svc:print': { title: t('Mine') }, cover: { media: ['a'] } } }), b = withPurpose(c, a, 'intro');
    expect(b.style).toBe('press'); expect(b.own).toEqual(a.own); expect(a.purpose).toBe('');
    const d = changesOf(c, a, b, {}, (u: any) => u.id); expect(d.gone).toEqual(expect.arrayContaining(['about', 'contents'])); expect(d.add).toEqual(['company']); expect(d.to).toBe(pagesOf(c, b).length);
    const one = withPurpose(c, a, 'service', { service: 'vehicle-branding' }); expect(chosenServices(c, withPurpose(c, one, 'full')).length).toBeGreaterThan(1);
  });
});

describe('kinds of business', () => {
  it('picks only services on the tree that are switched on, and says why', () => {
    const c = cfg(), r = TRADES[0], needs = tradeNeeds(c, r); expect(needs.map((n: any) => n.title.en)).not.toContain('Takeaway boxes and bags');
    expect(tradeWhy(c, r, 'textile-branding').map((x: any) => x.en)).toEqual(['Staff uniforms']);
    const p = withTrade(c, {}, 'restaurants'); expect(p.services).toEqual(expect.arrayContaining(['digital-printing', 'directional-sings', 'in-store-branding', 'textile-branding'])); expect(p.services).not.toContain('vehicle-branding');
    const page = pagesOf(c, p).find((x) => x.unit === 'trade') as any; expect(page.title).toBe('What we make for restaurants and cafés'); expect(page.items[0]).toMatchObject({ title: 'Menus', text: 'Digital Printing' });
    expect(tradeTitle(r).ar).toBe('ما نقدمه للمطاعم والمقاهي'); expect(withTrade(c, p, '').parts).not.toContain('trade');
    expect(pagesOf(c, startPdf(c, { purpose: 'intro', trade: 'restaurants' })).length).toBeLessThanOrEqual(MOST_PAGES);
  });
  it('every ready one has both languages, and an own list replaces it and is kept', () => {
    TRADES.forEach((x) => [x.title, ...x.needs.map((n) => n.title)].forEach((v) => expect(!!v.en && !!v.ar).toBe(true))); expect(new Set(TRADES.map((x) => x.id)).size).toBe(TRADES.length);
    const own = [{ id: 'z', title: t('Zoos'), needs: [] }]; expect(tradesOf({ proposalKit: normalizeKit({ trades: own }) })[0].title.en).toBe('Zoos'); expect('trades' in normalizeKit({})).toBe(false);
  });
});

describe('white label', () => {
  const both = (w = partner, more = {}) => { const c = cfg(), p = normalizePortfolio({ white: w, lang: 'both', parts: ['company', 'thanks'], clients: true, ...more }); return { c, p, pages: pagesOf(c, p), html: portfolioHtml(c, p, {}, { ...o, title: fileName(c, p, {}) }) }; };
  it('leaves out sentences that name the company, whole and in both languages', () => {
    const k = companyWords(cfg()); expect(withoutCompany('Short runs, fast. Dorma prints them in house. Sizes up to 3.5 m.', k)).toBe('Short runs, fast. Sizes up to 3.5 m.');
    expect(withoutCompany('كميات قليلة. تطبعها دورما في مقرها. جودة عالية.', k)).toBe('كميات قليلة. جودة عالية.'); expect(findCompany('Call 0127 166 6634', k)).toBeTruthy(); expect(findCompany('Production and advertising', k)).toBe('');
    expect(companyWords({ site: { brand: t('The Print House') } }).words).toEqual(['the print house']);
  });
  it('no trace of the company in any template, with a partner or with no name', () => {
    ['cover', 'press', 'screen', 'inks', 'agency'].forEach((style) => [partner, { on: true, plain: true }].forEach((w) => { const { html, pages, c, p } = both(w as any, { style });
      expect(html).not.toMatch(/dorma|دورما|2716666|some st|started in|ed0677|0072bc/i); expect(pages.some((x) => ['about', 'clients', 'thanks'].includes(x.kind))).toBe(false); expect(leaks(c, pages)).toEqual([]); expect(fileName(c, p, {})).not.toMatch(/dorma/i); }));
    expect(both().html).toContain('Blue Fox');
  });
  it('shows only the partner’s own contacts, and no contact page without any', () => {
    expect(both().pages.some((x) => x.kind === 'contact')).toBe(false); const { c, p, pages } = both(partner, { contact: { email: 'a@fox.com' } });
    expect(contactOf(c, p)).toMatchObject({ phone: '', web: '', email: 'a@fox.com', branches: [] }); expect(pages.some((x) => x.kind === 'contact')).toBe(true);
  });
  it('keeps copies with a watermark out, stops until photos are checked, and finds the company in typed words', () => {
    const { c, p, pages } = both(); const placed = placedPhotos(p, pages); expect(placed.map((q: any) => q.m.id)).not.toContain('w');
    const stops = () => gapsOf(c, p, pagesOf(c, p), placed, {}).filter((x) => x.stop); expect(stops()).toHaveLength(1); p.white.checked = photoMark(placed); expect(stops()).toHaveLength(0);
    (p.own as any).company = { title: t('Dorma does it'), text: t(''), captions: {} }; expect(stops().some((x) => x.text.includes('dorma'))).toBe(true);
  });
  it('two partners from one PDF never meet, and the first one and the site stay as they were', () => {
    const c = cfg(), was = JSON.stringify(c), a = both().p, b = normalizePortfolio({ ...copyFor(a, {}, {}), white: { on: true, name: t('Red Owl') } });
    expect(portfolioHtml(c, b, {}, o)).not.toMatch(/blue fox|dorma/i); expect(a.white.name.en).toBe('Blue Fox'); expect(JSON.stringify(c)).toBe(was);
  });
});

describe('a copy for another client', () => {
  const raw = { name: 'Acme', cases: ['case-1'], extra: ['x1'], contact: { person: t('Sara') }, white: partner, own: { cover: { title: t('For you'), text: t('x'), media: ['a'] }, 'svc:print': { title: t('Print for ACME'), text: t('Good text') }, asked: { text: t('They want signs') }, 'case-1': { title: t('Shop') }, x1: { title: t('Own') } } };
  it('leaves what belonged to the first client behind', () => {
    const p = copyFor(raw, { name: t('Acme') }, { photos: true, words: true, person: true }) as any;
    expect([p.name, p.cases, p.extra, p.white.on, p.own.asked, p.own['case-1']]).toEqual(['', [], [], false, undefined, undefined]);
    expect(p.own.cover).toMatchObject({ title: t(''), text: t(''), media: ['a'] }); expect(p.own['svc:print']).toMatchObject({ title: t(''), text: t('Good text') }); expect(p.contact.person.en).toBe('Sara');
  });
  it('brings along only what is ticked', () => {
    const all = copyFor(raw, {}, { photos: true, words: true, pages: true, person: true }) as any; expect(all.cases).toEqual(['case-1']); expect(all.own['case-1'].title.en).toBe('Shop');
    const none = copyFor(raw, {}, {}) as any; expect(none.own).toEqual({}); expect(none.contact.person.en).toBe('');
  });
});
