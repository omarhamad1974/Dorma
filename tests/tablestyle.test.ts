import { describe, it, expect } from 'vitest';
import { tableColours, toneOf, turnTone, spot, tidyCols, stackItems, popKindSection, popKindNote, tidyPop, popBlank, POP_KINDS, TONES } from '../src/studio/tablemodel.js';
import { applyServicesTree, treeHelp } from '../src/studio/servicesfill.js';
import { applyPageTheme, clearPageTheme, restore, themeChanged } from '../src/studio/pagethemes.js';
import { SECTION_TYPES, SECTION_BLANK, normalize } from '../src/studio/data.js';
import { TEMPLATES, starterSections, sectionFromTemplate } from '../src/studio/blocks.js';
import { siteTexts } from '../src/studio/langcheck.js';

type Any = any;
const T = (en: string, ar: string) => ({ en, ar });
const img = (id: string, category: string) => ({ id, kind: 'image', category, label: id });
const cfg = (): Any => ({
  site: { languages: 'both', quoteAsk: { page: '', off: true } }, motion: { deco: {} }, flows: [], modals: [],
  categories: [
    { id: 'co', kind: 'service', label: T('Production', 'الإنتاج') }, { id: 'g', parent: 'co', label: T('Signs', 'اللافتات') }, { id: 's1', parent: 'g', label: T('Vehicles', 'المركبات'), text: T('Cars', 'سيارات') },
    { id: 's2', parent: 'g', label: T('Shops', 'المتاجر') }, { id: 's3', parent: 'g', label: T('Old', 'قديم'), off: true }, { id: 'ag', kind: 'service', label: T('Agency', 'الوكالة') }],
  media: [img('a', 's1'), img('b', 's1'), img('c', 's2'), img('d', 's3')],
  needs: [{ id: 'n1', title: T('Opening a store', 'افتتاح متجر'), text: '', desc: '', services: ['s2', 's1'], media: '', icon: '', page: '', hidden: false }, { id: 'n2', title: T('Hidden', 'مخفي'), services: ['s1'], hidden: true }],
  pages: [{ id: 'home', title: 'Home', sections: [] }],
});
const fillOn = (c: Any, sec: Any, page: Any = {}) => { c.pages = [{ id: 'home', title: 'Home', ...page, sections: [sec] }]; const out: Any = applyServicesTree(c); return { sec: out.pages[0].sections[0], out }; };

describe('On the table: colours and places', () => {
  it('takes its colours from the site, and its own where they are set', () => {
    const t: Any = { accent: '#ffd23f', ink: '#002a52', panel: '#06386a', sections: { bg: '#2a47b0' } };
    expect(tableColours(t)).toEqual({ pop: '#ffd23f', paper: '#ffffff', deep: '#002a52', ground: '#2a47b0' });
    expect(tableColours({ ...t, table: { pop: '#ed0677', deep: 'nonsense' } })).toMatchObject({ pop: '#ed0677', deep: '#002a52' });
  });
  it('cards never take the colour they stand on, unless asked', () => {
    [0, 1, 2, 3, 4].forEach((i) => expect(turnTone(i, 'pop')).not.toBe('pop'));
    expect(turnTone(0, 'pop', 'paper')).toBe('paper');
    expect(toneOf({ type: 'tableContact', tone: '' })).toBe('pop'); expect(toneOf({ type: 'tableContact', tone: 'none' })).toBe('');
  });
  it('photos start on the table, never off it', () => {
    for (let i = 0; i < 16; i++) [true, false].forEach((phone) => { const p = spot(i, { phone }); expect(p.x).toBeGreaterThanOrEqual(0); expect(p.x).toBeLessThanOrEqual(1); expect(p.y).toBeLessThanOrEqual(1); });
    expect([tidyCols(8, false), tidyCols(5, false), tidyCols(2, false), tidyCols(8, true)]).toEqual([4, 3, 2, 2]);
  });
});

describe('sections that fill themselves', () => {
  it('needs become choices with up to three pictures and a pop-up that exists', () => {
    const { sec, out } = fillOn(cfg(), { id: 'x', type: 'tableAsk', only: [] });
    expect(sec.askCards.map((n: Any) => n.id)).toEqual(['n1']);
    expect(sec.askCards[0].pics.length).toBe(3); expect(new Set(sec.askCards[0].pics).size).toBe(3);
    expect(out.modals.some((m: Any) => m.id === sec.askCards[0].action.target)).toBe(true);
  });
  it('doors follow the companies, skip hidden services, and open real pop-ups', () => {
    const { sec, out } = fillOn(cfg(), { id: 'x', type: 'tableDoors', items: [] });
    expect(sec.doorCards.map((d: Any) => d.title.en)).toEqual(['Production', 'Agency']);
    const it: Any = sec.doorCards[0].items[0]; expect(it.title.en).toBe('Signs'); expect(out.modals.some((m: Any) => m.id === it.action.target)).toBe(true);
    const own = fillOn(cfg(), { id: 'x', type: 'tableDoors', items: [{ title: '', category: 'g' }] }).sec.doorCards;
    expect(own[0].items.map((x: Any) => x._cat)).toEqual(['s1', 's2']);
  });
  it('piled cards follow the page category', () => {
    const { sec } = fillOn(cfg(), { id: 'x', type: 'tableStack', source: 'tree', category: '' }, { category: 'g' });
    expect(stackItems(sec).map((x: Any) => x.title.en)).toEqual(['Vehicles', 'Shops']);
    expect(stackItems({ source: 'pick', items: [{ title: 'A' }, { title: 'B', hidden: true }] }).length).toBe(1);
  });
});

