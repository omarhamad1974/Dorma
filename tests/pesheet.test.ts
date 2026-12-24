import { describe, it, expect } from 'vitest';
import { snapSheet, tapSheet } from '../src/studio/pesheet.js';

describe('Edit on page panel on a phone', () => {
  it('settles at the nearest height when let go', () => {
    expect(snapSheet(100, 800)).toBe('small');
    expect(snapSheet(400, 800)).toBe('half');
    expect(snapSheet(700, 800)).toBe('tall');
    expect(snapSheet(400, 0)).toBe('half');
  });
  it('a tap makes it small, and opens it again', () => {
    expect(tapSheet('half')).toBe('small');
    expect(tapSheet('tall')).toBe('small');
    expect(tapSheet('small')).toBe('half');
  });
});
