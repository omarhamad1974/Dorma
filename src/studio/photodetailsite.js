/* ================= SITE: LOOK CLOSER AT A PHOTO (photodetail.js) =================
   hotspots  = a photo with points. Every point is also a row in a real list, so it works with the keyboard, for screen
               readers and where the crop hides a point. Tapping comes a little closer to that place.
   magnifier = a magnifying glass over a photo: it follows the mouse, or the arrow keys. On touch screens a tap opens the
               photo full screen to pinch and move. A picture too small for it has no lens. */
import './photodetail.css';
import { h, ui, plain, eyebrowEl, emphasize, esc, richText, buttonEl, mediaBox, mediaItem, mediaUrl, mediaNode, hexOk } from './core';
import { hotPoints, placedOn, placeOf, coverFit, toBox, lensItems, lensMax, lensZoom, lensShift, LENS_START, LEAST } from './photodetail';
import { openViewer } from './viewer';

const P = (v) => plain(v == null ? '' : v);
const ratioOf = (sec, d) => (/^\d+\/\d+$/.test(String(sec.ratio || '')) ? sec.ratio : d);
const asNum = (r) => r.split('/').reduce((a, b) => +a / +b);
function head(sec) {
  const box = h('div', { class: 'txt phd-head', 'data-rv': '' }), eb = eyebrowEl('', sec.eyebrow); if (eb) box.append(eb);
  if (P(sec.title)) box.append(h('h2', { class: 'h2', html: emphasize(esc(P(sec.title))) }));
  if (P(sec.text)) box.append(richText('p', { class: 'lede' }, P(sec.text)));
  return box.children.length ? box : null;
}
/** The real size of what is drawn in a picture box (a photo, or a built-in scene). */
const natural = (el) => (el ? [el.naturalWidth || el.videoWidth || el.width || 0, el.naturalHeight || el.videoHeight || el.height || 0] : [0, 0]);
/** Calls fn now, when the picture has loaded and whenever the box changes size, until it leaves the page. */
function follow(box, el, fn) {
  if (el) el.addEventListener('load', fn);
  if (typeof ResizeObserver !== 'undefined') { let seen = false; const ro = new ResizeObserver(() => { if (box.isConnected) seen = true; else if (seen) return ro.disconnect(); fn(); }); ro.observe(box); }
  requestAnimationFrame(fn);
}

