/* ================= A VIDEO LOOK PLAYING IN A SMALL WINDOW =================
   Design → Da Vinci → A video: the first slides of the video in this look, drawn by the Video maker's own painter, over and
   over, with no sound. Several play at the same time, so each one is painted about 15 times a second, and only while it
   is on the screen. Less motion: one still moment. */
import { h, reduce } from './core';
import { buildVideo } from './makerpanel';
import { drawFrame } from './makerart';
import { videoForSize } from './videotemplates';

export function videoStage(cfg, p, { size = 'vertical', lang = 'en', slides = 4 } = {}) {
  const cv = h('canvas', { role: 'img', 'aria-label': 'The video in this look' }), wait = h('div', { class: 'dpk-wait', text: 'Drawing…' }), el = h('div', { class: 'vstage', style: 'display:contents' }, wait, cv);
  let off = false, raf = 0;
  (async () => {
    try {
      const v = videoForSize(p, size); v.lang = lang; v.slides = v.slides.slice(0, slides); v.voice.on = false; v.auto = true; // a short taste of it
      const R = await buildVideo(cfg, v, []); if (off) return;
      const big = document.createElement('canvas'); big.width = R.w; big.height = R.h; const g = big.getContext('2d'), k = Math.min(1, 720 / Math.max(R.w, R.h)); cv.width = Math.round(R.w * k); cv.height = Math.round(R.h * k); const c = cv.getContext('2d');
      const paint = (t) => { drawFrame(g, R, Math.min(t, R.tl.total - 0.01)); c.drawImage(big, 0, 0, cv.width, cv.height); };
      const first = (R.tl.parts.find((x) => x.type === 'slide') || R.tl.parts[0]); wait.remove();
      if (reduce) { paint(first.start + first.dur * 0.75); return; }
      let t0 = 0, last = -1; const step = (now) => { if (off) return; raf = requestAnimationFrame(step); if (!t0) t0 = now; if (now - last < 64 || !cv.isConnected || document.hidden) return; last = now; paint(((now - t0) / 1000) % R.tl.total); };
      paint(0); raf = requestAnimationFrame(step);
    } catch (e) { wait.textContent = 'This one could not be drawn: ' + ((e && e.message) || 'try again'); }
  })();
  return { el, stop() { off = true; cancelAnimationFrame(raf); } };
}
