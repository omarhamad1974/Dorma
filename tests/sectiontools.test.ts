import { describe, expect, it } from 'vitest';
import { copyLook, pasteLook, lookSummary, LOOK_KEYS, bulkHide, bulkDuplicate, bulkRemove, bulkMove, bulkGather, RECIPES, recipeSections, galleryEntries, sectionForEntry, insertAt, findSection, sectionVersions, restoreSection } from '../src/studio/pagetools';
import { makeDraftHistory, replaceInPlace } from '../src/studio/history';
import { SECTION_TYPES, SECTION_BLANK, normalize } from '../src/studio/data';
import { templateById, PAGE_STARTERS, starterSections } from '../src/studio/blocks';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const ids = (l: Any[]) => l.map((s) => s.id);
const L = (): Any[] => ['a', 'b', 'c', 'd'].map((id) => ({ id, type: 'about', title: id }));

describe('copy and paste look', () => {
  it('copies only the look, never words or pictures, and pastes it exactly', () => {
    const a: Any = { id: 'a', type: 'cards', title: 'Words', media: 'm-1', style: { custom: true, bg: '#123456' }, anim: { in: 'fade' }, headStyle: 'outline', timing: { title: 0.3 } };
    const b: Any = { id: 'b', type: 'faq', title: 'Other', media: 'm-2', bgfx: { type: 'waves' }, headIn: 'slide' };
    const clip = copyLook(a, { from: 'Words' });
    expect(Object.keys(clip.look).every((k) => LOOK_KEYS.includes(k))).toBe(true);
    expect(pasteLook(b, clip)).toBe(true);
    expect(b.title).toBe('Other'); expect(b.media).toBe('m-2');
    expect(b.style).toEqual({ custom: true, bg: '#123456' }); expect(b.style).not.toBe(a.style);
    expect(b.bgfx).toBeUndefined(); expect(b.headIn).toBeUndefined(); // keys the copy doesn't have follow the global style again
    expect(pasteLook(b, clip)).toBe(false);
    expect(lookSummary(clip)).toContain('own colours');
  });
  it('page look: layout, text and header only', () => {
    const p: Any = { id: 'x', title: 'X', layout: 'index', text: { custom: true }, sections: [{ id: 's' }] };
    const q: Any = { id: 'y', title: 'Y', layout: 'cinematic', sections: [] };
    expect(pasteLook(q, copyLook(p, { kind: 'page' }))).toBe(true);
    expect(q.layout).toBe('index'); expect(q.title).toBe('Y'); expect(q.sections).toEqual([]);
  });
});

describe('several sections at once', () => {
  it('hides, shows, duplicates and removes the picked ones', () => {
    const l = L(), sel = new Set(['b', 'd']);
    expect(bulkHide(l, sel)).toBe(2); expect(bulkHide(l, sel)).toBe(0); expect(bulkHide(l, sel, false)).toBe(2);
    const n = bulkDuplicate(l, sel); expect(n.length).toBe(2); expect(l.length).toBe(6);
    expect(l[2].title).toBe('b'); expect(l[5].title).toBe('d');
    expect(ids(bulkRemove(l, sel))).toEqual(['b', 'd']); expect(l.length).toBe(4);
  });
  it('gathers at the top or bottom in their order', () => {
    const l = L(); bulkGather(l, new Set(['d', 'b']), 'top'); expect(ids(l)).toEqual(['b', 'd', 'a', 'c']);
    bulkGather(l, new Set(['b']), 'bottom'); expect(ids(l)).toEqual(['d', 'a', 'c', 'b']);
  });
  it('moves to another page, keeping carousels out of modals', () => {
    const D: Any = normalize(null); const from = D.pages[0].sections, to = D.pages[1].sections, n = to.length;
    const first = from[0]; const go = bulkMove(D, from, new Set([first.id]), 'page:' + D.pages[1].id);
    expect(go).toEqual([first]); expect(to.length).toBe(n + 1);
    D.modals.push({ id: 'md-t', type: 5, sections: [] });
    const car = { id: 's-car', type: 'heroCarousel' }; to.push(car);
    expect(bulkMove(D, to, new Set(['s-car']), 'modal:md-t')).toEqual([]);
  });
});

describe('recipes', () => {
  it('every recipe part is a real template or a section type', () => {
    for (const r of RECIPES) for (const p of r.parts) {
      if (p[0] === '@') expect((SECTION_TYPES as Any)[p.slice(1)], p).toBeTruthy(); else expect(templateById(p), p).toBeTruthy();
    }
  });
  it('a recipe from the gallery inserts several sections in order', () => {
    const D: Any = normalize(null); const e = galleryEntries(D, SECTION_TYPES).find((x) => x.key === 'r:r-quote');
    const secs: Any = sectionForEntry(D, e, SECTION_BLANK); expect(secs.map((s: Any) => s.type)).toEqual(['steps', 'quote']);
    const l = L(); expect(insertAt(l, 1, secs)).toBe(1); expect(l.map((s) => s.type)).toEqual(['about', 'steps', 'quote', 'about', 'about', 'about']);
    expect(recipeSections('nope', SECTION_BLANK)).toEqual([]);
  });
  it('the new page starters build', () => {
    for (const id of ['eventpage', 'contactpage', 'teampage']) { expect(PAGE_STARTERS.some((p) => p.id === id)).toBe(true); expect(starterSections(id).length).toBeGreaterThan(1); }
  });
});

describe('undo, redo and earlier versions', () => {
  const setup = () => {
    let t = 1000; const D: Any = normalize(null);
    const H = makeDraftHistory({ read: () => D, write: (v) => replaceInPlace(D, v), now: () => (t += 1000) }); H.reset();
    return { D, H };
  };
  it('steps back and forward, and Redo is dropped after a new change', () => {
    const { D, H } = setup(); const s = D.pages[0].sections[0], id = s.id;
    s.title = 'One'; H.commit(); findSection(D, id)!.sec.title = 'Two'; H.commit();
    expect(H.undo()).toBe(true); expect(findSection(D, id)!.sec.title).toBe('One');
    expect(H.undo()).toBe(true); expect(H.redo()).toBe(true); expect(findSection(D, id)!.sec.title).toBe('One');
    findSection(D, id)!.sec.title = 'Three'; expect(H.redo()).toBe(false); expect(H.canRedo()).toBe(false);
    expect(H.commit()).toBe(true);
  });
  it('keeps the same draft object (other parts of the studio hold it)', () => {
    const { D, H } = setup(); const ref = D; D.site.brand = 'X'; H.commit(); H.undo(); expect(D).toBe(ref);
  });
  it('lists earlier versions of one section and restores one', () => {
    const { D, H } = setup(); const id = D.pages[0].sections[1].id, orig = JSON.stringify(D.pages[0].sections[1].title);
    findSection(D, id)!.sec.title = 'A'; H.commit(); findSection(D, id)!.sec.title = 'B'; H.commit(); D.site.brand = 'other change'; H.commit();
    const live = JSON.parse(JSON.stringify(D)); findSection(live, id)!.sec.title = 'Live';
    const vs = sectionVersions(D, id, H.snapshots(), live);
    expect(vs.map((v) => JSON.stringify(v.sec.title))).toEqual(['"A"', orig, '"Live"']);
    expect(vs[vs.length - 1].label).toMatch(/published/);
    expect(vs.some((v) => v.sec.title === 'B')).toBe(false); // the same as now
    expect(restoreSection(D, vs[0].sec)).toBe(true); expect(findSection(D, id)!.sec.title).toBe('A');
    expect(restoreSection(D, { id: 'gone' })).toBe(false);
  });
});
