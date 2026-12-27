import { describe, expect, it } from 'vitest';
import { tidy } from '../src/studio/printspeech';
import { cleanCosts } from '../src/studio/printcost';
import { choose, hear, newTalk, nextQuestion, priceTalk, sayJob, sayPrice, talkAbout } from '../src/studio/printvoice';

/* made-up costs: only the rules are tested here */
const paper = (id: string, name: string, gsm: number, w = 70, h = 100, cost = 10) => ({ id, name, gsm, w, h, cost });
const C = cleanCosts({
  papers: [paper('g150', 'Gloss coated', 150), paper('g150s', 'Gloss coated', 150, 32, 45, 9), paper('g300', 'Gloss coated', 300), paper('m150', 'Matte coated', 150), paper('m300', 'Matte coated', 300), paper('o80', 'Offset', 80), paper('k120', 'Kraft', 120), paper('k200', 'Kraft', 200)],
  digital: [{ id: 'd1', name: 'Digital 1', w: 32, h: 45, edge: 0.5, colour: 3, black: 1, setup: 10, spare: 2 }],
  offset: [{ id: 'f1', name: 'Offset 1', w: 50, h: 70, edge: 1, units: 4, plate: 50, setup: 100, run: 100, spare: 50, waste: 2 }],
  finishing: [{ id: 'lm', name: 'Matte lamination, one side', per: 'm2', each: 5 }, { id: 'lg', name: 'Gloss lamination, one side', per: 'm2', each: 5 }, { id: 'uv', name: 'Spot UV', per: 'sheet', each: 2 }, { id: 'rc', name: 'Rounded corners', per: 'piece', each: 0.1 }, { id: 'f1x', name: 'Folding, one fold', per: 'piece', each: 0.1 }, { id: 'f2x', name: 'Folding, two folds', per: 'piece', each: 0.2 }, { id: 'vel', name: 'Velvet touch', per: 'piece', each: 1 }],
  binding: [{ id: 'st', name: 'Stapled', per: 'piece', each: 1 }, { id: 'gl', name: 'Glued spine', per: 'piece', each: 3 }, { id: 'hc', name: 'Hard cover', per: 'piece', each: 30 }],
  materials: [{ id: 'bn', name: 'Banner', form: 'roll', rolls: [160, 320], m2: 30, print: 20 }, { id: 'vi', name: 'Sticker vinyl', form: 'roll', rolls: [127], m2: 40, print: 20 }],
  large: [{ id: 'hem', name: 'Hemming', per: 'metre', each: 2 }, { id: 'eye', name: 'Metal eyelets', per: 'eyelet', each: 1 }],
  rules: { currency: 'EGP', eyelet: 50 },
});
/** Says sentences one after another, each as the answer to the question before it. */
const talk = (...says: string[]) => { const t = newTalk() as any; let q: any = null, r: any = null; says.forEach((s) => { r = hear(C, t, s, q ? q.slot : ''); q = nextQuestion(C, t); }); return { t, j: t.job, q, r }; };

