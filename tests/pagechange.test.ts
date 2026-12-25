import { describe, expect, it } from 'vitest';
import { PAGE_CHANGES, changeFor, coverPath, farCorner, inkPath, pageAt, shapePath, step } from '../src/studio/pagechange';
import { normalize } from '../src/studio/data';

const cfg = (pageChange: any, pages: any[] = []) => ({ motion: { pageChange }, theme: { accent: '#ffcb08' }, site: { homePage: 'home' }, pages, posts: [{ id: 'p1', title: 'News' }] });
/* every x and y in a path made of straight lines */
const nums = (d: string) => (d.match(/-?\d+(\.\d+)?/g) || []).map(Number);

describe('page changes', () => {
  it('is off until chosen, in new and older saves', () => {
    expect(normalize(null).motion.pageChange.style).toBe('none');
    expect(changeFor(normalize(null), null)).toBeNull();
    const old: any = normalize(null); delete old.motion.pageChange;
    expect(normalize(old).motion.pageChange).toMatchObject({ style: 'none', phones: true });
  });
  it('lets a page choose its own, or none', () => {
    const c = cfg({ style: 'curve' });
    expect(changeFor(c, {})!.style).toBe('curve');
    expect(changeFor(c, { pageChange: 'ink' })!.style).toBe('ink');
    expect(changeFor(c, { pageChange: 'none' })).toBeNull();
    expect(changeFor(c, { pageChange: 'nonsense' })!.style).toBe('curve');
    expect(changeFor(cfg({ style: 'none' }), { pageChange: 'slant' })!.style).toBe('slant');
  });
  it('stays still for less motion, and on phones when switched off', () => {
    expect(changeFor(cfg({ style: 'curve' }), {}, { still: true })).toBeNull();
    expect(changeFor(cfg({ style: 'curve' }), {}, { phone: true })).toBeTruthy();
    expect(changeFor(cfg({ style: 'curve', phones: false }), {}, { phone: true })).toBeNull();
  });
  it('uses the accent, and three sheets for plates', () => {
    expect(changeFor(cfg({ style: 'curve' }), {})!.colors).toEqual(['#ffcb08']);
    expect(changeFor(cfg({ style: 'plates', color: '#112233' }), {})!.colors).toEqual(['#00aeef', '#ec008c', '#112233']);
    expect(changeFor(cfg({ style: 'curve', time: 99 }), {})!.time).toBe(3);
  });
  it('reads an address the way the site does', () => {
    const c = cfg({}, [{ id: 'home' }, { id: 'about' }]);
    expect(pageAt(c, 'about')!.id).toBe('about');
    expect(pageAt(c, 'about/team')!.id).toBe('about');
    expect(pageAt(c, '')!.id).toBe('home');
    expect(pageAt(c, 'gone')!.id).toBe('home');
    expect(pageAt(c, 'post/p1')).toEqual({ id: 'post/p1', title: 'News' });
    ['admin', 'for/acme', 'client', 'rfq/x'].forEach((a) => expect(pageAt(c, a)).toBeNull());
  });
  it('covers the whole screen in the middle and nothing at the ends', () => {
    PAGE_CHANGES.filter(([k]) => k !== 'none' && k !== 'fade').forEach(([k]) => {
      for (const i of [0, 1, 2]) {
        const o = { w: 800, h: 600, i, count: 3 };
        expect(coverPath(k, 'in', 1, o), k).toBe('M0 0H800V600H0Z');
        expect(coverPath(k, 'out', 0, o), k).toBe('M0 0H800V600H0Z');
        expect(coverPath(k, 'in', 0, o), k).toBe('');
        expect(coverPath(k, 'out', 1, o), k).toBe('');
        expect(coverPath(k, 'in', 0.5, o), k).not.toMatch(/NaN|undefined/);
      }
    });
  });
  it('sweeps from the other side in Arabic', () => {
    const en = nums(coverPath('slant', 'in', 0.3, { w: 800, h: 600 })), ar = nums(coverPath('slant', 'in', 0.3, { w: 800, h: 600, rtl: true }));
    expect(en[2]).toBeCloseTo(800 - ar[2], 0);
  });
  it('clears the corners of the screen with every shape', () => {
    expect(farCorner(0, 0, 3, 4)).toBe(5);
    expect(inkPath(1, 1, 0)).toBe(''); expect(shapePath('star', 1, 1, 0)).toBe('');
    expect(step(1, 2, 3)).toBe(1); expect(step(0.2, 2, 3)).toBe(0);
  });
});
