import { describe, expect, it } from 'vitest';
import { findBoxes, planArabic, readBox, writeArabic, protect, restore, lostNumbers, batches, batchRequest, applyBatch, summaryLine, hasWords } from '../src/studio/translate';
import { cleanBatch, batchBody, readBatch, batchSystem, BATCH_LIMITS } from '../supabase/functions/ai-write/prompt';
import { SECTION_TYPES } from '../src/studio/data';
import { hideEyebrows } from '../src/studio/eyebrows';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const page = (): Any => ({
  id: 'about', title: 'About us', sections: [
    { id: 's1', type: 'hero', num: '01', eyebrow: 'Since 2000', title: { en: 'We print', ar: 'نطبع' }, lede: 'Offset and digital printing.', button: { label: 'Get a quote', action: { type: 'page', target: 'contact' } }, media: 'm-1', flowId: 'f1' },
    { id: 's2', type: 'heroCarousel', slides: [{ eyebrow: 'One', title: 'First slide', lede: '' }, { eyebrow: '', title: 'Second', lede: 'See https://dorma.ae for 25 years of work' }] },
    { id: 's3', type: 'accordion', eyebrow: 'Services', items: [{ title: 'Booths', tags: ['Print', 'Build'], text: 'We build booths.', more: { label: 'More', action: {} } }] },
    { id: 's4', type: 'block', blockId: 'b1' },
    { id: 's5', type: 'quotes', items: [{ quote: 'Great work', name: 'Sara Ali', role: 'Marketing lead' }] },
  ],
});

describe('finding the boxes of a page or modal', () => {
  it('lists visitor text, skips names, numbers, links and linked blocks', () => {
    const { boxes, linked } = findBoxes('page', page(), SECTION_TYPES);
    const labels = boxes.map((b) => b.label);
    expect(linked).toBe(1);
    expect(labels).toContain('Page title');
    expect(boxes.find((b) => b.key === 'eyebrow' && b.en === 'Since 2000')).toBeTruthy();
    expect(boxes.find((b) => b.key === 'label' && b.en === 'Get a quote')).toBeTruthy(); // button words
    expect(boxes.some((b) => b.key === 'num' || b.key === 'name' || b.key === 'media' || b.key === 'flowId')).toBe(false);
    expect(boxes.find((b) => b.key === 'tags')!.en).toBe('Print\nBuild');
    expect(boxes.find((b) => b.key === 'title' && b.en === 'We print')!.ar).toBe('نطبع');
  });
  it('covers a modal\'s own boxes and its sections', () => {
    const md: Any = { id: 'md1', type: 4, name: 'Studio name', kicker: 'Services', title: 'What we do', text: 'All in house', caption: [{ en: 'One', ar: '' }], services: [{ title: 'Print', text: 'Brief', subs: [{ title: 'Signage', action: {} }], link: { label: 'Open', action: {} } }], more: { label: 'More', action: {} },
      sections: [{ id: 'x', type: 'about', eyebrow: 'Hi', text: 'Hello there' }] };
    const { boxes } = findBoxes('modal', md, SECTION_TYPES);
    const en = boxes.map((b) => b.en);
    expect(en).toEqual(expect.arrayContaining(['Services', 'What we do', 'All in house', 'One', 'Print', 'Brief', 'Open', 'More', 'Hi', 'Hello there', 'Signage']));
    expect(en).not.toContain('Studio name');
  });
});

describe('which boxes get Arabic', () => {
  it('keeps existing Arabic unless overwrite is on, and skips boxes without words', () => {
    const { boxes } = findBoxes('page', page(), SECTION_TYPES);
    const a = planArabic(boxes);
    expect(a.todo.some((b) => b.en === 'We print')).toBe(false);
    expect(a.kept.some((b) => b.en === 'We print')).toBe(true);
    const b = planArabic(boxes, { overwrite: true });
    expect(b.todo.some((x) => x.en === 'We print')).toBe(true);
    expect(hasWords('2000')).toBe(false); expect(hasWords('01 · 2026')).toBe(false); expect(hasWords('Print')).toBe(true);
  });
  it('splits the work into small batches', () => {
    const todo = Array.from({ length: 45 }, (_, i) => ({ id: 'b' + i, en: 'x'.repeat(100) })) as Any[];
    expect(batches(todo, { items: 20 }).map((b) => b.length)).toEqual([20, 20, 5]);
    expect(batches(todo, { items: 99, chars: 1000 })[0].length).toBe(10);
  });
});

describe('reading and writing a box', () => {
  it('keeps the English and adds Arabic in the box\'s own shape', () => {
    const o: Any = { a: 'Hello', b: { en: 'Hi', ar: '' }, c: ['One', 'Two'], d: [{ en: 'A', ar: '' }, { en: 'B', ar: '' }] };
    writeArabic(o, 'a', 'text', 'مرحبا'); expect(o.a).toEqual({ en: 'Hello', ar: 'مرحبا' });
    writeArabic(o, 'b', 'text', 'أهلا'); expect(o.b).toEqual({ en: 'Hi', ar: 'أهلا' });
    writeArabic(o, 'c', 'strings', 'واحد\nاثنان'); expect(o.c).toEqual({ en: ['One', 'Two'], ar: ['واحد', 'اثنان'] });
    writeArabic(o, 'd', 'strings', 'أ\nب'); expect(o.d).toEqual([{ en: 'A', ar: 'أ' }, { en: 'B', ar: 'ب' }]);
    expect(readBox({ en: ['x', 'y'], ar: [] }, 'strings')).toEqual({ en: 'x\ny', ar: '' });
  });
});

