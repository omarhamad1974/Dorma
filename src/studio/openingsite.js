/* ================= SITE: THE FOUR WEBSITE OPENINGS (rules: openings.js) ================= */
import './openings.css';
import { h, ui, buttonEl, mediaBox, mediaItem, runAction, reduce, hexOk } from './core';
import { isAction } from './tablemodel';
import { P, isFirst, rtl, title, eyebrow, lede } from './stylebits';
import { openingCards, boardPlan, startView, zoomAt, clampView, isDrag, stepTo, hallPosters } from './openings';
import { textMask } from './textmask';

const picture = (cfg, id, ratio, res = 1280) => (id && mediaItem(cfg, id) ? mediaBox(cfg, id, { ratio, res }) : null);
const goes = (sec, it) => !sec.hideButtons && !it.hideButtons && isAction(it.action);
const small = () => matchMedia('(max-width: 700px)').matches;
function head(sec, page) { const k = [eyebrow(sec), title(sec, page), lede(sec)].filter(Boolean); return k.length ? h('div', { class: 'txt op-head' }, k) : null; }
/** A card: a button when it opens something, otherwise plain. */
function card(cfg, sec, it, cls, kids) {
  const link = goes(sec, it), el = h(link ? 'button' : 'div', { class: cls, ...(link ? { type: 'button' } : {}) }, kids);
  if (link) el.addEventListener('click', () => runAction(cfg, it.action));
  return el;
}
/** The section and its cards, or null when there is nothing to show. A first section without a heading starts right at the top. */
function start(sec, page, cls) {
  const list = openingCards(sec), top = head(sec, page); if (!list.length && !top) return null;
  return { list, root: h('section', { class: `sec op ${cls}${isFirst(sec, page) ? ' op-first' : ''}${top ? '' : ' op-bare'}` }, top ? h('div', { class: 'wrap' }, top) : null) };
}

