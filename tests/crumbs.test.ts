import { describe, it, expect } from 'vitest';
import { crumbTrail, crumbSettings } from '../src/studio/crumbs';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const cfg = (crumbs: Any = {}): Any => ({
  site: { homePage: 'home', crumbs },
  pages: [
    { id: 'home', title: 'Home page', sections: [] },
    { id: 'services', title: 'Services', sections: [] },
    { id: 'printing', title: 'Printing', parent: 'services', sections: [] },
    { id: 'news', title: 'News', sections: [] },
    { id: 'loop-a', title: 'A', parent: 'loop-b', sections: [] },
    { id: 'loop-b', title: 'B', parent: 'loop-a', sections: [] },
  ],
});
const labels = (t: Any[]) => t.map((c) => c.label);

describe('breadcrumbs trail', () => {
  it('is on by default: Home › Page, the page last and current', () => {
    const C = cfg(), t = crumbTrail(C, C.pages[1]);
    expect(labels(t)).toEqual(['Home', 'Services']);
    expect(t[0].page).toBe('home');
    expect(t[1].current).toBe(true);
    expect(crumbSettings({}).show).toBe(true);
  });
  it('follows the parent page chain', () => {
    const C = cfg();
    expect(labels(crumbTrail(C, C.pages[2]))).toEqual(['Home', 'Services', 'Printing']);
  });
  it('stops at a loop of parents', () => {
    const C = cfg();
    expect(labels(crumbTrail(C, C.pages[4]))).toEqual(['Home', 'B', 'A']);
  });
  it('leaves the home page alone unless asked', () => {
    const C = cfg();
    expect(crumbTrail(C, C.pages[0])).toEqual([]);
    const D = cfg({ onHome: true });
    expect(labels(crumbTrail(D, D.pages[0]))).toEqual(['Home']);
  });
  it('can be switched off globally or per page', () => {
    const C = cfg({ show: false });
    expect(crumbTrail(C, C.pages[1])).toEqual([]);
    const D = cfg();
    expect(crumbTrail(D, { ...D.pages[1], hideCrumbs: true })).toEqual([]);
  });
  it('adds the modal at the end, and modals can hide it', () => {
    const C = cfg(), md = { id: 'md-x', title: { en: 'Large format', ar: 'طباعة كبيرة' } };
    const t = crumbTrail(C, C.pages[2], { modal: md });
    expect(labels(t)).toEqual(['Home', 'Services', 'Printing', 'Large format']);
    expect(t[2].current).toBeFalsy();
    expect(t[3].current).toBe(true);
    expect(t[3].modal).toBe('md-x');
    expect(crumbTrail(C, C.pages[2], { modal: { ...md, hideCrumbs: true } })).toEqual([]);
    expect(crumbTrail(cfg({ inModals: false }), C.pages[2], { modal: md })).toEqual([]);
  });
  it('shows a modal over the home page as Home › Modal', () => {
    const C = cfg();
    expect(labels(crumbTrail(C, C.pages[0], { modal: { id: 'm', title: 'Quote' } }))).toEqual(['Home', 'Quote']);
  });
  it('puts blog posts under the news page', () => {
    const C = cfg();
    expect(labels(crumbTrail(C, { id: 'post/hello', title: 'Hello', isPost: true, sections: [] }, { blogHome: 'news' }))).toEqual(['Home', 'News', 'Hello']);
  });
  it('uses the home label from the studio (or the word given) and can drop the current name', () => {
    const C = cfg({ homeLabel: { en: 'Dorma', ar: 'دورما' }, current: false });
    expect(labels(crumbTrail(C, C.pages[2]))).toEqual(['Dorma', 'Services']);
    const D = cfg();
    expect(labels(crumbTrail(D, D.pages[1], { homeWord: 'الرئيسية' }))).toEqual(['الرئيسية', 'Services']);
  });
  it('skips client presentations and the single-block preview', () => {
    const C = cfg();
    expect(crumbTrail({ ...C, __proposal: true }, C.pages[1])).toEqual([]);
    expect(crumbTrail(C, { id: '_blk/b1', sections: [] })).toEqual([]);
  });
});
