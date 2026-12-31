import { describe, it, expect } from 'vitest';
import { FACTORY_BLANK, MACHINE, PIECES, factoryAt, ideasOf, layPieces, piecesOf, wordSize, ECO, HUB_BLANK, ecoAt, ecoPlaces, hubAt, physAt, shown, thingFile, PRODUCTS, THINGS, updateAt } from '../src/studio/digiscenes.js';
// @ts-ignore no Node types in this project
import { existsSync } from 'node:fs';
import { SECTION_BLANK, SECTION_TYPES } from '../src/studio/data.js';
import { TEMPLATES } from '../src/studio/blocks.js';

type Any = any;
describe('content factory', () => {
  it('works before it gives, and ends with every piece in its place and approved', () => {
    let last = Array(6).fill(0);
    for (let i = 0; i <= 200; i++) { const m = factoryAt(i / 200, 6); if (m.out[0] > 0) expect(m.tools).toEqual([1, 1, 1]); if (m.ok[0] > 0) expect(Math.min(...m.out)).toBe(1); m.out.forEach((v: number, k: number) => expect(v).toBeGreaterThanOrEqual(last[k] - 1e-9)); last = m.out; }
    expect(factoryAt(0, 6)).toMatchObject({ step: 0, busy: false }); const end = factoryAt(1, 6); expect(end.idea).toEqual({ on: 1, up: 0 }); expect([...end.out, ...end.ok].every((v) => v === 1)).toBe(true); expect(end.step).toBe(4); expect(end.busy).toBe(false);
  });
  it('keeps any choice of places inside the drawing, without one over another', () => {
    for (let mask = 1; mask < 64; mask++) {
      const list = PIECES.filter((_: Any, i: number) => mask & (1 << i)), { height, pieces } = layPieces(list); expect(pieces.length).toBe(list.length);
      pieces.forEach((a: Any, i: number) => { expect(a.x).toBeGreaterThanOrEqual(-1e-6); expect(a.x + a.w).toBeLessThanOrEqual(100 + 1e-6); expect(a.y).toBeGreaterThan(MACHINE.y + MACHINE.h); expect(a.y + a.h).toBeLessThan(height);
        pieces.slice(i + 1).forEach((b: Any) => expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y).toBe(true)); });
    }
  });
  it('makes long words smaller instead of breaking them', () => { expect(wordSize('Hi', 20, 3)).toBe(3); expect(wordSize('New packaging', 14, 3)).toBeCloseTo(2.43, 1); expect(wordSize('', 14, 3)).toBe(3); });
  it('shows four ideas at most, none that is hidden or empty, and only the places left on', () => {
    expect(ideasOf({ ideas: [{ title: 'a' }, { title: 'b', hidden: true }, { title: '' }, null, { title: { en: 'c' } }, { media: 'x' }, { title: 'd' }, { title: 'e' }] }).length).toBe(4); expect(ideasOf({}).length).toBe(0);
    expect(piecesOf({ web: false, mail: false }).map((x: Any) => x[0])).toEqual(['post', 'story', 'leaflet', 'banner']);
  });
  it('is on the list with a value for each setting, and calls itself a concept unless switched off', () => {
    const b = (SECTION_BLANK as Any).sceneFactory(); (SECTION_TYPES as Any).sceneFactory.fields.forEach(([k]: string[]) => expect(b, k).toHaveProperty(k)); expect(FACTORY_BLANK().concept).toBe(true);
    expect((TEMPLATES as Any[]).filter((t) => t.type === 'sceneFactory').map((t) => t.id)).toEqual(['scene-factory']);
  });
});

describe('the other digital scenes', () => {
  const steady = (at: (p: number) => number[]) => { let last: number[] = []; for (let i = 0; i <= 200; i++) { const v = at(i / 200); v.forEach((x, k) => { expect(x).toBeGreaterThanOrEqual((last[k] ?? 0) - 1e-9); expect(x).toBeLessThanOrEqual(1); }); last = v; } expect(last.every((x) => x === 1)).toBe(true); };
  it('stack the hub from the lowest layer up, and reach the places only when it stands', () => {
    for (const n of [1, 3, 5]) { steady((p) => { const m = hubAt(p, n, 3); if (m.beam > 0) expect(m.layers.every((x: number) => x === 1)).toBe(true); return [...m.layers, m.beam, ...m.places]; }); }
    expect(hubAt(.12, 4).layers[3]).toBeGreaterThan(hubAt(.12, 4).layers[0]); expect(hubAt(1).step).toBe(3);
  });
  it('keep the channels of the ecosystem inside the drawing and off the middle', () => {
    for (let n = 1; n <= 6; n++) { steady((p) => { const m = ecoAt(p, n); return [m.core, ...m.lines, ...m.nodes, m.ring]; });
      const at = ecoPlaces(n); at.forEach((a: Any, i: number) => { expect(a.x - 13.5).toBeGreaterThanOrEqual(-.51); expect(a.x + 13.5).toBeLessThanOrEqual(100.51); expect(a.y - 12.5).toBeGreaterThanOrEqual(0); expect(a.y + 12.5).toBeLessThanOrEqual(100); expect(Math.hypot(a.x - ECO.x, a.y - ECO.y)).toBeGreaterThan(28); at.slice(i + 1).forEach((b: Any) => expect(Math.abs(a.x - b.x) >= 27 || Math.abs(a.y - b.y) >= 25).toBe(true)); }); }
  });
  it('scan the code before the page opens, and ask after it', () => {
    steady((p) => { const m = physAt(p); if (m.scan > 0 && m.scan < 1) expect(m.near).toBe(1); if (m.open > 0) expect(m.scan).toBe(1); if (m.ask > 0) expect(m.open).toBe(1); return [m.thing, m.tag, m.phone, m.scan, m.open, m.ask]; }); expect(physAt(1).near).toBe(0);
  });
  it('change nothing anywhere before the change is approved', () => { steady((p) => { const m = updateAt(p); if (m.ok > 0) expect(m.edit).toBe(1); if (m.wave > 0 || m.screens[0] > 0) expect(m.ok).toBe(1); return [m.edit, m.ok, m.wave, ...m.screens]; }); });
  it('have a file for every object, a value for every setting and one ready section each', () => {
    for (const set of [THINGS, PRODUCTS]) for (const k of Object.keys(set)) expect(existsSync('public/library/' + thingFile(set, k)), k).toBe(true); expect(thingFile(THINGS, '')).toBe('');
    for (const t of ['sceneHub', 'sceneEcosystem', 'scenePhysical', 'sceneUpdate']) { const b = (SECTION_BLANK as Any)[t](); (SECTION_TYPES as Any)[t].fields.forEach(([k]: string[]) => expect(b, t + ' ' + k).toHaveProperty(k)); expect(b.concept).toBe(true); expect((TEMPLATES as Any[]).filter((x) => x.type === t).length).toBe(1); }
    expect(shown([...HUB_BLANK().layers, { title: '' }, { title: 'x', hidden: true }], 5).length).toBe(4);
  });
});
