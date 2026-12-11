import { describe, it, expect } from 'vitest';
import { spacingVars, phonePx } from '../src/studio/spacing.js';

describe('section spacing', () => {
  it('site: phone spacing only when set', () => {
    expect(spacingVars({ pad: 1 })).toEqual({ '--sec-pad': '1', '--sec-pad-ph': null, '--sec-top': null, '--sec-bot': null });
    expect(spacingVars({ pad: 1, padPhone: 0.5 })['--sec-pad-ph']).toBe('0.5');
  });
  it('section: own pad also counts on phones unless it has its own phone spacing', () => {
    expect(spacingVars({ pad: 0.5 }, { own: true })['--sec-pad-ph']).toBe('0.5');
    expect(spacingVars({ pad: 0.5, padPhone: 0.25 }, { own: true })['--sec-pad-ph']).toBe('0.25');
    expect(spacingVars({ pad: '' }, { own: true })['--sec-pad-ph']).toBe(null);
  });
  it('above and below: 0 means none, empty means all', () => {
    const v = spacingVars({ padTop: 0, padBottom: '' }, { own: true });
    expect(v['--sec-top']).toBe('0'); expect(v['--sec-bot']).toBe(null);
  });
  it('clamps silly values', () => { expect(spacingVars({ pad: -2 })['--sec-pad']).toBe('0'); expect(spacingVars({ pad: 9 })['--sec-pad']).toBe('3'); });
  it('phone px for hints', () => {
    expect(phonePx({ pad: 1 })).toEqual({ top: 64, bottom: 64 });
    expect(phonePx({ pad: 1, padPhone: 0.5 })).toEqual({ top: 32, bottom: 32 });
    expect(phonePx({ pad: 1, padPhone: 0.5 }, { custom: true, pad: 1, padBottom: 0 })).toEqual({ top: 64, bottom: 0 });
    expect(phonePx({ padPhone: 0.5 }, { custom: false, pad: 2 })).toEqual({ top: 32, bottom: 32 });
  });
});
