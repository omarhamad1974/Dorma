/* ================= TRY BEFORE YOU PICK · THE FLOATING PREVIEW =================
   A small preview that floats beside an open list of looks (typepick.js) or beside the tiles of palettes, styles, page
   themes and section backgrounds, and shows the choice under the pointer on a real part of the site. It is always on
   screen: beside the list on a computer, at the top of the screen on a phone with the choices under it. Nothing is
   saved until "Use this". What it shows comes from trymodel.js; the site itself is drawn by embed.js (?dpreview=1),
   fed a copy of the draft by postMessage. One frame is kept and used again, so the second list opens at once.
   When the big Live preview is open on a computer it shows the same choice on the full page (Admin.tryLive). */
import { h, siteMode, plain, mediaUrl } from './core';
import { Store } from './store';
import { Admin } from './admin';
import { isHoverFamily, isPhoneKind, locate, tryScene, tryValue } from './trymodel';
import './trypanel.css';

const clone = (o) => JSON.parse(JSON.stringify(o));
const FRAME_CSS = '.site-head,.site-foot,.bbar,.wa-fab,.dp-pick-hint,.crumbs-bar,.skip,#loader{display:none!important}html,body{scrollbar-width:thin}.try-low :is(.card,.bk-card,.post-card,.cat-card) .ph{aspect-ratio:3.4/1!important;height:auto!important;min-height:0!important}';
const narrow = () => innerWidth < 900;
const IC = {
  desk: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>',
  phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/></svg>',
  sun: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/></svg>',
  moon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z"/></svg>',
};
let P = null; // the one panel, kept between uses
let deviceKept = '', modeKept = '';

