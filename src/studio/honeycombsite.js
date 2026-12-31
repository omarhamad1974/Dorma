/* ================= SITE: HONEYCOMB (honeycomb.js) =================
   combEl(cells, centre) = the hexagons. A cell: { el } (what stands in it, already a button or a box) and `data`. The
   places follow the width of the box, so it also fits a narrow column, a pop-up or a phone. */
import './honeycomb.css';
import { h } from './core';
import { combFor, HEX } from './honeycomb';

/** @param {HTMLElement[]} cells @param {HTMLElement | null} centre */
export function combEl(cells, centre = null) {
  const all = centre ? [centre, ...cells] : cells, box = h('div', { class: 'hxc' }); all.forEach((c) => { c.classList.add('hxc-i'); box.append(c); });
  if (centre) centre.classList.add('hxc-mid');
  let was = 0;
  const place = () => { const w = box.clientWidth; if (!w || w === was) return; was = w; const p = combFor(cells.length, !!centre, w), left = (w - p.w * p.size) / 2;
    box.classList.toggle('narrow', p.narrow); box.style.setProperty('--hx', p.size.toFixed(1) + 'px'); box.style.height = Math.ceil(p.h * p.size * HEX) + 'px';
    all.forEach((c, i) => { c.style.insetInlineStart = (left + p.cells[i].x * p.size).toFixed(1) + 'px'; c.style.top = (p.cells[i].y * p.size * HEX).toFixed(1) + 'px'; }); };
  if (typeof ResizeObserver !== 'undefined') { let seen = false; const ro = new ResizeObserver(() => { if (box.isConnected) seen = true; else if (seen) return ro.disconnect(); place(); }); ro.observe(box); }
  requestAnimationFrame(place); return box;
}
