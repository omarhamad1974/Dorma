import { describe, expect, it } from 'vitest';
import { normalize, SECTION_TYPES } from '../src/studio/data';
import { gather, kindsFor, surprises, surprise, makePage, mixSig, siteSigs, surpriseScene, useSurprise, MOODS, dress, SURPRISE_PAGE } from '../src/studio/surprise';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
/** A repeatable random source. */
const seeded = (seed = 7) => { let x = seed; return () => { x = (x * 16807) % 2147483647; return (x - 1) / 2147483646; }; };
let n = 0; const uid = (p: string) => p + '-t' + (n++);

function site(): Any {
  const cfg: Any = normalize({});
  cfg.categories = [
    { id: 'print', label: { en: 'Print', ar: 'طباعة' }, kind: 'service' },
    { id: 'offset', parent: 'print', label: { en: 'Offset', ar: 'أوفست' }, text: { en: 'Big runs', ar: 'كميات كبيرة' }, icon: 'i-print', page: cfg.pages[0].id },
    { id: 'digital', parent: 'print', label: { en: 'Digital', ar: 'رقمي' }, text: '' },
    { id: 'large', parent: 'print', label: { en: 'Large format', ar: 'طباعة كبيرة' }, text: { en: 'Banners', ar: 'لافتات' } },
  ];
  cfg.media = [...(cfg.media || []), ...[1, 2, 3, 4].map((i) => ({ id: 'p' + i, kind: 'image', category: i < 3 ? 'offset' : 'large', added: '2026-12-0' + i }))];
  return cfg;
}

describe('surprise me', () => {
  it('takes words and pictures from a category, never inventing any', () => {
    const M = gather(site(), { category: 'print' });
    expect(M.title).toEqual({ en: 'Print', ar: 'طباعة' });
    expect(M.items.map((i: Any) => i.title.en)).toEqual(['Offset', 'Digital', 'Large format']);
    expect(M.items[0].action.type).toBe('page');
    expect(M.media.length).toBe(4);
    expect(kindsFor(M)).toContain('services');
    expect(kindsFor(M)).toContain('gallery');
    const S = gather(site(), {});
    expect(S.from).toBe('sample');
    expect(kindsFor(S)).not.toContain('gallery');
  });

  it('makes three different sections, none like what the site already has', () => {
    const cfg = site();
    const list = surprises(cfg, { kind: 'section', type: 'cards', from: { category: 'print' } }, { rng: seeded(3), types: SECTION_TYPES, uid });
    expect(list.length).toBe(3);
    expect(new Set(list.map((s: Any) => s.sig)).size).toBe(3);
    const have = siteSigs(cfg);
    list.forEach((s: Any) => {
      expect(have.has(s.sig)).toBe(false);
      expect(s.section.type).toBe('cards');
      expect(s.section.items.length).toBe(3);
      expect(s.section.cols).toBe(3);
      expect(s.section.title.en).toBe('Print');
    });
  });

  it('keeps the rules: never a shape with soft edges, at most two loud effects, no picture effects on heroes', () => {
    const rng = seeded(11);
    for (let i = 0; i < 200; i++) {
      const s: Any = dress({ type: i % 5 ? 'cards' : 'hero', items: [] }, MOODS[i % MOODS.length], rng, { pics: true });
      if (s.imgfx) expect(s.imgfx.shape !== 'none' && s.imgfx.feather).toBeFalsy();
      if (s.type === 'hero') { expect(s.imgfx).toBeUndefined(); expect(s.bgfx).toBeUndefined(); }
      const loud = [s.bgfx && s.bgfx.type, ['gradient', 'shimmer', 'glow', 'cmyk', 'outline', 'marker'].includes(s.headStyle), s.imgfx && s.imgfx.shape !== 'none'].filter(Boolean).length;
      expect(loud).toBeLessThanOrEqual(2);
    }
  });

  it('makes a page whose neighbours never clash', () => {
    const M = gather(site(), { category: 'print' });
    for (let k = 1; k < 30; k++) {
      const pg = makePage(M, { rng: seeded(k), types: SECTION_TYPES, uid });
      expect(pg.sections.length).toBeGreaterThanOrEqual(3);
      pg.sections.forEach((s: Any, i: number) => {
        const prev: Any = pg.sections[i - 1];
        if (prev && prev.bgfx && s.bgfx) throw new Error('two background effects in a row');
        if (prev && prev.edgeBottom && s.edgeTop) throw new Error('two edges on one boundary');
      });
      pg.flows.forEach((f: Any) => expect(pg.sections.some((s: Any) => s.flowId === f.id)).toBe(true));
    }
  });

  it('previews alone on the preview page without touching the draft', () => {
    const cfg = site(), before = JSON.stringify(cfg);
    const s: Any = surprise(cfg, { kind: 'flow', from: { category: 'print' } }, { rng: seeded(5), uid });
    const sc = surpriseScene(cfg, s);
    expect(JSON.stringify(cfg)).toBe(before);
    expect(sc.page).toBe(SURPRISE_PAGE);
    const pg = sc.cfg.pages.find((p: Any) => p.id === SURPRISE_PAGE);
    expect(pg.sections[0].flowId).toBe(s.flow.id);
    expect(sc.cfg.flows.some((f: Any) => f.id === s.flow.id)).toBe(true);
  });

  it('adds what was chosen: a section to a page, a block, a page with its flows', () => {
    const cfg = site(), pid = cfg.pages[0].id, count = cfg.pages[0].sections.length;
    const [sec] = surprises(cfg, { kind: 'section', from: {} }, { n: 1, rng: seeded(9), types: SECTION_TYPES, uid });
    const r = useSurprise(cfg, sec, { pageId: pid }, uid);
    expect(r.ok).toBe(true);
    expect(cfg.pages[0].sections.length).toBe(count + 1);
    const [bl] = surprises(cfg, { kind: 'block', type: 'features', from: { category: 'print' } }, { n: 1, rng: seeded(4), types: SECTION_TYPES, uid });
    useSurprise(cfg, bl, {}, uid);
    expect(cfg.blocks[cfg.blocks.length - 1].section.type).toBe('features');
    const [pg] = surprises(cfg, { kind: 'page', from: { category: 'print' } }, { n: 1, rng: seeded(2), types: SECTION_TYPES, uid });
    const flows = cfg.flows.length, r2 = useSurprise(cfg, pg, {}, uid);
    expect(r2.sel).toMatch(/^print/);
    expect(cfg.flows.length).toBe(flows + pg.flows.length);
    expect(cfg.pages.filter((p: Any) => p.id === r2.sel).length).toBe(1);
    expect(cfg.pages.find((p: Any) => p.id === r2.sel).category).toBe('print');
  });

  it('a mix the site already has is left out', () => {
    const cfg = site();
    const [a]: Any = surprises(cfg, { kind: 'section', type: 'steps', from: { category: 'print' } }, { n: 1, rng: seeded(21), types: SECTION_TYPES, uid });
    cfg.pages[0].sections.push(a.section);
    expect(siteSigs(cfg).has(mixSig(a.section))).toBe(true);
    const again = surprises(cfg, { kind: 'section', type: 'steps', from: { category: 'print' } }, { n: 3, rng: seeded(21), types: SECTION_TYPES, uid });
    again.forEach((s: Any) => expect(s.sig).not.toBe(a.sig));
  });
});
