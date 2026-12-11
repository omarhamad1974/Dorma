import { describe, expect, it } from 'vitest';
import { normalize } from '../src/studio/data';
import { PRODUCT_BLANK, CATALOGUE_BLANK, normalizeCatalogue, catalogueProducts, catalogueSection, shopProducts, productFromPage, pagePictures, productOfPage,
  catalogueSnapshot, snapshotMedia, snapshotStale, cataloguePlaces, catalogueName, SELECTION_WORDS } from '../src/studio/shop';
import { buildProposalSite, normalizeProposal } from '../src/studio/proposals';
import { keyArea } from '../src/studio/roles';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const prod = (o: Any) => ({ ...PRODUCT_BLANK(), ...o });

const base = () => normalize({
  shop: { currency: 'EGP' },
  categories: [{ id: 'bags', label: { en: 'Bags', ar: 'حقائب' } }, { id: 'tote', label: 'Tote', parent: 'bags' }, { id: 'pens', label: 'Pens' }],
  products: [
    prod({ id: 'p-a', title: { en: 'Tote bag', ar: 'حقيبة' }, type: 'tote', priceFrom: 10, priceTo: 20, media: ['m1', 'm2'] }),
    prod({ id: 'p-b', title: 'Pen', type: 'pens', priceFrom: 2 }),
    prod({ id: 'p-c', title: 'Secret', catOnly: true, media: ['m3'] }),
    prod({ id: 'p-h', title: 'Hidden', hidden: true }),
    prod({ id: 'p-s', title: 'Sample', sample: true })
  ],
  catalogues: [{ id: 'cat-1', name: 'Spring', title: { en: 'For you', ar: 'لكم' }, items: ['p-c', 'p-a', 'p-h', 'p-s', 'gone', 'p-a'], look: { layout: 'list', cols: 9, filters: 'nope' } }]
});

describe('catalogues model', () => {
  it('fills catalogues, product fields and selection words in older saves', () => {
    const c = normalize({ products: [{ id: 'p-1', title: 'Mug' }] });
    expect(c.catalogues).toEqual([]);
    expect(c.products[0]).toMatchObject({ page: '', catOnly: false });
    expect(c.shop.selection.title).toEqual(SELECTION_WORDS().title);
    const n = normalizeCatalogue({ id: 'x', items: ['a', 'a', 3, 'b'], look: { layout: 'list', cols: 9, ratio: 'odd', search: false } });
    expect(n.items).toEqual(['a', 'b']);
    expect(n.look).toEqual({ layout: 'list', cols: 5, ratio: '1/1', filters: 'top', search: false });
    expect(CATALOGUE_BLANK().id).toMatch(/^cat-/);
    expect(catalogueName({ name: '', title: { en: 'Title', ar: '' } })).toBe('Title');
    expect(catalogueName({})).toBe('Untitled catalogue');
  });

  it('shows the catalogue in its order, without hidden, missing or sample products', () => {
    const c = base(), cat = c.catalogues[0];
    expect(catalogueProducts(c, cat).map((p: Any) => p.id)).toEqual(['p-c', 'p-a']);
    expect(catalogueProducts(c, cat, { samples: true }).map((p: Any) => p.id)).toEqual(['p-c', 'p-a', 'p-s']);
    const sec = catalogueSection(cat);
    expect(sec).toMatchObject({ type: 'shop', source: 'catalogue', catalogue: 'cat-1', layout: 'list', cols: 5, filters: 'top' });
    expect(shopProducts(c, sec).map((p: Any) => p.id)).toEqual(['p-c', 'p-a']);
    expect(shopProducts(c, { ...sec, catalogue: 'nope' })).toEqual([]);
  });

  it('keeps "only in catalogues" products out of every-product and category sections, but not out of picks', () => {
    const c = base();
    expect(shopProducts(c, { source: 'all' }).map((p: Any) => p.id)).toEqual(['p-a', 'p-b']);
    expect(shopProducts(c, { source: 'types', types: ['bags'] }).map((p: Any) => p.id)).toEqual(['p-a']);
    expect(shopProducts(c, { source: 'pick', picks: ['p-c'] }).map((p: Any) => p.id)).toEqual(['p-c']);
  });

  it('makes a product from a service page: name, line, pictures and the page link, no price', () => {
    const page = { id: 'printing', title: { en: 'Printing', ar: 'الطباعة' }, sections: [
      { id: 'h', type: 'hero', media: 'hero1', lede: { en: 'We print', ar: 'نطبع' } },
      { id: 'x', type: 'grid', hidden: true, items: [{ media: 'hiddenpic' }] },
      { id: 'g', type: 'grid', items: [{ media: 'g1' }, { media: 'hero1' }, { media: 'g2' }] }] };
    expect(pagePictures(page)).toEqual(['hero1', 'g1', 'g2']);
    expect(pagePictures(page, 2)).toEqual(['hero1', 'g1']);
    const p = productFromPage(page);
    expect(p).toMatchObject({ title: { en: 'Printing', ar: 'الطباعة' }, text: { en: 'We print', ar: 'نطبع' }, media: ['hero1', 'g1', 'g2'], page: 'printing', catOnly: true, priceFrom: '', priceTo: '' });
    const c = base(); c.products.push(p);
    expect(productOfPage(c, 'printing')).toBe(p);
    expect(productOfPage(c, '')).toBe(null);
  });

  it('takes a copy for a client with the products, their categories and the currency', () => {
    const c = base(), cat = c.catalogues[0];
    const snap = catalogueSnapshot(c, cat, '2026-12-11T10:00:00Z');
    expect(snap.products.map((p: Any) => p.id)).toEqual(['p-c', 'p-a']);
    expect(snap.products[1]).toMatchObject({ priceFrom: 10, priceTo: 20, type: 'tote' });
    expect(snap.products[1]).not.toHaveProperty('hidden');
    expect(snap.cats.map((x: Any) => x.id)).toEqual(['bags', 'tote']); // the main category comes along for the filter
    expect(snap.currency).toBe('EGP');
    expect(snapshotMedia(snap)).toEqual(['m3', 'm1', 'm2']);
    expect(snapshotStale(c, cat, snap)).toBe(false);
    c.products[0].priceTo = 25;
    expect(snapshotStale(c, cat, snap)).toBe(true);
    expect(snapshotStale(c, cat, null)).toBe(true);
  });

  it('lists the pages, pop-ups and blocks that show a catalogue', () => {
    const c = base();
    c.pages = [{ id: 'home', title: 'Home', sections: [{ id: 's', type: 'shop', source: 'catalogue', catalogue: 'cat-1' }, { id: 't', type: 'shop', source: 'all' }] }];
    c.blocks = [{ id: 'b1', name: 'Block', section: { type: 'shop', source: 'catalogue', catalogue: 'cat-1' } }];
    expect(cataloguePlaces(c, 'cat-1').map((x: Any) => x.kind + ':' + x.id)).toEqual(['page:home', 'block:b1']);
  });

  it('belongs to the shop area for publishing', () => {
    expect(keyArea('catalogues')).toBe('shop');
  });
});