describe('a service with its own kind of pop-up', () => {
  const popup = (c: Any, id: string) => { const { out } = fillOn(c, { id: 'x', type: 'services', source: 'tree', category: 'co', linkTo: 'popup' }); return out.modals.find((m: Any) => m.id === '_svc-' + id); };
  const set = (id: string, v: Any) => { const c = cfg(); Object.assign(c.categories.find((x: Any) => x.id === id), v); return c; };
  it('stays as before until it is ready, and says why', () => {
    const plain = JSON.stringify(popup(cfg(), 's1').sections);
    for (const [k] of POP_KINDS.slice(1).filter((x: Any) => x[0] !== 'name')) {
      const c = set('s1', { popKind: k }); expect(JSON.stringify(popup(c, 's1').sections), k).toBe(plain);
      expect(popKindNote(c, c.categories[2], treeHelp(c, new Set())), k).toMatch(/Until then/);
    }
  });
  it('compare, name and steps come first', () => {
    expect(popup(set('s1', { popKind: 'compare', pop: { before: 'a', after: 'b' } }), 's1').sections[0]).toMatchObject({ type: 'beforeAfter', media: 'a', image: 'b' });
    expect(popup(set('s1', { popKind: 'name' }), 's1').sections[0]).toMatchObject({ type: 'tableTry' });
    expect(popup(set('s1', { popKind: 'steps', pop: { items: [{ title: 'One' }, { title: 'Two' }] } }), 's1').sections[0]).toMatchObject({ type: 'tableLine' });
  });
  it('pick one uses the services under it, in place of their cards, and their pop-ups are there', () => {
    const c = set('g', { popKind: 'pick' }), { out } = fillOn(c, { id: 'x', type: 'tableDoors', items: [] }), m = out.modals.find((x: Any) => x.id === '_svc-g');
    expect(m.sections[0].type).toBe('tablePick'); expect(m.sections.some((s: Any) => s.type === 'services')).toBe(false); expect(m.needs).toBeUndefined();
    m.sections[0].items.forEach((it: Any) => expect(out.modals.some((x: Any) => x.id === it.action.target), it._cat).toBe(true));
  });
  it('shows the short line once a pop-up has something to try', () => {
    const extra = { text: T('Short', 'قصير'), desc: T('Long words', 'كلام طويل') };
    expect(popup(set('s1', extra), 's1').text).toEqual(extra.desc);
    expect(popup(set('s1', { ...extra, popKind: 'name' }), 's1').text).toEqual(extra.text);
  });
  it('does not use a deleted picture', () => { const c = set('s1', { popKind: 'compare', pop: { before: 'a', after: 'gone' } }); expect(popKindSection(c, c.categories[2], treeHelp(c, new Set()))).toBeNull(); });
  it('leaves nothing empty behind, and its words are in Missing texts', () => {
    const c: Any = { popKind: '', pop: popBlank() }; tidyPop(c); expect(c).toEqual({});
    const d = set('s1', { popKind: 'steps', pop: { items: [{ title: T('One', '') }, { title: T('Two', 'اثنان') }] } });
    expect(siteTexts(d, SECTION_TYPES, {}).filter((r: Any) => (r.where || []).includes('Its pop-up')).length).toBeGreaterThan(0);
  });
});

describe('studio side', () => {
  const types = Object.keys(SECTION_TYPES).filter((k) => k.startsWith('table'));
  it('every part has a blank with the same keys, and templates that fit it', () => {
    expect(types.length).toBe(10);
    types.forEach((t) => { const keys = (SECTION_TYPES as Any)[t].fields.map((f: Any) => f[0]), b = (SECTION_BLANK as Any)[t](); expect(Object.keys(b).filter((k) => k !== 'anchor').sort(), t).toEqual([...keys].sort());
      const tpl: Any[] = TEMPLATES.filter((x: Any) => x.type === t); expect(tpl.length, t).toBeGreaterThan(0); tpl.forEach((x) => Object.keys(x.make()).forEach((k) => expect(keys, x.id).toContain(k))); });
    expect(TONES[0][0]).toBe('');
  });
  it('ready pages carry both languages', () => {
    const s = starterSections('tableabout'); expect(s.map((x: Any) => x.type)).toEqual(['tableTalk', 'stats', 'tableContact']);
    (sectionFromTemplate('table-talk') as Any).items.forEach((x: Any) => { expect(x.title.ar).toBeTruthy(); expect(x.text.ar).toBeTruthy(); });
  });
  it('the page theme sets the look, undoes, and leaves with Back to site style', () => {
    const p: Any = { id: 'p' }, snap = applyPageTheme(p, 'table')!; expect(p.skin).toBe('table'); expect(themeChanged(p)).toBe(false);
    restore(p, snap); expect(p).toEqual({ id: 'p' });
    applyPageTheme(p, 'table'); applyPageTheme(p, 'calm'); expect(p.skin).toBeUndefined(); applyPageTheme(p, 'table'); clearPageTheme(p); expect(p).toEqual({ id: 'p' });
  });
  it('survives a save and load', () => { const c: Any = normalize({ ...cfg(), theme: { table: { pop: '#ed0677', font: 'site' } } }); expect(c.theme.table).toMatchObject({ pop: '#ed0677', font: 'site' }); });
});