/* ---------- points on a photo ---------- */
export function hotspotsSection(cfg, sec) {
  const pts = hotPoints(sec), m = sec.media ? mediaItem(cfg, sec.media) : null, ratio = ratioOf(sec, '16/9');
  const layout = ['under', 'over'].includes(sec.layout) ? sec.layout : 'side', closer = Math.max(1, Math.min(2.5, +sec.closer || 1.3));
  const wrap = h('div', { class: 'wrap' }), top = head(sec); if (top) wrap.append(top);
  const root = h('section', { class: `sec phd phd-hot phd-${layout}${pts.length ? '' : ' phd-none'}` }, wrap);
  if (!m && !pts.length) { if (!top) root.hidden = true; return root; }
  if (hexOk(sec.pinColor)) root.style.setProperty('--pin', sec.pinColor);
  let now = -1, card = null;
  const box = m ? mediaBox(cfg, sec.media, { ratio: asNum(ratio), res: 1920 }) : h('div', { class: 'ph' }), pic = box.querySelector('img,canvas,video');
  const pins = pts.map((p, i) => { const at = m && placedOn(p, sec.media); if (!at) return null;
    return { at, i, el: h('button', { type: 'button', class: 'phd-pin', tabindex: '-1', 'aria-hidden': 'true', onclick: () => pick(i === now ? -1 : i) }, h('i', {}, h('b', { text: String(i + 1) })), P(p.title) ? h('span', { class: 'phd-tag', text: P(p.title) }) : null) }; }).filter(Boolean);
  const inner = h('div', { class: 'phd-inner' }, box, h('div', { class: 'phd-pins' }, pins.map((p) => p.el)));
  const frame = h('div', { class: 'phd-frame' + (sec.round !== false ? ' round' : '') + (sec.pins === 'number' ? ' phd-num' : ''), style: 'aspect-ratio:' + ratio }, inner);
  const place = () => { const w = frame.clientWidth, hh = frame.clientHeight; if (!w || !hh) return; const [nw, nh] = natural(pic), fit = coverFit(nw, nh, w, hh, m && m.fx, m && m.fy);
    pins.forEach((p) => { const q = toBox(p.at, fit, w, hh); p.q = q; p.el.hidden = !q.seen; p.el.style.left = q.x * 100 + '%'; p.el.style.top = q.y * 100 + '%'; p.el.classList.toggle('phd-flip', q.x > 0.68); p.el.classList.toggle('phd-mid', q.x > 0.32 && q.x <= 0.68); }); };
  const body = (p) => [P(p.text) ? richText('p', {}, P(p.text)) : null, sec.hideButtons || p.hideButtons ? null : buttonEl(cfg, p.button)].filter(Boolean);
  const rows = pts.map((p, i) => { const inside = h('div', { class: 'phd-more' }, h('div', {}, body(p)));
    const b = h('button', { type: 'button', class: 'phd-name', 'aria-expanded': 'false', onclick: () => pick(i === now ? -1 : i) }, h('i', { text: String(i + 1) }), h('span', { text: P(p.title) || ui('Point') + ' ' + (i + 1) }));
    return h('li', {}, b, inside); });
  const pick = (i) => { now = i;
    rows.forEach((r, j) => { const on = j === i; r.classList.toggle('on', on); r.firstChild.setAttribute('aria-expanded', String(on)); r.lastChild.inert = !on; });
    pins.forEach((p) => p.el.classList.toggle('on', p.i === i));
    const pin = pins.find((p) => p.i === i && p.q && p.q.seen), z = pin ? closer : 1;
    frame.classList.toggle('picked', i >= 0); inner.style.setProperty('--z', z); if (pin) inner.style.transformOrigin = `${pin.q.x * 100}% ${pin.q.y * 100}%`;
    if (card) { const p = pts[i]; card.hidden = !p; if (p) { card.replaceChildren(h('button', { type: 'button', class: 'phd-x', 'aria-label': ui('Close'), text: '×', onclick: () => pick(-1) }), h('h3', { class: 'h3', text: P(p.title) }), ...body(p)); card.classList.toggle('phd-start', !!pin && pin.q.x > 0.5); } } };
  if (layout === 'over') { card = h('div', { class: 'phd-card', 'aria-live': 'polite', hidden: true }); frame.append(card); }
  if (pic) frame.addEventListener('click', (e) => { if (now >= 0 && !e.target.closest('button,a,.phd-card')) pick(-1); });
  const list = rows.length ? h('ol', { class: 'phd-list' }, rows) : null;
  wrap.append(h('div', { class: 'phd-show', 'data-rv': '' }, m ? frame : null, list));
  pick(sec.openFirst && rows.length ? 0 : -1); follow(frame, pic, () => { place(); if (now >= 0) pick(now); });
  return root;
}

