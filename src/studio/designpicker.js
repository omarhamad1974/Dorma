/* ================= DA VINCI · THE PICKER =================
   A window over the studio that shows the part as it looks now and in its 3 other designs, each drawn in its own small
   live preview, side by side on a computer and one at a time (with Now · 1 · 2 · 3) on a phone. So the editor sees how
   each one looks before choosing. Computer or phone width can be switched. Nothing changes until "Use this design".
   Opened from Edit on page and from Outline (pageedit.js designsFor / findDesigns). What each preview shows comes from
   designscene.js. Each preview is the site itself at ?dpreview=1 (embed.js), fed its copy of the draft by postMessage. */
import { h } from './core';
import './designpicker.css';

const W = { desktop: 1280, phone: 390 };
const MODE_KEY = 'dorma.designPicker.device';
/* the site header and phone bars are hidden in the small previews, so the part itself is what shows */
const FRAME_CSS = '.site-head,.site-foot,.bbar,.wa-fab,.wa-bub,.dp-pick-hint,#loader{display:none!important}html,body{scrollbar-width:thin}';
let OPEN = null;

/**
 * @param {object} o
 * @param {string} o.title       what the designs are for ("Cards · What we print")
 * @param {string} [o.note]      a line under the title (e.g. linked saved section)
 * @param {Array<{ label: string, sub: string }>} o.list the designs
 * @param {(i: number) => { cfg: any, page: string, modal: string }} o.scene what preview i shows (-1 = how it is now)
 * @param {(i: number) => void} o.onUse   design i (from 0) was chosen
 * @param {() => void} [o.onMore]         "3 more designs"
 * @param {() => void} [o.onKeep]         "Keep it as it is" was pressed (without it, the same as closing)
 * @param {() => void} [o.onClose]        closed without choosing
 * @param {string} [o.empty]              shown when there are no designs
 * @param {boolean} [o.noNow]            no "Now" card (Design → Da Vinci: something new, nothing to compare with)
 * @param {string} [o.head]               the window's heading (default "Pick a design")
 * @param {string} [o.useLabel]          words on the main button of each design
 * @param {string} [o.moreLabel]          words on the "3 more designs" button
 * @param {any} [o.rate]                 thumbs up and thumbs down on each design (tasteui.js rating()): (i, card) => { buttons, note }
 * @param {boolean} [o.tall]            computers: the designs side by side in one row, so a whole section shows
 * @param {{ list: [string, string][], value: string, say?: string, on: (v: string) => void }} [o.levels] "How far to go": chips over the previews;
 *                                       on() makes new designs and calls update()
 * @param {boolean} [o.langs]           shows an English / Arabic switch over the previews
 * @param {(i: number, o: { lang: string, device: string }) => { el: HTMLElement, stop: () => void }} [o.paint] draws design i itself (a video) instead of a live preview of the site
 * @param {[string, string]} [o.widths]  words on the two width buttons (default Computer, Phone)
 * @returns {{ update(o: { list: any[] }): void, close(): void }}
 */
