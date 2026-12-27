/* ================= HERO CAROUSEL · A 3D OBJECT THAT MOVES WITH THE SLIDES (pure) =================
   sec.object '' (none) | 'one' (one object for the whole carousel) | 'slide' (one for each slide) | 'step' (one for each
   slide and each of its steps). The object stands over the pictures, opposite the words, and takes a new pose with every
   slide and step; where the object changes, the old one leaves and the new one arrives.
   This file: which object, which pose, and where it is at any moment of a change (p from 0 to 1), so a video can be drawn
   from the same settings. Drawn by carouselobjectsite.js, styles in carouselobject.css. tests/carouselobject.test.ts. */
import { modelForWords, modelOf, serviceModel } from './modelsections';
import { MODELS_CATEGORY } from './readymodels';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const num = (v, lo, hi, d) => (v !== '' && v != null && Number.isFinite(+v) ? clamp(+v, lo, hi) : d);

export const OBJ_MODES = [['', 'None'], ['one', 'One object for the whole carousel'], ['slide', 'A different object for each slide'], ['step', 'A different object for each slide and each step']];
export const OBJ_MOVES = [['', 'Lively: a full turn on every new slide'], ['calm', 'Calm: turns gently to each pose']];
export const OBJ_SIDES = [['', 'Automatic (opposite the words)'], ['end', 'End side (right in English, left in Arabic)'], ['start', 'Start side'], ['center', 'Centre']];
export const OBJ_BEHIND = [['', 'The pictures'], ['dim', 'The pictures, darker'], ['colour', 'One colour, no pictures']];
/** The object of a new carousel: the agency megaphone, one of the ready models. */
export const OBJ_DEFAULT = MODELS_CATEGORY + '/agency-megaphone.glb';
const known = (list, v) => (list.some((x) => x[0] === v) ? v : '');

/** The carousel's 3D settings, cleaned; null when it has no object. */
export function objectSettings(sec) {
  const s = sec || {}, mode = known(OBJ_MODES, s.object); if (!mode) return null;
  return { mode, move: known(OBJ_MOVES, s.objMove), side: known(OBJ_SIDES, s.objSide), size: num(s.objSize, 0.5, 1.6, 1), sizePhone: num(s.objSizePhone, 0.5, 1.6, 0), behind: known(OBJ_BEHIND, s.objBehind), bg: /^#[\da-f]{6}$/i.test(s.objBg || '') ? s.objBg : '', phones: s.objPhones !== false };
}
/* Printing services that would all get the notebook: a closer ready model for each, so a carousel doesn't repeat itself.
   Only where nobody chose a model for the service or one above it. */
const CLOSER = [[/large[\s-]?format|wide[\s-]?format|outdoor/i, 'roll-up-banner'], [/\buv\b(?!.*dtf)/i, 'acrylic-counter-display'], [/\bdtf\b|sticker|label/i, 'premium-rigid-gift-box'], [/print (&|and) cut|die[\s-]?cut|offset/i, 'branded-paper-bag']];
const en = (v) => (isObj(v) ? v.en || v.ar : v) || '';
const closer = (words, ref) => { const f = ref === modelForWords(words) && CLOSER.find(([re]) => re.test(words)); return f ? MODELS_CATEGORY + '/' + f[1] + '.glb' : ref; };
/** The section with the model of every service and slide found by name, done while both languages are still there
    (servicesfill.js applyServicesTree; the site then draws one language). */
export function fillObjects(cfg, sec) {
  const mode = known(OBJ_MODES, sec && sec.object); if (mode !== 'slide' && mode !== 'step') return sec;
  const by = {}; ((cfg && cfg.categories) || []).forEach((c) => { if (c && c.id) { const r = serviceModel(cfg, c.id); if (r) by[c.id] = closer(en(c.label), r); } });
  return { ...sec, _models: by, slides: (Array.isArray(sec.slides) ? sec.slides : []).map((x) => (isObj(x) ? { ...x, _model: by[x._cat || x.category] || (x._cat ? '' : closer(en(x.title), modelForWords(en(x.title)))) } : x)) };
}
/** Which model stands there: { m, skins }. scene: the step's scene (stepslides.js), or null for the slide itself. */
export function objectFor(cfg, sec, slide, scene = null) {
  const x = slide || {}, mode = known(OBJ_MODES, sec.object), own = modelOf(cfg, sec.objModel);
  const all = own ? { m: own, skins: sec.objSkins || null } : { m: modelOf(cfg, OBJ_DEFAULT), skins: null };
  if (mode === 'one' || !mode) return all;
  const service = mode === 'step' && scene && scene.service ? modelOf(cfg, (sec._models || {})[scene.service]) : null; if (service) return { m: service, skins: null };
  const mine = modelOf(cfg, x.model); if (mine) return { m: mine, skins: x.skins || null };
  const m = modelOf(cfg, x._model);
  return m ? { m, skins: null } : all;
}

/* The poses that come by themselves: turn and tilt in degrees, size, and a small shift. The front always stays in view. */
const POSES = [[-30, 9, 1.04, 0, 0], [26, 17, 0.9, 0.02, 0.02], [-46, -5, 1.1, -0.02, -0.01], [14, 24, 0.94, 0.01, 0.02], [40, 5, 1.06, -0.01, 0], [-16, 18, 0.9, 0.02, 0.015], [32, -7, 1.12, -0.025, -0.01]];
/** Where the object stands: x (towards the end side) and y (up) as parts of the picture, k = its size, turn and tilt.
    words: where the words of the slide sit. nth: the how-manieth moment of the carousel. What is typed for this moment
    (slide.poses: the slide first, then each step) wins value by value. */
export function poseFor(set, slide, step, nth, words = 'start') {
  const side = set.side || (words === 'center' ? 'center' : words === 'end' ? 'start' : 'end'), p = POSES[((nth % POSES.length) + POSES.length) % POSES.length], calm = set.move === 'calm' ? 0.6 : 1;
  const list = isObj(slide) && Array.isArray(slide.poses) ? slide.poses : [], o = isObj(list[step + 1]) ? list[step + 1] : {}, mid = side === 'center', sgn = side === 'start' ? -1 : 1;
  return { x: num(o.x, -50, 50, null) != null ? num(o.x, -50, 50, 0) / 100 : mid ? 0 : sgn * (0.25 + p[3]), y: num(o.y, -50, 50, null) != null ? num(o.y, -50, 50, 0) / 100 : (mid ? 0.17 : 0.05) + p[4],
    k: (mid ? 0.26 : 0.34) * set.size * num(o.size, 0.4, 2, p[2]), turn: num(o.turn, -180, 180, sgn * p[0] * calm), tilt: num(o.tilt, -40, 60, p[1] * calm) };
}

const back = (t, s = 1.3) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2), soft = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;
/** Outside the picture on the side a pose stands. */
const outside = (o) => ({ x: (o.x < -0.05 ? -1 : 1) * 0.85, y: o.y + 0.1, k: o.k * 0.7, turn: o.turn + 170, tilt: o.tilt - 10 });
/**
 * The object `p` (0 to 1) into a change. from: its pose before (null = it arrives for the first time).
 * swap: another object takes its place; slide: a new slide, not only a step.
 * @returns {{ pose: any, old: boolean }} old: the object from before is still the one to draw
 */
