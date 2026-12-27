/* ================= SITE: PLAYS A PRINT EFFECT OVER REAL CONTENT (effectbase.js) =================
   One runner for all of them: starts it (in view, with the scroll, or by a button), draws moment p, gives Skip and Play again, and always ends with the
   finished content, untouched. Nothing here changes a height, holds the scroll or hides the menu. */
import './effect.css';
import { h, ui, reduce } from './core';
import { clamp01, easeEffect, effectMode, effectSeconds, isWeak, scrollAt, scrollFits } from './effectbase';
import { P } from './stylebits';

const isPhone = () => typeof matchMedia === 'function' && matchMedia('(max-width:760px)').matches;
const hidden = () => !!document.querySelector('#loader:not(.out),.pc-cover:not(.pc-out)');
const seenInPreview = new Map(); // the studio redraws the page at every change: an effect plays there once, and again when its own settings change
const settings = (sec) => JSON.stringify([sec.plays, sec.seconds, sec.phones, sec.printer, sec.speed, sec.stepped, sec.curve, sec.paperLook, sec.ink, sec.size, sec.media, sec.arrive, sec.drift, sec.shape, sec.outline, sec.sample, sec.edge, sec.method, sec.coverTone, sec.tools, sec.ideas, sec.layers, sec.places, sec.core, sec.nodes, sec.items, sec.facts]);

/** The buttons of an effect. They keep their place from the start, so nothing jumps. */
export function effectControls(sec) {
  const b = (cls, word) => h('button', { type: 'button', class: 'fxb ' + cls, hidden: '', text: word });
  return { start: b('fxb-go', P(sec.playLabel) || ui('Start')), skip: b('fxb-skip', ui('Skip')), again: b('fxb-again', ui('Play again')) };
}
/** Runs the effect of one section.
    o.box = the element it covers, o.controls = effectControls(sec), o.draw(p, ms) paints moment p, o.clear() leaves the plain content. → { mode, play, finish } */
export function runEffect(s, sec, o) {
  o.box.dataset.fxbox = ''; // what is hidden in here is hidden on purpose: motionlevelsite.js contentFirst leaves it alone
  const phone = isPhone(), C = o.controls, total = effectSeconds(sec, phone) * 1000; let mode = effectMode(sec, { reduced: reduce, weak: isWeak(navigator), phone, prerender: !!window['__DORMA_PRERENDER__'] });
  const show = (b, on) => { if (b) b.hidden = !on; }, key = sec.id + settings(sec);
  if (o.preview && mode !== 'still') { if (seenInPreview.get(sec.id) === key) mode = 'seen'; else seenInPreview.set(sec.id, key); }
  let raf = 0, state = 'idle', at = 0, last = 0, io = null, unscroll = null;
  const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; if (io) { io.disconnect(); io = null; } if (unscroll) { unscroll(); unscroll = null; } };
  const finish = (keep = false) => {
    if (state === 'done') return; stop(); state = 'done'; const held = keep && [C.skip, C.start].includes(document.activeElement);
    o.clear(); s.classList.remove('fx-on'); show(C.skip, false); show(C.start, false); show(C.again, mode !== 'still' && sec.replay !== false);
    if (held && !C.again.hidden) C.again.focus({ preventScroll: true });
  };
  const draw = (p, ms) => { try { o.draw(clamp01(p), ms); } catch (e) { console.error('print effect', sec.type, e); finish(); } };
  const cover = (ms = 0) => { state = 'ready'; s.classList.add('fx-on'); show(C.again, false); draw(0, ms); };
  const tick = (t) => {
    raf = 0; if (!s.isConnected) { stop(); return; }
    if (hidden()) { last = 0; raf = requestAnimationFrame(tick); return; } // waits behind the page loader or a page change
    at += last ? Math.min(60, t - last) : 0; last = t; if (at >= total) { finish(true); return; }
    draw(easeEffect(at / total), at); if (state === 'playing') raf = requestAnimationFrame(tick);
  };
  const play = () => { stop(); at = last = 0; const held = [C.again, C.start].includes(document.activeElement); cover(); if (state === 'done') return; state = 'playing'; show(C.start, false); show(C.skip, sec.skip !== false); if (held && !C.skip.hidden) C.skip.focus({ preventScroll: true }); raf = requestAnimationFrame(tick); };
  const whenSeen = (fn) => { if (typeof IntersectionObserver !== 'function') { fn(); return; } io = new IntersectionObserver((es) => { if (!s.isConnected) { io && io.disconnect(); return; } if (es.some((e) => e.isIntersecting)) fn(); }, { rootMargin: '0px 0px -18% 0px' }); io.observe(o.box); };
  const follow = () => {
    let wait = 0, most = 0; const run = () => { wait = 0; if (!s.isConnected) { stop(); return; } const r = o.box.getBoundingClientRect(), d = document.documentElement; most = Math.max(most, scrollAt(r.top, o.box.offsetHeight, innerHeight, scrollY + innerHeight >= d.scrollHeight - 4)); if (most >= 1) finish(); else draw(most, most * total); }; // printed stays printed
    const on = () => { if (!wait) wait = requestAnimationFrame(run); }; addEventListener('scroll', on, { passive: true }); addEventListener('resize', on); unscroll = () => { removeEventListener('scroll', on); removeEventListener('resize', on); if (wait) cancelAnimationFrame(wait); }; run();
  };
  C.skip.onclick = () => finish(true); C.again.onclick = play; C.start.onclick = play;
  /* someone who moves into the content with the keyboard, searches in the page or prints it needs all of it now */
  o.box.addEventListener('focusin', (e) => { if (e.target !== C.start && state !== 'done' && state !== 'idle') finish(); });
  const all = () => { if (!s.isConnected) { removeEventListener('beforeprint', all); return; } if (state !== 'idle') finish(); }; addEventListener('beforeprint', all);
  if (mode === 'still' || mode === 'seen') { finish(); return { mode, play, finish }; }
  if (mode === 'tap') { cover(); show(C.start, true); show(C.skip, sec.skip !== false); }
  else if (mode === 'scroll' && scrollFits(o.box.getBoundingClientRect().top, o.box.offsetHeight, innerHeight)) { cover(); if (state !== 'done') follow(); }
  else { cover(); show(C.skip, sec.skip !== false); whenSeen(play); }
  return { mode, play, finish };
}
