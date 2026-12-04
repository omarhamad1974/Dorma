import { describe, expect, it } from 'vitest';
import {
  cleanGlossary, glossaryPrompt, glossaryForRequest, checkGlossary, swap, has, toCsv, importGlossary, mergeGlossary,
  filterTerms, newCandidates, glossaryDefaults, notesSummary, siteNamePairs, type Glossary,
} from '../supabase/functions/ai-write/glossary';
import { cleanRequest, systemPrompt, batchSystem, cleanBatch, type WriteRequest, type BatchRequest } from '../supabase/functions/ai-write/prompt';
import { requestBody } from '../src/studio/aitext';
import { batchRequest, applyBatch } from '../src/studio/translate';

const G = (o: Record<string, unknown> = {}): Glossary => cleanGlossary({
  terms: [
    { en: 'Booth Production', ar: 'تصميم وتنفيذ أجنحة المعارض', kind: 'exact', group: 'service', alsoEn: ['Stand Building'], alsoAr: ['بناء الأجنحة'] },
    { en: 'world-class', kind: 'avoid', insteadEn: 'dependable' },
    { en: 'synergy', kind: 'avoid' },
    { ar: 'زبائن', kind: 'avoid', insteadAr: 'عملاء' },
    { en: 'Pantone', kind: 'keep', group: 'brand', alsoAr: ['بانتون'] },
    { en: 'Dorma', ar: 'دورما', kind: 'exact', group: 'brand' },
  ],
  closings: [{ en: 'Talk to us about your next project.', ar: 'تواصلوا معنا بخصوص مشروعكم القادم.', where: 'social' }],
  tone: 'Say clients, not customers.',
  ...o,
});

describe('glossary cleaning', () => {
  it('fills defaults, drops empty rows and unknown values', () => {
    const g = cleanGlossary({ terms: [{}, { en: 'x', kind: 'weird', group: 'nope' }], closings: [{}], check: 'zzz' });
    expect(g.terms).toHaveLength(1);
    expect(g.terms[0]).toMatchObject({ kind: 'exact', group: 'general', on: true });
    expect(g.closings).toHaveLength(0);
    expect(g.check).toBe('fix');
    expect(g.enabled).toBe(true);
  });
  it('a never-translate term has no Arabic form', () => {
    expect(cleanGlossary({ terms: [{ en: 'Pantone', ar: 'بانتون', kind: 'keep' }] }).terms[0].ar).toBe('');
  });
  it('starts with the service names as the site writes them', () => {
    const d = glossaryDefaults();
    expect(d.terms.find((t) => t.en === 'Booth Production')?.ar).toBe('تصميم وتنفيذ أجنحة المعارض');
    expect(d.terms.find((t) => t.en === 'Dorma')?.ar).toBe('دورما');
    expect(d.closings).toEqual([]);
  });
});

describe('matching', () => {
  it('finds whole words only, any case and spacing', () => {
    expect(has('Our booth  production team', 'Booth Production')).toBe(true);
    expect(has('Boothproduction', 'Booth Production')).toBe(false);
    expect(has('synergyx', 'synergy')).toBe(false);
  });
  it('Arabic: joined و/ب/ل in front, alef and ya forms, short vowels', () => {
    expect(has('نقدم والتغليف أيضاً', 'التغليف')).toBe(true);
    expect(has('خدمة بالتغليف', 'التغليف')).toBe(true);
    expect(has('تصميم وتنفيذ اجنحة المعارض', 'تصميم وتنفيذ أجنحة المعارض')).toBe(true);
    expect(has('عُملاء', 'عملاء')).toBe(true);
  });
  it('never changes links, picture tokens or e-mail addresses', () => {
    const r = swap('See synergy at https://x.com/synergy and [[synergy]]', 'synergy', 'teamwork');
    expect(r.text).toBe('See teamwork at https://x.com/synergy and [[synergy]]');
    expect(r.n).toBe(1);
  });
  it('keeps ALL CAPS and a capital first letter', () => {
    expect(swap('World-class work. WORLD-CLASS.', 'world-class', 'dependable').text).toBe('Dependable work. DEPENDABLE.');
  });
  it('does not touch a shorter variant inside the approved name', () => {
    expect(swap('Booth Production and Production', 'Production', 'Booth Production').text).toBe('Booth Production and Booth Production');
  });
});

