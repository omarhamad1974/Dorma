/* ================= FREE LAYOUT (site) =================
   Section "Free layout" (freelayout.js): a grid with 12 columns on computers, 6 on tablets and 4 on phones; every box
   sits where the editor put it on each screen (CSS variables --fl-d / --fl-t / --fl-p hold its grid-area), later boxes
   on top. Arabic pages mirror by themselves. */
import { h, emphasize, eyebrowEl, buttonEl, mediaBox, iconSvg, hexOk, plain } from './core';
import { layoutFor, gridArea, rowsUsed } from './freelayout';
import './freelayout.css';

const num = (v, d, a, b) => { const n = +v; return v === '' || v == null || isNaN(n) ? d : Math.max(a, Math.min(b, n)); };

function boxEl(cfg, b) {
  const align = ['start', 'center', 'end'].includes(b.align) ? b.align : 'start', valign = ['start', 'center', 'end'].includes(b.valign) ? b.valign : 'center';
  const el = h('div', { class: 'fl-box fl-' + b.kind + ' fa-' + align + ' fv-' + valign, 'data-fb': b.id || '' });
  if (b.kind === 'text') {
    const size = ['xl', 'l', 'm', 's', 'xs'].includes(b.size) ? b.size : 'l';
    const tag = size === 'xl' || size === 'l' ? 'h2' : size === 'm' ? 'h3' : 'p';
    el.append(h(tag, { class: 'fl-t fl-' + size, html: emphasize(plain(b.text)).replace(/\n/g, '<br>') }));
    if (hexOk(b.color)) el.style.setProperty('--fl-c', b.color);
  } else if (b.kind === 'picture') {
    if (b.media) { const m = mediaBox(cfg, b.media, { ratio: 1, res: 1400, cls: 'fl-ph' }); el.append(m); }
    else el.append(h('div', { class: 'fl-empty', 'aria-hidden': 'true' }));
    if (b.fit === 'contain') el.classList.add('fl-contain');
    if (b.round !== false) el.classList.add('fl-round');
  } else if (b.kind === 'button') {
    const btn = buttonEl(cfg, b.button, 'more fl-btn'); if (btn) el.append(btn);
  } else if (b.kind === 'shape') {
    const sh = ['rect', 'round', 'circle', 'line', 'ring'].includes(b.shape) ? b.shape : 'round';
    el.classList.add('fl-sh-' + sh); el.setAttribute('aria-hidden', 'true');
    el.style.setProperty('--fl-c', hexOk(b.color) ? b.color : 'var(--accent)');
    el.style.setProperty('--fl-o', String(num(b.opacity, 0.25, 0, 1)));
    if (b.panel) el.classList.add('fl-panel');
  } else if (b.kind === 'icon') {
    const svg = b.icon ? iconSvg(cfg, b.icon) : '';
    if (svg) el.append(h('span', { class: 'fl-ic', html: svg, 'aria-hidden': 'true' }));
    if (hexOk(b.color)) el.style.setProperty('--fl-c', b.color);
  }
  return el;
}

export function freeLayoutSection(cfg, sec) {
  const boxes = (sec.boxes || []).filter((b) => b && !b.hidden);
  const w = h('div', { class: 'wrap' });
  const eb = eyebrowEl('', sec.eyebrow), head = h('div', { class: 'fl-head', 'data-rv': '' });
  if (eb) head.append(eb); if (sec.title) head.append(h('h2', { class: 'h2', text: sec.title }));
  if (head.children.length) w.append(head);
  const grid = h('div', { class: 'fl-grid', 'data-rv': '' });
  grid.style.setProperty('--fl-row', num(sec.rowH, 64, 16, 400) + 'px');
  grid.style.setProperty('--fl-row-p', num(sec.rowPhone, 56, 16, 400) + 'px');
  grid.style.setProperty('--fl-gap', num(sec.gap, 16, 0, 80) + 'px');
  grid.style.setProperty('--fl-rows-d', String(rowsUsed(boxes, 'desk')));
  const places = { d: new Map(layoutFor(boxes, 'desk').map((x) => [x.box, x.p])), t: new Map(layoutFor(boxes, 'tab').map((x) => [x.box, x.p])), p: new Map(layoutFor(boxes, 'phone').map((x) => [x.box, x.p])) };
  boxes.forEach((b, i) => {
    const el = boxEl(cfg, b); el.style.zIndex = String(i + 1);
    ['d', 't', 'p'].forEach((k) => { const p = places[k].get(b); if (p) el.style.setProperty('--fl-' + k, gridArea(p)); else el.classList.add('fl-off-' + k); });
    grid.append(el);
  });
  if (!boxes.length) grid.append(h('p', { class: 'lede', text: '' }));
  w.append(grid);
  return h('section', { class: 'sec fl-sec' }, w);
}
