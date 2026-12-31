import { describe, it, expect } from 'vitest';
import { num, nums, fit, pressSheets, cleanCosts, priceJob, priceTable, jobWords, writeCosts, readCosts, mergeCosts, costed, startRows, printRuns, readDate, sayDate, costChanges, addHistory } from '../src/studio/printcost.js';

/* made-up numbers, chosen so the sums can be done by hand */
const COSTS: any = {
  papers: [{ id: 'p1', name: 'Test paper', gsm: 130, w: 70, h: 100, cost: 4 }, { id: 'p2', name: 'Cover paper', gsm: 300, w: 70, h: 100, cost: 10 }],
  digital: [{ id: 'd1', name: 'Digi', w: 35, h: 50, edge: 0, colour: 2, black: 0.5, setup: 10, spare: 0 }],
  offset: [{ id: 'o1', name: 'Off', w: 50, h: 70, edge: 0, units: 4, plate: 50, setup: 0, run: 100, whole: true, spare: 100, waste: 0 }],
  finishing: [{ id: 'f1', name: 'Lamination', per: 'm2', each: 3, setup: '', min: 60 }, { id: 'f2', name: 'Folding', per: 'piece', each: 0.1, setup: 20, min: '' }, { id: 'f3', name: 'Cutting', per: 'job', each: '', setup: 30, min: '' }],
  binding: [{ id: 'b1', name: 'Stapled', per: 'piece', each: 0.5, setup: 0, min: '' }],
  materials: [{ id: 'm1', name: 'Banner', form: 'roll', rolls: '100, 150', m2: 10, print: 20 }, { id: 'm2', name: 'Foam', form: 'board', w: 120, h: 240, board: 100, print: 20 }, { id: 'm3', name: 'Plain', form: 'roll', m2: 10, print: 20 }],
  large: [{ id: 'l1', name: 'Eyelets', per: 'eyelet', each: 1 }, { id: 'l2', name: 'Hem', per: 'metre', each: 2 }],
  rules: { currency: 'EGP', margin: 50, bleed: 0, eyelet: 50 },
};
const sheet = { kind: 'sheet', w: 25, h: 35, qty: 1000, paper: 'p1', front: 4, back: 0 };
const by = (p: any, label: string) => p.lines.find((l: any) => l.label === label)?.amount;