/** Builds the panel once per studio screen. */
function panel() {
  if (P && P.el.isConnected) return P;
  if (P) removeEventListener('message', P.onMsg);
  const frame = h('iframe', { class: 'try-frame', title: 'Preview of this choice', tabindex: '-1' });
  const stage = h('div', { class: 'try-stage' }, frame, h('div', { class: 'try-wait', text: 'Drawing the preview…' }));
  const name = h('b'), hint = h('small');
  const tool = (icon, label, onclick) => h('button', { type: 'button', class: 'try-t', title: label, 'aria-label': label, html: icon, onclick });
  const bDesk = tool(IC.desk, 'Computer width', () => { deviceKept = X.device = 'desktop'; sync(); }), bPhone = tool(IC.phone, 'Phone width', () => { deviceKept = X.device = 'phone'; sync(); });
  const bMode = tool(IC.sun, 'Light or dark mode', () => { modeKept = X.mode = X.mode === 'light' ? 'dark' : 'light'; sync(); X.sent = ''; send(); });
  const use = h('button', { type: 'button', class: 'btn sm primary try-use', text: 'Use this', onclick: () => X.job && X.job.onUse(X.value) });
  const cancel = h('button', { type: 'button', class: 'btn sm', text: 'Cancel', onclick: () => X.job && X.job.onCancel() });
  const el = h('section', { class: 'try-panel', role: 'region', 'aria-label': 'Preview before you pick', hidden: true },
    h('div', { class: 'try-head' }, h('span', { class: 'try-name', 'aria-live': 'polite' }, name, hint), h('span', { class: 'try-tools' }, bMode, bDesk, bPhone)),
    stage, h('div', { class: 'try-foot' }, h('span', { class: 'try-say' }), cancel, use));
  const X = { el, frame, stage, name, hint, use, cancel, ready: false, sent: '', job: null, value: '', device: 'desktop', mode: 'dark', timer: 0, onMsg: null, scale: 1 };

  function fit() {
    const r = stage.getBoundingClientRect(); if (!r.width || !r.height) return;
    const V = X.device === 'phone' ? (narrow() ? 520 : 390) : 1180;
    const s = Math.min(X.device === 'phone' && !narrow() ? .8 : 1, r.width / V);
    Object.assign(frame.style, { width: V + 'px', height: Math.ceil(r.height / s) + 'px', transform: 'scale(' + s + ')', left: Math.max(0, Math.round((r.width - V * s) / 2)) + 'px' });
  }
  function sync() {
    bDesk.setAttribute('aria-pressed', String(X.device === 'desktop')); bPhone.setAttribute('aria-pressed', String(X.device === 'phone'));
    bMode.innerHTML = X.mode === 'light' ? IC.moon : IC.sun; bMode.title = X.mode === 'light' ? 'Show it in dark mode' : 'Show it in light mode'; bMode.setAttribute('aria-label', bMode.title);
    fit(); settle(X.job);
  }
  function send() {
    const job = X.job; if (!X.ready || !job || !frame.contentWindow) return;
    const key = job.n + '|' + X.value + '|' + X.mode; if (key === X.sent) return; X.sent = key;
    const cfg = job.copy(X.value); if (!cfg) return;
    const s = tryScene(cfg, job.where, job.family, { mode: X.mode });
    frame.contentWindow.postMessage({ type: 'dorma:preview', cfg: s.cfg, go: { page: s.page } }, location.origin);
    settle(job);
  }
  /* after the site drew the choice: bring the part it changes into view, and play the hover when the choice is about that */
  function settle(job) {
    if (!job) return;
    [90, 420].forEach((ms, n) => setTimeout(() => {
      if (X.job !== job) return;
      try {
        const d = frame.contentDocument, w = frame.contentWindow;
        d.documentElement.classList.toggle('try-low', narrow() && /^card/.test(job.family)); // a phone's preview strip is low: flatter pictures, so the whole card shows
        const at = aim(d, job.family);
        if (at) { const r = at.getBoundingClientRect(), y = r.top + w.scrollY, tall = r.height > w.innerHeight * .8; w.scrollTo({ top: Math.max(0, job.family === 'edges' ? r.bottom + w.scrollY - w.innerHeight * .55 : tall ? y - 24 : y - (w.innerHeight - r.height) / 2), behavior: 'instant' }); }
        if (n && isHoverFamily(job.family)) playHover(d, job);
      } catch { /* the frame is being replaced */ }
      stage.classList.add('is-ready');
    }, ms));
  }
  X.onMsg = (e) => {
    if (e.origin !== location.origin || !e.data || e.data.type !== 'dorma:ready' || e.source !== frame.contentWindow) return;
    try { const d = frame.contentDocument; d.head.append(Object.assign(d.createElement('style'), { textContent: FRAME_CSS })); } catch { /* not ready */ }
    X.ready = true; X.sent = ''; send();
  };
  addEventListener('message', X.onMsg);
  new ResizeObserver(fit).observe(stage);
  Object.assign(X, { sync, send, fit });
  (document.querySelector('.adm') || document.body).append(el);
  frame.src = location.origin + location.pathname + '?dpreview=1#try-preview';
  P = X; return X;
}

/** The part of the page the choice changes. */
function aim(d, family) {
  const main = d.querySelector('#main') || d.body, q = (s) => main.querySelector(s);
  if (family === 'cards' || family === 'cardHover') return (narrow() && q(CARD)) || q('.bk-cards,.grid-cards,.ft-grid') || q(CARD);
  if (family === 'buttons') return q('.cta-b,.more');
  if (family === 'titles') return q('h1,h2');
  if (family === 'pictures' || family === 'picHover') return q('.ph');
  if (family === 'edges') { const l = main.querySelectorAll('.sec'); return l[l.length > 2 ? 1 : 0] || null; }
  return null; // whole looks stay where the reader scrolled to
}
const CARD = '.card,.bk-card,.ft-item,.qt,.post-card,.cat-card';

