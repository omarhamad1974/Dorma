/* ================= PRINT EFFECTS · THE SHARED RULES (pure) =================
   Every effect that plays over real content uses these: when it starts, how long it takes, and when the finished content is simply shown.
   The content is always ordinary HTML that is complete underneath: an effect only covers it for a moment. Played by effectsite.js. */

const num = (v, lo, hi, d) => { const n = +v; return v !== '' && v != null && Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
export const clamp01 = (x) => Math.max(0, Math.min(1, +x || 0));

/** The settings every effect has. `starts` = what pressing the button does, in the studio's words. */
export const effectFields = (it = 'It plays') => [
  ['plays', 'select', it, { options: [['', 'When the part comes into view'], ['scroll', 'With the scroll: it follows the finger or wheel'], ['tap', 'When visitors press a button']], preview: false }],
  ['playLabel', 'text', 'Words on that button (empty = “Start”)', { when: (o) => o.plays === 'tap' }],
  ['seconds', 'range', 'How long it takes (seconds; phones never take longer than 4)', { min: 1, max: 8, step: .2, when: (o) => o.plays !== 'scroll' }],
  ['skip', 'toggle', 'A Skip button while it plays', { when: (o) => o.plays !== 'scroll' }], ['replay', 'toggle', 'A Play again button when it is done'],
  ['phones', 'select', 'On phones', { options: [['', 'Plays too'], ['off', 'Show the finished part at once']], preview: false, adv: true }],
];
export const effectBlank = () => ({ plays: '', playLabel: '', seconds: 3.2, skip: true, replay: true, phones: '' });

/** Seconds from start to end. A phone never waits longer than 4. */
export const effectSeconds = (sec, phone = false) => Math.min(num(sec && sec.seconds, 1, 8, 3.2), phone ? 4 : 8);
/** A device that should be spared: little memory, a slow processor, or a visitor who asked to save data. nav = navigator. */
export const isWeak = (nav) => { const n = nav || {}, c = n.connection || {}; return !!c.saveData || (n.deviceMemory > 0 && n.deviceMemory <= 2) || (n.hardwareConcurrency > 0 && n.hardwareConcurrency <= 2); };
/** How this part behaves for this visitor: 'still' (finished at once), 'view', 'scroll' or 'tap'. */
export function effectMode(sec, { reduced = false, weak = false, phone = false, prerender = false } = {}) {
  if (reduced || weak || prerender || (phone && sec && sec.phones === 'off')) return 'still';
  return sec && (sec.plays === 'scroll' || sec.plays === 'tap') ? sec.plays : 'view';
}
/** A soft start and a soft end, steady in between. */
export const easeEffect = (x) => { const p = clamp01(x), a = .12, k = 1 / (1 - a); return p < a ? (k * p * p) / (2 * a) : p > 1 - a ? 1 - (k * (1 - p) * (1 - p)) / (2 * a) : k * (p - a / 2); };
/** How far a part has come while the page scrolls: its edge stays at one height of the screen. top and h = the part, vh = the screen, end = the page can't scroll further. */
export const SCROLL_LINE = .7;
export const scrollAt = (top, h, vh, end = false) => (end && top < vh ? 1 : h > 0 ? clamp01((vh * SCROLL_LINE - top) / h) : 1);
/** Following the scroll only makes sense when there is something left to scroll: a part already past half its way plays by itself. */
export const scrollFits = (top, h, vh) => scrollAt(top, h, vh) < .5;
