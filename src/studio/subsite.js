/* ================= SUBTITLES ON SITE VIDEOS =================
   Shows a Library video's spoken-word subtitles (m.subs, made in Library → the video → Subtitles from speech)
   over the video wherever it plays on the site, in the visitor's language. The video stays muted, so the words
   carry what is said. Rules and lines: subtitles.js. Also used by the studio's own preview (subspanel.js). */
import { subsOf, cueAt, cueText, SUB_SCALE } from './subtitles';
import './subsite.css';

/** Puts a subtitle box over one <video>. subs: normalized subtitles; lang: the language to show.
    Returns a function that removes it again. */
export function attachSubs(video, subs, lang, { force = false } = {}) {
  if (!video || !subs || (!subs.show && !force)) return () => {};
  if (video._subsOff) video._subsOff();
  const host = video.parentElement; if (!host) return () => {};
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
  const box = document.createElement('div'), line = document.createElement('span');
  box.className = 'vsubs vsubs-' + subs.look + ' vsubs-at-' + subs.at; box.setAttribute('aria-live', 'off'); box.append(line);
  host.append(box);
  let last = null;
  const draw = () => {
    const c = cueAt(subs.cues, video.currentTime || 0);
    if (c === last) return; last = c;
    const t = cueText(c, lang, subs.lang), ar = /[؀-ۿ]/.test(t);
    line.textContent = t; line.dir = ar ? 'rtl' : 'ltr'; line.lang = ar ? 'ar' : 'en';
    box.classList.toggle('on', !!t);
  };
  const size = () => { const h = video.getBoundingClientRect().height || host.getBoundingClientRect().height || 360;
    box.style.setProperty('--vsub-size', Math.max(12, Math.min(44, h * (SUB_SCALE[subs.size] || SUB_SCALE.m))) + 'px'); };
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(size) : null; if (ro) ro.observe(video);
  let raf = 0; const loop = () => { draw(); raf = video.paused ? 0 : requestAnimationFrame(loop); };
  const play = () => { if (!raf) raf = requestAnimationFrame(loop); };
  ['timeupdate', 'seeked'].forEach(e => video.addEventListener(e, draw)); video.addEventListener('play', play);
  size(); draw(); if (!video.paused) play();
  const off = () => { cancelAnimationFrame(raf); if (ro) ro.disconnect(); ['timeupdate', 'seeked'].forEach(e => video.removeEventListener(e, draw)); video.removeEventListener('play', play); box.remove(); video._subsOff = null; };
  off.redraw = () => { last = undefined; draw(); };
  video._subsOff = off;
  return off;
}

/** Every Library video under root that has subtitles switched on gets them (once). */
export function mountSubs(cfg, root) {
  if (!root || !cfg) return;
  root.querySelectorAll('video[data-mid]').forEach(v => {
    if (v._subsOff) return;
    const s = subsOf(cfg, v.dataset.mid); if (!s || !s.show) return;
    try { attachSubs(v, s, cfg.__lang || document.documentElement.lang || 'en'); } catch (e) { console.error('subtitles', e); }
  });
}