describe('protecting links, pictures and numbers', () => {
  it('swaps links and picture tokens for markers and puts them back', () => {
    const p = protect('See [our work](https://dorma.ae/work) and [[m-1|Booth]] or mail info@dorma.ae');
    expect(p.text).not.toMatch(/dorma\.ae|m-1/);
    expect(p.keep.length).toBe(3);
    const back = restore(p.text.replace('See', 'شاهد'), p.keep);
    expect(back).toContain('(https://dorma.ae/work)'); expect(back).toContain('[[m-1|Booth]]'); expect(back).toContain('info@dorma.ae');
    expect(restore('nothing here', p.keep)).toBeNull();
  });
  it('notices numbers the Arabic lost (Arabic digits count)', () => {
    expect(lostNumbers('Since 2000, 25 years', 'منذ ٢٠٠٠، 25 عامًا')).toEqual([]);
    expect(lostNumbers('Since 2000, 25 years', 'منذ عام 2000')).toEqual(['25']);
  });
});

describe('a batch round trip', () => {
  it('fills good answers, refuses broken ones and reports numbers to check', () => {
    const pg = page();
    const { boxes } = findBoxes('page', pg, SECTION_TYPES);
    const todo = planArabic(boxes).todo;
    const { body, keeps } = batchRequest(todo, { context: 'Website page: About us', ai: { brand: 'Dorma' } });
    expect(body.action).toBe('translateBatch');
    expect(JSON.stringify(body.items)).not.toContain('https://dorma.ae');
    const items: Record<string, string> = {};
    body.items.forEach((it: Any) => { items[it.id] = 'نص ' + it.text.replace(/[A-Za-z]+/g, 'ع'); });
    const tags = todo.find((b) => b.key === 'tags')!; items[tags.id] = 'طباعة'; // one line short
    const title = todo.find((b) => b.label === 'Page title')!; items[title.id] = 'About';  // not Arabic
    const r = applyBatch(todo, items, keeps);
    expect(r.failed.map((f) => f.box.id).sort()).toEqual([tags.id, title.id].sort());
    expect(pg.title).toBe('About us');
    expect(pg.sections[0].eyebrow).toEqual({ en: 'Since 2000', ar: expect.stringContaining('2000') });
    expect(pg.sections[0].button.label.en).toBe('Get a quote');
    expect(pg.sections[1].slides[1].lede.ar).toContain('https://dorma.ae');
    expect(pg.sections[0].title).toEqual({ en: 'We print', ar: 'نطبع' }); // existing Arabic untouched
    expect(summaryLine({ filled: 3, kept: 1, failed: 2, linked: 1 })).toBe('3 boxes filled, 1 box already in Arabic kept, 2 boxes left for you, 1 linked saved section skipped (translate it under Saved sections)');
  });
});

describe('ai-write translateBatch', () => {
  it('checks the batch', () => {
    expect(cleanBatch({ action: 'translateBatch', items: [] })).toMatch(/nothing/i);
    expect(cleanBatch({ action: 'translateBatch', items: Array.from({ length: BATCH_LIMITS.items + 1 }, (_, i) => ({ id: 'b' + i, text: 'x' })) })).toMatch(/at most/);
    const r = cleanBatch({ action: 'translateBatch', items: [{ id: 'b0', kind: 'text', label: 'Title', text: 'Hello' }, { id: 'b1', text: '  ' }] });
    expect(typeof r).toBe('object');
    expect((r as Any).items.length).toBe(1);
  });
  it('asks for names, numbers and markers to stay, and never invents facts', () => {
    const r = cleanBatch({ action: 'translateBatch', items: [{ id: 'b0', kind: 'strings', label: 'Tags', text: 'a\nb' }] }) as Any;
    const sys = batchSystem(r);
    expect(sys).toMatch(/⟦1⟧/); expect(sys).toMatch(/Western digits/); expect(sys).toMatch(/Latin letters/); expect(sys).toMatch(/NEVER add/);
    const body = batchBody(r, 'gemini-2.5-flash') as Any;
    expect(body.generationConfig.thinkingConfig.thinkingBudget).toBe(0);
    expect(body.contents[0].parts[0].text).toContain('same number of lines');
  });
  it('reads the answer and drops ids it did not send', () => {
    const r = cleanBatch({ action: 'translateBatch', items: [{ id: 'b0', kind: 'text', label: 'Title', text: 'Hello' }] }) as Any;
    const json = { candidates: [{ content: { parts: [{ text: JSON.stringify({ items: [{ id: 'b0', ar: '"مرحبا"' }, { id: 'zz', ar: 'x' }] }) }] } }] };
    expect(readBatch(r, json)).toEqual({ items: { b0: 'مرحبا' } });
    expect(readBatch(r, { promptFeedback: { blockReason: 'x' } })).toEqual({ error: 'blocked' });
  });
});

describe('hide all eyebrows on a page or modal', () => {
  it('empties eyebrows, numbers, slide eyebrows and card labels for drawing, and keeps the saved words', () => {
    const sec: Any = { id: 'a', type: 'heroCarousel', num: '01', eyebrow: 'Hello', title: 'T', slides: [{ eyebrow: 'One', title: 'x' }], items: [{ kicker: 'K', title: 'c' }] };
    const out = hideEyebrows(sec) as Any;
    expect(out.eyebrow).toBe(''); expect(out.num).toBe(''); expect(out.slides[0].eyebrow).toBe(''); expect(out.items[0].kicker).toBe('');
    expect(out.title).toBe('T');
    expect(sec.eyebrow).toBe('Hello'); expect(sec.slides[0].eyebrow).toBe('One'); expect(sec.items[0].kicker).toBe('K');

  });
});
