import { describe, expect, it } from 'vitest';
import { CARD_ARRANGE, arrangeOf } from '../src/studio/cardarrange';

describe('card arrangements', () => {
  it('offers an even grid first and four new layouts', () => {
    expect(CARD_ARRANGE.map((o) => o[0])).toEqual(['grid', 'stagger', 'collage', 'tilted', 'overlap']);
  });
  it('falls back to the even grid for anything unknown', () => {
    expect(arrangeOf('collage')).toBe('collage');
    expect(arrangeOf('nonsense')).toBe('grid');
    expect(arrangeOf(undefined)).toBe('grid');
  });
});
