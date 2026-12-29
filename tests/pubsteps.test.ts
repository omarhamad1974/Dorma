import { describe, it, expect } from 'vitest';
import { pubState, pubLine, SLOW_MS } from '../src/studio/pubsteps.js';

const at = Date.parse('2026-12-29T10:00:00Z');
const iso = (ms: number) => new Date(ms).toISOString();
const run = (conclusion: string, t: number) => ({ status: 'completed', conclusion, created_at: iso(t) });

describe('publish steps', () => {
  it('is live once the site carries this Publish', () => expect(pubState({ at, stamp: { updated_at: iso(at) }, run: null, now: at })).toBe('live'));
  it('waits while the site shows an older Publish', () => expect(pubState({ at, stamp: { updated_at: iso(at - 60000) }, run: null, now: at + 1000 })).toBe('building'));
  it('reports a failed build of this Publish only', () => {
    expect(pubState({ at, stamp: null, run: run('failure', at + 5000), now: at + 60000 })).toBe('failed');
    expect(pubState({ at, stamp: null, run: run('failure', at - 3600000), now: at + 60000 })).toBe('building');
  });
  it('says when it takes too long', () => expect(pubState({ at, stamp: null, run: null, now: at + SLOW_MS + 1 })).toBe('slow'));
  it('words the steps', () => expect(pubLine('live')).toContain('✓ Live'));
});
