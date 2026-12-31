import { describe, it, expect } from 'vitest';
import { CONCEPTS, CONCEPT_PLANS, CONCEPT_FAMILIES, CONCEPT_VERSION, isConcept, conceptByKind, conceptStamp, conceptsIn } from '../src/studio/concepts.js';
import { PAGE_KINDS, PAGE_GOALS, PAGE_LENGTHS, suggestSections, buildPlannedPage } from '../src/studio/pageplan.js';
import { TEMPLATES, sectionFromTemplate } from '../src/studio/blocks.js';

const ids = new Set(TEMPLATES.map((t: any) => t.id));
const allHave = { pictures: true, videos: true, pairs: true, logos: true, numbers: true, quotes: true, products: true, subs: true };

describe('page concepts', () => {
  it('has the 17 concepts of the catalogue (Corporate Story in three voices) in four families', () => {
    expect(new Set(CONCEPTS.map((c: any) => c.num)).size).toBe(17);
    expect(CONCEPTS.filter((c: any) => c.num === 17)).toHaveLength(3);
    CONCEPTS.forEach((c: any) => expect(CONCEPT_FAMILIES.some((f) => f.id === c.family), c.id).toBe(true));
    expect(CONCEPT_FAMILIES.flatMap((f) => conceptsIn(f.id))).toHaveLength(CONCEPTS.length);
  });

  it('never shares an id with a page kind, and every id is a concept kind', () => {
    CONCEPTS.forEach((c: any) => {
      expect(PAGE_KINDS.some((k) => k.id === c.id)).toBe(false);
      expect(isConcept(c.id)).toBe(true);
      expect(conceptByKind(c.id)).toBe(c);
    });
    expect(isConcept('service')).toBe(false);
    expect(conceptStamp('service')).toBe(null);
  });

  it('every section and every alternative is a ready template', () => {
    for (const [kind, rows] of Object.entries(CONCEPT_PLANS)) for (const r of rows as any[]) {
      expect(ids.has(r.tid), kind + ' → ' + r.tid).toBe(true);
      r.alts.forEach((a: string) => expect(ids.has(a), kind + ' → ' + a).toBe(true));
      expect(r.alts.includes(r.tid)).toBe(false);
    }
  });

  it('every concept makes real sections for every goal and length', () => {
    for (const c of CONCEPTS as any[]) for (const g of PAGE_GOALS) for (const l of PAGE_LENGTHS) {
      const rows = suggestSections({ kind: c.id, goal: g.id, have: allHave, length: l.id });
      expect(rows[0].id, c.id).toBe('hero');
      expect(rows[rows.length - 1].id).toBe('action');
      expect(rows.filter((r: any) => r.on).length).toBeGreaterThanOrEqual(3);
      rows.filter((r: any) => r.on).forEach((r: any) => expect(sectionFromTemplate(r.tid), c.id + ' ' + r.tid).toBeTruthy());
    }
  });

  it('never ticks what the site cannot fill, and says why', () => {
    const rows = suggestSections({ kind: 'concept:bento', goal: 'price', have: {}, length: 'full' });
    expect(rows.find((r: any) => r.id === 'featured')).toMatchObject({ on: false, can: false });
    expect(rows.find((r: any) => r.id === 'proof').missing).toMatch(/client logos/i);
    expect(rows.find((r: any) => r.id === 'tiles').on).toBe(true);
  });

  it('a short page keeps the most important sections', () => {
    const rows = suggestSections({ kind: 'concept:case-study', goal: 'price', have: allHave, length: 'short' });
    expect(rows.filter((r: any) => r.on).map((r: any) => r.id)).toEqual(['hero', 'brief', 'solution', 'action']);
  });

  it('the Corporate Story voices differ in emphasis but share the opening', () => {
    const slots = (k: string) => CONCEPT_PLANS[k].map((r: any) => r.id);
    expect(slots('concept:corporate-story')).toContain('numbers');
    expect(slots('concept:corporate-story-creative')).toContain('people');
    expect(slots('concept:corporate-story-executive')).toContain('leaders');
    ['concept:corporate-story', 'concept:corporate-story-creative', 'concept:corporate-story-executive'].forEach((k) => expect(slots(k).slice(0, 2)).toEqual(['hero', 'about']));
  });

  it('makes the page and remembers its concept', () => {
    const cfg: any = { pages: [] };
    const rows = suggestSections({ kind: 'concept:editorial', goal: 'whatsapp', have: allHave, length: 'medium' });
    const page = buildPlannedPage(cfg, { rows, title: null, category: '', kind: 'concept:editorial' }, sectionFromTemplate);
    expect(page.concept).toEqual({ id: 'editorial', version: CONCEPT_VERSION });
    expect(page.title.en).toBe('The Editorial');
    expect(page.nav).toBe(false);
    expect(page.sections.length).toBe(rows.filter((r: any) => r.on).length);
    expect(cfg.pages).toHaveLength(1);
  });

  it('an ordinary page kind is untouched (no concept stamp)', () => {
    const cfg: any = { pages: [] };
    const rows = suggestSections({ kind: 'service', goal: 'price', have: allHave, length: 'medium' });
    const page = buildPlannedPage(cfg, { rows, title: null, category: '', kind: 'service' }, sectionFromTemplate);
    expect(page.concept).toBeUndefined();
    expect(page.title.en).toBe('A service');
  });

  it('says what the catalogue asks for and Dorma does not have yet', () => {
    const gaps = CONCEPTS.filter((c: any) => c.gap).map((c: any) => c.concept);
    expect(gaps).toEqual(expect.arrayContaining(['industry', 'configurator']));
    expect(gaps).not.toContain('industrial'); // the specifications section now fills it
    expect(gaps).not.toContain('collection'); // the sets section now fills it
    expect(gaps).not.toContain('knowledge'); // the search box now fills it
    expect(gaps).not.toContain('material'); // the Materials explorer already opens a large picture with its facts
  });
});
