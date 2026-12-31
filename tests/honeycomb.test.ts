import { describe, it, expect } from 'vitest';
import { combPlan, combNarrow, combFor, HEX, folderList, inkOn, FOLDER_COLOURS } from '../src/studio/honeycomb';
import { checkRows, checkNote, briefPick } from '../src/studio/checklist';
import { showKind, autoSecs } from '../src/studio/flowshowmodel';

/** Two flat-top hexagons of width 1 don't cover each other when their middles are at least one height apart in one of the three directions. */
const apart = (a: any, b: any) => { const dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y) * HEX; return dy >= HEX - 1e-6 || dx * 0.866 + dy * 0.5 >= HEX - 1e-3; };
describe('honeycomb', () => {
  it('never puts two hexagons on top of each other, wide or narrow', () => {
    for (let n = 1; n <= 20; n++) for (const p of [combPlan(n), combPlan(n, false), combNarrow(n)]) {
      p.cells.forEach((a: any, i: number) => { expect(a.x).toBeGreaterThanOrEqual(0); expect(a.x + 1).toBeLessThanOrEqual(p.w + 1e-6); expect(a.y + 1).toBeLessThanOrEqual(p.h + 1e-6); p.cells.slice(i + 1).forEach((b: any) => expect(apart(a, b), n + ':' + i).toBe(true)); });
    }
    expect(combPlan(6).cells).toHaveLength(7); expect(combPlan(14).h).toBeLessThanOrEqual(3);
  });
  it('goes two by two when the names would not fit', () => {
    expect(combFor(6, true, 1100)).toMatchObject({ narrow: false, size: 330 }); const p = combFor(6, true, 358); expect(p.narrow).toBe(true); expect(p.w * p.size).toBeCloseTo(358);
  });
  it('is a flow design of its own', () => {
    const f = { design: 'comb', items: [{}] }; expect(showKind({}, f)).toBe('comb'); expect(showKind({}, { ...f, look: 'plain' })).toBe(''); expect(showKind({}, f, 'tabs')).not.toBe('comb'); expect(autoSecs({}, 'comb')).toBe(0);
  });
});
describe('folders', () => {
  const it2 = (title: string, subs: string[] = []) => ({ item: { title }, subs: subs.map((t) => ({ title: t })) });
  it('one folder per group; one group alone opens into its services', () => {
    expect(folderList([{ group: { title: 'A' }, tree: [it2('x')] }, { group: { title: 'B' }, tree: [] }]).map((f: any) => f.of.title)).toEqual(['A']);
    const f = folderList([{ group: { title: 'Print' }, tree: [it2('Books', ['a', 'b']), it2('Cards', ['c']), it2('Alone')] }]);
    expect(f.map((x: any) => [x.of.title, x.tree.length])).toEqual([['Books', 2], ['Cards', 1], ['Print', 1]]);
  });
  it('words can be read on every folder', () => {
    const L = (h: string) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
    [...FOLDER_COLOURS, '#ffffff', '#000000', '#7f7f7f'].forEach((c) => { const a = L(c), b = L(inkOn(c)); expect((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), c).toBeGreaterThan(4.4); });
  });
});
describe('checklist', () => {
  const cfg = { categories: [{ id: 'p', label: 'Print', kind: 'service' }, { id: 'b', label: 'Books', parent: 'p', kind: 'service' }, { id: 'c', label: 'Cards', parent: 'p', kind: 'service', off: true }, { id: 'b1', label: 'Novels', parent: 'b', kind: 'service' }], pages: [] };
  it('takes the ticked services, else those under the page, and never a hidden one', () => {
    expect(checkRows(cfg, {}).map((r) => r.id)).toEqual(['b']); expect(checkRows(cfg, {}, 'b').map((r) => r.id)).toEqual(['b1']); expect(checkRows(cfg, { services: ['p', 'c'] }).map((r) => r.id)).toEqual(['p']);
    expect(checkRows(cfg, { auto: false, items: [{ title: 'Booth', on: true }, { title: '' }, { title: 'x', hidden: true }] })).toMatchObject([{ title: 'Booth', on: true, id: '' }]);
  });
  it('writes only what was ticked', () => {
    const rows = [{ id: 'b', title: 'Books' }, { id: '', title: 'Booth' }] as any[];
    expect(checkNote(rows, { title: 'Expo', note: ' by May ' })).toBe('Expo:\n• Books\n• Booth\nby May'); expect(checkNote(rows, { title: 'Expo', note: 'a\nb', oneLine: true })).toBe('Expo: Books, Booth. a b'); expect(checkNote([])).toBe('');
    expect(briefPick(rows, 'soon')).toEqual({ services: ['b'], notes: '• Booth\nsoon' });
  });
});
