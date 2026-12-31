import { describe, it, expect } from 'vitest';
import { standardParts, typeFor, stylePage, backToStandard, canGoBack, planPages, styleMany, countServices, gateWord } from '../src/studio/styleall.js';
import { STYLES, styleOfType } from '../src/studio/stylekit.js';
import { SECTION_BLANK, normalize } from '../src/studio/data.js';
import { TEMPLATES } from '../src/studio/blocks.js';
import { applyServicesTree } from '../src/studio/servicesfill.js';

type Any = any;
const T = (en: string, ar: string) => ({ en, ar }), clone = (v: Any) => JSON.parse(JSON.stringify(v));
const blank = (t: string): Any => (SECTION_BLANK as Any)[t]();
const make = (t: string): Any => ({ ...blank(t), ...((TEMPLATES as Any[]).find((x) => x.type === t)?.make() || {}) });
const how = { make, blank };
const go = { type: 'page', target: 'quote' };
const site = (groups = 3): Any => ({ site: { homePage: 'home', quoteAsk: { page: 'quote' } }, needs: [{ id: 'n', title: T('Shop', 'متجر') }], motion: { deco: {} }, flows: [], modals: [], media: [],
  categories: [{ id: 'co', kind: 'service', label: T('Print', 'طباعة') }, ...Array.from({ length: groups }, (_, i) => ({ id: 'g' + i, parent: 'co', label: 'G' + i })), { id: 'x', parent: 'co', label: 'Hidden', off: true }],
  pages: [
    { id: 'home', title: 'Home', rhythm: 'calm', sections: [{ id: 'h', type: 'heroCarousel', name: 'Top', hideSlideText: true, slides: [{ title: 'Off', hidden: true }, { eyebrow: 'SIGNS', title: T('First', 'الأول'), lede: 'Long', media: 'm1' }, { title: 'Second' }] },
      { id: 'f', type: 'finder', title: T('Help', 'مساعدة') }, { id: 'v', type: 'video' }] },
    { id: 'print', title: 'Print', category: 'co', sections: [{ id: 'z', type: 'hero', hidden: true, title: 'Old' }, { id: 'a', type: 'hero', title: T('Big', 'كبير'), lede: T('Words', 'كلام'), media: 'm2', button: { label: 'Go', action: go } },
      { id: 'b', type: 'services', source: 'tree', category: 'co', title: 'All' }, { id: 't', type: 'services', source: '', groups: [{ title: 'Typed' }] }, { id: 'q', type: 'faq' }, { id: 'c', type: 'cta', anchor: 'talk', title: T('Tell us', 'أخبرنا'), button: { label: 'Quote', action: go } }] },
    { id: 'quote', title: 'Quote', sections: [{ id: 'br', type: 'brief' }] }, { id: 'soon', title: 'Soon', spot: { on: true }, sections: [{ id: 's', type: 'hero', title: 'S' }] }] });
const types = (p: Any) => p.sections.map((s: Any) => s.type);

