import { describe, it, expect } from 'vitest';
import { newDesigns, designsAt, magicDesigns, magicPage, plainCards, smallGallery, nextLook, SHOWPIECES } from '../src/studio/magicstyles.js';
import { restyleAt } from '../src/studio/lookslevel.js';
import { backToStandard, canGoBack } from '../src/studio/styleall.js';
import { STYLES, styleOf, styleOfType } from '../src/studio/stylekit.js';
import { SECTION_BLANK, SECTION_TYPES } from '../src/studio/data.js';
import { TEMPLATES } from '../src/studio/blocks.js';

type Any = any;
const T = (en: string, ar: string) => ({ en, ar }), clone = (v: Any) => JSON.parse(JSON.stringify(v));
const blank = (t: string): Any => (SECTION_BLANK as Any)[t]();
const make = (t: string): Any => ({ ...blank(t), ...((TEMPLATES as Any[]).find((x) => x.type === t)?.make() || {}) });
const lcg = (seed = 7) => { let x = seed; return () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; };
const go = { type: 'page', target: 'quote' }, btn = { label: T('Ask', 'اسأل'), action: go };
const how = { make, blank, types: SECTION_TYPES as Any };
const site = (): Any => ({ site: { homePage: 'home', brand: 'Dorma', quoteAsk: { page: 'quote' } }, needs: [], motion: { deco: {} }, flows: [], modals: [], blocks: [], media: [{ id: 'm1', category: 'a' }, { id: 'm2', category: 'a' }, { id: 'm3', category: 'a' }],
  categories: [{ id: 'co', kind: 'service', label: 'Print' }, ...[0, 1, 2].map((i) => ({ id: 'g' + i, parent: 'co', label: 'G' + i }))],
  pages: [{ id: 'print', title: 'Print', category: 'co', pageTheme: 'calm', rhythm: 'calm', sections: [
    { ...blank('hero'), id: 'h', type: 'hero', title: T('Big', 'كبير'), lede: T('Words', 'كلام'), media: 'm2', button: btn },
    { ...blank('services'), id: 's', type: 'services', source: 'tree', category: 'co', title: 'All' },
    { ...blank('cards'), id: 'c', type: 'cards', title: T('Why us', 'لماذا'), items: [1, 2, 3].map((n) => ({ title: T('Card ' + n, 'بطاقة ' + n), text: 'Text ' + n, media: 'm' + n, button: btn })) },
    { ...blank('gallery'), id: 'g', type: 'gallery', source: 'pick', photos: ['m1', 'm2', 'm3'].map((media) => ({ media, caption: media, tag: '' })) },
    { ...blank('faq'), id: 'q', type: 'faq', items: [{ title: 'Q', text: 'A' }] },
    { ...blank('cards'), id: 'x', type: 'cards', hidden: true, items: [{ title: 'Off' }] },
    { ...blank('contact'), id: 'k', type: 'contact', title: 'Talk' }] }] });
const sec = (c: Any, id: string) => c.pages[0].sections.find((s: Any) => s.id === id);
const froms = (l: Any[]) => [...new Set(l.map((x) => x.from))].sort();

