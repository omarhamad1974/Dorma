/* ================= 3D HERO (OGL) · SITE =================
   Section type hero3d: a hero whose picture comes alive in WebGL: a waving print sheet, a picture that tilts with the
   pointer, ripples where the pointer moves, or the colours splitting apart like a CMYK print. Heading, text and up to
   two buttons sit on top. The picture itself is drawn first (so pre-rendered pages, slow phones, visitors who ask for
   less motion or browsers without WebGL simply see it still); OGL (a small WebGL library) loads only on pages with this
   section and stops drawing while the hero is off screen.
   Settings: data.js SECTION_TYPES.hero3d; rules: motionlibs.js hero3dSettings, hero3dOk. */
import './hero3d.css';
import { gsap } from 'gsap';
import { h, mediaBox, mediaItem, mediaUrl, eyebrowEl, emphasize, buttonEl, revealTitle, reduce, ease, plain } from './core';
import { hero3dSettings, hero3dOk } from './motionlibs';

const EFFECT = { wave: 0, tilt: 1, ripple: 2, cmyk: 3 };
const VERTEX = `
attribute vec2 uv; attribute vec3 position;
uniform float uTime, uStrength, uEffect; uniform vec2 uMouse;
varying vec2 vUv; varying float vShade;
void main(){
  vUv = uv; vec3 p = position; float z = 0.0; float over = 1.06;
  if (uEffect < 0.5) {
    z = (sin(p.x*3.0 + uTime*1.2)*0.06 + sin(p.y*4.0 + uTime*0.9)*0.04 + sin((p.x+p.y)*5.0 + uTime*1.7)*0.02) * uStrength;
    over = 1.0 + 0.12*uStrength;
  } else if (uEffect < 1.5) {
    float ay = uMouse.x*0.22*uStrength, ax = -uMouse.y*0.16*uStrength;
    float cy = cos(ay), sy = sin(ay); p = vec3(p.x*cy + p.z*sy, p.y, -p.x*sy + p.z*cy);
    float cx = cos(ax), sx = sin(ax); p = vec3(p.x, p.y*cx - p.z*sx, p.y*sx + p.z*cx);
    z = p.z; over = 1.0 + 0.2*uStrength;
  }
  vShade = z;
  gl_Position = vec4(p.xy * over / (1.0 + z*0.9), 0.0, 1.0);
}`;
const FRAGMENT = `
precision highp float;
uniform sampler2D tMap; uniform vec2 uCover, uMouse; uniform float uTime, uStrength, uEffect;
varying vec2 vUv; varying float vShade;
vec2 cover(vec2 uv){ return (uv - 0.5) * uCover + 0.5; }
void main(){
  vec2 uv = cover(vUv); vec3 col;
  if (uEffect > 1.5 && uEffect < 2.5) {
    vec2 m = uMouse*0.5 + 0.5; float d = distance(vUv, m);
    uv += normalize(vUv - m + 0.0001) * sin(d*38.0 - uTime*4.0) * 0.012 * uStrength * smoothstep(0.55, 0.0, d);
    uv += vec2(sin(vUv.y*9.0 + uTime*0.8), cos(vUv.x*7.0 + uTime*0.6)) * 0.002 * uStrength;
  }
  if (uEffect > 2.5) {
    vec2 off = (uMouse*0.014 + vec2(sin(uTime*0.7), cos(uTime*0.5))*0.004) * uStrength;
    col = vec3(texture2D(tMap, uv + off).r, texture2D(tMap, uv).g, texture2D(tMap, uv - off).b);
  } else col = texture2D(tMap, uv).rgb;
  col *= 1.0 + vShade * 2.6;
  gl_FragColor = vec4(col, 1.0);
}`;

function webglOk() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl') || c.getContext('experimental-webgl')); } catch (e) { return false; } }

