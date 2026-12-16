import { describe, it, expect } from 'vitest';
// @ts-ignore
import { replaceWith, countOpeners } from '../src/studio/relink';

const make = () => ({
  site: { homePage: 'home' },
  pages: [{ id: 'home' }, { id: 'old', nav: true, parent: 'home' }, { id: 'kid', parent: 'old' }, { id: 'new', nav: false }],
  modals: [{ id: 'md-a' }, { id: 'md-b' }],
  sections: [{ buttons: [{ label: 'Go', action: { type: 'page', target: 'old', section: 'x' } }, { action: { type: 'modal', target: 'md-a' } }] }],
  flows: [{ items: [{ action: { type: 'page', target: 'old' } }] }],
});
const page = (id: string) => ({ kind: 'page' as const, id });
const modal = (id: string) => ({ kind: 'modal' as const, id });

describe('replace a page or pop-up', () => {
  it('counts what opens it', () => { expect(countOpeners(make(), 'page', 'old')).toBe(2); });
  it('sends every button to the new page and deletes the old one', () => {
    const c: any = make(), r = replaceWith(c, page('old'), page('new'));
    expect(r).toEqual({ ok: true, relinked: 2 });
    expect(c.sections[0].buttons[0].action).toEqual({ type: 'page', target: 'new' });
    expect(c.flows[0].items[0].action.target).toBe('new');
    expect(c.pages.map((p: any) => p.id)).toEqual(['home', 'new', 'kid']);
    expect(c.pages[1].nav).toBe(true); expect(c.pages[1].parent).toBe('home'); expect(c.pages[2].parent).toBe('new');
  });
  it('can keep the old one', () => {
    const c: any = make(); replaceWith(c, page('old'), page('new'), { deleteOld: false });
    expect(c.pages.length).toBe(4);
  });
  it('can take the old web address', () => {
    const c: any = make(), r = replaceWith(c, page('old'), page('new'), { takeAddress: true });
    expect(r.relinked).toBe(2);
    expect(c.pages.map((p: any) => p.id)).toEqual(['home', 'old', 'kid']);
    expect(c.sections[0].buttons[0].action.target).toBe('old'); expect(c.pages[1].nav).toBe(true);
  });
  it('replaces a pop-up with a page', () => {
    const c: any = make(); replaceWith(c, modal('md-a'), page('new'));
    expect(c.sections[0].buttons[1].action).toEqual({ type: 'page', target: 'new' }); expect(c.modals.length).toBe(1);
  });
  it('refuses the same item and moves the home page only to a page', () => {
    const c: any = make();
    expect(replaceWith(c, page('old'), page('old')).ok).toBe(false);
    replaceWith(c, page('home'), page('new')); expect(c.site.homePage).toBe('new'); expect(c.pages.some((p: any) => p.id === 'home')).toBe(false);
    const d: any = make(); replaceWith(d, page('home'), modal('md-a')); expect(d.site.homePage).toBe('home'); expect(d.pages.some((p: any) => p.id === 'home')).toBe(true);
  });
});