/* ---------- magnifying glass ---------- */
const ARROW = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
export function magnifierSection(cfg, sec) {
  const list = lensItems(sec).filter((x) => mediaItem(cfg, x.media)), ratio = ratioOf(sec, '16/9');
  const wrap = h('div', { class: 'wrap' }), top = head(sec); if (top) wrap.append(top);
  const root = h('section', { class: `sec phd phd-lens phd-l-${['s', 'm', 'l'].includes(sec.lens) ? sec.lens : 'm'}` }, wrap);
  if (!list.length) { if (!top) root.hidden = true; return root; }
  let now = -1, pic = null, max = 0, zoom = 3, want = +sec.zoom || 3, x = 0, y = 0, fit = null, copy = null, moved = false;
  const stage = h('div', { class: 'phd-pic' }), glass = h('div', { class: 'phd-in' }), lens = h('div', { class: 'phd-glass' + (sec.handle === false ? ' bare' : ''), 'aria-hidden': 'true', hidden: true }, glass);
  const frame = h('div', { class: 'phd-frame' + (sec.round !== false ? ' round' : ''), style: 'aspect-ratio:' + ratio, tabindex: '0', role: 'group' }, stage, lens);
  const say = h('div', { class: 'phd-say', 'aria-live': 'polite' }), out = h('output', { class: 'phd-x-by' }), range = h('input', { type: 'range', min: '1.4', max: '6', step: '0.1', 'aria-label': ui('Zoom') });
  const draw = () => { if (!fit || !max || !copy) return; const d = lens.clientWidth, w = frame.clientWidth, hh = frame.clientHeight; x = Math.max(0, Math.min(w, x)); y = Math.max(0, Math.min(hh, y));
    lens.style.transform = `translate(${x - d / 2}px,${y - d / 2}px)`; const s = lensShift(x, y, fit, zoom, d); copy.style.cssText = `width:${s.w}px;height:${s.h}px;transform:translate(${s.x}px,${s.y}px)`; };
  const setZoom = (z) => { want = z; zoom = lensZoom(z, max); out.textContent = (zoom || 1).toFixed(1) + '×'; range.value = String(zoom || 1.4); draw(); };
  const rest = () => { const w = frame.clientWidth, hh = frame.clientHeight, at = placeOf(list[now]), q = at && fit && toBox(at, fit, w, hh); x = (q ? q.x : LENS_START[0]) * w; y = (q ? q.y : LENS_START[1]) * hh; moved = false; draw(); };
  const size = () => { const w = frame.clientWidth, hh = frame.clientHeight, m = mediaItem(cfg, list[now].media); if (!w || !pic) return; const [nw, nh] = natural(pic); if (!nw) return;
    const fx = x / (size.w || w), fy = y / (size.h || hh); size.w = w; size.h = hh; fit = coverFit(nw, nh, w, hh, m.fx, m.fy); max = pic.tagName === 'VIDEO' ? 0 : lensMax(nw, fit.w);
    lens.hidden = !max; root.classList.toggle('phd-flat', !max); range.max = String(max || LEAST); range.min = String(LEAST); setZoom(want); if (moved) { x = fx * w; y = fy * hh; draw(); } else rest(); };
  const act = h('div', { class: 'phd-acts' });
  const show = (i) => { now = (i + list.length) % list.length; const it = list[now], m = mediaItem(cfg, it.media), box = mediaBox(cfg, it.media, { ratio: asNum(ratio), res: 1920 });
    pic = box.querySelector('img,canvas,video'); copy = mediaNode(cfg, it.media, { w: 1920, hh: Math.round(1920 / asNum(ratio)) }); max = 0; lens.hidden = true; fit = null;
    if (copy) { copy.removeAttribute('loading'); if ('alt' in copy) copy.alt = ''; glass.replaceChildren(copy); } stage.replaceChildren(box);
    frame.setAttribute('aria-label', (P(it.title) || P(m.alt) || P(m.label) || ui('Photo')) + '. ' + ui('Move the magnifying glass with the arrow keys.'));
    say.replaceChildren(...[P(it.title) ? h('h3', { class: 'h3', text: P(it.title) }) : null, P(it.tag) ? h('span', { class: 'phd-chip', text: P(it.tag) }) : null, P(it.text) ? richText('p', {}, P(it.text)) : null, sec.hideButtons || it.hideButtons ? null : buttonEl(cfg, it.button)].filter(Boolean));
    if (count) count.textContent = `${now + 1} / ${list.length}`; if (pic) pic.addEventListener('load', size); size(); };
  const bigger = () => { const all = list.map((it) => ({ it, m: mediaItem(cfg, it.media) })).filter((o) => o.m.kind === 'image' && mediaUrl(o.m)); if (!all.length) return;
    void openViewer(cfg, all.map(({ it, m }) => ({ src: mediaUrl(m), w: m.w, h: m.h, alt: P(m.alt) || P(it.title), caption: P(it.title) })), Math.max(0, all.findIndex((o) => o.it === list[now]))); };
  const at = (e) => { const b = frame.getBoundingClientRect(); x = e.clientX - b.left; y = e.clientY - b.top; moved = true; draw(); };
  frame.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') at(e); });
  frame.addEventListener('click', () => { if (matchMedia('(hover:none)').matches || !max) bigger(); });
  frame.addEventListener('keydown', (e) => { const s = e.shiftKey ? 60 : 18, k = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key];
    if (k && max) { e.preventDefault(); x += k[0]; y += k[1]; moved = true; draw(); } else if (e.key === 'Escape') rest(); else if (e.key === 'Enter') bigger(); else if ((e.key === '+' || e.key === '=') && max) setZoom(zoom + 0.3); else if (e.key === '-' && max) setZoom(Math.max(LEAST, zoom - 0.3)); });
  range.addEventListener('input', () => setZoom(+range.value));
  const step = (d, label, path) => h('button', { type: 'button', class: 'phd-step', 'aria-label': ui(label), html: ARROW(path), onclick: () => show(now + d) }), count = list.length > 1 ? h('span', { class: 'phd-count' }) : null;
  if (sec.slider !== false) act.append(h('label', { class: 'phd-zoom' }, h('span', { text: ui('Zoom') }), range, out), h('button', { type: 'button', class: 'phd-reset', text: ui('Start again'), onclick: () => { setZoom(+sec.zoom || 3); rest(); } }));
  act.append(h('button', { type: 'button', class: 'phd-big', text: ui('Full screen'), onclick: bigger }));
  if (count) act.append(h('div', { class: 'phd-steps' }, step(-1, 'Previous', 'M15 5l-7 7 7 7'), count, step(1, 'Next', 'M9 5l7 7-7 7')));
  wrap.append(h('div', { class: 'phd-show', 'data-rv': '' }, frame, h('div', { class: 'phd-bar' }, say, act)));
  show(0); follow(frame, null, size); return root;
}
