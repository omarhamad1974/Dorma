/* ================= TABS, BEFORE / AFTER, MOVING STRIP AND TILE GRID SECTIONS · SITE =================
   - Tabs: a row of tabs (underline, pills, cards or a list beside the panel); each tab shows its own panel with a
     picture, heading, text, bullet points and a button. Can move on by itself every few seconds until the visitor
     picks a tab. Arrow keys move between tabs (mirrored in Arabic). On phones the tabs scroll sideways.
   - Before / after: two pictures on top of each other with a handle to drag (or a slider that follows the pointer).
     Sideways or up and down. In Arabic the "before" picture is on the right, where reading starts.
   - Moving strip: logos, pictures, words or icons gliding past in a loop. One or two rows (the second goes the other
     way), speed, direction, pause when the pointer is on it, faster while the page scrolls, a slanted band, faded
     edges. It can fill itself from Library categories (smartfill.js works the pictures out).
   - Tile grid (bento): tiles of mixed sizes (small, wide, tall, large, full row) in a tight grid; each tile a
     picture or a colour, with a small label, heading, text and an optional click.
   Every section starts by itself (on a page, in a modal, in the live preview), so nothing here needs site.js to call it.
   Settings: data.js SECTION_TYPES (tabs, beforeAfter, marquee, bento); templates: blocks.js; previews: typepick.js. */
import { styleKind } from './secstyle';
import './moresections.css';
import { gsap } from 'gsap';
import { stripItems, tileSizes } from './moremodel';
import { h, ui, ease, reduce, mediaBox, mediaItem, mediaUrl, eyebrowEl, emphasize, buttonEl, runAction, iconSvg, plain, hexOk, LANG, pad, NUM } from './core';

const isAct = (a) => !!(a && a.type && a.type !== 'none');
const clampN = (v, lo, hi, d) => { const n = +v; return v !== '' && v != null && Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
const pick = (v, list, d) => (list.includes(String(v ?? '')) ? String(v) : d);
const visible = (list) => (Array.isArray(list) ? list : []).filter((x) => x && typeof x === 'object' && !x.hidden);
const rtl = () => LANG.cur === 'ar' || (typeof document !== 'undefined' && document.documentElement.dir === 'rtl');
let seq = 0;
const lum = (hex) => { const v = String(hex).replace('#', ''), f = v.length === 3 ? v.split('').map((c) => c + c).join('') : v.slice(0, 6);
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255); return .2126 * r + .7152 * g + .0722 * b; };
const uid = (p) => p + '-' + (++seq).toString(36);

function head(sec, cls) {
  const box = h('div', { class: 'ms-head ' + (cls || ''), 'data-rv': '' }), eb = eyebrowEl('', sec.eyebrow); if (eb) box.append(eb);
  if (sec.title) box.append(h('h2', { class: 'h2', text: sec.title }));
  if (sec.text) box.append(h('p', { class: 'lede', html: emphasize(sec.text) }));
  return box.children.length ? box : null;
}
/** Runs fn once, the first time el comes into view (or at once where the browser can't tell). */
function whenShown(el, fn, margin = '0px 0px -12% 0px') {
  if (typeof IntersectionObserver === 'undefined') { requestAnimationFrame(() => fn()); return; }
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); fn(); } }, { rootMargin: margin });
  requestAnimationFrame(() => io.observe(el));
}
/** Calls fn every frame-ish until el leaves the page; returns a stop function. */
function whileOnPage(el, fn) {
  let on = true; const tick = () => { if (!on) return; if (!el.isConnected) { on = false; gsap.ticker.remove(tick); return; } fn(); };
  gsap.ticker.add(tick); return () => { on = false; gsap.ticker.remove(tick); };
}

