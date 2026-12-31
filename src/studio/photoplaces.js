/* ================= STUDIO: WHERE THE POINTS STAND ON A PHOTO =================
   The setting for sections of photodetail.js: the whole picture, uncropped. Pick a point's name, tap its place. With
   `own` every entry has its own picture (the magnifying glass: where the lens starts). */
import './photoplaces.css';
import { h, plain, mediaItem, mediaNode } from './core';
import { placeOf, placedOn } from './photodetail';

/** @param {{ from?: string, list?: string, own?: boolean, onChange: () => void }} o */
export function photoPlaces(cfg, obj, { from = 'media', list = 'points', own = false, onChange }) {
  const box = h('div', { class: 'php' }); let sel = 0, was = '';
  const rows = () => (Array.isArray(obj[list]) ? obj[list] : []), picOf = (p) => (own ? p && p.media : obj[from]) || '', at = (p) => (own ? placeOf(p) : placedOn(p, picOf(p)));
  const chips = h('div', { class: 'php-chips', role: 'group', 'aria-label': 'Choose what to place' }), view = h('div', { class: 'php-view' }), note = h('p', { class: 'hint', role: 'status', style: 'margin:0' });
  const mark = () => JSON.stringify([obj[from], sel, rows().map((p) => [plain(p.title), p.media, p.at, p.on])]);
  const set = (p, x, y) => { p.at = [x, y].map((v) => Math.round(Math.max(0, Math.min(1, v)) * 1000) / 1000); if (!own) p.on = picOf(p); };
  const draw = () => {
    const P = rows(); sel = Math.min(sel, Math.max(0, P.length - 1)); const p = P[sel], id = own ? picOf(p) : obj[from];
    chips.replaceChildren(...P.map((q, i) => h('button', { type: 'button', class: 'chip' + (i === sel ? ' on' : ''), 'aria-pressed': String(i === sel), onclick: () => { sel = i; draw(); } }, (i + 1) + '. ' + (plain(q.title) || (own ? 'Photo' : 'Point')) + (at(q) ? ' ✓' : ''))));
    const m = id && mediaItem(cfg, id), node = m && m.kind !== 'video' ? mediaNode(cfg, id, { w: 960, hh: 600 }) : null; view.replaceChildren(); was = mark();
    if (!node) { note.textContent = own && !P.length ? 'Add a photo in the list below first.' : m ? 'Choose a photo: points can’t stand on a video.' : 'Choose a photo first.'; return; }
    node.removeAttribute('style'); node.removeAttribute('loading');
    const pins = (own ? (p ? [[p, sel]] : []) : P.map((q, i) => [q, i])).map(([q, i]) => { const a = at(q); return a && h('span', { class: 'php-pin' + (i === sel ? ' on' : ''), style: `left:${a[0] * 100}%;top:${a[1] * 100}%`, text: own ? '' : String(i + 1) }); }).filter(Boolean);
    const pad = h('button', { type: 'button', class: 'php-pad', 'aria-label': 'The photo. Tap to place the chosen point, or use the arrow keys.' }, node, ...pins);
    pad.addEventListener('click', (e) => { if (!p || !e.detail) return; const b = node.getBoundingClientRect(); set(p, (e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height); const next = own ? -1 : P.findIndex((q) => !at(q)); if (next >= 0) sel = next; onChange(); draw(); });
    pad.addEventListener('keydown', (e) => { const k = { ArrowLeft: [-0.01, 0], ArrowRight: [0.01, 0], ArrowUp: [0, -0.01], ArrowDown: [0, 0.01] }[e.key]; if (!k || !p) return; e.preventDefault(); const a = at(p) || [0.5, 0.5]; set(p, a[0] + k[0], a[1] + k[1]); onChange(); draw(); box.querySelector('.php-pad').focus(); });
    view.append(pad);
    const moved = !own && p && placeOf(p) && !at(p);
    note.textContent = !P.length ? 'Add a point in the list below first.' : moved ? 'This point was placed on another photo. Tap its place on this one.' : at(p) ? 'Tap another place to move it.' : own ? 'Tap where the magnifying glass stands at first.' : 'Tap the place for this point on the photo.';
  };
  box.append(chips, view, note); draw();
  /* the photo and the list are edited beside this: follow them */
  queueMicrotask(() => { const g = box.closest('.fields'); if (g) ['change', 'click', 'input'].forEach((n) => g.addEventListener(n, () => setTimeout(() => { if (mark() !== was) draw(); }))); });
  return box;
}
