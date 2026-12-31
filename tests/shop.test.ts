import { describe, expect, it } from 'vitest';
import { normalize } from '../src/studio/data';
import { PRODUCT_BLANK, priceText, priceShown, autoBands, bandsFor, inBand, shopProducts, filterProducts, minQty, cleanQty, wishAdd, wishClean, productJsonLd, sampleProducts, wishCsv, typesIn, picksNote } from '../src/studio/shop';
import { keyArea, configAreas, AREA_IDS } from '../src/studio/roles';
import { TEMPLATES, sectionFromTemplate } from '../src/studio/blocks';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const prod = (o: Any) => ({ ...PRODUCT_BLANK(), ...o });

describe('shop model', () => {
  it('fills shop settings and products in older saves', () => {
    const c = normalize({ products: [{ id: 'p-1', title: 'Mug' }, null, { title: 'no id' }], shop: { currency: 'AED', wish: { on: false } } });
    expect(c.products.length).toBe(1);
    expect(c.products[0]).toMatchObject({ id: 'p-1', title: 'Mug', media: [], videos: [], moq: '' });
    expect(c.shop).toMatchObject({ currency: 'AED', showPrices: true, types: [], bands: [] });
    expect(c.shop.wish.on).toBe(false);
    expect(c.shop.wish.title).toBeTruthy();
    expect(normalize({}).products).toEqual([]);
  });
  it('writes prices in words', () => {
    expect(priceText(prod({ priceFrom: 10, priceTo: 20, unit: 'piece' }), 'AED')).toBe('AED 10 – 20 / piece');
    expect(priceText(prod({ priceFrom: 20, priceTo: 10 }), '')).toBe('10 – 20');
    expect(priceText(prod({ priceFrom: 5 }), 'AED')).toBe('From AED 5');
    expect(priceText(prod({ priceTo: 1500 }), '')).toBe('Up to 1,500');
    expect(priceText(prod({ priceFrom: 7, priceTo: 7 }), '')).toBe('7');
    expect(priceText(prod({}), '')).toBe('Price on request');
    expect(priceText(prod({ priceNote: 'On request' }), '')).toBe('On request');
  });
  it('shows or hides prices: product, then section, then site', () => {
    const cfg: Any = { shop: { showPrices: false } }, p = prod({ priceFrom: 1 });
    expect(priceShown(cfg, {}, p)).toBe(false);
    expect(priceShown(cfg, { prices: 'show' }, p)).toBe(true);
    expect(priceShown({ shop: { showPrices: true } }, { prices: 'hide' }, p)).toBe(false);
    expect(priceShown(cfg, { prices: 'show' }, { ...p, hidePrice: true })).toBe(false);
  });
  it('writes the visitor\'s picks for a message, and leaves out products that are gone', () => {
    const cfg: Any = { products: [prod({ id: 'a', title: { en: 'Roll-up', ar: 'رول أب' } }), prod({ id: 'b', title: 'Bag' })] };
    expect(picksNote(cfg, [{ id: 'a', qty: 2 }, { id: 'x', qty: 1 }, { id: 'b', qty: 1 }])).toBe('2 × Roll-up\nBag');
    expect(picksNote(cfg, [])).toBe('');
    expect(priceShown({ shop: { showPrices: true } }, { prices: 'none' }, prod({ priceFrom: 1 }))).toBe(false);
  });
  it('makes round price ranges and matches products to them', () => {
    const list = [3, 8, 12, 40, 90, 260].map((v, i) => prod({ id: 'p' + i, priceFrom: v }));
    const b = autoBands(list);
    expect(b.length).toBeGreaterThan(1);
    expect(b[0].min).toBe(0); expect(b[b.length - 1].max).toBe(null);
    list.forEach((p: Any) => expect(b.filter((x: Any) => inBand(p, x)).length).toBeGreaterThan(0));
    expect(autoBands([prod({ priceFrom: 5 })])).toEqual([]);
    const own = bandsFor({ shop: { bands: [{ id: 'x', min: 0, max: 10 }, { id: 'y', min: 10, max: '' }] } }, list);
    expect(own.map((x: Any) => x.id)).toEqual(['x', 'y']);
    expect(inBand(prod({ priceFrom: 8, priceTo: 15 }), own[1])).toBe(true);
    expect(inBand(prod({}), { id: 'none' })).toBe(true);
  });
  it('picks a section\'s products: all, types, picked, never hidden, samples only in preview', () => {
    const cfg: Any = { shop: { types: [{ id: 't1', label: 'Gifts' }, { id: 't2', label: 'Print' }] }, products: [
      prod({ id: 'a', title: 'B mug', type: 't1', priceFrom: 9 }), prod({ id: 'b', title: 'A pen', type: 't1', priceFrom: 2 }),
      prod({ id: 'c', title: 'Banner', type: 't2' }), prod({ id: 'h', hidden: true }), prod({ id: 's', sample: true, type: 't2' })] };
    expect(shopProducts(cfg, { source: 'all' }).map((p: Any) => p.id)).toEqual(['a', 'b', 'c']);
    expect(shopProducts(cfg, { source: 'all' }, { preview: true }).map((p: Any) => p.id)).toEqual(['a', 'b', 'c', 's']);
    expect(shopProducts(cfg, { source: 'types', types: ['t2'] }).map((p: Any) => p.id)).toEqual(['c']);
    expect(shopProducts(cfg, { source: 'pick', picks: ['c', 'h', 'a'] }).map((p: Any) => p.id)).toEqual(['c', 'a']);
    expect(shopProducts(cfg, { source: 'all', sort: 'name' }).map((p: Any) => p.id)).toEqual(['b', 'a', 'c']);
    expect(shopProducts(cfg, { source: 'all', sort: 'low' }).map((p: Any) => p.id)).toEqual(['b', 'a', 'c']);
    expect(shopProducts(cfg, { source: 'all', sort: 'high', limit: 1 }).map((p: Any) => p.id)).toEqual(['a']);
    const all = shopProducts(cfg, { source: 'all' });
    expect(typesIn(cfg, all).map((t: Any) => t.id)).toEqual(['t1', 't2']);
    expect(filterProducts(cfg, all, { type: 't1', q: 'pen' }).map((p: Any) => p.id)).toEqual(['b']);
    expect(filterProducts(cfg, all, { q: 'print' }).map((p: Any) => p.id)).toEqual(['c']);
  });
  it('keeps quantities at or above the minimum order', () => {
    const p = prod({ id: 'm', moq: 50 });
    expect(minQty(p)).toBe(50); expect(minQty(prod({}))).toBe(1);
    expect(cleanQty(p, 3)).toBe(50); expect(cleanQty(p, 72.6)).toBe(73); expect(cleanQty(p, 1e9)).toBe(1000000);
    let l = wishAdd([], p, 10); expect(l).toEqual([{ id: 'm', qty: 50 }]);
    l = wishAdd(l, p, 20); expect(l[0].qty).toBe(70);
    l = wishAdd(l, p, 60, { replace: true }); expect(l[0].qty).toBe(60);
    const cfg: Any = { products: [p, prod({ id: 's', sample: true })] };
    expect(wishClean(cfg, [{ id: 'm', qty: 1 }, { id: 'gone', qty: 5 }, { id: 's', qty: 2 }, { id: 'm', qty: 9 }])).toEqual([{ id: 'm', qty: 50 }]);
    expect(wishClean(cfg, [{ id: 's', qty: 2 }], { preview: true })).toEqual([{ id: 's', qty: 2 }]);
  });
  it('tells search engines about shown products only, with prices only when shown and a currency is set', () => {
    const cfg: Any = { shop: { currency: 'aed', showPrices: true, types: [{ id: 't', label: 'Gifts' }] }, products: [prod({ id: 'a', title: 'Mug', type: 't', priceFrom: 10, priceTo: 20, moq: 50, media: ['m1'] }), prod({ id: 's', sample: true })] };
    const ld: Any = productJsonLd(cfg, [{ type: 'shop', source: 'all' }], { img: (id: string) => (id ? 'https://x/' + id + '.jpg' : '') } as Any);
    expect(ld['@type']).toBe('ItemList');
    expect(ld.itemListElement.length).toBe(1);
    expect(ld.itemListElement[0].item).toMatchObject({ name: 'Mug', category: 'Gifts', image: 'https://x/m1.jpg', offers: { priceCurrency: 'AED', lowPrice: 10, highPrice: 20 } });
    const hidden: Any = productJsonLd(cfg, [{ type: 'shop', source: 'all', prices: 'hide' }]);
    expect(hidden.itemListElement[0].item.offers).toBeUndefined();
    expect(productJsonLd({ ...cfg, shop: { ...cfg.shop, ld: false } }, [{ type: 'shop' }])).toBe(null);
    expect(productJsonLd(cfg, [{ type: 'shop', hidden: true }])).toBe(null);
  });
  it('adds marked samples with no prices', () => {
    const cfg: Any = normalize({});
    const l = sampleProducts(cfg);
    expect(l.length).toBe(4);
    l.forEach((p: Any) => { expect(p.sample).toBe(true); expect(p.priceFrom).toBe(''); expect(p.title.en).toMatch(/^Sample/); expect(p.title.ar).toBeTruthy(); });
    expect(cfg.shop.types.length).toBe(0); // sample types go into the site's one category list
    expect(cfg.categories.some((c: Any) => c.id === 'sample-type-a')).toBe(true);
    expect(l[0].type).toBe('sample-type-a');
  });
  it('exports wish lists as CSV, one row per product', () => {
    const csv = wishCsv([{ sent_at: '2026-12-03T10:00:00Z', status: 'new', name: 'Sam, Jr', email: 'a@b.co', items: [{ title: { en: 'Mug' }, qty: 50, moq: 50 }, { title: 'Pen', qty: 3 }], note: 'Hi "there"' }]);
    const rows = csv.split('\r\n');
    expect(rows.length).toBe(3);
    expect(rows[1]).toContain('"Sam, Jr"'); expect(rows[1]).toContain('Mug'); expect(rows[1]).toContain('"Hi ""there"""');
  });
  it('belongs to the Shop area in team roles', () => {
    expect(AREA_IDS).toContain('shop');
    expect(keyArea('products')).toBe('shop'); expect(keyArea('shop')).toBe('shop');
    expect(configAreas({ products: [] }, { products: [{ id: 'p' }] })).toEqual(['shop']);
  });
  it('has six shop templates in English and Arabic', () => {
    const t = TEMPLATES.filter((x: Any) => x.group === 'shop');
    expect(t.map((x) => x.id)).toEqual(['shop-grid', 'shop-side', 'shop-cards', 'shop-compact', 'shop-strip', 'shop-picks']);
    t.forEach((x: Any) => { const s: Any = sectionFromTemplate(x.id); expect(s.type).toBe(x.id === 'shop-picks' ? 'picks' : 'shop'); if (s.type === 'shop') expect(s.wish).toBe(true); expect(s.title.ar).toBeTruthy(); });
  });
});