/** Plays a hover effect without a pointer: the site's own hover rules are copied to a class that is switched on and off. */
let hoverTimer = 0;
function playHover(d, job) {
  if (!d.getElementById('try-hover')) {
    const out = [];
    const walk = (rules) => [...rules].forEach((r) => {
      if (r.selectorText) { if (r.selectorText.includes(':hover') && /\.(chv|hv|card|bk-card)\b/.test(r.selectorText)) out.push(r.cssText.replace(/:hover/g, '.try-hv')); }
      else if (r.cssRules && (!r.media || d.defaultView.matchMedia(r.media.mediaText).matches)) walk(r.cssRules);
    });
    [...d.styleSheets].forEach((s) => { try { walk(s.cssRules); } catch { /* a font sheet from another site */ } });
    d.head.append(Object.assign(d.createElement('style'), { id: 'try-hover', textContent: out.join('\n') }));
  }
  clearInterval(hoverTimer); let on = false;
  const step = () => {
    if (!P || P.job !== job || !P.el.isConnected) { clearInterval(hoverTimer); return; }
    const t = d.querySelector('#main ' + (job.family === 'picHover' ? '.ph' : ':is(' + CARD + ')')); if (!t) return;
    on = !on; t.classList.toggle('try-hv', on);
    const r = t.getBoundingClientRect(), E = d.defaultView.PointerEvent;
    if (on) t.dispatchEvent(new E('pointermove', { clientX: r.left + r.width * .85, clientY: r.top + r.height * .2 })); else t.dispatchEvent(new E('pointerleave'));
  };
  step(); hoverTimer = setInterval(step, 1300);
}

let jobs = 0;
/**
 * Opens the floating preview.
 * @param {object} o
 * @param {string} o.family what the choice changes (trymodel.js FAMILIES, or 'look' / 'page')
 * @param {object} o.where trymodel.js locate()
 * @param {(value: any) => any} o.copy a copy of the draft with this choice in it
 * @param {(value: any) => void} o.onUse
 * @param {() => void} o.onCancel
 * @param {() => DOMRect} o.beside the list or tile it sits next to
 * @param {string} [o.device] opens at this width
 * @param {boolean} [o.passive] the pointer goes through it until a choice is held (tiles on the page)
 */
export function openTry(o) {
  const X = panel(), job = { n: ++jobs, ...o }; let lpTimer = 0;
  X.job = job; X.sent = ''; clearInterval(hoverTimer);
  X.device = o.device || deviceKept || (narrow() ? 'phone' : 'desktop'); X.mode = modeKept || siteMode(Store.draft);
  X.el.hidden = false; X.el.classList.toggle('is-passive', !!o.passive);
  const mine = () => X.job === job;
  function place() {
    if (!mine()) return;
    const vw = innerWidth, vh = innerHeight, r = o.beside();
    const left = r ? r.left - 24 : 0, right = r ? vw - r.right - 24 : vw, onRight = right >= Math.min(left, 460), room = onRight ? right : left, top = narrow() || room < 340;
    X.el.classList.toggle('is-top', top);
    if (top) Object.assign(X.el.style, { left: '0px', top: '0px', width: '100%', height: Math.round(Math.min(vh * .5, 460)) + 'px' });
    else {
      const w = Math.min(720, room), ht = Math.min(580, vh - 24, Math.max(400, w * .78));
      Object.assign(X.el.style, { width: w + 'px', height: ht + 'px', left: (onRight ? r.right + 12 : r.left - 12 - w) + 'px', top: Math.max(12, Math.min(r.top, vh - ht - 12)) + 'px' });
    }
  }
  const say = X.el.querySelector('.try-say');
  const api = {
    el: X.el, useBtn: X.use, place,
    /** Is the preview across the top of the screen (phones)? Then the list keeps under it. */
    topHeight: () => (X.el.classList.contains('is-top') ? X.el.offsetHeight : 0),
    show(value, label, { held = false, now = false } = {}) {
      if (!mine()) return;
      X.value = value; X.name.textContent = label; X.hint.textContent = now ? 'In use now' : 'Not saved yet';
      X.el.classList.toggle('is-held', held);
      say.textContent = o.passive && !held ? 'Click the choice to keep this open.' : narrow() ? '' : 'Nothing changes until you press Use this.';
      X.sync(); X.send();
      clearTimeout(lpTimer); if (Admin.tryLive && !narrow()) lpTimer = setTimeout(() => { if (mine()) Admin.tryLive(now ? null : () => ({ cfg: o.copy(value), key: 'try' + job.n + value })); }, 250);
    },
    close() {
      clearTimeout(lpTimer); if (!mine()) return;
      X.job = null; clearInterval(hoverTimer); X.el.hidden = true; if (Admin.tryLive) Admin.tryLive(null);
    },
    get open() { return mine(); },
  };
  X.sync(); place();
  return api;
}

