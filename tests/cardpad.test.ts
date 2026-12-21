import { describe, it, expect } from 'vitest';
import { cardPadPlan } from '../src/studio/cardpad.js';

describe('cardPadPlan', () => {
  it('nothing set = as designed everywhere', () => {
    expect(cardPadPlan('', '')).toBeNull();
    expect(cardPadPlan(undefined, undefined)).toBeNull();
    expect(cardPadPlan('none', '')).toBeNull();
  });
  it('phones follow computers when their own choice is empty', () => {
    expect(cardPadPlan('compact', '')).toEqual({ desk: 0.7, phone: 0.7 });
    expect(cardPadPlan('roomy', undefined)).toEqual({ desk: 1.45, phone: 1.45 });
  });
  it('phones can have their own padding', () => {
    expect(cardPadPlan('roomy', 'tight')).toEqual({ desk: 1.45, phone: 0.5 });
    expect(cardPadPlan('', 'compact')).toEqual({ desk: null, phone: 0.7 });
    expect(cardPadPlan('compact', 'normal')).toEqual({ desk: 0.7, phone: 1 });
  });
  it('"off here" on phones keeps phones as designed', () => {
    expect(cardPadPlan('compact', 'none')).toEqual({ desk: 0.7, phone: null });
    expect(cardPadPlan('', 'none')).toBeNull();
  });
});
