/* Dish of the Day: tiny sounds made in the browser (Web Audio), so there are no sound files to load or license.
   Off and on per person, kept in this browser. Nothing plays before the first tap (browsers don't allow it). */
import { CLIP_RATE, CLIP_SECS, tidyClip, wavData, wavBytes } from './dishclip';
const KEY = 'dorma.dishSound';
export const soundOn = () => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } };
export const setSound = (on) => { try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* storage blocked */ } };
let ctx = null;
/* [frequency, when, how long, loudness, shape, frequency at the end] */
const SOUNDS = {
  tap: [[520, 0, .05, .05, 'sine', 420]],
  drop: [[300, 0, .11, .14, 'sine', 130], [900, .01, .04, .03, 'triangle', 700]],                  // food lands on a plate
  pass: [[330, 0, .16, .07, 'sine', 760]],                                                           // whoosh to another plate
  serve: [[1318, 0, .9, .1, 'sine'], [2637, 0, .6, .035, 'sine'], [1976, .11, .9, .06, 'sine']],     // the kitchen bell
  note: [[660, 0, .09, .06, 'triangle'], [880, .07, .12, .06, 'triangle']],
  help: [[440, 0, .14, .08, 'triangle'], [350, .15, .2, .08, 'triangle']],
};
SOUNDS.any = SOUNDS.urgent = SOUNDS.mine = SOUNDS.note; // until the owner gives them their own
/* the owner's own clips (dish_sounds): key → its row; the sound itself is fetched the first time it is needed */
let OWN = {}, fetchClip = async () => '';
export const hasOwn = (key) => !!key && !!OWN[key];
export function ownSounds(list, get) { const old = OWN; OWN = {}; fetchClip = get; list.forEach((x) => { const o = old[x.moment]; OWN[x.moment] = o && o.at === x.updated_at ? o : { at: x.updated_at, buf: null }; }); }
async function playOwn(key) {
  const o = OWN[key]; if (!o.buf) { const a = await fetchClip(key); if (!a) return; o.buf = await ctx.decodeAudioData(wavBytes(a)); }
  const s = ctx.createBufferSource(); s.buffer = o.buf; s.connect(ctx.destination); s.start();
}
/** A chosen file → a small WAV. Throws 'long', 'empty' or whatever the browser says when it can't read it. */
export async function readClip(file) {
  const off = new OfflineAudioContext(1, 1, CLIP_RATE), b = await off.decodeAudioData(await file.arrayBuffer()); // read at the small rate already
  if (b.duration > 60) throw new Error('long');
  const s = tidyClip(Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i)), b.sampleRate);
  if (!s) throw new Error('empty'); if (s.length > CLIP_SECS * b.sampleRate) throw new Error('long');
  return wavData(s, b.sampleRate);
}
/** A built-in sound, or the owner's own for that key. `always` = the Listen button, also with sounds off. */
export function play(name, always) {
  if (!always && !soundOn() || !SOUNDS[name] && !OWN[name]) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') { if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; void ctx.resume(); }
    if (OWN[name]) { void playOwn(name).catch(() => { /* this one can't be read */ }); return; }
    const t = ctx.currentTime + .01;
    SOUNDS[name].forEach(([f, at, len, loud, shape, to]) => {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = shape;
      o.frequency.setValueAtTime(f, t + at); if (to) o.frequency.exponentialRampToValueAtTime(to, t + at + len);
      g.gain.setValueAtTime(0, t + at); g.gain.linearRampToValueAtTime(loud, t + at + .008); g.gain.exponentialRampToValueAtTime(.0001, t + at + len);
      o.connect(g).connect(ctx.destination); o.start(t + at); o.stop(t + at + len + .02);
    });
  } catch { /* no sound on this device */ }
}