/* ---------- the open board ---------- */
export function canvasSection(cfg, sec, page) {
  const S = start(sec, page, 'op-canvas'); if (!S) return null; const { list, root } = S; if (!list.length) return root;
  const plan = boardPlan(list); let v = null, grid = sec.view === 'grid' || small(), down = null, dragged = false;
  const items = list.map((it, i) => { const p = plan.places[i], pic = picture(cfg, it.media, 1.5), el = card(cfg, sec, it, 'op-item' + (pic ? '' : ' op-nopic'), [pic, P(it.title) ? h('span', { class: 'op-name', dir: 'auto', text: P(it.title) }) : null]);
    el.style.cssText = `--x:${p.x}%;--y:${p.y}%;--w:${p.w}%`; return { el, p }; });
  const board = h('div', { class: 'op-board', style: `--wide:${plan.wide * 100}%;--ratio:${plan.ratio}` }, items.map((x) => x.el)), view = h('div', { class: 'op-view' }, board);
  const eye = h('b'), map = h('div', { class: 'op-map', 'aria-hidden': 'true', style: `aspect-ratio:${plan.ratio}` }, items.map(({ p }) => h('i', { style: `left:${p.x}%;top:${p.y}%;width:${p.w}%` })), eye);
  const level = h('output', { text: '100%' }), size = () => [view.clientWidth, view.clientHeight, board.offsetWidth, board.offsetHeight];
  const draw = () => {
    if (grid) { board.style.transform = ''; return; } const [vw, vh, bw, bh] = size(); if (!vw || !bw) return;
    v = clampView(v || startView(vw, vh, bw, bh), vw, vh, bw, bh); board.style.transform = `translate(${v.x}px,${v.y}px) scale(${v.k})`; level.textContent = Math.round(v.k * 100) + '%';
    const w = bw * v.k, t = bh * v.k; eye.style.cssText = `left:${(-v.x / w) * 100}%;top:${(-v.y / t) * 100}%;width:${(vw / w) * 100}%;height:${(vh / t) * 100}%`;
  };
  const zoom = (by, px = view.clientWidth / 2, py = view.clientHeight / 2) => { if (!v) draw(); if (v) { v = zoomAt(v, px, py, v.k * by); draw(); } };
  const btn = (text, label, fn) => h('button', { type: 'button', class: 'op-tool', 'aria-label': label, text, onclick: fn });
  const tools = h('div', { class: 'op-tools' }, btn('−', ui('Zoom out'), () => zoom(1 / 1.25)), level, btn('+', ui('Zoom in'), () => zoom(1.25)), btn(ui('Reset'), ui('Reset'), () => { v = null; draw(); }));
  const swap = btn('', '', () => { grid = !grid; v = null; mode(); });
  const mode = () => { root.classList.toggle('op-grid', grid); swap.textContent = ui(grid ? 'Open board' : 'Grid'); swap.setAttribute('aria-label', swap.textContent); view.scrollTop = view.scrollLeft = 0; draw(); };
  view.addEventListener('pointerdown', (e) => { dragged = false; if (!grid && v && e.button === 0) down = { x: e.clientX, y: e.clientY, vx: v.x, vy: v.y }; });
  view.addEventListener('pointermove', (e) => { if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (!dragged && !isDrag(dx, dy)) return; if (!dragged) { dragged = true; view.setPointerCapture(e.pointerId); } v = { ...v, x: down.vx + dx, y: down.vy + dy }; draw(); });
  ['pointerup', 'pointercancel'].forEach((n) => view.addEventListener(n, () => { down = null; }));
  view.addEventListener('dragstart', (e) => e.preventDefault());
  view.addEventListener('click', (e) => { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } }, true);
  /* a plain wheel scrolls the page; Ctrl or ⌘ (and a trackpad pinch) zooms the board */
  view.addEventListener('wheel', (e) => { if (grid || !(e.ctrlKey || e.metaKey)) return; e.preventDefault(); const r = view.getBoundingClientRect(); zoom(e.deltaY < 0 ? 1.1 : 1 / 1.1, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  view.addEventListener('focusin', (e) => { const el = e.target.closest('.op-item'); if (grid || !v || !el || !el.matches(':focus-visible')) return; view.scrollTop = view.scrollLeft = 0;
    v = { ...v, x: view.clientWidth / 2 - (el.offsetLeft + el.offsetWidth / 2) * v.k, y: view.clientHeight / 2 - (el.offsetTop + el.offsetHeight / 2) * v.k }; draw(); });
  if (typeof ResizeObserver !== 'undefined') { let was = 0; new ResizeObserver(() => { if (view.clientWidth !== was) { was = view.clientWidth; v = null; draw(); } }).observe(view); }
  root.append(h('div', { class: 'op-stage' }, h('div', { class: 'op-bar' }, swap), view, tools, sec.map === false ? null : map));
  mode(); return root;
}

/* ---------- giant words ---------- */
export function bigTypeSection(cfg, sec, page) {
  const words = P(sec.title); if (!words) return null; const first = isFirst(sec, page), solid = sec.solid === true;
  const ground = ['white', 'dark'].includes(sec.ground) ? sec.ground : 'auto', side = (v) => { const t = P(v); return t ? h('p', { class: 'op-side', text: t }) : h('span'); };
  const links = sec.list === true ? openingCards(sec) : [], list = links.length ? h('ul', { class: 'op-links' }, links.map((it) => h('li', {}, card(cfg, sec, it, 'op-link', [h('span', { text: P(it.title) })])))) : null;
  const foot = [list || side(sec.left), sec.hideButtons ? h('span') : buttonEl(cfg, sec.button, 'btn op-next') || h('span'), side(sec.right)];
  return h('section', { class: `sec op op-type op-g-${ground}${first ? ' op-first' : ''}` }, h('div', { class: 'wrap' },
    textMask({ text: words, tag: first ? 'h1' : 'h2', cls: sec.drift === false || solid ? '' : 'tm-drift', tall: Math.max(30, Math.min(90, +sec.height || 55)) / 100, media: solid ? null : picture(cfg, sec.media, 1.8, 1920), poster: solid ? null : picture(cfg, sec.poster, 1.8, 1920) }),
    foot.some((n) => n.childNodes.length) ? h('div', { class: 'op-foot' }, foot) : null));
}

/* ---------- the tunnel ---------- */
export function tunnelSection(cfg, sec, page) {
  const S = start(sec, page, 'op-tunnel'); if (!S) return null; const { list, root } = S; if (!list.length) return root;
  if (hexOk(sec.colorA)) root.style.setProperty('--a', sec.colorA); if (hexOk(sec.colorB)) root.style.setProperty('--b', sec.colorB);
  const mirror = rtl(); // Arabic: the first poster stands on the right
  const poster = (it, i, cls) => card(cfg, sec, it, cls + (!!(i % 2) !== mirror ? ' op-b' : ' op-a') + (it.media && mediaItem(cfg, it.media) ? ' op-pic' : ''), [picture(cfg, it.media, 0.7, 900), h('span', { dir: 'auto', text: P(it.title) })]);
  const flat = () => h('ul', { class: 'op-flat' }, list.map((it, i) => h('li', {}, poster(it, i, 'op-poster'))));
  /* phones, slow devices and less motion: the same posters flat (on phones a row to swipe) */
  if (sec.flat || reduce || small() || (navigator.hardwareConcurrency || 8) < 4) { root.classList.add('op-low'); root.append(flat()); return root; }
  let now = -1, from = null;
  const walls = hallPosters(list.length).map(({ i, real }, n) => { const el = poster(real ? list[i] : { ...list[i], hideButtons: true }, n, 'op-wall'); el.tabIndex = -1; el.style.setProperty('--i', Math.floor(n / 2)); return el; });
  const hall = h('div', { class: 'op-hall', 'aria-hidden': 'true' }, walls, Array.from({ length: Math.ceil(walls.length / 2) + 2 }, (_, i) => h('i', { class: 'op-light', style: '--i:' + i })));
  const stage = h('div', { class: 'op-depth', dir: 'ltr' }, hall), name = h('div', { class: 'op-now', 'aria-live': 'polite' });
  const enter = h('button', { type: 'button', class: 'op-enter', onclick: () => go(now >= list.length - 1 ? -1 - now : 1) }), back = h('button', { type: 'button', class: 'op-tool op-back', 'aria-label': ui('Back'), onclick: () => go(-1) }, h('span', { 'aria-hidden': 'true', text: '←' }));
  const skip = h('button', { type: 'button', class: 'op-skip', text: ui('Skip'), onclick: () => { const n = root.nextElementSibling; if (n) { n.tabIndex = -1; n.focus({ preventScroll: true }); n.scrollIntoView({ behavior: 'smooth' }); } } });
  const go = (by) => { now = stepTo(now, by, list.length); hall.style.setProperty('--at', now < 0 ? -0.3 : Math.floor(now / 2) + 0.12); walls.forEach((w, i) => w.classList.toggle('on', i === now));
    const it = list[now]; name.replaceChildren(...(it ? [h('span', { text: P(it.title) }), goes(sec, it) ? h('button', { type: 'button', class: 'op-see', text: P(it.label) || ui('See more'), onclick: () => runAction(cfg, it.action) }) : null].filter(Boolean) : []));
    enter.textContent = now < 0 ? P(sec.enterText) || ui('Enter') : now >= list.length - 1 ? ui('Start again') : ui('Next'); back.hidden = now < 0; };
  stage.addEventListener('pointerdown', (e) => { from = e.clientX; }); stage.addEventListener('dragstart', (e) => e.preventDefault());
  stage.addEventListener('pointerup', (e) => { if (from != null && Math.abs(e.clientX - from) > 40) go(e.clientX < from ? 1 : -1); from = null; });
  root.append(h('div', { class: 'op-walk' }, stage, h('div', { class: 'op-steps' }, name, h('div', { class: 'op-row' }, back, enter)), skip), h('details', { class: 'op-all' }, h('summary', { text: ui('Show all') }), flat()));
  go(0); return root;
}

/* ---------- glass ---------- */
export function glassSection(cfg, sec, page) {
  const S = start(sec, page, 'op-glass'); if (!S) return null; const { list, root } = S, scene = picture(cfg, sec.media, 1.8, 1920), tint = ['rose', 'violet', 'amber', 'aqua'].includes(sec.tint) ? sec.tint : '';
  if (tint && !scene) root.classList.add('op-t-' + tint); if (scene) root.classList.add('op-photo');
  root.style.setProperty('--blur', Math.max(0, Math.min(30, +(sec.blur ?? 14))) + 'px');
  root.prepend(h('div', { class: 'op-scene', 'aria-hidden': 'true' }, scene || [h('i', { class: 'op-plane' }), h('i', { class: 'op-plane two' }), sec.sphere !== false ? h('i', { class: 'op-ball' }) : null]));
  const w = root.querySelector('.wrap') || root.appendChild(h('div', { class: 'wrap' }));
  if (list.length) w.append(h('ul', { class: 'op-cards' }, list.map((it) => h('li', {}, card(cfg, sec, it, 'op-card', [h('span', { text: P(it.title) }), goes(sec, it) ? h('i', { 'aria-hidden': 'true', text: '→' }) : null])))));
  return root;
}
