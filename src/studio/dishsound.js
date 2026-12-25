/* Dish of the Day: tiny sounds made in the browser (Web Audio), so there are no sound files to load or license.
   Off and on per person, kept in this browser. Nothing plays before the first tap (browsers don't allow it). */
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
export function play(name) {
  if (!soundOn() || !SOUNDS[name]) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') { if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; void ctx.resume(); }
    const t = ctx.currentTime + .01;
    SOUNDS[name].forEach(([f, at, len, loud, shape, to]) => {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = shape;
      o.frequency.setValueAtTime(f, t + at); if (to) o.frequency.exponentialRampToValueAtTime(to, t + at + len);
      g.gain.setValueAtTime(0, t + at); g.gain.linearRampToValueAtTime(loud, t + at + .008); g.gain.exponentialRampToValueAtTime(.0001, t + at + len);
      o.connect(g).connect(ctx.destination); o.start(t + at); o.stop(t + at + len + .02);
    });
  } catch { /* no sound on this device */ }
}
