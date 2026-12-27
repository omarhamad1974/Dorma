/* ================= CMYK REVEAL · RULES (pure) =================
   A picture goes on in four inks, one after the other, and ends as itself. The four plates are made in the browser from the picture (effectart.js): an
   illustration of how colour printing works, not a press proof. Drawn by effectart.js from one number p. */
import { clamp01, effectBlank, effectFields } from './effectbase';

export const INKS = [['c', 'Cyan', '#00a4e4'], ['m', 'Magenta', '#ed0677'], ['y', 'Yellow', '#ffd400'], ['k', 'Black', '#1b1c20']];
export const CMYK_FIELDS = ({ words, tone }) => [...words, ['media', 'media', 'Picture that is printed', { wide: true, allowNone: true, hint: 'A photo with strong colours shows it best. A video shows at once, without the inks.' }],
  ['size', 'select', 'Use it as', { options: [['', 'A part of the page'], ['opening', 'The opening of the page (larger title)']], preview: false }], ['flip', 'toggle', 'Picture on the other side'],
  ...effectFields('The inks go on'),
  ['arrive', 'select', 'How each ink arrives', { options: [['', 'A roller spreads it'], ['slide', 'As a clear sheet that slides in']], preview: false }],
  ['drift', 'range', 'How far apart the inks are before they line up (0 = none)', { min: 0, max: 100, step: 5 }],
  ['steps', 'toggle', 'Names of the inks under the picture'], ['note', 'text', 'Small line under it (empty = none)', { wide: true, adv: true }], tone];
export const CMYK_BLANK = () => ({ media: '', size: '', flip: false, ...effectBlank(), seconds: 5, arrive: '', drift: 40, steps: true, note: '', tone: '' });

export const seg = (p, a, b) => { const t = clamp01((p - a) / (b - a)); return t * t * (3 - 2 * t); };
const AT = [[0, .24], [.2, .44], [.4, .64], [.58, .8]]; // when each ink goes on
const OFF = [[-1, -.5], [.9, -.7], [-.4, 1], [.5, .4]];
/** Moment p. inks: on = how much of it is there (0 to 1), x and y = how far it is off its place (parts of `far` pixels); full = the finished picture over them; step = the ink going on (4 = done). */
export function cmykAt(p, { far = 0 } = {}) {
  const x = clamp01(p), off = 1 - seg(x, .8, .9);
  return { inks: AT.map(([a, b], i) => ({ on: seg(x, a, b), x: OFF[i][0] * far * off, y: OFF[i][1] * far * off })), full: seg(x, .9, 1), step: AT.reduce((n, [a], i) => (x > a ? i : n), 0) + (x >= .8 ? 1 : 0) };
}
/** Pixels the inks are apart on a picture w wide. */
export const driftOf = (sec, w) => (Math.max(0, Math.min(100, +(sec && sec.drift) || 0)) / 100) * Math.min(16, w * .03);