describe('the Da Vinci button on the page', () => {
  const wordsOf = (x: Any) => [x.title, ...x.items.map((i: Any) => i.title)];
  it('gives three designs at every level, the same each time they are drawn, with every word kept', () => {
    ['close', 'fresh', 'wild'].forEach((lv) => ['h', 's', 'c'].forEach((id) => {
      const c = site(), s = sec(c, id), was = JSON.stringify(c), l = designsAt(c, c.pages[0], s, lv, { ...how, rng: lcg(3) });
      expect(l.length, lv + id).toBe(3); expect(new Set(l.map((d) => d.sig)).size).toBe(3);
      l.forEach((d) => { const x = restyleAt(s, d); expect(x).toEqual(restyleAt(s, d)); expect(x.id).toBe(id); if (id === 'c' && x.items) expect(wordsOf(x)).toEqual(wordsOf(s)); });
      expect(JSON.stringify(c)).toBe(was);
    }));
  });
  it('close keeps to ordinary designs, fresh and wild bring site styles and moving parts', () => {
    const c = site(), all = (lv: string) => { const out = new Set<string>(); for (let i = 0; i < 25; i++) designsAt(c, c.pages[0], sec(c, 'c'), lv, { ...how, rng: lcg(i + 1) }).forEach((d) => out.add(d.from)); return out; };
    const close = all('close'); expect(close.has('style') || close.has('motion') || close.has('davinci')).toBe(false); expect(close.has('modern')).toBe(true);
    expect(all('fresh').has('style')).toBe(true); expect(all('wild').has('style')).toBe(true);
  });
  it('Three more brings designs that were not shown yet', () => {
    const c = site(), seen = new Set<string>(), o = { ...how, seen, rng: lcg(5) }, a = designsAt(c, c.pages[0], sec(c, 'c'), 'fresh', o);
    a.forEach((d) => { seen.add(d.sig); if (d.base) seen.add(d.base); });
    const was = new Set(a.map((d) => d.base || d.sig)); designsAt(c, c.pages[0], sec(c, 'c'), 'fresh', o).forEach((d) => expect(was.has(d.base || d.sig)).toBe(false));
  });
  it('a saved block gets no page-only parts, and a linked block or unknown section gets nothing', () => {
    const c = site(); designsAt(c, null, sec(c, 'c'), 'fresh', how).forEach((d) => expect(['style', 'motion', 'davinci']).not.toContain(d.from));
    expect(designsAt(c, c.pages[0], { id: 'b', type: 'block' }, 'wild', how)).toEqual([]);
  });
});

describe('newer designs for one section', () => {
  it('offers modern designs, site styles and moving parts, each a real section type', () => {
    const c = site();
    ['h', 's', 'c'].forEach((id) => { const l = newDesigns(c, c.pages[0], sec(c, id), how); expect(froms(l), id).toEqual(['modern', 'motion', 'style']); l.forEach((d) => { const x = d.make(); expect((SECTION_TYPES as Any)[x.type], x.type).toBeTruthy(); expect(x.id).toBe(id); }); });
    expect(newDesigns(c, c.pages[0], sec(c, 'k'), how).filter((d) => d.from !== 'modern').map((d) => d.from)).toEqual(STYLES.map(() => 'style'));
    expect(froms(newDesigns(c, c.pages[0], sec(c, 'q'), how))).toEqual(['modern']);
  });
  it('cards keep every word, picture and button in every design', () => {
    const c = site(), s = sec(c, 'c');
    newDesigns(c, c.pages[0], s, how).forEach((d) => { const x = d.make(); expect(x.title).toEqual(s.title); expect(x.items.map((i: Any) => [i.title, i.text, i.media, i.button.label])).toEqual(s.items.map((i: Any) => [i.title, i.text, i.media, i.button.label])); });
    expect(plainCards({ ...s, items: [{ title: 'a', icon: 'star' }] })).toBe(false); expect(plainCards({ ...s, filters: true })).toBe(false); expect(plainCards({ ...s, items: Array(9).fill({ title: 'a' }) })).toBe(false);
  });
  it('a large photo grid never loses pictures', () => {
    const c = site(); c.media = Array.from({ length: 40 }, (_, i) => ({ id: 'p' + i, kind: 'image', category: 'a' }));
    const g = { id: 'g', type: 'gallery', source: 'library', categories: ['a'], limit: 0 };
    expect(smallGallery(c, g, c.pages[0])).toBe(0); expect(smallGallery(c, { ...g, limit: 8 }, c.pages[0])).toBe(8);
  });
  it('one showpiece per page', () => {
    const c = site(); c.pages[0].sections.push({ id: 't', type: 'turn3d' });
    expect(newDesigns(c, c.pages[0], sec(c, 'h'), how).filter((d) => d.from === 'motion')).toEqual([]);
  });
  it('blocks, pop-ups and "same kind only" get modern designs alone', () => {
    const c = site(); expect(froms(newDesigns(c, null, sec(c, 'c'), how))).toEqual(['modern']);
    c.site.otherDesigns = { mix: false }; expect(froms(newDesigns(c, c.pages[0], sec(c, 'c'), how))).toEqual(['modern']);
  });
  it('a carousel says what an opening leaves out, and moves all its slides into the style carousel', () => {
    const c = site(); c.pages[0].sections[0] = { ...blank('heroCarousel'), id: 'h', type: 'heroCarousel', slides: [{ title: 'One', lede: 'L1', media: 'm1' }, { title: 'Two', lede: 'L2', media: 'm2' }] };
    const l = newDesigns(c, c.pages[0], sec(c, 'h'), how); expect(l.filter((d) => d.from === 'style').every((d) => /first slide/.test(d.loses))).toBe(true);
    expect(l.find((d) => d.type === 'styleSlides')!.make().items.map((x: Any) => [x.title, x.text, x.media])).toEqual([['One', 'L1', 'm1'], ['Two', 'L2', 'm2']]);
  });
});

