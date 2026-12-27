import { describe, it, expect } from 'vitest';
// @ts-ignore plain JS module
import { parseRefs, matchEntries, applyImport, exportRefs, refsToUse, refPrompt, categoryOf, servicesNamed, linkLoose, nameChanges, applyNames, namesToGlossary, writePlan, serviceRequest, applyWritten, cleanRef, refStatus, refCounts } from '../src/studio/svcrefs.js';
import { cleanService, serviceUser, serviceSystem, readService } from '../supabase/functions/ai-write/servicewrite';
import { cleanRequest, systemPrompt, cleanFill, fillSystem } from '../supabase/functions/ai-write/prompt';

const MD = `# Dorma Advertising | Service references for Claude

[Company website](https://example.com/#home) · 2 categories · 3 subservices

## How to use this file

When asked to write service copy, use the matching entry and its parent category.

- Write original copy. Never attribute a supplier's prices to Dorma.

## Agency services | خدمات الوكالة

### 1 Design & creative | التصميم والإبداع

Show how one identity carries through a campaign.

- [ima-adv.com](https://ima-adv.com/en/services/branding-graphic-design)

#### 1.1 Graphic design & identity | تصميم الجرافيكس والهوية

Use a brand guide to illustrate how typography and colour keep ads consistent.

- [ima-adv.com](https://ima-adv.com/en/services/branding-graphic-design)

#### 1.5 Presentation design | تصميم العروض التقديمية

Show how a sales deck turns a dense proposal into a narrative.

- [slides.agency](https://www.slides.agency/)

Notes: ask Dorma which tools they use.

## Print & production | خدمات الطباعة والتصنيع

### 4 Printing | الطباعة

Explain how quantity and deadline affect the method.

#### 4.2 Offset printing | طباعة الأوفست

Use a high-volume brochure run to explain plates.

- [imprimeur.paris](https://imprimeur.paris/en/guides/offset-ou-numerique/)
`;

const tree = (): any => ({
  ai: {},
  categories: [
    { id: 'agency', kind: 'service', label: { en: 'Agency Services', ar: 'خدمات الوكالة' } },
    { id: 'design', parent: 'agency', label: { en: 'Design and Creative', ar: '' } },
    { id: 'graphic', parent: 'design', label: { en: 'Graphic Design & Identity', ar: 'تصميم الجرافيكس والهويّة' } },
    { id: 'pres', parent: 'design', label: { en: 'Presentations', ar: 'تصميم العروض التقديميه' } },
    { id: 'print', kind: 'service', label: { en: 'Print & Production', ar: '' } },
    { id: 'printing', parent: 'print', label: 'Printing' },
    { id: 'digital', parent: 'printing', label: 'Digital printing' },
    { id: 'backgrounds', label: 'Backgrounds' },
  ],
  pages: [{ id: 'p1', title: 'Printing', sections: [{ id: 's1', type: 'about', category: 'graphic', text: 'x' }, { id: 's2', type: 'text', text: 'y' }] }],
  modals: [],
});

