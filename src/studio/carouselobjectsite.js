/* The 3D object of a hero carousel (rules: carouselobject.js): one see-through canvas over the pictures and under the words.
   The drawing (turn3dgl.js) loads when the carousel is near, rests while it is off screen, and is given back to the browser
   when the visitor is far away. Without WebGL, with data saving, and in pre-rendered pages the model's still picture
   stands there. With less motion asked for, the object only changes pose. */
import './carouselobject.css';
import { gsap } from 'gsap';
import { h, mediaUrl, modelThumb, modelTone, reduce } from './core';
import { canDraw } from './modelstage';
import { driftAt, moveAt, onStage } from './carouselobject';
import { turn3dSettings } from './turn3d';
import { skinPictures, standing } from './turn3dsite';

/** Where the words of a slide begin on the screen: the first line that shows (their box itself takes no room on phones). */
export const wordsTop = (words) => { const tops = [...words.children].map((c) => c.getBoundingClientRect()).filter((r) => r.height > 1).map((r) => r.top); return tops.length ? Math.min(...tops) : null; };
/**
 * @param {any} cfg
 * @param {{ set: any, first: any, words?: HTMLElement }} o  set: objectSettings(sec); first: what stands there at the start; words: on phones the object stays above them.
 * A thing to show: { m: Library model, skins, pose }.
 */
