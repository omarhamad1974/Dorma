/* ================= SITE: CAROUSELS WITH ONE CHOSEN SLIDE =================
   panels, reel, window and dealer (cards in a fan), four looks of styleSlides (slidesite.js); rules in stagemodel.js. The chosen slide changes by a
   press on a picture, the arrows, the arrow keys, a swipe, or by itself. The words of the others are hidden from everyone. */
import './stagesite.css';
import { h, ui, plain, mediaBox, reduce } from './core';
import { P, rtl } from './stylebits';
import { billboard, slats } from './billboardsite';
import { slatCount, fanPlace, turnTo, windowPlace, swipeOf, two } from './stagemodel';

/** Moves a carousel by itself every `seconds` while it is on screen and nobody is using it. */
export function moveAlone(s, seconds, next) {
  const every = Math.min(60, +seconds || 0); if (every < 1 || reduce) return;
  let hold = false; ['pointerenter', 'focusin', 'touchstart'].forEach((n) => s.addEventListener(n, () => { hold = true; }, { passive: true })); ['pointerleave', 'focusout'].forEach((n) => s.addEventListener(n, () => { hold = false; }));
  const timer = setInterval(() => { if (!s.isConnected) { clearInterval(timer); return; } const r = s.getBoundingClientRect(); if (!hold && !document.hidden && r.top < innerHeight && r.bottom > 0) next(); }, Math.max(2, every) * 1000);
}
const SHAPE = { panels: 16 / 9, reel: 4 / 3, window: 1, dealer: 4 / 5, billboard: 1.9 };
/** @returns {{ el: HTMLElement, go: (n: number) => void, ready: () => void, count: number }} the carousel under the title, and a way to move it. `words(it)` = the title, line and button of a slide. */
export function stage(cfg, look, list, words, label, sec = {}) {
  const n = list.length, named = look === 'reel' || look === 'dealer', /* these show the names in another place */ fan = look === 'dealer', bill = look === 'billboard'; let at = 0;
  const items = list.map((it, i) => {
    const w = words(it).filter((x) => !named || (look === 'reel' && n < 2) || x.tagName !== 'H3'), t = w.length ? h('div', { class: 'stg-t' }, w) : null, name = plain(P(it.title));
    const open = h('button', { type: 'button', class: 'stg-open', 'aria-label': `${i + 1} / ${n}${name ? ': ' + name : ''}`, onclick: () => { const b = (fan || bill) && i === at && t && t.querySelector('button, a'); if (b) b.click(); else go(i); } });
    const pic = it.media ? mediaBox(cfg, it.media, { ratio: SHAPE[look], res: look === 'panels' || bill ? 1700 : 1200 }) : h('div', { class: 'stg-none' });
    return { t, open, name, el: h('li', { class: 'stg-s', 'data-svc': it._cat || null }, h('div', { class: 'stg-pic' }, pic, look === 'panels' && name ? h('span', { class: 'stg-side', 'aria-hidden': 'true', text: name }) : null), fan && name ? h('b', { class: 'stg-name', 'aria-hidden': 'true', text: name }) : null, open, look === 'panels' || bill ? t : null) };
  });
  const row = h('ul', { class: 'stg-row' }, items.map((x) => x.el));
  const board = bill ? billboard(cfg, sec, row) : null, turner = bill ? slats(board.screen, sec) : null;
  const step = (d, l, path) => h('button', { type: 'button', class: 'sl-b', 'aria-label': ui(l), onclick: () => go(at + d), html: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>` });
  const arrows = n > 1 ? h('div', { class: 'stg-arrows' }, step(-1, 'Previous', 'M15 5l-7 7 7 7'), step(1, 'Next', 'M9 5l7 7-7 7')) : null;
  const now = h('b'), dashes = list.map(() => h('i')), count = n > 1 && look !== 'reel' ? h('div', { class: 'stg-count', 'aria-hidden': 'true' }, look === 'window' ? h('span', { dir: 'ltr' }, now, ' / ' + two(n)) : null, h('span', { class: 'stg-dash' }, dashes)) : null;
  /* the line of stages: names when there are any, else only the points */
  const marks = look === 'reel' && n > 1 ? items.map((x, i) => h('button', { type: 'button', class: 'stg-mark', 'aria-label': x.name || String(i + 1), onclick: () => go(i) }, h('i'), x.name ? h('span', { text: x.name }) : null)) : [];
  const rail = marks.length ? h('div', { class: 'stg-rail' }, marks) : null;
  const say = look === 'panels' || bill ? null : items.some((x) => x.t) ? h('div', { class: 'stg-words' }, items.map((x) => x.t)) : null;
  const film = look === 'reel' ? h('div', { class: 'stg-film' }, row) : bill ? board.el : row;
  const foot = arrows || count ? h('div', { class: 'stg-foot' }, count, arrows) : null;
  const el = h('div', { class: 'stg stg-' + look, style: `--n:${n}`, role: 'group', 'aria-roledescription': 'carousel', 'aria-label': label || ui('Slides') }, film, rail, say, foot);
  const show = (first) => {
    items.forEach((x, i) => { const on = i === at; x.el.classList.toggle('on', on); x.open.setAttribute('aria-current', on ? 'true' : 'false'); if (look === 'window') x.el.dataset.at = windowPlace(i, at, n);
      if (fan) { const p = fanPlace(i, at, n, sec.fan, rtl()); x.el.style.cssText = `--x:${p.x};--y:${p.y};--r:${p.turn}deg;z-index:${p.order}`; x.el.classList.toggle('off', !p.seen); x.el.classList.toggle('right', p.x > 0); x.el.classList.toggle('left', p.x < 0); x.el.classList.toggle('far', Math.abs(p.d) > 1); x.open.tabIndex = p.seen ? 0 : -1; x.el.classList.toggle('opens', on && !!(x.t && x.t.querySelector('button, a'))); } if (x.t) { x.t.classList.toggle('on', on); x.t.inert = !on; } });
    if (bill) { items[at].el.classList.toggle('opens', !!(items[at].t && items[at].t.querySelector('button, a'))); board.screen.style.setProperty('--slats', String(slatCount(sec.slats, board.screen.clientWidth || 1000))); }
    marks.forEach((m, i) => { m.classList.toggle('on', i === at); m.classList.toggle('done', i < at); m.setAttribute('aria-current', i === at ? 'true' : 'false'); }); if (rail) rail.style.setProperty('--at', String(at));
    now.textContent = two(at + 1); dashes.forEach((d, i) => d.classList.toggle('on', i === at));
    if (look === 'reel') { const a = row.getBoundingClientRect(), b = items[at].el.getBoundingClientRect(), by = b.left + b.width / 2 - a.left - a.width / 2; row.scrollBy({ left: by, behavior: first || reduce ? 'auto' : 'smooth' }); if (rail && !first) { const c = rail.getBoundingClientRect(), m = marks[at].getBoundingClientRect(); rail.scrollBy({ left: m.left + m.width / 2 - c.left - c.width / 2, behavior: reduce ? 'auto' : 'smooth' }); } }
  };
  function go(k) { const was = at; at = turnTo(k, 0, n); if (at !== was) { show(false); if (bill) turner.turn(items[was].el, items[at].el, k < was); } }
  el.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; e.preventDefault(); go(at + (rtl() ? -d : d)); });
  /* the film scrolls under the finger by itself; the other two take a swipe */
  if (look !== 'reel') { let from = null; row.addEventListener('pointerdown', (e) => { from = [e.clientX, e.clientY]; }); addEventListenerWhile(el, 'pointerup', (e) => { if (!from) return; const d = swipeOf(e.clientX - from[0], e.clientY - from[1], rtl()); from = null; if (d) { moved = Date.now(); go(at + d); } }); }
  let moved = 0; row.addEventListener('click', (e) => { if (Date.now() - moved < 80) { e.stopPropagation(); e.preventDefault(); } }, true); row.addEventListener('dragstart', (e) => e.preventDefault());
  show(true); return { el, go: (d) => go(at + d), ready: () => show(true), count: n };
}
/** A listener on the window that goes away with its element. */
function addEventListenerWhile(el, name, fn) {
  let seen = false; const f = (e) => { if (el.isConnected) seen = true; else if (seen) { removeEventListener(name, f); return; } fn(e); }; addEventListener(name, f);
}
