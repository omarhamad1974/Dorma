import { describe, it, expect } from 'vitest';
import { newGrid, scratchLine, share, brushOf, enoughOf, hintAt } from '../src/studio/scratch';
import { slatTurns, slatCount } from '../src/studio/stagemodel';
import { SECTION_TYPES, SECTION_BLANK } from '../src/studio/data';
import { templateById } from '../src/studio/blocks';

describe('scratch to reveal', () => {
  it('counts what is off once, whatever the number of taps', () => {
    const g = newGrid(); expect(share(g)).toBe(0); scratchLine(g, [.5, .5], [.5, .5], .1, 4 / 3); const one = share(g); expect(one).toBeGreaterThan(.02); expect(one).toBeLessThan(.08);
    scratchLine(g, [.5, .5], [.5, .5], .1, 4 / 3); expect(share(g)).toBe(one); scratchLine(g, [0, .5], [1, .5], .1, 4 / 3); expect(share(g)).toBeGreaterThan(.2);
    for (let y = 0; y <= 1; y += .1) scratchLine(g, [0, y], [1, y], .1, 4 / 3); expect(share(g)).toBe(1);
  });
  it('the coin showing how never opens it by itself at the starting settings', () => {
    const g = newGrid(); for (let i = 0; i < 40; i++) scratchLine(g, hintAt(i / 40), hintAt((i + 1) / 40), brushOf({}), 4 / 3); expect(share(g)).toBeLessThan(enoughOf({}) * .75);
    expect(brushOf({ brush: 99 })).toBe(.24); expect(enoughOf({ enough: 5 })).toBe(.2);
  });
  it('is a section with a blank for every setting, and a ready one', () => {
    const b: any = SECTION_BLANK.scratch(); (SECTION_TYPES as any).scratch.fields.forEach((f: any) => expect(f[0] in b, f[0]).toBe(true)); expect(templateById('scratch-card')).toMatchObject({ type: 'scratch' });
  });
});
describe('rolling billboard', () => {
  it('every slat goes from one picture to the next, one after the other, from either side', () => {
    for (const n of [1, 3, 12]) for (const spread of [0, .55, .85]) { expect(slatTurns(n, 0, { spread }).every((d) => d === 0)).toBe(true); expect(slatTurns(n, 1, { spread }).every((d) => Math.abs(d - 120) < 1e-9)).toBe(true); }
    const a = slatTurns(12, .5), b = slatTurns(12, .5, { back: true }); expect(a[0]).toBe(120); expect(a[11]).toBe(0); expect([...b].reverse()).toEqual(a);
  });
  it('slats stay wide enough on phones', () => { expect(slatCount(12, 1000)).toBe(12); expect(slatCount(24, 340)).toBe(12); expect(slatCount('', 1000)).toBe(12); expect(slatCount(1, 1000)).toBe(3); });
});
