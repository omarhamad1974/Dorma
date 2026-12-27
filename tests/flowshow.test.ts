import { describe, expect, it } from 'vitest';
import { autoSecs, roadAcross, roadPath, showKind, wheelTurn } from '../src/studio/flowshowmodel.js';

const flow = (o: any = {}) => ({ items: [{}, {}, {}], display: 'row', design: 'row', ...o });
const site = (v: string) => ({ motion: { deco: { flowLook: v } } });

describe('big look of flows', () => {
  it('older flows stay simple until the site or the flow says otherwise', () => {
    expect(showKind({}, flow({ design: 'orbit' }))).toBe('');
    expect(showKind(site('show'), flow({ design: 'orbit' }))).toBe('wheel');
    expect(showKind(site('show'), flow({ design: 'orbit', look: 'plain' }))).toBe('');
    expect(showKind({}, flow({ design: 'path', look: 'show' }))).toBe('road');
    expect(showKind({}, flow({ design: 'timeline', look: 'show' }))).toBe('story');
  });
  it('rows and reveal never change, and the place can ask for tabs', () => {
    expect(showKind(site('show'), flow())).toBe('');
    expect(showKind(site('show'), flow({ design: 'orbit', display: 'reveal' }))).toBe('');
    expect(showKind(site('show'), flow(), 'tabs')).toBe('panels');
    expect(showKind(site('show'), flow({ display: 'tabs', items: [] }))).toBe('');
  });
  it('seconds: empty = 5, 0 waits, the story never plays by itself', () => {
    expect(autoSecs({}, 'wheel')).toBe(5); expect(autoSecs({ auto: 0 }, 'wheel')).toBe(0); expect(autoSecs({ auto: .2 }, 'road')).toBe(1.5); expect(autoSecs({ auto: 9 }, 'story')).toBe(0);
  });
  it('the wheel turns the short way and lands on the item', () => {
    let t = 0; for (const i of [1, 2, 3, 4, 0, 4, 2]) { const next = wheelTurn(i, 5, t); expect(Math.abs(next - t)).toBeLessThanOrEqual(180); expect((((next + i * 72) % 360) + 360) % 360).toBeCloseTo(0, 5); t = next; }
  });
  it('the road goes through every step', () => {
    const p = [{ x: 0, y: 0 }, { x: 100, y: 50 }, { x: 200, y: 0 }];
    expect(roadPath(p)).toBe('M0 0 C50 0 50 50 100 50 C150 50 150 0 200 0'); expect(roadPath([])).toBe('');
    expect(roadAcross(1100, 5)).toBe(true); expect(roadAcross(1100, 7)).toBe(false); expect(roadAcross(390, 2)).toBe(false);
  });
});
