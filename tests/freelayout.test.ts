import { describe, it, expect } from 'vitest';
import { clampPlace, placeFor, layoutFor, rowsUsed, moveBy, resizeBy, resetScreen, restack, newBox, duplicateBox, snapSteps, startLayout, gridArea, readingOrder, layOutRest } from '../src/studio/freelayout.js';

let n = 0; const uid = (p: string) => p + (++n);

describe('Free layout', () => {
  it('keeps places inside the grid', () => {
    expect(clampPlace({ c: 11, r: 0, w: 5, h: 0 }, 12)).toEqual({ c: 8, r: 1, w: 5, h: 1 });
    expect(clampPlace({ c: 1, r: 1, w: 20, h: 2 }, 4)).toEqual({ c: 1, r: 1, w: 4, h: 2 });
    expect(clampPlace(null, 12)).toEqual({ c: 1, r: 1, w: 4, h: 2 });
  });
  it('works out tablet and phone places from the computer place', () => {
    const a: any = { id: 'a', kind: 'text', at: { desk: { c: 7, r: 1, w: 6, h: 3 } } };
    const b: any = { id: 'b', kind: 'picture', at: { desk: { c: 1, r: 1, w: 6, h: 6 } } };
    const deco: any = { id: 'c', kind: 'shape', decor: true, at: { desk: { c: 1, r: 1, w: 12, h: 8 } } };
    const boxes = [a, b, deco];
    expect(placeFor(a, 'tab', boxes)).toEqual({ c: 4, r: 1, w: 3, h: 3 });
    expect(readingOrder(boxes).map((x: any) => x.id)).toEqual(['b', 'c', 'a']);
    expect(placeFor(b, 'phone', boxes)).toEqual({ c: 1, r: 1, w: 4, h: 4 });
    expect(placeFor(a, 'phone', boxes)).toEqual({ c: 1, r: 5, w: 4, h: 1 }); // words: one row that grows
    expect(placeFor(deco, 'phone', boxes)).toBeNull(); // decorations stay off phones
    expect(layoutFor(boxes, 'phone')).toHaveLength(2);
    const panel: any = { id: 'p', kind: 'shape', panel: true, at: { desk: { c: 6, r: 2, w: 6, h: 4 } } };
    expect(placeFor(panel, 'phone', [panel, a])).toBeNull(); // a panel behind words stays off phones
    expect(rowsUsed(boxes, 'desk')).toBe(8);
  });
  it('moving on a screen gives that screen its own place; reset follows the computer again', () => {
    const a: any = { id: 'a', kind: 'text', at: { desk: { c: 1, r: 1, w: 4, h: 2 } } };
    moveBy(a, 'phone', 5, 2, [a]);
    expect(a.at.phone).toEqual({ c: 1, r: 3, w: 4, h: 1 });
    resizeBy(a, 'desk', 2, 1, [a]);
    expect(a.at.desk).toEqual({ c: 1, r: 1, w: 6, h: 3 });
    expect(resetScreen([a], 'phone')).toBe(1);
    expect(a.at.phone).toBeUndefined();
    expect(resetScreen([a], 'desk')).toBe(0);
  });
  it('restacks, adds, duplicates and snaps', () => {
    const x: any = { id: 'x' }, y: any = { id: 'y' }, z: any = { id: 'z' }, list = [x, y, z];
    restack(list, x, 'front'); expect(list.map(b => b.id)).toEqual(['y', 'z', 'x']);
    restack(list, x, 'back'); expect(list.map(b => b.id)).toEqual(['x', 'y', 'z']);
    restack(list, x, 'up'); expect(list.map(b => b.id)).toEqual(['y', 'x', 'z']);
    const first: any = newBox('button', [], uid);
    expect(first.at.desk.r).toBe(1);
    const second: any = newBox('picture', [first], uid);
    expect(second.at.desk.r).toBe(2);
    const d: any = duplicateBox(second, uid);
    expect(d.id).not.toBe(second.id); expect(d.at.desk.r).toBe(3);
    expect(snapSteps(95, 40, 8)).toBe(2);
    expect(gridArea({ c: 2, r: 3, w: 4, h: 1 })).toBe('3 / 2 / span 1 / span 4');
  });
  it('has bilingual ready layouts', () => {
    ['split', 'overlap', 'poster'].forEach(id => {
      const l: any[] = startLayout(id, uid); expect(l.length).toBeGreaterThan(2);
      l.filter(b => b.kind === 'text').forEach(b => { expect(b.text.en).toBeTruthy(); expect(b.text.ar).toBeTruthy(); });
    });
    expect(startLayout('blank', uid)).toEqual([]);
  });
});