export function hero3dSection(cfg, sec, { dispose = () => {} } = {}) {
  const S = hero3dSettings(sec);
  const root = h('section', { class: 'hs h3d h-' + S.height + ' al-' + S.align });
  const box = mediaBox(cfg, sec.media, { ratio: 16 / 9, res: 1920, bleed: true });
  const shade = h('div', { class: 'shade-hero' }); shade.style.opacity = String(S.shade);
  root.append(box, shade);
  if (cfg.theme && cfg.theme.grain) root.append(h('div', { class: 'grain' }));
  const inner = h('div', { class: 'wrap inner h3d-in' });
  const eb = eyebrowEl('', sec.eyebrow); if (eb) inner.append(eb);
  const title = h('h1', { class: 'display', text: sec.title || '' }); inner.append(title);
  if (sec.text) inner.append(h('p', { class: 'lede', html: emphasize(sec.text) }));
  const btns = [buttonEl(cfg, sec.button), buttonEl(cfg, sec.button2, 'arrow-link')].filter(Boolean);
  btns.forEach((b, i) => { if (!i) b.classList.add('hero-btn'); });
  if (btns.length) inner.append(btns.length > 1 ? h('div', { class: 'h3d-btns' }, ...btns) : btns[0]);
  root.append(inner);
  root._after = () => {
    if (!reduce) {
      if (sec.title) revealTitle(cfg, title, plain(sec.title), 0.15);
      gsap.fromTo([...inner.children].filter((n) => n !== title), { y: 22, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, ease: ease(cfg), stagger: 0.12, delay: 0.4 });
    }
    const m = mediaItem(cfg, sec.media), url = m && m.kind === 'image' ? mediaUrl(m) : '';
    const saveData = !!(navigator.connection && navigator.connection.saveData);
    if (!url || window.__DORMA_PRERENDER__ || !hero3dOk({ webgl: webglOk(), reduce, saveData })) return;
    start(root, box, url, S, dispose);
  };
  return root;
}

async function start(sect, pic, url, S, dispose) {
  let ogl;
  try { ogl = await import('ogl'); } catch (e) { console.warn('3D hero could not load', e); return; }
  if (!sect.isConnected) return;
  const { Renderer, Program, Mesh, Plane, Texture } = ogl;
  const renderer = new Renderer({ dpr: Math.min(2, window.devicePixelRatio || 1), alpha: true, antialias: true });
  const gl = renderer.gl, canvas = gl.canvas; canvas.className = 'h3d-canvas'; canvas.setAttribute('aria-hidden', 'true');
  const texture = new Texture(gl, { generateMipmaps: false, minFilter: gl.LINEAR });
  const uniforms = { tMap: { value: texture }, uTime: { value: 0 }, uStrength: { value: S.strength }, uEffect: { value: EFFECT[S.effect] }, uMouse: { value: [0, 0] }, uCover: { value: [1, 1] } };
  const program = new Program(gl, { vertex: VERTEX, fragment: FRAGMENT, uniforms });
  const mesh = new Mesh(gl, { geometry: new Plane(gl, { width: 2, height: 2, widthSegments: 64, heightSegments: 40 }), program });
  let ia = 16 / 9, live = true, seen = true, t = 0;
  const target = [0, 0];
  const resize = () => { const r = sect.getBoundingClientRect(); if (!r.width) return; renderer.setSize(r.width, r.height); const ca = r.width / r.height; uniforms.uCover.value = ca > ia ? [1, ia / ca] : [ca / ia, 1]; };
  const img = new Image(); img.crossOrigin = 'anonymous'; img.decoding = 'async';
  img.onload = () => { if (!live) return; texture.image = img; ia = img.naturalWidth / img.naturalHeight || ia; resize(); pic.append(canvas); requestAnimationFrame(() => canvas.classList.add('on')); };
  img.onerror = () => { live = false; }; // the still picture stays
  img.src = url;
  const move = (e) => { const r = sect.getBoundingClientRect(); target[0] = ((e.clientX - r.left) / r.width) * 2 - 1; target[1] = -(((e.clientY - r.top) / r.height) * 2 - 1); };
  const leave = () => { target[0] = 0; target[1] = 0; };
  sect.addEventListener('pointermove', move); sect.addEventListener('pointerleave', leave);
  const tick = (time, dt) => {
    if (!live || !seen || !texture.image) return;
    t += (dt / 1000) * S.speed; uniforms.uTime.value = t;
    const mo = uniforms.uMouse.value; mo[0] += (target[0] - mo[0]) * 0.06; mo[1] += (target[1] - mo[1]) * 0.06;
    renderer.render({ scene: mesh });
  };
  gsap.ticker.add(tick);
  const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver((es) => { seen = es.some((e) => e.isIntersecting); }) : null; if (io) io.observe(sect);
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null; if (ro) ro.observe(sect);
  dispose(() => { live = false; gsap.ticker.remove(tick); io && io.disconnect(); ro && ro.disconnect(); sect.removeEventListener('pointermove', move); sect.removeEventListener('pointerleave', leave);
    try { const ext = gl.getExtension('WEBGL_lose_context'); ext && ext.loseContext(); } catch (e) { /* gone */ } canvas.remove(); });
}
