/* ================= A PICTURE OR VIDEO INSIDE BIG LETTERS =================
   The words stay real text, so Arabic is shaped normally and screen readers read them. How: the picture lies underneath; above it
   a sheet with the words is blended: white sheet, black words = "screen"; black sheet, white words = "multiply" (class tm-dark).
   Both show the picture only through the letters. With no picture the words are solid. Sizes: openings.js lineSizes. Styles: openings.css (.tm-*). */
import { h, ui, reduce } from './core';
import { headLines, lineSizes } from './openings';

/** @param {{ text:string, media?:any, poster?:any, tag?:string, cls?:string, tall?:number }} o tall = the most of the screen's height the words may take (0 to 1) */
export function textMask({ text, media = null, poster = null, tag = 'h2', cls = '', tall = 0.65 }) {
  const lines = headLines(text).map((t) => h('span', { class: 'tm-line', text: t })), words = h(tag, { class: 'tm-words' }, lines.flatMap((l, i) => (i ? [' ', l] : [l])));
  const still = reduce && poster ? poster : media, video = still && still.querySelector ? still.querySelector('video') : null;
  const sheet = h('div', { class: 'tm-sheet' }, words), root = h('div', { class: 'tm ' + cls + (still ? ' tm-filled' : '') }, still ? h('div', { class: 'tm-media', 'aria-hidden': 'true' }, still) : null, sheet);
  let held = !!reduce, seen = false;
  const play = () => { if (!video) return; if (seen && !held) video.play().catch(() => {}); else video.pause(); };
  const fit = () => { const w = sheet.clientWidth - 2; if (w < 40) return; lines.forEach((l) => { l.style.fontSize = '100px'; });
    lineSizes(lines.map((l) => l.offsetWidth), w, innerHeight * tall, document.documentElement.dir === 'rtl' ? 1.15 : 0.95).forEach((s, i) => { if (s) lines[i].style.fontSize = s + 'px'; }); };
  if (typeof ResizeObserver !== 'undefined') { let was = -1; new ResizeObserver(() => { if (root.isConnected && sheet.clientWidth !== was) { was = sheet.clientWidth; fit(); } }).observe(root); }
  if (video) {
    video.muted = true; video.loop = true; video.playsInline = true; video.autoplay = false; video.removeAttribute('controls');
    const b = h('button', { type: 'button', class: 'tm-play', onclick: () => { held = !held; seen = true; name(); play(); } }), name = () => { b.textContent = held ? '▶' : '❚❚'; b.setAttribute('aria-label', ui(held ? 'Play' : 'Pause')); };
    name(); root.append(b);
    if (typeof IntersectionObserver !== 'undefined') new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; play(); }).observe(root);
  }
  requestAnimationFrame(fit); if (document.fonts) document.fonts.ready.then(fit);
  return root;
}
