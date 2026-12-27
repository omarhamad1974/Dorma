import { describe, it, expect } from 'vitest';
import { cmykAt, driftOf } from '../src/studio/cmykreveal.js';
import { CUT_SHAPES, cutAt, outlineOf, peelAt, readOutline } from '../src/studio/cutreveal.js';
import { BIND_STEPS, LEAVES, bindAt } from '../src/studio/bindreveal.js';
import { SECTION_BLANK, SECTION_TYPES } from '../src/studio/data.js';
import { TEMPLATES } from '../src/studio/blocks.js';

type Any = any;
const run = (fn: (p: number) => void) => { for (let i = 0; i <= 200; i++) fn(i / 200); };

describe('CMYK reveal', () => {
  it('puts the inks on in order, never takes one off, and lines them up before the finished picture', () => {
    let last = [0, 0, 0, 0]; run((p) => { const m = cmykAt(p, { far: 10 }), on = m.inks.map((k: Any) => k.on); on.forEach((v: number, i: number) => { expect(v).toBeGreaterThanOrEqual(last[i] - 1e-9); if (i) expect(v).toBeLessThanOrEqual(on[i - 1] + 1e-9); }); if (m.full > 0) m.inks.forEach((k: Any) => expect(Math.abs(k.x) + Math.abs(k.y)).toBeCloseTo(0)); last = on; });
    expect(cmykAt(0).inks.every((k: Any) => k.on === 0)).toBe(true); expect(cmykAt(1)).toMatchObject({ full: 1, step: 4 });
  });
  it('keeps the inks close on a small picture', () => { expect(driftOf({ drift: 100 }, 300)).toBeCloseTo(9); expect(driftOf({ drift: 100 }, 2000)).toBe(16); expect(driftOf({ drift: 0 }, 900)).toBe(0); });
});
describe('print and cut', () => {
  it('prints, cuts, peels and applies in that order', () => {
    run((p) => { const m = cutAt(p); if (m.cut > 0) expect(m.ink).toBe(1); if (m.peel > 0) expect(m.cut).toBe(1); if (m.land > 0) expect(m.peel).toBeGreaterThan(.8); });
    expect(cutAt(1)).toEqual({ ink: 1, cut: 1, peel: 1, land: 1, step: 4 });
  });
  it('the sheet lies whole at first and is gone at the end', () => { expect(peelAt(0).lying).toContain('100.00% 100.00%'); expect(peelAt(1).lying).not.toMatch(/[1-9]/); expect(peelAt(1).roll).not.toMatch(/[1-9]/); expect(peelAt(.5).roll).toMatch(/^polygon\(.*%/); });
  it('reads plain shapes from an SVG file, and keeps only their numbers', () => {
    const r = readOutline('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 20"><!-- a --><defs><path d="M0 0"/></defs><path fill="#f00" d="M2 2h36v16h-36z"/><circle cx="20" cy="10" r="5"/></svg>');
    expect(r.outline!.box).toEqual([0, 0, 40, 20]); expect(r.outline!.d).toBe('M2 2h36v16h-36z M20 5A5 5 0 0 1 20 15A5 5 0 0 1 20 5Z');
    expect(readOutline("<svg width='10' height='8'><polygon points='1,1 9,1 5,7'/></svg>").outline).toEqual({ d: 'M1 1 9 1 5 7Z', box: [0, 0, 10, 8] });
  });
  it('refuses anything that is more than an outline', () => {
    const wrap = (x: string) => readOutline(`<svg viewBox="0 0 9 9">${x}<path d="M0 0h9v9z"/></svg>`);
    ['<script>alert(1)</script>', '<image href="https://x.y/z.png"/>', '<use xlink:href="#a"/>', '<a href="javascript:1"><path d="M0 0"/></a>', '<path onload="x()" d="M0 0"/>', '<foreignObject></foreignObject>', '<style>@import "https://x.y"</style>', '<g fill="url(https://x.y/#a)"></g>', '<animate attributeName="d"/>'].forEach((x) => expect(wrap(x).issue, x).toBeTruthy());
    expect(readOutline('<!DOCTYPE svg [<!ENTITY a "b">]><svg viewBox="0 0 9 9"><path d="M0 0h9v9z"/></svg>').issue).toBeTruthy();
    expect(readOutline('hello').issue).toBeTruthy(); expect(readOutline('<svg viewBox="0 0 9 9"></svg>').issue).toBeTruthy(); expect(wrap('<g transform="scale(2)"></g>').issue).toContain('flatten'); expect(readOutline('<svg viewBox="0 0 9 9"><path d="M0 0&quot;/>"/></svg>').issue).toBeTruthy(); expect(readOutline('<svg><path d="M0 0h9v9z"/></svg>').issue).toContain('viewBox');
  });
  it('checks an outline again before it is drawn', () => {
    const bad = (outline: Any) => outlineOf({ shape: 'own', outline }).d; expect(bad({ d: '"/><script>', box: [0, 0, 9, 9] })).toBe(CUT_SHAPES.circle[1]); expect(bad({ d: 'M0 0z', box: [0, 0, 'x', 9] })).toBe(CUT_SHAPES.circle[1]); expect(bad(null)).toBe(CUT_SHAPES.circle[1]);
    expect(outlineOf({ shape: 'own', outline: { d: 'M0 0h40v20z', box: [0, 0, 40, 20] } })).toEqual({ d: 'M0 0h40v20z', k: 2.4, x: 2, y: 26 }); Object.values(CUT_SHAPES).forEach(([, d]: Any) => expect(d).toMatch(/^M.*Z$/));
  });
});
describe('binding', () => {
  it('stapled: the cover joins before the staples, the staples before the fold, and it opens last', () => { run((p) => { const m = bindAt(p); if (m.staple > 0) expect(m.cover.on).toBe(1); if (m.back > 0) expect(m.staple).toBe(1); if (m.front > 0) expect(m.back).toBe(1); expect(m.glue).toBe(0); }); });
  it('glued: glue goes on after the pages and before the cover', () => { run((p) => { const m = bindAt(p, 'glued'); if (m.glue > 0) m.leaves.forEach((l: Any) => expect(l.on).toBe(1)); if (m.cover.on > 0) expect(m.glue).toBe(1); expect(m.staple).toBe(0); }); expect(bindAt(.74, 'glued').front).toBe(0); });
  it('ends as an open booklet with every step lit', () => { for (const k of ['stapled', 'glued'] as const) { const m = bindAt(1, k); expect(m).toMatchObject({ front: 1, turn: 1, spine: 0, step: BIND_STEPS[k].length }); expect(m.leaves).toHaveLength(LEAVES); m.leaves.forEach((l: Any) => expect([Math.abs(l.x), Math.abs(l.y), Math.abs(l.r), l.on]).toEqual([0, 0, 0, 1])); } });
  it('offers only the two ways Dorma binds', () => { const f = (SECTION_TYPES as Any).bindReveal.fields.find((x: Any) => x[0] === 'method'); expect(f[3].options.map((o: Any) => o[0])).toEqual(['stapled', 'glued']); });
});
describe('the three sections in the studio', () => {
  it('every setting has a starting value, and the ready sections exist', () => {
    for (const t of ['cmykReveal', 'cutReveal', 'bindReveal']) { const b = (SECTION_BLANK as Any)[t](); (SECTION_TYPES as Any)[t].fields.forEach(([k]: Any) => expect(b, t + ' ' + k).toHaveProperty(k)); }
    expect((TEMPLATES as Any[]).filter((t) => ['cmykReveal', 'cutReveal', 'bindReveal'].includes(t.type)).map((t) => t.id)).toEqual(['cmyk-part', 'cmyk-opening', 'cut-sticker', 'bind-stapled', 'bind-glued']);
  });
});
