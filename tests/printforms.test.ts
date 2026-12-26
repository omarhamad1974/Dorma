import { describe, it, expect } from 'vitest';
import { ASK, STANDARD, addStandard, cleanQtys, cleanRates, jobPrice, missingOnJob, normalizePrint, printPayload, rateGaps, rateRows, shownProducts, tapOption } from '../src/studio/printforms.js';

const product: any = { id: 'pf-t', title: 'Cards', instant: true, qtys: [100, 500], groups: [
  { id: 'size', label: 'Size', kind: 'one', required: true, options: [{ id: 'a4', label: 'A4' }, { id: 'a5', label: 'A5' }] },
  { id: 'fin', label: 'Finishing', kind: 'many', options: [{ id: 'lam', label: 'Lamination' }, { id: 'uv', label: 'Spot UV' }] },
  { id: 'pages', label: 'Pages', kind: 'number' }, { id: 'own', label: 'Own', kind: 'text' },
  { id: 'must', label: 'Must', kind: 'one', required: true, options: [{ id: 'x', label: 'X' }] }] };
const rates = { by: ['size'], table: { a4: { 100: 200, 500: 700 } }, add: { fin: { lam: { each: 0.5, flat: 10 } }, must: { x: { flat: 0 } } }, num: { pages: { each: 0.1 } } };
const job = (picks: any = {}, qty: any = 100, other = '') => ({ product: 'pf-t', qty, other, picks: { size: ['a4'], must: ['x'], ...picks } });

describe('print order forms', () => {
  it('prices like the database (supabase/tests/printforms.sql)', () => {
    expect(jobPrice(product, rates, job())).toBe(200);
    expect(jobPrice(product, rates, job({ fin: ['lam'], pages: '20' }))).toBe(460);
  });
  it('gives no price when anything has no rate', () => {
    for (const j of [job({ fin: ['uv'] }), job({ size: ['a5'] }), job({}, 150), job({}, 100, '150'), job({ must: [ASK] }), job({ own: 'special' }), job({ must: [] }), job({ size: [ASK] })]) expect(jobPrice(product, rates, j)).toBeNull();
    expect(jobPrice(product, {}, job())).toBeNull();
  });
  it('a price table can go by two questions', () => {
    const r = { by: ['size', 'must'], table: { 'a4|x': { 100: 50 } } };
    expect(rateRows(product, r.by).map((x: any) => x.key)).toEqual(['a4|x', 'a5|x']);
    expect(jobPrice(product, r, job())).toBe(50);
  });
  it('says what still has no price', () => {
    const g = rateGaps(product, rates);
    expect(g.join(' ')).toContain('2 boxes'); expect(g.join(' ')).toContain('Finishing: no price for Spot UV'); expect(rateGaps(product, null)).toHaveLength(1);
  });
  it('cleans rates and quantities', () => {
    expect(cleanRates({ by: ['a', 'b', 'c'], table: { x: { 1: '', 2: '5', 3: -1 } }, add: { g: { o: { each: '' } } } })).toEqual({ by: ['a', 'b'], table: { x: { 2: 5 } }, add: {}, num: {} });
    expect(cleanQtys('1,000, 100,250 500; 100')).toEqual([100, 250, 500, 1000]); expect(cleanQtys('10,000 2,500')).toEqual([2500, 10000]);
    expect(cleanQtys([500, '100', 0, 'x'])).toEqual([100, 500]);
  });
  it('taps: pick one, tick several, not sure stands alone', () => {
    expect(tapOption('one', ['a'], 'b')).toEqual(['b']); expect(tapOption('many', ['a'], 'b')).toEqual(['a', 'b']);
    expect(tapOption('many', ['a', 'b'], ASK)).toEqual([ASK]); expect(tapOption('many', [ASK], 'a')).toEqual(['a']); expect(tapOption('one', ['a'], 'a')).toEqual([]);
    expect(missingOnJob(product, { qty: null, picks: {} })).toEqual(['size', 'must', '_qty']);
  });
  it('writes the Inbox message and the jobs', () => {
    const cfg: any = { shop: { print: { products: [product] } } };
    const p: any = printPayload(cfg, [job({ fin: ['lam', 'uv'] }), job({ must: [ASK] }, null, '75')], { contact: { name: 'Sam', phone: '1' }, design: 'Ready', notes: 'Hi' });
    expect(p).toMatchObject({ kind: 'brief', name: 'Sam', service: 'Cards, Cards', quantity: '100, 75' });
    expect(p.message).toContain('1. Cards · Quantity: 100\nSize: A4\nFinishing: Lamination, Spot UV'); expect(p.message).toContain('Must: Not sure, advise me');
    expect(p.brief.print.map((x: any) => x.qty)).toEqual([100, null]);
  });
  it('eleven standard products, both languages, unique ids, no prices, added once', () => {
    const cfg: any = { categories: [{ id: 'print' }] };
    expect(addStandard(cfg)).toBe(11); expect(addStandard(cfg)).toBe(0); normalizePrint(cfg);
    expect(shownProducts(cfg)).toHaveLength(11); expect(shownProducts(cfg, 'pf-cards')).toHaveLength(1);
    STANDARD().forEach((p: any) => { expect(p.instant).toBe(false); expect(p.title.en && p.title.ar && p.text.ar).toBeTruthy(); expect(new Set(p.groups.map((g: any) => g.id)).size).toBe(p.groups.length);
      p.groups.forEach((g: any) => { expect(g.label.ar).toBeTruthy(); g.options.forEach((o: any) => expect(o.label.en && o.label.ar).toBeTruthy()); }); });
  });
});