export function openDesignPicker(o) {
  if (OPEN) OPEN.close(true);
  let list = o.list || [], done = false, at = 0; // at: the one shown on a phone (0 = now, 1..3 designs)
  let lang = 'en';
  /** What a preview shows, in the language of the switch. */
  const sceneOf = (i) => { const s = o.scene(i); return o.langs ? { ...s, cfg: { ...s.cfg, site: { ...s.cfg.site, languages: lang } } } : s; };
  const narrow = () => matchMedia('(max-width:760px)').matches;
  let device = narrow() ? 'phone' : 'desktop'; // on a phone the designs show at phone width unless computer width was picked
  if (o.paint) device = 'phone'; // a video starts upright
  else try { const k = localStorage.getItem(MODE_KEY); if (k === 'phone' || k === 'desktop') device = k; } catch { /* storage blocked */ }
  const back = document.activeElement;

  const head = h('div', { class: 'dpk-head' });
  const grid = h('div', { class: 'dpk-grid' });
  const chips = h('div', { class: 'dpk-chips', role: 'tablist', 'aria-label': 'Which design to look at' });
  const box = h('div', { class: 'dpk', role: 'dialog', 'aria-modal': 'true', 'aria-label': o.head || 'Pick a design' }, head, chips, grid);
  const scrim = h('div', { class: 'dpk-scrim', onclick: (e) => { if (e.target === scrim) close(); } }, box);
  (document.querySelector('.adm') || document.body).append(scrim);

  /* ---------- one small live preview ---------- */
  const frames = []; let turn = 0; // turn: new designs, for the painted ones
  function paintCard(i) {
    const stage = h('div', { class: 'dpk-stage is-own' }), F = { i, stage, own: null, sent: '' };
    F.send = () => { const key = JSON.stringify([lang, device, turn]); if (key === F.sent) return; F.sent = key; if (F.own) F.own.stop(); F.own = o.paint(i, { lang, device }); stage.replaceChildren(F.own.el); };
    F.send(); frames.push(F); return F;
  }
  function frameCard(i) {
    if (o.paint) return paintCard(i);
    const iframe = h('iframe', { class: 'dpk-frame', title: i < 0 ? 'How it looks now' : 'Design ' + (i + 1), tabindex: '-1', loading: 'eager' });
    const stage = h('div', { class: 'dpk-stage' }, iframe, h('div', { class: 'dpk-wait', text: 'Drawing…' }));
    const F = { i, iframe, stage, ready: false, sent: '' };
    const send = () => {
      if (!F.ready || !iframe.contentWindow) return;
      const s = sceneOf(F.i), key = JSON.stringify([F.i, lang, list[F.i] && list[F.i].label, s.page, s.modal]);
      if (key === F.sent) return; F.sent = key;
      iframe.contentWindow.postMessage({ type: 'dorma:preview', cfg: s.cfg, go: { page: s.page, modal: s.modal || null } }, location.origin);
      stage.classList.add('is-ready');
    };
    F.send = send;
    iframe.addEventListener('load', () => { try { const d = iframe.contentDocument; d.head.append(Object.assign(d.createElement('style'), { textContent: FRAME_CSS + (o.tall ? '#main{padding-top:0!important}#main.dv-first>.fl-sec:first-of-type{border-top:0!important}' : '') })); } catch { /* not ready */ } });
    const s = o.scene(i);
    iframe.src = location.origin + location.pathname + '?dpreview=1#' + (s.page || '');
    frames.push(F);
    new ResizeObserver(() => fit(F)).observe(stage);
    return F;
  }
  /** Loads the preview again, so its entrance (and a pop-up's opening) plays once more. */
  function replay(F) { if (o.paint) { F.sent = ''; F.send(); return; } F.ready = false; F.sent = ''; F.stage.classList.remove('is-ready'); const s = o.scene(F.i); F.iframe.src = location.origin + location.pathname + '?dpreview=1&r=' + Date.now() + '#' + (s.page || ''); }
  function fit(F) {
    if (o.paint) return;
    const r = F.stage.getBoundingClientRect(); if (!r.width) return;
    const V = W[device], scale = Math.min(1, r.width / V);
    Object.assign(F.iframe.style, { width: V + 'px', height: Math.ceil(r.height / scale) + 'px', transform: 'scale(' + scale + ')', left: Math.max(0, Math.round((r.width - V * scale) / 2)) + 'px' });
  }
  const onMsg = (e) => {
    if (e.origin !== location.origin || !e.data || e.data.type !== 'dorma:ready') return;
    const F = frames.find((x) => x.iframe.contentWindow === e.source); if (!F) return;
    F.ready = true; F.sent = ''; F.send();
  };
  addEventListener('message', onMsg);

  /* ---------- drawing ---------- */
  const useBtn = (i) => h('button', { type: 'button', class: 'btn primary', text: o.useLabel || 'Use this design', onclick: () => { if (done) return; done = true; finish(); o.onUse(i); } });
  const keepBtn = () => h('button', { type: 'button', class: 'btn', text: 'Keep it as it is', onclick: () => { if (o.onKeep && !done) { done = true; finish(); o.onKeep(); return; } close(); } });
  function drawHead() {
    head.textContent = '';
    const devBtn = (d, label) => h('button', { type: 'button', class: 'btn sm' + (device === d ? ' on' : ''), 'aria-pressed': String(device === d), text: label, onclick: () => setDevice(d) });
    head.append(
      h('div', { class: 'dpk-ttl' }, h('b', { text: o.head || 'Pick a design' }), h('span', { text: o.title }), o.note ? h('small', { text: o.note }) : null),
      h('div', { class: 'dpk-tools' },
        h('span', { class: 'dpk-dev', role: 'group', 'aria-label': 'Preview width' }, devBtn('desktop', (o.widths || ['Computer', 'Phone'])[0]), devBtn('phone', (o.widths || ['Computer', 'Phone'])[1])),
        o.levels ? h('span', { class: 'dpk-dev', role: 'group', 'aria-label': 'How far to go' }, ...o.levels.list.map(([v, l]) => h('button', { type: 'button', class: 'btn sm' + (o.levels.value === v ? ' on' : ''), 'aria-pressed': String(o.levels.value === v), text: l, onclick: () => { if (o.levels.value === v) return; o.levels.value = v; drawHead(); o.levels.on(v); } }))) : null,
        o.langs ? h('span', { class: 'dpk-dev', role: 'group', 'aria-label': 'Preview language' }, ...[['en', 'English'], ['ar', 'العربية']].map(([v, l]) => h('button', { type: 'button', class: 'btn sm' + (lang === v ? ' on' : ''), 'aria-pressed': String(lang === v), text: l, onclick: () => { lang = v; drawHead(); frames.forEach((F) => F.send()); } }))) : null,
        o.onMore && list.length ? h('button', { type: 'button', class: 'btn sm', text: o.moreLabel || '3 more designs', onclick: () => o.onMore() }) : null,
        h('button', { type: 'button', class: 'dpk-x', 'aria-label': 'Close and keep it as it is', title: 'Close (Esc): keeps it as it is', text: '×', onclick: () => close() })));
  }
  function card(i) {
    const now = i < 0, d = list[i];
    let F = frames.find((x) => x.i === i);
    if (!F) F = frameCard(i);
    const thumbs = !now && o.rate ? o.rate(i) : null;
    const c = h('section', { class: 'dpk-card' + (now ? ' now' : ''), 'data-i': String(i) },
      h('div', { class: 'dpk-ct' }, h('b', { text: now ? 'Now' : 'Design ' + (i + 1) }), h('span', { text: now ? 'How it looks today' : d.label }), !now && d.sub ? h('small', { text: d.sub }) : null),
      F.stage, thumbs ? thumbs.note : null,
      h('div', { class: 'dpk-cb' }, h('button', { type: 'button', class: 'btn sm dpk-play', text: '↻ Play again', title: 'Show how it comes in (the animations and how a pop-up opens)', onclick: () => replay(F) }), thumbs ? thumbs.buttons : null, now ? keepBtn() : useBtn(i)));
    requestAnimationFrame(() => fit(F));
    return c;
  }
  function draw() {
    grid.textContent = ''; chips.textContent = '';
    box.classList.toggle('is-phone', device === 'phone' && !o.paint); box.classList.toggle('is-tall', !!o.tall); box.style.setProperty('--n', String(list.length + (o.noNow ? 0 : 1)));
    if (!list.length) { grid.append(h('p', { class: 'dpk-empty', text: o.empty || 'No other designs to show for this yet.' })); return; }
    const all = o.noNow ? list.map((_, i) => i) : [-1, ...list.map((_, i) => i)];
    if (narrow()) {
      if (at > list.length) at = 0;
      all.forEach((i, n) => chips.append(h('button', { type: 'button', role: 'tab', class: 'dpk-chip' + (n === at ? ' on' : ''), 'aria-selected': String(n === at), text: i < 0 ? 'Now' : String(i + 1), onclick: () => { at = n; draw(); } })));
      grid.append(card(all[at]));
      const nav = h('div', { class: 'dpk-pn' },
        h('button', { type: 'button', class: 'btn sm', text: '‹ Back', disabled: at === 0 || null, onclick: () => { at--; draw(); } }),
        h('span', { text: (at + 1) + ' of ' + all.length }),
        h('button', { type: 'button', class: 'btn sm', text: 'Next ›', disabled: at === all.length - 1 || null, onclick: () => { at++; draw(); } }));
      grid.append(nav);
    } else all.forEach((i) => grid.append(card(i)));
  }
  function setDevice(d) { device = d; if (!o.paint) try { localStorage.setItem(MODE_KEY, d); } catch { /* storage blocked */ } drawHead(); draw(); frames.forEach(o.paint ? (F) => F.send() : fit); }

  const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
  document.addEventListener('keydown', onKey, true);
  const mq = matchMedia('(max-width:760px)'), onMq = () => draw();
  mq.addEventListener('change', onMq);

  function finish() {
    frames.forEach((F) => { if (F.own) F.own.stop(); });
    removeEventListener('message', onMsg); document.removeEventListener('keydown', onKey, true); mq.removeEventListener('change', onMq);
    scrim.remove(); OPEN = null;
    if (back && back.isConnected && back.focus) try { back.focus({ preventScroll: true }); } catch { /* gone */ }
  }
  function close(silent = false) { if (done) return; done = true; finish(); if (!silent && o.onClose) o.onClose(); }

  drawHead(); draw();
  box.querySelector('.dpk-x').focus({ preventScroll: true });
  const api = {
    /** New designs ("3 more"): the previews of the designs are drawn again; Now stays. */
    update(n) {
      list = n.list || []; turn++;
      if (o.paint) { frames.splice(0).forEach((F) => F.own && F.own.stop()); drawHead(); draw(); return; }
      frames.filter((F) => F.i >= 0).forEach((F) => { F.sent = ''; F.stage.classList.remove('is-ready'); F.send(); });
      drawHead(); draw();
    },
    close,
  };
  OPEN = api;
  return api;
}
