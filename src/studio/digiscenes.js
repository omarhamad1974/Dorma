/* ================= DIGITAL SCENES · RULES (pure) =================
   Small stories about connected content for the Agency: drawings with the visitor's own words and pictures in them, on the base of the print effects
   (effectbase.js). They show how the work flows, never a link that exists: every scene carries a line that calls it a concept. Drawn by digiscenesite.js.
   Content factory: one idea goes into a machine, is written, photographed and checked, and comes out in the shape of every place it is needed. */
import { clamp01, effectBlank, effectFields } from './effectbase';
import { seg } from './cmykreveal';

const has = (v) => (typeof v === 'string' ? !!v.trim() : !!v && typeof v === 'object' && !!(String(v.en || '').trim() || String(v.ar || '').trim()));

/** The places an idea goes to: [key, name on the site, name in the studio, width ÷ height]. */
export const PIECES = [['web', 'Website', 'Website', 1.5], ['post', 'Post', 'Social media post', .9], ['story', 'Story', 'Story or reel', .57], ['mail', 'Email', 'Email', .95], ['leaflet', 'Leaflet', 'Printed leaflet', .7], ['banner', 'Banner', 'Banner or billboard', 1.9]];
export const FACTORY_STEPS = ['Idea', 'Create', 'Adapt', 'You approve'];
export const CONCEPT_LINE = 'A concept, to show how the work flows. Nothing is posted by itself.';
/** What every scene has at the end of its settings. */
const conceptFields = [['concept', 'toggle', 'Line that calls it a concept', { hint: 'Keep it on as long as no real connection to these places exists.' }], ['note', 'text', 'Words of that line (empty = ready words)', { wide: true, when: (o) => o.concept !== false }]];

export const FACTORY_FIELDS = ({ words, tone }) => [...words,
  ['ideas', 'list', 'Ideas (visitors can try each one)', { itemName: 'idea', title: 'title', hideable: true, max: 4, fields: [['title', 'text', 'The idea in a few words', { wide: true }], ['media', 'media', 'Picture', { wide: true, allowNone: true }]], blank: () => ({ title: 'New idea', media: '' }) }],
  ...PIECES.map(([k, , name]) => [k, 'toggle', name]),
  ['tools', 'select', 'Objects in the machine', { options: [['', 'In their own colours'], ['mono', 'In one colour'], ['none', 'None, only words']], preview: false }],
  ['size', 'select', 'Use it as', { options: [['', 'A part of the page'], ['opening', 'The opening of the page (larger title)']], preview: false }], ['flip', 'toggle', 'Drawing on the other side'],
  ...effectFields('It plays'), ['steps', 'toggle', 'Names of the steps under it'], ...conceptFields, tone];
export const FACTORY_BLANK = () => ({ ideas: [{ title: { en: 'New collection', ar: 'مجموعة جديدة' }, media: '' }, { title: { en: 'Join our event', ar: 'انضم إلى فعاليتنا' }, media: '' }], ...Object.fromEntries(PIECES.map(([k]) => [k, true])), tools: '', size: '', flip: false, ...effectBlank(), seconds: 6, steps: true, concept: true, note: '', tone: '' });

export const ideasOf = (sec) => (Array.isArray(sec && sec.ideas) ? sec.ideas : []).filter((x) => x && !x.hidden && (has(x.title) || x.media)).slice(0, 4);
export const piecesOf = (sec) => PIECES.filter(([k]) => !sec || sec[k] !== false);

/** Where the pieces stand under the machine: rows of three at most, every row as wide as the drawing. All numbers are parts of its width (100). → { height, pieces: [{ key, x, y, w, h }] } */
export const MACHINE = { x: 8, y: 23, w: 84, h: 26 };
export function layPieces(list, { top = MACHINE.y + MACHINE.h + 6, gap = 3, label = 7.5, most = 36 } = {}) {
  const n = list.length, first = n > 3 ? Math.ceil(n / 2) : n, rows = [list.slice(0, first), list.slice(first)].filter((r) => r.length), pieces = []; let y = top;
  rows.forEach((r) => { const sum = r.reduce((a, p) => a + p[3], 0), room = 100 - gap * (r.length - 1), h = Math.min(most, room / sum); let x = (room - h * sum) / 2; r.forEach((p) => { const w = h * p[3]; pieces.push({ key: p[0], x, y, w, h }); x += w + gap; }); y += h + label; });
  return { height: rows.length ? y : top - 3, pieces };
}

/** Size of the words on a piece `room` wide: as designed, or smaller when its longest word would not fit. In hundredths of the drawing's width. */
export const wordSize = (words, room, most) => Math.min(most, room / (.64 * Math.max(1, ...String(words || '').split(/\s+/).map((x) => x.length))));

/** Moment p of the factory with n pieces. idea = { on, up } (up 1 = above the machine, 0 = in it); tools = the three objects, each 0 to 1 while and after it works; busy = the machine runs;
    out = per piece how far it has come (0 = in the machine, 1 = in its place); ok = per piece the tick of approval; step = the name to light up (4 = done). */
export function factoryAt(p, n = 6) {
  const x = clamp01(p), gap = n > 1 ? .3 / (n - 1) : 0;
  return { idea: { on: seg(x, 0, .06), up: 1 - seg(x, .09, .2) }, tools: [0, 1, 2].map((i) => seg(x, .2 + i * .065, .28 + i * .065)), busy: x > .18 && x < .84,
    out: Array.from({ length: n }, (_, i) => seg(x, .42 + i * gap, .57 + i * gap)), ok: Array.from({ length: n }, (_, i) => seg(x, .88 + (i / Math.max(1, n)) * .07, .94 + (i / Math.max(1, n)) * .06)), step: x < .19 ? 0 : x < .42 ? 1 : x < .88 ? 2 : x < 1 ? 3 : 4 };
}
