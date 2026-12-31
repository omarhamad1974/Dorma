/* ================= MODERN DESIGNS (rules) =================
   One more design for the ordinary sections: bigger type, solid colour, layered pictures. A section keeps all its fields,
   words and buttons; `sec.fresh` only changes how it is drawn ('' = as before, so pages made earlier never change).
   - FRESH: which modern designs each section type has, with their studio names.
   - freshOf(sec): the design in use, or ''.
   - freshColours(theme, sec, skin): the three colours it paints with (site colours, one calm colour, orange, or your own).
   - turnColour(design, n, count): which colour the n-th card takes ('' = a soft panel).
   Drawn by freshsite.js, styles in fresh.css. Tested in tests/fresh.test.ts. No DOM. */
import { contrast } from './palettes';
import { styleColours } from './stylekit';

const hex = (v) => typeof v === 'string' && /^#[\da-f]{6}$/i.test(v);

export const FRESH = {
  hero: [['split', 'Picture in a frame, colour behind it'], ['frame', 'Picture as a rounded stage, giant title']],
  about: [['giant', 'Giant sentence, key words marked in colour']],
  division: [['panel', 'Solid colour panel with big rows']],
  services: [['bold', 'Solid colour, big names']],
  imageText: [['layer', 'Words in a colour box over the picture']],
  features: [['blocks', 'Colour blocks with large icons']],
  cards: [['solid', 'Solid colour cards'], ['icons', 'Large round icons'], ['posters', 'Tall posters, stepped'], ['podium', 'The middle card stands out'], ['tags', 'Price tags']],
  gallery: [['stagger', 'Stepped columns'], ['wall', 'Dark photo wall'], ['lead', 'One huge picture first']],
  steps: [['bignum', 'Giant numbers'], ['stairs', 'Colour stairs'], ['years', 'Giant headings on a line']],
  team: [['tall', 'Tall pictures, name on top']],
  quotes: [['voice', 'Giant words']],
  logoWall: [['tiles', 'White tiles']],
  heroCarousel: [['poster', 'Pictures as a rounded stage, giant title']],
  faq: [['open', 'Giant questions, the open one in solid colour'], ['pads', 'Colour cards']],
  tabs: [['stage', 'Big solid panel'], ['doors', 'Giant names beside the panel']],
  blog: [['front', 'Front page: big pictures, giant headlines']],
  contact: [['desk', 'White form on solid colour']],
  quote: [['desk', 'White form on solid colour']],
  planner: [['ideas', 'Big colour tiles']],
  related: [['next', 'Colour cards with big names']],
  materials: [['samples', 'Large sample sheets']],
  article: [['read', 'Giant heading, colour bars at each part']],
  cta: [['block', 'Colour block'], ['ticket', 'Ticket'], ['line', 'Giant underlined line'], ['burst', 'Sunburst']],
};
/** The list for the studio's Modern design field, one list per section type. */
export const FRESH_OPTIONS = Object.fromEntries(Object.entries(FRESH).map(([k, v]) => [k, [['', 'Off (the ordinary look)'], ...v]]));

/* Services sections have many designs of their own; the modern one is drawn for these three. */
const SERVICE_OK = ['columns', 'cards', 'tiles'];
/* Carousels whose look is the whole picture: a circle beside the words, a 3D object, a walk through a hall. */
const OWN_STAGE = (s) => s.layout === 'side' || !!s.object || s.change === 'walk';
export function freshOf(sec) {
  if (!sec || !sec.fresh || !(FRESH[sec.type] || []).some((x) => x[0] === sec.fresh)) return '';
  if (sec.type === 'services' && !SERVICE_OK.includes(sec.layout || 'columns')) return '';
  if (sec.type === 'materials' && sec.look === '3d') return ''; // the 3D look has its own stage
  if (sec.type === 'heroCarousel' && OWN_STAGE(sec)) return '';
  return sec.fresh;
}

export const FRESH_PAINTS = [['', 'The site’s colours'], ['calm', 'One colour, calm'], ['orange', 'Orange and charcoal'], ['own', 'My own three colours']];

/** The studio's fields for a section type: the design, then its colours (only while a design is on). */
export function freshFields(type) {
  const on = (s) => !!freshOf(s), own = (s) => on(s) && s.freshPaint === 'own', col = (k, l) => [k, 'color', l, { optional: true, placeholder: 'The site’s colours', when: own }];
  return [
    ['fresh', 'select', 'Modern design', { options: FRESH_OPTIONS[type], when: (s) => (type !== 'services' || SERVICE_OK.includes(s.layout || 'columns')) && (type !== 'materials' || s.look !== '3d') && (type !== 'heroCarousel' || !OWN_STAGE(s)), aka: ['new design', 'modern', 'bold design'],
      hint: 'A bolder look for this section: bigger words, solid colour, layered pictures. The words, pictures and buttons stay as they are.' }],
    ['freshPaint', 'select', 'Colours of the modern design', { options: FRESH_PAINTS, when: on }],
    col('freshA', 'First colour'), col('freshB', 'Second colour'), col('freshC', 'Third colour')];
}

/** How different two colours look, 0 to 441. */
const apart = (a, b) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
/** Mixes two colours: 0 = a, 1 = b. */
export function mix(a, b, t) { return '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join(''); }

/** Three colours that look different from each other: [first, second, third]. */
export function freshColours(theme, sec, skin = '') {
  const t = theme || {}, L = t.light && typeof t.light === 'object' ? t.light : {}, S = t.sections || {};
  const one = hex(L.accent) ? L.accent : hex(t.accent) ? t.accent : '#0072bc';
  const pick = (sec && sec.freshPaint) || '';
  if (pick === 'orange') return ['#f26b21', '#3a3a3c', '#ffcb08'];
  if (pick === 'calm') return contrast(one, '#ffffff') > 1.8 ? [one, mix(one, '#0b1630', 0.45), mix(one, '#ffffff', 0.72)] : [one, mix(one, '#0b1630', 0.25), mix(one, '#0b1630', 0.8)];
  const st = skin ? styleColours(t, skin) : null;
  const list = [
    ...(pick === 'own' ? [sec.freshA, sec.freshB, sec.freshC] : []),
    ...(st ? [st.pop, st.deep, st.ground, st.extra] : []),
    t.accent, L.accent, ...(Array.isArray(t.swatches) ? t.swatches.map((x) => x && x.hex) : []), S.bg,
  ].filter(hex).map((c) => c.toLowerCase());
  const out = [];
  list.forEach((c) => { if (out.length < 3 && out.every((o) => apart(o, c) > 70)) out.push(c); });
  if (!out.length) out.push(one);
  while (out.length < 3) out.push(mix(out[0], contrast(out[0], '#ffffff') > 3 ? '#ffffff' : '#0b1630', out.length === 1 ? 0.55 : 0.3));
  return out;
}

/** Which of the three colours a card takes (0, 1, 2), or -1 for a soft panel. */
export function turnColour(design, n, count = 0) {
  if (design === 'blocks') return n % 2 ? -1 : (n / 2) % 3;
  if (design === 'podium') return n === Math.floor((count - 1) / 2) ? 0 : -1;
  if (design === 'open') return -1;
  if (design === 'icons' || design === 'posters' || design === 'bignum' || design === 'years') return -1;
  return n % 3;
}
