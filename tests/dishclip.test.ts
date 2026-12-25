import { describe, it, expect } from 'vitest';
import { newsSound, tidyClip, wavData, wavBytes, CLIP_SECS, CLIP_RATE } from '../src/studio/dishclip';

describe('dish sounds', () => {
  it('plays one sound for a batch of news: the task, then the kind, then the general one', () => {
    const task = { id: 't1', priority: 0 }, add = { type: 'add', mine: true, text: 'x', task }, served = { type: 'status', text: 'served', task }, help = { type: 'status', text: 'help', task }, say = { type: 'say', text: 'help', mine: true, task };
    const list = [say, served, add, help], has = (...k: string[]) => (x: string) => k.includes(x);
    expect(newsSound(list, has('t1', 'any', 'help'))).toBe('t1');
    expect(newsSound(list, has('any', 'help', 'mine'))).toBe('help');
    expect(newsSound([say, served, add], has('any', 'serve', 'mine'))).toBe('mine');
    expect(newsSound([say, { ...add, mine: false }], has('any', 'mine'))).toBe('any');
    expect(newsSound([{ ...say, task: { id: 't2', priority: 2 } }], has('any', 'urgent'))).toBe('urgent');
    expect(newsSound(list, has())).toBe('help'); expect(newsSound([say], has())).toBe('note');
    expect(newsSound([{ type: 'file', task: { id: '' } }], has(''))).toBe('note');
  });
  it('cuts silence, evens the volume, refuses an empty clip', () => {
    const c = new Float32Array(3000); for (let i = 1000; i < 2000; i++) c[i] = i % 2 ? .1 : -.1;
    const out = tidyClip([c, c], 1000)!;
    expect(out.length).toBeGreaterThan(1000); expect(out.length).toBeLessThan(1120);
    expect(Math.max(...out)).toBeCloseTo(.85, 2);
    expect(tidyClip([new Float32Array(500)], 1000)).toBeNull();
  });
  it('makes a WAV that fits its place in the database at the longest length', () => {
    const d = wavData(new Float32Array(CLIP_SECS * CLIP_RATE), CLIP_RATE);
    expect(d).toMatch(/^data:audio\/wav;base64,[A-Za-z0-9+/=]+$/); expect(d.length).toBeLessThanOrEqual(320000);
    expect(new DataView(wavBytes(d)).getUint32(24, true)).toBe(CLIP_RATE);
  });
});
