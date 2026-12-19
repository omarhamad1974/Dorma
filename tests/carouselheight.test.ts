import { describe, it, expect } from 'vitest';
// @ts-ignore
import { carouselHeight, CAROUSEL_HEIGHTS } from '../src/studio/banner';
describe('hero carousel height', () => {
  it('stays full screen when nothing is chosen', () => { expect(carouselHeight({})).toBe(''); expect(carouselHeight(null)).toBe(''); expect(carouselHeight({ height: '' })).toBe(''); });
  it('uses the preset and never exceeds the screen', () => {
    expect(carouselHeight({ height: 'm' })).toBe('min(480px,100svh)'); expect(carouselHeight({ height: 'xl' })).toBe('min(80svh,900px)');
    CAROUSEL_HEIGHTS.slice(1).forEach(([k]: string[]) => expect(carouselHeight({ height: k })).not.toBe(''));
  });
  it('an exact height replaces the preset and is kept in range', () => {
    expect(carouselHeight({ height: 's', heightPx: 700 })).toBe('min(700px,100svh)');
    expect(carouselHeight({ heightPx: 50 })).toBe('min(200px,100svh)'); expect(carouselHeight({ heightPx: 9000 })).toBe('min(1400px,100svh)');
    expect(carouselHeight({ height: 's', heightPx: '' })).toBe('min(360px,100svh)');
  });
});
