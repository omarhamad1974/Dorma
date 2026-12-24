import { describe, it, expect } from 'vitest';
import { treeGroups, makeFromCategory, OPENS } from '../src/studio/servicesfill';
import { serviceRecords, serviceIndex, serviceForAction, moveLooksToTree, isServicePage, applyServiceLooks } from '../src/studio/servicelook';
import { oldServiceLists, switchToTree, removeOld, linkPageToTree, guessCategory } from '../src/studio/oldservices';
import { colourAllServices } from '../src/studio/iconsource';

let n = 0; const uid = (p: string) => p + (++n);
const cfg = (): any => ({
  site: { serviceLook: { on: true, wins: 'service', items: true, flows: true, modals: true, pageTop: false } },
  categories: [
    { id: 'print', label: { en: 'Print & Production services', ar: 'خدمات الطباعة والإنتاج' }, kind: 'service', page: 'print' },
    { id: 'pp', label: 'Printing', parent: 'print', page: 'printing', icon: 'i-print', color: '#ff0000' },
    { id: 'dig', label: 'Digital printing', parent: 'pp' },
    { id: 'off', label: 'Offset printing', parent: 'pp', text: 'Big runs' },
    { id: 'sig', label: 'Signage', parent: 'print' },
    { id: 'logos', label: 'Client logos' },
  ],
  media: [{ id: 'm1', kind: 'image', category: 'dig', added: '2026-01-01' }, { id: 'm2', kind: 'image', category: 'off', added: '2026-02-01' }],
  pages: [
    { id: 'home', title: 'Home', sections: [
      { id: 'h1', type: 'services', title: 'Printing', groups: [{ title: 'Print', items: [{ title: 'A', action: { type: 'page', target: 'printing' } }] }] },
      { id: 'h2', type: 'grid', items: [{ title: 'Go', action: { type: 'modal', target: 'md-printing' } }] }] },
    { id: 'print', title: 'Print', sections: [] },
    { id: 'printing', title: 'Printing', service: { on: true, icon: 'i-old', color: '#00ff00' }, sections: [] },
    { id: 'gifts', title: 'Giveaways', service: { on: true, icon: 'i-gift', color: '' }, sections: [] },
  ],
  modals: [{ id: 'md-printing', title: 'Printing' }, { id: 'md-agency', type: 4, title: 'Signage', services: [{ title: 'x' }] }],
  flows: [{ id: 'f1', items: [{ kind: 'button', label: 'Open', action: { type: 'modal', target: 'md-agency' } }] }],
});

describe('one record per service (the tree entry)', () => {
  it('lists tree entries first, then pages marked by hand that no entry links to', () => {
    const r = serviceRecords(cfg());
    expect(r.filter((x: any) => !x.old).map((x: any) => x.cat)).toEqual(['print', 'pp', 'dig', 'off', 'sig']);
    expect(r.filter((x: any) => x.old).map((x: any) => x.page)).toEqual(['gifts']);
  });
  it('the tree entry wins over the old page look, and pop-ups about it follow', () => {
    const c = cfg(), idx = serviceIndex(c);
    expect(serviceForAction(idx, { type: 'page', target: 'printing' })).toMatchObject({ icon: 'i-print', color: '#ff0000', cat: 'pp' });
    expect(serviceForAction(idx, { type: 'modal', target: 'md-printing' })!.cat).toBe('pp');
    const out = applyServiceLooks(c);
    expect(out.pages[0].sections[1].items[0]).toMatchObject({ headIcon: 'i-print', headIconColor: '#ff0000' });
  });
  it('moves an old page look onto its tree entry once', () => {
    const c = cfg(); delete c.categories[1].icon; delete c.categories[1].color;
    expect(moveLooksToTree(c)).toBe(1);
    expect(c.categories[1]).toMatchObject({ icon: 'i-old', color: '#00ff00' });
    expect(c.pages[2].service.icon).toBeUndefined();
    expect(moveLooksToTree(c)).toBe(0);
  });
  it('knows service pages and colours every service at once', () => {
    const c = cfg();
    expect(isServicePage(c, c.pages[1])).toBe(true);
    expect(isServicePage(c, c.pages[0])).toBe(false);
    expect(colourAllServices(c, '#123456')).toBe(6);
    expect(c.categories[3].color).toBe('#123456');
    expect(c.categories[5].color).toBeUndefined(); // a Library folder is never a service
  });
});

