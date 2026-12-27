import { describe, expect, it } from 'vitest';
import { ASK, OWN, STANDARD, addStandard, cleanRates, jobLines, jobPrice, missingOnJob, normalizePrint, printPayload, rateGaps, shownProducts } from '../src/studio/printforms.js';
import { blockedWhy, jobLink, jobProblems, nearPages, ownRange, ownSize, pageRule, pageWords, readJobs } from '../src/studio/printrules.js';
import { lookOf } from '../src/studio/printvisual.js';

const reports = (): any => STANDARD().find((p: any) => p.id === 'pf-reports'), booklets = (): any => STANDARD().find((p: any) => p.id === 'pf-booklets');
const g = (p: any, id: string) => p.groups.find((x: any) => x.id === id), o = (p: any, a: string, b: string) => g(p, a).options.find((x: any) => x.id === b);

describe('print forms: pages for each binding', () => {
  it('stapled needs fours, glued needs twos, and only on the choices that say so', () => {
    const p = reports(), job = (pages: string, bind: string[] = []) => ({ product: p.id, picks: { pages, bind } });
    expect(blockedWhy(p, job('10'), g(p, 'bind'), o(p, 'bind', 'staple'))).toBe('Pages, cover included: 4, 8, 12… You chose 10.');
    expect(blockedWhy(p, job('10'), g(p, 'bind'), o(p, 'bind', 'glue'))).toBe(''); expect(blockedWhy(p, job('12'), g(p, 'bind'), o(p, 'bind', 'staple'))).toBe(''); expect(blockedWhy(p, job(''), g(p, 'bind'), o(p, 'bind', 'staple'))).toBe('');
    expect(jobProblems(p, job('10', ['staple']))).toEqual([{ id: 'pages', text: 'Stapled · Pages, cover included: 4, 8, 12…', use: [8, 12] }]); expect(jobProblems(p, job('12', ['staple']))).toEqual([]); expect(jobProblems(p, job('10', [ASK]))).toEqual([]);
  });
  it('a page number on a list is refused with the binding that is picked; "More than 48" never is', () => {
    const p = booklets(); o(p, 'bind', 'glue').pages = { step: 2, min: 40, max: '' }; const job = { picks: { bind: ['glue'] } };
    expect(blockedWhy(p, job, g(p, 'pages'), o(p, 'pages', 'p8'))).toContain('Not together with Glued spine'); expect(blockedWhy(p, job, g(p, 'pages'), o(p, 'pages', 'p48'))).toBe(''); expect(blockedWhy(p, job, g(p, 'pages'), o(p, 'pages', 'more'))).toBe('');
  });
  it('says the numbers in words', () => {
    expect(pageRule({ pages: { step: '', min: '', max: '' } })).toBeNull(); expect(pageRule({ pages: { step: 1 } })).toBeNull();
    expect(pageWords({ step: 4, min: 0, max: 0 }, 'in')).toBe('Pages, cover included: 4, 8, 12…'); expect(pageWords({ step: 4, min: 10, max: 64 }, '')).toBe('Pages: 12, 16, 20 … 64'); expect(pageWords({ step: 0, min: 40, max: 0 }, 'out')).toBe('Inside pages, without the cover: 40 or more');
    expect(nearPages({ step: 4, min: 8, max: 0 }, 3)).toEqual([8]); expect(nearPages({ step: 4, min: 0, max: 64 }, 70)).toEqual([64]); expect(nearPages({ step: 4, min: 0, max: 0 }, 1)).toEqual([4]);
  });
  it('a form without rules is as it was', () => {
    const cfg: any = { shop: { print: { products: [{ id: 'pf-old', groups: [{ id: 'pages', kind: 'number', options: [] }, { id: 'bind', kind: 'one', options: [{ id: 'staple', label: 'Stapled' }] }] }] } }, pages: [{ sections: [{ type: 'printForms' }] }] }; normalizePrint(cfg);
    const p = cfg.shop.print.products[0]; expect(blockedWhy(p, { picks: { pages: '7' } }, p.groups[1], p.groups[1].options[0])).toBe(''); expect(jobProblems(p, { picks: { pages: '7', bind: ['staple'] } })).toEqual([]); expect(ownRange(p, { kind: 'one', id: 'size' })).toBeNull(); expect(cfg.pages[0].sections[0].share).toBe(false);
  });
  it('the ready products offer stapling and gluing only', () => {
    [booklets(), reports()].forEach((p) => { expect(g(p, 'bind').options.map((x: any) => x.id)).toEqual(['staple', 'glue']); expect(g(p, 'pages').count).toBe('in'); });
  });
});
describe('print forms: choices that clash', () => {
  const p: any = booklets(); o(p, 'finish', 'uv').not = ['paper:offset'];
  it('works both ways, with a ready reason or the editor\'s own', () => {
    expect(blockedWhy(p, { picks: { paper: ['offset'] } }, g(p, 'finish'), o(p, 'finish', 'uv'))).toBe('Not together with Offset'); expect(blockedWhy(p, { picks: { finish: ['uv'] } }, g(p, 'paper'), o(p, 'paper', 'offset'))).toBe('Not together with Spot UV');
    o(p, 'finish', 'uv').why = { en: 'Needs coated paper', ar: 'يحتاج ورقاً مصقولاً' }; expect(blockedWhy(p, { picks: { paper: ['offset'] } }, g(p, 'finish'), o(p, 'finish', 'uv'), (s: string) => s, true)).toBe('يحتاج ورقاً مصقولاً');
    expect(jobProblems(p, { picks: { paper: ['offset'], finish: ['uv'] } })).toHaveLength(1);
  });
});
describe('print forms: a size of their own', () => {
  const p = booklets(), size = g(p, 'size'), range: any = ownRange(p, size);
  it('has a range, reaches the drawing, the message and the request, and never a price', () => {
    expect(range).toEqual([7, 42, 0.1]); expect(ownSize(range, '200 × 150 mm')).toEqual({ w: 20, h: 15 }); expect(ownSize(range, '2 × 150 mm')).toBeNull();
    const job: any = { product: p.id, qty: 100, picks: { size: [OWN], pages: ['p8'], paper: ['matte'], cover: ['same'], bind: ['staple'] }, own: { size: '200 × 150 mm' } };
    expect(lookOf(p, job)).toMatchObject({ w: 20, h: 15 }); expect(missingOnJob(p, job)).toEqual([]); expect(missingOnJob(p, { ...job, own: {} })).toEqual(['size']);
    expect(jobPrice(p, cleanRates({ by: ['size'], table: { a4: { 100: 5 } } }), job)).toBeNull(); expect(rateGaps(p, { by: ['size'] }).join(' ')).toContain('always priced by hand');
    const cfg: any = { __lang: 'en', shop: { print: { products: [] } } }, one: any = shownProducts(cfg, 'pf-booklets')[0]; expect(jobLines(one, job)[0]).toEqual({ q: 'Size', a: 'Your own size 200 × 150 mm' });
    const sent: any = printPayload(cfg, [job], {}); expect(sent.message).toContain('200 × 150 mm'); expect(sent.brief.print[0].own).toEqual({ size: '200 × 150 mm' });
    expect(printPayload(cfg, [{ ...job, picks: { ...job.picks, size: ['a4'] } }], {}).brief.print[0]).not.toHaveProperty('own');
  });
  it('a standard product that is not on the list speaks the page\'s language', () => { expect((shownProducts({ __lang: 'ar', shop: { print: { products: [] } } }, 'pf-booklets')[0] as any).title).toBe('الكتيبات والكتالوجات'); });
  it('counts the cover in the message', () => { const r = reports(); expect(jobLines(r, { picks: { pages: '24' } })[0].a).toBe('24 (cover included)'); });
});
describe('print forms: choices in a link', () => {
  const cfg: any = { categories: [] }; addStandard(cfg); const list = shownProducts(cfg);
  it('comes back the same, Arabic included', () => {
    const jobs = [{ product: 'pf-cards', qty: 250, other: '', picks: { size: ['9x5'], finish: ['mlam', 'foil'] } }, { product: 'pf-stickers', qty: null, other: '٧٥ قطعة', picks: { size: '10 × 10 سم' } }, { product: 'pf-booklets', qty: 100, picks: { size: [OWN], pages: ['p16'] }, own: { size: '200 × 150 mm' } }];
    const link = jobLink('https://x.y/a/?site=z', 'order-print', jobs); expect(link).toMatch(/^https:\/\/x\.y\/a\/\?site=z&print=[\w-]+#order-print$/);
    const back: any[] = readJobs(list, new URL(link).searchParams.get('print')); expect(back.map((j) => [j.product, j.qty, j.other])).toEqual([['pf-cards', 250, ''], ['pf-stickers', null, '٧٥ قطعة'], ['pf-booklets', 100, '']]);
    expect(back[0].picks).toEqual(jobs[0].picks); expect(back[1].picks).toEqual(jobs[1].picks); expect(back[2].own).toEqual({ size: '200 × 150 mm' });
  });
  it('drops what is not on the forms, and never breaks on rubbish', () => {
    const code = (x: any) => btoa(JSON.stringify(x)); ['', '%%%', 'e30', code(null), code([null, 5, { p: 'nope' }]), 'x'.repeat(9000)].forEach((c) => expect(readJobs(list, c)).toEqual([]));
    const j: any = readJobs(list, code([{ p: 'pf-booklets', q: 77, k: { size: ['_own'], bind: ['wire', 'staple', 'glue'], paper: 'matte', zzz: ['q'], __proto__: 1 }, w: { size: '9999 × 1 mm' } }]))[0]; expect(j).toMatchObject({ qty: null, other: '77', picks: { bind: ['staple'] } }); expect(Object.keys(j.picks)).toEqual(['bind']);
  });
});
