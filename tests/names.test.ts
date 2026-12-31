import { describe, expect, it } from 'vitest';
import { addressFrom, nameIssue, renamePart, sectionSuggest, setAddress, titleWith, uniqueName, unnamedParts } from '../src/studio/names';

const types = { hero: { label: 'Hero (big opening)' }, gallery: { label: 'Photo grid' }, stats: { label: 'Numbers' }, block: { label: 'Saved section' } };

describe('real names', () => {
  it('refuses names that say nothing', () => {
    ['', '  ', 'New page', 'new page 3', 'Page 1', 'New pop-up with sections', 'test', 'Test page 2', 'tdst', 'asdf', 'qwerty', 'aaa', 'x', '123', 'Untitled', 'صفحة جديدة', 'تجربة', 'New carousel (2)', { en: 'New page', ar: '' }]
      .forEach((n) => expect(nameIssue(n), JSON.stringify(n)).not.toBe(''));
  });
  it('accepts names people really use', () => {
    ['Home', 'FAQ', 'CMYK', 'HTML', 'About Dorma', 'New arrivals', 'Paper samples', 'Digital Printing: photos', 'Services', 'Contact', 'B2B', 'UV', 'Sample books', 'Try your logo', 'الرئيسية', 'الطباعة الرقمية', 'News', 'Signs', 'Template gallery', { en: '', ar: 'عن دورما' }]
      .forEach((n) => expect(nameIssue(n), JSON.stringify(n)).toBe(''));
  });
  it('makes a free name and a free address', () => {
    expect(uniqueName('Home', ['home', 'Home 2'])).toBe('Home 3');
    expect(addressFrom({ en: 'Print & Production', ar: '' }, [])).toBe('print-and-production');
    expect(addressFrom('Paper guide', ['paper-guide'])).toBe('paper-guide-2');
    expect(addressFrom('Admin', [])).toBe('admin-page');
    expect(addressFrom({ en: '', ar: 'ورق' }, [])).toBe('');
    expect(addressFrom('A very long page name that never seems to end', []).length).toBeLessThanOrEqual(31);
  });
  it('suggests a section name from its page', () => {
    expect(sectionSuggest({ title: { en: 'Digital Printing', ar: '' } }, 'Photo grid (masonry)', [])).toBe('Digital Printing: photo grid');
    expect(sectionSuggest({ title: 'Test page', tryout: true }, 'Steps', [{ name: 'Steps' }])).toBe('Steps 2');
  });
  it('puts a new title on its own side', () => {
    expect(titleWith({ en: 'New page', ar: '' }, 'عن دورما')).toEqual({ en: '', ar: 'عن دورما' });
    expect(titleWith({ en: 'test', ar: 'الورق' }, 'Paper')).toEqual({ en: 'Paper', ar: 'الورق' });
  });
  const site = () => ({ site: { homePage: 'home', seo: { pages: { 'page-1': { index: 'yes' } } } },
    pages: [{ id: 'home', title: 'Home', sections: [{ id: 's1', type: 'stats' }, { id: 's2', type: 'hero', title: { en: 'Welcome', ar: '' }, button: { action: { type: 'page', target: 'page-1' } } }, { id: 's3', type: 'block', blockId: 'b1' }] },
      { id: 'page-1', title: { en: 'Paper guide', ar: '' }, sections: [] }, { id: 'page-2', title: 'New page', parent: 'page-1', sections: [{ id: 's4', type: 'hero', title: 'Signs that last' }] },
      { id: 'test-page', tryout: true, title: 'Test page', sections: [{ id: 's9', type: 'stats' }] }],
    modals: [{ id: 'm1', name: 'New pop-up', title: 'Packaging' }], flows: [{ id: 'f1', name: 'New flow', items: [{ label: 'Design' }, { label: 'Print' }] }], blocks: [{ id: 'b1', name: 'Client logos', section: { type: 'gallery' } }], adCarousels: [] });
  it('lists older parts without a real name, each with a suggestion', () => {
    const r = unnamedParts(site(), types).map((x) => [x.kind, x.id, x.suggest]);
    expect(r).toEqual([['section', 's1', 'Home: numbers'], ['address', 'page-1', 'paper-guide'], ['page', 'page-2', 'Signs that last'], ['pop-up', 'm1', 'Packaging'], ['flow', 'f1', 'Design, Print']]);
  });
  it('accepting every suggestion leaves nothing but the address', () => {
    const c = site(); unnamedParts(c, types).filter((r) => r.kind !== 'address').forEach((r) => expect(renamePart(c, r, r.suggest)).toBe(true));
    expect(unnamedParts(c, types).map((r) => r.kind)).toEqual(['address', 'address']);
  });
  it('a new address takes every link along', () => {
    const c: any = site(); expect(setAddress(c, c.pages[1], 'paper-guide')).toBe(true);
    expect(c.pages[0].sections[1].button.action.target).toBe('paper-guide'); expect(c.pages[2].parent).toBe('paper-guide');
    expect(c.site.seo.pages).toEqual({ 'paper-guide': { index: 'yes' } });
    expect(setAddress(c, c.pages[1], 'home')).toBe(false); expect(setAddress(c, c.pages[1], 'admin')).toBe(false);
  });
});
