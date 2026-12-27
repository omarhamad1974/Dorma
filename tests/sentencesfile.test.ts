import { describe, it, expect } from 'vitest';
import { missingLines, sentencesTemplate, readSentences, matchSentences, addSentences } from '../src/studio/sentencesfile.js';

const site = () => ({ categories: [
  { id: 'pp', kind: 'service', label: { en: 'Print & Production', ar: 'الطباعة' }, lines: [{ id: 'l1', text: { en: 'All your print in one place', ar: '' } }] },
  { id: 'digi', parent: 'pp', label: { en: 'Digital Printing', ar: 'الطباعة الرقمية' }, lines: [] },
  { id: 'full', parent: 'pp', label: { en: 'Boxes', ar: 'علب' }, lines: [{ id: 'l2', text: { en: 'A box', ar: 'علبة' } }] },
  { id: 'gone', parent: 'pp', off: true, label: { en: 'Bookings', ar: 'حجوزات' } },
  { id: 'office', label: 'Office photos' },
  { id: 'music', label: 'Music' },
] }) as any;
let n = 0; const uid = () => 'n' + ++n;

describe('short sentences in a file', () => {
  it('lists only what is missing', () => expect(missingLines(site()).map((x) => x.c.id)).toEqual(['pp', 'digi', 'office']));
  it('an untouched template changes nothing', () => {
    const cfg = site(), was = JSON.stringify(cfg);
    const read = matchSentences(cfg, readSentences(sentencesTemplate(cfg))); expect(read.every((x: any) => x.id)).toBe(true);
    const r = addSentences(cfg, read, uid);
    expect([r.added, r.filled]).toEqual([0, 0]); expect(JSON.stringify(cfg)).toBe(was);
  });
  it('a filled template goes to the right places, once', () => {
    const cfg = site();
    const md = sentencesTemplate(cfg).replace('1. EN: All your print in one place\n   AR:', '1. EN: All your print in one place\n   AR: كل مطبوعاتك في مكان واحد')
      .replace(/(<!-- digi -->[\s\S]*?)1\. EN:\n {3}AR:\n2\. EN:\n {3}AR:/, '$11. EN: Ready today\n   AR: جاهز اليوم\n2. EN:\n   AR: بالعربية فقط');
    const go = () => addSentences(cfg, matchSentences(cfg, readSentences(md)), uid);
    const r = go(); expect([r.added, r.filled, r.places]).toEqual([2, 1, 2]);
    expect(cfg.categories[0].lines).toEqual([{ id: 'l1', text: { en: 'All your print in one place', ar: 'كل مطبوعاتك في مكان واحد' } }]);
    expect(cfg.categories[1].lines.map((l: any) => l.text)).toEqual([{ en: 'Ready today', ar: 'جاهز اليوم' }, { en: '', ar: 'بالعربية فقط' }]);
    expect(go().added).toBe(0);
    r.undo(); expect(cfg.categories[1].lines).toEqual([]);
  });
  it('reads by name and without EN or AR marks', () => {
    const m = matchSentences(site(), readSentences('## Digital printing\n- Fast and sharp\n- سريعة ودقيقة\n- Another\n\n### Nobody\nHello'));
    expect(m.map((x: any) => x.id)).toEqual(['digi', '']);
    expect(m[0].entry.lines).toEqual([{ en: 'Fast and sharp', ar: 'سريعة ودقيقة' }, { en: 'Another', ar: '' }]);
  });
});
