/* ================= WHERE THE POINTS OF A 3D TOUR STAND =================
   The setting "Where the points stand" of a 3D tour: the model on a small stage. Pick a point's name, turn the model, tap
   the place. Kept on the point as at = [x, y, z, nx, ny, nz] (turn3dgl.js pick). */
import './modelpanel.css';
import { h, plain } from './core';
import { modelOf, pointAt } from './modelsections';
import { modelStage } from './modelstage';

export function modelPlaces(cfg, obj, { from, list, onChange }) {
  const box = h('div', { class: 'mpl' }); let sel = 0, stage = null, was = '', pins = [], names = '';
  const points = () => (Array.isArray(obj[list]) ? obj[list] : []);
  const chips = h('div', { class: 'mpl-chips', role: 'group', 'aria-label': 'Choose the point to place' }), note = h('p', { class: 'hint', role: 'status', style: 'margin:0' }), view = h('div', { class: 'mpl-view' }), over = h('div', { class: 'mpl-pins' });
  const say = () => { const p = points()[sel]; note.textContent = !points().length ? 'Add a point in the list below first.' : p && pointAt(p) ? 'Tap another place to move this point.' : 'Drag to turn the model, then tap the place for this point.'; };
  const place = () => pins.forEach(({ el, p }) => { const at = pointAt(p), q = at && stage && stage.spot(at); el.hidden = !q; if (q) { el.style.left = q.x * 100 + '%'; el.style.top = q.y * 100 + '%'; el.style.opacity = q.front ? '1' : '.25'; } });
  const draw = () => {
    const P = points(); names = JSON.stringify(P.map((p) => [plain(p.title), !!pointAt(p)])); sel = Math.min(sel, Math.max(0, P.length - 1));
    chips.replaceChildren(...P.map((p, i) => h('button', { type: 'button', class: 'chip' + (i === sel ? ' on' : ''), 'aria-pressed': String(i === sel), onclick: () => { sel = i; draw(); if (pointAt(p) && stage) stage.focus(pointAt(p)); } }, (i + 1) + '. ' + (plain(p.title) || 'Point') + (pointAt(p) ? ' ✓' : ''))));
    pins = P.map((p, i) => ({ p, el: h('span', { class: 'mpl-pin' + (i === sel ? ' on' : ''), text: String(i + 1) }) })); over.replaceChildren(...pins.map((x) => x.el)); say(); place();
  };
  const open = () => {
    const id = obj[from] || ''; if (id === was) return; was = id; if (stage) stage.stop(); stage = null; view.replaceChildren();
    const m = modelOf(cfg, id); if (!m) { view.append(h('p', { class: 'hint', text: 'Choose a 3D model first.' })); return; }
    stage = modelStage(cfg, { spin: false, start: -28, tilt: 14, zoom: 1.25, label: 'The model. Drag to turn it, tap to place the chosen point.', onFrame: place });
    stage.onTap = (x, y) => { const p = points()[sel], at = p && stage.pick(x, y); if (!p) return; if (!at) { note.textContent = 'That is beside the model. Tap on the model itself.'; return; }
      p.at = at; const next = points().findIndex((q) => !pointAt(q)); if (next >= 0) sel = next; onChange(); draw(); stage.redraw(); };
    view.append(stage.el, over); stage.show({ m, skins: obj.skins });
    if (!stage.live) note.textContent = 'This browser can’t show 3D, so points can’t be placed here.';
  };
  box.append(chips, view, note); draw(); queueMicrotask(open);
  /* the model and the list of points are edited beside this: follow them */
  queueMicrotask(() => { const g = box.closest('.fields'); if (g) ['change', 'click', 'input'].forEach((n) => g.addEventListener(n, () => setTimeout(() => { open(); if (JSON.stringify(points().map((p) => [plain(p.title), !!pointAt(p)])) !== names) draw(); }))); });
  return box;
}
