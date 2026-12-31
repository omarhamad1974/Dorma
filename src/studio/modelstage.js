/* ================= THE STAGE OF A 3D MODEL =================
   One canvas with one model at a time, for the sections in modelsite.js: it turns slowly by itself, by dragging and with
   the arrow keys, comes closer to a point, changes model with a quick turn, and can carry the visitor's own logo.
   A still picture stands there until it is drawn, and stays when 3D can't be shown (pre-rendered pages, no WebGL, data
   saving). With less motion asked for, nothing moves unless the visitor turns it.
   The drawing (turn3dgl.js) loads when the stage comes near, stops while it is off screen, and is given back to the
   browser when the visitor is far away (phones allow only a few 3D canvases at a time). */
import './modelsections.css';
import { gsap } from 'gsap';
import { h, ui, deviceReduce, mediaBox, mediaUrl, modelThumb, modelTone, reduce } from './core';
import { turn3dSettings } from './turn3d';
import { picture, skinPictures, standing } from './turn3dsite';
import { angleFor, logoPlace, offsetOf, swayStep } from './modelsections';
import { onLogo, visitorLogo } from './logopreviewsite';

const webgl = () => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } };
let can = null;
export const canDraw = () => { if (window['__DORMA_PRERENDER__'] || (navigator['connection'] && navigator['connection'].saveData)) return false; if (can == null) can = webgl(); return can; };

/** The visitor's logo laid out on every surface of a model. */
function logoSkins(m, logo) {
  const out = {}, bg = logo.light > 0.7 ? '#22252b' : '#ffffff';
  ((m && m.parts) || []).forEach((p) => { const r = p.ratio || 1, at = logoPlace(r, logo.w / logo.h), c = document.createElement('canvas'); c.width = at.w; c.height = at.h;
    const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, at.w, at.h); g.imageSmoothingQuality = 'high'; g.drawImage(logo.img, at.x, at.y, at.lw, at.lh);
    out[p.name] = { image: c, ratio: at.w / at.h, surface: r, fit: 'cover', color: bg }; });
  return out;
}

/**
 * @param {any} cfg
 * @param {{ start?: number, tilt?: number, size?: number, sizePhone?: number, shadow?: boolean, spin?: boolean, sway?: boolean, zoom?: number, tryLogo?: boolean, lean?: boolean, label?: string, enter?: boolean, fill?: number, dispose?: (f: () => void) => void, onFrame?: (s: any) => void, onTurn?: () => void }} o
 *   sizePhone: the size on phones (0 = as on computers); sway: turns from side to side instead of all the way round; lean: follows the mouse a little; enter: arrives with a turn; fill: how much of the stage it takes (1 = usual)
 * A thing to show: { m: Library model, skins } or { pic: Library picture } (drawn on a sheet).
 */
