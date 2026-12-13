import { describe, expect, it } from 'vitest';
import { findBoxes, applyBatch } from '../src/studio/translate';
import { fillPlan, boxRole, writeEnglish, nearText, pageContext, writeBatches, writeRequest, applyEnglish, arabicBoxes, keepRows, rowReady, planCounts, planLine, requestsNeeded } from '../src/studio/fillmissing';
import { cleanFill, fillSystem, fillUser, fillBody, readFill, FILL_LIMITS } from '../supabase/functions/ai-write/prompt';
import { GAP } from '../supabase/functions/ai-write/prompt';
import { SECTION_TYPES } from '../src/studio/data';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const page = (): Any => ({
  id: 'booths', title: 'Booth production', sections: [
    { id: 's1', type: 'hero', eyebrow: '', title: { en: 'Booths that stand out', ar: '' }, lede: '', button: { label: '', action: { type: 'page', target: 'contact' } } },
    { id: 's3', type: 'accordion', eyebrow: 'Steps', title: '', items: [
      { title: 'Design', text: '' },
      { title: { en: '', ar: 'التصنيع' }, text: { en: '', ar: 'نصنع الجناح في ورشتنا.' } },
    ] },
    { id: 's5', type: 'quotes', items: [{ quote: '', name: '', role: '' }] },
    { id: 's6', type: 'hero', hidden: true, title: '', lede: '' },
    { id: 's4', type: 'block', blockId: 'b1' },
  ],
});
const find = (p: Any, what: Any = 'page') => findBoxes(what, p, SECTION_TYPES);
const rowFor = (rows: Any[], where: string, key: string) => rows.find((r) => r.box.where.includes(where) && r.box.key === key);

describe('which boxes get filled', () => {
  it('writes empty main boxes, offers optional ones unticked, never writes facts, skips hidden and linked blocks', () => {
    const p = page();
    const { boxes, linked } = find(p);
    expect(linked).toBe(1);
    const { rows, facts, hiddenLeft } = fillPlan(boxes);
    const lede = rows.find((r) => r.box.obj === p.sections[0] && r.box.key === 'lede');
    expect(lede).toMatchObject({ step: 'write', on: true, role: 'main' });
    const eyebrow = rows.find((r) => r.box.obj === p.sections[0] && r.box.key === 'eyebrow');
    expect(eyebrow).toMatchObject({ step: 'write', on: false, role: 'optional' });
    const btn = rows.find((r) => r.box.obj === p.sections[0].button);
    expect(btn).toMatchObject({ on: false, role: 'optional' });
    expect(facts.map((b: Any) => b.key)).toEqual(expect.arrayContaining(['quote', 'role']));
    expect(rows.some((r) => r.box.key === 'quote')).toBe(false);
    expect(hiddenLeft).toBeGreaterThan(0);
    expect(rows.some((r) => r.box.sec === p.sections[3])).toBe(false);
  });

  it('puts English in from the Arabic when only the Arabic is filled', () => {
    const p = page();
    const { rows } = fillPlan(find(p).boxes);
    const t = rows.find((r) => r.box.obj === p.sections[1].items[1] && r.box.key === 'title');
    expect(t).toMatchObject({ step: 'fromAr', on: true });
  });

  it('asks for Arabic where the English is there and the Arabic is not', () => {
    const p = page();
    const { rows } = fillPlan(find(p).boxes);
    const t = rows.find((r) => r.box.obj === p.sections[0] && r.box.key === 'title');
    expect(t).toMatchObject({ step: 'ar', on: true });
    expect(fillPlan(find(p).boxes, { arabic: false }).rows.some((r) => r.step === 'ar')).toBe(false);
  });

  it('can include optional boxes and hidden sections', () => {
    const p = page();
    const { rows, hiddenLeft } = fillPlan(find(p).boxes, { optional: true, hidden: true });
    expect(hiddenLeft).toBe(0);
    expect(rows.filter((r) => r.step === 'write').every((r) => r.on)).toBe(true);
    expect(rows.some((r) => r.box.sec === p.sections[3])).toBe(true);
  });

  it('works on one section', () => {
    const p = page();
    const { boxes } = find(p.sections[1], 'section');
    const { rows } = fillPlan(boxes);
    expect(rows.every((r) => r.box.sec === p.sections[1])).toBe(true);
    expect(rows.find((r) => r.box.key === 'text' && r.box.obj === p.sections[1].items[0])).toMatchObject({ step: 'write' });
  });

  it('knows what a box is for', () => {
    expect(boxRole({ key: 'title' })).toBe('main');
    expect(boxRole({ key: 'eyebrow' })).toBe('optional');
    expect(boxRole({ key: 'label', parent: {} })).toBe('optional');
    expect(boxRole({ key: 'lede', label: 'Subtitle (optional)' })).toBe('optional');
    expect(boxRole({ key: 'num' })).toBe('fact');
    expect(boxRole({ key: 'name' })).toBe('fact');
  });
});

