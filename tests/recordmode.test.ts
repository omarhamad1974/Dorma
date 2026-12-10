import { describe, it, expect } from 'vitest';
import { recordModeFor, frameTimes, normalizeVideo, normalizeMaker, RECORD_MODES } from '../src/studio/maker';

describe('How to make the video', () => {
  it('keeps Live recording as the studio default', () => {
    expect(normalizeMaker({}).recordMode).toBe('live');
    expect(normalizeMaker({ recordMode: 'smooth' }).recordMode).toBe('smooth');
    expect(normalizeMaker({ recordMode: 'odd' }).recordMode).toBe('live');
  });
  it('stores each video\'s own choice, empty = studio default', () => {
    expect(normalizeVideo({}).record).toBe('');
    expect(normalizeVideo({ record: 'smooth' }).record).toBe('smooth');
    expect(normalizeVideo({ record: 'live' }).record).toBe('live');
    expect(normalizeVideo({ record: 'fast' }).record).toBe('');
    expect(RECORD_MODES.map((m: any[]) => m[0])).toEqual(['', 'live', 'smooth']);
  });
  it('picks the video\'s choice, else the studio default, else Live', () => {
    expect(recordModeFor({ record: '' }, 'live')).toBe('live');
    expect(recordModeFor({ record: '' }, 'smooth')).toBe('smooth');
    expect(recordModeFor({ record: 'smooth' }, 'live')).toBe('smooth');
    expect(recordModeFor({ record: 'live' }, 'smooth')).toBe('live');
    expect(recordModeFor(null, undefined)).toBe('live');
  });
  it('falls back to Live where Smooth can\'t run', () => {
    expect(recordModeFor({ record: 'smooth' }, 'live', false)).toBe('live');
    expect(recordModeFor({ record: '' }, 'smooth', false)).toBe('live');
  });
  it('lists one time per frame, ending just before the end', () => {
    const t = frameTimes(2, 30);
    expect(t.length).toBe(60);
    expect(t[0]).toBe(0);
    expect(t[59]).toBeCloseTo(59 / 30);
    expect(frameTimes(2.01, 30).length).toBe(61);
    expect(frameTimes(0, 30).length).toBe(1);
  });
});