export function modelStage(cfg, o = {}) {
  const el = h('div', { class: 'ms', tabindex: '0', role: 'img', 'aria-label': o.label || ui('A 3D model. Drag, or use the left and right arrows, to turn it.') });
  const hint = h('span', { class: 'ms-hint', 'aria-hidden': 'true', text: ui('Drag to turn') });
  const live = canDraw(), still = reduce || deviceReduce, D2 = { start: -28, tilt: 10, size: 1, zoom: 1.5, ...o };
  let thing = null, scene = null, S0 = null, run = 0, gone = false, near = false, seen = false, W = 0, H = 0, busy = null;
  const made = new Map(); // key → the object, drawn already
  const at = { turn: D2.start, tilt: D2.tilt, k: 1, x: 0, y: 0, px: 0, py: 0, t: 0 }, want = { turn: D2.start, tilt: D2.tilt, k: 1, px: 0, py: 0, point: null };
  let spin = D2.spin !== false && !still, held = null, flip = null, dirty = true, touched = false, was = false, swung = 0;

  const settings = (x) => (x.m ? standing(turn3dSettings({ kind: 'model', tilt: 0, start: 0, shadow: D2.shadow !== false }), x.m) : turn3dSettings({ kind: 'sheet', tilt: 0, shadow: D2.shadow !== false }));
  const key = (x) => (x.m ? x.m.id + JSON.stringify(x.skins || '') : 'p:' + (x.pic || ''));
  const poster = (x) => { const old = el.querySelector('.ms-still'); if (old) old.remove(); const t = x.m && modelThumb(x.m);
    if (t) el.prepend(h('div', { class: 'ms-still' }, h('img', { src: t, alt: '', decoding: 'async' }))); else if (!x.m && x.pic) el.prepend(h('div', { class: 'ms-still ms-pic' }, mediaBox(cfg, x.pic, { ratio: 1, res: 900 }))); };
  const inputs = async (x) => { const S = settings(x); return { S, art: x.m ? null : await picture(cfg, x.pic), url: x.m ? mediaUrl(x.m) : '', skins: x.m ? await skinPictures(cfg, x.m, { skins: x.skins }) : {} }; };

  /** Draws the thing, or brings back the one drawn before. */
  const open = async (x) => {
    const k = key(x), i = await inputs(x);
    if (gone) return null;
    if (!scene) { const [gl] = await Promise.all([import('./turn3dgl')]), sc = await gl.scene3d({ ...i, tone: modelTone(cfg) }); if (gone || !near) { sc.dispose(); return null; }
      scene = sc; S0 = i.S; sc.canvas.className = 'ms-canvas'; el.append(sc.canvas); size(); made.set(k, { o: sc.current(), S: i.S, m: x.m }); }
    else if (!made.has(k)) { const sc = scene, got = await sc.add(i); if (gone || scene !== sc) return null; made.set(k, { o: got, S: i.S, m: x.m }); }
    const r = made.get(k); await dress(r); return r;
  };
  const dress = async (r) => { if (!D2.tryLogo || !scene || !r.m) return; const l = await visitorLogo(); if (!scene || r.logo === l) return; r.logo = l; if (l || r.dressed) scene.skin(r.o, l ? logoSkins(r.m, l) : {}); r.dressed = !!l; dirty = true; };
  const load = () => { if (!live || gone || !near || !thing) return; const mine = ++run, x = thing;
    busy = (busy || Promise.resolve()).then(() => (mine === run ? open(x) : null)).then((r) => { if (!r || gone || mine !== run || !scene) return;
      const first = !el.classList.contains('ms-on'); el.classList.add('ms-on');
      if (first || still) { scene.use(r.o); S0 = r.S; if (first && D2.enter && !still) { at.turn = want.turn - 200; at.k = 0.55; } } else flip = { t: 0, r, done: false };
      dirty = true;
    }).catch((e) => { console.warn('3D model could not open', e); if (mine === run) { if (scene) { scene.dispose(); scene = null; made.clear(); } el.classList.remove('ms-on'); el.classList.add('ms-flat'); } }); };
  const release = () => { run++; if (scene) { scene.dispose(); scene = null; } made.clear(); flip = null; el.classList.remove('ms-on'); };
  const size = () => { W = el.clientWidth; H = el.clientHeight; if (scene && W && H) scene.size(W, H); dirty = true; };

  const frame = (_t, dt) => {
    if (gone) return; if (el.isConnected) was = true; else if (was) { stop(); return; }
    if (!scene || !seen || !W || !H) return;
    const d = Math.min(80, dt), e = still ? 1 : 1 - Math.pow(0.004, d / 1000); at.t += d / 1000;
    if (spin && !held && !want.point) { want.turn += D2.sway ? swayStep(swung, swung += d / 1000) : d * 0.016; dirty = true; }
    let k2 = 1, extra = 0;
    if (flip) { flip.t = Math.min(1, flip.t + d / 620); const q = flip.t, s = q * q * (3 - 2 * q); k2 = 1 - 0.34 * Math.sin(Math.PI * s); extra = 180 * s; if (!flip.done && s >= 0.5) { flip.done = true; scene.use(flip.r.o); S0 = flip.r.S; } if (flip.done) extra -= 180; if (q >= 1) flip = null; dirty = true; }
    const near0 = Math.abs(want.turn - at.turn) + Math.abs(want.tilt - at.tilt) + 40 * (Math.abs(want.k - at.k) + Math.abs(want.px - at.px) + Math.abs(want.py - at.py));
    if (!dirty && near0 < 0.02) return; dirty = false;
    ['turn', 'tilt', 'k', 'px', 'py'].forEach((n) => { at[n] += (want[n] - at[n]) * e; });
    const v = scene.view(), base = Math.min(v.h * 0.4, v.w * 0.44) * ((innerWidth < 768 && D2.sizePhone) || D2.size) * (D2.fill || 1), k = base * at.k * k2;
    let x = 0, y = 0; const tilt = at.tilt + (S0 ? S0.tilt : 0) + at.py * 5, turn = at.turn + extra + at.px * 9;
    if (want.point) { const f = offsetOf(want.point, at.turn, tilt), g = Math.max(0, Math.min(1, (at.k - 1) / Math.max(0.01, D2.zoom - 1))); x = -f[0] * k * 0.8 * g; y = -f[1] * k * 0.8 * g; }
    at.x += (x - at.x) * (want.point ? 1 : e); at.y += (y - at.y) * (want.point ? 1 : e); if (Math.abs(at.x - x) + Math.abs(at.y - y) > 0.002) dirty = true;
    scene.draw({ turn, tilt, x: at.x, y: at.y + v.h * 0.02, k });
    if (o.onFrame) o.onFrame(api);
  };

  /* turning it by hand */
  const by = () => { spin = false; if (!touched) { touched = true; el.classList.add('ms-touched'); } if (o.onTurn) o.onTurn(); };
  const local = (e) => { const r = el.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  if (live) {
    el.addEventListener('pointerdown', (e) => { if (e.button) return; held = { x: e.clientX, y: e.clientY, far: 0 }; try { el.setPointerCapture(e.pointerId); } catch { /* gone already */ } el.classList.add('ms-held'); });
    el.addEventListener('pointermove', (e) => { if (!held) return; const dx = e.clientX - held.x, dy = e.clientY - held.y; held.x = e.clientX; held.y = e.clientY; held.far += Math.abs(dx) + Math.abs(dy); if (held.far < 5) return;
      by(); want.turn += dx * 0.55; at.turn += dx * 0.35; if (e.pointerType === 'mouse') want.tilt = Math.max(-8, Math.min(42, want.tilt + dy * 0.18)); dirty = true; });
    const up = (e) => { const tap = held && held.far < 5 && e.type === 'pointerup'; held = null; el.classList.remove('ms-held'); if (tap && api.onTap) api.onTap(...local(e)); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('keydown', (e) => { if (e.target !== el) return; const d = e.key === 'ArrowLeft' ? -20 : e.key === 'ArrowRight' ? 20 : 0; if (!d) return; e.preventDefault(); by(); want.turn += d; dirty = true; });
    el.append(hint);
  } else el.classList.add('ms-flat');
  const lean = (e) => { if (e.pointerType !== 'mouse' || held) return; want.px = (e.clientX / innerWidth) * 2 - 1; want.py = (e.clientY / innerHeight) * 2 - 1; };
  if (live && D2.lean && !still) addEventListener('pointermove', lean, { passive: true });

  const far = new IntersectionObserver((es) => { const n = es[es.length - 1].isIntersecting; if (n === near) return; near = n; if (n) load(); else release(); }, { rootMargin: '1200px 0px' });
  const eye = new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; dirty = true; });
  const ro = new ResizeObserver(size), offLogo = D2.tryLogo ? onLogo(() => { made.forEach((r) => { void dress(r); }); }) : null;
  const stop = () => { if (gone) return; gone = true; gsap.ticker.remove(frame); far.disconnect(); eye.disconnect(); ro.disconnect(); removeEventListener('pointermove', lean); if (offLogo) offLogo(); release(); };
  const api = {
    el, live, onTap: /** @type {null | ((x: number, y: number) => void)} */ (null),
    /** Shows a model or a picture; the one before turns away. */
    show(x, { turn } = {}) { if (!x || (thing && key(x) === key(thing))) return; thing = x; want.point = null; want.k = 1; if (turn != null) want.turn = turn; if (!scene || !el.classList.contains('ms-on')) poster(x); else setTimeout(() => { if (thing === x && !gone) poster(x); }, 400); load(); },
    /** Comes closer to a point on the model; null = the whole model again. */
    focus(p) { spin = false; want.point = p || null; want.k = p ? D2.zoom : 1; if (p) { want.turn = angleFor(p, want.turn); want.tilt = Math.max(4, Math.min(30, 6 + p[4] * 22)); } else want.tilt = D2.tilt; dirty = true; },
    spot: (p) => (scene ? scene.spot(p) : null), pick: (x, y) => (scene ? scene.pick(x * 2 - 1, 1 - y * 2) : null),
    angle: () => at.turn, ready: () => !!scene && el.classList.contains('ms-on'), redraw() { dirty = true; }, stop,
  };
  if (live) { gsap.ticker.add(frame); far.observe(el); eye.observe(el); ro.observe(el); }
  if (o.dispose) o.dispose(stop);
  return api;
}
