import { describe, it, expect } from 'vitest';
import { FACTORY_BLANK, MACHINE, PIECES, factoryAt, ideasOf, layPieces, piecesOf, wordSize } from '../src/studio/digiscenes.js';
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
