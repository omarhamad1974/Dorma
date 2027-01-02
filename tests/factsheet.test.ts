import { describe, expect, it } from 'vitest';
import { STARTER, normalize } from '../src/studio/data';
import { sheetBlanks, companyFor, withCompany, sheetMarkdown, parseSheet, sheetChanges, applySheet, sheetMissing, sheetSize } from '../src/studio/factsheet';
import { applyBrand } from '../src/studio/sitekits';
import { briefFrom, buildWebsite, makeHomes, rootsFor } from '../src/studio/sitemaker';
import { cleanCompany, sheetBlock, whoFor, arabicName } from '../supabase/functions/ai-write/company';
import { cleanRequest, systemPrompt, batchSystem, fillSystem, hasGap } from '../supabase/functions/ai-write/prompt';
import { articleSystem, cleanArticle, cleanTopics, topicsBody } from '../supabase/functions/ai-write/articlewrite';
import { serviceSystem, cleanService } from '../supabase/functions/ai-write/servicewrite';
import { slideIdeasSystem, cleanSlideIdeas } from '../supabase/functions/ai-write/slideideas';
import { commandSystem, cleanCommand } from '../supabase/functions/ai-write/command';

const site = (): any => { const c: any = normalize({}); c.site.brand = { en: 'Northlight Foods', ar: 'نورثلايت للأغذية' }; c.site.facts = { founded: '1998', employees: '40+', clients: '', projects: '' };
  c.company = { ...sheetBlanks(), short: { en: 'Northlight', ar: 'نورثلايت' }, what: { en: 'a family bakery that supplies hotels.', ar: '' }, audience: 'hotel buyers', place: 'Alexandria', tone: 'warm', facts: ['Bakes every night', ''], never: 'prices', cta: 'ask for samples' }; return c; };

describe('the company fact sheet', () => {
  it('goes to the AI with the name and numbers that are already on the site', () => {
    const c = companyFor(site());
    expect(c).toMatchObject({ name: 'Northlight Foods', nameAr: 'نورثلايت للأغذية', short: 'Northlight', what: 'a family bakery that supplies hotels', since: '1998' });
    expect(c.facts).toEqual(['Where it works: Alexandria', 'Team members: 40+', 'Bakes every night']);
    expect(sheetSize(site()).tokens).toBeLessThan(120);
  });
  it('leaves the long notes at home only when the sheet says enough', () => {
    const c = site(); expect(withCompany(c, { action: 'write', brand: 'long' }).brand).toBe('long');
    c.company.sheetOnly = true; expect(withCompany(c, { action: 'write', brand: 'long' }).brand).toBe('');
    c.company.what = { en: '', ar: '' }; expect(sheetMissing(c)).toEqual(['What the company is']); expect(withCompany(c, { action: 'write', brand: 'long' }).brand).toBe('long');
    expect(withCompany(c, { action: 'status' })).toEqual({ action: 'status' });
  });
  it('survives a trip through the file, and a blank file changes nothing', () => {
    const c = site(); c.site.facts.employees = { en: '40+', ar: '' }; const empty: any = normalize({}); empty.site.facts = {};
    expect(sheetChanges(c, parseSheet(sheetMarkdown(c)))).toEqual([]);
    expect(sheetChanges(c, parseSheet(sheetMarkdown(c, { blank: true })))).toEqual([]);
    const list = sheetChanges(empty, parseSheet(sheetMarkdown(c))), undo = applySheet(empty, list);
    expect(empty.company).toMatchObject({ audience: 'hotel buyers', facts: ['Bakes every night'], short: { en: 'Northlight', ar: 'نورثلايت' } }); expect(empty.site.facts.founded).toBe('1998');
    undo(); expect(empty.company.audience).toBe(''); expect(empty.site.facts.founded).toBeFalsy();
  });
  it('reads a file written by hand, keeps the other language and names unknown headings', () => {
    const got = parseSheet('## what the company is\nEN: A dairy\n## Facts the AI may state\n* One\nTwo\n## Prices\n5\n## Numbers\n- Clients: 20+');
    expect(got.parts).toEqual({ what: { en: 'A dairy', ar: '' }, facts: ['One', 'Two'] }); expect(got.numbers).toEqual({ clients: '20+' }); expect(got.unknown).toEqual(['Prices']);
    const c = site(); c.company.what.ar = 'مخبز'; expect(sheetChanges(c, got).find((x: any) => x.key === 'what').value).toEqual({ en: 'A dairy', ar: 'مخبز' });
  });
  it('a new site never starts with Dorma’s notes, sheet or numbers', () => {
    expect((STARTER as any).ai.brand).toBe(''); expect((STARTER as any).ai.arabic).toBe('');
    const c = applyBrand(site(), { name: 'Blue Door', line: 'Interior design studio' }) as any;
    expect(companyFor(c)).toMatchObject({ name: 'Blue Door', short: '', what: 'Interior design studio', since: '', facts: [] });
  });
});

