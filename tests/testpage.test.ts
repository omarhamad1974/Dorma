import { describe, expect, it } from 'vitest';
import { isTest, placesOn, putOnPage, testPage, throwAway, tryOn, withoutTest } from '../src/studio/testpage';
import { seoPages } from '../src/studio/seo';
import { changeList } from '../src/studio/navmodel';
import { normalize } from '../src/studio/data';

const site = (): any => ({ site: { homePage: 'home' }, pages: [{ id: 'home', title: 'Home', skin: 'street', pageTheme: 'street', sections: [{ id: 'a' }, { id: 'b' }] }] });

describe('the Test page', () => {
  it('is made once, in the look of the home page', () => {
    const c = site(), p = testPage(c); expect(testPage(c)).toBe(p); expect(c.pages.length).toBe(2);
    expect([p.nav, p.skin, p.pageTheme]).toEqual([false, 'street', 'street']);
    delete c.pages[0].skin; expect(testPage(c).skin).toBeUndefined();
  });
  it('takes a trial, moves it to a page or throws it away', () => {
    const c = site(); tryOn(c, { id: 'x' }); tryOn(c, { id: 'y' });
    expect(testPage(c).sections.map((s: any) => s.id)).toEqual(['y', 'x']);
    expect(placesOn(c.pages[0], (s: any) => s.id).map((x) => x[0])).toEqual(['end', 'top', 'after:a']);
    expect(putOnPage(c, 'x', 'home', 'after:a')).toBe(true); expect(c.pages[0].sections.map((s: any) => s.id)).toEqual(['a', 'x', 'b']);
    expect(putOnPage(c, 'y', testPage(c).id)).toBe(false); expect(throwAway(c, 'y').id).toBe('y'); expect(testPage(c).sections).toEqual([]);
  });
  it('never reaches visitors: no static page, no change to publish', () => {
    const live: any = normalize(null), draft: any = JSON.parse(JSON.stringify(live)); tryOn(draft, { id: 'x', type: 'cta' });
    expect(withoutTest(draft).pages.some(isTest)).toBe(false); expect(withoutTest(live)).toBe(live);
    expect(seoPages(draft).some((e: any) => isTest(e.page))).toBe(false); expect(changeList(draft, live)).toEqual([]);
  });
  it('survives saving and loading', () => { const d: any = normalize(null); tryOn(d, { id: 'x', type: 'cta' }); expect((normalize(JSON.parse(JSON.stringify(d))) as any).pages.some(isTest)).toBe(true); });
});
