import { describe, expect, it } from 'vitest';
import { AREA_COLOURS, areaKnown, listStyle, coloursOn, stepItem } from '../src/studio/studiolook';
import src from '../src/studio/admin.js?raw';

describe('studio look preferences', () => {
  it('lists are a dropdown unless the side list was chosen', () => {
    expect(listStyle(undefined)).toBe('drop');
    expect(listStyle('nonsense')).toBe('drop');
    expect(listStyle('side')).toBe('side');
  });
  it('area colours are on unless turned off', () => {
    expect(coloursOn(undefined)).toBe(true);
    expect(coloursOn(true)).toBe(true);
    expect(coloursOn(false)).toBe(false);
  });
  it('has a colour for every studio area', () => {
    const groups = [...src.matchAll(/\["(\w+)","[^"]+","\w+",\[/g)].map(m => m[1]).concat(['outline', 'team']);
    expect(groups.length).toBeGreaterThan(8);
    groups.forEach(g => { expect(areaKnown(g)).toBe(true); });
    expect(new Set(AREA_COLOURS.map(a => a[0])).size).toBe(AREA_COLOURS.length);
  });
});

describe('previous and next in a dropdown list', () => {
  const ids = ['a', 'b', 'c'];
  it('steps and wraps around', () => {
    expect(stepItem(ids, 'a', 1)).toBe('b');
    expect(stepItem(ids, 'c', 1)).toBe('a');
    expect(stepItem(ids, 'a', -1)).toBe('c');
  });
  it('starts at an end when the open item is filtered out', () => {
    expect(stepItem(ids, 'z', 1)).toBe('a');
    expect(stepItem(ids, 'z', -1)).toBe('c');
  });
  it('has nowhere to go with one or no items', () => {
    expect(stepItem(['a'], 'a', 1)).toBe(null);
    expect(stepItem([], 'a', 1)).toBe(null);
  });
});