export function moveAt(from, to, p, { swap = false, slide = false, move = '' } = {}) {
  const t = clamp(p, 0, 1), calm = move === 'calm', all = (a, b, q) => ({ x: mix(a.x, b.x, q), y: mix(a.y, b.y, q), k: mix(a.k, b.k, q), turn: mix(a.turn, b.turn, q), tilt: mix(a.tilt, b.tilt, q) });
  if (t >= 1) return { pose: { ...to }, old: false };
  if (!from) return { pose: all(outside(to), to, calm ? soft(t) : back(t, 1)), old: false };
  if (swap) { if (t < 0.42) { const q = t / 0.42; return { pose: all(from, outside(from), q * q * q), old: true }; } const q = (t - 0.42) / 0.58; return { pose: all(outside(to), to, calm ? soft(q) : back(q, 1)), old: false }; }
  const near = to.turn + 360 * Math.round((from.turn - to.turn) / 360);
  if (slide && !calm) { /* a full turn, coming towards the visitor half way */
    const q = soft(t), up = Math.sin(Math.PI * t), pose = all(from, { ...to, turn: near + 360 }, q); pose.k *= 1 + 0.32 * up; pose.x *= 1 - 0.45 * up; pose.tilt -= 16 * up; return { pose, old: false }; }
  return { pose: all(from, { ...to, turn: near }, calm ? soft(t) : back(t)), old: false };
}
/** The small drift while it stands still, `t` seconds in. */
export const driftAt = (t, calm = false) => { const a = calm ? 0.5 : 1; return { turn: Math.sin(t * 0.9) * 5 * a, tilt: Math.sin(t * 0.7) * 2 * a, y: Math.sin(t * 1.2) * 0.012 * a }; };
/** A pose on a stage of w × h: what turn3dgl.js draws. Arabic: mirrored. Phones: in the middle of the room above the words
    (room: where it starts and ends, from 0 at the top to 1 at the bottom of the carousel; grow: its own size on phones ÷ the size on computers). */
export function onStage(pose, v, { phone = false, rtl = false, room = [0.12, 0.38], grow = 1 } = {}) {
  const s = rtl ? -1 : 1;
  if (phone) { const tall = Math.max(0.12, room[1] - room[0]); return { x: pose.x * 0.18 * s * v.w, y: (0.5 - (room[0] + room[1]) / 2 + (pose.y - 0.05) * tall) * v.h, k: Math.min(v.w * 0.42, v.h * tall * 0.6) * (pose.k / 0.34) * grow, turn: pose.turn * s, tilt: pose.tilt }; }
  return { x: pose.x * s * v.w, y: pose.y * v.h, k: Math.min(v.h, v.w * 0.62) * pose.k, turn: pose.turn * s, tilt: pose.tilt };
}
