/* The walk of a hero carousel on the page (rules: walkhall.js, drawing: walkgl.js). The hall is built when the carousel is
   near, only the pictures around the visitor are loaded, it rests off screen and is given back when far away. */
import { gsap } from 'gsap';
import { h, mediaItem, mediaUrl, reduce } from './core';
import { hallPlan, picturesNear, printAt, standAt, walkAt } from './walkhall';
import { picture } from './turn3dsite';
import { wordsTop } from './carouselobjectsite';

/** A video hangs as a still: its first picture. */
async function firstFrame(m) {
  const u = mediaUrl(m); if (!u) return null; const v = document.createElement('video'); v.crossOrigin = 'anonymous'; v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = u;
  const ok = await new Promise((r) => { v.onloadeddata = () => r(true); v.onerror = () => r(false); setTimeout(() => r(false), 8000); }); if (!ok || !v.videoWidth) return null;
  const c = document.createElement('canvas'), k = Math.min(1, 1400 / v.videoWidth); c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); v.removeAttribute('src'); v.load(); return { image: c, ratio: c.width / c.height };
}
/**
 * @param {any} cfg
 * @param {{ set: any, bg: string, counts: number[], pic: (slide: number, step: number, phone: boolean) => string, words: (slide: number) => string, text?: HTMLElement, onFail: () => void }} o  pic: the Library picture of a slide (-1) or step; words: where that slide's words sit; text: on phones the prints stand above it
 */
export function hallWalk(cfg, { set, bg, counts, pic, words, text, onFail }) {
  const el = h('div', { class: 'hc-hall', 'aria-hidden': 'true' }), rtl = document.documentElement.dir === 'rtl', isPhone = () => innerWidth <= 760;
  let phone = isPhone(), plan = hallPlan(counts, { phone, rtl }), scene = null, run = 0, near = false, seen = false, gone = false, was = false, W = 0, H = 0;
  let slide = 0, step = -1, n = 0, cam = null, from = null, was0 = 0, t0 = 0, D = 0.01, far = false; const asked = new Set(), hung = new Set(); // hung: asked for and settled, shown or not
  /* phones: the room above the words, measured now and then and followed smoothly */
  let room = null, goal = null, beat = 0;
  const follow = () => { if (!phone || !text) { room = null; return; } if (!goal || beat++ % 15 === 0) { const r = el.getBoundingClientRect(), w = wordsTop(text), hd = document.querySelector('.site-head'); if (r.height && w != null) { const top = hd ? (hd.offsetHeight + 6) / r.height : 0.1; goal = [top, Math.max(top + 0.14, Math.min(0.6, (w - r.top) / r.height - 0.012))]; } }
    if (goal) room = room ? room.map((v, i) => v + (goal[i] - v) * 0.1) : goal; };
  const stand = (i) => standAt(plan, i, W / H || 1.6, { rtl, words: words(plan.prints[i].slide), room });
  const hang = () => { if (!scene) return; const want = new Set(picturesNear(plan, n)), mine = run; if (n > plan.prints.length - 3) [0, 1].forEach((i) => i < plan.prints.length && want.add(i));
    plan.prints.forEach((q, i) => { if (!want.has(i)) { if (scene.has(i)) scene.hang(i, null); asked.delete(i); hung.delete(i); return; } if (asked.has(i)) return; asked.add(i);
      const id = pic(q.slide, q.step, phone), m = id && mediaItem(cfg, id); if (!m) { hung.add(i); return; }
      (m.kind === 'video' ? firstFrame(m) : picture(cfg, id, 1400)).then((p) => { if (p && scene && mine === run && asked.has(i)) scene.hang(i, p, m.fx ?? 0.5, m.fy ?? 0.5); }).catch(() => {}).then(() => { if (mine === run && asked.has(i)) hung.add(i); }); }); };
  const size = () => { W = el.clientWidth; H = el.clientHeight; if (!W || !H) return; if (isPhone() !== phone) { phone = !phone; plan = hallPlan(counts, { phone, rtl }); from = cam = null; if (scene) { release(); load(); } } if (scene) scene.size(W, H); };
  const load = () => { if (scene || gone) return; const mine = ++run; import('./walkgl').then((gl) => { if (gone || !near || mine !== run) return; scene = gl.hallScene({ plan, set, bg }); el.append(scene.canvas); size(); hang(); }).catch((e) => { console.warn('The hall could not open', e); release(); if (!gone) onFail(); }); };
  const release = () => { run++; asked.clear(); hung.clear(); if (scene) { scene.dispose(); scene = null; } };
  const frame = () => { if (gone) return; if (el.isConnected) was = true; else if (was) { stop(); return; } if (!scene || !seen || !W || !H) return;
    follow(); const t = performance.now(), p = (t - t0) / 1000 / D; cam = walkAt(from, stand(n), p, { far, still: reduce }); scene.draw(cam, cam.there ? n : was0, { sway: reduce ? 0 : Math.sin(t / 2600) * 0.7, quick: reduce }); };
  const farOff = new IntersectionObserver((es) => { const v = es[es.length - 1].isIntersecting; if (v === near) return; near = v; if (v) load(); else release(); }, { rootMargin: '800px 0px' });
  const eye = new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; }), ro = new ResizeObserver(size);
  const stop = () => { if (gone) return; gone = true; gsap.ticker.remove(frame); farOff.disconnect(); eye.disconnect(); ro.disconnect(); release(); };
  gsap.ticker.add(frame); farOff.observe(el); eye.observe(el); ro.observe(el);
  /** @type {any} */ (el)._ready = () => !!scene && asked.size > 0 && [...asked].every((i) => hung.has(i)); // for a film of it (carouselfilm.js)
  return {
    el, stop,
    /** Walks to a slide (step -1) or one of its steps, in `time` seconds. */
    show(i, j, time) { slide = i; step = j; const to = printAt(plan, slide, step); far = Math.abs(to - n) > 3; was0 = n; from = cam && { x: cam.x, y: cam.y, z: cam.z, r: cam.r }; n = to; D = Math.max(0.05, time); t0 = performance.now(); hang(); },
    /** Draws one moment straight away, for a video: from one [slide, step] to another, p from 0 to 1. */
    at(a, b, p) { if (!scene) return null; const x = a && printAt(plan, a[0], a[1]), y = printAt(plan, b[0], b[1]), c = walkAt(a && stand(x), stand(y), p, { far: a && Math.abs(y - x) > 3 }); scene.draw(c, c.there ? y : x, { quick: true }); return scene.canvas; },
  };
}
