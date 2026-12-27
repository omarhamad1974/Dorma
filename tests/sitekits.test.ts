// @ts-ignore node types are not installed
import { existsSync } from 'fs';
import { describe, expect, it } from 'vitest';
import { normalize, mediaSlots } from '../src/studio/data';
import { applySmart } from '../src/studio/smartfill';
import { brokenPlacements } from '../src/studio/blocks';
import {
  BUILTIN_KITS, SITE_TYPES, kitById, kitSlots, siteIdFrom, siteIdOk, siteAddress, guessSlots, categoryCount, buildFromKit, buildFromCopy, kitFromSite,
  placeholders, placeholdersIn, placeholderGroups, publishWarning, notPublished, kitPages, cleanBrand,
  siteOwnUrl, siteMarker, sitesChanged, builtSite,
} from '../src/studio/sitekits';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const img = (id: string, category: string, added = '2026-01-01') => ({ id, label: id, kind: 'image', category, path: category + '/' + id + '.jpg', added });
const source = (): Any => {
  const d = normalize(null);
  d.categories = [{ id: 'events', label: 'Events & Activations' }, { id: 'booths', label: 'Booths', parent: 'events' }, { id: 'team', label: 'Our team' }, { id: 'empty', label: 'Nothing here' }];
  d.media = [img('e1', 'events'), img('e2', 'events', '2026-02-01'), img('b1', 'booths'), img('t1', 'team'), { id: 'logo1', label: 'Logo', kind: 'image', category: 'team', path: 'team/logo.png' }];
  return d;
};
const brand = { name: 'Al Noor Clinic', nameAr: 'عيادة النور', line: 'Family care in Dubai', colour: '#1188aa', colour2: '#ffcc00', languages: 'both', phone: '+971 4 000 0000', email: 'hello@example.com' };

