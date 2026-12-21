import { describe, it, expect } from 'vitest';
import { focusCss } from '../src/studio/focus';
describe('picture focus point', () => {
  it('no focus or the middle = unchanged (no style)', () => {
    expect(focusCss(undefined)).toBeNull(); expect(focusCss({})).toBeNull();
    expect(focusCss({ fx: 0.5, fy: 0.5 })).toBeNull(); expect(focusCss({ fx: '', fy: '' })).toBeNull();
  });
  it('turns the focus into object-position', () => {
    expect(focusCss({ fx: 0.2, fy: 0.8 })).toBe('object-position:20% 80%');
    expect(focusCss({ fx: 0 })).toBe('object-position:0% 50%');
    expect(focusCss({ fy: 0.333 })).toBe('object-position:50% 33.3%');
  });
  it('keeps values inside 0 to 100 and ignores junk', () => {
    expect(focusCss({ fx: 3, fy: -1 })).toBe('object-position:100% 0%');
    expect(focusCss({ fx: 'abc' })).toBeNull();
  });
});
