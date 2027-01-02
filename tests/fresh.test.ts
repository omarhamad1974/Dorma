import { describe, it, expect } from 'vitest';
import { galleryEntries, searchGallery } from '../src/studio/pagetools.js';
import { FRESH, FRESH_OPTIONS, freshOf, freshColours, freshFields, turnColour } from '../src/studio/fresh.js';
import { SECTION_TYPES, SECTION_BLANK, STARTER, normalize } from '../src/studio/data.js';
import { TEMPLATES, shownTemplates, sectionFromTemplate, PAGE_STARTERS, shownStarters, NEAR_COPIES, starterSections, starterHero } from '../src/studio/blocks.js';
import { restyle, lookOf } from '../src/studio/restyle.js';
import { previewHtml } from '../src/studio/typepick.js';
import { contrast } from '../src/studio/palettes.js';
import { toneVars } from '../src/studio/quickbg.js';
type Any = any;
const make = (id: string): Any => sectionFromTemplate(id);

describe('modern designs of the ordinary sections', () => {
  it('leaves sections made before as they are', () => {
    for (const t of Object.keys(FRESH)) {
      expect(freshOf({ type: t }), t).toBe(''); expect(freshOf({ type: t, ...(SECTION_BLANK as Any)[t]() }), t).toBe('');
      expect(freshOf({ type: t, fresh: 'nothing' })).toBe('');
    }
    expect(freshOf({ type: 'services', layout: 'hub', fresh: 'bold' })).toBe('');
    expect(freshOf({ type: 'services', layout: 'tiles', fresh: 'bold' })).toBe('bold');
  });
  it('every design has a studio setting, a name and a drawing, and a ready section uses it', () => {
    const used = new Set(TEMPLATES.map((t: Any) => t.type + ':' + (t.make().fresh || ''))); const q = make('@quote'); used.add(q.type + ':' + q.fresh); // the quote form is a part of ready pages and pop-ups
    for (const [t, list] of Object.entries(FRESH) as Any) {
      expect((SECTION_TYPES as Any)[t].fields.some((f: Any) => f[0] === 'fresh' && f[3].options === (FRESH_OPTIONS as Any)[t]), t).toBe(true);
      for (const [id] of list) { expect(previewHtml('fresh', id), id).toContain('<svg'); expect(used.has(t + ':' + id), t + ':' + id).toBe(true); }
    }
    const f: Any = freshFields('cards'); expect(f[1][3].when({ type: 'cards' })).toBe(false); expect(f[1][3].when({ type: 'cards', fresh: 'solid' })).toBe(true);
  });
  it('the ready sections keep their design when saved, and it can be switched off', () => {
    const c: Any = structuredClone(STARTER); c.pages[0].sections = [make('cards-3')]; normalize(c);
    expect(freshOf(c.pages[0].sections[0])).toBe('solid');
  });
  it('Show 3 other designs brings and removes a modern design, and keeps the words', () => {
    const old: Any = { ...make('cards-3'), fresh: '', id: 'x', title: 'Mine' }; expect(freshOf(old)).toBe('');
    const now: Any = restyle(old, 'cards', lookOf(make('cards-3'))); expect(freshOf(now)).toBe('solid'); expect(now.title).toBe('Mine');
    expect(freshOf(restyle(now, 'cards', lookOf({ ...make('cards-3'), fresh: '' })))).toBe('');
  });
  it('always gives three different colours, with words you can read on each', () => {
    const themes: Any[] = [STARTER.theme, {}, { accent: '#ffffff' }, { accent: '#0072bc', light: { accent: '#0072bc' } }];
    for (const t of themes) for (const paint of ['', 'calm', 'orange', 'own']) for (const skin of ['', 'wall', 'cover']) {
      const col = freshColours(t, { freshPaint: paint, freshA: '#112233' }, skin); expect(col).toHaveLength(3); expect(new Set(col).size).toBe(3);
      col.forEach((c) => expect(contrast(toneVars(t, c).vars['--fg'], c), c).toBeGreaterThan(4.2));
    }
    expect(freshColours(STARTER.theme, { freshPaint: 'own', freshA: '#112233' })[0]).toBe('#112233');
    expect(freshColours(STARTER.theme, {})).toEqual(['#ffc93c', '#0072bc', '#ed0677']);
  });
  it('turns the colours from card to card', () => {
    expect([0, 1, 2, 3].map((n) => turnColour('solid', n, 4))).toEqual([0, 1, 2, 0]);
    expect([0, 1, 2].map((n) => turnColour('podium', n, 3))).toEqual([-1, 0, -1]);
    expect([0, 1, 2, 3, 4].map((n) => turnColour('blocks', n, 5))).toEqual([0, -1, 1, -1, 2]);
  });
});
describe('every kind of ready section has a modern design', () => {
  it('questions, tabs, news, forms and the rest wear theirs', () => {
    const want: Any = { faq: 'open', 'faq-2col': 'pads', 'tabs-services': 'stage', 'tabs-side': 'doors', 'news-cards': 'front', contact: 'desk', 'related-auto': 'next', 'planner-tiles': 'ideas', 'materials-soft': 'samples', article: 'read', 'hero-classic': 'poster' };
    Object.entries(want).forEach(([id, f]) => expect(freshOf(make(id)), id).toBe(f));
  });
  it('a carousel or materials list with its own stage keeps it', () => {
    expect(freshOf({ type: 'materials', look: '3d', fresh: 'samples' })).toBe(''); expect(freshOf({ type: 'heroCarousel', layout: 'side', fresh: 'poster' })).toBe('');
  });
  it('only the open question takes the colour, in the style sheet', () => expect(turnColour('open', 0, 3)).toBe(-1));
});
describe('fewer, better ready sections and pages', () => {
  it('near-copies leave the lists but keep working', () => {
    const folded = TEMPLATES.filter((t: Any) => t.folded).map((t: Any) => t.id); expect(folded).toHaveLength(9 + 46);
    folded.forEach((id: string) => { expect(make(id), id).toBeTruthy(); expect(shownTemplates().some((t: Any) => t.id === id)).toBe(false); });
  });
  it('every hidden near-copy names a shown one of the same kind of use, found by its name too', () => {
    expect(Object.keys(NEAR_COPIES)).toHaveLength(46); const shown = new Set(shownTemplates().map((t: Any) => t.id));
    Object.entries(NEAR_COPIES).forEach(([id, use]) => { expect(TEMPLATES.some((t: Any) => t.id === id), id).toBe(true); expect(shown.has(use as string), id + ' → ' + use).toBe(true); });
    const all = galleryEntries(normalize({}), SECTION_TYPES);
    expect(searchGallery(all, 'business cards order form', 'template').map((e: Any) => e.id)).toContain('print-3d'); expect(searchGallery(all, 'tabs pills', 'template').map((e: Any) => e.id)).toContain('tabs-cards');
  });
  it('the starter list leaves out style pages and older repeats, which still work', () => {
    const ids = shownStarters().map((p: Any) => p.id); expect(PAGE_STARTERS.length - ids.length).toBe(30);
    ['services2', 'pricing', 'newspage', 'offerpage'].forEach((id) => expect(ids).toContain(id)); ['presshome', 'casestudy', 'soonpage'].forEach((id) => { expect(ids).not.toContain(id); expect(starterSections(id).length).toBeGreaterThan(1); });
  });
  it('the rebuilt pages open with a modern opening or their own', () => {
    for (const id of ['portfolio', 'about', 'services2', 'faqpage', 'landing', 'eventpage', 'contactpage', 'newspage', 'shoppage', 'teampage', 'printhome', 'agencyhome', 'exhibitionpage', 'productpage', 'campaignbold']) {
      const p: Any = PAGE_STARTERS.find((x: Any) => x.id === id); expect(p, id).toBeTruthy();
      expect(starterSections(id).length, id).toBe(p.parts.length); expect(p.noHero || !!(starterHero(id) as Any).fresh, id).toBe(true); expect(previewHtml('pageTemplate', id), id).toContain('<svg');
    }
  });
});
