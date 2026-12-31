import { describe, expect, it } from 'vitest';
import { linksThatFit } from '../src/studio/headfit.js';

describe('header links on computers', () => {
  it('keeps every link when they all fit, without room for the menu button', () => {
    expect(linksThatFit([100, 100, 100], 30, 360, 52)).toBe(3);
  });
  it('leaves room for the menu button as soon as one link is left out', () => {
    expect(linksThatFit([100, 100, 100], 30, 359, 52)).toBe(2);
    expect(linksThatFit([100, 100, 100], 30, 270, 52)).toBe(1);
  });
  it('shows no links when none fit, and copes with an empty menu', () => {
    expect(linksThatFit([100], 30, 40, 52)).toBe(0);
    expect(linksThatFit([], 30, 40, 52)).toBe(0);
  });
});
