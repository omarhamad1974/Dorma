import { describe, it, expect } from 'vitest';
import { mockupSettings, normalizePhoto, newPhoto, quadPoint, homography, quadMesh, affineFrom, areaPoint, areaOutline, placeDesign,
  logoFor, lightOf, fitSize, areaRatio, mockLabel, mockFileName, kindOf } from '../src/studio/mockup.js';

const Q: [number, number][] = [[10, 20], [110, 30], [100, 130], [5, 120]];
const close = (a: number[], b: number[]) => { expect(a[0]).toBeCloseTo(b[0], 6); expect(a[1]).toBeCloseTo(b[1], 6); };

describe('mockup geometry', () => {
  it('maps the unit square corners onto the four corners', () => {
    close(quadPoint(Q, 0, 0), Q[0]); close(quadPoint(Q, 1, 0), Q[1]); close(quadPoint(Q, 1, 1), Q[2]); close(quadPoint(Q, 0, 1), Q[3]);
    expect(homography(Q)).toHaveLength(8);
  });
  it('a straight rectangle maps evenly', () => {
    close(quadPoint([[0, 0], [200, 0], [200, 100], [0, 100]], 0.25, 0.5), [50, 50]);
  });
  it('the mesh covers the area with 2·n² triangles that keep the corners', () => {
    const m = quadMesh(Q, 4); expect(m).toHaveLength(32);
    close(m[0].d[0], Q[0]); close(m[m.length - 2].d[2], Q[2]);
  });
  it('the flat map takes three points onto three points', () => {
    const t = affineFrom([[0, 0], [1, 0], [0, 1]], [[5, 5], [15, 7], [4, 25]])!;
    const ap = (x: number, y: number) => [t[0] * x + t[2] * y + t[4], t[1] * x + t[3] * y + t[5]];
    close(ap(1, 0), [15, 7]); close(ap(0, 1), [4, 25]);
  });
  it('bend moves the middle of the edges but not the corners; wrap keeps the ends', () => {
    close(areaPoint(Q, 0, 0, 0.5, 0.5), Q[0]); close(areaPoint(Q, 1, 1, 0.5, 0.5), Q[2]);
    expect(areaPoint(Q, 0.5, 0, 0.5)[1]).toBeGreaterThan(quadPoint(Q, 0.5, 0)[1]);
    const R: [number, number][] = [[0, 0], [100, 0], [100, 100], [0, 100]];
    expect(areaPoint(R, 0.1, 0.5, 0, 1)[0]).toBeLessThan(10);  // squeezed towards the side
    expect(areaOutline(Q, 0, 0, 4)).toHaveLength(20);
  });
  it('places a design inside or over an area', () => {
    expect(placeDesign(100, 50, 200, 200, 'fit', 1)).toEqual({ x: 0, y: 50, w: 200, h: 100 });
    expect(placeDesign(100, 50, 200, 200, 'fill')).toEqual({ x: -100, y: 0, w: 400, h: 200 });
    expect(placeDesign(100, 100, 200, 200, 'fit', 0.5).w).toBe(100);
  });
  it('sizes and ratios', () => {
    expect(fitSize(4000, 2000, 2400)).toEqual({ w: 2400, h: 1200 });
    expect(fitSize(800, 600, 2400)).toEqual({ w: 800, h: 600 });
    expect(areaRatio([[0, 0], [0.5, 0], [0.5, 0.5], [0, 0.5]], 200, 100)).toBeCloseTo(2);
  });
});