describe('numbers and units as people say them', () => {
  it.each([
    ['one thousand five hundred', '1500'], ['fifteen hundred', '1500'], ['two and a half thousand', '2500'], ['a hundred and fifty gsm', '150 gsm'], ['one fifty gloss', '150 gloss'], ['1,000 cards', '1000 cards'], ['A5 five hundred', 'a5 500'], ['a four one thousand', 'a 4 1000'],
    ['16 pages and 500 copies', '16 pages and 500 copies'], ['nine by five', '9 x 5'], ['9x5cm', '9 x 5 cm'], ['a metre and a half by one metre', '1.5 m x 1 m'], ['fourteen point eight by twenty one', '14.8 x 21'],
    ['خمسمية', '500'], ['ألف وخمسمية', '1500'], ['ألف ونص', '1500'], ['ألفين', '2000'], ['تلات تلاف', '3000'], ['٣ آلاف', '3000'], ['ميه وخمسين جرام', '150 gsm'], ['ثلاثمائة', '300'], ['خمسة وعشرين', '25'], ['ستاشر صفحة', '16 pages'], ['متر ونص في متر', '1.5 m x m'], ['مترين ونص', '2.5 m'], ['وشين', 'وشين'],
  ])('%s', (said, out) => { expect(tidy(said).trim()).toBe(out); });
});
describe('a whole job in one sentence', () => {
  it('flyers', () => { const { t, j, q } = talk('Five hundred A5 flyers, both sides, gloss 150, matte lamination'); expect(q).toBe(null); expect(j).toMatchObject({ kind: 'sheet', w: 14.8, h: 21, qty: 500, front: 4, back: 4, finish: { lm: 1 } }); expect(t.papers).toEqual(['g150', 'g150s']); });
  it('the same in Arabic', () => { const { t, j, q } = talk('خمسمية فلاير A5 وشين كوشيه لامع ١٥٠ جرام سلوفان مط'); expect(q).toBe(null); expect(j).toMatchObject({ kind: 'sheet', w: 14.8, h: 21, qty: 500, front: 4, back: 4, finish: { lm: 1 } }); expect(t.papers).toEqual(['g150', 'g150s']); });
  it('a booklet with its own cover', () => { const { j, q } = talk('200 copies of a 16 page A4 booklet, 150 gloss inside, 300 gloss cover, stapled, no finishing'); expect(q).toBe(null); expect(j).toMatchObject({ kind: 'booklet', w: 21, h: 29.7, pages: 16, qty: 200, coverPaper: 'g300', bind: 'st', finish: {} }); expect(['g150', 'g150s']).toContain(j.paper); });
  it('a booklet in Arabic', () => { const { j, q } = talk('ميتين كتيب ١٦ صفحة ايه فور الورق الداخلي كوشيه لامع ١٥٠ والغلاف كوشيه مط ٣٠٠ دبوس من غير تشطيب'); expect(q).toBe(null); expect(j).toMatchObject({ kind: 'booklet', pages: 16, qty: 200, coverPaper: 'm300', bind: 'st' }); });
  it('a large print', () => { const { j, q } = talk('two banners 3 by 2 metres with eyelets and hemming'); expect(q).toBe(null); expect(j).toMatchObject({ kind: 'large', w: 300, h: 200, qty: 2, material: 'bn', finish: { hem: 1, eye: 1 } }); });
  it('centimetres by metres', () => { expect(talk('one roll up 85 by 2 metres').j).toMatchObject({ w: 85, h: 200, qty: 1 }); expect(talk('رول اب خمسة وتمانين في مترين').j).toMatchObject({ w: 85, h: 200 }); });
  it('"hard cover" is a binding, not a cover paper', () => { const { t, j } = talk('100 booklets A5 32 pages hard cover'); expect(j.bind).toBe('hc'); expect(t.known.cover).toBeFalsy(); });
  it('colours and finishing on both sides', () => { expect(talk('500 cards 9 by 5 gloss 300, 4 over 1, rounded corners').j).toMatchObject({ front: 4, back: 1, finish: { rc: 1 } }); expect(talk('500 cards 9 by 5 gloss 300, one side, matte lamination on both sides').j).toMatchObject({ back: 0, finish: { lm: 2 } }); });
  it('finds a finishing the owner named', () => { expect(talk('500 cards 9 by 5 gloss 300 one side velvet touch').j.finish).toEqual({ vel: 1 }); });
});
describe('asking for what is missing', () => {
  it('one question at a time, in order', () => {
    const t = newTalk() as any, slots: string[] = []; let q: any = null;
    ['flyers', 'A5', 'a thousand', 'gloss', '150', 'two', 'none'].forEach((s) => { hear(C, t, s, q ? q.slot : ''); q = nextQuestion(C, t); slots.push(q ? q.slot : 'done'); });
    expect(slots).toEqual(['size', 'qty', 'paper', 'paper', 'sides', 'finish', 'done']); expect(t.job).toMatchObject({ qty: 1000, back: 4, finish: {} });
  });
  it('asks what is printed first and keeps the rest', () => { const { q } = talk('500 pieces A5'); expect(q.slot).toBe('kind'); const { j } = talk('500 pieces A5', 'flyers'); expect(j).toMatchObject({ qty: 500, w: 14.8 }); });
  it('offers the usual size, and never uses it unasked', () => { const a = talk('500 business cards'); expect(a.q.slot).toBe('size'); expect(a.q.say.en).toContain('9 by 5'); expect(talk('500 business cards', 'the usual').j).toMatchObject({ w: 9, h: 5 }); });
  it('an unclear paper is asked, not guessed', () => { const { q } = talk('ألف كارت تسعة في خمسة كوشيه ٣٠٠'); expect(q.slot).toBe('paper'); expect(q.options.map((o: any) => o.value.row)).toEqual(['g300', 'm300']); });
  it('says when a weight is not in the list', () => { const { q } = talk('500 A5 flyers kraft 160'); expect(q.slot).toBe('paper'); expect(q.say.en).toContain('160 gsm is not in your list'); expect(q.options).toHaveLength(2); });
  it('asks which lamination', () => { const { q } = talk('500 A5 flyers one side gloss 150 lamination'); expect(q.slot).toBe('finish'); expect(q.options.map((o: any) => o.value.row)).toEqual(['lm', 'lg']); expect(talk('500 A5 flyers one side gloss 150 lamination', 'matte').j.finish).toEqual({ lm: 1 }); });
  it('hears nothing in other talk', () => { const { r, t } = talk('hello there how are you'); expect(r.again).toBe(true); expect(t.kind).toBe(''); expect(t.misses).toBe(1); });
  it('tapping a choice does the same', () => { const { t, q } = talk('ألف كارت تسعة في خمسة كوشيه ٣٠٠'); choose(C, t, 'paper', q.options[1].value); expect(t.job.paper).toBe('m300'); expect(nextQuestion(C, t)!.slot).toBe('sides'); choose(C, t, 'sides', { front: 1, back: 1 }); choose(C, t, 'finish', { none: true }); expect(nextQuestion(C, t)).toBe(null); });
});
describe('changing it', () => {
  const first = '500 A5 flyers both sides gloss 150 matte lamination';
  it('one thing at a time', () => { expect(talk(first, 'make it a thousand').j).toMatchObject({ qty: 1000, w: 14.8, finish: { lm: 1 } }); expect(talk(first, 'without lamination').j).toMatchObject({ qty: 500, finish: {} }); expect(talk(first, 'change the paper to 300 gsm').j).toMatchObject({ paper: 'g300', qty: 500 }); expect(talk(first, 'one side only').j.back).toBe(0); expect(talk(first, 'make it A4').j).toMatchObject({ w: 21, qty: 500 }); });
  it('in Arabic', () => { expect(talk(first, 'خليها ألف').j.qty).toBe(1000); expect(talk(first, 'من غير سلوفان').j.finish).toEqual({}); expect(talk(first, 'خليها كوشيه مط').j.paper).toBe('m150'); });
  it('a new job forgets the old one', () => { const { t, j } = talk(first, '1000 cards 9 by 5 gloss 300'); expect(j).toMatchObject({ w: 9, qty: 1000, finish: {} }); expect(t.known.finish).toBeFalsy(); expect(talk(first, 'new job').t.kind).toBe(''); });
  it('starts from the job in the boxes', () => { const t = talkAbout(C, { kind: 'sheet', w: 21, h: 29.7, qty: 500, paper: 'g150', front: 4, back: 0, finish: {} }); hear(C, t, 'make it two thousand'); expect(t.job).toMatchObject({ qty: 2000, paper: 'g150', w: 21 }); expect(nextQuestion(C, t)).toBe(null); });
});
describe('the price', () => {
  it('uses the cheapest sheet size of the same paper', () => { const { t } = talk('100 A5 flyers one side gloss 150 no finishing'); const p = priceTalk(C, t); expect(p.costOk).toBe(true); const other = p.job.paper === 'g150' ? 'g150s' : 'g150'; expect(p.cost).toBeLessThanOrEqual(priceTalk(C, { ...t, papers: [other], job: { ...t.job, paper: other } }).cost); });
  it('says it is a cost until the margin is set', () => { const { t } = talk('100 A5 flyers one side gloss 150 no finishing'); expect(sayPrice(priceTalk(C, t), 'en')).toMatch(/^It costs you .* Egyptian pounds/); hear(C, t, 'margin 40 percent'); expect(sayPrice(priceTalk(C, t), 'en')).toMatch(/^The price is .* before VAT/); expect(sayPrice(priceTalk(C, t), 'ar')).toContain('جنيه'); });
  it('reads the job back in both languages', () => { const { t } = talk('500 A5 flyers both sides gloss 150 matte lamination'); expect(sayJob(C, t, 'en')).toBe('500 pieces, A5, both sides full colour, Gloss coated 150 gsm, matte lamination'); expect(sayJob(C, t, 'ar')).toBe('500 قطعة، A5، وشين ألوان، كوشيه لامع 150 جرام، سلوفان مط'); });
});
