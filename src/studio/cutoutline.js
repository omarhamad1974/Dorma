/* ================= STUDIO: YOUR OWN OUTLINE FOR A STICKER =================
   Reads an SVG file (cutreveal.js readOutline: only the path numbers are kept, never the file) and brings its box close around the shape. */
import { h } from './core';
import { outlineOf, readOutline } from './cutreveal';

const NS = 'http://www.w3.org/2000/svg';
/** The box around the shape itself: a drawing often has empty space around it. */
function tight(o) {
  const svg = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); p.setAttribute('d', o.d); svg.append(p); svg.setAttribute('style', 'position:absolute;width:0;height:0;visibility:hidden'); document.body.append(svg);
  try { const b = p.getBBox(); return b.width > 0 && b.height > 0 ? { d: o.d, box: [b.x, b.y, b.width, b.height].map((v) => Math.round(v * 1000) / 1000) } : o; } catch { return o; } finally { svg.remove(); }
}
export function cutOutline(obj, key, onChange) {
  const box = h('div', { class: 'cut-outline', style: 'display:flex;flex-wrap:wrap;gap:12px;align-items:center' }), note = h('p', { class: 'hint', role: 'status', style: 'flex-basis:100%;margin:0' });
  const file = h('input', { type: 'file', accept: '.svg,image/svg+xml', hidden: true });
  file.addEventListener('change', async () => { const f = file.files && file.files[0]; file.value = ''; if (!f) return; const r = readOutline(await f.text()); if (!r.outline) { note.textContent = r.issue; return; } obj[key] = tight(r.outline); onChange(); draw(); });
  const draw = (said = '') => {
    const o = obj[key] && outlineOf({ shape: 'own', outline: obj[key] });
    box.replaceChildren(...[o && h('span', { style: 'width:72px;height:72px;flex:none', 'aria-hidden': 'true', html: `<svg xmlns="${NS}" viewBox="0 0 100 100"><g transform="translate(${o.x} ${o.y}) scale(${o.k})"><path d="${o.d}" fill="currentColor"/></g></svg>` }),
      h('button', { class: 'btn', type: 'button', text: o ? 'Choose another SVG file' : 'Choose an SVG file', onclick: () => file.click() }), o && h('button', { class: 'btn', type: 'button', text: 'Remove', onclick: () => { obj[key] = null; onChange(); draw(); } }), file, note].filter(Boolean));
    note.textContent = said || (o ? 'The cutter follows this outline.' : 'One closed shape works best, for example the outline of your logo. Until you choose one, the sticker is round.');
  };
  draw(); return box;
}