describe('Make from this', () => {
  it('makes a page whose services open right here, with pictures', () => {
    const c = cfg(), r = makeFromCategory(c, c.categories[1], { what: 'page', opens: 'here', layout: 'accordion' }, uid);
    expect(r.ok).toBe(true);
    const pg = c.pages.find((p: any) => p.id === r.sel); const sv = pg.sections.find((s: any) => s.type === 'services');
    expect(sv).toMatchObject({ source: 'tree', linkTo: 'here', layout: 'accordion' });
    const { groups } = treeGroups(c, sv, 'pp');
    expect(groups[0].items[0].action).toEqual({ type: 'here', target: 'dig' });
    expect(groups[0].items[0].pics).toEqual(['m1']);
    expect(groups[0].items[1].line).toBe('Big runs');
    expect(c.categories[1].page).toBe('printing'); // it had a page already
  });
  it('makes a pop-up, a carousel (never "here") and a section on a chosen page', () => {
    const c = cfg();
    const md = makeFromCategory(c, c.categories[0], { what: 'popup', opens: 'popup', layout: 'tabs' }, uid);
    expect(c.modals.find((m: any) => m.id === md.sel).sections[0]).toMatchObject({ linkTo: 'popup', layout: 'tabs' });
    const car = makeFromCategory(c, c.categories[0], { what: 'carousel', opens: 'here' }, uid);
    expect(car).toMatchObject({ panel: 'pages', sel: 'print' }); expect(car.section).toBeTruthy();
    expect(c.pages.find((p: any) => p.id === 'print').sections[0]).toMatchObject({ type: 'heroCarousel', linkTo: 'page', category: 'print' });
    expect(makeFromCategory(c, c.categories[0], { what: 'section', pageId: 'nope' }, uid).ok).toBe(false);
    const sec = makeFromCategory(c, c.categories[1], { what: 'section', pageId: 'home', opens: 'popup', layout: 'hub' }, uid);
    expect(c.pages[0].sections.at(-1)).toMatchObject({ id: sec.section, type: 'services', category: 'pp', layout: 'hub', linkTo: 'popup' });
    expect(OPENS.map((o) => o[0])).toEqual(['here', 'popup', 'page']);
  });
});

describe('old service lists', () => {
  it('finds hand-typed sections, hand-made pop-ups and hand-marked pages', () => {
    const list = oldServiceLists(cfg());
    expect(list.map((e: any) => e.key)).toEqual(['sec:h1', 'md:md-agency', 'pg:gifts']);
    expect(list[0].guess).toBe('pp');
    expect(list[1]).toMatchObject({ opens: 1, guess: 'sig' });
  });
  it('switches a section to the tree and back', () => {
    const c = cfg(), e = oldServiceLists(c)[0], r = switchToTree(c, e, 'pp');
    expect(c.pages[0].sections[0]).toMatchObject({ source: 'tree', category: 'pp' });
    r.undo!(); expect(c.pages[0].sections[0].source).toBeUndefined(); expect(c.pages[0].sections[0].category).toBeUndefined();
  });
  it('turns a hand-made pop-up into one that follows the tree, with Undo', () => {
    const c = cfg(), e = oldServiceLists(c)[1], r = switchToTree(c, e, 'sig', uid);
    expect(c.modals[1].type).toBe(5); expect(c.modals[1].sections[0]).toMatchObject({ source: 'tree', category: 'sig' });
    r.undo!(); expect(c.modals[1].type).toBe(4); expect(c.modals[1].sections).toBeUndefined();
  });
  it('removes a pop-up only once nothing opens it', () => {
    const c = cfg(), e = oldServiceLists(c)[1];
    expect(removeOld(c, e)).toMatchObject({ ok: false, why: 'opened' });
    c.flows = []; const r = removeOld(c, e); expect(r.ok).toBe(true); expect(c.modals.length).toBe(1);
    r.undo!(); expect(c.modals.length).toBe(2);
  });
  it('links a hand-marked page to a tree entry (one record)', () => {
    const c = cfg(), r = linkPageToTree(c, 'gifts', 'sig');
    expect(c.categories[4]).toMatchObject({ page: 'gifts', icon: 'i-gift' });
    expect(c.pages[3].service).toBeUndefined();
    expect(oldServiceLists(c).some((e: any) => e.kind === 'page')).toBe(false);
    r.undo!(); expect(c.pages[3].service.icon).toBe('i-gift'); expect(c.categories[4].page).toBeUndefined();
    expect(linkPageToTree(c, 'gifts', 'logos').ok).toBe(false);
  });
  it('guesses the tree entry from a name in English or Arabic', () => {
    expect(guessCategory(cfg(), 'Print & Production')).toBe('print');
    expect(guessCategory(cfg(), { en: '', ar: 'خدمات الطباعة والإنتاج' })).toBe('print');
    expect(guessCategory(cfg(), 'Nothing')).toBe('');
  });
});