describe('numbers people type', () => {
  it('reads English and Arabic digits, commas and units', () => {
    expect([num('1,250.5 EGP'), num('١٢٫٥'), num('0,3'), num('0'), num(''), num('-4'), num('abc'), num('.5')]).toEqual([1250.5, 12.5, 0.3, 0, null, null, null, 0.5]);
    expect(nums('100, 127، 152')).toEqual([100, 127, 152]);
  });
});
describe('fitting', () => {
  it('turns the piece when more fit', () => { expect(fit(70, 100, 25, 35)).toMatchObject({ n: 8, turned: true }); expect(fit(10, 10, 11, 5).n).toBe(0); });
  it('cuts the bought sheet to what the press takes', () => {
    const all = pressSheets({ w: 70, h: 100 }, { w: 35, h: 50 }); expect(all.some((s) => s.cut === 4 && s.w === 35 && s.h === 50)).toBe(true); expect(all.every((s) => s.cut >= 4)).toBe(true);
  });
});
describe('flat work', () => {
  it('digital: 2 on a 35 × 50 sheet, 500 clicks, 125 full sheets', () => {
    const p: any = priceJob(COSTS, { ...sheet, press: 'digital' });
    expect([by(p, 'Paper'), by(p, 'Printing'), by(p, 'Set-up'), p.cost, p.price]).toEqual([500, 1000, 10, 1510, 2265]);
  });
  it('offset: 4 on a 50 × 70 sheet, or 2 on a half of it: 600 small sheets cost less paper than 350 big ones', () => {
    const p: any = priceJob(COSTS, { ...sheet, press: 'o1' });
    expect([by(p, 'Paper'), by(p, 'Plates'), by(p, 'Printing'), p.cost]).toEqual([600, 200, 100, 900]);
  });
  it('takes the cheaper press for each quantity', () => {
    expect(priceTable(COSTS, sheet, [50, 5000]).map((r: any) => r.type)).toEqual(['digital', 'offset']);
    expect((priceJob(COSTS, sheet) as any).options.map((o: any) => o.id)).toEqual(['o1', 'd1']);
  });
  it('both sides share the plates when the sheet can be turned', () => {
    const both = { ...sheet, back: 4, press: 'o1' }; expect(by(priceJob(COSTS, both), 'Plates')).toBe(200); expect(by(priceJob(COSTS, both), 'Printing')).toBe(200);
    expect(by(priceJob({ ...COSTS, rules: { ...COSTS.rules, turn: false } }, both), 'Plates')).toBe(400);
    expect(by(priceJob(COSTS, { ...both, back: 1 }), 'Plates')).toBe(250);
  });
  it('two passes when the press has fewer colours', () => { const C = { ...COSTS, offset: [{ ...COSTS.offset[0], units: 2 }] }; expect(by(priceJob(C, { ...sheet, press: 'o1' }), 'Printing')).toBe(200); });
  it('finishing: smallest charge, set-up and once per job', () => {
    const p: any = priceJob(COSTS, { ...sheet, press: 'd1', qty: 100, finish: { f1: 1, f2: 1, f3: 1 } });
    expect([by(p, 'Lamination'), by(p, 'Folding'), by(p, 'Cutting')]).toEqual([60, 30, 30]); // 50 sheets × 0.175 m² × 3 = 26.25
    expect(by(priceJob(COSTS, { ...sheet, press: 'd1', finish: { f1: 2 } }), 'Lamination')).toBe(525); // both sides: 500 × 0.175 × 2 × 3
  });
  it('says so when nothing fits', () => { const p: any = priceJob(COSTS, { ...sheet, w: 90, h: 120 }); expect(p.ok).toBe(false); expect(p.gaps[0].words).toMatch(/does not fit/); });
});
describe('booklets', () => {
  const j = { kind: 'booklet', w: 17.5, h: 25, pages: 16, qty: 100, paper: 'p1', inside: 4, bind: 'b1' };
  it('digital: 4 spreads a copy, 2 on each sheet', () => { const p: any = priceJob(COSTS, { ...j, press: 'd1' }); expect(by(p, 'Inside printing')).toBe(800); expect(by(p, 'Inside paper')).toBe(200); expect(by(p, 'Stapled')).toBe(50); });
  it('offset: one form for every four spreads', () => {
    const runs = printRuns(cleanCosts(COSTS), COSTS.papers[0], { w: 35, h: 25, spreads: 4, qty: 100, front: 4, back: 4, label: '' }, 'o1'); expect([runs[0].plates, runs[0].sheets]).toEqual([8, 200]);
    const five = printRuns(cleanCosts(COSTS), COSTS.papers[0], { w: 35, h: 25, spreads: 5, qty: 100, front: 4, back: 4, label: '' }, 'o1'); expect([five[0].plates, five[0].sheets]).toEqual([12, 325]); // the fifth spread prints four times on its own sheet, turned
  });
  it('a cover on its own paper takes four pages out of the inside', () => { const p: any = priceJob(COSTS, { ...j, press: 'd1', coverPaper: 'p2', coverOut: 4, coverIn: 0 }); expect([by(p, 'Inside printing'), by(p, 'Cover printing')]).toEqual([600, 100]); });
  it('rounds the pages up to fours and asks for the binding', () => { const p: any = priceJob(COSTS, { ...j, pages: 14, bind: '' }); expect(p.notes.join()).toMatch(/16 pages/); expect(p.gaps.map((g: any) => g.words)).toEqual(['Choose the binding.']); });
});
describe('large prints', () => {
  it('uses the roll that wastes least', () => { const p: any = priceJob(COSTS, { kind: 'large', w: 300, h: 100, qty: 1, material: 'm1' }); expect([by(p, 'Banner'), by(p, 'Printing')]).toEqual([30, 60]); });
  it('pays for the strip of the roll that is lost', () => { expect(by(priceJob(COSTS, { kind: 'large', w: 300, h: 120, qty: 1, material: 'm1' }), 'Banner')).toBe(45); });
  it('joins strips when it is wider than the roll', () => { const p: any = priceJob(COSTS, { kind: 'large', w: 300, h: 200, qty: 1, material: 'm1' }); expect(p.notes.join()).toMatch(/2 strips/); expect(by(p, 'Banner')).toBe(60); });
  it('without roll widths, the print\'s own area', () => { expect(by(priceJob(COSTS, { kind: 'large', w: 300, h: 120, qty: 2, material: 'm3' }), 'Plain')).toBe(72); });
  it('whole boards', () => { expect(by(priceJob(COSTS, { kind: 'large', w: 60, h: 80, qty: 7, material: 'm2' }), 'Foam')).toBe(200); expect(by(priceJob(COSTS, { kind: 'large', w: 60, h: 80, qty: 6, material: 'm2' }), 'Foam')).toBe(100); });
  it('eyelets and hems go around the edge', () => { const p: any = priceJob(COSTS, { kind: 'large', w: 300, h: 100, qty: 2, material: 'm1', finish: { l1: 1, l2: 1 } }); expect([by(p, 'Eyelets'), by(p, 'Hem')]).toEqual([32, 32]); });
});
describe('the price', () => {
  const j = { ...sheet, press: 'o1' }, R = (r: any) => ({ ...COSTS, rules: { ...COSTS.rules, ...r } });
  it('margin on the cost; one for the kind of job, one for this job', () => { expect([(priceJob(COSTS, j) as any).price, (priceJob(R({ mSheet: 20 }), j) as any).price, (priceJob(R({ mSheet: 20 }), { ...j, margin: 0 }) as any).price]).toEqual([1350, 1080, 900]); });
  it('no margin yet: the cost is known, the price is not', () => { const p: any = priceJob(R({ margin: '' }), j); expect([p.costOk, p.ok, p.cost, p.price]).toEqual([true, false, 900, null]); });
  it('discount, smallest order, rounding, VAT', () => {
    const offs = [{ for: 'sheet', from: 500, pct: 10 }, { for: 'sheet', from: 5000, pct: 20 }, { for: 'large', from: 1, pct: 90 }];
    expect((priceJob(R({ offs }), j) as any).price).toBe(1215);
    expect((priceJob(R({ min: 2000 }), j) as any).price).toBe(2000); expect((priceJob(R({ offs, round: 100 }), j) as any).price).toBe(1300);
    const v: any = priceJob(R({ vat: 14, showVat: true }), j); expect([v.price, v.vat, v.total]).toEqual([1350, 189, 1539]); expect(v.each).toBeCloseTo(1.539); expect((priceJob(R({ vat: 14 }), j) as any).total).toBe(1350);
    expect((priceJob(R({ showVat: true }), j) as any).gaps[0].words).toBe('VAT (%)');
    expect((priceJob(R({ offs: [{ for: 'sheet', from: 1, pct: 60 }] }), j) as any).notes.join()).toMatch(/below the cost/);
  });
  it('an empty cost that is needed gives no price and says which', () => {
    const C = { ...COSTS, papers: [{ ...COSTS.papers[0], cost: '' }] }, p: any = priceJob(C, j); expect(p.price).toBe(null); expect(p.gaps[0]).toEqual({ words: 'Test paper · 130 gsm · 70 × 100: cost per sheet', where: ['papers', 'p1'] });
  });
  it('a press with empty costs never wins over one that is filled in', () => { const C = { ...COSTS, offset: [{ ...COSTS.offset[0], plate: '' }] }; expect((priceJob(C, sheet) as any).options[0].id).toBe('d1'); });
  it('0 counts as a real cost', () => { expect((priceJob({ ...COSTS, papers: [{ ...COSTS.papers[0], cost: 0 }] }, j) as any).ok).toBe(true); });
  it('nothing typed yet', () => { expect((priceJob({}, sheet) as any).gaps[0].words).toMatch(/Add a paper/); expect((priceJob(null, null) as any).ok).toBe(false); });
  it('the words for a client hold no cost, margin or press', () => { const w = jobWords(COSTS, priceJob(COSTS, j)); expect(w).toMatch(/Price: 1,350 EGP, before VAT/); expect(w).not.toMatch(/Off|margin|cost/i); expect(jobWords(COSTS, priceJob(COSTS, j), 'ar')).toMatch(/السعر/); });
});
describe('the file to fill in', () => {
  it('comes back as it went out', () => {
    const C = cleanCosts(COSTS), back = readCosts(writeCosts(C)); const bare = (c: any) => Object.fromEntries(Object.entries(cleanCosts(c)).filter(([k]) => k !== 'rules').map(([k, v]: any) => [k, v.map(({ id, ...r }: any) => r)]));
    expect(bare(back.costs)).toEqual(bare(C)); expect(back.costs.rules).toEqual({ currency: 'EGP', bleed: 0, eyelet: 50 }); expect(back.unknown).toEqual([]);
  });
  it('never asks for the margin, VAT or discounts', () => { expect(writeCosts(COSTS)).not.toMatch(/\| .*(margin|VAT|discount).*\|/i); });
  it('updates rows it knows, keeps their id and what the file left empty', () => {
    const f = readCosts('## 2. Papers\n| Paper | Weight (gsm) | Sheet width | Sheet height | Cost per sheet |\n|---|---|---|---|---|\n| test paper | 130 | 70 | 100 | ٥٫٥ |\n| New one | 90 | 70 | 100 | |\n## 3. Digital presses\n| Press | Colour click |\n| --- | --- |\n| Digi | 3 |');
    const m = mergeCosts(COSTS, f.costs); expect(m.papers.map((p: any) => [p.id === 'p1', p.cost])).toEqual([[true, 5.5], [false, 10], [false, '']]); expect(m.digital[0]).toMatchObject({ id: 'd1', colour: 3, black: 0.5 }); expect(m.rules.margin).toBe(50); expect(f.counts.papers).toEqual({ rows: 2, empty: 1 });
  });
  it('the usual names have no costs', () => { expect(startRows('papers').some((r: any) => costed('papers', r))).toBe(false); });
  it('a date on the file: older lists are kept, changed rows are marked', () => {
    expect(['26/12/2026', '2026-12-26', '26 Dec 2026', '٢٦/١٢/٢٠٢٦', '31/2/2026', 'soon', ''].map(readDate)).toEqual(['2026-12-26', '2026-12-26', '2026-12-26', '2026-12-26', '', '', '']); expect(sayDate('2026-12-26')).toBe('26 Dec 2026');
    const file = readCosts(writeCosts({ ...COSTS, papers: [{ ...COSTS.papers[0], cost: 5 }, COSTS.papers[1]], rules: { date: '2027-03-01' } })).costs;
    expect(costChanges(COSTS, file)).toMatchObject({ add: 0, change: [{ list: 'papers', from: 4, to: 5 }] });
    const m = mergeCosts(COSTS, file); expect([m.papers[0].at, m.papers[1].at, m.rules.date]).toEqual(['2027-03-01', undefined, '2027-03-01']);
    const h = addHistory([], COSTS, '2027-03-01T10:00:00Z'); expect(h.length).toBe(1); expect(h[0].costs.papers[0].cost).toBe(4); expect(addHistory([], {}, 'x')).toEqual([]);
  });
});
