import { describe, it, expect } from 'vitest';
import { siteEyebrowsHidden, modalMoreHidden, hideEyebrows } from '../src/studio/eyebrows';

describe('site-wide hide switches', () => {
  it('are off unless set to "hide"', () => {
    expect(siteEyebrowsHidden(undefined)).toBe(false);
    expect(siteEyebrowsHidden({ motion: { deco: {} } })).toBe(false);
    expect(siteEyebrowsHidden({ motion: { deco: { eyebrowsOff: '' } } })).toBe(false);
    expect(modalMoreHidden({ motion: { deco: { modalMore: '' } } })).toBe(false);
  });
  it('turn on with "hide" and stay independent', () => {
    const cfg = { motion: { deco: { eyebrowsOff: 'hide' } } };
    expect(siteEyebrowsHidden(cfg)).toBe(true);
    expect(modalMoreHidden(cfg)).toBe(false);
    expect(modalMoreHidden({ motion: { deco: { modalMore: 'hide' } } })).toBe(true);
  });
  it('hiding empties eyebrows but the saved section is untouched', () => {
    const sec = { eyebrow: 'Hi', num: '01', slides: [{ eyebrow: 'a' }] };
    const out = hideEyebrows(sec);
    expect(out.eyebrow).toBe(''); expect(out.slides[0].eyebrow).toBe('');
    expect(sec.eyebrow).toBe('Hi'); expect(sec.slides[0].eyebrow).toBe('a');
  });
});

import { servicePopup } from '../src/studio/servicesfill';
describe('service pop-up button', () => {
  const cat = { id: 'print', label: 'Print', parent: '', page: 'p-print' };
  it('shows only when the linked page exists', () => {
    expect((servicePopup({ categories: [cat], pages: [{ id: 'p-print' }] } as any, cat as any) as any).more.label).toBeTruthy();
    expect((servicePopup({ categories: [cat], pages: [] } as any, cat as any) as any).more.label).toBeFalsy();
    expect((servicePopup({ categories: [cat], pages: [{ id: 'p-print' }] } as any, { ...cat, page: '' } as any) as any).more.label).toBeFalsy();
  });
});

import { opensFor, treeGroups, treeSlides, applyServicesTree } from '../src/studio/servicesfill';
describe('each service chooses: its page or a pop-up first', () => {
  const cats = [
    { id: 'co', label: 'Co', kind: 'service', parent: '' },
    { id: 'off', label: 'Offset', parent: 'co', page: 'p-off', cover: '', opens: 'popup' },
    { id: 'dig', label: 'Digital', parent: 'co', page: 'p-dig' }
  ];
  const cfg: any = { categories: cats, pages: [{ id: 'p-off' }, { id: 'p-dig' }], media: [{ id: 'm1', kind: 'image', category: 'off' }, { id: 'm2', kind: 'image', category: 'dig' }] };
  it('opensFor: service, page and section choices', () => {
    expect(opensFor('page', { opens: 'popup' })).toBe('popup');
    expect(opensFor('popup', { opens: 'page' })).toBe('page');
    expect(opensFor('page', {})).toBe('page');
    expect(opensFor('none', { opens: 'popup' })).toBe('none');
    expect(opensFor('here', { opens: 'page' })).toBe('here');
    expect(opensFor('page', { opens: 'popup' }, {}, 'page')).toBe('page');          // the page's choice beats the service's
    expect(opensFor('page', {}, {}, 'popup')).toBe('popup');
    expect(opensFor('page', { opens: 'popup' }, { ownChoice: 'ignore' }, 'popup')).toBe('page'); // the section ignores both
    expect(opensFor('here', {}, {}, 'popup')).toBe('here');
  });
  it('a page can force pop-ups for every service on it', () => {
    const c2: any = { ...cfg, pages: [{ id: 'p-off' }, { id: 'p-dig' }, { id: 'home', sections: [{ id: 's', type: 'services', source: 'tree', category: 'co', linkTo: 'page', levels: 1 }], svcOpens: 'popup' }] };
    const out: any = applyServicesTree(c2);
    const items = out.pages.find((p: any) => p.id === 'home').sections[0].groups.flatMap((g: any) => g.items);
    expect(items.every((i: any) => i.action.type === 'modal')).toBe(true);
  });
  it('card actions follow each service', () => {
    const g = treeGroups(cfg, { type: 'services', source: 'tree', category: 'co', linkTo: 'page', levels: 1 }, '');
    const items = g.groups.flatMap((x: any) => x.items);
    const by = (t: string) => items.find((i: any) => i._cat === t).action;
    expect(by('dig')).toEqual({ type: 'page', target: 'p-dig' });
    expect(by('off').type).toBe('modal');
  });
  it('carousel slides follow each service too', () => {
    const r = treeSlides(cfg, { type: 'heroCarousel', source: 'tree', category: 'co', linkTo: 'page' }, '');
    expect(r.flows.length).toBeGreaterThan(0);
  });
});

import { galleryTitlesHidden, withoutGalleryTitle } from '../src/studio/eyebrows';
describe('site-wide gallery titles', () => {
  const on = { motion: { deco: { galleryTitles: 'hide' } } }, off = { motion: { deco: {} } };
  const g = { type: 'gallery', title: { en: 'Our work', ar: 'من أعمالنا' } };
  it('off by default, on with "hide"', () => { expect(galleryTitlesHidden(off)).toBe(false); expect(galleryTitlesHidden(on)).toBe(true); });
  it('empties only gallery-type titles and never changes the saved section', () => {
    expect(withoutGalleryTitle(on, g).title).toBe('');
    expect(g.title.en).toBe('Our work');
    expect(withoutGalleryTitle(off, g)).toBe(g);
    const cards = { type: 'cards', title: 'x' }; expect(withoutGalleryTitle(on, cards)).toBe(cards);
    expect(withoutGalleryTitle(on, { type: 'slider3d', title: 't' }).title).toBe('');
  });
});

import { languageGaps } from '../src/studio/langcheck';
import { SECTION_TYPES } from '../src/studio/data';
describe('carousel: hide on every slide', () => {
  const site = (extra: any): any => ({
    site: { languages: 'both', homePage: 'home' }, modals: [], flows: [], posts: [], blocks: [],
    pages: [{ id: 'home', title: { en: 'Home', ar: 'الرئيسية' }, sections: [
      { id: 'c', type: 'heroCarousel', ...extra, slides: [{ eyebrow: { en: 'New', ar: '' }, title: { en: 'T', ar: 'ع' }, lede: { en: 'Short', ar: '' } }] }] }]
  });
  const keys = (cfg: any) => languageGaps(cfg, SECTION_TYPES, {}).rows.map((r: any) => r.key);
  it('without the switches the slide texts need Arabic', () => {
    expect(keys(site({}))).toEqual(expect.arrayContaining(['eyebrow', 'lede']));
  });
  it('with the switches those texts are no longer listed', () => {
    expect(keys(site({ hideSlideSub: true }))).not.toContain('eyebrow');
    expect(keys(site({ hideSlideText: true }))).not.toContain('lede');
    expect(keys(site({ hideSlideSub: true }))).toContain('lede');
  });
});