describe('writing the English', () => {
  it('keeps the Arabic and the shape of the box', () => {
    const a: Any = { t: '' }; writeEnglish(a, 't', 'text', 'Hello'); expect(a.t).toBe('Hello');
    const b: Any = { t: { en: '', ar: 'مرحبا' } }; writeEnglish(b, 't', 'text', 'Hello'); expect(b.t).toEqual({ en: 'Hello', ar: 'مرحبا' });
    const c: Any = { t: [] }; writeEnglish(c, 't', 'strings', 'One\n- Two\n'); expect(c.t).toEqual(['One', '- Two']);
    const d: Any = { t: { en: [], ar: ['أ', 'ب'] } }; writeEnglish(d, 't', 'strings', 'A\nB'); expect(d.t).toEqual({ en: ['A', 'B'], ar: ['أ', 'ب'] });
  });

  it('gives each box the words around it and the whole page as context', () => {
    const p = page();
    const { boxes } = find(p);
    const text = boxes.find((b: Any) => b.obj === p.sections[1].items[0] && b.key === 'text');
    expect(nearText(text, boxes)).toContain('Design');
    expect(nearText(text, boxes)).toContain('Steps');
    const ctx = pageContext(boxes, ['Page: Booth production']);
    expect(ctx.split('\n')[0]).toBe('Page: Booth production');
    expect(ctx).toContain('Booths that stand out');
    expect(pageContext(boxes, [], 50).length).toBeLessThanOrEqual(50);
  });

  it('builds the request and reads the answer into scratch copies only', () => {
    const p = page();
    const { rows } = fillPlan(find(p).boxes);
    const todo = rows.filter((r) => r.on && r.step !== 'ar');
    const parts = writeBatches(todo, { items: 2 });
    expect(parts.length).toBe(Math.ceil(todo.length / 2));
    const req = writeRequest(todo, { context: 'Page: Booths', brief: 'Exhibitions', tune: { tone: 'friendly' }, general: true, ai: { brand: 'Dorma', model: 'lite' } });
    expect(req).toMatchObject({ action: 'writeBatch', brief: 'Exhibitions', general: true, model: 'lite' });
    const fromAr = req.items.find((i: Any) => i.ar);
    expect(fromAr.ar).toBe('التصنيع');
    const lede = rowFor(todo, 'Page header', 'lede') || todo.find((r) => r.box.key === 'lede');
    const got = applyEnglish(todo, { [lede.id]: 'Design, build and set up. ' + GAP });
    expect(got.done).toEqual([lede]);
    expect(lede.gap).toBe(true);
    expect(p.sections[0].lede).toBe(''); // nothing in the page yet
    expect(todo.filter((r) => r !== lede).every((r) => r.why)).toBe(true);
  });
});

