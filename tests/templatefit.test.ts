import { describe, it, expect } from 'vitest';
import { quotePlace, mendQuotes, fitTemplate, FROM_TREE } from '../src/studio/templatefit.js';
import { TEMPLATES, sectionFromTemplate, setTemplateFit } from '../src/studio/blocks.js';
import { normalize } from '../src/studio/data.js';
import { filterCategories } from '../src/studio/libcats.js';
type Any = any;
const cat = (id: string, parent = '', o: Any = {}) => ({ id, label: { en: id, ar: id }, parent, ...o });
const site = (o: Any = {}): Any => ({
  site: {}, media: [], posts: [], flows: [],
  modals: [], pages: [{ id: 'home', title: 'Home', sections: [] }, { id: 'ask', title: 'Ask', sections: [{ id: 's1', type: 'quote' }] }],
  categories: [cat('print', '', { kind: 'service', text: 'Print words' }), cat('cards', 'print', { text: 'Card words' }), cat('signs', 'print'), cat('away', 'print', { off: true }), cat('agency', '', { kind: 'service' }), cat('design', 'agency')], ...o,
});
const btn = () => ({ button: { label: 'Quote', action: { type: 'modal', target: 'md-quote' } } });

describe('Request a quote always goes somewhere', () => {
  it('uses the site\'s own form when there is no quote pop-up', () => {
    expect(quotePlace(site())).toMatchObject({ type: 'page', target: 'ask' });
    const root = { items: [btn(), btn(), { button: { action: { type: 'modal', target: 'other' } } }] };
    expect(mendQuotes(site(), root)).toBe(2);
    expect(root.items[0].button.action).toMatchObject({ type: 'page', target: 'ask' });
    expect(root.items[2].button.action).toEqual({ type: 'modal', target: 'other' });
  });
  it('leaves a site that has the pop-up, or no form at all, alone', () => {
    const own = site({ modals: [{ id: 'md-quote', sections: [] }] }), none = site({ pages: [{ id: 'home', sections: [] }] });
    [own, none].forEach((c) => { const b = btn(); expect(quotePlace(c)).toBe(null); expect(mendQuotes(c, b)).toBe(0); expect(b).toEqual(btn()); });
  });
  it('is mended when an older site loads', () => {
    const c: Any = site({ contentVersion: 99 }); c.pages[0].sections = [{ id: 'x', type: 'cta', title: 'Hi', ...btn() }];
    expect(normalize(c).pages[0].sections[0].button.action).toMatchObject({ type: 'page', target: 'ask' });
  });
});
describe('ready parts about services take them from the tree', () => {
  it('every named template exists', () => Object.keys(FROM_TREE).forEach((id) => expect(TEMPLATES.some((t: Any) => t.id === id), id).toBe(true)));
  it('fills words and leaves hidden services out', () => {
    const c = site();
    expect(fitTemplate(c, sectionFromTemplate('services-cards'), 'services-cards')).toMatchObject({ source: 'tree' });
    const d: Any = fitTemplate(c, sectionFromTemplate('division-intro'), 'division-intro');
    expect(d.text).toBe('Print words'); expect(d.items.map((x: Any) => x.title.en)).toEqual(['cards', 'signs']);
    expect((fitTemplate(c, sectionFromTemplate('tabs-cards'), 'tabs-cards') as Any).items.map((x: Any) => x.title.en)).toEqual(['design']);
  });
  it('without a services tree the sample words stay', () => {
    const c = site({ categories: [] }), was: Any = sectionFromTemplate('division-intro');
    expect((fitTemplate(c, { ...was }, 'division-intro') as Any).items).toEqual(was.items);
  });
  it('the studio\'s hook runs on every new section', () => {
    setTemplateFit((s: Any, id: string) => fitTemplate(site(), s, id));
    try { expect(JSON.stringify(TEMPLATES.map((t: Any) => sectionFromTemplate(t.id)))).not.toContain('md-quote'); } finally { setTemplateFit(null as Any); }
  });
});
describe('photo grid buttons', () => {
  it('can be one for each main category', () => {
    const c = site(), all = filterCategories(c, ['cards', 'signs', 'design']) as Any[], main = filterCategories(c, ['cards', 'signs', 'design'], { main: true }) as Any[];
    expect(main).toHaveLength(2); expect(all.length).toBeGreaterThanOrEqual(main.length);
  });
});
