/* ================= CAROUSEL TIMELINE =================
   When everything happens in a Hero carousel, in seconds, and how a drag changes it. The same settings the carousel
   already has: slide.timing, then sec.timing, then motion.slideTiming (Design → Carousels), then the designed value.
   Drawn by carouseltimepanel.js. Pure, no DOM. tests/carouseltime.test.ts. */
import { STEP_TIMES, stepsStay } from './stepslides';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const num = (v) => (v === '' || v == null || isNaN(+v) ? null : Math.max(0, +v));
const P = (v) => (isObj(v) ? v.en || v.ar || '' : String(v ?? ''));
/** What arrives on a slide: [key, words, designed second]. */
export const TIME_LINES = [['eyebrow', 'Small line', 0.05], ['title', 'Title', 0], ['text', 'Text', 0.5], ['flow', 'Buttons', 1.5]];
const DESIGNED = { eyebrow: 0.05, title: 0, text: 0.5, flow: 1.5, stagger: 0.2, ...STEP_TIMES };
/** Shortest stay on screen a drag can make. */
export const MIN_STAY = 1;
export const snap = (v, by = 0.1) => Math.max(0, +(Math.round(v / by) * by).toFixed(2));

/** One timing value and where it comes from: { v, from: 'slide' | 'carousel' | 'site' | 'designed' }. */
export function timeOf(cfg, sec, slide, key) {
  const M = (cfg && cfg.motion) || {}, own = num(slide && slide.timing && slide.timing[key]);
  if (own != null && !(key === 'duration' && !own)) return { v: own, from: 'slide' };
  if (key === 'duration') return { v: num(M.slideDuration) || 7, from: 'site' }; // seconds per slide has no carousel level
  const car = num(sec && sec.timing && sec.timing[key]); if (car != null) return { v: car, from: 'carousel' };
  const site = num(M.slideTiming && M.slideTiming[key]); if (site != null) return { v: site, from: 'site' };
  return { v: DESIGNED[key] ?? 0, from: 'designed' };
}

/** The step buttons under a slide (hidden ones left out). */
export function slideButtons(cfg, sec, slide) {
  if (slide && slide.hideButtons || sec && sec.hideButtons) return [];
  const id = (slide && slide.flowId) || (sec && sec.flowId) || '', f = id && ((cfg && cfg.flows) || []).find((x) => x && x.id === id);
  return f ? (f.items || []).filter((it) => it && !it.hidden) : [];
}

/**
 * One slide on the timeline.
 * @returns {{ stay:number, hold:boolean, steps:number, first:number, step:number, own:boolean,
 *   lines:{ key:string, label:string, at:number, from:string, shown:boolean, marks:number[] }[] }}
 */
export function slideTimes(cfg, sec, slide) {
  const T = (k) => timeOf(cfg, sec, slide, k), items = slideButtons(cfg, sec, slide), n = stepsStay(sec) ? items.length : 0;
  const first = T('first').v, step = T('step').v, gap = T('stagger').v;
  const hide = { eyebrow: (sec && sec.hideSlideSub) || (slide && slide.hideSub), title: (sec && sec.hideSlideTitle) || (slide && slide.hideTitle), text: (sec && sec.hideSlideText) || (slide && slide.hideText) };
  const has = { eyebrow: !!P(slide && slide.eyebrow).trim(), title: !!P(slide && slide.title).trim(), text: !!P(slide && slide.lede).trim(), flow: items.length > 0 };
  return { stay: n ? first + n * step : T('duration').v, hold: !!(sec && sec.autoplay === false) || !!(slide && slide.hold), steps: n, first, step,
    own: isObj(slide && slide.timing) && Object.values(slide.timing).some((v) => num(v) != null),
    lines: TIME_LINES.map(([key, label]) => { const t = T(key); return { key, label, at: t.v, from: t.from, shown: has[key] && !hide[key], marks: key === 'flow' ? items.map((_, i) => +(t.v + i * gap).toFixed(3)) : [t.v] }; }) };
}
/** Every slide in order, with where it starts (hidden slides take no time). */
export function carouselTimes(cfg, sec) {
  let at = 0;
  const rows = ((sec && sec.slides) || []).filter(isObj).map((slide, i) => { const t = slideTimes(cfg, sec, slide), row = { i, slide, hidden: !!slide.hidden, at, ...t }; if (!row.hidden) at += t.stay; return row; });
  return { rows, length: at };
}

/** Writes one timing value on a slide or carousel; empty or null clears it. */
export function setTime(obj, key, v) {
  const T = isObj(obj.timing) ? obj.timing : (obj.timing = {});
  if (v === '' || v == null || isNaN(+v)) delete T[key]; else T[key] = +Math.max(0, +v).toFixed(2);
  return obj;
}
/** Makes a slide stay this long. With steps that stay on the slide, the seconds are shared by its steps. */
export function setStay(cfg, sec, slide, secs) {
  const t = slideTimes(cfg, sec, slide), want = Math.max(MIN_STAY, +secs || 0);
  if (!t.steps) return setTime(slide, 'duration', want);
  const each = (want - t.first) / t.steps;
  if (each >= 1) return setTime(slide, 'step', each);
  setTime(slide, 'step', 1); return setTime(slide, 'first', Math.max(0.5, want - t.steps));
}
/** The same timing on every slide: this slide's values become the carousel's, and no slide keeps its own. */
export function timeForAll(cfg, sec, slide) {
  const own = isObj(slide.timing) ? { ...slide.timing } : {}, stay = num(own.duration); delete own.duration;
  sec.timing = { ...(isObj(sec.timing) ? sec.timing : {}), ...own };
  (sec.slides || []).forEach((s) => { if (!isObj(s)) return; s.timing = stay ? { duration: stay } : {}; });
}
/** Back to the timing of every carousel on the site. */
export function clearTimes(sec, slide = null) {
  if (slide) { slide.timing = {}; return; }
  sec.timing = {}; (sec.slides || []).forEach((s) => { if (isObj(s)) s.timing = {}; });
}
/** Seconds in words: 7 s, 1 min 05 s. */
export const secsWords = (s) => (s < 60 ? +(+s).toFixed(1) + ' s' : Math.floor(s / 60) + ' min ' + String(Math.round(s % 60)).padStart(2, '0') + ' s');
