import { describe, expect, it } from 'vitest';
import { needsTimeout, REST_TIMEOUT_MS, makeLoopGuard, LOOP_MSG } from '../src/studio/draftsync';

describe('save time limit', () => {
  it('limits table and function calls, not uploads, downloads or AI', () => {
    expect(needsTimeout('https://x.supabase.co/rest/v1/site_config?id=eq.draft')).toBe(true);
    expect(needsTimeout('https://x.supabase.co/rest/v1/rpc/publish_draft')).toBe(true);
    expect(needsTimeout('https://x.supabase.co/storage/v1/object/library/a.jpg')).toBe(false);
    expect(needsTimeout('https://x.supabase.co/functions/v1/ai-write')).toBe(false);
    expect(needsTimeout('')).toBe(false);
    expect(needsTimeout(undefined)).toBe(false);
  });
  it('waits long enough for a big draft on a phone, not for ever', () => {
    expect(REST_TIMEOUT_MS).toBeGreaterThanOrEqual(15000);
    expect(REST_TIMEOUT_MS).toBeLessThanOrEqual(60000);
  });
});

describe('merge-and-ask loop guard', () => {
  it('allows a few clashes, then says stop', () => {
    const g = makeLoopGuard(3, 120000), t = 1_000_000;
    expect([g.hit(t), g.hit(t + 1000), g.hit(t + 2000)]).toEqual([false, false, false]);
    expect(g.hit(t + 3000)).toBe(true);
    expect(g.count).toBe(4);
  });
  it('forgets old clashes, so a calm hour never trips it', () => {
    const g = makeLoopGuard(3, 120000), t = 1_000_000;
    g.hit(t); g.hit(t + 1000); g.hit(t + 2000);
    expect(g.hit(t + 200000)).toBe(false);
    expect(g.count).toBe(1);
  });
  it('a clear (a save that worked) starts again', () => {
    const g = makeLoopGuard(1, 120000), t = 5;
    expect(g.hit(t)).toBe(false); expect(g.hit(t + 1)).toBe(true);
    g.clear();
    expect(g.hit(t + 2)).toBe(false);
  });
  it('the loop message tells the person what to do', () => {
    expect(LOOP_MSG).toMatch(/Close every other studio window/);
    expect(LOOP_MSG).toMatch(/Start fresh from the latest/);
  });
});
