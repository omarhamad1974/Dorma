/* ================= PRINT THE WEBPAGE · RULES (pure) =================
   A printer above a part of the page prints it: the paper comes down with a curved end, the printed line follows it, and behind the line stands the
   real heading, picture, words and button. Everything is worked out from one number p (0 = nothing printed, 1 = finished), so the paper, the ink and the
   cut-out of the content can never drift apart, and any moment can be drawn. Heights on the page never change. Drawn by printrevealsite.js. */
import { clamp01, effectBlank, effectFields } from './effectbase';

export const PAPERS = [['matte', 'Matte paper'], ['gloss', 'Glossy paper'], ['canvas', 'Canvas'], ['banner', 'Banner, with metal eyelets']];
export const SPEEDS = { calm: .55, '': 1, fast: 1.8 };

const on = (o) => o.printer !== false;
export const PRINT_REVEAL_FIELDS = ({ words, pic, tone }) => [...words, pic,
  ['size', 'select', 'Use it as', { options: [['', 'A part of the page'], ['opening', 'The opening of the page (fills the screen, larger title)']], preview: false }],
  ['layout', 'select', 'Place of the picture', { options: [['', 'Beside the words (computers)'], ['top', 'Above the words'], ['below', 'Below the words']], preview: false }], ['flip', 'toggle', 'Picture on the other side', { when: (o) => !o.layout }],
  ...effectFields('It prints'),
  ['printer', 'toggle', 'Show the printer above the paper'], ['speed', 'select', 'The print head moves', { options: [['calm', 'Calmly'], ['', 'Normally'], ['fast', 'Fast']], preview: false, when: on }],
  ['stepped', 'toggle', 'The paper moves in small steps, as in a real printer', { adv: true }],
  ['curve', 'range', 'Curve of the paper’s end (0 = straight)', { min: 0, max: 100, step: 5 }], ['paperLook', 'select', 'Material', { options: PAPERS, preview: false }],
  ['ink', 'select', 'Colours of the wet ink line', { options: [['', 'Printing inks: cyan, magenta, yellow, black'], ['site', "The site's bright colour"], ['none', 'No ink line']], preview: false }], tone];
export const PRINT_REVEAL_BLANK = () => ({ size: '', layout: '', flip: false, ...effectBlank(), printer: true, speed: '', stepped: true, curve: 45, paperLook: 'matte', ink: '', tone: '' });

/** How many times the print head crosses the paper. */
export const passesOf = (sec, seconds) => Math.max(4, Math.round((seconds || 3.2) * 3.4 * (SPEEDS[(sec && sec.speed) || ''] || 1)));
const soft = (f) => f * f * (3 - 2 * f), r1 = (n) => Math.round(n * 10) / 10;
/** The deepest point of the curved end, in pixels: never more than a tenth of the width. */
export const curveOf = (sec, w) => Math.round((Math.max(0, Math.min(100, +(sec && sec.curve) || 0)) / 100) * Math.min(64, w * .1));

/** The picture at moment p, for a sheet of w × h pixels:
    line = how far down it is printed, end = where the paper ends at its sides, dip = how much lower its middle hangs, head = the print head from 0 (left) to 1 (right). */
export function printAt(p, { w = 0, h = 0, dip = 0, passes = 10, stepped = true } = {}) {
  const x = clamp01(p); if (!(h > 0) || x >= 1) return { p: 1, line: h, end: h, dip: 0, head: .5, w, h };
  const q = x * passes, i = Math.floor(q), f = q - i, done = stepped ? (i + soft(clamp01((f - .35) / .65))) / passes : x, lead = Math.min(64, h * .14);
  const line = done * h, left = h - line; // the blank paper ahead of the ink gets shorter at the start and at the end
  const end = Math.min(h, line + lead * Math.min(1, x * 14)); return { p: x, line, end, dip: Math.min(dip, end, left), head: i % 2 ? 1 - soft(f) : soft(f), w, h };
}
const STEPS = 16;
/** The paper's end from left to right, as polygon points. */
const endPoints = (m) => Array.from({ length: STEPS + 1 }, (_, i) => { const t = i / STEPS; return [r1(t * m.w), r1(m.end + m.dip * 4 * t * (1 - t))]; });
const poly = (pts) => `polygon(${pts.map(([x, y]) => x + 'px ' + y + 'px').join(',')})`;
/** What shows of the content: from the top down to the paper's end. */
export const sheetClip = (m) => poly([[0, 0], [m.w, 0], ...endPoints(m).reverse()]);
/** The blank paper that still covers the content: from the printed line to the paper's end. */
export const coverClip = (m) => { const y = r1(Math.min(m.line, m.end)); return poly([[0, y], [m.w, y], ...endPoints(m).reverse()]); };
