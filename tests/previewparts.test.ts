import { describe, expect, it } from 'vitest';
import { editSlots, matchText, locatePick } from '../src/studio/pagetools';
import { partLevels, startLevel, levelActs, removeLevel, duplicateLevel, addItemAfter, toggleHidden, gapIndex, itemDepth, blankLike, fieldLevel } from '../src/studio/previewparts';
import { SECTION_TYPES, normalize } from '../src/studio/data';
import { sectionFromTemplate } from '../src/studio/blocks';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const T = SECTION_TYPES as Any;
/** A page with a cards section (two cards) between two other sections. */
function setup() {
  const D: Any = normalize(null);
  const sec: Any = sectionFromTemplate('cards-3');
  sec.items = [{ title: 'Print', text: 'Large format', button: { label: 'More', action: { type: 'none' } } }, { title: 'Signs', text: 'Shop signs', button: { label: '', action: { type: 'none' } } }];
  const p = D.pages[0];
  p.sections = [{ id: 's-top', type: 'cta', title: 'Hello' }, sec, { id: 's-end', type: 'cta', title: 'Bye' }];
  const loc: Any = locatePick(D, { page: p.id, sec: sec.id, part: 'title', text: 'Signs' });
  const slots = editSlots(loc.edit, T[loc.edit.type].fields);
  return { D, p, sec, loc, slots };
}

describe('what a tap can act on', () => {
  it('a card heading gives: the heading, the card, the section; the card is picked first', () => {
    const { loc, slots } = setup();
    const hit: Any = matchText(slots, 'Signs');
    const L = partLevels(loc, hit);
    expect(L.map((l: Any) => l.kind)).toEqual(['field', 'item', 'section']);
    expect(L[1].label).toBe('Signs');
    expect(startLevel(L, 'title')).toBe(1);
    expect(startLevel(L, 'section')).toBe(2);
    expect(itemDepth(L, 1)).toBe(0);
  });
  it('the section title hides with its own switch, not by losing the words', () => {
    const { loc, slots, sec } = setup();
    const hit: Any = slots.find((s: Any) => s.key === 'title' && s.obj === sec);
    const f: Any = fieldLevel(hit, { sectionType: 'cards' });
    expect(f.how).toBe('flag');
    expect(removeLevel(f)).toMatch(/hidden/);
    expect(sec.hideTitle).toBe(true);
    expect(sec.title).toBeTruthy();
    expect(partLevels(loc, hit).map((l: Any) => l.kind)).toEqual(['field', 'section']);
  });
  it('a card button hides with the card\'s Hide the button switch, keeping its words', () => {
    const { slots, sec } = setup();
    const hit: Any = slots.find((s: Any) => s.parent === sec.items[0]);
    const f: Any = fieldLevel(hit);
    expect(f.how).toBe('flag');
    expect(f.flag).toBe('hideButtons');
    expect(removeLevel(f)).toMatch(/hidden/);
    expect(sec.items[0].hideButtons).toBe(true);
    expect(sec.items[0].button.label).toBe('More');
    expect(removeLevel(f)).toBe(''); // already hidden
  });
  it('a button whose holder has no switch is removed by emptying its words', () => {
    const b: Any = { label: 'Go', action: { type: 'none' } }, holder: Any = { b };
    const f: Any = fieldLevel({ obj: b, key: 'label', kind: 'text', parent: holder, pkey: 'b', owners: [{}], fields: [['b', 'button', 'B']] } as Any);
    expect(f.how).toBe('button');
    removeLevel(f); expect(b.label).toBe('');
  });
  it('a picture a section needs is not offered for removal; an optional one is', () => {
    expect(fieldLevel({ obj: { media: 'm' }, key: 'media', media: true, opts: {}, owners: [] } as Any)).toBeNull();
    const o: Any = { media: 'm' };
    const f: Any = fieldLevel({ obj: o, key: 'media', media: true, opts: { allowNone: true }, owners: [] } as Any);
    removeLevel(f); expect(o.media).toBe('');
  });
});

describe('changing items and sections', () => {
  it('delete, duplicate and add a card next to the tapped one', () => {
    const { loc, slots, sec } = setup();
    const card = (): Any => partLevels(loc, matchText(slots, 'Signs'))[1];
    const c: Any = duplicateLevel(card());
    expect(sec.items.length).toBe(3); expect(sec.items[2]).toBe(c); expect(c.title).toBe('Signs');
    const n: Any = addItemAfter(partLevels(loc, matchText(slots, 'Print'))[1]);
    expect(sec.items[1]).toBe(n); expect(sec.items.length).toBe(4);
    expect(removeLevel(card())).toBe('Card deleted.');
    expect(sec.items.map((x: Any) => x.title)).not.toContain(undefined);
    expect(sec.items.length).toBe(3);
  });
  it('section level: delete, duplicate with a new id, hide', () => {
    const { p, loc } = setup();
    const s = (): Any => partLevels(loc, null).find((l: Any) => l.kind === 'section');
    expect(levelActs(s()).map((a) => a[0])).toEqual(['addAbove', 'addBelow', 'duplicate', 'hide', 'remove']);
    const c: Any = duplicateLevel(s());
    expect(p.sections[2]).toBe(c); expect(c.id).not.toBe(loc.sec.id);
    expect(toggleHidden(s())).toBe(true); expect(loc.sec.hidden).toBe(true);
    expect(toggleHidden(s())).toBe(false); expect('hidden' in loc.sec).toBe(false);
    expect(removeLevel(s())).toBe('Section deleted.');
    expect(p.sections.map((x: Any) => x.id)).toEqual(['s-top', c.id, 's-end']);
  });
  it('cards can be hidden; items without a hide switch cannot', () => {
    const { loc, slots, sec } = setup();
    const card: Any = partLevels(loc, matchText(slots, 'Signs'))[1];
    expect(levelActs(card).map((a) => a[0])).toEqual(['addAfter', 'duplicate', 'hide', 'remove']);
    expect(toggleHidden(card)).toBe(true); expect(sec.items[1].hidden).toBe(true);
    expect(toggleHidden({ ...card, hideable: false })).toBeNull();
  });
  it('a blank like an item keeps its kind and empties its words', () => {
    const b: Any = blankLike({ id: 'x', kind: 'button', label: { en: 'Go', ar: 'اذهب' }, tags: ['a'], hidden: true, media: 'm1' }, 'flow item');
    expect(b).toEqual({ id: b.id, kind: 'button', label: 'New flow item', tags: [], media: 'm1' });
    expect(b.id).not.toBe('x');
  });
  it('flow items: a level of their own', () => {
    const D: Any = normalize(null);
    const f = D.flows[0];
    const loc: Any = locatePick(D, { part: 'flow', flow: f.id, item: 0 });
    const L = partLevels(loc, null);
    expect(L.length).toBe(1); expect(L[0].flow).toBe(true);
    const before = f.items.length; duplicateLevel(L[0]); expect(f.items.length).toBe(before + 1);
  });
});

describe('+ Add section here', () => {
  const list = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  it('goes before the section below the line, else after the one above, else at the end', () => {
    expect(gapIndex(list, { before: 'b', after: 'a' })).toBe(1);
    expect(gapIndex(list, { before: 'zz', after: 'b' })).toBe(2);
    expect(gapIndex(list, { before: '', after: 'c' })).toBe(3);
    expect(gapIndex(list, {})).toBe(3);
  });
});
