/* ================= A 3D MODEL YOU CAN TURN =================
   One Library model on a small stage: it turns slowly by itself, and by dragging. Used in the Library (modelpanel.js).
   modelShot() takes a still picture of it (transparent), for its tile. The drawing is turn3dgl.js, loaded on demand. */
import { h, mediaUrl, reduce } from './core';
import { turn3dSettings } from './turn3d';
import { skinPictures, standing } from './turn3dsite';

const settings = (m) => standing(turn3dSettings({ kind: 'model', tilt: 12, start: -28 }), m);
const open = async (cfg, m) => { const S = settings(m), [gl, skins] = await Promise.all([import('./turn3dgl'), skinPictures(cfg, m)]); return { S, scene: await gl.scene3d({ S, url: mediaUrl(m), skins }) }; };

/** @returns {{ el: HTMLElement, redraw: () => void, angle: () => number, stop: () => void }} */
export function modelView(cfg, m, { onError = () => {} } = {}) {
  const el = h('div', { class: 'mv', tabindex: '0', role: 'img', 'aria-label': 'The 3D model. Drag, or use the left and right arrows, to turn it.' }, h('span', { class: 'mv-wait', text: 'Opening the model…' }));
  let cur = null, S = settings(m), turn = S.start, spin = !reduce, held = false, x0 = 0, raf = 0, run = 0, gone = false, last = 0;
  const paint = () => { if (cur && el.clientWidth) { cur.size(el.clientWidth, el.clientHeight); cur.draw({ turn, tilt: S.tilt, x: 0, y: 0, k: Math.min(1.25, cur.view().w * 0.42) }); } };
  const tick = (t) => { if (gone) return; raf = requestAnimationFrame(tick); if (!el.isConnected) { if (last) stop(); return; } const dt = Math.min(60, t - last); last = t; if (spin && !held && cur) { turn += dt * 0.018; paint(); } };
  const load = async () => {
    const mine = ++run;
    try { const got = await open(cfg, m); if (gone || mine !== run) { got.scene.dispose(); return; } if (cur) cur.dispose(); cur = got.scene; S = got.S; el.replaceChildren(cur.canvas); paint(); }
    catch (e) { if (gone || mine !== run) return; console.warn('3D model could not open', e); if (cur) { cur.dispose(); cur = null; } el.replaceChildren(h('span', { class: 'mv-wait', text: 'This model can’t be shown here. The browser may have 3D switched off.' })); onError(e); }
  };
  const stop = () => { gone = true; cancelAnimationFrame(raf); ro.disconnect(); if (cur) cur.dispose(); cur = null; };
  el.addEventListener('pointerdown', (e) => { held = true; spin = false; x0 = e.clientX; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', (e) => { if (!held) return; turn += (e.clientX - x0) * 0.6; x0 = e.clientX; paint(); });
  ['pointerup', 'pointercancel'].forEach((n) => el.addEventListener(n, () => { held = false; }));
  el.addEventListener('keydown', (e) => { const d = e.key === 'ArrowLeft' ? -15 : e.key === 'ArrowRight' ? 15 : 0; if (!d) return; e.preventDefault(); spin = false; turn += d; paint(); });
  const ro = new ResizeObserver(paint); ro.observe(el); raf = requestAnimationFrame(tick); load();
  return { el, redraw: load, angle: () => turn, stop };
}

/** A still picture of the model at an angle: a transparent .webp, square. */
export async function modelShot(cfg, m, { turn = -28, size = 800 } = {}) {
  const { S, scene } = await open(cfg, m), dpr = Math.min(2, window.devicePixelRatio || 1);
  try {
    scene.size(size / dpr, size / dpr); scene.draw({ turn, tilt: S.tilt, x: 0, y: 0, k: 1.2 });
    const c = document.createElement('canvas'); c.width = c.height = size; c.getContext('2d').drawImage(scene.canvas, 0, 0, size, size);
    return await new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('no picture'))), 'image/webp', 0.85));
  } finally { scene.dispose(); }
}
