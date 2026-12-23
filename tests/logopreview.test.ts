import { describe, expect, it } from 'vitest';
import { normalize } from '../src/studio/data';
import { PRODUCT_BLANK, shopProducts, wishClean, catalogueProducts, productLive } from '../src/studio/shop';
import { mockupSettings } from '../src/studio/mockup';
import { relatedItems } from '../src/studio/related';
import { needsLogo, logoState, logoQueue, productsFromPictures, clearBackground, trimBox, logoLight, inkFor, knockWhite } from '../src/studio/logopreview';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const cfg = (o: Any = {}): Any => normalize({
  categories: [{ id: 'gifts', label: 'Giveaways', kind: 'service' }, { id: 'mugs', label: 'Mugs', parent: 'gifts' }, { id: 'print', label: 'Print' }],
  media: [{ id: 'm1', kind: 'image', label: 'White mug', category: 'mugs', url: 'https://x.test/1.jpg' }, { id: 'm2', kind: 'image', label: 'Pen', category: 'print', url: 'https://x.test/2.jpg' }, { id: 'v', kind: 'video', label: 'V', url: 'https://x.test/v.mp4' }],
  products: [{ ...PRODUCT_BLANK(), id: 'a', type: 'mugs', media: ['m1'] }, { ...PRODUCT_BLANK(), id: 'b', type: 'print', media: ['m2'] }, { ...PRODUCT_BLANK(), id: 'c', type: 'gifts' }],
  shop: { logo: { on: true, cats: ['gifts'] } }, ...o
});
const ready = (c: Any) => { c.mockups = { photos: [{ id: 'x', media: 'm1', corners: [[0, 0], [1, 0], [1, 1], [0, 1]], ready: true }] }; return c; };
const ids = (l: Any[]) => l.map((p) => p.id);

describe('logo on the products', () => {
  it('a product in a logo category waits off the site until its card picture is set up', () => {
    const c = cfg(), sec = { source: 'all' };
    expect(needsLogo(c, c.products[0])).toBe(true); expect(needsLogo(c, c.products[1])).toBe(false);
    expect(c.products.map((p: Any) => logoState(c, p))).toEqual(['setup', 'none', 'photo']);
    expect(ids(shopProducts(c, sec))).toEqual(['b']);
    expect(ids(shopProducts(c, sec, { preview: true }))).toEqual(['a', 'b', 'c']);
    expect(ids(wishClean(c, [{ id: 'a', qty: 1 }, { id: 'b', qty: 1 }]))).toEqual(['b']);
    expect(ids(catalogueProducts(c, { items: ['a', 'b'] }))).toEqual(['b']);
    ready(c);
    expect(ids(shopProducts(c, sec))).toEqual(['a', 'b']);
    expect(logoQueue(c).map((x: Any) => x.p.id + x.state)).toEqual(['cphoto', 'aready']);
  });
  it('a setup that was started but not approved does not count, and neither does another photo', () => {
    const c = ready(cfg()); c.mockups.photos[0].ready = false; expect(logoState(c, c.products[0])).toBe('setup');
    c.mockups.photos[0].ready = true; c.products[0].media = ['v', 'm1']; expect(logoState(c, c.products[0])).toBe('photo');
  });
  it('off, or in a client presentation, nothing is held back', () => {
    expect(ids(shopProducts(cfg({ shop: {} }), { source: 'all' }))).toEqual(['a', 'b', 'c']);
    expect(productLive({ ...cfg(), __proposal: {} }, cfg().products[0])).toBe(true);
  });
  it('waiting products are not suggested either', () => {
    const c = cfg(), sec = { from: 'gifts', showServices: false, showPages: false, showNews: false };
    expect(relatedItems(c, sec, {}).map((x: Any) => x.id)).not.toContain('a');
    expect(relatedItems(ready(c), sec, {}).map((x: Any) => x.id)).toContain('a');
  });
  it('photo setups and their approval survive loading the site', () => {
    const c = normalize(ready(cfg()));
    expect(c.mockups.photos[0].ready).toBe(true); expect(mockupSettings(c).photos[0].ready).toBe(true);
  });
  it('makes one product per picture, once', () => {
    const c = cfg({ products: [] });
    const l = productsFromPictures(c, ['m1', 'm1', 'm2', 'v'], PRODUCT_BLANK) as Any[];
    expect(l.map((p) => [p.title.en, p.type, p.media[0]])).toEqual([['White mug', 'mugs', 'm1'], ['Pen', 'gifts', 'm2']]);
    c.products = l; expect(productsFromPictures(c, ['m1'], PRODUCT_BLANK)).toEqual([]);
  });
});

/** w×h pixels, each from f(x, y) = [r, g, b, a]. */
const px = (w: number, h: number, f: (x: number, y: number) => number[]) => { const d = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d.set(f(x, y), (y * w + x) * 4); return d; };
describe('the visitor\'s logo', () => {
  const ring = (x: number, y: number) => (x >= 5 && x < 15 && y >= 5 && y < 15 && !(x >= 8 && x < 12 && y >= 8 && y < 12));
  it('takes a plain background off but keeps white enclosed by the logo, then trims', () => {
    const d = px(20, 20, (x, y) => (ring(x, y) ? [0, 60, 160, 255] : [255, 255, 255, 255]));
    expect(clearBackground(d, 20, 20)).toBe(true);
    expect(d[3]).toBe(0); expect(d[(10 * 20 + 10) * 4 + 3]).toBe(255); expect(d[(6 * 20 + 6) * 4 + 3]).toBe(255);
    expect(trimBox(d, 20, 20)).toEqual({ x: 5, y: 5, w: 10, h: 10 });
  });
  it('leaves photos and see-through logos alone', () => {
    expect(clearBackground(px(20, 20, (x, y) => [x * 12, y * 12, 90, 255]), 20, 20)).toBe(false);
    expect(clearBackground(px(20, 20, (x, y) => (ring(x, y) ? [0, 0, 0, 255] : [255, 255, 255, 0])), 20, 20)).toBe(false);
    expect(trimBox(px(4, 4, () => [0, 0, 0, 0]), 4, 4)).toBe(null);
  });
  it('a one-colour version keeps the holes of the logo', () => {
    const d = px(4, 1, (x) => (x < 2 ? [0, 60, 160, 255] : [255, 255, 255, 255]));
    expect(knockWhite(d)).toBe(true); expect([d[3], d[11]]).toEqual([255, 0]);
    const white = px(4, 1, () => [255, 255, 255, 255]); expect(knockWhite(white)).toBe(false); expect(white[3]).toBe(255);
  });
  it('switches to one colour only when the logo would vanish', () => {
    expect(logoLight(px(4, 4, () => [255, 255, 255, 255]))).toBeCloseTo(1);
    expect(inkFor(0.1, 0.2)).toBe('white'); expect(inkFor(0.1, 0.9)).toBe(''); expect(inkFor(0.9, 0.95)).toBe('dark'); expect(inkFor(0.9, 0.3)).toBe('');
  });
});
