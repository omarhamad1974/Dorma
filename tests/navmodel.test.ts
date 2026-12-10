import { describe, it, expect } from 'vitest';
import { changeList, searchIndex, searchFind, pushRecent, togglePin, isPinned, stillThere, goKey } from '../src/studio/navmodel.js';

const base = () => ({
  site: { brand: 'Dorma' }, theme: { accent: '#fff' },
  pages: [{ id: 'home', title: 'Home', sections: [{ id: 's1', type: 'hero', title: 'Welcome' }, { id: 's2', type: 'grid', title: { en: 'Services', ar: 'خدمات' } }] },
    { id: 'about', title: 'About', sections: [] }],
  modals: [{ id: 'm1', name: 'Print', type: 1, title: 'Printing' }],
  flows: [{ id: 'f1', name: 'Steps', items: [{ id: 'x', label: 'Design', detail: 'brochures' }] }],
  posts: [], media: [{ id: 'i1', label: 'Shop front', kind: 'image', category: 'signage' }]
});
const clone = (o: any) => JSON.parse(JSON.stringify(o));

describe('changeList', () => {
  it('is empty when nothing changed', () => { expect(changeList(base(), base())).toEqual([]); });
  it('names changed, added and removed sections with where to go', () => {
    const d = clone(base()), l = base();
    d.pages[0].sections[0].title = 'Hello';
    d.pages[0].sections.push({ id: 's3', type: 'cta', title: 'Call us' });
    d.pages[0].sections.splice(1, 1);
    const c = changeList(d, l);
    expect(c.find(x => x.kind === 'changed')).toMatchObject({ what: 'Section “Hello”', go: { panel: 'pages', sel: 'home', section: 's1' } });
    expect(c.find(x => x.kind === 'added')!.what).toBe('Section “Call us”');
    expect(c.find(x => x.kind === 'removed')!.what).toBe('Section “Services”');
  });
  it('says when a section was hidden', () => {
    const d = clone(base()); d.pages[0].sections[1].hidden = true;
    expect(changeList(d, base())[0].what).toBe('Hid section “Services”');
  });
  it('reports settings blocks once, with their tab', () => {
    const d = clone(base()); d.theme.accent = '#000'; d.site.brand = 'X';
    const c = changeList(d, base());
    expect(c.map(x => x.go.panel).sort()).toEqual(['site', 'theme']);
  });
  it('reports reordered pages and several library items in one line', () => {
    const d = clone(base()); d.pages.reverse(); d.media.push({ id: 'i2', label: 'A', kind: 'image' }, { id: 'i3', label: 'B', kind: 'image' });
    const c = changeList(d, base());
    expect(c.some(x => x.kind === 'moved' && x.go.panel === 'outline')).toBe(true);
    expect(c.find(x => x.where === 'Library')!.what).toBe('2 library items');
  });
  it('handles a site never published', () => { expect(changeList(base(), null)).toHaveLength(1); });
});

describe('search', () => {
  const idx = searchIndex(base(), [['theme', 'Colours'], ['pages', 'Pages']], [['design', 'Design', 'x', ['theme']], ['content', 'Content', 'x', ['pages']]]);
  it('finds tabs by everyday words', () => { expect(searchFind(idx, 'palette')[0].go).toEqual({ panel: 'theme' }); });
  it('finds sections by their text in either language', () => {
    expect(searchFind(idx, 'services')[0].go).toEqual({ panel: 'pages', sel: 'home', section: 's2' });
    expect(searchFind(idx, 'خدمات')[0].label).toBe('Services');
  });
  it('finds flow items and pictures', () => {
    expect(searchFind(idx, 'design')[0].go).toEqual({ panel: 'flows', sel: 'f1', open: 'Design' });
    expect(searchFind(idx, 'signage')[0].go).toEqual({ panel: 'media', sel: 'i1' });
  });
  it('needs every word and ranks the name first', () => {
    expect(searchFind(idx, 'welcome nothing')).toEqual([]);
    expect(searchFind(idx, '')).toEqual([]);
  });
});

describe('recent and pinned', () => {
  const p = (sel: string) => ({ label: sel, where: 'Pages', go: { panel: 'pages', sel } });
  it('keeps the newest first without duplicates', () => {
    let r: any[] = []; r = pushRecent(r, p('home')); r = pushRecent(r, p('about')); r = pushRecent(r, p('home'));
    expect(r.map(x => x.go.sel)).toEqual(['home', 'about']);
    for (let i = 0; i < 20; i++) r = pushRecent(r, p('x' + i));
    expect(r).toHaveLength(12);
  });
  it('pins and unpins', () => {
    let pins = togglePin([], p('home')); expect(isPinned(pins, { panel: 'pages', sel: 'home' })).toBe(true);
    pins = togglePin(pins, p('home')); expect(pins).toEqual([]);
  });
  it('drops places that are gone', () => {
    const list = [p('home'), p('gone'), { label: 's', go: { panel: 'pages', sel: 'home', section: 'nope' } }, { label: 't', go: { panel: 'theme' } }];
    expect(stillThere(base(), list).map((x: any) => goKey(x.go))).toEqual(['pages|home||', 'theme|||']);
  });
});

describe('defaults filled in by opening an editor', () => {
  it('are not listed as changes', () => {
    const d = clone(base()); Object.assign(d.pages[0].sections[0], { flowUnder: { flowId: '', display: '', align: 'start' }, bgfx: { type: 'default' }, anim: {}, imgfx: {} });
    expect(changeList(d, base())).toEqual([]);
  });
});

describe('renamed tabs (tabinfo.js)', () => {
  it('still finds a tab by its old name, and every tab has a one-line description', async () => {
    const { searchIndex, searchFind } = await import('../src/studio/navmodel');
    const { TAB_SAY, OLD_NAMES } = await import('../src/studio/tabinfo');
    const panels = [['site', 'Brand and languages'], ['stock', 'Free stock photos'], ['logo', 'Logo']];
    const idx = searchIndex({ pages: [] }, panels, []);
    expect(searchFind(idx, 'site and titles')[0].go.panel).toBe('site');
    expect(searchFind(idx, 'find photos')[0].go.panel).toBe('stock');
    expect(searchFind(idx, 'loader')[0].go.panel).toBe('logo');
    for (const k of Object.keys(OLD_NAMES)) expect((TAB_SAY as Record<string, string>)[k], k).toBeTruthy();
    for (const s of Object.values(TAB_SAY)) expect(s.length).toBeLessThan(90);
  });
});
