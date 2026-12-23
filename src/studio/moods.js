/* Mood presets (Design → Whole look → Styles, "Ready-made styles"): one press changes colours, fonts, shapes and motion together. Each mood is a
   ready palette (palettes.js), an English + Arabic font pair, card and button looks, corners, section edges and how
   things move. Pages, sections and items set to Custom keep their own looks; site text is never touched.
   Undo: moodSnapshot() before, restoreMood() after. Pure: no DOM, so tests can import it. */
import { PALETTE, usePalette } from './palettes';

/** Ready moods. Fonts come from the studio's own font lists (data.js OPT.fonts / arabicFonts), all free Google fonts. */
export const MOODS = [
  { id: 'corporate', name: 'Corporate', words: 'Calm and trustworthy: deep blue, clear sans-serif type, neat solid cards, quiet movement.',
    palette: 'dorma-blue', fonts: { display: 'Inter', body: 'Inter', arabic: 'IBM Plex Sans Arabic' }, radius: 4,
    deco: { cardLook: 'solid', cardRound: 'soft', btnLook: 'solid', cardHover: 'lift', headStyle: 'none' },
    edges: { edgeTop: 'none', edgeBottom: 'none' },
    motion: { speed: 1, ease: 'power3', scrollReveal: 'fade', titleReveal: 'fade', transition: 'fade', buttonGlow: 0.15 } },
  { id: 'playful', name: 'Playful', words: 'Friendly and lively: purple and yellow, round type, very round cards that tilt, bouncy movement, wavy section edges.',
    palette: 'purple-yellow', fonts: { display: 'Poppins', body: 'Outfit', arabic: 'Readex Pro' }, radius: 14,
    deco: { cardLook: 'lifted', cardRound: 'pill', btnLook: 'lifted', cardHover: 'tilt', headStyle: 'marker' },
    edges: { edgeTop: 'wave', edgeBottom: 'wave' },
    motion: { speed: 1.1, ease: 'back', scrollReveal: 'rise', titleReveal: 'chars', transition: 'slide', buttonGlow: 0.6 } },
  { id: 'luxury', name: 'Luxury', words: 'Quiet and refined: ink and warm sand, a classic serif for titles, thin outlines, square corners, slow gentle movement.',
    palette: 'sand-ink', fonts: { display: 'Playfair Display', body: 'Manrope', arabic: 'Noto Kufi Arabic' }, radius: 0,
    deco: { cardLook: 'outline', cardRound: 'sharp', btnLook: 'outline', cardHover: 'glow', headStyle: 'none' },
    edges: { edgeTop: 'none', edgeBottom: 'none' },
    motion: { speed: 0.8, ease: 'sine', scrollReveal: 'fade', titleReveal: 'blur', transition: 'fade', buttonGlow: 0.3 } },
  { id: 'print', name: 'Bold print', words: 'Loud like a print shop: printer\'s black with CMYK colours, heavy type, print-style cards and buttons, CMYK edges.',
    palette: 'dorma-cmyk', fonts: { display: 'Unbounded', body: 'Archivo', arabic: 'Cairo' }, radius: 0,
    deco: { cardLook: 'print', cardRound: 'sharp', btnLook: 'print', cardHover: 'border', headStyle: 'cmyk' },
    edges: { edgeTop: 'none', edgeBottom: 'cmyk' },
    motion: { speed: 1.2, ease: 'expo', scrollReveal: 'rise', titleReveal: 'words', transition: 'wipe', buttonGlow: 0.35 } },
  { id: 'minimal', name: 'Minimal', words: 'Clean and simple: greys with one teal colour, light type, open rows without boxes, almost no movement.',
    palette: 'graphite', fonts: { display: 'Manrope', body: 'Inter', arabic: 'Tajawal' }, radius: 6,
    deco: { cardLook: 'line', cardRound: 'soft', btnLook: 'outline', cardHover: 'none', headStyle: 'none' },
    edges: { edgeTop: 'none', edgeBottom: 'none' },
    motion: { speed: 0.9, ease: 'sine', scrollReveal: 'fade', titleReveal: 'fade', transition: 'fade', buttonGlow: 0 } },
  { id: 'tech', name: 'Tech', words: 'Modern and digital: deep sea blue with aqua, geometric type, frosted glass cards and buttons, sharp quick movement, slanted edges.',
    palette: 'ocean', fonts: { display: 'Space Grotesk', body: 'Inter', arabic: 'IBM Plex Sans Arabic' }, radius: 8,
    deco: { cardLook: 'glass', cardRound: 'round', btnLook: 'glass', cardHover: 'shine', headStyle: 'glow' },
    edges: { edgeTop: 'none', edgeBottom: 'slant' },
    motion: { speed: 1.15, ease: 'expo', scrollReveal: 'rise', titleReveal: 'lines', transition: 'zoom', buttonGlow: 0.5 } },
  { id: 'warm', name: 'Warm and bold', words: 'Energetic: near black with a hot orange, strong type, soft shadow cards, curved edges.',
    palette: 'ember', fonts: { display: 'Syne', body: 'Outfit', arabic: 'Alexandria' }, radius: 10,
    deco: { cardLook: 'shadow', cardRound: 'round', btnLook: 'solid', cardHover: 'lift', headStyle: 'gradient' },
    edges: { edgeTop: 'none', edgeBottom: 'curve' },
    motion: { speed: 1.05, ease: 'expo', scrollReveal: 'rise', titleReveal: 'words', transition: 'wipe', buttonGlow: 0.5 } }
];
export const MOOD = Object.fromEntries(MOODS.map(m => [m.id, m]));