/** For one setting of one settings object (admin.js select fields): what openTry needs, or null when no page shows it. */
export function tryField(obj, key, family, kind, options) {
  if (locate(Store.draft, obj).level === 'none') return null;
  return {
    family, device: isPhoneKind(kind) ? 'phone' : '',
    where: () => locate(Store.draft, obj),
    copy: (v) => { const o = (options || []).map((x) => (Array.isArray(x) ? x[0] : x)).find((x) => String(x) === String(v)); return tryValue(Store.draft, obj, key, o === undefined ? v : o); },
  };
}

/** The site's own words and picture for the small card drawings in the lists (trypanel.css .tk-…). */
export function tileLook(D) {
  const items = ((D && D.pages) || []).flatMap((p) => ((p && p.sections) || []).filter((s) => s && ['cards', 'grid', 'features'].includes(s.type)).flatMap((s) => s.items || []));
  const t = items.map((i) => plain(i && i.title)).find((x) => x && x.length < 26), m = ((D && D.media) || []).find((x) => x && x.kind === 'image' && !x.hidden && mediaUrl(x));
  return { title: t || 'Card title', pic: m ? mediaUrl(m) : '' };
}

/* ---------- tiles that sit on the page (palettes, styles, page themes, backgrounds) ---------- */
let T = null; // { ctl, tile, held }
function endTile() { if (!T) return; const t = T; T = null; t.tile.classList.remove('is-trying'); t.ctl.close(); document.removeEventListener('pointerdown', outside, true); document.removeEventListener('keydown', esc, true); removeEventListener('scroll', follow, true); }
const outside = (e) => { if (T && T.held && !T.ctl.el.contains(e.target) && !T.tile.contains(e.target)) endTile(); };
const esc = (e) => { if (e.key === 'Escape' && T) { const back = T.tile; e.stopPropagation(); endTile(); const f = back.matches('button') ? back : back.querySelector('button'); if (f) f.focus({ preventScroll: true }); } };
const follow = () => { if (T) { if (!T.tile.isConnected) endTile(); else T.ctl.place(); } };
function startTile(tile, o, held) {
  if (T && T.tile === tile) { if (held && !T.held) { T.held = true; T.ctl.show(o.id, o.label, { held: true, now: o.now }); } return; }
  if (T && T.held && !held) return; // a held choice stays until another is clicked
  endTile();
  const ctl = openTry({ family: o.family, where: o.where || { level: 'site' }, copy: o.copy, passive: true, beside: () => tile.getBoundingClientRect(), onUse: () => { endTile(); o.use(); }, onCancel: endTile });
  T = { ctl, tile, held }; tile.classList.add('is-trying');
  ctl.show(o.id, o.label, { held, now: o.now });
  document.addEventListener('pointerdown', outside, true); document.addEventListener('keydown', esc, true); addEventListener('scroll', follow, true);
}
/**
 * Makes a tile show its choice in the floating preview: while the pointer rests on it, and until Use this or Cancel once it
 * is clicked. o: { id, label, family, where, now, copy(): draft copy with the choice, use(): really choose it, onClick }
 * Returns the function to call from a click (a "Try it" button, or the tile itself).
 */
export function tryTile(tile, o) {
  let wait = 0;
  tile.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'mouse' || narrow()) return; clearTimeout(wait); wait = setTimeout(() => { if (tile.isConnected) startTile(tile, o, false); }, 280); });
  tile.addEventListener('pointerleave', () => { clearTimeout(wait); if (T && T.tile === tile && !T.held) endTile(); });
  return (e) => { clearTimeout(wait); startTile(tile, o, true); if (e && e.detail === 0 && T) T.ctl.useBtn.focus({ preventScroll: true }); }; // opened with the keyboard: Use this is next
}
/** A copy of the draft changed by fn (palettes, styles, page themes). */
export const copyWith = (fn) => { const c = clone(Store.draft); fn(c); return c; };
/** Leaving the tab closes the preview. */
export const stopTry = () => { endTile(); if (P && P.job) P.job.onCancel(); };
