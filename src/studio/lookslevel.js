/* ================= DA VINCI · HOW FAR TO GO =================
   The Da Vinci button on the page gives three designs for a part with the same words and pictures (designsAt in
   magicstyles.js). The level says how far they go: "close" = as they are; "fresh" and "wild" dress the ordinary ones
   with a mood (surprisewow.js wowDress / surprisewild.js wildDress): motion,
   heading styles, card hovers, edges, backgrounds. Colours and fonts are never changed. Pure; tests/lookslevel.test.ts. */
import { restyle } from './restyle';
import { WOW_MOODS, wowDress } from './surprisewow';
import { WILD_MOODS, wildDress } from './surprisewild';

export const LOOK_LEVELS = [['close', 'Close to mine'], ['fresh', 'Fresh'], ['wild', 'Wild']];
export const lookLevel = (v) => (v === 'surprise' ? 'fresh' : v === 'fresh' || v === 'wild' ? v : 'close');

/** The same seed, the same numbers (so the preview and "Use this look" match). */
export function seededRng(seed) {
  let a = 0; const s = String(seed || 'dorma');
  for (let i = 0; i < s.length; i++) a = (Math.imul(a ^ s.charCodeAt(i), 2654435761) + i) >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Section designs at a level: each gets { dress: { level, mood, seed } } and the mood's name in its label. */
/** fine(design): false for a dress like one with a thumbs down (taste.js): another mood is tried. */
export function atLevel(list, level, rng = Math.random, fine = null) {
  const lv = lookLevel(level);
  if (lv === 'close') return list;
  const moods = lv === 'wild' ? WILD_MOODS : WOW_MOODS;
  return (list || []).map((o, i) => {
    let made = null;
    for (let t = 0; t < (fine ? 8 : 1) && !(made && fine(made)); t++) {
      const md = moods[Math.floor(rng() * moods.length) % moods.length];
      const seed = md.id + '-' + i + '-' + Math.floor(rng() * 1e9);
      made = { ...o, label: o.label + ' · ' + md.label, sig: (o.sig || o.label) + '|' + seed, dress: { level: lv, mood: md.id, seed } };
    }
    return made;
  });
}

// The section with a design (and its level dressing) applied: a new object, the saved one untouched.
/** @param {any} sec @param {any} o @returns {any} */
export function restyleAt(sec, o) {
  if (o && typeof o.make === 'function') return o.make(); // a design that builds its own section (magicstyles.js)
  const x = restyle(sec, o.type, o.look);
  const d = o && o.dress;
  if (!d) return x;
  const wild = d.level === 'wild';
  const md = (wild ? WILD_MOODS : WOW_MOODS).find((m) => m.id === d.mood) || (wild ? WILD_MOODS[0] : WOW_MOODS[0]);
  (wild ? wildDress : wowDress)(x, md, seededRng(d.seed), { pics: true, edges: true });
  return x;
}
