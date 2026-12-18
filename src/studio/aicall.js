/* ================= AI REQUESTS THAT NEVER HANG =================
   Shared by every studio tool that writes many places one request at a time (Fill missing content, Fill everything
   that is missing, Write every service, Check every service's texts → Fill the gaps, Arabic for the whole site,
   Fill the Arabic on a page or pop-up).
   - Every function call has a time limit (FN_TIMEOUT_MS, in store.ts callFunction): the edge function itself gives
     up at about 150 s, so the studio never waits longer than that for one answer.
   - Stop works at once: it cancels the request in flight and any wait (an AbortSignal), and what is already written
     stays.
   - A busy or slow AI is tried again once after a short pause; "too many requests this minute" waits a minute with
     a countdown (twice at most); problems no retry can fix (no key, daily limit, signed out) stop the run.
   Pure apart from timers, so tests/aicall.test.ts can run it with a fake sender. */

/** The longest the studio waits for one function answer (the edge function stops itself at ~150 s). */
export const FN_TIMEOUT_MS = 160000;
export const MINUTE_WAIT_S = 61;
export const RETRY_WAIT_S = 6;

/** Codes no retry can fix: the whole run stops and says why. */
export const FATAL_CODES = ['offline', 'signed_out', 'not_editor', 'day_limit', 'no_key', 'bad_key', 'not_deployed'];
/** Codes worth one more try after a short pause. */
export const RETRY_CODES = ['timeout', 'unreachable', 'gemini_down', 'quota', 'ai_error', 'empty'];

export const STOPPED = Object.freeze({ ok: false, code: 'stopped', message: 'Stopped.' });
export const TIMED_OUT = Object.freeze({ ok: false, code: 'timeout', message: 'The AI took too long to answer (over 2½ minutes).' });

/** @param {any} r */
export const isFatal = (r) => !!r && !r.ok && FATAL_CODES.includes(r.code);
/** @param {any} r */
export const isStopped = (r) => !!r && !r.ok && r.code === 'stopped';

/** What to do after an answer: 'done', 'retry' (short pause) or 'wait-minute'.
 * @param {any} r @param {{tries?:number, minuteWaits?:number, maxRetries?:number, maxMinuteWaits?:number}} [o] */
export function nextStep(r, { tries = 0, minuteWaits = 0, maxRetries = 1, maxMinuteWaits = 2 } = {}) {
  if (!r || r.ok || isStopped(r) || isFatal(r)) return 'done';
  if (r.code === 'minute_limit') return minuteWaits < maxMinuteWaits ? 'wait-minute' : 'done';
  if (RETRY_CODES.includes(r.code)) return tries < maxRetries ? 'retry' : 'done';
  return 'done';
}

/** Waits ms; onTick(secondsLeft) every second. Resolves true when the time is up, false when stopped first.
 * @param {number} ms @param {AbortSignal} [signal] @param {(s:number)=>void} [onTick] @returns {Promise<boolean>} */
export function pause(ms, signal, onTick) {
  return new Promise((ok) => {
    if (signal && signal.aborted) { ok(false); return; }
    const end = Date.now() + ms;
    let tick = null;
    const finish = (v) => { clearTimeout(t); if (tick) clearInterval(tick); if (signal) signal.removeEventListener('abort', stop); ok(v); };
    const stop = () => finish(false);
    const t = setTimeout(() => finish(true), ms);
    if (signal) signal.addEventListener('abort', stop, { once: true });
    if (onTick) { onTick(Math.ceil(ms / 1000)); tick = setInterval(() => onTick(Math.max(0, Math.ceil((end - Date.now()) / 1000))), 1000); }
  });
}

/** One AI request with the retries above.
 * send(body, signal) → the function reply (store.ts callFunction). onWait(line) shows what it is waiting for.
 * @param {(body:any, signal?:AbortSignal)=>Promise<any>} send @param {any} body
 * @param {{signal?:AbortSignal, onWait?:(line:string)=>void, maxRetries?:number, maxMinuteWaits?:number, sleep?:typeof pause}} [o] */
export async function askAi(send, body, { signal, onWait, maxRetries = 1, maxMinuteWaits = 2, sleep = pause } = {}) {
  let tries = 0, minuteWaits = 0;
  for (;;) {
    if (signal && signal.aborted) return STOPPED;
    const r = await send(body, signal);
    if (signal && signal.aborted) return STOPPED;
    const step = nextStep(r, { tries, minuteWaits, maxRetries, maxMinuteWaits });
    if (step === 'done') return r;
    const minute = step === 'wait-minute';
    if (minute) minuteWaits++; else tries++;
    const why = minute ? 'Too many AI requests this minute. Waiting' : (String(r.message || 'The AI did not answer.').replace(/\s*Try again[^.]*\.?\s*$/i, '') + ' Trying again');
    const done = await sleep((minute ? MINUTE_WAIT_S : RETRY_WAIT_S) * 1000, signal, (s) => { if (onWait) onWait(why + ' in ' + s + ' s…'); });
    if (!done) return STOPPED;
  }
}

/** A Stop for one run: stop() cancels the request in flight and any wait. */
export function stopper() {
  const ctl = new AbortController();
  return { signal: ctl.signal, stop: () => ctl.abort(), get stopped() { return ctl.signal.aborted; } };
}