/** What a mood changes, as short lines in words for its tile. */
export function moodLines(m) {
  const p = PALETTE[m.palette];
  return [
    ['Colours', p ? p.name + ' palette (dark and light)' : 'As now'],
    ['Fonts', m.fonts.display + (m.fonts.body !== m.fonts.display ? ' titles, ' + m.fonts.body + ' text' : ' everywhere') + ', ' + m.fonts.arabic + ' for Arabic'],
    ['Shapes', 'Cards: ' + m.deco.cardLook + ', corners: ' + m.deco.cardRound + ', buttons: ' + m.deco.btnLook + (m.edges.edgeBottom !== 'none' ? ', ' + m.edges.edgeBottom + ' section edges' : '')],
    ['Motion', (m.motion.speed < 1 ? 'slower' : m.motion.speed > 1 ? 'quicker' : 'normal speed') + ', ' + m.motion.ease + ' easing, cards ' + (m.deco.cardHover === 'none' ? 'stay still' : m.deco.cardHover + ' on hover')]
  ];
}

const o = (t, k) => { if (!t[k] || typeof t[k] !== 'object') t[k] = {}; return t[k]; };
const clone = v => JSON.parse(JSON.stringify(v ?? null));

/** Copies of everything a mood can change, for Undo. */
export function moodSnapshot(cfg) { return { theme: clone(cfg.theme || {}), motion: clone(cfg.motion || {}) }; }
/** Put an Undo snapshot back. */
export function restoreMood(cfg, snap) {
  if (!cfg || !snap) return cfg;
  ['theme', 'motion'].forEach(k => { const t = cfg[k] = cfg[k] || {}; Object.keys(t).forEach(x => delete t[x]); Object.assign(t, clone(snap[k])); });
  return cfg;
}

/** Apply a mood: palette for both modes, fonts (font choices per title kind go back to following them), corners, card
    and button looks, section edges and motion. Returns the snapshot taken before, for Undo. */
export function applyMood(cfg, m) {
  const mood = typeof m === 'string' ? MOOD[m] : m;
  if (!cfg || !mood) return null;
  const snap = moodSnapshot(cfg), T = o(cfg, 'theme'), M = o(cfg, 'motion');
  const p = PALETTE[mood.palette]; if (p) usePalette(T, p);
  T.display = mood.fonts.display; T.body = mood.fonts.body;
  Object.assign(o(T, 'type'), { arabic: mood.fonts.arabic, titleFont: '', headingFont: '', subFont: '', labelFont: '' });
  T.radius = mood.radius;
  Object.assign(o(T, 'sections'), mood.edges);
  Object.assign(o(M, 'deco'), mood.deco);
  Object.assign(M, mood.motion);
  T.mood = mood.id;
  return snap;
}
/** The mood the site follows now, if nothing it sets has been changed since. */
export function moodInUse(cfg) {
  const id = cfg && cfg.theme && cfg.theme.mood, m = MOOD[id]; if (!m) return '';
  const T = cfg.theme, M = cfg.motion || {}, D = M.deco || {};
  const same = T.display === m.fonts.display && T.body === m.fonts.body && Object.entries(m.deco).every(([k, v]) => D[k] === v)
    && Object.entries(m.motion).every(([k, v]) => M[k] === v);
  return same ? id : '';
}
