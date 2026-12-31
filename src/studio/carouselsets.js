/* ================= SAVED SETTINGS FOR CAROUSELS AND VIDEOS =================
   A name for how a carousel plays and how its video is made, to use again in one press: seconds per slide, when the
   words appear, the change between slides, pictures per service, shape, language, logo, music and voiceover style.
   Never the slides: their pictures, words, buttons and recordings stay as they are.
   Kept in cfg.carouselSets [{ id, name, stay, timing, look, per, film }]. film is there when it was saved from a video.
   Pure, no DOM. tests/carouselsets.test.ts. UI: carouselsetsui.js. */
import { carouselTimes, slideTimes, setStay } from './carouseltime';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const copy = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
/** The carousel's own keys a saved setting holds (Motion on a carousel); an empty one goes back to the site's. */
export const SET_KEYS = ['change', 'dotSize', 'hallBg', 'hallGates', 'hallDots', 'hallMirror', 'autoplay', 'replayFlow'];
/** The choices of a video it holds. Its captions and calendar day (post) belong to one video only. */
export const FILM_KEYS = ['shape', 'lang', 'logo', 'flows', 'lowFree', 'music', 'volume', 'musicStart', 'fadeOut', 'voice'];
/** How many pictures each service can give. */
export const PER_SERVICE = [1, 2, 3, 5];

export const carouselSets = (cfg) => ((cfg && Array.isArray(cfg.carouselSets) && cfg.carouselSets) || []).filter((s) => isObj(s) && s.id);
export const setById = (cfg, id) => carouselSets(cfg).find((s) => s.id === id) || null;

/** How long most of its slides stay, in seconds. */
function usualStay(cfg, sec) {
  const n = new Map(); carouselTimes(cfg, sec).rows.filter((r) => !r.hidden && !r.steps).forEach((r) => n.set(r.stay, (n.get(r.stay) || 0) + 1));
  return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] || 0;
}
/** What a carousel (and its video) is set to now, as a saved setting without a name. film: null = the carousel alone. */
export function readSet(cfg, sec, { film = null } = {}) {
  const look = {}; SET_KEYS.forEach((k) => { if (sec[k] !== undefined && sec[k] !== '') look[k] = copy(sec[k]); });
  const out = { stay: usualStay(cfg, sec), timing: copy(isObj(sec.timing) ? sec.timing : {}), look }, by = new Map();
  const steps = carouselTimes(cfg, sec).rows.find((r) => !r.hidden && r.steps); if (steps) Object.assign(out.timing, { first: steps.first, step: steps.step }); // steps that stay on the slide
  (sec.slides || []).forEach((s) => { if (isObj(s) && s.category && !s.hidden) by.set(s.category, (by.get(s.category) || 0) + 1); }); if (by.size) out.per = Math.max(...by.values()); // pictures for each service
  if (isObj(film)) { out.film = {}; FILM_KEYS.forEach((k) => { if (film[k] !== undefined) out.film[k] = copy(film[k]); }); }
  return out;
}
/** Saves under a name; the same name again replaces it. Returns the saved setting. */
export function saveSet(cfg, name, set, id = 'cs-' + Math.random().toString(36).slice(2, 9)) {
  if (!Array.isArray(cfg.carouselSets)) cfg.carouselSets = []; const n = String(name || '').trim() || 'My settings', old = carouselSets(cfg).find((s) => s.name.toLowerCase() === n.toLowerCase());
  /* saved again from a carousel alone: what its video and services use stays */
  if (old) { const keep = { per: old.per, film: old.film }; Object.keys(old).forEach((k) => { if (k !== 'id') delete old[k]; }); Object.entries(keep).forEach(([k, v]) => { if (v !== undefined) old[k] = v; }); return Object.assign(old, { name: n }, copy(set)); }
  const s = { id, name: n, ...copy(set) }; cfg.carouselSets.push(s); return s;
}
export function dropSet(cfg, id) { const i = (cfg.carouselSets || []).findIndex((s) => s && s.id === id); if (i >= 0) cfg.carouselSets.splice(i, 1); return i >= 0; }
/** Puts a saved setting on a carousel, in place: every slide gets the same timing. Its slides, words and pictures stay. */
export function applySet(cfg, sec, set) {
  if (!isObj(set)) return sec; const look = isObj(set.look) ? set.look : {};
  SET_KEYS.forEach((k) => { if (look[k] !== undefined) sec[k] = copy(look[k]); else delete sec[k]; });
  sec.timing = copy(isObj(set.timing) ? set.timing : {}); (sec.slides || []).forEach((s) => { if (!isObj(s)) return; s.timing = {}; if (+set.stay > 0 && !slideTimes(cfg, sec, s).steps) setStay(cfg, sec, s, +set.stay); });
  return sec;
}
/** The video choices after a saved setting: its own over the present ones. The captions and day stay. */
export const filmWith = (now, set) => (isObj(set) && isObj(set.film) ? { ...(isObj(now) ? now : {}), ...copy(set.film) } : now);
/** What it holds, in a few words: "4 s per slide · 3 pictures per service · 9:16 · with music". */
export function setWords(set, { changes = [], shapes = [] } = {}) {
  const f = isObj(set.film) ? set.film : null, c = isObj(set.look) && set.look.change, name = (L, k) => { const x = L.find((y) => y[0] === k); return x ? String(x[1]).split(' (')[0].split(' · ')[0] : ''; };
  return [set.stay ? +(+set.stay).toFixed(1) + ' s per slide' : '', c ? name(changes, c) : '', set.per > 1 ? set.per + ' pictures per service' : '', f ? name(shapes, f.shape) : '', f && f.music ? 'with music' : '', f && f.voice && f.voice.on ? 'voiceover' : ''].filter(Boolean).join(' · ');
}
