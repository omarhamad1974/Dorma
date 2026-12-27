/* ================= A CAROUSEL, FILMED AS IT IS =================
   Runs inside the preview frame (embed.js, ?dpreview=1) that shows one carousel (#_ad/<id>). The page's own clock is
   stopped and moved by hand, so every frame of the video is the carousel itself at that second: its pictures, movement,
   words, buttons and timing. Painting: filmdom.js. The studio side encodes the frames (smoothvideo.js renderSmooth). */
import gsap from 'gsap';
import { painter, fontCss, smallPictures } from './filmdom';
import { readable } from './dotschange';
import { logoNode, forceLang, forceMotion } from './core';
import { carouselTimes } from './carouseltime';
import { filmLength } from './carouselfilmplan';
import { Site, renderSite } from './site';
import { Store } from './store';

/* Without a wait it is the next task by message: a timer of 0 takes 4 ms, and a whole second when the tab is behind another. */
const post = new MessageChannel(), waiting = []; post.port1.onmessage = () => { const f = waiting.shift(); if (f) f(); };
const later = (ms = 0) => new Promise((r) => { if (ms) setTimeout(r, ms); else { waiting.push(r); post.port2.postMessage(0); } });

/** Starts filming: { W, H, length, starts, drawAt(g, t), over(), end() }. starts: when each slide came on, filled while filming. width: the video's width in pixels. length: about how long
    one round takes. over(): the round has ended, the first slide is coming back. */
export async function filmCarousel({ width = 1080, logo = true, lang = '' } = {}) {
  forceLang(lang); forceMotion();
  document.documentElement.classList.add('filming');
  const page = (location.hash || '').slice(1);
  Site.filming = true; Site.heroStart = 0; Site.heroStay = false; let at = 0, began = false, done = false; const starts = [{ slide: 0, at: 0 }]; Site.onHero = (slide, step) => { if (slide || step >= 0) began = true; else if (began) done = true;
    if (!done && slide !== starts[starts.length - 1].slide) starts.push({ slide, at }); };
  /* everything that asks for the time or the next frame (3D objects) gets the film's own clock */
  const real = { now: performance.now, raf: window.requestAnimationFrame, caf: window.cancelAnimationFrame }, P0 = performance.now(); let queue = new Map(), n = 1e6;
  performance.now = () => P0 + at * 1000; window.requestAnimationFrame = (f) => { queue.set(++n, f); return n; }; window.cancelAnimationFrame = (i) => { if (!queue.delete(i)) real.caf.call(window, i); };
  const frame = () => { const q = queue; queue = new Map(); q.forEach((f) => { try { f(performance.now()); } catch (e) { console.error('film', e); } }); };
  /* stop the clock, then draw the carousel again from its first second */
  gsap.ticker.remove(gsap.updateRoot); const T0 = gsap.ticker.time; gsap.updateRoot(T0);
  renderSite(Store.draft, page);
  const root = /** @type {HTMLElement} */ (document.querySelector('.hc')); if (!root) throw new Error('There is no carousel to film');
  for (let i = 0; i < 100 && !root.querySelector('.slide[aria-hidden="false"]'); i++) { frame(); await later(20); } // its first slide is on
  if (logo) { const b = document.createElement('div'); b.className = 'film-logo'; b.append(logoNode(Store.draft, 'header', 'dark')); root.append(b); }
  await document.fonts.ready;
  /* pictures are read again in a way a canvas may keep; one from a host that refuses stays out of the film (filmdom.js) */
  const pictures = async () => { readable(root.querySelector('.stage')); await Promise.all([...root.querySelectorAll('.stage img')].map((el) => { const im = /** @type {HTMLImageElement} */ (el); if (im.complete && im.naturalWidth) return null; im.loading = 'eager'; return im.decode().catch(() => {}); })); };
  await pictures(); await smallPictures(document.body);
  const thing = root.querySelector('.co'); if (thing) for (let i = 0; i < 300 && !thing.classList.contains('co-flat') && !thing.querySelector('canvas'); i++) { frame(); gsap.ticker.tick(); await later(30); } // its 3D object is ready
  /* a hall to walk through: its pictures hang before the walk goes on */
  const hall = /** @type {any} */ (root.querySelector('.hc-hall')), hung = async (n) => { for (let i = 0; i < n && hall && hall.isConnected && !hall._ready(); i++) { frame(); await later(30); } };
  await hung(400);
  const words = JSON.stringify((Site.page && Site.page.sections) || []) + JSON.stringify((Site.cfg && Site.cfg.flows) || []);
  const P = painter(root, { scale: width / root.clientWidth, fonts: await fontCss(root, words) });
  const seen = new WeakMap();
  const css = (t) => document.getAnimations().forEach((a) => { if (!a.effect || a.constructor.name === 'Animation') return; if (!seen.has(a)) { seen.set(a, t); a.pause(); } a.currentTime = (t - seen.get(a)) * 1000; });
  async function drawAt(g, t) {
    at = t; gsap.updateRoot(T0 + t); frame(); await later();
    for (let i = 0; i < 40 && Site.heroWait; i++) await later(30); // the next picture is still loading: the clock waits for it
    await hung(100);
    css(t);
    await Promise.all([...root.querySelectorAll('.slide video')].map((v) => { if (getComputedStyle(v.closest('.slide')).visibility === 'hidden') return null; v.pause(); if (!v.duration) return null; if (!seen.has(v)) seen.set(v, t);
      const at = (t - seen.get(v)) % v.duration; if (Math.abs(v.currentTime - at) < 0.01) return null; return new Promise((ok) => { const done = () => ok(null); v.addEventListener('seeked', done, { once: true }); setTimeout(done, 800); v.currentTime = at; }); }));
    if (!g) return; // a frame someone else paints
    await pictures(); await smallPictures(root);
    await P.paint(g, () => { frame(); gsap.ticker.tick(); gsap.updateRoot(T0 + t + 0.0001); }); // canvases are drawn in the same breath as they are copied
  }
  function end() { document.documentElement.classList.remove('filming'); Site.filming = false; performance.now = real.now; window.requestAnimationFrame = real.raf; window.cancelAnimationFrame = real.caf; gsap.ticker.add(gsap.updateRoot); }
  const page0 = Site.page || {}, sec = (page0.sections || []).find((s) => s && s.type === 'heroCarousel') || {}, times = carouselTimes(Site.cfg || {}, sec);
  const length = filmLength(times.rows, (Site.cfg && Site.cfg.motion) || {}, sec), alone = times.rows.filter((r) => !r.hidden).length < 2 && !times.rows.some((r) => !r.hidden && r.steps);
  return { length, starts, over: () => done || (alone && at >= length), W: width, H: Math.round(width * P.H / P.W), drawAt, end, count: P.count };
}