describe('catalogue presentations', () => {
  it('shows only the copied products, with the selection words, on the overview', () => {
    const live = base(); live.site = { ...live.site, languages: 'both', defaultLang: 'en' };
    live.shop.selection.title = { en: 'Our picks', ar: 'اختياراتنا' };
    const snap = catalogueSnapshot(live, live.catalogues[0]);
    const d = normalizeProposal({ kind: 'catalogue', client: { name: { en: 'Acme', ar: '' } }, catalogue: { id: 'cat-1', snap, to: 'u-1', guests: false } });
    expect(d.catalogue).toMatchObject({ id: 'cat-1', to: 'u-1', guests: false });
    const site: Any = buildProposalSite(live, d, 'acme-k7p2');
    expect(site.products.map((p: Any) => p.id)).toEqual(['p-c', 'p-a']);
    expect(site.products.every((p: Any) => !p.catOnly && !p.hidden)).toBe(true);
    const sec = site.pages[0].sections.find((s: Any) => s.id === 'pr-catalogue');
    expect(sec).toMatchObject({ type: 'shop', source: 'pick', picks: ['p-c', 'p-a'], layout: 'list', title: { en: 'For you', ar: 'لكم' }, wish: true });
    expect(site.pages[0].sections.map((s: Any) => s.id).indexOf('pr-catalogue')).toBe(1); // right after the cover
    expect(site.shop.wish).toMatchObject({ on: true, title: { en: 'Our picks', ar: 'اختياراتنا' } });
    expect(site.shop.currency).toBe('EGP');
    expect(site.__proposal.catalogue).toEqual({ id: 'cat-1', guests: false });
  });

  it('changes nothing for other presentations', () => {
    const live = base();
    const site: Any = buildProposalSite(live, { kind: 'proposal' }, 'x-abcd');
    expect(site.products).toBe(live.products);
    expect(site.__proposal.catalogue).toBe(null);
    expect(site.pages[0].sections.some((s: Any) => s.id === 'pr-catalogue')).toBe(false);
  });
});
