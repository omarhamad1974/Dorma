/* ================= HERO CAROUSEL · A WALK THROUGH A HALL (pure) =================
   sec.change 'walk': the carousel's pictures hang in one long hall, one print for each slide and each of its steps, left
   and right in turn, and the visitor walks from one to the next. A coloured gate opens every new slide, and printed dots
   on the floor lead the way. This file: where everything stands, where the visitor stands in front of each print, and
   where they are at any moment of a walk (p from 0 to 1), so a video can be drawn from the same settings.
   Drawn by walkgl.js, put on the page by walksite.js. tests/walkhall.test.ts. */
const D2R = Math.PI / 180, mix = (a, b, t) => a + (b - a) * t, soft = (t) => t * t * (3 - 2 * t);
const hex = (v) => typeof v === 'string' && /^#[\da-f]{6}$/i.test(v);
export const FLOOR = -4;
/** How a hall is built on computers and on phones: print size, distance to the sides and between prints, camera angle, and how much of the screen a print takes. */
export const HALL = { desk: { w: 10, h: 6.4, side: 7.8, step: 10.5, gap: 9, before: 17.5, fov: 40, takeW: 0.54, takeH: 0.56, aside: 0.215, up: 0.05 }, phone: { w: 9.2, h: 5.6, side: 5, step: 14, gap: 8, before: 21, fov: 60, takeW: 0.86, takeH: 0.27, aside: 0, up: 0.245 } };
/** The hall's settings. bg '' = the site's dark page colour. */
export const hallSettings = (sec) => { const s = sec || {}; return { bg: hex(s.hallBg) ? s.hallBg : '', gates: s.hallGates !== false, dots: s.hallDots !== false, mirror: s.hallMirror !== false }; };
/**
 * Where everything stands. counts: how many steps each slide has.
 * @returns {{ prints: { slide: number, step: number, x: number, z: number, r: number }[], gates: { slide: number, z: number }[], kind: any }}
 */
export function hallPlan(counts, { phone = false, rtl = false } = {}) {
  const K = phone ? HALL.phone : HALL.desk, s = rtl ? -1 : 1, prints = [], gates = []; let z = 0;
  counts.forEach((n, i) => { if (i) { z -= K.gap; gates.push({ slide: i, z: z + K.before }); } // the visitor has walked through it when standing at the slide's print
    for (let j = -1; j < Math.max(0, n || 0); j++) { const side = prints.length % 2 ? -1 : 1; prints.push({ slide: i, step: j, x: side * K.side * s, z, r: -side * 22 * s }); z -= K.step; } });
  return { prints, gates, kind: K };
}
/** The number of a slide's print, or of one of its steps. */
export const printAt = (plan, slide, step) => Math.max(0, plan.prints.findIndex((q) => q.slide === slide && q.step === step));
/** The dots on the floor between two prints. */
export function floorDots(plan, each = 6) {
  const out = []; plan.prints.forEach((a, i) => { const b = plan.prints[i + 1]; if (!b) return; for (let k = 0; k < each; k++) { const f = (k + 0.5) / each; out.push({ x: mix(a.x, b.x, soft(f)) * 0.45, z: mix(a.z, b.z, f) + 5 }); } }); return out;
}
/** Where the visitor stands to look at print n: { x, y, z, r }, r in degrees. view: width / height of the screen. room (phones): the free part above the words, from 0 at the top to 1 at the bottom. words: where the words sit (the print takes the other side). */
export function standAt(plan, n, view, { rtl = false, words = 'start', room = null } = {}) {
  const K = room ? { ...plan.kind, takeH: Math.max(0.12, (room[1] - room[0]) * 0.94), up: 0.5 - (room[0] + room[1]) / 2 } : plan.kind, q = plan.prints[n], t = 2 * Math.tan((K.fov * D2R) / 2), d = Math.max(K.w / (K.takeW * t * view), K.h / (K.takeH * t)), r = q.r * 0.8, a = r * D2R;
  const to = (words === 'center' ? 0 : words === 'end' ? -1 : 1) * (rtl ? -1 : 1) * K.aside * t * view * d;
  return { x: q.x + Math.sin(a) * d - Math.cos(a) * to, y: -K.up * t * d, z: q.z + Math.cos(a) * d + Math.sin(a) * to, r };
}
/**
 * The visitor `p` (0 to 1) into the walk. far: more than a few prints away, so the light goes down, and comes up there.
 * still: less motion asked for, only the light changes.
 * @returns {{ x: number, y: number, z: number, r: number, veil: number, there: boolean }} veil 0 to 1 = how dark; there = the light of the next print
 */
export function walkAt(from, to, p, { far = false, still = false } = {}) {
  const t = Math.max(0, Math.min(1, p)); if (t >= 1 || !from) return { ...to, veil: 0, there: true };
  if (still || far) { const go = still ? 0 : 7, out = t < 0.5, q = out ? t * 2 : t * 2 - 1, c = out ? from : to, m = out ? q * q * go : -(1 - q) * (1 - q) * go; // walks on, or arrives
    return { x: c.x, y: c.y, z: c.z - m, r: c.r, veil: out ? soft(q) : 1 - soft(q), there: !out }; }
  const e = soft(t), up = Math.sin(Math.PI * t); return { x: mix(from.x, to.x, e), y: mix(from.y, to.y, e) + Math.sin(t * Math.PI * 4) * 0.06 * up, z: mix(from.z, to.z, e) + 3.2 * up, r: mix(from.r, to.r, soft(Math.min(1, t * 1.1))), veil: 0, there: t > 0.45 };
}
/** Which prints need their picture now. */
export const picturesNear = (plan, n) => plan.prints.map((_, i) => i).filter((i) => i >= n - 2 && i <= n + 4);
