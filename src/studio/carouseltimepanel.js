/* ================= THE CAROUSEL TIMELINE (studio) =================
   Every slide is a bar as long as it stays on screen; under the bars, the picked slide opened up: its small line, title,
   text and buttons, each at the second it arrives, then its words and picture. Drag, use the arrow keys, or type the
   seconds. The line that moves follows the preview. Rules: carouseltime.js. Used by carousellibpanel.js. */
import { h, plain } from './core';
import { Store } from './store';
import { IC, touch, toast, fieldsFor, mediaThumb, carouselFieldSets, confirmInline } from './admin';
import { carouselTimes, slideTimes, setTime, setStay, timeForAll, clearTimes, snap, secsWords, timeOf, MIN_STAY } from './carouseltime';
import './carouseltime.css';

const ZOOM = 'dorma.timelineZoom', PPS = [6, 10, 16, 24, 36, 54];
const zoomNow = () => { try { const v = +localStorage.getItem(ZOOM); return PPS.includes(v) ? v : 16; } catch { return 16; } };
/** Drags a thing sideways: move(dx in px, along reading direction), then done(). */
function dragger(el, { start, move, done }) {
  el.addEventListener('pointerdown', (e) => {
    if (e.button) return; e.preventDefault(); e.stopPropagation(); el.setPointerCapture(e.pointerId); const x0 = e.clientX; let moved = false; if (start) start();
    const mv = (ev) => { if (Math.abs(ev.clientX - x0) > 2) moved = true; if (moved) move(ev.clientX - x0); };
    const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); done(moved); };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  });
}
const keys = (el, step) => el.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); step(d * (e.shiftKey ? 5 : 1)); });

/**
 * @param {any} sec the carousel
 * @param {{ picked:number, onPick:(i:number)=>void, go:(shown:number,stay:boolean)=>void, onName:()=>void }} o picked = slide index, -1 = every slide
 * @returns {HTMLElement & { _at:(shown:number, step:number, restart?:boolean)=>void }}
 */
