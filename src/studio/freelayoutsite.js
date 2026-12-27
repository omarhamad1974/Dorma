/* ================= FREE LAYOUT (site) =================
   Section "Free layout" (freelayout.js): a grid with 12 columns on computers, 6 on tablets and 4 on phones; every box
   sits where the editor put it on each screen (CSS variables --fl-d / --fl-t / --fl-p hold its grid-area), later boxes
   on top. Arabic pages mirror by themselves. */
import { h, emphasize, eyebrowEl, buttonEl, mediaBox, mediaItem, iconSvg, hexOk, plain, runAction, siteMode } from './core';
import { layoutFor, gridArea, rowsUsed, growsTall, SHAPE_IDS, FRAME_IDS } from './freelayout';
import { shapeSvg } from './frames';
import { logoBlock } from './extras';
import { modelOf, stageSettings } from './modelsections';
import { modelStage } from './modelstage';
import './freelayout.css';
import './frames.css';

const num = (v, d, a, b) => { const n = +v; return v === '' || v == null || isNaN(n) ? d : Math.max(a, Math.min(b, n)); };

/* Draws a whole section inside a box; site.js hands it over (importing it here would be a circle). */
let inner = null;
export const setInner = (fn) => { inner = fn; };
/** The section a box shows: its saved section, or a flow on its own. */
function innerSection(cfg, b, sid) {
  if (b.kind === 'flow') return b.flowId ? { id: sid + '-' + b.id, type: 'flowStrip', num: '', eyebrow: '', title: '', flowId: b.flowId, display: b.display || '' } : null;
  const s = ((cfg && cfg.__inside) || {})[b.blockId]; return s ? { ...s, id: sid + '-' + b.id } : null;
}