describe('Arabic after the English, then keeping the ticked rows', () => {
  it('translates both the new English and the boxes that only missed Arabic, and keeps what is ticked', () => {
    const p = page();
    const { rows } = fillPlan(find(p).boxes);
    const on = rows.filter((r) => r.on);
    const lede = on.find((r) => r.box.obj === p.sections[0] && r.box.key === 'lede');
    const title = on.find((r) => r.box.obj === p.sections[0] && r.box.key === 'title');
    const fromAr = on.find((r) => r.step === 'fromAr' && r.box.key === 'title');
    applyEnglish(on.filter((r) => r.step !== 'ar'), { [lede.id]: 'We design and build booths.', [fromAr.id]: 'Fabrication' });
    const ar = arabicBoxes(on);
    expect(ar.map((b: Any) => b.row)).toEqual(expect.arrayContaining([lede, title]));
    expect(ar.some((b: Any) => b.row === fromAr)).toBe(false); // its Arabic is already there
    const res = applyBatch(ar, { [lede.id]: 'نصمم الأجنحة ونبنيها.', [title.id]: 'أجنحة تلفت الأنظار' }, {});
    res.filled.forEach((b: Any) => { b.row.ar = b.ar; });
    expect(rowReady(lede) && rowReady(title) && rowReady(fromAr)).toBe(true);
    title.on = false;
    const n = keepRows(on);
    expect(n).toBe(2);
    expect(p.sections[0].lede).toEqual({ en: 'We design and build booths.', ar: 'نصمم الأجنحة ونبنيها.' });
    expect(p.sections[1].items[1].title).toEqual({ en: 'Fabrication', ar: 'التصنيع' });
    expect(p.sections[0].title).toEqual({ en: 'Booths that stand out', ar: '' }); // unticked: left as it was
  });

  it('counts and words', () => {
    const p = page();
    const { rows } = fillPlan(find(p).boxes);
    const c = planCounts(rows);
    expect(c.total).toBe(c.write + c.fromAr + c.ar);
    expect(planLine({ write: 1, fromAr: 2, ar: 0, total: 3 })).toBe('1 empty English box written, 2 boxes put into English from their Arabic');
    expect(requestsNeeded(rows, { arabic: false })).toBe(1);
    expect(requestsNeeded(rows)).toBe(2);
  });
});

describe('ai-write writeBatch', () => {
  const body = { action: 'writeBatch', items: [{ id: 'b1', kind: 'text', label: 'Title', where: 'Page header', near: 'Text: we build booths' }, { id: 'b2', kind: 'nope', label: '', ar: 'نص' }],
    context: 'Page: Booths', brief: 'Exhibitions', tune: { tone: 'friendly', length: 'bogus' }, general: false, brand: 'Dorma' };

  it('cleans the request', () => {
    const r = cleanFill(body) as Any;
    expect(r.items).toHaveLength(2);
    expect(r.items[1]).toMatchObject({ kind: 'area', label: 'Text', ar: 'نص' });
    expect(r.tune).toEqual({ tone: 'friendly' });
    expect(cleanFill({ action: 'writeBatch', items: [] })).toBe('There is nothing to fill.');
    expect(cleanFill({ action: 'writeBatch', items: Array.from({ length: FILL_LIMITS.items + 1 }, (_, i) => ({ id: 'x' + i })) })).toMatch(/at most/);
    expect(cleanFill({ action: 'translateBatch', items: [{ id: 'a' }] })).toBe('Unknown action.');
  });

  it('asks for facts only from the page, placeholders for the rest, and English from Arabic where given', () => {
    const r = cleanFill(body) as Any;
    const sys = fillSystem(r), user = fillUser(r);
    expect(sys).toContain(GAP);
    expect(sys).toMatch(/Never invent clients/);
    expect(sys).toMatch(/friendly|warm/i);
    expect(user).toContain('[id b1] Page header › Title');
    expect(user).toContain('Near it: Text: we build booths');
    expect(user).toContain('ARABIC (put into English): نص');
    expect(user).toContain('BRIEF FROM THE EDITOR:');
    const gb = fillBody(r, 'gemini-2.5-flash') as Any;
    expect(gb.generationConfig.thinkingConfig).toEqual({ thinkingBudget: 0 });
    expect(fillSystem({ ...r, general: true })).toMatch(/general knowledge/);
  });

  it('reads the answer, dropping ids it did not send and tidying one-line boxes', () => {
    const r = cleanFill(body) as Any;
    const json = { candidates: [{ content: { parts: [{ text: '{"items":[{"id":"b1","en":"\\"Booths that\\nstand out\\""},{"id":"zz","en":"x"},{"id":"b2","en":"Text"}]}' }] } }] };
    expect(readFill(r, json)).toEqual({ items: { b1: 'Booths that stand out', b2: 'Text' } });
    expect(readFill(r, { promptFeedback: { blockReason: 'SAFETY' } })).toEqual({ error: 'blocked' });
    expect(readFill(r, { candidates: [{ content: { parts: [{ text: 'nope' }] } }] })).toEqual({ error: 'empty' });
  });
});