describe('site kits', () => {
  it('has five built-in kits, one per type, each with about five pages and a contact pop-up', () => {
    expect(BUILTIN_KITS).toHaveLength(5);
    expect(new Set(BUILTIN_KITS.map((k) => k.type)).size).toBe(5);
    BUILTIN_KITS.forEach((k) => {
      expect(SITE_TYPES.some((t) => t[0] === k.type)).toBe(true);
      const made = k.build(cleanBrand(brand));
      expect(made.pages.length).toBeGreaterThanOrEqual(5);
      expect(made.pages[0].id).toBe('home');
      expect(made.modals.some((m: Any) => m.id === 'md-contact')).toBe(true);
      expect(kitPages(k)).toHaveLength(made.pages.length);
      expect(existsSync('public/templates/kits/' + k.id + '.webp')).toBe(true);
    });
  });

  it('makes a working site from every kit: slots become categories, auto pictures fill, nothing is missing', () => {
    BUILTIN_KITS.forEach((k) => {
      const src = source(), slots: Record<string, string> = {};
      (kitSlots(k) as Any[]).forEach((s: Any, i: number) => { slots[s.key] = i === 0 ? 'events' : ''; });
      const cfg = normalize(buildFromKit(normalize(null), src, { kit: k.id, brand, slots }));
      expect(cfg.site.brand).toBe('Al Noor Clinic');
      expect(cfg.theme.accent).toBe('#1188aa');
      expect(cfg.posts).toEqual([]);
      expect(cfg.pages.some((p: Any) => p.id === 'about-dorma' || p.id === 'agency')).toBe(false); // none of Dorma's pages
      // no "@slot" left anywhere, every slot is a category
      expect(JSON.stringify(cfg.pages)).not.toMatch(/"@[a-z]+"/);
      (kitSlots(k) as Any[]).forEach((s: Any, i: number) => expect(cfg.categories.some((c: Any) => c.id === (i === 0 ? 'events' : s.key) || c.id.startsWith(s.key))).toBe(true));
      // the first slot's pictures (and its sub-category) were copied in
      expect(cfg.media.some((m: Any) => m.id === 'b1')).toBe(true);
      expect(cfg.media.some((m: Any) => m.id === 't1')).toBe(false);
      // pictures fill themselves and no picture place is reported as empty
      const done = applySmart(cfg);
      expect(JSON.stringify(done.pages)).toMatch(/"media":"(e1|e2|b1)"/);
      expect(mediaSlots(cfg).filter((x: Any) => x.state === 'empty')).toEqual([]);
      expect(brokenPlacements(cfg)).toEqual([]);
      // every link goes to a page or modal of the new site
      const ids = new Set(cfg.pages.map((p: Any) => p.id)), mids = new Set(cfg.modals.map((m: Any) => m.id));
      const acts: Any[] = []; const walk = (v: Any) => { if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') { if (typeof v.type === 'string' && 'target' in v) acts.push(v); Object.values(v).forEach(walk); } };
      walk([cfg.pages, cfg.modals, cfg.flows, cfg.site.cta]);
      acts.forEach((a) => { if (a.type === 'page') expect(ids.has(a.target)).toBe(true); if (a.type === 'modal') expect(mids.has(a.target)).toBe(true); });
      // placeholders are there, and Publish warns about them
      expect(publishWarning(cfg)).toBeGreaterThan(5);
    });
  });

  it('gives every kit its own site style, its own opening and a page change, on every page', () => {
    const src = source(), looks = BUILTIN_KITS.map((k) => {
      const cfg: Any = normalize(buildFromKit(normalize(null), src, { kit: k.id, brand, slots: {} }));
      expect(new Set(cfg.pages.map((p: Any) => p.skin))).toEqual(new Set([k.style]));
      expect(cfg.theme[k.style].paper).toBe(k.colours.own.paper); expect(cfg.colorMode).toMatchObject({ default: k.mode, toggle: false });
      expect(cfg.motion.pageChange.style).toBe(k.change); expect(k.change).not.toBe('none');
      return [k.style, cfg.pages[0].sections[0].type, k.change];
    });
    [0, 1, 2].forEach((i) => expect(new Set(looks.map((l) => l[i])).size).toBe(5));
  });

  it('shows built-in scenes while a category is empty, and real pictures as soon as there are any', () => {
    const cfg: Any = normalize(buildFromKit(normalize(null), source(), { kit: 'restaurant', brand, slots: {} })), dish = (c: Any) => applySmart(c).pages[0].sections[1].items[0].media;
    expect(cfg.media.find((m: Any) => m.id === dish(cfg)).kind).toBe('scene');
    cfg.media.push(img('soup', cfg.categories.find((c: Any) => c.id.startsWith('food')).id)); expect(dish(cfg)).toBe('soup');
  });

  it('never puts another company on the 3D objects: plain ones, with the new logo when there is one', () => {
    const open = (logo: string): Any => kitById('shop')!.build(cleanBrand({ ...brand, logo })).pages[0].sections[0];
    expect(open('').model).toContain('plain-paper-bag'); expect(open('').skins).toEqual({}); expect(open('logo1').skins.ARTWORK_Bag_print.media).toBe('logo1');
    expect(open('').c1).toBe('#1188aa');
  });

  it('writes one short word where the name stands very large', () => {
    const word = (name: string, nameAr: string): Any => (kitById('company')!.build(cleanBrand({ name, nameAr })).pages[0].sections[0] as Any).word;
    expect(word('Northline Group', 'مجموعة نورث لاين')).toEqual({ en: 'Northline', ar: 'نورث' }); expect(word('Casa', '')).toEqual({ en: 'Casa', ar: 'Casa' });
  });

  it('puts the brand on the site: name, Arabic name, contact, logo, languages', () => {
    const src = source();
    const cfg = normalize(buildFromKit(normalize(null), src, { kit: 'clinic', brand: { ...brand, logo: 'logo1', languages: 'ar' }, slots: {} }));
    expect(cfg.site.footer.ar).toContain('عيادة النور');
    expect(cfg.site.languages).toBe('ar');
    expect(cfg.site.defaultLang).toBe('ar');
    expect(cfg.site.logo).toBe('logo1');
    expect(cfg.media.some((m: Any) => m.id === 'logo1')).toBe(true);
    expect(JSON.stringify(cfg.pages)).toContain('+971 4 000 0000');
    expect(cfg.loader.text).toBe('AL NOOR CLINIC');
    // the phone bottom menu stays on with the brand's own number, and only buttons that open something on the new site
    expect(cfg.bottomBar.show).toBe(true);
    const bar = cfg.bottomBar.items.map((it: Any) => it.action);
    expect(bar.find((a: Any) => a.type === 'call').target).toBe('+971 4 000 0000');
    expect(bar.find((a: Any) => a.type === 'whatsapp').target).toBe('+971 4 000 0000');
    bar.forEach((a: Any) => { if (a.type === 'page') expect(cfg.pages.some((p: Any) => p.id === a.target)).toBe(true); if (a.type === 'modal') expect(cfg.modals.some((m: Any) => m.id === a.target)).toBe(true); });
    expect(cfg.waButton.show).toBe(false);
    expect(cfg.ai.brand).toContain('Family care in Dubai');
    // an empty slot makes a new category that doesn't clash with the source's
    expect(cfg.categories.find((c: Any) => c.id === 'team-2' || c.id === 'team')).toBeTruthy();
  });

  it('guesses slots from category names, only categories with pictures', () => {
    const src = source();
    const g: Any = guessSlots(src, kitById('company'));
    expect(g.work).toBe('events');
    expect(g.team).toBe('team');
    expect(categoryCount(src, 'events')).toBe(3);
    expect(categoryCount(src, 'empty')).toBe(0);
  });

  it('copies a whole site as a kit without its posts, products and studio-only lists', () => {
    const d = normalize(null); d.products = [{ id: 'p1' }];
    const k = kitFromSite(d);
    expect(k.posts).toEqual([]); expect(k.products).toEqual([]);
    expect(k.pages.length).toBe(d.pages.length);
    const site = buildFromCopy(k, { brand: { name: 'Second', colour: '#123456' }, keepColours: true });
    expect(site.site.brand).toBe('Second');
    expect(site.theme.accent).toBe(d.theme.accent);
    expect(publishWarning(site)).toBe(0); // a copy has real words, no warning
    const recoloured = buildFromCopy(k, { brand: { name: 'Third', colour: '#123456' }, keepColours: false });
    expect(recoloured.theme.accent).toBe('#123456');
  });

  it('finds placeholder words but not picture links', () => {
    expect(placeholdersIn('Hello [Your name] and [[m-1|cap]] and [x]')).toEqual(['Your name']);
    const cfg: Any = { site: { brand: 'A', kit: { placeholders: true } }, pages: [{ id: 'home', title: 'Home', sections: [{ id: 's1', type: 'cta', title: { en: '[Title]', ar: '[العنوان]' } }] }], modals: [], flows: [] };
    expect(placeholders(cfg)).toHaveLength(2);
    expect(placeholderGroups(cfg)).toEqual([{ where: 'Page: Home', go: { panel: 'pages', sel: 'home', section: 's1' }, texts: ['Title', 'العنوان'] }]);
    expect(publishWarning(cfg)).toBe(2);
    cfg.site.kit.placeholders = false; expect(publishWarning(cfg)).toBe(0);
  });

  it('makes safe site addresses', () => {
    expect(siteIdFrom('Al Noor Clinic')).toBe('al-noor-clinic');
    expect(siteIdFrom('Café Zürich')).toBe('cafe-zurich');
    expect(siteIdFrom('عيادة')).toBe('site');
    expect(siteIdFrom('Dorma')).toBe('dorma-site');
    expect(siteIdFrom('Shop', ['shop'])).toBe('shop-2');
    expect(siteIdOk('al-noor')).toBe(true); expect(siteIdOk('dorma')).toBe(false); expect(siteIdOk('-x')).toBe(false); expect(siteIdOk('ab')).toBe(false);
    expect(siteAddress('https://x.github.io/Dorma/#admin', 'al-noor')).toBe('https://x.github.io/Dorma/?site=al-noor');
  });

  it('shows a plain "not published" page for an unknown site', () => {
    const np = notPublished(normalize(null), 'abc');
    expect(np.pages).toHaveLength(1);
    expect(np.loader.enabled).toBe(false);
    expect(normalize(np).pages).toHaveLength(1);
  });
});

describe('own address per site', () => {
  it('builds the address under the Dorma address', () => {
    expect(siteOwnUrl('https://x.github.io/Dorma/', 'cafe')).toBe('https://x.github.io/Dorma/site/cafe/');
    expect(siteOwnUrl('https://x.github.io/Dorma', 'cafe')).toBe('https://x.github.io/Dorma/site/cafe/');
  });
  it('names the site in index.html once, and refuses bad ids', () => {
    const out = siteMarker('<html><head><meta charset="utf-8"><title>x</title>', 'cafe');
    expect(out).toContain('<script>window.__DORMA_SITE__="cafe"</script>');
    expect(out.match(/__DORMA_SITE__/g)!.length).toBe(1);
    expect(() => siteMarker('<meta charset="utf-8">', 'dorma')).toThrow();
    expect(() => siteMarker('<meta charset="utf-8">', 'a"b')).toThrow();
    expect(() => siteMarker('<head></head>', 'cafe')).toThrow();
  });
  it('knows when other sites need building again', () => {
    const built = { sites: [{ id: 'cafe', published_at: '2026-12-05T10:00:00Z' }] };
    expect(sitesChanged(null, [])).toBe('');
    expect(sitesChanged(built, [{ id: 'cafe', published_at: '2026-12-05T10:00:00Z' }])).toBe('');
    expect(sitesChanged(built, [{ id: 'cafe', published_at: '2026-12-05T11:00:00Z' }])).toContain('Published since');
    expect(sitesChanged(built, [{ id: 'cafe', published_at: '2026-12-05T10:00:00Z' }, { id: 'shop', published_at: '2026-12-05T09:00:00Z' }])).toContain('New site');
    expect(sitesChanged(built, [])).toContain('Taken off line');
    expect(sitesChanged(null, [{ id: 'cafe', published_at: '2026-12-05T10:00:00Z' }])).toContain('New site');
    expect(builtSite(built, 'cafe')).toBeTruthy();
    expect(builtSite(null, 'cafe')).toBe(null);
  });
});
