import { describe, it, expect } from 'vitest';
import { shownBundles, includedOf, bundleKey, bundleKeys, bundleNote, bundleAction, bundleColumns, bundleRatio, emptySets } from '../src/studio/bundles.js';
import { SECTION_TYPES, SECTION_BLANK } from '../src/studio/data.js';
import { TEMPLATES } from '../src/studio/blocks.js';
import { CONCEPT_PLANS } from '../src/studio/concepts.js';

const sec: any = { itemWord: '', items: [
  { title: { en: 'Welcome kit', ar: 'حقيبة الترحيب' }, includes: ['Notebook', ' ', 'Pen'] },
  { title: 'Welcome Kit', includes: [] },
  { title: '', includes: ['Orphan'] },
  { title: 'Hidden set', hidden: true },
  { title: 'Gift set', key: 'My Ref 7', includes: ['Mug'] },
] };

describe('sets and bundles section', () => {
  it('shows only named, visible sets', () => {
    expect(shownBundles(sec)).toHaveLength(3);
    expect(shownBundles(null)).toEqual([]);
    expect(shownBundles({ items: 'x' })).toEqual([]);
  });
  it('lists what is in a set without empty lines', () => {
    expect(includedOf(sec.items[0])).toEqual(['Notebook', 'Pen']);
    expect(includedOf({})).toEqual([]);
  });
  it('makes a reference from the name, or from the typed one', () => {
    expect(bundleKey(sec.items[0])).toBe('welcome-kit');
    expect(bundleKey(sec.items[4])).toBe('my-ref-7');
    expect(bundleKey({ title: { en: '', ar: 'حقيبة الترحيب' } })).toBe('حقيبة-الترحيب');
    expect(bundleKey(null)).toBe('');
  });
  it('keeps references unique inside the section', () => {
    expect(bundleKeys(sec)).toEqual(['welcome-kit', 'welcome-kit-2', 'my-ref-7']);
  });
  it('writes the set into the enquiry', () => {
    expect(bundleNote(sec, sec.items[0], 'welcome-kit')).toBe('Set: Welcome kit (welcome-kit)');
    expect(bundleNote({ itemWord: 'Gift set' }, sec.items[4], 'my-ref-7')).toBe('Gift set: Gift set (my-ref-7)');
  });
  it('uses the set button, else the section button, else none', () => {
    const a = { type: 'whatsapp', target: '' }, b = { type: 'page', target: 'quote' };
    expect(bundleAction({ action: b }, { action: a })).toBe(a);
    expect(bundleAction({ action: b }, { action: { type: 'none' } })).toBe(b);
    expect(bundleAction({}, {})).toBe(null);
  });
  it('reads columns and picture shape with safe defaults', () => {
    expect(bundleColumns({ columns: '2' })).toBe(2);
    expect(bundleColumns({})).toBe(3);
    expect(bundleRatio({ mediaRatio: 'square' })).toBe(1);
    expect(bundleRatio({})).toBe(4 / 5);
  });
  it('reminds about sets with nothing in them', () => {
    expect(emptySets(sec)).toEqual([{ index: 1, title: 'Welcome Kit' }]);
  });
  it('is a registered section type with a blank and a ready design that the Collection concept uses', () => {
    const T: any = (SECTION_TYPES as any).bundles;
    expect(T.fields.map((f: any) => f[0])).toEqual(expect.arrayContaining(['title', 'items', 'columns', 'action']));
    expect(shownBundles((SECTION_BLANK as any).bundles())).toEqual([]);
    const t: any = TEMPLATES.find((x: any) => x.id === 'bundles-cards');
    expect(t.type).toBe('bundles');
    const s = t.make();
    expect(shownBundles(s)).toHaveLength(3);
    s.items.forEach((it: any) => expect(String(includedOf(it)[0])).toMatch(/^\[.+\]$/));
    expect(CONCEPT_PLANS['concept:collection'].find((r: any) => r.id === 'sets')!.tid).toBe('bundles-cards');
  });
});
