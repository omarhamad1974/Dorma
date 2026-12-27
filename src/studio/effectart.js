/* ================= SITE: CMYK REVEAL, PRINT AND CUT, BINDING =================
   Three sections on the base of the print effects (effectsite.js): words beside a drawing. The rules are in cmykreveal.js, cutreveal.js and bindreveal.js.
   Each part is built in its finished state, so it is complete without scripts, with less motion and after Skip; the effect only draws other moments of it. */
import './stylebits.css';
import './effectart.css';
import { h, mediaBox, ui } from './core';
import { styleOf } from './stylekit';
import { paint } from './tablesite';
import { P, buttons, eyebrow, isFirst, lede, title } from './stylebits';
import { effectControls, runEffect } from './effectsite';
import { INKS, cmykAt, driftOf } from './cmykreveal';
import { CUT_STEPS, cutAt, outlineOf, peelAt } from './cutreveal';
import { BIND_STEPS, LEAVES, bindAt } from './bindreveal';

const skinOf = (page) => (styleOf((page && page.skin) || '') ? page.skin : 'table');
/** The names of the steps under a drawing: done ones stay lit, so the finished part shows them all. */
export function stepList(names, inks) {
  const el = h('ol', { class: 'fxs' }, names.map((t, i) => h('li', { class: 'on', style: inks ? '--dot:' + inks[i] : null }, h('i', { 'aria-hidden': 'true' }), h('span', { text: ui(t) }))));
  return { el, at(k) { [...el.children].forEach((li, i) => { li.classList.toggle('on', i <= k); li.classList.toggle('now', i === k); }); } };
}
/** The section: words on one side, the drawing with its steps and buttons on the other. */
export function part(cfg, sec, page, cls, stage, steps, C, note = '') {
  const opening = sec.size === 'opening', words = [eyebrow(sec), title(sec, page, opening ? 'display' : 'h2'), lede(sec), buttons(cfg, sec)].filter(Boolean);
  if (sec.plays === 'tap') stage.append(h('div', { class: 'fxa-start' }, C.start));
  const art = h('div', { class: 'fxa-art' }, stage, h('div', { class: 'fxa-foot' }, steps ? steps.el : null, h('div', { class: 'fxa-ctl' }, C.skip, C.again)), note ? h('p', { class: 'fxa-note', text: note }) : null);
  const s = h('section', { class: 'sec tb-sec sx fxa ' + cls + (opening ? ' fxa-open' : '') + (opening && isFirst(sec, page) ? ' fxa-first' : '') + (words.length ? '' : ' fxa-only') }, h('div', { class: 'wrap' }, h('div', { class: 'fxa-in' + (sec.flip ? ' fxa-flip' : '') }, words.length ? h('div', { class: 'fxa-words' }, words) : null, art)));
  if (['pop', 'paper', 'deep', 'ground'].includes(sec.tone)) paint(cfg, s, sec.tone, skinOf(page)); else s.classList.add('tb-bare');
  return s;
}
const clear = (el, ...keys) => keys.forEach((k) => { el.style[k] = ''; });
/** A still copy of a picture box's picture, for the layers of an effect. null for a video or an animation. */
function copyOf(box) {
  const n = box && box.querySelector('img,canvas'); if (!n || box.querySelector('video,iframe')) return null; let c;
  if (n.tagName === 'CANVAS') { c = document.createElement('canvas'); c.width = n.width; c.height = n.height; c.getContext('2d').drawImage(n, 0, 0); } else { c = n.cloneNode(); c.alt = ''; c.removeAttribute('title'); c.removeAttribute('loading'); }
  c.removeAttribute('data-mid'); return c;
}