describe('product "More information" link', () => {
  it('keeps https links only', async () => {
    const { productLink } = await import('../src/studio/shop');
    expect(productLink({ link: 'https://spectrum-sys.uk/product/x/' })).toBe('https://spectrum-sys.uk/product/x/');
    expect(productLink({ link: 'http://x.com' })).toBe('');
    expect(productLink({ link: 'javascript:alert(1)' })).toBe('');
    expect(productLink({ link: 'https://a.com/"onmouseover' })).toBe('');
    expect(productLink({})).toBe('');
  });
});

describe('photoBackdrop', () => {
  it('is off by default and checks the colour and space', async () => {
    const { photoBackdrop, normalizeShop } = await import('../src/studio/shop.js');
    const cfg: any = normalizeShop({});
    expect(photoBackdrop(cfg)).toBe(null);
    cfg.shop.backdrop.on = true;
    expect(photoBackdrop(cfg)).toEqual({ color: '#f1f2f4', whole: true, pad: 6 });
    cfg.shop.backdrop = { on: true, color: 'url(x)', whole: false, pad: 99 };
    expect(photoBackdrop(cfg)).toEqual({ color: '#f1f2f4', whole: false, pad: 20 });
    cfg.shop.backdrop.color = '#EEF';
    expect(photoBackdrop(cfg)?.color).toBe('#EEF');
  });
});