/* ======================= TABS ======================= */
export const TAB_STYLES = ['line', 'pills', 'cards', 'side'];
/* a service's own colour (Pages and content → Services, servicelook.js sets it.iconColor) */
const svcColor = (it) => (/^#[\da-f]{3,8}$/i.test((it && it.iconColor) || '') ? 'color:' + it.iconColor : null);
export function tabsSection(cfg, sec) {
  const items = visible(sec.items), style = pick(styleKind(sec), TAB_STYLES, 'line');
  const picSide = pick(sec.picSide, ['end', 'start', 'top', 'none'], 'end'), fx = pick(sec.effect, ['fade', 'slide', 'rise', 'wipe'], 'slide');
  const align = pick(sec.align, ['start', 'center'], 'start'), ratio = /^\d+\/\d+$/.test(String(sec.ratio || '')) ? sec.ratio : '4/3';
  const w = h('div', { class: 'wrap' }), top = head(sec, 'al-' + align); if (top) w.append(top);
  const s = h('section', { class: 'sec ms-sec tb-sec' }, w);
  if (!items.length) { w.append(h('p', { class: 'lede ms-empty', text: ui('Items are on the way.') })); return s; }
  const id = uid('tb'), bar = h('div', { class: 'tb-bar', role: 'tablist', 'aria-label': plain(sec.title) || ui('Tabs'), 'aria-orientation': style === 'side' ? 'vertical' : 'horizontal' });
  const ink = style === 'line' || style === 'pills' ? h('span', { class: 'tb-ink', 'aria-hidden': 'true' }) : null; if (ink) bar.append(ink);
  const stage = h('div', { class: 'tb-stage' });
  const tabs = [], panels = [];
  items.forEach((it, i) => {
    const ic = it.icon ? iconSvg(cfg, it.icon) : '';
    const tab = h('button', { type: 'button', class: 'tb-tab' + (ic ? ' has-ic' : ''), role: 'tab', id: id + '-t' + i, 'aria-controls': id + '-p' + i, 'aria-selected': 'false', tabindex: '-1' },
      ic ? h('span', { class: 'tb-ic', html: ic }) : null,
      h('span', { class: 'tb-lbl' }, NUM.on ? h('small', { class: 'mono', text: pad(i + 1) }) : null, h('span', { text: it.title || ui('Tab') + ' ' + (i + 1) }),
        style === 'cards' && it.kicker ? h('small', { class: 'tb-sub', text: it.kicker }) : null));
    tab.addEventListener('click', () => { stopAuto(); show(i, true); });
    bar.append(tab); tabs.push(tab);
    const media = picSide !== 'none' && it.media && mediaItem(cfg, it.media) ? mediaBox(cfg, it.media, { ratio: ratio.split('/').reduce((a, b) => +a / +b), res: 1200 }) : null;
    if (media) media.style.aspectRatio = ratio;
    const txt = h('div', { class: 'tb-txt' });
    const hd = it.subtitle || it.title; if (hd) txt.append(h('h3', { class: 'h3 tb-h', text: hd }));
    if (it.text) txt.append(h('p', { class: 'lede', html: emphasize(it.text) }));
    if ((it.bullets || []).length) txt.append(h('ul', { class: 'blist' }, it.bullets.filter(Boolean).map((b) => h('li', {}, h('span', { class: 'dot', 'aria-hidden': 'true' }), b))));
    const btn = buttonEl(cfg, it.button); if (btn) txt.append(h('div', { class: 'tb-btns' }, btn));
    const panel = h('div', { class: 'tb-panel pic-' + (media ? picSide : 'none'), role: 'tabpanel', id: id + '-p' + i, 'aria-labelledby': id + '-t' + i, tabindex: '0', hidden: true },
      media ? h('figure', { class: 'tb-pic' }, media) : null, txt);
    stage.append(panel); panels.push(panel);
  });
  let cur = -1;
  const placeInk = (animate) => {
    if (!ink || cur < 0) return; const t = tabs[cur]; if (!t || !t.offsetWidth) return;
    const v = style === 'line' ? { x: t.offsetLeft, y: t.offsetTop + t.offsetHeight - 2, width: t.offsetWidth } : { x: t.offsetLeft, y: t.offsetTop, width: t.offsetWidth, height: t.offsetHeight };
    if (animate && !reduce) gsap.to(ink, { ...v, duration: .55, ease: ease(cfg) }); else gsap.set(ink, v);
  };
  function show(i, animate) {
    if (i === cur || !panels[i]) return;
    const old = panels[cur], nx = panels[i], dir = i > cur ? 1 : -1; cur = i;
    tabs.forEach((t, j) => { const on = j === i; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; t.classList.toggle('on', on); });
    placeInk(animate);
    if (bar.scrollWidth > bar.clientWidth + 2) { const t = tabs[i]; const l = t.offsetLeft - (bar.clientWidth - t.offsetWidth) / 2; bar.scrollTo ? bar.scrollTo({ left: l, behavior: animate && !reduce ? 'smooth' : 'auto' }) : (bar.scrollLeft = l); }
    if (!animate || reduce || !old) { if (old) old.hidden = true; nx.hidden = false; return; }
    const sign = (rtl() ? -1 : 1) * dir;
    stage.style.minHeight = stage.offsetHeight + 'px';
    gsap.killTweensOf([old, nx]);
    const tl = gsap.timeline({ onComplete: () => { stage.style.minHeight = ''; } });
    tl.to(old, { autoAlpha: 0, x: fx === 'slide' ? -30 * sign : 0, y: fx === 'rise' ? -14 : 0, duration: .28, ease: 'power2.in', onComplete: () => { old.hidden = true; gsap.set(old, { clearProps: 'all' }); } });
    tl.add(() => { nx.hidden = false; });
    if (fx === 'wipe') tl.fromTo(nx, { clipPath: sign > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)', autoAlpha: 1 }, { clipPath: 'inset(0 0% 0 0%)', duration: .75, ease: ease(cfg), clearProps: 'clipPath' });
    else tl.fromTo(nx, { autoAlpha: 0, x: fx === 'slide' ? 40 * sign : 0, y: fx === 'rise' ? 22 : 0 }, { autoAlpha: 1, x: 0, y: 0, duration: .6, ease: ease(cfg), clearProps: 'transform' });
    const kids = nx.querySelectorAll('.tb-txt > *'); if (kids.length) tl.fromTo(kids, { y: 12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .45, stagger: .06, ease: 'power3.out' }, '<.12');
    const img = nx.querySelector('.tb-pic .ph > *'); if (img) tl.fromTo(img, { scale: 1.12 }, { scale: 1, duration: 1.2, ease: 'expo.out' }, '<');
  }
  /* keyboard: arrows move along the tabs (mirrored in Arabic), Home and End jump to the ends */
  bar.addEventListener('keydown', (e) => {
    const n = tabs.length, back = rtl() ? 'ArrowRight' : 'ArrowLeft', fwd = rtl() ? 'ArrowLeft' : 'ArrowRight';
    let to = null;
    if (e.key === fwd || e.key === 'ArrowDown') to = (cur + 1) % n; else if (e.key === back || e.key === 'ArrowUp') to = (cur - 1 + n) % n;
    else if (e.key === 'Home') to = 0; else if (e.key === 'End') to = n - 1;
    if (to == null) return; e.preventDefault(); stopAuto(); show(to, true); tabs[to].focus();
  });
  /* moves on by itself every few seconds, until the visitor picks a tab or points at the section */
  const every = clampN(sec.auto, 0, 60, 0); let timer = 0, paused = false;
  function stopAuto() { if (timer) { clearInterval(timer); timer = 0; } }
  if (every > 0 && items.length > 1 && !reduce) {
    s.addEventListener('pointerenter', () => { paused = true; }); s.addEventListener('pointerleave', () => { paused = false; });
    s.addEventListener('focusin', () => { paused = true; });
    whenShown(s, () => { timer = setInterval(() => { if (!s.isConnected) return stopAuto(); if (!paused && !document.hidden) show((cur + 1) % items.length, true); }, every * 1000); });
  }
  const box = h('div', { class: 'tb tb-' + style + ' al-' + align + (style === 'side' ? ' tb-sidebox' : ''), 'data-rv': '' }, bar, stage);
  w.append(box);
  show(Math.min(items.length - 1, Math.max(0, clampN(sec.first, 1, 99, 1) - 1)), false);
  if (ink) { whenShown(box, () => placeInk(false), '0px'); if (typeof ResizeObserver !== 'undefined') { const ro = new ResizeObserver(() => { if (!box.isConnected) return ro.disconnect(); placeInk(false); }); ro.observe(bar); } }
  s._seq = { timing: sec.timing, parts: [['flow', { el: bar, play: (_, at) => { gsap.fromTo(tabs, { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .6, ease: ease(cfg), delay: at, stagger: .06 }); placeInk(false); } }, .15], ['media', stage, .3]] };
  return s;
}

/* ======================= BEFORE / AFTER ======================= */
const ARROWS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6 3 12l6 6M15 6l6 6-6 6"/></svg>';
export function beforeAfterSection(cfg, sec) {
  const dirY = sec.dir === 'y', start = clampN(sec.start, 0, 100, 50), handle = pick(sec.handle, ['circle', 'line', 'arrows'], 'circle');
  const width = pick(sec.width, ['small', 'medium', 'narrow', 'page', 'full'], 'page'), align = pick(sec.align, ['start', 'center', 'end'], 'center');
  const ratio = /^\d+\/\d+$/.test(String(sec.ratio || '')) ? sec.ratio : '16/9', ar = ratio.split('/').reduce((a, b) => +a / +b);
  const w = h('div', { class: 'wrap' }), top = head(sec, 'al-' + align); if (top) w.append(top);
  const s = h('section', { class: 'sec ms-sec ba-sec' + (width === 'full' ? ' ba-full' : '') }, w);
  const pic = (mid, cls) => { const b = mid && mediaItem(cfg, mid) ? mediaBox(cfg, mid, { ratio: ar, res: 1600 }) : h('div', { class: 'ph ba-blank' }); b.classList.add(cls); return b; };
  const after = pic(sec.image, 'ba-after'), before = pic(sec.media, 'ba-before');
  const labels = sec.labels !== false;
  const lb = labels && plain(sec.kicker) !== '-' ? h('span', { class: 'ba-tag ba-tag-b mono', text: sec.kicker || ui('Before') }) : null;
  const la = labels && plain(sec.sub) !== '-' ? h('span', { class: 'ba-tag ba-tag-a mono', text: sec.sub || ui('After') }) : null;
  const knob = h('span', { class: 'ba-knob', html: handle === 'line' ? '' : ARROWS });
  const bar = h('span', { class: 'ba-bar', role: 'slider', tabindex: '0', 'aria-label': ui('Drag to compare'), 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-orientation': dirY ? 'vertical' : 'horizontal' }, knob);
  const frame = h('div', { class: 'ba-frame ba-' + (dirY ? 'y' : 'x') + ' ba-h-' + handle + (sec.hover ? ' ba-hover' : '') + (sec.round !== false && width !== 'full' ? ' round' : '') }, after, before, la, lb, bar);
  frame.style.aspectRatio = ratio;
  let pos = start;
  const set = (p) => {
    pos = Math.max(0, Math.min(100, p)); const r = rtl() && !dirY;
    // "before" covers the start side up to the handle: the left in English, the right in Arabic, the top when up and down
    frame.style.setProperty('--ba', pos + '%');
    before.style.clipPath = dirY ? `inset(0 0 ${100 - pos}% 0)` : r ? `inset(0 0 0 ${100 - pos}%)` : `inset(0 ${100 - pos}% 0 0)`;
    bar.style[dirY ? 'top' : 'left'] = (r ? 100 - pos : pos) + '%';
    bar.setAttribute('aria-valuenow', String(Math.round(pos)));
    if (lb) lb.style.opacity = pos < 12 ? '0' : ''; if (la) la.style.opacity = pos > 88 ? '0' : '';
  };
  const fromEvent = (e) => { const b = frame.getBoundingClientRect();
    if (dirY) return ((e.clientY - b.top) / b.height) * 100;
    const x = ((e.clientX - b.left) / b.width) * 100; return rtl() ? 100 - x : x; };
  let drag = false;
  frame.addEventListener('pointerdown', (e) => { if (e.button > 0) return; drag = true; frame.setPointerCapture?.(e.pointerId); frame.classList.add('dragging'); gsap.killTweensOf(frame); set(fromEvent(e)); });
  frame.addEventListener('pointermove', (e) => { if (drag || (sec.hover && e.pointerType === 'mouse')) set(fromEvent(e)); });
  const end = () => { drag = false; frame.classList.remove('dragging'); };
  frame.addEventListener('pointerup', end); frame.addEventListener('pointercancel', end);
  bar.addEventListener('keydown', (e) => {
    const big = e.shiftKey ? 10 : 2, inc = rtl() && !dirY ? -big : big;
    const k = { ArrowRight: inc, ArrowLeft: -inc, ArrowDown: dirY ? big : 0, ArrowUp: dirY ? -big : 0 }[e.key];
    if (k) { e.preventDefault(); set(pos + k); } else if (e.key === 'Home') { e.preventDefault(); set(0); } else if (e.key === 'End') { e.preventDefault(); set(100); }
  });
  set(start);
  /* a small nudge the first time it is seen, so visitors know they can move it */
  if (sec.nudge !== false && !reduce) whenShown(frame, () => {
    const o = { p: pos }; gsap.timeline({ delay: .5 }).to(o, { p: Math.min(92, start + 14), duration: .55, ease: 'sine.inOut', onUpdate: () => !drag && set(o.p) })
      .to(o, { p: Math.max(8, start - 14), duration: .8, ease: 'sine.inOut', onUpdate: () => !drag && set(o.p) })
      .to(o, { p: start, duration: .55, ease: 'sine.inOut', onUpdate: () => !drag && set(o.p) });
  });
  const box = h('div', { class: 'ba-box al-' + align + ' bw-' + width + (sec.phoneFull !== false ? ' ph-full' : ''), 'data-rv': '' }, frame);
  const cap = (sec.caption || []).filter(Boolean).length ? h('p', { class: 'mono ba-cap al-' + align, text: sec.caption.filter(Boolean).map(plain).join('  ·  ') }) : null;
  if (width === 'full') { s.textContent = ''; if (top) s.append(h('div', { class: 'wrap' }, top)); s.append(box); if (cap) s.append(h('div', { class: 'wrap' }, cap)); }
  else { w.append(box); if (cap) w.append(cap); }
  return s;
}

/* ======================= MOVING STRIP ======================= */
export const STRIP_SPEEDS = { slow: 28, normal: 55, fast: 100 };
const SEPS = { dot: '<i class="mq-dot"></i>', star: '<svg viewBox="0 0 24 24"><path d="M12 2l2.6 7.4H22l-6 4.6 2.3 7.4L12 16.8 5.7 21.4 8 14 2 9.4h7.4Z"/></svg>', slash: '<b>/</b>', plus: '<b>+</b>' };
export function marqueeSection(cfg, sec) {
  const items = stripItems(sec), rows = clampN(sec.rows, 1, 2, 1), hh = clampN(sec.height, 12, 400, 56), ph = sec.phone === '' || sec.phone == null ? Math.round(hh * .8) : clampN(sec.phone, 10, 400, hh);
  const speed = STRIP_SPEEDS[sec.speed] || clampN(sec.speed, 5, 400, STRIP_SPEEDS.normal), tilt = clampN(sec.tilt, -8, 8, 0), sep = SEPS[sec.sep] || '';
  const look = pick(sec.look, ['plain', 'outline', 'pills'], 'plain');
  const w = h('div', { class: 'wrap' }), top = head(sec, 'al-' + pick(sec.align, ['start', 'center'], 'center')); if (top) w.append(top);
  const s = h('section', { class: 'sec ms-sec mq-sec' + (sec.bleed !== false ? ' mq-bleed' : '') }, w);
  if (!items.length) { if (top) w.append(h('p', { class: 'lede ms-empty', text: ui('Items are on the way.') })); else s.hidden = true; return s; }
  const one = (it) => {
    const m = it.media ? mediaItem(cfg, it.media) : null, u = m && m.kind === 'image' ? mediaUrl(m) : '', ic = !u && it.icon ? iconSvg(cfg, it.icon) : '';
    const kids = [u ? h('img', { src: u, alt: plain(it.text) || plain(m.alt) || plain(m.label) || '', loading: 'lazy', decoding: 'async', draggable: 'false' }) : null,
      ic ? h('span', { class: 'mq-ic', html: ic, style: svcColor(it) }) : null, !u && plain(it.text) ? h('span', { class: 'mq-word', text: it.text }) : null].filter(Boolean);
    if (!kids.length && m) kids.push(mediaBox(cfg, it.media, { ratio: 4 / 3, res: 500 }));
    return isAct(it.action) ? h('button', { type: 'button', class: 'mq-it', onclick: () => runAction(cfg, it.action) }, ...kids) : h('span', { class: 'mq-it' }, ...kids);
  };
  const set = (list) => { const g = h('div', { class: 'mq-set' }); list.forEach((it) => { g.append(one(it)); if (sep) g.append(h('span', { class: 'mq-sep', 'aria-hidden': 'true', html: sep })); }); return g; };
  const band = h('div', { class: 'mq-band mq-' + look + (sec.gray ? ' gray' : '') + (sec.fade !== false ? ' fade' : '') + (rows > 1 ? ' two' : ''), role: 'marquee', 'aria-label': plain(sec.title) || plain(sec.eyebrow) || ui('Moving strip'), 'data-rv': '' });
  band.style.setProperty('--mh', hh + 'px'); band.style.setProperty('--mhp', ph + 'px'); band.style.setProperty('--mgap', clampN(sec.gap, 0, 200, 56) + 'px');
  if (tilt) band.style.setProperty('--tilt', tilt + 'deg');
  if (hexOk(sec.bg)) { band.style.setProperty('--mbg', sec.bg); band.classList.add('has-bg'); }
  if (hexOk(sec.color)) band.style.setProperty('--mfg', sec.color);
  const lines = [];
  for (let r = 0; r < rows; r++) {
    const list = r ? items.slice().reverse() : items, track = h('div', { class: 'mq-track' }, set(list));
    band.append(h('div', { class: 'mq-row' }, track)); lines.push({ track, list, back: r % 2 === 1 });
  }
  (sec.bleed !== false ? s : w).append(sec.bleed !== false ? h('div', { class: 'mq-outer' }, band) : band);
  if (reduce) { band.classList.add('still'); return s; }
  /* starts when first seen: enough copies to cover the width twice, then one copy's width per loop */
  whenShown(band, () => {
    const tweens = [];
    lines.forEach(({ track, list, back }) => {
      const first = track.firstElementChild, wd = first.getBoundingClientRect().width; if (!wd) return;
      const need = Math.ceil((band.getBoundingClientRect().width || innerWidth) / wd) + 1;
      for (let k = 1; k < need + 1; k++) { const c = set(list); c.setAttribute('aria-hidden', 'true'); c.querySelectorAll('button').forEach((b) => { b.tabIndex = -1; }); track.append(c); }
      // "start": glides toward where reading starts (left in English, right in Arabic); "end" the other way; the second row turns back
      // copies sit after the first one (to the right in English, to the left in Arabic), so one copy's width is a seamless loop
      let toStart = sec.dir !== 'end'; if (back) toStart = !toStart;
      const D = rtl() ? wd : -wd;
      const tw = gsap.fromTo(track, { x: toStart ? 0 : D }, { x: toStart ? D : 0, duration: wd / speed, ease: 'none', repeat: -1 });
      tweens.push(tw);
    });
    let boost = 0, lastY = scrollY, hover = false;
    if (sec.pause !== false) { band.addEventListener('pointerenter', () => { hover = true; }); band.addEventListener('pointerleave', () => { hover = false; }); }
    band.addEventListener('focusin', () => { hover = true; }); band.addEventListener('focusout', () => { hover = false; });
    let ts = 1;
    whileOnPage(band, () => {
      if (sec.scrollBoost) { const dy = Math.abs(scrollY - lastY); lastY = scrollY; boost = Math.min(5, boost * .9 + dy * .06); } else boost = 0;
      const want = hover ? 0 : 1 + boost; ts += (want - ts) * .08; tweens.forEach((t) => t.timeScale(Math.max(0, ts)));
    });
  }, '200px 0px 200px 0px');
  return s;
}

/* ======================= TILE GRID (BENTO) ======================= */
export function bentoSection(cfg, sec) {
  const items = visible(sec.items), cols = clampN(sec.cols, 2, 6, 4), pcols = clampN(sec.phoneCols, 1, 2, 2), rowH = clampN(sec.rowH, 80, 600, 220);
  const look = pick(sec.look, ['overlay', 'below', 'panel'], 'overlay'), hover = pick(sec.hover, ['zoom', 'lift', 'glow', 'none'], 'zoom');
  const w = h('div', { class: 'wrap' }), top = head(sec, 'al-' + pick(sec.align, ['start', 'center'], 'start')); if (top) w.append(top);
  const s = h('section', { class: 'sec ms-sec bt-sec' }, w);
  if (!items.length) { w.append(h('p', { class: 'lede ms-empty', text: ui('Items are on the way.') })); return s; }
  const grid = h('div', { class: 'bt bt-' + look + ' bh-' + hover + (sec.round === false ? ' square' : '') });
  grid.style.setProperty('--cols', String(cols)); grid.style.setProperty('--pcols', String(pcols)); grid.style.setProperty('--rowh', rowH + 'px'); grid.style.setProperty('--gap', clampN(sec.gap, 0, 60, 14) + 'px');
  const sizes = tileSizes(items);
  items.forEach((it, i) => {
    const m = it.media && mediaItem(cfg, it.media), ic = it.icon ? iconSvg(cfg, it.icon) : '';
    const pic = m ? mediaBox(cfg, it.media, { ratio: sizes[i] === 'w' || sizes[i] === 'f' ? 2 : sizes[i] === 't' ? .5 : 1, res: sizes[i] === 'l' || sizes[i] === 'f' ? 1400 : 800 }) : null;
    if (pic) pic.classList.add('bt-ph');
    const txt = h('div', { class: 'bt-txt' }, ic && (!pic || look !== 'overlay') ? h('span', { class: 'bt-ic', html: ic, style: svcColor(it) }) : null,
      it.kicker ? h('small', { class: 'mono bt-k', text: it.kicker }) : null, it.title ? h('h3', { class: 'h3', text: it.title }) : null, it.text ? h('p', { text: it.text }) : null);
    const go = isAct(it.action);
    const tile = h('article', { class: 'bt-tile sz-' + sizes[i] + (pic ? ' has-pic' : ' no-pic') + (go ? ' go' : ''), role: go ? 'link' : null, tabindex: go ? '0' : null, 'data-rv': '' }, pic, txt.children.length ? txt : null,
      go ? h('span', { class: 'bt-go', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24"><path d="M7 17 17 7M9 7h8v8"/></svg>' }) : null);
    if (hexOk(it.color)) { tile.style.setProperty('--tbg', it.color); tile.classList.add('has-col'); }
    // text colour: the tile's own, else white or near-black, whichever reads better on the tile's colour
    if (hexOk(it.fg)) tile.style.setProperty('--tfg', it.fg); else if (hexOk(it.color) && !pic) tile.style.setProperty('--tfg', lum(it.color) > .55 ? '#10131c' : '#ffffff');
    if (go) { tile.addEventListener('click', () => runAction(cfg, it.action)); tile.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); runAction(cfg, it.action); } }); }
    grid.append(tile);
  });
  w.append(grid);
  s._seq = { timing: sec.timing, parts: [['flow', { el: grid, play: (_, at) => gsap.fromTo(grid.children, { y: 26, scale: .96, autoAlpha: 0 }, { y: 0, scale: 1, autoAlpha: 1, duration: .8, ease: ease(cfg), delay: at, stagger: .07, clearProps: 'transform' }) }, .15]] };
  return s;
}

export const MORE_SECTIONS = { tabs: tabsSection, beforeAfter: beforeAfterSection, marquee: marqueeSection, bento: bentoSection };