export function carouselObject(cfg, { set, first, words }) {
  const el = h('div', { class: 'co' + (set.phones ? '' : ' co-nophone'), 'aria-hidden': 'true' }), live = canDraw(), calm = set.move === 'calm';
  const made = new Map(), waits = new Map(), keyOf = (x) => x.m.id + JSON.stringify(x.skins || ''), rtl = () => document.documentElement.dir === 'rtl', phone = () => innerWidth <= 760;
  let scene = null, opening = null, near = false, seen = false, gone = false, was = false, W = 0, H = 0, run = 0;
  let now = first, before = null, shown = '', pose = null, t0 = 0, D = 1.2, kind = {}, moving = false, mx = 0, my = 0, lx = 0, ly = 0;

  /* the room above the words on phones, measured now and then and followed smoothly */
  let room = null, goal = null, beat = 0;
  const measure = () => { const r = el.getBoundingClientRect(), w = words ? wordsTop(words) : null, hd = document.querySelector('.site-head'), top = hd ? Math.max(0, hd.offsetHeight - 4) / (r.height || 1) : 0.1;
    goal = r.height && w != null ? [top, Math.max(top + 0.12, Math.min(0.6, (w - r.top) / r.height - 0.01))] : [0.12, 0.38]; };
  const place = () => { if (!phone()) return { rtl: rtl() }; if (!goal || beat++ % 20 === 0) measure(); room = room ? room.map((v, i) => v + (goal[i] - v) * 0.12) : goal; return { phone: true, rtl: rtl(), room, grow: set.sizePhone ? set.sizePhone / set.size : 1 }; };

  /* the still picture, where 3D can't be drawn */
  const poster = (x) => { const t = modelThumb(x.m); el.textContent = ''; if (!t) return; const at = onStage(x.pose, { w: 100, h: 100 }, place());
    el.append(h('img', { class: 'co-still', src: t, alt: '', decoding: 'async', style: `left:${50 + at.x}%;top:${50 - at.y}%` })); };

  const inputs = async (x) => ({ S: standing(turn3dSettings({ kind: 'model', tilt: 0, start: 0, shadow: false }), x.m), url: mediaUrl(x.m), skins: await skinPictures(cfg, x.m, { skins: x.skins }) });
  /** Makes an object ready to draw (once). */
  const prepare = (x) => { const k = keyOf(x); if (made.has(k)) return Promise.resolve(made.get(k)); if (waits.has(k)) return waits.get(k);
    const mine = run, job = (async () => { const i = await inputs(x); if (gone || mine !== run) return null; let o;
      if (!opening) { opening = import('./turn3dgl').then((gl) => gl.scene3d({ ...i, tone: modelTone(cfg) })); const sc = await opening; if (gone || mine !== run) { sc.dispose(); return null; } scene = sc; el.append(sc.canvas); size(); o = sc.current(); }
      else { const sc = await opening; if (gone || mine !== run) return null; o = await sc.add(i); if (gone || mine !== run) return null; }
      const r = { o, tilt: i.S.tilt }; made.set(k, r); return r; })();
    waits.set(k, job); job.finally(() => { if (waits.get(k) === job) waits.delete(k); }).catch(() => {}); return job; };
  const start = () => { t0 = performance.now(); moving = true; };
  const load = () => { const x = now, mine = run; prepare(x).then((r) => { if (r && now === x && mine === run && !moving) start(); }).catch((e) => { console.warn('3D object could not open', e); if (mine === run) { release(); el.classList.add('co-flat'); poster(now); } }); };
  const release = () => { run++; if (scene) scene.dispose(); scene = null; opening = null; made.clear(); waits.clear(); shown = ''; before = null; pose = null; moving = false; };
  const size = () => { W = el.clientWidth; H = el.clientHeight; if (scene && W && H) scene.size(W, H); };

  /** One picture of the object: this pose, `t` seconds of drift. */
  const paint = (r, at, t) => { if (!scene || !W || !H || !r) return; scene.use(r.o); const d = reduce ? { turn: 0, tilt: 0, y: 0 } : driftAt(t, calm), v = scene.view(), p = onStage({ ...at, y: at.y + d.y }, v, place());
    scene.draw({ turn: p.turn + d.turn + lx * 10, tilt: p.tilt + r.tilt + d.tilt + ly * 6, x: p.x, y: p.y, k: p.k }); };
  const frame = () => { if (gone) return; if (el.isConnected) was = true; else if (was) { stop(); return; }
    if (!seen || !moving || !scene) return; lx += (mx - lx) * 0.06; ly += (my - ly) * 0.06; const next = made.get(keyOf(now)); if (!next) return;
    const p = reduce ? 1 : (performance.now() - t0) / 1000 / D, at = moveAt(before && before.pose, now.pose, p, kind), old = at.old && before && made.get(before.key);
    pose = at.pose; shown = at.old && old ? before.key : keyOf(now); paint(old || next, pose, performance.now() / 1000); };

  const lean = (e) => { if (e.pointerType === 'mouse') { mx = (e.clientX / innerWidth) * 2 - 1; my = (e.clientY / innerHeight) * 2 - 1; } };
  const far = new IntersectionObserver((es) => { const n = es[es.length - 1].isIntersecting; if (n === near) return; near = n; if (n) load(); else release(); }, { rootMargin: '800px 0px' });
  const eye = new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; }), ro = new ResizeObserver(size);
  const stop = () => { if (gone) return; gone = true; gsap.ticker.remove(frame); far.disconnect(); eye.disconnect(); ro.disconnect(); removeEventListener('pointermove', lean); release(); };
  if (live) { gsap.ticker.add(frame); far.observe(el); eye.observe(el); ro.observe(el); if (!reduce && !calm) addEventListener('pointermove', lean, { passive: true }); } else poster(now);
  return {
    el, stop,
    /** The next moment: { m, skins, pose }. time = seconds of the change, slide = a new slide (not only a step). */
    show(x, { time = 1.2, slide = false } = {}) { const swap = !!shown && shown !== keyOf(x); before = pose && shown ? { pose, key: shown } : null; now = x; D = Math.max(0.05, time); kind = { swap, slide, move: set.move };
      if (!live || el.classList.contains('co-flat')) { poster(x); return; }
      moving = false; if (near) load(); },
    /** Loads an object before its turn. */
    ready(x) { if (live && near && x) prepare(x).catch(() => {}); },
    /** Draws one moment straight away, for a video: from one thing to another, p from 0 to 1, t seconds in. */
    async at(from, to, p, t, o = {}) { moving = false; const a = from && (await prepare(from)), b = await prepare(to), r = moveAt(from && from.pose, to.pose, p, { swap: !!from && keyOf(from) !== keyOf(to), move: set.move, ...o }); paint(r.old && a ? a : b, r.pose, t); return scene && scene.canvas; },
  };
}
