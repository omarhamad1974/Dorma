/* ================= MOVING SHAPES AND DRAWING LINES · SITE =================
   Behind a section: a soft shape that keeps changing (GSAP MorphSVG) and/or a line down its side that draws itself as
   the visitor scrolls (GSAP DrawSVG). Site default: Design → Sections → Moving shapes and lines
   (cfg.theme.sections.shape…, line…); each section can choose its own in its own settings. Both plugins load only on
   pages that use them. Visitors who ask for less motion see the shape still and the line already drawn.
   Rules: motionlibs.js shapesFor, SHAPE_PATHS, linePath. */
import { gsap } from 'gsap';
import { shapesFor, screenSide, SHAPE_PATHS, linePath, CMYK } from './motionlibs';
import { STYLE_OPENERS } from './stylekit';
import { OPENING_KINDS } from './openings';
import './shapes.css';

const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}) => { const n = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => v != null && n.setAttribute(k, String(v))); return n; };
const hex = (v) => (/^#[0-9a-f]{3,8}$/i.test(String(v || '')) ? v : '');
let plugins = null;
const HEROES = new Set(['heroCarousel', 'hero', 'hero3d', 'modelHero', 'pageBanner', 'forCover', 'tableHero', 'tableAsk', 'tableDoors', 'streetRoad', 'pressFan', ...OPENING_KINDS, ...STYLE_OPENERS]); // heroes have their own picture and motion
const loadPlugins = () => plugins || (plugins = Promise.all([import('gsap/MorphSVGPlugin'), import('gsap/DrawSVGPlugin')]).then(([m, d]) => { gsap.registerPlugin(m.MorphSVGPlugin, d.DrawSVGPlugin); return true; }));

/** Adds the shapes and lines to the sections just drawn. built: [{sec, el}]. Returns a function that stops them. */
export function applyShapes(cfg, built, { rtl = false, reduce = false, ST = null } = {}) {
  const todo = (built || []).map(({ sec, el }) => ({ el, S: shapesFor(cfg, sec), sec })).filter((x) => x.el && x.sec && !HEROES.has(x.sec.type) && (x.S.shape !== 'none' || x.S.line !== 'none'));
  if (!todo.length) return () => {};
  const tweens = [], layers = [];
  let dead = false;
  todo.forEach(({ el, S }) => {
    const layer = document.createElement('div'); layer.className = 'sh-layer'; layer.setAttribute('aria-hidden', 'true');
    const acc = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#0072bc';
    if (S.shape !== 'none') {
      const box = document.createElement('div'); box.className = 'sh-shape sh-' + screenSide(S.side, rtl);
      box.style.setProperty('--sh-size', S.size + 'px'); box.style.opacity = String(S.alpha);
      const s = svg('svg', { viewBox: '0 0 200 200', preserveAspectRatio: 'xMidYMid meet' });
      const paths = SHAPE_PATHS[S.shape] || SHAPE_PATHS.blob;
      const colours = S.shape === 'cmyk' ? CMYK : [hex(S.color) || acc];
      const shapes = colours.map((c, i) => { const p = svg('path', { d: paths[i % paths.length], fill: c, opacity: S.shape === 'cmyk' ? 0.8 : null, transform: S.shape === 'cmyk' ? `translate(${[-34, 30, 4][i]} ${[-10, 22, -30][i]}) scale(.82)` : null, 'transform-origin': '100 100' }); s.append(p); return p; });
      box.append(s); layer.append(box);
      box._shapes = shapes; box._paths = paths;
    }
    if (S.line !== 'none') {
      const box = document.createElement('div'); box.className = 'sh-line sh-' + screenSide(S.lineSide, rtl);
      const H = Math.max(200, Math.round(el.offsetHeight * 0.92) || 800); // drawn to the section's real height, so the line keeps its thickness
      const s = svg('svg', { viewBox: `0 0 40 ${H}`, preserveAspectRatio: 'xMidYMin meet' });
      const colours = S.line === 'cmyk' ? CMYK : [hex(S.lineColor) || acc];
      const lines = colours.map((c, i) => { const p = svg('path', { d: linePath(S.line === 'cmyk' ? 'wave' : S.line, S.line === 'cmyk' ? (i - 1) * 5 : 0, H), fill: 'none', stroke: c, 'stroke-width': S.lineWidth, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }); s.append(p); return p; });
      box.append(s); layer.append(box); box._lines = lines;
    }
    el.classList.add('has-shapes'); el.prepend(layer); layers.push({ layer, el, S });
  });
  if (!reduce) loadPlugins().then(() => {
    if (dead) return;
    layers.forEach(({ layer, el, S }) => {
      const shape = layer.querySelector('.sh-shape'), line = layer.querySelector('.sh-line');
      if (shape) shape._shapes.forEach((p, i) => {
        const order = shape._paths.map((_, k) => shape._paths[(k + i + 1) % shape._paths.length]);
        const tl = gsap.timeline({ repeat: -1, yoyo: true, delay: i * 0.6 });
        order.forEach((d) => tl.to(p, { morphSVG: d, duration: 4 / S.speed, ease: 'sine.inOut' }));
        tweens.push(tl, gsap.to(shape, { rotation: S.shape === 'geo' ? 0 : 360, duration: 60 / S.speed, repeat: -1, ease: 'none' }));
      });
      if (line) line._lines.forEach((p, i) => {
        gsap.set(p, { drawSVG: '0%' });
        tweens.push(gsap.to(p, { drawSVG: '100%', ease: 'none', scrollTrigger: ST ? { trigger: el, start: 'top 80%', end: 'bottom 40%', scrub: 0.6 + i * 0.3 } : undefined, duration: ST ? undefined : 2 }));
      });
    });
  }).catch((e) => console.warn('Moving shapes could not load', e));
  return () => { dead = true; tweens.forEach((t) => { try { t.scrollTrigger && t.scrollTrigger.kill(); t.kill(); } catch (e) { /* gone */ } }); layers.forEach(({ layer, el }) => { layer.remove(); el.classList.remove('has-shapes'); }); };
}
