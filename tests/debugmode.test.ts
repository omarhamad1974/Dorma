import { describe, it, expect } from 'vitest';
import { normalize } from '../src/studio/data';
import { sectionFacts, hostFacts, notShown, openedFrom, filledSite } from '../src/studio/debugmode';
const site = () => {
  const c: any = normalize(null);
  c.categories = [{ id: 'co', label: { en: 'Print', ar: 'طباعة' }, kind: 'service' }, { id: 'box', label: { en: 'Boxes', ar: 'علب' }, parent: 'co', cover: 'm2' }, { id: 'gift', label: { en: 'Gift boxes', ar: 'علب هدايا' }, parent: 'box', cover: 'm2', text: 'Nice' }];
  c.media = [{ id: 'm1', kind: 'image', url: '/a.jpg', category: 'co', label: 'By hand', alt: 'x' }, { id: 'm2', kind: 'image', url: '/b.jpg', category: 'box', label: 'Box', alt: 'x' }];
  c.posts = []; c.modals = []; c.flows = []; c.blocks = [{ id: 'b1', name: 'Shared', section: { type: 'cta', title: 'Hi', style: {} } }];
  c.pages = [{ id: 'home', title: 'Home', nav: true, sections: [
    { id: 's1', type: 'cards', title: 'Mine', cardLook: 'glass', items: [{ title: 'One', media: 'm1', action: { type: 'page', target: 'gone' } }, { title: 'Two', hidden: true }] },
    { id: 's2', type: 'services', title: 'Ours', source: 'tree', category: 'co' },
    { id: 's3', type: 'block', blockId: 'b1' }, { id: 's4', type: 'block', blockId: 'nope' }, { id: 's5', type: 'cta', title: 'Off', hidden: true }, { id: 's6', type: 'cta', title: 'Bad' }] },
  { id: 'about', title: 'About', sections: [] }];
  c.site.homePage = 'home';
  return c;
};
const home = { kind: 'page' as const, id: 'home' };
describe('debug mode', () => {
  it('says what is typed and picked by hand, what was changed, hidden and broken', () => {
    const f = sectionFacts(site(), home, 's1');
    expect(f.content[0].text).toMatch(/typed here/);
    expect(f.pictures).toMatchObject([{ id: 'm1', how: 'hand', name: 'By hand' }]);
    expect(f.settings.find((r: any) => r.id === 'cardLook')).toMatchObject({ from: 'section' });
    expect(f.hidden).toEqual(['Two']);
    expect(f.issues.some((x: any) => /no longer exists/.test(x.title))).toBe(true);
    expect(f.go).toMatchObject({ panel: 'pages', sel: 'home', section: 's1' });
  });
  it('knows a section filled from the services tree', () => {
    const f = sectionFacts(site(), home, 's2');
    expect(f.content[0]).toMatchObject({ text: 'Fills itself from the services tree: Print', go: { panel: 'categories', service: 'co' } });
    expect(f.pictures).toMatchObject([{ id: 'm2', how: 'service' }]);
  });
  it('sends a saved section to the saved section', () => {
    const f = sectionFacts(site(), home, 's3');
    expect(f.content[0].text).toContain('Shared'); expect(f.go).toMatchObject({ panel: 'blockLib', sel: 'b1' });
  });
  it('says why a section is not on the screen', () => {
    const c = site(), l = notShown(c, home, ['s1', 's2', 's3'], { filled: filledSite(c), faults: [{ id: 's6', msg: 'boom' }] } as any);
    expect(l.map((x: any) => [x.id, x.why])).toEqual([['s4', 'Its saved section no longer exists'], ['s5', 'Hidden in the studio'], ['s6', 'Could not be drawn: boom']]);
  });
  it('says what opens a page, and an automatic pop-up is the service’s', () => {
    const c = site(); c.pages[0].sections[0].items[0].action.target = 'about';
    expect(openedFrom(c, { kind: 'page', id: 'about' }).map((x: any) => x.text).join()).toContain('Home');
    expect(openedFrom(c, home).map((x: any) => x.text)).toContain('The menu');
    expect(hostFacts(c, { kind: 'modal', id: '_svc-box' })).toMatchObject({ name: 'Print › Boxes', go: { panel: 'categories', service: 'box' } });
    c.modals = [{ id: 'md', name: 'Offer', media: ['m1'], sections: [] }]; expect(hostFacts(c, { kind: 'modal', id: 'md' }).pictures).toMatchObject([{ id: 'm1', how: 'hand' }]);
  });
  it('never changes the settings', () => { const c = site(), was = JSON.stringify(c); sectionFacts(c, home, 's2'); notShown(c, home, []); expect(JSON.stringify(c)).toBe(was); });
});