describe('one style on every page', () => {
  it('finds the opening, the services and the contact, and leaves typed lists, hidden parts and forms alone', () => {
    const c = site(); expect(standardParts(c, c.pages[0])).toEqual([{ i: 0, part: 'open' }, { i: 1, part: 'services' }]);
    expect(standardParts(c, c.pages[1])).toEqual([{ i: 1, part: 'open' }, { i: 2, part: 'services' }, { i: 5, part: 'contact' }]);
    expect(standardParts(c, c.pages[2])).toEqual([]); expect(countServices(c, 'co')).toBe(3);
  });
  it('turns them into the style\'s own, with words, picture, button and link target', () => {
    const c = site(), r = styleMany(c, c.pages.map((p: Any) => p.id), 'street', how); expect(r).toEqual({ pages: 3, parts: 5 });
    expect(types(c.pages[0])).toEqual(['streetGate', 'streetList', 'video']); expect(types(c.pages[1])).toEqual(['hero', 'streetHero', 'streetPanels', 'services', 'faq', 'streetContact']);
    expect(c.pages[0].sections[0]).toMatchObject({ id: 'h', name: 'Top', eyebrow: 'SIGNS', title: T('First', 'الأول'), text: '', media: 'm1', button: { action: { target: 'quote' } } });
    expect(c.pages[1].sections[1]).toMatchObject({ id: 'a', title: T('Big', 'كبير'), text: T('Words', 'كلام'), media: 'm2', button: { label: 'Go' } });
    expect(c.pages[1].sections[2]).toMatchObject({ source: 'tree', category: 'co', limit: 3 }); expect(c.pages[1].sections[5]).toMatchObject({ anchor: 'talk', title: T('Tell us', 'أخبرنا'), form: 'quote' });
    expect(c.pages.map((p: Any) => p.skin || '')).toEqual(['street', 'street', 'street', '']); expect(applyServicesTree(c).pages[1].sections[2].stackCards.length).toBe(3);
  });
  it('walks through one short word of a long name', () => { expect(gateWord('Dorma Advertising')).toBe('Dorma'); expect(gateWord('The Big Print Shop')).toBe(''); expect(gateWord('Dorma')).toBe(''); expect(gateWord(T('Dorma Advertising', 'دورما للدعاية والإعلان'))).toEqual(T('Dorma', 'دورما')); });
  it('no ready words of the style slip into a real page', () => { STYLES.forEach((s: Any) => { const c = site(); styleMany(c, ['home', 'print'], s.id, how); const f = c.pages[0].sections[0]; expect(f.first || '').toBe(''); expect(c.pages[1].sections[2].text).toBe(''); }); });
  it('only the ticked parts and pages change', () => {
    const c = site(); styleMany(c, ['print'], 'press', { ...how, parts: ['contact'] }); expect(types(c.pages[1])).toEqual(['hero', 'hero', 'services', 'services', 'faq', 'pressContact']); expect(c.pages[0].skin).toBeUndefined();
    stylePage(c, c.pages[1], 'press', { ...how, parts: [] }); expect(types(c.pages[1])[1]).toBe('hero');
  });
  it('a long list of services never loses one', () => {
    const c = site(11); expect(typeFor(c, c.pages[1], c.pages[1].sections[2], 'services', 'street')).toBe('streetList');
    stylePage(c, c.pages[1], 'press', how); expect(c.pages[1].sections[2]).toMatchObject({ type: 'pressFollow', limit: 11 }); stylePage(c, c.pages[1], 'street', how); expect(c.pages[1].sections[2]).toMatchObject({ type: 'streetList', limit: 11, category: 'co' });
    const d = site(20); expect(standardParts(d, d.pages[1]).map((x: Any) => x.part)).toEqual(['open', 'contact']);
    const e = site(14); stylePage(e, e.pages[1], 'table', how); expect(e.pages[1].sections[2].type).toBe('services');
  });
  it('goes through all three styles and back to exactly the standard pages, with the words changed since', () => {
    const c = site(), was = clone(c.pages); STYLES.forEach((s: Any) => { styleMany(c, ['home', 'print'], s.id, how); c.pages[1].sections.filter((x: Any) => x.std).forEach((x: Any) => expect(styleOfType(x.type)).toBe(s.id)); });
    expect(canGoBack(c.pages[1])).toBe(true); const saved = clone(c); saved.pages.slice(0, 2).forEach((p: Any) => backToStandard(p)); expect(saved.pages[1]).toEqual(was[1]);
    expect(saved.pages[0].rhythm).toBe('calm'); expect(types(saved.pages[0])).toEqual(types(was[0])); expect(saved.pages[0].sections[0].slides.length).toBe(3); expect(canGoBack(saved.pages[1])).toBe(false);
    c.pages[1].sections[1].title = T('New', 'جديد'); backToStandard(c.pages[1]); expect(c.pages[1].sections[1].title).toEqual(T('New', 'جديد'));
  });
  it('the list says what each page will get, and a saved draft keeps the way back', () => {
    const c = site(); expect(planPages(c, 'press').map((p: Any) => [p.id, p.has, p.parts])).toEqual([['home', false, ['open', 'services']], ['print', false, ['open', 'services', 'contact']], ['quote', false, []]]);
    const d: Any = normalize({}); styleMany(d, d.pages.map((p: Any) => p.id), 'press', how); const n: Any = normalize(clone(d)); expect(n.pages.some((p: Any) => canGoBack(p))).toBe(true); expect(planPages(n, 'press').every((p: Any) => p.has)).toBe(true);
  });
});