describe('the AI writes as the site’s own company', () => {
  const company = cleanCompany(companyFor(site())), base: any = { langs: ['en', 'ar'], brand: '', arabic: '', avoid: '', svcRef: 'Service: Bread', general: true, company, tune: {}, words: {}, items: [], refs: [] };
  const ok = (r: any, c: any): any => { if (typeof r === 'string') throw new Error(r); return { ...r, company: c }; };
  const all = (c: any): string[] => { const b = { ...base, company: c };
    return [systemPrompt({ ...cleanRequest({ action: 'write', langs: ['en', 'ar'], text: {}, brief: 'x', general: true, field: { label: 'T', kind: 'text' } }) as any, company: c, svcRef: 'x' }), batchSystem({ ...b, action: 'translateBatch', context: '' }), fillSystem({ ...b, action: 'writeBatch' }),
      articleSystem(ok(cleanArticle({ action: 'articleWrite', topic: 'Bread', layout: 'headings', svcRef: 'x', general: true }), c)), articleSystem(ok(cleanArticle({ action: 'articleWrite', mode: 'translate', from: { title: 'Bread', paragraphs: ['x'] } }), c)),
      JSON.stringify(topicsBody(ok(cleanTopics({ action: 'articleTopics', category: { en: 'Bread' }, svcRef: 'x' }), c), 'gemini-2.5-flash')), serviceSystem(ok(cleanService({ action: 'serviceWrite', service: { en: 'Bread' }, want: ['brief', 'desc'], svcRef: 'x' }), c)),
      slideIdeasSystem(ok(cleanSlideIdeas({ action: 'slideIdeas', arabic: true, services: [{ id: 'b', name: 'Bread' }], svcRef: 'x' }), c)), commandSystem(ok(cleanCommand({ action: 'command', said: 'x' }), c))]; };
  it('no instruction names Dorma any more, with or without a sheet', () => { [...all(company), ...all(cleanCompany(undefined))].forEach((s) => expect(s).not.toMatch(/dorma|دورما/i)); });
  it('every instruction names the company', () => { all(company).forEach((s) => expect(s).toContain('Northlight Foods')); all(cleanCompany({})).forEach((s) => expect(s).toContain('the company whose website this is')); });
  it('carries the facts, what never to say and the Arabic name', () => {
    expect(whoFor(company)).toBe('Northlight Foods, a family bakery that supplies hotels, established in 1998, for these readers: hotel buyers');
    expect(sheetBlock(company)).toMatch(/Tone of voice: warm[\s\S]*ask for samples[\s\S]*- Bakes every night[\s\S]*Never say or promise: prices/); expect(sheetBlock(cleanCompany({}))).toBe('');
    expect(arabicName(company)).toBe('In Arabic write Northlight as نورثلايت.');
  });
  it('knows the placeholder in its old and new form', () => { expect(hasGap('x [To be supplied] y')).toBe(true); expect(hasGap('[To be supplied by Dorma]')).toBe(true); expect(hasGap('none')).toBe(false); });
});

describe('Make a whole website', () => {
  it('gives the new site its own sheet', () => {
    const c: any = normalize({}); c.site.brand = { en: 'Dorma', ar: 'دورما' }; c.site.facts = { founded: '2000', employees: '150+' }; c.company = { ...sheetBlanks(), audience: 'buyers', facts: ['A fact'] };
    c.categories = [{ id: 'co', label: 'Co', kind: 'service' }, { id: 'a', label: 'Alpha', parent: 'co', text: 'A' }, { id: 'b', label: 'Beta', parent: 'co', text: 'B' }, { id: 'd', label: 'Delta', parent: 'co', text: 'D' }];
    const b: any = { ...briefFrom(c, (rootsFor(c)[0] as any).id), name: { en: 'Other Co', ar: '' }, own: false, audience: { en: 'farmers', ar: '' }, line: { en: 'Tools for farms', ar: '' } };
    const home: any = (makeHomes(c, b, { seed: 1 }) as any)[0], out: any = buildWebsite(c, b, home, {} as any);
    const site2 = out.cfg || out;
    expect(companyFor(site2)).toMatchObject({ name: 'Other Co', what: 'Tools for farms', audience: 'farmers', since: '', facts: [] });
  });
});
