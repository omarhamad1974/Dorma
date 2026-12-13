import { describe, it, expect } from 'vitest';
// @ts-ignore
import { deleteImpact, deletePages, duplicatePages, setPagesInMenu, pickedPages } from '../src/studio/pagebulk.js';

const cfg = () => ({
  site: { homePage: 'home' },
  pages: [
    { id: 'home', title: { en: 'Home', ar: 'الرئيسية' }, nav: true, sections: [{ id: 's1', type: 'text', buttons: [{ label: { en: 'Print' }, action: { type: 'page', target: 'print', section: 'top' } }] }] },
    { id: 'print', title: { en: 'Print' }, nav: true, sections: [{ id: 's2', type: 'text', buttons: [{ label: { en: 'Agency' }, action: { type: 'page', target: 'agency' } }] }] },
    { id: 'agency', title: { en: 'Agency' }, nav: false, sections: [] },
    { id: 'signs', title: { en: 'Signs' }, nav: false, parent: 'print', sections: [] },
  ],
  modals: [{ id: 'm1', name: 'Pop', sections: [{ id: 's3', type: 'text', buttons: [{ label: { en: 'Go' }, action: { type: 'page', target: 'agency' } }] }] }],
  flows: [], posts: [], media: [],
});

describe('pages: select several', () => {
  it('lists the ticked pages in site order', () => {
    expect(pickedPages(cfg(), new Set(['agency', 'print'])).map((p: any) => p.id)).toEqual(['print', 'agency']);
  });
  it('keeps the home page and reports links, menu and breadcrumb children', () => {
    const im = deleteImpact(cfg(), ['home', 'print', 'agency']);
    expect(im.home.id).toBe('home');
    expect(im.pages.map((p: any) => p.id)).toEqual(['print', 'agency']);
    expect(im.menu).toBe(1);
    expect(im.children).toEqual(['signs']);
    // the link on Print to Agency goes with Print, so it is not counted
    expect(im.links.map((l: any) => l.target).sort()).toEqual(['agency', 'print']);
  });
  it('deletes pages and sends their links to the home page', () => {
    const c: any = cfg();
    const r = deletePages(c, ['print', 'agency', 'home'], { links: 'home' });
    expect(r.removed.sort()).toEqual(['agency', 'print']);
    expect(c.pages.map((p: any) => p.id)).toEqual(['home', 'signs']);
    expect(c.pages[1].parent).toBeUndefined();
    const a = c.pages[0].sections[0].buttons[0].action;
    expect(a).toEqual({ type: 'page', target: 'home' });
    expect(c.modals[0].sections[0].buttons[0].action.target).toBe('home');
    expect(r.relinked).toBe(2);
  });
  it('can clear the links or leave them', () => {
    const c: any = cfg();
    deletePages(c, ['agency'], { links: 'clear' });
    expect(c.modals[0].sections[0].buttons[0].action).toEqual({ type: 'none', target: '' });
    const k: any = cfg();
    const r = deletePages(k, ['agency'], { links: 'keep' });
    expect(r.relinked).toBe(0);
    expect(k.modals[0].sections[0].buttons[0].action.target).toBe('agency');
  });
  it('never deletes the home page', () => {
    const c: any = cfg();
    expect(deletePages(c, ['home']).removed).toEqual([]);
    expect(c.pages.length).toBe(4);
  });
  it('duplicates and changes the menu together', () => {
    const c: any = cfg();
    let n = 0;
    const copies = duplicatePages(c, ['print', 'agency'], () => 'x' + ++n);
    expect(copies.map((p: any) => p.id)).toEqual(['print-copy', 'agency-copy']);
    expect(c.pages.map((p: any) => p.id)).toEqual(['home', 'print', 'print-copy', 'agency', 'agency-copy', 'signs']);
    expect(setPagesInMenu(c, ['agency', 'signs', 'print'], true)).toBe(2);
    expect(setPagesInMenu(c, ['agency'], false)).toBe(1);
  });
});
