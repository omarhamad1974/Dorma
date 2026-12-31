/* ================= ONE RECORDING OVER SEVERAL SLIDES =================
   Social › Video maker and Video templates › Voiceover › "One recording over several slides": the voice starts on the
   first slide and goes on while the pictures change.
   v.voiceRanges   [{ id, lang, slides:[vid…], vo }]: a run of slides next to each other, for one language only. vo has the
                   shape of a scene's own voice (voiceover.js): sentence, file, seconds and timing.
   slide.vid       a lasting name for a slide, given when a run is made, so moving slides never moves the voice by itself.
   A run plays only while its slides are all there, in the same order and side by side; otherwise it waits (problem) until
   it is repaired or removed, and its slides use their own voices again. Those own voices are never changed by a run.
   No page or browser code and no import from maker.js (it imports this). Tested in tests/voicerange.test.ts. */
import { normalizeVo, voNeed, voOf, voScenes } from './voiceover';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const langOf = (v) => (v && v.lang === 'ar' ? 'ar' : 'en');
let seq = 0;
const newId = (p) => p + Date.now().toString(36) + (seq++).toString(36) + Math.random().toString(36).slice(2, 5);

export function normalizeRanges(list) {
  const seen = new Set();
  return (Array.isArray(list) ? list : []).filter(isObj).map((r) => {
    let id = typeof r.id === 'string' && r.id ? r.id : newId('vr-'); if (seen.has(id)) id = newId('vr-'); seen.add(id);
    return { id, lang: r.lang === 'ar' ? 'ar' : 'en', slides: [...new Set((Array.isArray(r.slides) ? r.slides : []).filter((x) => typeof x === 'string' && x))], vo: normalizeVo(r.vo) };
  }).filter((r) => r.slides.length);
}

/** The runs of the video's language, in the order they were made: { r, from, n, why, fix }.
    why '' = fine; 'moved' / 'gone' / 'overlap' = it waits. fix = the run a Repair would give ({ from, n }), or null. */
export function rangeState(v) {
  const lang = langOf(v), slides = (v && v.slides) || [], at = new Map(); slides.forEach((s, i) => { if (s.vid && !at.has(s.vid)) at.set(s.vid, i); });
  const taken = new Set(), out = [];
  const free = (from, n) => { for (let i = from; i < from + n; i++) if (taken.has(i)) return false; return true; };
  ((v && v.voiceRanges) || []).filter((r) => r.lang === lang).forEach((r) => {
    const pos = r.slides.map((id) => (at.has(id) ? at.get(id) : -1)), here = pos.filter((i) => i >= 0), from = here.length ? Math.min(...here) : -1;
    const why = here.length < pos.length || here.length < 2 ? 'gone' : pos.some((p, i) => p !== from + i) ? 'moved' : free(from, pos.length) ? '' : 'overlap';
    if (!why) for (let i = from; i < from + pos.length; i++) taken.add(i);
    out.push({ r, from, n: here.length ? Math.max(...here) - from + 1 : 0, why, fix: null });
  });
  out.forEach((x) => { if (x.why && x.n >= 2 && free(x.from, x.n)) x.fix = { from: x.from, n: x.n }; });
  return out;
}
/** The runs that speak now: { r, from, n, x } (x = voOf: the sentence, file and times). Empty ones and waiting ones are left out. */
export function voiceGroups(v) {
  if (!v || !v.voice || !v.voice.on || !(v.voiceRanges || []).length) return [];
  return rangeState(v).filter((s) => !s.why).map((s) => ({ r: s.r, from: s.from, n: s.n, x: voOf(v, { vo: s.r.vo }) })).filter((g) => g.x).sort((a, b) => a.from - b.from);
}
/** The run that speaks over slide i, or null. */
export const groupAt = (groups, i) => groups.find((g) => i >= g.from && i < g.from + g.n) || null;