import { editSlots } from '../src/studio/pagetools';
import { SECTION_TYPES } from '../src/studio/data';
describe('free layout words in the studio checks', () => {
  it('lists box words and pictures as editable slots', () => {
    const sec: any = { type: 'freeLayout', title: { en: 'T', ar: '' }, boxes: [
      { id: 'a', kind: 'text', text: { en: 'Hi', ar: '' }, at: { desk: { c: 1, r: 1, w: 4, h: 1 } } },
      { id: 'b', kind: 'button', button: { label: { en: 'Go', ar: 'اذهب' } }, at: { desk: { c: 1, r: 2, w: 2, h: 1 } } },
      { id: 'c', kind: 'picture', media: '', at: { desk: { c: 5, r: 1, w: 4, h: 3 } } },
    ] };
    const slots = editSlots(sec, (SECTION_TYPES as any).freeLayout.fields);
    expect(slots.filter((x: any) => x.obj === sec.boxes[0] && x.key === 'text')).toHaveLength(1);
    expect(slots.some((x: any) => x.obj === sec.boxes[1].button && x.key === 'label')).toBe(true);
    expect(slots.some((x: any) => x.media && x.obj === sec.boxes[2])).toBe(true);
  });
  it('lays out the rest around the boxes moved on a screen, in reading order, never on top of them', () => {
    const boxes: any[] = startLayout('split', uid); // title, sentence, button, picture
    const [title, sentence, button, pic] = boxes;
    moveBy(pic, 'phone', 0, -100, boxes); // picture moved to the top on phones
    expect(pic.at.phone).toEqual({ c: 1, r: 1, w: 4, h: 4 });
    expect(layOutRest(boxes, 'phone')).toBe(3);
    expect(title.at.phone).toEqual({ c: 1, r: 5, w: 4, h: 1 });
    expect(sentence.at.phone).toEqual({ c: 1, r: 6, w: 4, h: 1 });
    expect(button.at.phone).toEqual({ c: 1, r: 7, w: 4, h: 1 });
    const cells = new Set<string>(); let clash = false;
    layoutFor(boxes, 'phone').forEach(({ p }: any) => { for (let r = p.r; r < p.r + p.h; r++) for (let c = p.c; c < p.c + p.w; c++) { const k = c + ':' + r; if (cells.has(k)) clash = true; cells.add(k); } });
    expect(clash).toBe(false);
    expect(layOutRest(boxes, 'phone')).toBe(0); // nothing left to place
    expect(layOutRest(boxes, 'desk')).toBe(0); // computers never change
  });
  it('fills the space beside a narrow box when the rest fits there (tablet)', () => {
    const a: any = { id: 'a', kind: 'icon', at: { desk: { c: 1, r: 1, w: 2, h: 2 }, tab: { c: 1, r: 1, w: 2, h: 2 } } };
    const b: any = { id: 'b', kind: 'button', at: { desk: { c: 3, r: 1, w: 4, h: 1 } } };
    expect(placeFor(b, 'tab', [a, b])).toEqual({ c: 2, r: 1, w: 2, h: 1 }); // would sit on a
    layOutRest([a, b], 'tab');
    expect(b.at.tab).toEqual({ c: 3, r: 1, w: 2, h: 1 });
  });
});