describe('service references file', () => {
  it('reads headings, briefs, links, notes and house rules', () => {
    const p: any = parseRefs(MD);
    expect(p.title).toContain('Service references');
    expect(p.rules).toContain('Never attribute');
    expect(p.entries.map((e: any) => [e.level, e.num, e.en])).toEqual([
      [0, '', 'Agency services'], [1, '1', 'Design & creative'], [2, '1.1', 'Graphic design & identity'], [2, '1.5', 'Presentation design'],
      [0, '', 'Print & production'], [1, '4', 'Printing'], [2, '4.2', 'Offset printing']]);
    const pres = p.entries[3];
    expect(pres.ar).toBe('تصميم العروض التقديمية');
    expect(pres.brief).toContain('sales deck');
    expect(pres.links).toEqual([{ url: 'https://www.slides.agency/', label: 'slides.agency' }]);
    expect(pres.notes).toBe('ask Dorma which tools they use.');
  });

  it('matches by English, Arabic (letter forms) and close names, and leaves the rest for linking', () => {
    const cfg = tree(), p = parseRefs(MD), m = matchEntries(cfg, p.entries);
    const got = Object.fromEntries(m.map((x: any) => [x.entry.num || x.entry.en, x.id]));
    expect(got['Agency services']).toBe('agency');      // "Agency Services" (case, "services")
    expect(got['1']).toBe('design');                    // "&" = "and"
    expect(got['1.1']).toBe('graphic');                 // same English
    expect(got['1.5']).toBe('pres');                    // Arabic with ه / ة and shadda
    expect(got['4']).toBe('printing');
    expect(got['4.2']).toBe('');                        // no Offset printing in the tree
    const r = applyImport(cfg, p, m);
    expect(r.loose).toBe(1);
    expect(cfg.categories[2].ref.brief).toContain('brand guide');
    expect(cfg.ai.svcRefs.rules).toContain('Never attribute');
    expect(cfg.ai.svcRefs.loose[0].en).toBe('Offset printing');
    r.undo();
    expect(cfg.categories[2].ref).toBeUndefined();
    expect(cfg.ai.svcRefs).toBeUndefined();
  });

  it('links a waiting entry and round-trips the file', () => {
    const cfg: any = tree(), p = parseRefs(MD);
    applyImport(cfg, p, matchEntries(cfg, p.entries));
    expect(linkLoose(cfg, 0, 'digital')).toBe(true);
    expect(cfg.categories[6].ref.num).toBe('4.2');
    const out = exportRefs(cfg);
    expect(out).toContain('## How to use this file');
    expect(out).toContain('#### 1.5 Presentations | تصميم العروض التقديميه');
    expect(out).toContain('- [slides.agency](https://www.slides.agency/)');
    expect(out).toContain('Notes: ask Dorma');
    expect(out).not.toContain('Backgrounds'); // Library folders are not services
    // read back: the same references land on the same services
    const again = parseRefs(out), cfg2: any = tree();
    applyImport(cfg2, again, matchEntries(cfg2, again.entries));
    expect(cleanRef(cfg2.categories[3].ref)).toEqual(cleanRef(cfg.categories[3].ref));
  });

  it('names and Approved wording', () => {
    const cfg: any = tree(), p = parseRefs(MD), m = matchEntries(cfg, p.entries);
    const ch = nameChanges(cfg, m);
    expect(ch.find((c: any) => c.id === 'design').to).toEqual({ en: 'Design & creative', ar: 'التصميم والإبداع' });
    const undo = applyNames(cfg, ch);
    expect(cfg.categories[1].label).toEqual({ en: 'Design & creative', ar: 'التصميم والإبداع' });
    const g = namesToGlossary(cfg, ['design', 'graphic', 'printing']);
    expect(g.added).toBe(3); // Printing got its Arabic name from the file
    expect(cfg.glossary.terms[0]).toMatchObject({ id: 'svc-design', kind: 'exact', group: 'service', ar: 'التصميم والإبداع' });
    expect(namesToGlossary(cfg, ['design']).added).toBe(0);
    g.undo(); undo();
    expect(cfg.glossary).toBeUndefined();
    expect(cfg.categories[1].label.en).toBe('Design and Creative');
  });
});

describe('what the AI gets', () => {
  const ready = () => { const cfg: any = tree(), p = parseRefs(MD); applyImport(cfg, p, matchEntries(cfg, p.entries)); return cfg; };
  it('finds the service of a section, a page, a category, or one named in the text', () => {
    const cfg = ready();
    expect(categoryOf(cfg, cfg.pages[0].sections[0])).toBe('graphic');
    expect(categoryOf(cfg, cfg.categories[3])).toBe('pres');
    expect(servicesNamed(cfg, 'We do graphic design and identity work').map((c: any) => c.id)).toEqual(['graphic']);
    expect(servicesNamed(cfg, 'عن تصميم العروض التقديمية').map((c: any) => c.id)).toEqual(['pres']);
    expect(refsToUse(cfg, { cat: 'graphic' })).toEqual(['graphic', 'design', 'agency'].filter((id) => cfg.categories.find((c: any) => c.id === id).ref));
    expect(refsToUse(cfg, { pick: 'none', cat: 'graphic' })).toEqual([]);
    cfg.ai.svcRefs.on = false;
    expect(refsToUse(cfg, { cat: 'graphic' })).toEqual([]);
  });
  it('builds the rules block and links (the service first)', () => {
    const cfg = ready(), r = refPrompt(cfg, refsToUse(cfg, { cat: 'pres' }));
    expect(r.text).toContain('House rules');
    expect(r.text).toContain('Service: 1.5 Presentations');
    expect(r.text).toContain('Related: 1 Design and Creative');
    expect(r.text).toContain('Editorial notes');
    expect(r.urls[0]).toBe('https://www.slides.agency/');
  });
  it('goes into Write with AI and Fill missing prompts', () => {
    const w = cleanRequest({ action: 'write', langs: ['en'], brief: 'x', field: { label: 'T', kind: 'area' }, svcRef: 'Service: Offset' });
    expect(typeof w).toBe('object');
    expect(systemPrompt(w as any)).toContain('SERVICE REFERENCE');
    const f = cleanFill({ action: 'writeBatch', items: [{ id: 'a', label: 'Title', kind: 'text' }], svcRef: 'Service: Offset', refs: ['https://example.com/a'] });
    expect(fillSystem(f as any)).toContain('Service: Offset');
    expect((f as any).refUrls).toEqual(['https://example.com/a']);
  });
});

