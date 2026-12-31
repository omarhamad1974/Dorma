/* ================= 3D OBJECT ON SCROLL · SITE =================
   Section type turn3d: a stage that stays on the screen while the words of each stop scroll past; the object turns and
   steps aside for them. Rules: turn3d.js. Without WebGL, with less motion asked for, in pre-rendered pages, or while it
   loads, a still picture stands there and every word is readable. */
import { gsap } from 'gsap';
import './turn3d.css';
import { h, buttonEl, deviceReduce, eyebrowEl, emphasize, mediaBox, mediaItem, mediaUrl, modelThumb, modelTone, reduce, richText, sceneCanvas } from './core';
import { modelOf } from './modelsections';
import { frameAt, hasObject, modelPlan, modelSkins, poseAt, stillOf, turn3dOk, turn3dSettings, turnPlan } from './turn3d';
import { scrub } from './tablesite';

const webgl = () => { try { return !!document.createElement('canvas').getContext('webgl2') || !!document.createElement('canvas').getContext('webgl'); } catch { return false; } };
const isPhone = () => matchMedia('(max-width: 767px)').matches;

/** A Library picture ready to be put on the object: { image, ratio } or null. */
export async function picture(cfg, id, most = 2048) {
  const m = id && mediaItem(cfg, id); if (!m) return null;
  if (m.kind === 'scene') { const c = sceneCanvas(m.scene); return { image: c, ratio: c.width / c.height }; }
  const u = m.kind === 'image' && mediaUrl(m); if (!u) return null;
  const im = new Image(); im.crossOrigin = 'anonymous'; im.decoding = 'async'; im.src = u;
  try { await im.decode(); } catch { return null; }
  /* very large pictures are brought down: phones refuse them as textures */
  const k = Math.min(1, most / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return { image: c, ratio: c.width / c.height };
}

const ease3 = (t) => t * t * (3 - 2 * t);
/** The pictures for a model's surfaces, ready to draw (turn3dgl.js model). */
export async function skinPictures(cfg, m, sec) {
  const parts = new Map(((m && m.parts) || []).map((p) => [p.name, p])), out = {};
  await Promise.all(Object.entries(modelSkins(m, sec)).map(async ([k, s]) => { const p = await picture(cfg, s.media); if (p) out[k] = { ...p, surface: (parts.get(k) || {}).ratio || 0, fit: s.fit, color: s.color }; }));
  return out;
}
/** The section's settings with what the model itself says about how it stands. */
export const standing = (S, m) => { const stands = S.stands || (m && m.stands) || ''; return { ...S, stands, tilt: S.tilt + (stands === 'table' ? 26 : 0) }; };

export function turn3dSection(cfg, sec, { dispose = () => {} } = {}) {
  const S0 = turn3dSettings(sec), S = S0.kind === 'model' ? standing(S0, modelOf(cfg, sec.model)) : S0, n = S.stops.length;
  const live = hasObject(sec) && !window['__DORMA_PRERENDER__'] && turn3dOk({ webgl: webgl(), reduce: reduce || deviceReduce, saveData: !!(navigator['connection'] && navigator['connection'].saveData), phone: isPhone(), phones: S.phones, kind: S.kind });
  const still = stillOf(sec), box = still ? mediaBox(cfg, still, { ratio: 1, res: 1200, cls: 't3-still' }) : S.kind === 'model' && modelThumb(modelOf(cfg, sec.model)) ? h('div', { class: 't3-still' }, h('img', { src: modelThumb(modelOf(cfg, sec.model)), alt: '', loading: 'lazy', decoding: 'async' })) : null;
  const stage = h('div', { class: 't3-stage', 'aria-hidden': 'true' }, box);
  const stops = S.stops.map((s, i) => {
    const w = h('div', { class: 't3-words' });
    if (!i) { const eb = eyebrowEl('', sec.eyebrow); if (eb) w.append(eb); }
    if (s.title) w.append(h('h2', { class: 'h2', html: emphasize(s.title) }));
    if (s.text) w.append(richText('p', { class: 'lede' }, s.text));
    const b = buttonEl(cfg, s.button); if (b) w.append(h('div', { class: 't3-btn' }, b));
    return h('div', { class: 't3-stop t3-' + s.side }, h('div', { class: 'wrap' }, w));
  });
  const root = h('section', { class: 't3' + (live ? ' t3-live' : ' t3-flat') + (n < 2 ? ' t3-one' : '') + (box ? '' : ' t3-bare'), 'data-kind': S.kind }, stage, h('div', { class: 't3-stops' }, stops),
    sec.credit ? h('div', { class: 't3-credit' }, h('div', { class: 'wrap' }, richText('p', {}, sec.credit))) : null);
  if (live) root._after = () => start(cfg, sec, S, root, stage, dispose);
  return root;
}

/** Starts when the section comes near; the still picture gives way once the object is drawn. */
function start(cfg, sec, S, root, stage, dispose) {
  let on = true, near = false, seen = false, busy = false, progress = 0;
  const plan = turnPlan(S.stops, S), want = { x: 0, y: 0 }, at = { turn: plan[0], side: poseAt(S, 0, plan).side, zoom: S.stops[0].zoom, under: poseAt(S, 0, plan).under, px: 0, py: 0, t: 0 };
  const who = modelPlan(S.stops), cast = new Map(); let flip = null, shown = -1; // other models at later stops
  let scene = null, spin = null, frames = null, size = () => {};
  const fail = (e) => { console.warn('3D object could not load', e); root.classList.replace('t3-live', 't3-flat'); stop(); };
  const load = async () => {
    if (busy) return; busy = true;
    try {
      if (S.kind === 'video') {
        const m = mediaItem(cfg, sec.video), url = m && m.kind === 'video' && !m.embed ? mediaUrl(m) : ''; if (!url) throw new Error('no video');
        const { readFrames } = await import('./turn3dframes'); if (!on) return;
        const cv = document.createElement('canvas'); cv.className = 't3-canvas t3-spin' + (S.soft ? ' soft' : '');
        const c2 = cv.getContext('2d'); let last = null;
        const put = (f) => { if (f && f !== last) { last = f; c2.drawImage(f, 0, 0); } };
        const phone = isPhone();
        const first = ({ frame, w, h: hh }) => { if (!on) return; cv.width = w; cv.height = hh; put(frame); stage.append(cv); spin = { cv, put, ratio: w / hh }; size(); root.classList.add('t3-on'); };
        frames = (await readFrames(url, phone ? Math.min(36, S.frames) : S.frames, { max: phone ? 640 : 900, onFirst: first, alive: () => on })).frames;
      } else {
        const [gl, art, back] = await Promise.all([import('./turn3dgl'), S.kind === 'model' ? null : picture(cfg, sec.art), S.kind === 'model' ? null : picture(cfg, sec.art2)]); if (!on) return;
        const m = S.kind === 'model' ? modelOf(cfg, sec.model) : null;
        const skins = m ? await skinPictures(cfg, m, sec) : {}; if (!on) return;
        const sc = await gl.scene3d({ S, art, back, url: m ? mediaUrl(m) : '', skins, tone: modelTone(cfg) }); if (!on) { sc.dispose(); return; }
        scene = sc; sc.canvas.className = 't3-canvas'; stage.append(sc.canvas); size(); frame(0, 16); root.classList.add('t3-on'); if (m) void more(gl, sc.current());
      }
    } catch (e) { if (on) fail(e); }
  };
  /* the models of the later stops are made ready one after the other, once the first one stands there */
  const more = async (gl, first) => {
    cast.set(-1, { o: first, tilt: S.tilt });
    for (const i of new Set(who)) { if (i < 0) continue; const st = S.stops[i], m = modelOf(cfg, st.model); if (!m) continue;
      try { const S1 = standing({ ...S, stands: '', tilt: turn3dSettings(sec).tilt }, m), skins = await skinPictures(cfg, m, st); if (!on || !scene) return; const o = await scene.add({ S: S1, url: mediaUrl(m), skins }); if (!on || !scene) return; cast.set(i, { o, tilt: S1.tilt }); }
      catch (e) { console.warn('A 3D model at a stop could not load', e); } }
  };
  let W = 0, H = 0;
  size = () => { W = stage.clientWidth; H = stage.clientHeight; if (scene && W && H) scene.size(W, H); };
  /* the object follows the scroll a moment later, so it feels heavy */
  const frame = (_t, dt) => {
    if (!on || !seen && _t || !W) return;
    const p = poseAt(S, progress, plan), k = 1 - Math.pow(0.0022, Math.min(100, dt) / 1000), rtl = document.documentElement.dir === 'rtl' ? -1 : 1, phone = W < 768, mySize = (phone && S.sizePhone) || S.size;
    at.turn += (p.turn - at.turn) * k; at.side += (p.side - at.side) * k; at.zoom += (p.zoom - at.zoom) * k; at.under += (p.under - at.under) * k; at.px += (want.x - at.px) * k; at.py += (want.y - at.py) * k; at.t += dt / 1000;
    const float = Math.sin(at.t * 1.1) * 0.018;
    if (scene) {
      const to = who[Math.round(Math.max(0, Math.min(1, progress)) * (S.stops.length - 1))];
      if (!flip && to !== shown && cast.has(to)) flip = { to, t: 0, done: false };
      let k2 = 1, extra = 0; if (flip) { flip.t = Math.min(1, flip.t + dt / 640); const s = ease3(flip.t); k2 = 1 - 0.4 * Math.sin(Math.PI * s); if (!flip.done && s >= 0.5) { flip.done = true; shown = flip.to; scene.use(cast.get(shown).o); } extra = 180 * s - (flip.done ? 180 : 0); if (flip.t >= 1) flip = null; }
      const v = scene.view(), big = at.zoom * mySize * (phone ? Math.min(0.74, v.w * 0.42) : Math.min(1.12, v.w * 0.25));
      scene.draw({ turn: at.turn + extra + at.px * 10, tilt: (cast.has(shown) ? cast.get(shown).tilt : S.tilt) + at.py * 6, x: phone ? 0 : at.side * rtl * v.w * 0.235, y: phone ? v.h * 0.19 : v.h * (0.02 + 0.15 * at.under), k: big * k2 * (phone ? 1 : 1 - 0.28 * at.under), lift: float });
    } else if (spin) {
      if (frames) spin.put(frames[frameAt(at.turn, frames.length)]);
      const hh = Math.min(phone ? H * 0.46 : H * 0.72, (phone ? W * 0.86 : W * 0.44) / spin.ratio) * mySize * at.zoom * (phone ? 1 : 1 - 0.28 * at.under);
      spin.cv.style.height = hh + 'px'; spin.cv.style.width = hh * spin.ratio + 'px';
      spin.cv.style.transform = `translate(-50%,-50%) translate(${phone ? 0 : at.side * rtl * W * 0.235}px,${phone ? -H * 0.19 : -H * 0.15 * at.under}px)`;
    }
  };
  const io = new IntersectionObserver((es) => { near = near || es.some((e) => e.isIntersecting); if (near) load(); }, { rootMargin: '700px 0px' }); io.observe(root);
  const io2 = new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; }); io2.observe(root);
  const ro = new ResizeObserver(() => size()); ro.observe(stage); size();
  const move = (e) => { if (e.pointerType !== 'mouse') return; want.x = (e.clientX / innerWidth) * 2 - 1; want.y = (e.clientY / innerHeight) * 2 - 1; };
  if (S.pointer) root.addEventListener('pointermove', move);
  gsap.ticker.add(frame);
  /* on phones the words come up from below: they fade before they reach the object */
  const words = [...root.querySelectorAll('.t3-words')], clear = () => { if (W >= 768) return; const vh = innerHeight; words.forEach((w) => { const kids = [...w.children]; if (!kids.length) return; const t = kids[0].getBoundingClientRect().top; w.style.setProperty('--t3-o', String(Math.max(0, Math.min(1, (t - vh * 0.42) / (vh * 0.12))).toFixed(2))); }); };
  scrub(root, (p) => { progress = p; clear(); });
  function stop() { on = false; gsap.ticker.remove(frame); io.disconnect(); io2.disconnect(); ro.disconnect(); root.removeEventListener('pointermove', move); if (scene) scene.dispose(); if (spin) spin.cv.remove(); scene = null; spin = null; frames = null; }
  dispose(stop);
}
