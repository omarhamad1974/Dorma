/* ================= HERO CAROUSEL · STEPS THAT STAY ON THE SLIDE =================
   sec.steps '' (as before: a flow button opens its pop-up or page) or 'stay': each flow button is a step of the slide.
   It changes the picture and the line under the title, and a button there opens the pop-up or page. The slide's own
   picture and words come first, then its steps one by one, then the next slide.
   sec.change: how pictures change on this carousel ('' follows Design → Carousels). 'dots' = printed dots (dotschange.js).
   Pure (no DOM): every time is in seconds, and timeline/momentAt say what is on screen at any moment, so a video can be
   drawn from the same settings. Drawn in site.js, styles in stepslides.css. tests/stepslides.test.ts. */
import { coverOf } from './servicesfill';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
export const STEP_MODES = [['', 'Open their pop-up or page'], ['stay', 'Change the slide: a picture and a line for each step']];
export const CHANGES = [['', 'As every carousel (Design → Carousels)'], ['dots', 'Printed dots (cyan, magenta and yellow)'], ['walk', 'Walk through a hall of your pictures (3D)'], ['wipe', 'Light wipe'], ['fade', 'Crossfade'], ['slide', 'Slide'], ['zoom', 'Zoom through']];
const known = (v) => typeof v === 'string' && v !== '' && CHANGES.some((c) => c[0] === v);
/** The way pictures change on this carousel. */
export const changeOf = (motion, sec) => (sec && known(sec.change) ? sec.change : motion && known(motion.transition) ? motion.transition : 'wipe');
export const stepsStay = (sec) => !!(sec && sec.steps === 'stay');
/** Seconds: before the first step, on each step, and for one picture change. */
export const STEP_TIMES = { first: 4, step: 5, change: 1.5 };

const words = (v) => String(v == null ? '' : v).replace(/\*\*|__|^#+\s*|^[-•]\s*/gm, '').replace(/\s+/g, ' ').trim();
/** One line from a longer text: all of it when short, else its first sentence, else cut at a word. */
export function oneLine(text, max = 150) {
  const t = words(text); if (t.length <= max) return t;
  const s = /^.{20,}?[.!?؟。](?=\s)/.exec(t); if (s && s[0].length <= max) return s[0];
  const cut = t.slice(0, max); return cut.slice(0, Math.max(40, cut.lastIndexOf(' '))).replace(/[\s,،;:]+$/, '') + '…';
}
/** The service a step opens: its automatic pop-up, or the page it is linked to. */
function serviceOf(cfg, action) {
  const t = isObj(action) ? String(action.target || '') : ''; if (!t) return null;
  const cats = (cfg.categories || []).filter(Boolean);
  if (action.type === 'modal' && t.startsWith('_svc-')) return cats.find((c) => c.id === t.slice(5)) || null;
  return action.type === 'page' ? cats.find((c) => c.page === t) || null : null;
}
/** What one step shows. Its own picture and words win; empty ones come from the service or pop-up it opens.
    cfg is the localized copy the site draws. @returns {{ label: string, line: string, media: string, service: string, action: any, more: string }} */
export function stepScene(cfg, it) {
  const x = it || {}, c = serviceOf(cfg, x.action), own = words(x.detail);
  const modal = !c && isObj(x.action) && x.action.type === 'modal' ? (cfg.modals || []).find((m) => m && m.id === x.action.target) : null;
  const short = c ? words(c.text) : modal ? words(modal.text) : '';
  return { label: words(x.label), line: oneLine(own && own.length <= 150 ? own : short || own),
    media: x.media || (c ? coverOf(cfg, c) : modal && typeof modal.media === 'string' ? modal.media : ''),
    service: c ? c.id : '', action: isObj(x.action) && x.action.type && x.action.type !== 'none' ? x.action : null, more: words(x.ctaLabel) };
}
/** Where automatic play goes next: the slide's next step, else the next slide's opening. step -1 = the slide itself. */
export function nextMoment(slide, step, counts) {
  if (step + 1 < (counts[slide] || 0)) return { slide, step: step + 1 };
  return { slide: counts.length ? (slide + 1) % counts.length : 0, step: -1 };
}
/** Every moment of one round, in order. slides: [{ steps, first, step, stay, change }] (stay = seconds of a slide without steps). */
export function timeline(slides) {
  const out = []; let at = 0;
  slides.forEach((s, i) => { const n = Math.max(0, s.steps || 0);
    for (let j = -1; j < n; j++) { const stay = n ? (j < 0 ? s.first : s.step) : s.stay; out.push({ slide: i, step: j, at, change: at ? s.change : 0, stay }); at += (out.length > 1 ? s.change : 0) + stay; } });
  return { moments: out, length: at };
}
/** What is on screen `t` seconds in: { slide, step, from, p } with p 0 to 1 while the picture changes from moment `from`. */
export function momentAt(tl, t) {
  const m = tl.moments; let k = 0; while (k + 1 < m.length && m[k + 1].at <= t) k++;
  if (!m.length) return null; const now = m[k], p = now.change > 0 ? Math.min(1, Math.max(0, (t - now.at) / now.change)) : 1;
  return { slide: now.slide, step: now.step, from: p < 1 && k ? { slide: m[k - 1].slide, step: m[k - 1].step } : null, p };
}
