import { describe, expect, it } from 'vitest';
import { ramp, shade, toneOf, TONE_OPTIONS } from '../src/studio/modeltone';
import { glanceRow } from '../src/studio/glance';
import { normalize } from '../src/studio/data';

const sum = (c: number[]) => c.reduce((a, b) => a + b, 0);

describe('3D objects in one colour', () => {
  it('is off until it is chosen, so older sites look the same', () => {
    expect(toneOf(normalize(null).theme)).toBeNull(); expect(toneOf({ accent: '#d8c3a0' })).toBeNull(); expect(toneOf(null)).toBeNull();
  });
  it('follows the pop colour, the light one in light mode, and an own colour before both', () => {
    const t = { modelTone: 'site', accent: '#d8c3a0', light: { accent: '#7a6440' } };
    expect(toneOf(t)).toEqual(toneOf({ modelTone: 'site', modelToneColor: '#d8c3a0' }));
    expect(toneOf(t, true)).toEqual(toneOf({ modelTone: 'site', modelToneColor: '#7a6440' }));
    expect(toneOf({ ...t, modelToneColor: '#336699' }, true)).toEqual(toneOf({ modelTone: 'site', modelToneColor: '#336699' }));
    expect(toneOf({ modelTone: 'site', accent: 'red' })).toBeTruthy();
  });
  it('keeps dark parts dark and bright parts bright, and loses the old colours', () => {
    const tone = toneOf({ modelTone: 'site', accent: '#d8c3a0' })!, ink = shade([0, 0, 0], tone), blue = shade([0, 0.45, 0.74], tone), sun = shade([1, 0.8, 0.03], tone), white = shade([1, 1, 1], tone);
    expect(sum(ink)).toBeLessThan(sum(blue)); expect(sum(blue)).toBeLessThan(sum(sun)); expect(sum(sun)).toBeLessThan(sum(white));
    [ink, blue, sun, white].forEach((c) => { expect(c[0]).toBeGreaterThanOrEqual(c[1]); expect(c[1]).toBeGreaterThan(c[2]); });
  });
  it('gives the still pictures the same shades as the drawn objects', () => {
    const tone = toneOf({ modelTone: 'site', accent: '#d8c3a0' })!, red = ramp(tone)[0].split(' ').map(Number);
    expect(red).toHaveLength(5); expect(red[3]).toBeCloseTo(0xd8 / 255, 2); [0, 0.25, 0.5, 0.75, 1].forEach((y, i) => expect(red[i]).toBeCloseTo(shade([y, y, y], tone)[0], 2));
  });
  it('is one of the choices in Site at a glance', () => {
    const cfg = { theme: {} } as any, row = glanceRow('modelTone') as any; expect(row.options(cfg)).toBe(TONE_OPTIONS);
    row.set(cfg, 'site'); expect(row.get(cfg)).toBe('site'); expect(toneOf(cfg.theme)).toBeTruthy();
  });
});