/* ---------- CMYK reveal ---------- */
/* What each ink leaves of the light: its plate multiplied with the others gives the picture back. Black takes over a part of the dark tones. */
const PLATES = { c: '1 0 0 0 .0 0 0 0 0 1 0 0 0 0 1', m: '0 0 0 0 1 0 1 0 0 .0 0 0 0 0 1', y: '0 0 0 0 1 0 0 0 0 1 0 0 1 0 .0' };
function filters() {
  if (document.getElementById('fxa-plates')) return;
  const d = document.createElement('div'); d.innerHTML = '<svg id="fxa-plates" width="0" height="0" aria-hidden="true" style="position:absolute">' + Object.entries(PLATES).map(([k, v]) => `<filter id="fxa-${k}" color-interpolation-filters="sRGB"><feColorMatrix values="${v} 0 0 0 1 0"/></filter>`).join('')
    + '<filter id="fxa-k" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="table" tableValues=".12 .8 1 1"/><feFuncG type="table" tableValues=".12 .8 1 1"/><feFuncB type="table" tableValues=".12 .8 1 1"/></feComponentTransfer></filter></svg>';
  document.body.append(d.firstChild);
}
export function cmykReveal(cfg, sec, page, { preview = false } = {}) {
  const pic = sec.media ? mediaBox(cfg, sec.media, { ratio: 1.25, res: 1400 }) : null; if (!pic && !P(sec.title) && !P(sec.text)) return null;
  const C = effectControls(sec), copies = INKS.map(() => copyOf(pic)), can = copies.every(Boolean), slide = sec.arrive === 'slide', steps = can && sec.steps !== false ? stepList(INKS.map((x) => x[1]), INKS.map((x) => x[2])) : null;
  const inks = can ? INKS.map(([k], i) => h('div', { class: 'fxc-ink fxc-' + k }, copies[i])) : [], rolls = can && !slide ? INKS.map(([, , col]) => h('i', { class: 'fxc-roll', style: '--ink:' + col })) : [];
  const over = h('div', { class: 'fxc-over', 'aria-hidden': 'true' }, h('div', { class: 'fxc-paper' }, inks), rolls), stage = h('div', { class: 'fxc-stage' }, pic || h('div', { class: 'ph' }), can ? over : null), s = part(cfg, sec, page, 'fxc', stage, steps, C, P(sec.note));
  if (can) s._after = () => { filters(); let w = 0; const measure = () => { w = stage.offsetWidth; }; measure(); const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => (s.isConnected ? measure() : ro.disconnect())) : null; if (ro) ro.observe(stage);
    runEffect(s, sec, { box: stage, controls: C, preview,
      draw(p) {
        const m = cmykAt(p, { far: driftOf(sec, w) }); over.style.opacity = (1 - m.full).toFixed(3); if (steps) steps.at(m.step);
        m.inks.forEach((k, i) => { const el = inks[i], img = copies[i], left = (1 - k.on) * 100; img.style.transform = `translate(${k.x.toFixed(1)}px,${k.y.toFixed(1)}px)`;
          if (slide) { el.style.transform = `translateX(${(i % 2 ? 1 : -1) * (1 - k.on) * 104}%)`; el.style.opacity = k.on > 0 ? '1' : '0'; } else { el.style.clipPath = i % 2 ? `inset(0 0 0 ${left}%)` : `inset(0 ${left}% 0 0)`; const r = rolls[i]; r.style.opacity = k.on > 0 && k.on < 1 ? '1' : '0'; r.style.transform = `translateX(${((i % 2 ? left : 100 - left) / 100) * w - 9}px)`; } });
      },
      clear() { clear(over, 'opacity'); if (steps) steps.at(4); } }); };
  return s;
}

