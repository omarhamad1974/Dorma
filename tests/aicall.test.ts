import { describe, it, expect } from 'vitest';
import { nextStep, askAi, pause, stopper, isFatal, STOPPED } from '../src/studio/aicall';

const noSleep = async (_ms: number, signal?: AbortSignal) => !(signal && signal.aborted);
const sender = (answers: any[]) => { const seen: any[] = []; return { seen, send: async (b: any) => { seen.push(b); return answers.shift(); } }; };

describe('nextStep', () => {
  it('stops on success, Stop and fatal codes', () => {
    expect(nextStep({ ok: true })).toBe('done');
    expect(nextStep(STOPPED)).toBe('done');
    expect(nextStep({ ok: false, code: 'day_limit' })).toBe('done');
    expect(isFatal({ ok: false, code: 'no_key' })).toBe(true);
  });
  it('retries a busy or slow AI once, waits for the minute allowance twice', () => {
    expect(nextStep({ ok: false, code: 'timeout' })).toBe('retry');
    expect(nextStep({ ok: false, code: 'quota' }, { tries: 1 })).toBe('done');
    expect(nextStep({ ok: false, code: 'minute_limit' }, { minuteWaits: 1 })).toBe('wait-minute');
    expect(nextStep({ ok: false, code: 'minute_limit' }, { minuteWaits: 2 })).toBe('done');
    expect(nextStep({ ok: false, code: 'blocked' })).toBe('done');
  });
});

describe('askAi', () => {
  it('tries again after a timeout and returns the good answer', async () => {
    const s = sender([{ ok: false, code: 'timeout', message: 'Slow.' }, { ok: true, items: { a: 1 } }]);
    const lines: string[] = [];
    const sleep = async (_ms: number, _sig?: AbortSignal, tick?: (n: number) => void) => { tick && tick(3); return true; };
    const r = await askAi(s.send, { x: 1 }, { sleep, onWait: (t) => lines.push(t) });
    expect(r.ok).toBe(true);
    expect(s.seen.length).toBe(2);
    expect(lines[0]).toMatch(/Slow\. Trying again in 3 s/);
  });
  it('gives up after one retry with the last answer', async () => {
    const s = sender([{ ok: false, code: 'unreachable' }, { ok: false, code: 'unreachable', message: 'x' }]);
    const r = await askAi(s.send, {}, { sleep: noSleep });
    expect(r).toMatchObject({ ok: false, code: 'unreachable' });
    expect(s.seen.length).toBe(2);
  });
  it('does not retry a fatal answer', async () => {
    const s = sender([{ ok: false, code: 'day_limit' }]);
    expect((await askAi(s.send, {}, { sleep: noSleep })).code).toBe('day_limit');
    expect(s.seen.length).toBe(1);
  });
  it('Stop during a wait answers stopped and sends nothing more', async () => {
    const S = stopper();
    const s = sender([{ ok: false, code: 'minute_limit' }, { ok: true }]);
    const p = askAi(s.send, {}, { signal: S.signal });
    await Promise.resolve(); await Promise.resolve();
    S.stop();
    expect((await p).code).toBe('stopped');
    expect(s.seen.length).toBe(1);
  });
  it('Stop while a request hangs answers stopped', async () => {
    const S = stopper();
    const send = (_b: any, signal?: AbortSignal) => new Promise<any>((ok) => signal!.addEventListener('abort', () => ok(STOPPED)));
    const p = askAi(send, {}, { signal: S.signal });
    S.stop();
    expect((await p).code).toBe('stopped');
  });
});

describe('pause', () => {
  it('ends early when stopped', async () => {
    const S = stopper();
    const p = pause(60000, S.signal);
    S.stop();
    expect(await p).toBe(false);
    expect(await pause(1)).toBe(true);
  });
});
