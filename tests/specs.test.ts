import { describe, it, expect } from 'vitest';
import { shownSpecs, specGaps, specMode, specColumns, isPlaceholder, placeholderRows, SPEC_MODES, SPEC_COLUMNS } from '../src/studio/specs.js';
import { SECTION_TYPES, SECTION_BLANK } from '../src/studio/data.js';
import { TEMPLATES } from '../src/studio/blocks.js';

const sec: any = { items: [
  { label: { en: 'Max size', ar: 'المقاس' }, value: '70 × 100 cm' },
  { label: 'No value', value: '' },
  { label: '', value: 'Orphan value' },
  { label: 'Hidden', value: '1', hidden: true },
  { label: 'Placeholder', value: '[To be supplied by Dorma]' },
  { label: '', value: '' },
] };

describe('specifications section', () => {
  it('shows only finished, visible rows', () => {
    expect(shownSpecs(sec).map((r: any) => (typeof r.label === 'object' ? r.label.en : r.label))).toEqual(['Max size', 'Placeholder']);
  });
  it('is safe with nothing or odd data', () => {
    expect(shownSpecs(null)).toEqual([]);
    expect(shownSpecs({ items: 'x' })).toEqual([]);
    expect(shownSpecs({})).toEqual([]);
  });
  it('lists half-finished rows, not rows that are entirely empty', () => {
    expect(specGaps(sec).map((g: any) => [g.index, g.missing])).toEqual([[1, 'value'], [2, 'label']]);
  });
  it('knows placeholders', () => {
    expect(isPlaceholder('[To be supplied by Dorma]')).toBe(true);
    expect(isPlaceholder('70 cm')).toBe(false);
    expect(placeholderRows(sec)).toBe(1);
  });
  it('reads the look and columns with safe defaults', () => {
    expect(specMode({ mode: 'cards' })).toBe('cards');
    expect(specMode({})).toBe('rows');
    expect(specColumns({ columns: '2' })).toBe(2);
    expect(specColumns({})).toBe(1);
    expect(SPEC_MODES.map((m) => m[0])).toEqual(['rows', 'cards']);
    expect(SPEC_COLUMNS.map((m) => m[0])).toEqual(['1', '2']);
  });
  it('is registered as a section type with a blank and ready templates', () => {
    const T: any = (SECTION_TYPES as any).specs;
    expect(T.fields.map((f: any) => f[0])).toEqual(expect.arrayContaining(['title', 'items', 'mode', 'columns']));
    const blank = (SECTION_BLANK as any).specs();
    expect(blank.items).toHaveLength(1);
    expect(shownSpecs(blank)).toEqual([]);
    ['specs-rows', 'specs-cards'].forEach((id) => {
      const t: any = TEMPLATES.find((x: any) => x.id === id);
      expect(t.type).toBe('specs');
      const s = t.make();
      expect(s.items.length).toBeGreaterThanOrEqual(3);
      s.items.forEach((r: any) => expect(String(r.value.en)).toMatch(/^\[.+\]$/));
    });
  });
});