/* ---------- Print and cut ---------- */
const NS = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"';
const url = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
/* The things it lands on: drawings in the colours of the part. spot = [x, y (parts of the drawing, from its middle), size, turn]. */
const SAMPLE = {
  bag: { spot: [0, .13, .56, -4], svg: '<path d="M138 118C138 40 262 40 262 118" fill="none" stroke="var(--l)" stroke-width="9"/><path d="M78 112H322L338 376H62Z" fill="var(--a)"/><path d="M322 112L338 376H300L292 112Z" fill="var(--b)"/><path d="M78 112H322L323 128H77Z" fill="var(--b)"/>' },
  box: { spot: [-.09, .12, .5, 0], svg: '<path d="M40 128L112 74H360L300 128Z" fill="var(--c)"/><path d="M300 128L360 74V312L300 372Z" fill="var(--b)"/><path d="M40 128H300V372H40Z" fill="var(--a)"/><path d="M156 128L212 74H238L182 128V168H156Z" fill="var(--l)" opacity=".35"/>' },
  door: { spot: [-.02, -.06, .5, 0], svg: '<path d="M72 14H328V390H72Z" fill="var(--b)"/><path d="M92 34H308V372H92Z" fill="var(--c)"/><path d="M92 250L250 34H292L92 310ZM150 372L308 154V190L176 372Z" fill="#fff" opacity=".28"/><path d="M286 208V270" stroke="var(--l)" stroke-width="10" stroke-linecap="round"/>' },
};
export function cutReveal(cfg, sec, page, { preview = false } = {}) {
  const pic = sec.media ? mediaBox(cfg, sec.media, { ratio: 1, res: 900 }) : h('div', { class: 'ph fxk-none' }), copy = sec.media ? copyOf(pic) : h('div', { class: 'fxk-none' }), C = effectControls(sec), o = outlineOf(sec), move = `translate(${o.x.toFixed(3)} ${o.y.toFixed(3)}) scale(${o.k.toFixed(5)})`;
  const path = (extra) => `<g transform="${move}"><path d="${o.d}" ${extra}/></g>`, steps = sec.steps !== false ? stepList(CUT_STEPS) : null, thin = (w) => `stroke-width="${(w / o.k).toFixed(3)}"`;
  const face = h('div', { class: 'fxk-face' }, pic, sec.edge === false ? null : h('div', { class: 'fxk-edge', 'aria-hidden': 'true', html: `${NS}>${path(`fill="none" stroke="#fff" stroke-width="${(9 / o.k).toFixed(3)}" stroke-linejoin="round"`)}</svg>` })), sticker = h('div', { class: 'fxk-sticker' }, face);
  face.style.maskImage = face.style.webkitMaskImage = url(`${NS}>${path('')}</svg>`);
  const waste = h('div', { class: 'fxk-waste' }, h('div', { class: 'fxk-print' }, copy)), roll = h('i', { class: 'fxk-roll' }), rail = h('i', { class: 'fxk-rail' }, h('b')), line = h('div', { class: 'fxk-line', html: `${NS}><g transform="translate(14 14) scale(.72)">${path(`fill="none" ${thin(1.6)} class="fxk-ghost"`)}${path(`fill="none" ${thin(.8)} pathLength="1" class="fxk-cut"`)}</g></svg>` });
  const hole = url(`${NS}><mask id="a"><rect width="100" height="100" fill="#fff"/><g transform="translate(14 14) scale(.72)">${path('fill="#000"')}</g></mask><rect width="100" height="100" mask="url(#a)"/></svg>`);
  const sheet = h('div', { class: 'fxk-sheet', 'aria-hidden': 'true' }, waste, roll, line, rail), on = SAMPLE[sec.sample], base = h('div', { class: 'fxk-sample', 'aria-hidden': 'true', html: on ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">${on.svg}</svg>` : '' }), spot = on ? on.spot : [0, 0, 1, 0];
  const stage = h('div', { class: 'fxk-stage' }, base, sheet, sticker), s = part(cfg, sec, page, 'fxk', stage, steps, C);
  /* where the sticker is between the sheet (0) and the sample (1); it is .662 of the drawing wide */
  const put = (t) => { const lift = Math.sin(Math.PI * t); sticker.style.transform = `translate(${((spot[0] * t) / .662) * 100}%,${((spot[1] * t - .05 * lift) / .662) * 100}%) scale(${(1 + (spot[2] - 1) * t + .07 * lift).toFixed(4)}) rotate(${(spot[3] * t).toFixed(2)}deg)`; sticker.style.setProperty('--lift', lift.toFixed(3)); };
  put(1);
  s._after = () => { const cut = line.querySelector('.fxk-cut'), len = cut.getTotalLength ? cut.getTotalLength() : 0; let holed = null;
    runEffect(s, sec, { box: stage, controls: C, preview,
      draw(p) {
        const m = cutAt(p), q = peelAt(m.peel), off = m.peel > 0; if (steps) steps.at(m.step);
        waste.firstChild.style.clipPath = `inset(0 0 ${((1 - m.ink) * 100).toFixed(1)}% 0)`; if (off !== holed) { holed = off; waste.style.maskImage = waste.style.webkitMaskImage = off ? hole : ''; }
        waste.style.clipPath = off ? q.lying : ''; roll.style.clipPath = q.roll; roll.style.opacity = off && m.peel < 1 ? '1' : '0'; roll.style.setProperty('--at', q.at.toFixed(1) + '%');
        cut.style.strokeDashoffset = String(1 - m.cut); line.style.opacity = off ? String(Math.max(0, 1 - m.peel * 4)) : m.ink < 1 ? '0' : '1';
        const cutting = m.cut > 0 && m.cut < 1; let x = 50, y = m.ink * 100; if (m.cut > 0) { const a = cut.getPointAtLength(len * m.cut); x = 14 + .72 * (a.x * o.k + o.x); y = 14 + .72 * (a.y * o.k + o.y); }
        rail.style.opacity = cutting || (m.ink > 0 && m.ink < 1) ? '1' : '0'; rail.classList.toggle('fxk-knife', cutting); rail.style.top = y.toFixed(2) + '%'; rail.firstChild.style.left = x.toFixed(2) + '%';
        sticker.style.opacity = off ? '1' : '0'; put(m.land); base.style.opacity = m.land.toFixed(3);
      },
      clear() { clear(sticker, 'opacity'); clear(base, 'opacity'); put(1); if (steps) steps.at(4); } }); };
  return s;
}

/* ---------- Binding ---------- */
const lines = () => h('div', { class: 'fxn-text', 'aria-hidden': 'true' }, h('b'), Array.from({ length: 7 }, () => h('i')));
export function bindReveal(cfg, sec, page, { preview = false } = {}) {
  const method = sec.method === 'glued' ? 'glued' : 'stapled', glued = method === 'glued', C = effectControls(sec), steps = sec.steps !== false ? stepList(BIND_STEPS[method]) : null, ratio = sec.shape === 'square' ? 1 : sec.shape === 'wide' ? 1.4 : .72;
  const pagePic = (id) => (id ? mediaBox(cfg, id, { ratio, res: 800 }) : lines()), face = (cls, ...kids) => h('div', { class: 'fxn-face ' + cls }, kids);
  const cover = face('fxn-out', sec.media ? mediaBox(cfg, sec.media, { ratio, res: 800 }) : null, P(sec.coverTitle) ? h('p', { class: 'fxn-title', text: P(sec.coverTitle) }) : null); paint(cfg, cover, ['deep', 'paper'].includes(sec.coverTone) ? sec.coverTone : 'pop', skinOf(page));
  const backCover = face('fxn-out'); paint(cfg, backCover, ['deep', 'paper'].includes(sec.coverTone) ? sec.coverTone : 'pop', skinOf(page));
  const half = (cls, z, ...faces) => { const el = h('div', { class: 'fxn-half ' + cls }, faces); el._z = z; return el; };
  /* from the bottom up: sheets, the first leaf that turns with the cover, the cover */
  const right = Array.from({ length: LEAVES }, (_, i) => half('fxn-r', i, face('fxn-front', i === LEAVES - 2 ? pagePic(sec.right) : lines()), i === LEAVES - 1 ? face('fxn-back', pagePic(sec.left)) : null));
  const left = glued ? [] : Array.from({ length: LEAVES }, (_, i) => half('fxn-l', i, face('fxn-front', lines())));
  const front = half('fxn-r', LEAVES, cover, face('fxn-back')), back = half('fxn-l', LEAVES, backCover, face('fxn-back'));
  const glue = h('i', { class: 'fxn-glue' }), staples = h('div', { class: 'fxn-staples' }, h('i'), h('i')), book = h('div', { class: 'fxn-book', role: sec.coverTitle ? 'group' : null, 'aria-label': P(sec.coverTitle) || null }, back, left, right, front, glue, glued ? null : staples);
  const stage = h('div', { class: 'fxn-stage', style: '--ratio:' + ratio }, h('i', { class: 'fxn-floor' }), book), s = part(cfg, sec, page, 'fxn', stage, steps, C);
  const place = (m) => {
    const d = document.documentElement.dir === 'rtl' ? -1 : 1, at = (el, l, turn) => { const flip = turn * -180 * d; el.style.opacity = l.on.toFixed(3); el.style.transform = `translate3d(${(l.x * 100 * d).toFixed(1)}%,${(l.y * 60).toFixed(1)}%,0) rotateZ(${(l.r * d).toFixed(1)}deg) rotateY(${flip.toFixed(2)}deg) translateZ(${(el._z * .7 + .7).toFixed(1)}px)`; };
    right.forEach((el, i) => at(el, m.leaves[i], i === LEAVES - 1 ? m.turn : 0)); left.forEach((el, i) => at(el, m.leaves[i], m.back)); at(front, m.cover, m.front); at(back, m.cover, m.back);
    book.style.transform = `translateX(${(m.spine * 25 * d).toFixed(2)}%)`; glue.style.opacity = m.glue > 0 && m.front < 1 ? '1' : '0'; glue.style.transform = `scaleY(${m.glue.toFixed(3)})`; if (!glued) { staples.style.opacity = m.staple.toFixed(2); staples.style.transform = `translateZ(${(6 + (1 - m.staple) * 60).toFixed(0)}px)`; staples.style.visibility = m.back > .5 && m.front < .5 ? 'hidden' : ''; }
    if (steps) steps.at(m.step);
  };
  place(bindAt(1, method));
  s._after = () => runEffect(s, sec, { box: stage, controls: C, preview, draw: (p) => place(bindAt(p, method)), clear: () => place(bindAt(1, method)) });
  return s;
}
export const ART_EFFECTS = { cmykReveal, cutReveal, bindReveal };
