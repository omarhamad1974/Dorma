/* ================= SITE: THE CHECKLIST AS A PUZZLE (rules: puzzle.js) =================
   Every piece is a real tick box: the board only shows what the boxes say. */
import './puzzle.css';
import { gsap } from 'gsap';
import { h, ui, plain, svgEl, reduce } from './core';
import { KNOB, sideKnobs, boardCols, piecePath, pieceColour } from './puzzle';

const PATHS = [piecePath(0), piecePath(1)], K = KNOB + 5, VB = `${-K} ${-K} ${100 + K * 2} ${100 + K * 2}`;
/** picked(key) = is it chosen; change(key, on) keeps it. -> the element that stands in for the list of tick boxes */
export function puzzleBoard(rows, sec, { id, icon, picked, change, label }) {
  const board = h('div', { class: 'pz-board' }), tray = h('div', { class: 'pz-tray' }), hint = h('p', { class: 'pz-hint' });
  const root = h('div', { class: 'pz' + (sec.pieceColours === 'site' ? ' pz-site' : ''), role: 'group', 'aria-label': label }, board, hint, tray);
  const slot = h('span', { class: 'pz-slot', 'aria-hidden': 'true' }), draw = (el, sides) => { if (el._s === sides) return; el._s = sides; el.classList.toggle('pz-lr', !!sides); el.querySelectorAll(':scope>svg>path').forEach((p) => p.setAttribute('d', PATHS[sides])); };
  slot.append(svgEl(`<svg viewBox="${VB}"><path/></svg>`), h('i', { text: '+' }));
  const pieces = rows.map((r, i) => { const box = h('input', { type: 'checkbox', id: `${id}-${i}` }), c = pieceColour(r, i, sec.pieceColours || '');
    const el = h('label', { class: 'pz-p', for: `${id}-${i}` }, box, svgEl(`<svg viewBox="${VB}" aria-hidden="true"><path class="u"/><path class="t"/></svg>`), h('span', { class: 'pz-in' }, icon(r), h('b', { text: r.title }), sec.showText && r.text ? h('small', { text: r.text }) : null), h('i', { class: 'pz-mark', 'aria-hidden': 'true' }));
    if (c.color) { el.style.setProperty('--pc', c.color); el.style.setProperty('--pi', c.ink); } el.style.setProperty('--tilt', [-5, 4, -3, 6][i % 4] + 'deg');
    box.checked = picked(r.key); box.addEventListener('change', () => { change(r.key, box.checked); lay(true, el); }); return { el, box }; });
  let cols = 2; const order = pieces.filter((p) => p.box.checked); /* chosen ones keep the order they were picked in */
  function lay(move, from) {
    const was = move && !reduce ? pieces.map((p) => p.el.getBoundingClientRect()) : null, on = document.activeElement;
    if (from) { const p = pieces.find((x) => x.el === from), at = order.indexOf(p); if (p.box.checked && at < 0) order.push(p); if (!p.box.checked && at >= 0) order.splice(at, 1); }
    const rest = pieces.filter((p) => !order.includes(p)); board.style.setProperty('--now', String(Math.min(cols, order.length + (rest.length ? 1 : 0))));
    order.forEach((p, i) => { p.el.classList.add('on'); draw(p.el, sideKnobs(i, cols)); }); rest.forEach((p, i) => { p.el.classList.remove('on'); draw(p.el, i % 2); });
    draw(slot, sideKnobs(order.length, cols)); board.replaceChildren(...order.map((p) => p.el), ...(rest.length ? [slot] : [])); tray.replaceChildren(...rest.map((p) => p.el));
    hint.textContent = !rest.length ? '' : plain(sec.pickLabel) || ui('Tap a piece to add it'); tray.hidden = !rest.length; hint.hidden = !rest.length;
    if (on && on !== document.activeElement && root.contains(on)) on.focus({ preventScroll: true });
    if (was) pieces.forEach((p, i) => { const a = was[i], b = p.el.getBoundingClientRect(), dx = a.left + a.width / 2 - b.left - b.width / 2, dy = a.top + a.height / 2 - b.top - b.height / 2; if (Math.abs(dx) + Math.abs(dy) < 2) return; const mine = p.el === from;
      p.el.style.zIndex = mine ? '3' : ''; gsap.fromTo(p.el, { x: dx, y: dy, scale: a.width / b.width }, { x: 0, y: 0, scale: 1, duration: mine ? .55 : .4, ease: mine ? 'back.out(1.25)' : 'power3.out', overwrite: true, clearProps: 'transform,zIndex' }); });
  }
  lay(false); let last = 0;
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => { const w = root.clientWidth; if (!w || w === last) return; last = w; const c = boardCols(w); root.style.setProperty('--cols', String(c)); if (c !== cols) { cols = c; lay(false); } }).observe(root);
  return root;
}