export function carouselTimeline(sec, { picked = 0, onPick, go, onName }) {
  const cfg = () => Store.draft, tree = sec.source === 'tree', S = carouselFieldSets().slides[0][3];
  if (!Array.isArray(sec.slides)) sec.slides = [];
  let cur = tree ? -1 : Math.min(picked, sec.slides.length - 1), pps = zoomNow(), raf = 0, now = null;
  const bars = h('div', { class: 'ctl-bars', role: 'listbox', 'aria-label': 'Slides' }), scroll = h('div', { class: 'ctl-scroll', dir: 'ltr' }, bars);
  const inside = h('div', { class: 'ctl-in' }), edit = h('div', { class: 'ctl-edit' }), total = h('span', { class: 'ctl-total' });
  const shownIndex = (i) => sec.slides.slice(0, i).filter((s) => s && !s.hidden).length;
  const jump = (i) => { const s = sec.slides[i]; if (s && !s.hidden) go(shownIndex(i), true); };
  const pick = (i, show = true) => { cur = i; onPick(i); drawBars(); drawInside(); drawEdit(); if (show && i >= 0) jump(i); };
  const changed = () => { touch(); drawBars(); drawInside(); };

  /* ---- the slides ---- */
  function drawBars() {
    const keep = scroll.scrollLeft; bars.textContent = '';
    const T = carouselTimes(cfg(), sec); total.textContent = tree ? 'One slide per service, each ' + secsWords(timeOf(cfg(), sec, null, 'duration').v) : T.rows.filter((r) => !r.hidden).length + (T.rows.length === 1 ? ' slide, ' : ' slides, ') + secsWords(T.length) + ' in all';
    if (tree) { bars.append(h('p', { class: 'hint', text: 'This carousel fills itself from your services, so its slides are not listed here. The timing below is for every slide.' })); return; }
    T.rows.forEach((r) => {
      const name = plain(r.slide.title) || 'Slide ' + (r.i + 1), pic = r.slide.media || sec.defaultMedia || '';
      const len = h('small', { text: r.hidden ? 'Hidden' : r.hold ? 'Until they move on' : secsWords(r.stay) });
      const bar = h('div', { class: 'ctl-bar' + (r.i === cur ? ' on' : '') + (r.hidden ? ' off' : ''), role: 'option', tabindex: '0', 'aria-selected': String(r.i === cur), 'aria-label': 'Slide ' + (r.i + 1) + ', ' + name, 'data-i': r.i, onclick: () => pick(r.i) },
        h('span', { class: 'ctl-pic' }, pic ? mediaThumb(pic) : null), h('b', { text: (r.i + 1) + '. ' + name }), len);
      const width = (secs) => { bar.style.width = Math.max(58, secs * pps) + 'px'; }; width(r.hidden ? 3 : r.stay);
      bar.addEventListener('keydown', (e) => { if (e.target !== bar) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(r.i); } if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); const n = bars.querySelector('[data-i="' + (r.i + (e.key === 'ArrowRight' ? 1 : -1)) + '"]'); if (n) n.focus(); } });
      if (!r.hidden) {
        const grip = h('span', { class: 'ctl-grip', role: 'slider', tabindex: '0', title: 'Drag to change how long it stays', 'aria-label': 'Seconds on screen, slide ' + (r.i + 1), 'aria-valuemin': MIN_STAY, 'aria-valuenow': r.stay, 'aria-valuetext': secsWords(r.stay) });
        let want = r.stay; const x0 = () => bar.offsetWidth / pps; let base = 0;
        dragger(grip, { start: () => { base = Math.max(r.stay, x0()); }, move: (dx) => { want = Math.max(MIN_STAY, snap(base + dx / pps, 0.5)); width(want); len.textContent = secsWords(want); }, done: (m) => { if (!m) return; setStay(cfg(), sec, r.slide, want); if (cur !== r.i) pick(r.i); changed(); } });
        keys(grip, (d) => { setStay(cfg(), sec, r.slide, r.stay + d * 0.5); changed(); const g = bars.querySelector('[data-i="' + r.i + '"] .ctl-grip'); if (g) g.focus(); });
        grip.addEventListener('click', (e) => e.stopPropagation()); bar.append(grip);
      }
      bars.append(bar);
    });
    bars.append(h('button', { class: 'ctl-add', type: 'button', html: IC.plus + '<span>Add a slide</span>', onclick: () => { const s = S.blank(); s.media = ''; s.eyebrow = ''; const at = cur < 0 ? sec.slides.length : cur + 1; sec.slides.splice(at, 0, s); touch(); pick(at, false); } }));
    const head = h('i', { class: 'ctl-head', 'aria-hidden': 'true' }); bars.append(head); scroll.scrollLeft = keep;
  }

  /* ---- inside one slide ---- */
  function drawInside() {
    inside.textContent = ''; const all = cur < 0, slide = all ? null : sec.slides[cur], obj = all ? sec : slide; if (!all && !slide) return;
    const t = slideTimes(cfg(), sec, all ? sec.slides[0] || null : slide), read = (k) => timeOf(cfg(), sec, slide, k).v;
    const span = Math.max(3, Math.min(t.stay, Math.max(...t.lines.map((l) => (l.marks[l.marks.length - 1] || 0))) * 1.6 + 1.5));
    const box = (k, label, opts = {}) => { const i = h('input', { type: 'number', min: opts.min || 0, step: opts.by || 0.1, value: +(+opts.v).toFixed(2), 'aria-label': label + ' (seconds)' }); i.addEventListener('change', () => { opts.put(i.value === '' ? null : +i.value); changed(); }); return h('label', { class: 'ctl-num' }, i, h('span', { text: 's' })); };
    const ruler = h('div', { class: 'ctl-rule', 'aria-hidden': 'true' }); for (let s = 0; s <= span; s++) ruler.append(h('i', { style: 'left:' + (s / span * 100) + '%', text: s % (span > 14 ? 2 : 1) ? '' : s + ' s' }));
    inside.append(h('div', { class: 'ctl-row' }, h('span', { class: 'ctl-lab' }), h('div', { class: 'ctl-track rule' }, ruler), h('span', { class: 'ctl-num' })));
    t.lines.forEach((l) => {
      const at = read(l.key), track = h('div', { class: 'ctl-track' }), usable = all || l.shown;
      const bar = h('span', { class: 'ctl-it k-' + l.key + (usable ? '' : ' off'), role: 'slider', tabindex: '0', title: 'Drag to change when it appears', 'aria-label': l.label + ' appears at', 'aria-valuemin': 0, 'aria-valuenow': at, 'aria-valuetext': secsWords(at) });
      const words = h('b', { text: l.key === 'flow' && l.marks.length > 1 ? l.marks.length + ' buttons' : l.label }); bar.append(words);
      const gap = read('stagger'), place = (v) => { bar.style.left = Math.min(96, v / span * 100) + '%'; }; place(at); track.append(bar);
      if (l.key === 'flow') l.marks.slice(1).forEach((m, i) => track.append(h('i', { class: 'ctl-pip', style: 'left:' + Math.min(99, (at + (i + 1) * gap) / span * 100) + '%' })));
      let want = at;
      dragger(bar, { move: (dx) => { want = Math.min(span, snap(at + dx / track.offsetWidth * span)); place(want); num.querySelector('input').value = want; }, done: (m) => { if (!m) return; setTime(obj, l.key, want); changed(); if (!all) jump(cur); } });
      keys(bar, (d) => { setTime(obj, l.key, snap(at + d * 0.1)); changed(); const b = inside.querySelector('.k-' + l.key); if (b) b.focus(); });
      const num = box(l.key, l.label + ' appears at', { v: at, put: (v) => setTime(obj, l.key, v) });
      inside.append(h('div', { class: 'ctl-row' }, h('span', { class: 'ctl-lab' }, l.label, usable ? null : h('small', { text: 'not on this slide' })), track, num));
    });
    /* seconds that are lengths, not moments */
    const more = h('div', { class: 'ctl-more' }), item = (label, n) => more.append(h('div', { class: 'ctl-one' }, h('span', { text: label }), n));
    if (!all && t.steps) { item('Before the first step', box('first', 'Before the first step', { v: t.first, by: 0.5, put: (v) => setTime(obj, 'first', v) })); item('Each step stays', box('step', 'Each step stays', { v: t.step, by: 0.5, put: (v) => setTime(obj, 'step', v) })); }
    else if (!all) item('Stays on screen', box('duration', 'Stays on screen', { v: t.stay, by: 0.5, min: MIN_STAY, put: (v) => setTime(obj, 'duration', v) }));
    else if (!tree) item('Every slide stays', box('duration', 'Every slide stays', { v: read('duration'), by: 0.5, min: MIN_STAY, put: (v) => sec.slides.forEach((s) => setTime(s, 'duration', v)) }));
    item('Between two buttons', box('stagger', 'Between two buttons', { v: read('stagger'), put: (v) => setTime(obj, 'stagger', v) }));
    item('Change of picture', box('change', 'Change of picture', { v: read('change'), put: (v) => setTime(obj, 'change', v) }));
    if (!all) more.append(h('label', { class: 'toggle ctl-one' }, h('input', { type: 'checkbox', checked: !!slide.hold, onchange: (e) => { slide.hold = e.target.checked; changed(); } }), 'Wait until the visitor moves on'));
    inside.append(more, h('div', { class: 'ctl-acts' },
      all ? null : h('button', { class: 'btn sm', type: 'button', text: 'Use this timing on every slide', onclick: () => { timeForAll(cfg(), sec, slide); changed(); toast('Every slide now has this timing.'); } }),
      h('button', { class: 'btn sm', type: 'button', text: all ? 'Back to the site’s timing' : 'Back to the carousel’s timing', disabled: !(all ? Object.keys(sec.timing || {}).length || sec.slides.some((s) => s && s.timing && Object.keys(s.timing).length) : t.own), title: all ? 'As Design → Carousels says, on every slide' : 'This slide follows Every slide again', onclick: () => { clearTimes(sec, slide); changed(); } })));
  }

  /* ---- the words and picture of the picked slide ---- */
  function drawEdit() {
    edit.textContent = ''; const s = sec.slides[cur]; if (cur < 0 || !s) return;
    const MAIN = ['media', 'title', 'eyebrow', 'lede', 'flowId'], f = S.fields.filter((x) => x[1] !== 'timing' && x[0] !== 'hold');
    const upd = () => { drawBars(); drawInside(); onName(); }, move = (d) => { const j = cur + d; if (j < 0 || j >= sec.slides.length) return; const [x] = sec.slides.splice(cur, 1); sec.slides.splice(j, 0, x); touch(); pick(j); };
    const btn = (html, title, onclick, dis = false) => h('button', { class: 'btn sm', type: 'button', html, title, 'aria-label': title, disabled: dis, onclick });
    edit.append(h('div', { class: 'ctl-ehead' }, h('b', { text: 'Slide ' + (cur + 1) }), h('span', { class: 'ctl-eacts' },
      btn('◀ Earlier', 'Move this slide earlier', () => move(-1), cur === 0), btn('Later ▶', 'Move this slide later', () => move(1), cur === sec.slides.length - 1),
      btn(IC.copy + 'Duplicate', 'Duplicate this slide', () => { sec.slides.splice(cur + 1, 0, JSON.parse(JSON.stringify(s))); touch(); pick(cur + 1); }),
      btn((s.hidden ? IC.eye + 'Show' : IC.eyeOff + 'Hide'), s.hidden ? 'Show this slide' : 'Hide this slide', () => { s.hidden = !s.hidden; touch(); pick(cur, !s.hidden); }),
      h('button', { class: 'btn danger sm', type: 'button', text: 'Delete', disabled: sec.slides.length < 2, onclick: (e) => confirmInline(e.currentTarget, 'Delete slide ' + (cur + 1) + (plain(s.title) ? ', “' + plain(s.title) + '”' : '') + '?', () => { sec.slides.splice(cur, 1); touch(); pick(Math.max(0, cur - 1)); }) }))),
      fieldsFor(s, f.filter((x) => MAIN.includes(x[0])), upd),
      h('details', { class: 'sec-more' }, h('summary', {}, h('b', { text: 'More for this slide' }), h('span', { text: ' · picture on phones, places, colours, icon, sound' })), fieldsFor(s, f.filter((x) => !MAIN.includes(x[0])), upd)));
  }

  /* ---- the line that moves with the preview ---- */
  function tick() {
    raf = 0; const head = bars.querySelector('.ctl-head'); if (!box.isConnected || !now || !head) return;
    const bar = bars.querySelector('[data-i="' + now.i + '"]'); if (!bar) { head.style.opacity = '0'; return; }
    const t = now.t, off = now.step < 0 ? 0 : t.first + now.step * t.step, el = (performance.now() - now.at) / 1000, end = t.steps ? (now.step < 0 ? t.first : off + t.step) : t.stay, sec1 = Math.min(end, off + el);
    head.style.opacity = '1'; head.style.transform = 'translateX(' + (bar.offsetLeft + sec1 / t.stay * bar.offsetWidth) + 'px)';
    if (sec1 < end) raf = requestAnimationFrame(tick);
  }
  const box = h('div', { class: 'ctl' },
    h('div', { class: 'ctl-top' }, total, h('span', { class: 'ctl-zoom' },
      tree ? null : h('button', { class: 'chip' + (cur < 0 ? ' on' : ''), type: 'button', text: 'Timing of every slide', onclick: () => pick(cur < 0 ? 0 : -1, false) }),
      ...[[-1, '−', 'Shorter bars'], [1, '＋', 'Longer bars']].map(([d, t, l]) => h('button', { class: 'btn sm', type: 'button', text: t, title: l, 'aria-label': l, onclick: () => { pps = PPS[Math.max(0, Math.min(PPS.length - 1, PPS.indexOf(pps) + +d))]; try { localStorage.setItem(ZOOM, String(pps)); } catch { /* storage blocked */ } drawBars(); } })))),
    scroll, inside, edit);
  const every = box.querySelector('.ctl-zoom .chip'); if (every) every.addEventListener('click', () => every.classList.toggle('on', cur < 0));
  bars.addEventListener('click', () => { if (every) every.classList.toggle('on', cur < 0); });
  box._at = (shown, step) => { const list = sec.slides.map((s, i) => [s, i]).filter(([s]) => s && !s.hidden), x = list[shown]; if (!x) return; now = { i: x[1], step, at: performance.now(), t: slideTimes(cfg(), sec, x[0]) }; if (!raf) raf = requestAnimationFrame(tick); };
  drawBars(); drawInside(); drawEdit();
  return /** @type {any} */ (box);
}
