/* ================= BINDING · RULES (pure) =================
   Loose sheets become a booklet. Only the two ways Dorma binds: stapled (sheets and cover are stapled on the fold, then folded) and glued (single leaves,
   glue on the spine, then the cover). Everything comes from one number p, so any moment can be drawn. Drawn by effectart.js in flat layers, no 3D library. */
import { clamp01, effectBlank, effectFields } from './effectbase';
import { seg } from './cmykreveal';

export const BINDINGS = [['stapled', 'Stapled on the fold'], ['glued', 'Glued spine (perfect binding)']];
export const BIND_STEPS = { stapled: ['Sheets', 'Cover', 'Staples', 'Fold', 'Open'], glued: ['Sheets', 'Glue', 'Cover', 'Open'] };
export const LEAVES = 5;
export const BIND_FIELDS = ({ words, tone }) => [...words, ['method', 'select', 'Binding', { options: BINDINGS, preview: false }],
  ['media', 'media', 'Picture on the cover', { wide: true, allowNone: true }], ['coverTitle', 'text', 'Words on the cover (empty = none)', { wide: true }],
  ['left', 'media', 'Left page inside (empty = lines of text)', { wide: true, allowNone: true }], ['right', 'media', 'Right page inside (empty = lines of text)', { wide: true, allowNone: true }],
  ['shape', 'select', 'Shape of the page', { options: [['', 'Upright'], ['square', 'Square'], ['wide', 'Wide']], preview: false }], ['flip', 'toggle', 'Booklet on the other side'],
  ...effectFields('It plays'), ['steps', 'toggle', 'Names of the steps under it'], ['coverTone', 'select', 'Colour of the cover', { options: [['', "The site's bright colour"], ['deep', 'Dark'], ['paper', 'White']], preview: false }], tone];
export const BIND_BLANK = () => ({ method: 'stapled', media: '', coverTitle: '', left: '', right: '', shape: '', flip: false, ...effectBlank(), seconds: 6, steps: true, coverTone: '', tone: '' });

const FROM = [[-1, -.5, -14], [1, -.35, 11], [-.8, .5, 9], [.9, .45, -12], [0, -.9, 6], [-.6, -.8, -8]];
/** Moment p. leaves: x, y (parts of a page) and r (degrees) off their place, on = showing; cover the same; front = the cover's front turned open, turn = the first leaves turned with it,
    back = the back halves folded behind (stapled); spine = where the fold stands (0 = middle, -1 = the closed booklet stands in the middle); staple, glue = 0 to 1; step = the name to light up. */
export function bindAt(p, method = 'stapled') {
  const x = clamp01(p), glued = method === 'glued', loose = (i, a, b) => { const t = seg(x, a, b), f = FROM[i % FROM.length]; return { x: f[0] * (1 - t), y: f[1] * (1 - t), r: f[2] * (1 - t), on: clamp01((x - a) / (b - a) * 2.5) }; };
  const leaves = Array.from({ length: LEAVES }, (_, i) => loose(i, i * .045, i * .045 + .13)), open = seg(x, .78, .95), turn = seg(x, .84, 1);
  if (glued) return { leaves, cover: { x: 0, y: 0, r: 0, on: seg(x, .5, .54) }, glue: seg(x, .34, .47), staple: 0, back: 1, front: open + (1 - seg(x, .54, .7)) * (x < .74 ? 1 : 0), turn, spine: -1 + open, step: x < .33 ? 0 : x < .5 ? 1 : x < .77 ? 2 : x < 1 ? 3 : 4 };
  const back = seg(x, .56, .74); return { leaves, cover: loose(4, .27, .4), glue: 0, staple: seg(x, .42, .52), back, front: open, turn, spine: -back + open, step: x < .27 ? 0 : x < .41 ? 1 : x < .55 ? 2 : x < .77 ? 3 : x < 1 ? 4 : 5 };
}
