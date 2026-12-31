import { describe, it, expect } from 'vitest';
import { KIT_TEMPLATES, OPENING_BLANK, OPENING_KINDS, OPENING_TEMPLATES, OPENING_TYPES, boardPlan, clampView, darkOpening, hallPosters, headLines, isDrag, lineSizes, openingCards, startView, stepTo, zoomAt } from '../src/studio/openings';
import { templateById } from '../src/studio/blocks';
import { STARTER, SECTION_TYPES, normalize } from '../src/studio/data';
import { applyServicesTree } from '../src/studio/servicesfill';

const cards = Object.keys((import.meta as any).glob('../public/templates/pages/*.webp'));

describe('the open board', () => {
  it('puts no card over another, for any number of cards', () => {
    for (let n = 1; n <= 16; n++) {
      const { places, ratio, wide }: any = boardPlan(Array.from({ length: n }, () => ({}))); expect(wide).toBe(n > 4 ? 1.35 : 1);
      const box = places.map((p: any) => ({ l: p.x, r: p.x + p.w, t: p.y / ratio, b: p.y / ratio + (p.w * 2) / 3 + 3.5 })); // 3.5 = room for the name
      box.forEach((a: any, i: number) => { expect(a.l).toBeGreaterThanOrEqual(0); expect(a.r).toBeLessThanOrEqual(100); expect(a.b).toBeLessThanOrEqual(100 / ratio + .01);
        box.forEach((b: any, j: number) => { if (j > i) expect(a.r <= b.l || b.r <= a.l || a.b <= b.t || b.b <= a.t, `${n}: ${i} over ${j}`).toBe(true); }); });
    }
  });
  it('keeps a place the editor gave', () => { expect(boardPlan([{ x: 50, y: 0, w: 99 }, {}]).places[0]).toEqual({ x: 50, y: 0, w: 60 }); expect(boardPlan([{ x: '' }]).places[0].x).toBe(27); });
  it('zooms around the pointer, stays in sight, and knows a drag from a tap', () => {
    const v = zoomAt({ x: 10, y: 20, k: 1 }, 100, 100, 2); expect((100 - v.x) / v.k).toBeCloseTo(90); expect(zoomAt(v, 0, 0, 99).k).toBe(3);
    expect(clampView({ x: -9999, y: 9999, k: 1 }, 400, 300, 400, 300)).toEqual({ k: 1, x: -300, y: 225 }); expect(startView(1000, 500, 1350, 700)).toEqual({ k: 1, x: -175, y: 0 });
    expect(isDrag(2, 2)).toBe(false); expect(isDrag(9, 0)).toBe(true);
  });
});
describe('giant words', () => {
  it('keeps the editor’s lines and breaks one long line evenly', () => {
    expect(headLines('MAKE IT\n\n BIG ')).toEqual(['MAKE IT', 'BIG']); expect(headLines('Big idea')).toEqual(['Big idea']); expect(headLines('')).toEqual([]);
    expect(headLines('Exhibition stands and displays')).toEqual(['Exhibition', 'stands and', 'displays']);
  });
  it('fills the width but never more than the height allows', () => {
    expect(lineSizes([500, 250], 1000, 2000)).toEqual([200, 400]); const s = lineSizes([500, 250], 1000, 300, 1.35); expect((s[0] + s[1]) * 1.35).toBeLessThanOrEqual(300); expect(lineSizes([0], 1000, 300)).toEqual([0]);
  });
});
describe('the tunnel and the cards', () => {
  it('steps, and is deep with a few posters', () => { expect(stepTo(2, 1, 3)).toBe(2); expect(stepTo(-1, -1, 3)).toBe(-1); const L = hallPosters(3); expect(L).toHaveLength(14); expect(L.filter((x) => x.real)).toHaveLength(3); expect(hallPosters(0)).toEqual([]); });
  it('leaves hidden and empty cards out', () => expect(openingCards({ source: 'pick', items: [{ title: 'a' }, { title: { en: '', ar: '' } }, { media: 'x' }, { title: 'b', hidden: true }] })).toHaveLength(2));
  it('fills from the services tree, each card opening its service', () => {
    const c: any = normalize(JSON.parse(JSON.stringify(STARTER))); c.categories.push({ id: 'co', label: 'Co', kind: 'service' }, { id: 'a', label: 'A', parent: 'co', kind: 'service', text: 'Words about A' }, { id: 'b', label: 'B', parent: 'co', kind: 'service', text: 'Words about B' });
    c.pages.push({ id: 'op', title: 'x', sections: OPENING_KINDS.map((type) => ({ id: type, type, ...(OPENING_BLANK as any)[type](), category: 'co' })) });
    const out = applyServicesTree(c), secs = out.pages.find((p: any) => p.id === 'op').sections;
    secs.forEach((s: any) => { const L = openingCards(s); expect(L.map((x: any) => x.title)).toEqual(['A', 'B']); expect(L[0].action.type).toBe('modal'); expect(out.modals.some((m: any) => m.id === L[0].action.target)).toBe(true); });
  });
  it('knows which ones are dark under the header', () => { expect(darkOpening({ type: 'tunnel' })).toBe(true); expect(darkOpening({ type: 'bigType', ground: 'white' })).toBe(false); expect(darkOpening(null)).toBe(false); });
});
describe('in the studio', () => {
  it('every setting has a field and every ready section is offered', () => {
    OPENING_KINDS.forEach((type) => { const keys = (SECTION_TYPES as any)[type].fields.map((f: any) => f[0]); Object.keys((OPENING_BLANK as any)[type]()).forEach((k) => expect(keys, type + ' ' + k).toContain(k)); expect((OPENING_TYPES as any)[type].label).toBeTruthy(); });
    OPENING_TEMPLATES.forEach((t: any) => expect(templateById(t.id)?.type).toBe(t.type));
  });
  it('has Home, About and Service pages with ready parts and a card picture', () => {
    expect(KIT_TEMPLATES).toHaveLength(12);
    KIT_TEMPLATES.forEach((t: any) => { t.parts.filter((p: string) => p[0] !== '@').forEach((p: string) => expect(templateById(p), p).toBeTruthy()); expect(cards, t.id).toContain('../public/templates/pages/' + t.id + '.webp'); });
  });
});