function boxEl(cfg, b, sid, dispose) {
  const align = ['start', 'center', 'end'].includes(b.align) ? b.align : 'start', valign = ['start', 'center', 'end'].includes(b.valign) ? b.valign : 'center';
  const el = h('div', { class: 'fl-box fl-' + b.kind + ' fa-' + align + ' fv-' + valign, 'data-fb': b.id || '' });
  if (b.kind === 'text') {
    const size = ['xl', 'l', 'm', 's', 'xs'].includes(b.size) ? b.size : 'l';
    const tag = size === 'xl' || size === 'l' ? 'h2' : size === 'm' ? 'h3' : 'p';
    el.append(h(tag, { class: 'fl-t fl-' + size, html: emphasize(plain(b.text)).replace(/\n/g, '<br>') }));
    if (hexOk(b.color)) el.style.setProperty('--fl-c', b.color);
    if (['panel', 'pop', 'soft'].includes(b.chip)) el.classList.add('fl-chip', 'fl-chip-' + b.chip); // a small card behind the words (badges)
    if (b.pad) el.classList.add('fl-pad'); // a margin inside the card behind it (Da Vinci)
  } else if (b.kind === 'picture') {
    // Use the cut-out: the subject alone (Library → the picture → Cut out the subject), standing on the box's bottom edge
    const m = b.media ? mediaItem(cfg, b.media) : null, cut = b.cut && m && typeof m.cutout === 'string' && m.cutout;
    if (cut) { el.classList.add('fl-cut'); el.append(h('img', { class: 'fl-subject', src: m.cutout, alt: plain(m.alt || m.title || ''), loading: 'lazy', decoding: 'async' })); }
    else if (b.media) { const mb = mediaBox(cfg, b.media, { ratio: 1, res: 1400, cls: 'fl-ph' }); el.append(mb); }
    else el.append(h('div', { class: 'fl-empty', 'aria-hidden': 'true' }));
    if (!cut) {
      if (b.fit === 'contain') el.classList.add('fl-contain');
      const fr = FRAME_IDS.includes(b.frame) ? b.frame : '';
      if (fr) el.classList.add('pf', 'pf-' + fr); else if (b.round !== false) el.classList.add('fl-round');
      if (b.outline) el.classList.add('pf-line'); // a thin outline just outside the frame
    }
    if (b.decor) el.setAttribute('aria-hidden', 'true');
  } else if (b.kind === 'model') {
    // one 3D stand per box: it loads near the screen and gives its memory back when far away (modelstage.js)
    const m = modelOf(cfg, b.model);
    if (m) { const stage = modelStage(cfg, { ...stageSettings(b), dispose, label: plain(m.title) || plain(m.label) }); stage.show({ m, skins: b.skins }); el.append(stage.el); }
    else el.append(h('div', { class: 'fl-empty', 'aria-hidden': 'true' }));
  } else if (b.kind === 'button') {
    const btn = buttonEl(cfg, b.button, 'more fl-btn'); if (btn) el.append(btn); if (b.mid) el.classList.add('fl-mid'); // under centred words: in the middle on phones
  } else if (b.kind === 'buttons') {
    const row = h('div', { class: 'fl-btns' + (b.stack ? ' is-stack' : '') });
    (b.items || []).filter((x) => x && !x.hidden).forEach((x) => { const btn = buttonEl(cfg, x.button, x.look === 'link' ? 'arrow-link' : 'more fl-btn'); if (btn) row.append(btn); });
    if (row.children.length) el.append(row);
  } else if (b.kind === 'logo') {
    el.append(logoBlock(cfg, { version: b.version || 'auto', size: b.size || 120, phone: b.phone || 0, align, in: 'none', loop: b.loop || 'none', action: b.action }, { tone: siteMode(cfg) === 'light' ? 'light' : 'dark', cls: 'lb fl-lb' }));
  } else if (b.kind === 'flow' || b.kind === 'saved') {
    const s = innerSection(cfg, b, sid), made = s && inner ? inner(cfg, s) : null;
    if (made) { made.classList.add('fl-in'); el.append(made); }
  } else if (b.kind === 'shape') {
    const sh = SHAPE_IDS.includes(b.shape) ? b.shape : 'round';
    el.classList.add('fl-sh-' + sh); el.setAttribute('aria-hidden', 'true');
    const svg = shapeSvg(sh); if (svg) el.append(h('span', { class: 'fl-svg', html: svg }));
    el.style.setProperty('--fl-c', hexOk(b.color) ? b.color : 'var(--accent)');
    el.style.setProperty('--fl-o', String(num(b.opacity, 0.25, 0, 1)));
    if (b.panel) el.classList.add('fl-panel');
  } else if (b.kind === 'icon') {
    const svg = b.icon ? iconSvg(cfg, b.icon) : '';
    if (svg) el.append(h('span', { class: 'fl-ic', html: svg, 'aria-hidden': 'true' }));
    if (hexOk(b.color)) el.style.setProperty('--fl-c', b.color);
  }
  /* a picture or words that open something (Da Vinci's service names and pictures) */
  if ((b.kind === 'text' || b.kind === 'picture') && b.action && b.action.type && b.action.type !== 'none') {
    const go = () => runAction(cfg, b.action), t = b.kind === 'text' ? el.querySelector('.fl-t') : null;
    el.classList.add('fl-go'); el.addEventListener('click', go);
    if (t) { const k = h('button', { type: 'button', class: 'fl-link' }); k.append(...t.childNodes); t.append(k); } // the words are the button; the picture is an extra way in
  }
  return el;
}

/** @param {{ dispose?: (f: () => void) => void }} [o] */
export function freeLayoutSection(cfg, sec, { dispose } = {}) {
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
    const el = boxEl(cfg, b, sec.id, dispose); el.style.zIndex = String(i + 1);
    ['d', 't', 'p'].forEach((k) => { const p = places[k].get(b); if (p) el.style.setProperty('--fl-' + k, gridArea(p)); else el.classList.add('fl-off-' + k); });
    grid.append(el);
  });
  if (boxes.some(growsTall)) grid.classList.add('fl-grow'); // rows grow with a form, an open question, a flow…
  if (!boxes.length) grid.append(h('p', { class: 'lede', text: '' }));
  w.append(grid);
  return h('section', { class: 'sec fl-sec' }, w);
}
