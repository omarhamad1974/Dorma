import { describe, expect, it } from 'vitest';
import { SECTION_TYPES, SECTION_BLANK, OPT } from '../src/studio/data';
import { applySmart } from '../src/studio/smartfill';
import { tileSizes, stripItems, TILE_SIZES } from '../src/studio/moremodel';
import { flowDesigns, restyleFlow, sectionDesigns, fits } from '../src/studio/restyle';
import { TEMPLATES, sectionFromTemplate } from '../src/studio/blocks';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

describe('new section types', () => {
  it('are registered with settings, defaults and templates', () => {
    for (const k of ['tabs', 'beforeAfter', 'marquee', 'bento']) {
      expect((SECTION_TYPES as Any)[k], k).toBeTruthy();
      expect(typeof (SECTION_BLANK as Any)[k], k).toBe('function');
      expect(TEMPLATES.filter((t) => t.type === k).length, k).toBeGreaterThan(0);
    }
  });
  it('tile sizes follow the tile, else a pattern', () => {
    expect(tileSizes([{ size: 'w' }, { size: '' }, {}, { size: 'nope' }])).toEqual(['w', 's', 's', 't']);
    expect(tileSizes([{}])[0]).toBe('l');
    for (const [v] of OPT.tileSizes) if (v) expect(TILE_SIZES).toContain(v);
  });
  it('a moving strip shows its items, or the Library pictures it fills itself with', () => {
    expect(stripItems({ items: [{ text: 'A' }, { text: '', media: '' }, { text: 'B', hidden: true }, { icon: 'i-x' }] }).length).toBe(2);
    const cfg: Any = { categories: [{ id: 'logos', label: 'Logos' }], media: [{ id: 'l1', kind: 'image', category: 'logos', added: '2026-01-01' }, { id: 'l2', kind: 'image', category: 'logos', added: '2026-02-01' }, { id: 'x', kind: 'image', category: 'other', added: '2026-03-01' }],
      pages: [{ id: 'home', sections: [{ id: 'm', type: 'marquee', source: 'library', categories: ['logos'], limit: 0, items: [] }, { id: 'n', type: 'marquee', source: 'library', categories: [], items: [] }] }], modals: [], blocks: [] };
    const out: Any = applySmart(cfg);
    expect(out.pages[0].sections[0].smartIds).toEqual(['l2', 'l1']);
    expect(stripItems(out.pages[0].sections[0]).map((x: Any) => x.media)).toEqual(['l2', 'l1']);
    expect(out.pages[0].sections[1].smartIds).toEqual([]); // no category anywhere: nothing, not the whole Library
  });
  it('cards can become a tile grid or tabs in "Show 3 other designs", keeping their words', () => {
    const cards: Any = { id: 's1', type: 'cards', title: 'Hi', items: [{ title: 'A', text: 'a', media: 'm1', icon: '', kicker: '', tag: '', button: { label: '', action: { type: 'page', target: 'x' } } }] };
    expect(fits(cards, 'bento')).toBe(true);
    const tabs: Any = sectionFromTemplate('tabs-pills');
    const designs = sectionDesigns({ blocks: [] }, tabs, { n: 50 });
    expect(designs.length).toBeGreaterThan(2);
    designs.forEach((d: Any) => { expect(d.section.title).toEqual(tabs.title); });
  });
});

describe('flow designs', () => {
  const flow: Any = { id: 'f1', name: 'F', size: 'm', separator: 'dots3', design: 'row', items: [{ label: 'a' }], custom: {} };
  it('ready looks include the circle, timeline and step path', () => {
    const d = flowDesigns({ flows: [flow] }, flow, { n: 100 });
    const kinds = new Set(d.map((x: Any) => x.flow.design));
    for (const k of ['orbit', 'timeline', 'path']) expect(kinds.has(k), k).toBe(true);
    expect(d.find((x: Any) => x.flow.design === 'orbit').label).toMatch(/^Circle/);
  });
  it('restyling keeps the items and what they do', () => {
    const r: Any = restyleFlow({ ...flow, display: 'tabs' }, { design: 'path', size: 'l' });
    expect(r.design).toBe('path'); expect(r.display).toBe('tabs'); expect(r.items).toEqual(flow.items);
  });
  it('every flow design has a name in the studio', () => {
    expect(OPT.flowDesigns.map((x: Any) => x[0])).toEqual(['row', 'orbit', 'timeline', 'path', 'comb', 'gears']);
  });
});
