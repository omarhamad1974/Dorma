import { describe, it, expect } from 'vitest';
import { STAGE_LOOKS, turnTo, apart, windowPlace, swipeOf, two } from '../src/studio/stagemodel';
import { SLIDE_LOOKS } from '../src/studio/styletypes';
import { TEMPLATES } from '../src/studio/blocks';

describe('carousels with one chosen slide', () => {
  it('goes round at both ends', () => { expect([turnTo(4, 1, 5), turnTo(0, -1, 5), turnTo(2, 0, 5), turnTo(3, 1, 0)]).toEqual([0, 4, 2, 0]); });
  it('knows its neighbours the short way round', () => {
    expect([0, 1, 2, 3, 4].map((i) => apart(i, 4, 5))).toEqual([1, 2, -2, -1, 0]);
    expect([0, 1, 2, 3, 4].map((i) => windowPlace(i, 0, 5))).toEqual(['now', 'next', 'after', 'before', 'prev']);
    expect([windowPlace(0, 1, 2), windowPlace(1, 0, 2), windowPlace(0, 0, 1)]).toEqual(['next', 'next', 'now']);
  });
  it('a swipe is sideways and long enough, and turns round in Arabic', () => {
    expect([swipeOf(-80, 5), swipeOf(80, 5), swipeOf(-80, 5, true), swipeOf(-20, 0), swipeOf(-60, 90)]).toEqual([1, -1, -1, 0, 0]); expect(two(3)).toBe('03');
  });
  it('each look can be picked in the studio and has a ready section', () => {
    STAGE_LOOKS.forEach((l) => { expect(SLIDE_LOOKS.some((x) => x[0] === l)).toBe(true); expect((TEMPLATES as any[]).some((t) => t.type === 'styleSlides' && t.make().look === l)).toBe(true); });
  });
});