describe('mockup settings', () => {
  it('fills gaps for older saves', () => {
    const s = mockupSettings({});
    expect(s.design).toBe('logo'); expect(s.photos).toEqual([]); expect(s.suffix.ar).toBe('نموذج');
  });
  it('keeps good photos, drops broken ones and doubles', () => {
    const s = mockupSettings({ mockups: { photos: [{ id: 'a', media: 'm1', corners: [[0, 0], [1, 0], [1, 1], [0, 1]], bend: 9, kind: 'mug' }, { id: 'a', media: 'm2' }, { media: '' }, 'x'] } });
    expect(s.photos).toHaveLength(1); expect(s.photos[0].bend).toBe(1); expect(s.photos[0].kind).toBe('mug');
    expect(normalizePhoto({ media: 'm', corners: [[0, 0]] })!.corners).toHaveLength(4);
  });
  it('guesses the kind of a new photo from its name', () => {
    const p = newPhoto('m1', 'White mug on table')!;
    expect(p.kind).toBe('mug'); expect(p.bend).toBeGreaterThan(0);
    expect(newPhoto('m2', 'Roll up banner')!.fit).toBe('fill');
    expect(newPhoto('m3', 'IMG_2201')!.kind).toBe('other');
  });
  it('picks the logo from the lightness', () => {
    expect(logoFor('auto', 0.9)).toBe('colour'); expect(logoFor('auto', 0.1)).toBe('white'); expect(logoFor('white', 0.9)).toBe('white');
    expect(lightOf('#ffffff')).toBeCloseTo(1); expect(lightOf('#000000')).toBe(0);
  });
  it('names the saved pictures in both languages', () => {
    const s = mockupSettings({});
    expect(mockLabel({ kind: 'mug', name: { en: '', ar: '' } }, 'Logo', s)).toBe('Mug mockup · Logo');
    expect(mockLabel({ kind: 'mug', name: { en: '', ar: '' } }, 'الشعار', s, 'ar')).toBe('كوب نموذج · الشعار');
    expect(mockFileName('tshirt', 'Dorma Logo!', 'image/png')).toBe('mockup-tshirt-dorma-logo.png');
    expect(kindOf('nope')[0]).toBe('other');
  });
});

import { designBox, quadInverse, snapTo, gifSettings, gifPlan } from '../src/studio/mockup.js';
describe('mockup placement and GIF', () => {
  it('reverses the perspective map', () => {
    const p = quadPoint(Q, 0.3, 0.7), uv = quadInverse(Q, p[0], p[1])!;
    expect(uv[0]).toBeCloseTo(0.3, 6); expect(uv[1]).toBeCloseTo(0.7, 6);
  });
  it('places, moves, sizes and turns the design', () => {
    const b = designBox(100, 50, 200, 200, { fit: 'fit', scale: 50, dx: 0.25, dy: 0, rot: 90 });
    expect(b).toMatchObject({ cx: 150, cy: 100, w: 100, h: 50 }); expect(b.rot).toBeCloseTo(Math.PI / 2);
  });
  it('old "fill" photos keep their full size', () => {
    expect(normalizePhoto({ media: 'm', fit: 'fill', scale: 80 })!.scale).toBe(100);
    expect(normalizePhoto({ media: 'm', fit: 'fill', scale: 80, v: 2 })!.scale).toBe(80);
  });
  it('snaps near a target only', () => {
    expect(snapTo(0.01, [0], 0.02)).toEqual([0, 0]); expect(snapTo(0.05, [0], 0.02)).toEqual([0.05, null]);
  });
  it('plans GIF frames that loop smoothly', () => {
    const g = gifSettings({ kind: 'zoom', seconds: 2, fps: 10, zoom: 1.2 }), f = gifPlan(g);
    expect(f).toHaveLength(20); expect(f[0].zoom).toBe(1); expect(Math.max(...f.map(x => x.zoom))).toBeCloseTo(1.2);
    const c = gifPlan(gifSettings({ kind: 'cycle', fps: 10, hold: 1 }), 3);
    expect(c).toHaveLength(30); expect(c[29].design).toBe(2); expect(c[0].design).toBe(0);
    expect(gifSettings({ fps: 99, designs: ['a', 3] })).toMatchObject({ fps: 20, designs: ['a'] });
  });
});
