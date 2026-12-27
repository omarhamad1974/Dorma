/* ================= AI TEXT LENGTHS (pure) =================
   Writing help → AI writer → "Lengths and style": how many words the AI writes for the texts every service and every
   carousel slide has, in English and in Arabic separately. Kept in cfg.ai.lengths:
     { brief:{en:[25,40],ar:[25,40]}, desc:{en:[100,150],ar:[100,150]}, slideTitle:{en,ar}, slideText:{en,ar} }
   Older saves kept the service ranges as cfg.ai.svcWrite.brief / .desc (one range for both languages): they are read
   from there until the editor changes a length here.
   boxWords(cfg, obj, key) says which range a text box follows (a service's short or detailed description, a hero
   carousel slide's title or short paragraph), so every AI writer (the AI window, Fill missing, Missing texts, the
   Arabic translations and the service writers) asks for the same lengths. */
import { isServiceCat } from './libcats.js';

/** The texts that have a set length, in the order they are shown. */
export const LENGTH_PARTS = [
  { id: 'brief', label: 'Service short description', hint: 'On its cards, pop-up and page banner.', def: [25, 40] },
  { id: 'desc', label: 'Service detailed description', hint: 'Its pop-up, "Opens right here" panels and pages made from it.', def: [100, 150] },
  { id: 'slideTitle', label: 'Carousel slide title', hint: 'The big title on each hero carousel slide.', def: [3, 8] },
  { id: 'slideText', label: 'Carousel slide short paragraph', hint: 'The line under a slide\'s title.', def: [12, 25] },
  /* articles are written in English and then translated, so they have one range (enOnly) */
  { id: 'artShort', label: 'Short article', hint: 'News and articles → Create an article with AI.', def: [120, 180], max: 1500, enOnly: true },
  { id: 'artMedium', label: 'Medium article', hint: 'About the length of the articles on the site.', def: [280, 380], max: 1500, enOnly: true },
  { id: 'artLong', label: 'Long article', hint: 'For a full guide.', def: [500, 700], max: 1500, enOnly: true },
];
export const WORDS_MIN = 1, WORDS_MAX = 400;
/** The most words a text may be set to. */
export const wordsMax = (part) => (LENGTH_PARTS.find((p) => p.id === part) || {}).max || WORDS_MAX;

const okRange = (r, max = WORDS_MAX) => Array.isArray(r) && r.length === 2 && r.every((n) => Number.isFinite(+n) && +n >= WORDS_MIN && +n <= max) && +r[0] <= +r[1];

/** A tidy [fewest, most] range: whole numbers within limits, fewest never above most. Falls back to `def`. */
export function cleanRange(r, def, max = WORDS_MAX) {
  if (!Array.isArray(r)) return def.slice();
  let lo = Math.round(+r[0]), hi = Math.round(+r[1]);
  if (!Number.isFinite(lo)) lo = def[0];
  if (!Number.isFinite(hi)) hi = def[1];
  lo = Math.max(WORDS_MIN, Math.min(max, lo)); hi = Math.max(WORDS_MIN, Math.min(max, hi));
  return lo <= hi ? [lo, hi] : [lo, lo];
}

/** Every length, filled in: cfg.ai.lengths, else the older cfg.ai.svcWrite ranges, else the defaults.
 * @returns {Record<string, { en: number[], ar: number[] }>} */
export function textLengths(ai) {
  const a = ai && typeof ai === 'object' ? ai : {}, L = a.lengths && typeof a.lengths === 'object' ? a.lengths : {}, old = a.svcWrite || {};
  /** @type {Record<string, { en: number[], ar: number[] }>} */
  const out = {};
  LENGTH_PARTS.forEach((p) => {
    const own = L[p.id] && typeof L[p.id] === 'object' ? L[p.id] : {};
    const base = okRange(old[p.id]) ? old[p.id].map(Number) : p.def; // brief / desc from older saves
    const en = okRange(own.en, p.max) ? own.en.map(Number) : base;
    out[p.id] = { en: en.slice(), ar: okRange(own.ar, p.max) ? own.ar.map(Number) : en.slice() };
  });
  return out;
}

/** Sets one range (part, 'en' | 'ar', [lo, hi]) and returns the stored cfg.ai.lengths. Fills the other parts so the record is whole. */
export function setLength(ai, part, lang, range) {
  const all = textLengths(ai), p = LENGTH_PARTS.find((x) => x.id === part);
  if (!p || (lang !== 'en' && lang !== 'ar')) return ai.lengths;
  all[part][lang] = cleanRange(range, all[part][lang], p.max);
  ai.lengths = all;
  return all;
}

/** "25–40" */
export const rangeText = (r) => (Array.isArray(r) ? r[0] === r[1] ? String(r[0]) : r[0] + '–' + r[1] : '');

/** One line for a part: "English 25–40 words · Arabic 20–35 words" (one range when both are the same). */
export function lengthLine(lens, part) {
  const x = lens && lens[part]; if (!x) return '';
  return rangeText(x.en) === rangeText(x.ar) ? rangeText(x.en) + ' words' : 'English ' + rangeText(x.en) + ' · Arabic ' + rangeText(x.ar) + ' words';
}

/* ---------- which box follows which length ---------- */
const SLIDE_KEYS = { title: 'slideTitle', lede: 'slideText' };
const SVC_KEYS = { text: 'brief', desc: 'desc' };

/** The sections of every page, pop-up and saved section (and the sections inside tabs and similar). */
function* allSections(cfg) {
  const seen = new Set();
  function* walk(list) {
    for (const s of Array.isArray(list) ? list : []) {
      if (!s || typeof s !== 'object' || seen.has(s)) continue;
      seen.add(s); yield s;
      if (Array.isArray(s.sections)) yield* walk(s.sections);
    }
  }
  for (const p of cfg.pages || []) yield* walk(p && p.sections);
  for (const m of cfg.modals || []) yield* walk(m && m.sections);
  for (const b of cfg.blocks || []) if (b && b.section) yield* walk([b.section]);
}

/** True when obj is a slide of a hero carousel (Pages → a Hero carousel section → Slides). */
export function isCarouselSlide(cfg, obj) {
  if (!cfg || !obj || typeof obj !== 'object') return false;
  for (const s of allSections(cfg)) if (s.type === 'heroCarousel' && Array.isArray(s.slides) && s.slides.includes(obj)) return true;
  return false;
}

const inTree = (cfg, c) => !!(c && c.id && isServiceCat(cfg, c.id));

/** Which length a box follows: 'brief' | 'desc' | 'slideTitle' | 'slideText', or ''. */
export function lengthPartOf(cfg, obj, key, isService = inTree) {
  if (!cfg || !obj || typeof obj !== 'object') return '';
  if (SLIDE_KEYS[key] && isCarouselSlide(cfg, obj)) return SLIDE_KEYS[key];
  if (SVC_KEYS[key] && (cfg.categories || []).includes(obj) && isService(cfg, obj)) return SVC_KEYS[key];
  return '';
}

/** The word ranges a box follows, { en:[lo,hi], ar:[lo,hi] }, or null when it has none. */
export function boxWords(cfg, obj, key, isService) {
  const part = lengthPartOf(cfg, obj, key, isService);
  return part ? textLengths(cfg.ai)[part] : null;
}