describe('write every service', () => {
  it('plans only what is missing, asks with the reference, and puts ticked results in with Undo', () => {
    const cfg: any = tree(), p = parseRefs(MD); applyImport(cfg, p, matchEntries(cfg, p.entries));
    cfg.categories[2].text = { en: 'Has one', ar: 'موجود' };
    const plan: any[] = writePlan(cfg, { parts: ['brief', 'desc', 'nameAr'] });
    expect(plan.find((x: any) => x.id === 'graphic').want).toEqual(['desc']);
    expect(plan.find((x: any) => x.id === 'design').want).toEqual(['brief', 'desc', 'nameAr']);
    expect(plan.some((x: any) => x.id === 'digital')).toBe(false); // no reference
    const body: any = serviceRequest(cfg, 'pres', ['short', 'brief'], { ai: { brand: 'B' } });
    expect(body.service).toMatchObject({ en: 'Presentations', level: 2, up: 'Agency Services › Design and Creative' });
    expect(body.refs[0]).toBe('https://www.slides.agency/');
    const req = cleanService(body);
    expect(typeof req).toBe('object');
    expect(serviceUser(req as any)).toContain('25 to 40 words');
    expect(serviceSystem(req as any)).toContain('SERVICE REFERENCE');
    const ans = readService(req as any, { candidates: [{ content: { parts: [{ text: JSON.stringify({ short: { en: 'Decks', ar: 'عروض' }, brief: { en: 'A deck.', ar: 'عرض.' }, desc: { en: 'not asked', ar: '' } }) }] } }] });
    expect(ans).toEqual({ fields: { short: { en: 'Decks', ar: 'عروض' }, brief: { en: 'A deck.', ar: 'عرض.' } } });
    const done = applyWritten(cfg, [{ id: 'pres', part: 'short', en: 'Decks', ar: 'عروض', use: true }, { id: 'pres', part: 'brief', en: 'A deck.', ar: 'عرض.', use: false },
      { id: 'design', part: 'nameAr', ar: 'التصميم', use: true }]);
    expect(done.n).toBe(2);
    expect(cfg.categories[3].short).toEqual({ en: 'Decks', ar: 'عروض' });
    expect(cfg.categories[3].text).toBeUndefined();
    expect(cfg.categories[1].label).toEqual({ en: 'Design and Creative', ar: 'التصميم' });
    done.undo();
    expect(cfg.categories[3].short).toBeUndefined();
    expect(cfg.categories[1].label.ar).toBe('');
  });
  it('refuses empty requests', () => {
    expect(cleanService({ action: 'serviceWrite', service: { en: 'X' }, want: [] })).toMatch(/Tick/);
    expect(cleanService({ action: 'serviceWrite', service: {}, want: ['brief'] })).toMatch(/Which/);
  });
});

describe('writePlan: only the services I pick', () => {
  it('writes just the ticked ones, even without a reference, and all texts again', () => {
    const cfg: any = { categories: [{ id: 'a', label: { en: 'A', ar: 'أ' }, short: { en: 'x', ar: 'س' }, kind: 'service' }, { id: 'b', label: { en: 'B', ar: 'ب' }, short: { en: 'y', ar: 'ص' }, kind: 'service' }] };
    const none: any[] = writePlan(cfg, { parts: ['short'], only: 'all', which: 'pick', ids: [] as string[] });
    expect(none.length).toBe(0);
    const p: any[] = writePlan(cfg, { parts: ['short'], only: 'all', which: 'pick', ids: ['b'] as string[] });
    expect(p.map((x) => x.id)).toEqual(['b']);
  });
});

describe('which services have a reference', () => {
  it('tells none, part and full apart, and whose reference is used meanwhile', () => {
    const cfg = tree();
    const get = (id: string) => refStatus(cfg).find((r: any) => r.id === id)!;
    const set = (id: string, ref: any) => { cfg.categories.find((c: any) => c.id === id).ref = ref; };
    set('design', { brief: 'Explain it', links: [{ url: 'https://example.com' }] });
    set('graphic', { brief: 'Only a brief', links: [{ url: '' }] });
    expect(get('design').state).toBe('full');
    expect(get('graphic')).toMatchObject({ state: 'part', brief: true, links: 0 });
    expect(get('pres')).toMatchObject({ state: 'none', from: 'design' });
    expect(get('agency')).toMatchObject({ state: 'none', from: '' });
    set('design', { brief: 'Explain it', off: true });
    expect(get('pres').from).toBe('');
  });
  it('leaves services hidden for now out of the missing count', () => {
    const cfg = tree(), before = refCounts(cfg);
    expect(before.missing).toBe(before.services);
    cfg.categories.find((c: any) => c.id === 'design').off = true;
    expect(refStatus(cfg).find((r: any) => r.id === 'graphic')!.hidden).toBe(true);
    expect(refCounts(cfg).missing).toBe(before.missing - 3);
  });
});

describe('Arabic lines with English words in them', () => {
  it('stay the Arabic brief', () => {
    const e = parseRefs('#### 2.4 UV DTF | طباعة UV DTF\n\nCompare UV DTF by surface.\n\nقارن بين الطباعة والقص وUV DTF حسب السطح.').entries[0] as any;
    expect([e.brief, e.briefAr]).toEqual(['Compare UV DTF by surface.', 'قارن بين الطباعة والقص وUV DTF حسب السطح.']);
  });
});
