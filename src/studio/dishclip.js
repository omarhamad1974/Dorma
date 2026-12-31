/* Dish of the Day: the owner's own notification sounds, the pure part (tests/dishclip.test.ts).
   A clip in any format the browser reads becomes a small mono WAV: silence cut from both ends, volume evened out.
   WAV plays everywhere, whatever phone recorded it. Kept in dish_sounds (0033). */
/** The kinds of notification that can have their own sound; 'any' stands in for the ones without. A task can have one too (key = its id). */
export const MOMENTS = ['any', 'urgent', 'help', 'mine', 'serve'];
export const CLIP_SECS = 5, CLIP_RATE = 22050, CLIP_FILE = 10 * 1048576;

const KINDS = [
  ['urgent', (n) => n.task.priority === 2],
  ['help', (n) => n.type === 'status' && n.text === 'help'],
  ['mine', (n) => n.mine && (n.type === 'add' || n.type === 'pass')],
  ['serve', (n) => n.type === 'status' && n.text === 'served'],
];
/** The one sound for a batch of news: the task's own, then its kind's, then the general one, then the built-in. `has(key)` = was one uploaded? */
export function newsSound(list, has) {
  const own = list.find((n) => n.task.id && has(n.task.id)); if (own) return own.task.id;
  const kind = KINDS.find(([k, is]) => has(k) && list.some(is)); if (kind) return kind[0];
  return has('any') ? 'any' : list.some(KINDS[1][1]) ? 'help' : list.some(KINDS[3][1]) ? 'serve' : 'note';
}

/** Several channels → one, without the silence before and after, loud enough. null = nothing to hear.
    quiet: what counts as silence, as a part of the loudest moment; pad: seconds kept around the sound. */
export function tidyClip(channels, rate, { quiet: q = .04, pad: keep = .05 } = {}) {
  const len = channels[0]?.length || 0, one = new Float32Array(len); let peak = 0;
  for (let i = 0; i < len; i++) { let s = 0; for (const c of channels) s += c[i]; one[i] = s / channels.length; peak = Math.max(peak, Math.abs(one[i])); }
  if (peak < .005) return null;
  const quiet = peak * q, pad = Math.round(rate * keep); let a = 0, b = len - 1;
  while (a < b && Math.abs(one[a]) < quiet) a++;
  while (b > a && Math.abs(one[b]) < quiet) b--;
  const out = one.slice(Math.max(0, a - pad), Math.min(len, b + pad)), up = Math.min(12, .85 / peak);
  return out.map((v) => v * up);
}
/** Samples → the bytes of a 16-bit mono WAV file. */
export function wavFile(samples, rate) {
  const n = samples.length, bytes = new Uint8Array(44 + n * 2), v = new DataView(bytes.buffer);
  const word = (at, s) => { for (let i = 0; i < s.length; i++) bytes[at + i] = s.charCodeAt(i); };
  word(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); word(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); word(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), true);
  return bytes;
}
/** The same as a data address. */
export function wavData(samples, rate) {
  const bytes = wavFile(samples, rate); let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return 'data:audio/wav;base64,' + btoa(s);
}
export function wavBytes(data) { const s = atob(data.slice(data.indexOf(',') + 1)), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b.buffer; }