/** Why slides from…to (0 = the first) can't be a new run, '' when they can. */
export function rangeIssue(v, from, to, skip = '') {
  if (!(to > from)) return 'Pick at least two slides.';
  if (from < 0 || to >= v.slides.length) return 'Those slides are not there.';
  return rangeState({ ...v, voiceRanges: (v.voiceRanges || []).filter((r) => r.id !== skip) }).some((s) => !s.why && s.from <= to && s.from + s.n - 1 >= from) ? 'Another recording already covers one of these slides.' : '';
}
const mark = (v, from, n) => v.slides.slice(from, from + n).map((s) => { if (!s.vid) s.vid = newId('s-'); return s.vid; });
/** Makes a run over slides from…to in the video's language. Gives the run, or null when it can't be. */
export function addRange(v, from, to) {
  if (rangeIssue(v, from, to)) return null;
  const r = { id: newId('vr-'), lang: langOf(v), slides: mark(v, from, to - from + 1), vo: normalizeVo() };
  v.voiceRanges = [...(v.voiceRanges || []), r]; return r;
}
/** Moves a run to slides from…to, with its recording. */
export function setRange(v, id, from, to) {
  const r = (v.voiceRanges || []).find((x) => x.id === id); if (!r || rangeIssue(v, from, to, id)) return false;
  r.slides = mark(v, from, to - from + 1); return true;
}
export function dropRange(v, id) { v.voiceRanges = (v.voiceRanges || []).filter((r) => r.id !== id); }

/** Shares `total` seconds in proportion to weights, never less than each one's minimum. */
export function share(total, weights, mins) {
  const fixed = weights.map(() => false), out = mins.slice();
  for (let again = true; again;) {
    again = false; const free = weights.map((_, i) => i).filter((i) => !fixed[i]), sum = free.reduce((a, i) => a + weights[i], 0), left = total - fixed.reduce((a, f, i) => a + (f ? mins[i] : 0), 0);
    free.forEach((i) => { out[i] = sum > 0 ? (left * weights[i]) / sum : left / free.length; });
    free.forEach((i) => { if (out[i] < mins[i] - 1e-9) { fixed[i] = true; out[i] = mins[i]; again = true; } });
  }
  return out;
}
/**
 * The slides as the timeline counts them: one unit per slide, or one for a whole run.
 * { from, n, need (shortest its voice allows, 0 = none), secs (its natural length), set (has its own length) }
 */
export function voiceUnits(v, slideMin) {
  const groups = voiceGroups(v), out = [];
  for (let i = 0; i < v.slides.length; i++) {
    const g = groupAt(groups, i), s = v.slides[i];
    if (!g) { const need = voNeed(v, s), own = s.seconds !== ''; out.push({ from: i, n: 1, need, least: Math.max(slideMin, need), secs: own ? Math.max(+s.seconds, need) : need || v.perSlide, set: own || need > 0 }); continue; }
    const mins = v.slides.slice(i, i + g.n).map((x) => (x.seconds !== '' ? Math.max(slideMin, +x.seconds) : slideMin));
    out.push({ from: i, n: g.n, need: g.x.need, least: Math.max(g.x.need, g.n * slideMin), secs: Math.max(g.x.need, mins.reduce((a, b) => a + b, 0)), set: true, group: g }); i += g.n - 1;
  }
  return out;
}
/** How a unit's seconds are divided between its slides. */
export function unitSlides(v, u, secs, slideMin) {
  if (u.n === 1) return [secs];
  const own = v.slides.slice(u.from, u.from + u.n), w = own.map((s) => (s.seconds !== '' ? +s.seconds : v.perSlide)), keep = own.map((s) => (s.seconds !== '' ? Math.max(slideMin, +s.seconds) : slideMin));
  return share(secs, w, keep.reduce((a, b) => a + b, 0) <= secs + 1e-6 ? keep : own.map(() => slideMin));
}

/** Every voice that is heard, once each: { key, x, start, end } from the timeline. A run starts with its first slide. */
export function voiceEvents(v, tl) {
  const parts = new Map(tl.parts.map((p) => [p.type === 'slide' ? p.index : p.type, p])), groups = voiceGroups(v);
  const one = voScenes(v).filter((s) => typeof s.key !== 'number' || !groupAt(groups, s.key)).map((s) => { const p = parts.get(s.key); return { key: s.key, x: voOf(v, s.obj), start: p && p.start, end: p && p.start + p.dur }; });
  const many = groups.map((g) => { const a = parts.get(g.from), b = parts.get(g.from + g.n - 1); return { key: g.from, group: g, x: g.x, start: a && a.start, end: b && b.start + b.dur }; });
  return [...one, ...many].filter((e) => e.x && e.start != null).sort((a, b) => a.start - b.start);
}
