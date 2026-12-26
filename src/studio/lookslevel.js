/* ================= OTHER LOOKS · HOW FAR TO GO =================
   One "Other looks" button (Edit on page) gives three looks for a part with the same words and pictures. The level
   says how far they go: "close" = the ready designs (restyle.js, as Show 3 other designs always did); "surprise" and
   "wild" dress each of them with a Surprise me mood (surprisewow.js wowDress / surprisewild.js wildDress): motion,
   heading styles, card hovers, edges, backgrounds. Colours and fonts are never changed. Pure; tests/lookslevel.test.ts. */
import { restyle } from './restyle';
import { WOW_MOODS, wowDress } from './surprisewow';
import { WILD_MOODS, wildDress } from './surprisewild';

export const LOOK_LEVELS = [['close', 'Close to mine'], ['surprise', 'Surprise'], ['wild', 'Wild']];
export const lookLevel = (v) => (v === 'surprise' || v === 'wild' ? v : 'close');

/** The same seed, the same numbers (so the preview and "Use this look" match). */
export function seededRng(seed) {
  let a = 0; const s = String(seed || 'dorma');
  for (let i = 0; i < s.length; i++) a = (Math.imul(a ^ s.charCodeAt(i), 2654435761) + i) >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Section designs at a level: each gets { dress: { level, mood, seed } } and the mood's name in its label. */
export function atLevel(list, level, rng = Math.random) {
  const lv = lookLevel(level);
  if (lv === 'close') return list;
  const moods = lv === 'wild' ? WILD_MOODS : WOW_MOODS;
  return (list || []).map((o, i) => {
    const md = moods[Math.floor(rng() * moods.length) % moods.length];
    const seed = md.id + '-' + i + '-' + Math.floor(rng() * 1e9);
    return { ...o, label: o.label + ' · ' + md.label, sig: (o.sig || o.label) + '|' + seed, dress: { level: lv, mood: md.id, seed } };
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
