import { describe, it, expect } from 'vitest';
import { boxPlaces, dotPlaces, dotColour, dotSource, screenList } from '../src/studio/motionparts.js';
import { applyServicesTree } from '../src/studio/servicesfill.js';

type Any = any;
const draw = (w: number, h: number, at: (x: number, y: number) => number[]) => { const a = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) a.set(at(x, y), (y * w + x) * 4); return a; };

describe('opening made of dots', () => {
  it('dots stand only where something is drawn, never more than asked for', () => {
    const px = draw(100, 50, (x) => (x < 50 ? [255, 0, 0, 255] : [0, 0, 0, 0])), d = dotPlaces(px, 100, 50, 200);
    expect(d.length).toBeGreaterThan(120); expect(d.length).toBeLessThanOrEqual(200); d.forEach((p: Any) => { expect(p.x).toBeLessThan(.5); expect([p.r, p.g, p.b]).toEqual([255, 0, 0]); });
    expect(dotPlaces(draw(10, 10, () => [0, 0, 0, 0]), 10, 10)).toEqual([]); expect(dotPlaces(null as Any, 0, 0)).toEqual([]);
  });
  it('a picture on a plain background keeps the subject only, a full photo keeps everything', () => {
    const plain = draw(60, 60, (x, y) => (Math.hypot(x - 30, y - 30) < 12 ? [20, 20, 200, 255] : [250, 250, 250, 255])); dotPlaces(plain, 60, 60, 400).forEach((p: Any) => expect(p.b - p.r).toBeGreaterThan(100));
    const photo = draw(60, 60, (x, y) => [x * 4, y * 4, 120, 255]); expect(dotPlaces(photo, 60, 60, 400).length).toBeGreaterThan(300);
  });
  it('colours that would vanish on the background move away from it', () => {
    expect(dotColour([255, 255, 255], false)).not.toBe('rgb(255,255,255)'); expect(dotColour([10, 10, 10], true)).not.toBe('rgb(16,16,16)'); expect(dotColour([240, 0, 112], false)).toBe('rgb(240,0,112)');
  });
  it('draws the word when there is no picture', () => { expect(dotSource({ draw: 'picture' })).toBe('word'); expect(dotSource({ draw: 'picture', media: 'a' })).toBe('picture'); expect(dotSource({ draw: 'logo' })).toBe('logo'); expect(dotSource({})).toBe('word'); });
});
describe('device screens and printed cards', () => {
  it('empty screens take Library pictures not used on the others, and a device can be left out', () => {
    expect(screenList({ computer: 'a' }, ['a', 'b', 'c'])).toEqual([{ kind: 'computer', media: 'a' }, { kind: 'tablet', media: 'b' }, { kind: 'phone', media: 'c' }]);
    expect(screenList({ tabletOff: true }, []).map((x: Any) => x.kind)).toEqual(['computer', 'phone']);
  });
  it('printed cards fill from the services tree', () => {
    const c: Any = { site: {}, motion: { deco: {} }, flows: [], modals: [], needs: [], media: [], categories: [{ id: 'co', kind: 'service', label: 'Co' }, { id: 'a', parent: 'co', label: 'A' }, { id: 'b', parent: 'co', label: 'B' }], pages: [{ id: 'home', sections: [{ id: 'x', type: 'styleReveal', source: 'tree', limit: 8 }] }] };
    expect((applyServicesTree(c) as Any).pages[0].sections[0].stackCards.map((x: Any) => x._cat)).toEqual(['a', 'b']);
  });
});
describe('dots that become a video', () => {
  it('fill the box evenly, stay inside it and never need more dots than there are', () => {
    for (const [n, w, h] of [[1900, 300, 533], [4600, 1080, 607], [7, 50, 50]]) { const p = boxPlaces(n, { x: 10, y: 20, w, h }); expect(p.at.length).toBe(p.cols * p.rows); expect(p.at.length).toBeLessThanOrEqual(n); expect(p.at.length).toBeGreaterThan(n * .85 - 4); p.at.forEach((d) => { expect(d.x).toBeGreaterThan(10); expect(d.x).toBeLessThan(10 + w); expect(d.y).toBeGreaterThan(20); expect(d.y).toBeLessThan(20 + h); }); }
    expect(boxPlaces(0, { x: 0, y: 0, w: 1, h: 1 }).at).toEqual([]);
  });
});
