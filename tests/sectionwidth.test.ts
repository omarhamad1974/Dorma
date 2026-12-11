import { describe, it, expect } from 'vitest';
import { WIDTHS, widthVar, widthLabel, widthOptions } from '../src/studio/sectionwidth.js';

describe('section width on computers', () => {
  it('turns a saved width into the CSS value', () => {
    expect(widthVar('full')).toBe('none');
    expect(widthVar(900)).toBe('900px');
    expect(widthVar('1100')).toBe('1100px');
    expect(widthVar(100)).toBe('640px');
    expect(widthVar(9000)).toBe('2400px');
    expect(widthVar('')).toBeNull();
    expect(widthVar(null)).toBeNull();
    expect(widthVar(undefined)).toBeNull();
  });
  it('names a width in words', () => {
    expect(widthLabel(900)).toBe('Narrow (900 px)');
    expect(widthLabel('full')).toMatch(/Full/);
    expect(widthLabel(1240)).toBe('Exact: 1240 px');
    expect(widthLabel('')).toBe('Site default');
  });
  it('adds the current exact width and the inherit choice to the picker', () => {
    expect(widthOptions(1320)).toEqual(WIDTHS);
    const o = widthOptions(1240, { inherit: 'Site default' });
    expect(o[0]).toEqual(['', 'Site default']);
    expect(o[o.length - 1]).toEqual([1240, 'Exact: 1240 px']);
    expect(widthOptions('full').length).toBe(WIDTHS.length);
  });
});