describe('prompt', () => {
  it('writes every rule, closing lines and tone', () => {
    const p = glossaryPrompt(G(), ['en', 'ar']);
    expect(p).toMatch(/GLOSSARY/);
    expect(p).toContain('"Booth Production" in English and "تصميم وتنفيذ أجنحة المعارض" in Arabic');
    expect(p).toContain('never "Stand Building", "بناء الأجنحة"');
    expect(p).toContain('never use "world-class"; write "dependable" instead');
    expect(p).toContain('"Pantone" is never translated');
    expect(p).toMatch(/CLOSING LINES: when the text needs/);
    expect(p).toContain('(for social media posts)');
    expect(p).toContain('Say clients, not customers.');
  });
  it('only the languages asked for', () => {
    const p = glossaryPrompt(G(), ['en']);
    expect(p).not.toContain('تصميم وتنفيذ');
  });
  it('closing lines can be switched off, and an off glossary says nothing', () => {
    expect(glossaryPrompt(G({ closingUse: 'never' }))).toMatch(/do not add a closing line/);
    expect(glossaryPrompt(G({ enabled: false }))).toBe('');
  });
  it('goes into the system prompt and the page translation rules', () => {
    const r = cleanRequest({ action: 'write', brief: 'booths', langs: ['en'], field: { label: 'T', kind: 'area' } }) as WriteRequest;
    r.glossary = glossaryPrompt(G(), r.langs);
    expect(systemPrompt(r)).toContain('GLOSSARY');
    const b = cleanBatch({ action: 'translateBatch', items: [{ id: '1', text: 'Hi' }] }) as BatchRequest;
    b.glossary = glossaryPrompt(G());
    expect(batchSystem(b)).toMatch(/any name the GLOSSARY below gives an Arabic form for[\s\S]*GLOSSARY \(/);
  });
});

describe('what goes with a request', () => {
  it('puts the terms named in the text first and drops switched-off ones', () => {
    const g = G(); g.terms[5].on = false;
    const r = glossaryForRequest(g, 'We build stands with Pantone colours')!;
    expect(r.terms[0].en).toBe('Pantone');
    expect(r.terms.some((t) => t.en === 'Dorma')).toBe(false);
  });
  it('nothing when the glossary is off or empty', () => {
    expect(glossaryForRequest(G({ enabled: false }), 'x')).toBeNull();
    expect(glossaryForRequest(cleanGlossary({}), 'x')).toBeNull();
  });
  it('the studio sends it with Write with AI and with Arabic for a page', () => {
    const body = requestBody({ action: 'write', langs: ['en'], text: {}, brief: 'Booth Production', field: { label: 'T', kind: 'text' }, glossary: G() });
    expect(body.glossary!.terms[0].en).toBe('Booth Production');
    const { body: b } = batchRequest([{ id: '1', kind: 'text', label: 'T', en: 'Booth Production' }], { glossary: G() });
    expect(b.glossary!.terms[0].en).toBe('Booth Production');
  });
});

describe('checking what came back', () => {
  it('fixes other spellings and never-use words with a replacement', () => {
    const r = checkGlossary(G(), { en: 'World-class stand building by our team.', ar: 'نخدم الزبائن في بناء الأجنحة' });
    expect(r.text.en).toBe('Dependable Booth Production by our team.');
    expect(r.text.ar).toContain('نخدم العملاء'); // "ال" in front is kept
    expect(r.text.ar).toContain('تصميم وتنفيذ أجنحة المعارض');
    expect(r.notes.filter((n) => n.type === 'fixed').length).toBeGreaterThanOrEqual(3);
  });
  it('lists never-use words without a replacement', () => {
    const r = checkGlossary(G(), { en: 'Real synergy.' });
    expect(r.text.en).toBe('Real synergy.');
    expect(r.notes[0]).toMatchObject({ type: 'check', from: 'synergy' });
  });
  it('flags a name the other language has and this one lacks', () => {
    const r = checkGlossary(G(), { ar: 'نصمم أجنحة جميلة' }, { en: 'We do Booth Production.' });
    expect(r.notes.some((n) => n.type === 'check' && n.lang === 'ar' && n.to === 'تصميم وتنفيذ أجنحة المعارض')).toBe(true);
  });
  it('keeps never-translate names in Latin letters', () => {
    const r = checkGlossary(G(), { en: 'Pantone colours', ar: 'ألوان بانتون' });
    expect(r.text.ar).toBe('ألوان Pantone');
  });
  it('flag mode changes nothing; off mode says nothing', () => {
    const t = { en: 'World-class work' };
    const f = checkGlossary(G({ check: 'flag' }), t);
    expect(f.text.en).toBe('World-class work');
    expect(f.notes[0].type).toBe('check');
    expect(checkGlossary(G({ check: 'off' }), t).notes).toEqual([]);
  });
  it('a correct text has no notes', () => {
    const r = checkGlossary(G(), { en: 'Dorma does Booth Production.', ar: 'دورما تقدم تصميم وتنفيذ أجنحة المعارض.' });
    expect(r.notes).toEqual([]);
    expect(notesSummary(r.notes)).toMatch(/follows/);
  });
  it('page translation fixes the Arabic before it is written in', () => {
    const obj: Record<string, unknown> = { title: 'Stand Building' };
    const box = { id: '1', kind: 'text', label: 'Title', en: 'Booth Production', obj, key: 'title', where: 'Page' };
    const got = applyBatch([box], { 1: 'بناء الأجنحة' }, { 1: [] }, G());
    expect(got.filled).toHaveLength(1);
    expect(JSON.stringify(obj)).toContain('تصميم وتنفيذ أجنحة المعارض');
    expect(got.words[0].notes[0].type).toBe('fixed');
  });
});

describe('import, export, search', () => {
  it('CSV round trip with quotes, commas and Arabic', () => {
    const g = G();
    g.terms[0].note = 'Use "booth", not stand, for exhibitions';
    const back = importGlossary(toCsv(g), 'x.csv');
    if (typeof back === 'string') throw new Error(back);
    expect(back.terms).toHaveLength(g.terms.length);
    expect(back.terms[0]).toMatchObject({ en: 'Booth Production', ar: 'تصميم وتنفيذ أجنحة المعارض', note: 'Use "booth", not stand, for exhibitions', alsoEn: ['Stand Building'] });
    expect(back.closings[0]).toMatchObject({ where: 'social' });
  });
  it('reads a simple two-column sheet and JSON', () => {
    const a = importGlossary('Packaging,التغليف\nSignage,اللافتات');
    expect(typeof a !== 'string' && a.terms.map((t) => t.ar)).toEqual(['التغليف', 'اللافتات']);
    const j = importGlossary(JSON.stringify(G()), 'g.json');
    expect(typeof j !== 'string' && j.terms.length).toBe(6);
    expect(importGlossary('', 'x.csv')).toMatch(/empty/);
  });
  it('merging updates matching English and adds the rest', () => {
    const m = mergeGlossary(G(), { terms: cleanGlossary({ terms: [{ en: 'booth production', ar: 'جديد' }, { en: 'New', ar: 'جديد' }] }).terms });
    expect(m).toMatchObject({ added: 1, updated: 1 });
    expect(m.glossary.terms[0].ar).toBe('جديد');
  });
  it('search by either language, group and rule', () => {
    const g = G();
    expect(filterTerms(g.terms, 'أجنحة').map((t) => t.en)).toEqual(['Booth Production']);
    expect(filterTerms(g.terms, '', 'brand').length).toBe(2);
    expect(filterTerms(g.terms, '', '', 'avoid').length).toBe(3);
  });
  it('names from the site that are missing', () => {
    const cfg = { pages: [
      { id: 'home', title: { en: 'Home', ar: 'الرئيسية' } },
      { id: 'packaging', title: { en: 'Packaging', ar: 'التغليف' }, sections: [{ type: 'services', groups: [{ title: { en: 'Agency', ar: 'الوكالة' }, items: [{ title: { en: 'Booth Production', ar: 'x' } }, { title: 'English only' }] }] }] },
    ] };
    const pairs = siteNamePairs(cfg);
    expect(pairs.map((p) => p.en)).toEqual(['Packaging', 'Agency', 'Booth Production']);
    expect(newCandidates(G().terms, pairs).map((p) => p.en)).toEqual(['Packaging', 'Agency']);
  });
});