describe('three for the magic word', () => {
  it('mostly newer ones, new ones each time, and the others still fit after one is used', () => {
    const c = site(), seen = new Set<string>(), rng = lcg(5);
    for (let i = 0; i < 12; i++) {
      const s = sec(c, 'c'), title = clone(s.title), three = magicDesigns(c, c.pages[0], s, { ...how, seen, rng });
      expect(three.length).toBe(3); expect(new Set(three.map((x) => x.sig)).size).toBe(3); if (i < 4) expect(three.filter((x) => x.make && ['modern', 'style', 'motion'].includes(x.from)).length).toBeGreaterThanOrEqual(2);
      three.forEach((x) => seen.add(x.sig));
      const all = three.map((x) => restyleAt(s, x)); all.forEach((x: Any) => { expect(x.title).toEqual(title); expect(x.items.length).toBe(3); });
      Object.keys(s).forEach((k) => delete s[k]); Object.assign(s, all[i % 3]);
    }
  });
  it('words changed in the new design are kept when going back to the ordinary one', () => {
    const c = site(), p = c.pages[0], d = newDesigns(c, p, sec(c, 'c'), how).find((x) => x.from === 'style')!, x = d.make(); x.items[1].title = 'New'; p.sections[2] = x;
    expect(canGoBack(p)).toBe(true); backToStandard(p); expect(p.pageTheme).toBe('calm'); expect(p.sections[2].type).toBe('cards'); expect(p.sections[2].items.map((i: Any) => i.title)).toEqual([T('Card 1', 'بطاقة 1'), 'New', T('Card 3', 'بطاقة 3')]);
  });
});

describe('the whole page', () => {
  it('goes through many looks without losing a section, a word or a hidden part', () => {
    const c = site(), p = c.pages[0], seen = new Set<string>(), rng = lcg(11), ids = p.sections.map((s: Any) => s.id), looks: string[] = [];
    for (let i = 0; i < 25; i++) {
      const r = magicPage(c, p, { ...how, seen, rng }); expect(r.look).toBeTruthy(); seen.add(r.look!.id); looks.push(r.look!.id);
      expect(p.sections.map((s: Any) => s.id)).toEqual(ids); expect(p.pageTheme).toBe(r.look!.id);
      const all = JSON.stringify(p.sections.map((s: Any) => ({ ...s, std: 0, was: 0 }))); ['كبير', 'بطاقة 1', 'بطاقة 2', 'بطاقة 3', 'لماذا', 'Talk'].forEach((w) => expect(all, r.look!.id + ' ' + w).toContain(w));
      expect(sec(c, 'x')).toMatchObject({ type: 'cards', hidden: true });
      const st = styleOf(r.look!.id); p.sections.forEach((s: Any) => { const own = styleOfType(s.type); if (own) expect(own).toBe(st ? st.id : ''); });
      if (st) expect([sec(c, 'h'), sec(c, 's'), sec(c, 'g'), sec(c, 'k')].map((s: Any) => styleOfType(s.type))).toEqual(Array(4).fill(st.id));
      expect(p.sections.filter((s: Any) => SHOWPIECES.has(s.type)).length).toBeLessThanOrEqual(3);
    }
    expect(new Set(looks.slice(0, 7)).size).toBe(7); expect(looks.some((x) => !styleOf(x))).toBe(true);
  });
  it('a page made in a style only gets other styles; a temporary page keeps to ordinary looks', () => {
    const p: Any = { id: 'a', pageTheme: 'press', skin: 'press', sections: [{ id: 'o', type: 'pressHero' }] };
    for (let i = 0; i < 30; i++) { const l = nextLook(p)!; expect(styleOf(l.id)).toBeTruthy(); expect(l.id).not.toBe('press'); expect(styleOf(nextLook({ id: 'b', spot: { on: true }, sections: [] })!.id)).toBeNull(); }
  });
});
