/* ================= CHOOSE PRINT IN 3D · THE STAGE =================
   One canvas that shows a look (printvisual.js) and moves to the part a question is about: the spine for the binding, an
   open spread for the paper, the cover in the light for the finishing, piles for the quantity. Turns by dragging and with
   the arrow keys. The drawing (print3d.js) loads when the stage comes near the screen and is given back to the browser
   far away from it. Used by printbuilder.js, papersizesite.js and relatedsite.js. */
import './printstage.css';
import { gsap } from 'gsap';
import { h, ui, deviceReduce, plain, reduce, LANG } from './core';
import { picture } from './turn3dsite';
import { onLogo, visitorLogo } from './logopreviewsite';
import { fmtLength } from './papersizes';
import { viewFor } from './printvisual';
import { backArt, foldArt, frontArt, letterArt, pageArt, personArt } from './printart';

let can = null;
/** Can this visitor see it? (Not in pre-rendered pages, without WebGL 2, or when saving data.) */
export function canPrint3d() {
  if (window['__DORMA_PRERENDER__'] || (navigator['connection'] && navigator['connection'].saveData)) return false;
  if (can == null) { try { const c = document.createElement('canvas'), g = c.getContext('webgl2'); can = !!g; const x = g && g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch { can = false; } }
  return can;
}
const hexOf = (v) => { const m = String(v).trim().match(/^#([\da-f]{3}|[\da-f]{6})$/i); if (m) return m[1].length === 3 ? '#' + [...m[1]].map((x) => x + x).join('') : '#' + m[1]; const n = String(v).match(/[\d.]+/g); return n && n.length > 2 ? '#' + n.slice(0, 3).map((x) => Math.round(+x).toString(16).padStart(2, '0')).join('') : ''; };
/** The site's own two colours for the sample design. */
export function siteColours() { const s = getComputedStyle(document.documentElement), a = hexOf(s.getPropertyValue('--accent')) || '#0072bc'; const d = (parseInt(a.slice(1, 3), 16) * 0.3 + parseInt(a.slice(3, 5), 16) * 0.59 + parseInt(a.slice(5, 7), 16) * 0.11) / 255; return d > 0.55 ? { color: '#14233f', pop: a } : { color: a, pop: '#ffcb08' }; }

/**
 * @param {any} cfg
 * @param {{ design?: any, tryLogo?: boolean, measures?: boolean, unit?: string, label?: string, dispose?: (f: () => void) => void, room?: number[] }} o
 *   design: { color, pop, name, cover, inside } (Library ids for the pictures)
 */
export function printStage(cfg, o = {}) {
  const NS = 'http://www.w3.org/2000/svg', lines = document.createElementNS(NS, 'svg'); lines.setAttribute('class', 'p3-lines'); lines.setAttribute('aria-hidden', 'true');
  const tag = () => h('span', { class: 'p3-tag', 'aria-hidden': 'true', dir: 'ltr' }), tw = tag(), th = tag(), note = h('span', { class: 'p3-note', 'aria-hidden': 'true' }), hint = h('span', { class: 'p3-hint', 'aria-hidden': 'true', text: ui('Drag to turn') });
  const el = h('div', { class: 'p3', tabindex: '0', role: 'img', 'aria-label': o.label || ui('A 3D model. Drag, or use the left and right arrows, to turn it.') }, h('span', { class: 'p3-wait', 'aria-hidden': 'true' }), lines, tw, th, note, hint);
  const live = canPrint3d(), still = reduce || deviceReduce, rtl = () => LANG.cur === 'ar', brand = plain(o.design && o.design.name) || plain((cfg.site || {}).brand) || plain((cfg.site || {}).name) || '';
  const design = { ...siteColours(), ...Object.fromEntries(Object.entries(o.design || {}).filter(([k, v]) => v && k !== 'name')), name: brand };
  let scene = null, look = null, role = '', extra = {}, gone = false, near = false, seen = false, W = 0, H = 0, was = false, dirty = true, held = null, built = '', artKey = '', art = null, logo = null, logoN = 0, run = 0, heapKey = '', ghostKey = '', pics = null;
  const at = { w: 0, h: 0, open: 0, fan: 0, share: 0, back: 0, turn: -30, roll: 0, lean: 14, k: 0, ax: 0, ay: 0, near: 1, man: 0, pen: 0, piles: 0, ghost: 0, lamp: 0, dx: 0, dy: 0 }, want = { ...at }, hand = { turn: 0, lean: 0 }; let clock = 0;

  /** On a blank sheet the finish covers the whole of it. */
  const maskAll = () => { const c = document.createElement('canvas'); c.width = c.height = 4; const g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 4, 4); return c; };
  const makeArt = (L) => {
    const s = { ...design, logo, media: pics && pics.cover, inside: pics && pics.inside, rtl: rtl(), bw: L.colour === 'bw' };
    if (L.art === 'blank') { const c = document.createElement('canvas'); c.width = c.height = 4; return { front: c, mask: maskAll(), back: c, pages: [] }; }
    if (L.kind === 'fold') { const f = foldArt(L.w, L.h, L.fold === 'half' ? [0.5, 0.5] : L.fold === 'gate' ? [0.25, 0.5, 0.25] : [1 / 3, 1 / 3, 1 / 3], s); return { ...f, pages: [] }; }
    const letter = L.kind === 'envelope' || L.art === 'letter', f = letter ? letterArt(L.w, L.h, { ...s, window: L.window === 'yes' }, L.kind === 'envelope') : frontArt(L.w, L.h, { ...s, centre: L.kind === 'sticker' }), inside = ['booklet', 'folder', 'envelope'].includes(L.kind);
    return { front: f.art, mask: f.mask, back: backArt(L.w, L.h, s), pages: inside ? [pageArt(L.w, L.h, 0, s), pageArt(L.w, L.h, L.kind === 'envelope' ? 2 : 1, s)] : [] };
  };
  const apply = () => {
    if (!scene || !look || !W || !H) return; const L = look.kind === 'sticker' && role === 'size' ? { ...look, one: true } : look, v = { ...viewFor(L.kind, role, L), ...(extra.view || {}) };
    const ak = [L.kind, (L.w / L.h).toFixed(2), L.fold, L.art, L.colour, L.window, design.color, design.pop, logoN, rtl(), !!pics].join();
    if (ak !== artKey) { artKey = ak; art = makeArt(L); built = ''; heapKey = ''; }
    const bk = [L.kind, L.pages, L.paper, L.cover, L.bind, L.fold, L.finish, L.shape, L.sides, L.pockets, L.slot, L.window, L.supply, L.one].join();
    const canvases = [art.front, art.mask, art.back, art.out, art.inn, ...art.pages].filter(Boolean);
    if (bk !== built) { built = bk; scene.build(L, art, { rtl: rtl() }); }
    const hk = v.piles && L.qty ? [L.qty, bk, L.w, L.h].join() : ''; if (hk && hk !== heapKey) { heapKey = hk; scene.pile(L, art, L.qty, { rtl: rtl() }); if (at.piles > 0.5) at.piles = still ? 1 : 0.35; }
    scene.clean(canvases);
    const friend = role === 'size' || extra.friend ? (extra.friend === 'none' ? '' : extra.friend && extra.friend !== true ? extra.friend : Math.max(L.w, L.h) > 62 || L.kind === 'sign' ? 'person' : 'pen') : '', big = v.big ? extra.big : null;
    const gk = JSON.stringify(extra.ghosts || []); if (gk !== ghostKey) { ghostKey = gk; scene.outlines(extra.ghosts || [], design.pop); }
    const m = rtl() ? -1 : 1, piles = !!(v.piles && L.qty);
    Object.assign(want, { w: L.w, h: L.h, open: v.open, fan: v.fan, share: v.open > 0.3 ? 1 : 0, back: v.back ? 1 : 0, turn: v.turn * m + hand.turn, lean: v.lean + hand.lean, roll: v.roll * m, near: v.near, ax: v.at[0], ay: v.at[1], man: friend === 'person' && v.near < 1.2 ? 1 : 0, pen: friend === 'pen' && !piles ? 1 : 0, piles: piles ? 1 : 0, ghost: (extra.ghosts || []).length ? 1 : 0,
      k: scene.fit(L, v, { big, piles, friend, room: o.room }) });
    note.textContent = want.man ? ui('A person 1.7 m tall') : want.pen ? ui('An ordinary pen') : ''; note.hidden = !note.textContent;
    if (!at.k || still) Object.assign(at, want, { k: want.k * (at.k ? 1 : still ? 1 : 0.7), dx: 0, dy: 0 }); dirty = true;
  };
  const load = async () => {
    const mine = ++run;
    try {
      const [gl, l, cover, inside] = await Promise.all([import('./print3d'), o.tryLogo ? visitorLogo() : null, picture(cfg, design.cover), picture(cfg, design.inside), document.fonts ? document.fonts.ready : null]);
      if (gone || !near || mine !== run) return; logo = l; pics = cover || inside ? { cover, inside } : null;
      scene = gl.print3d({ person: personArt() }); scene.canvas.className = 'p3-canvas'; el.prepend(scene.canvas); scene.canvas.addEventListener('webglcontextlost', () => { if (!gone && scene) { release(); if (near) void load(); } });
      size(); apply(); el.classList.add('p3-on');
    } catch (e) { console.warn('The 3D view could not open', e); if (mine === run) { release(); el.classList.add('p3-off'); if (api.onFail) api.onFail(); } }
  };
  const release = () => { run++; const s = scene; scene = null; if (s) s.dispose(); built = artKey = heapKey = ghostKey = ''; at.k = 0; el.classList.remove('p3-on'); };
  const size = () => { W = el.clientWidth; H = el.clientHeight; if (scene && W && H) { scene.size(W, H); apply(); } };

  const draw = () => {
    scene.draw(at, { rtl: rtl() });
    /* measuring lines beside the object while its size is the question */
    const show = o.measures !== false && role === 'size' && !look.loose && Math.abs(at.w - want.w) + Math.abs(at.h - want.h) < 0.05 * want.w && at.k > want.k * 0.94 && Math.abs(hand.turn) < 60; el.classList.toggle('p3-sized', show); if (!show) return;
    const c = scene.corners().map(([x, y]) => [x * W, y * H]), left = c[0][0] < c[1][0] ? 0 : 1, a = c[left], b = c[1 - left], out = rtl() ? 0 : 1, side = out ? [b, left ? c[3] : c[2]] : [a, left ? c[2] : c[3]], off = 14, sx = out ? off : -off;
    const seg = (p, q) => '<path d="M' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + 'L' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + '"/>'; lines.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    lines.innerHTML = seg([a[0], a[1] + off], [b[0], b[1] + off]) + seg([side[0][0] + sx, side[0][1]], [side[1][0] + sx, side[1][1]]) + [a, b].map((p) => seg([p[0], p[1] + off - 5], [p[0], p[1] + off + 5])).join('') + side.map((p) => seg([p[0] + sx - 5, p[1]], [p[0] + sx + 5, p[1]])).join('');
    const u = o.unit || 'cm', word = (cm) => (cm >= 100 && u === 'cm' ? String(Math.round(cm) / 100) + ' m' : fmtLength(cm, u) + ' ' + ui(u)); tw.textContent = word(look.w); th.textContent = word(look.h);
    tw.style.transform = 'translate(' + ((a[0] + b[0]) / 2).toFixed(1) + 'px,' + Math.min(H - 14, (a[1] + b[1]) / 2 + off + 15).toFixed(1) + 'px) translate(-50%,-50%)';
    const hx = (side[0][0] + side[1][0]) / 2 + sx * 1.6; th.style.transform = 'translate(' + (out ? Math.min(W - 62, hx) : Math.max(62, hx)).toFixed(1) + 'px,' + ((side[0][1] + side[1][1]) / 2).toFixed(1) + 'px) translate(' + (out ? '0' : '-100%') + ',-50%)';
  };
  const frame = (_t, dt) => {
    if (gone) return; if (el.isConnected) was = true; else if (was) { stop(); return; }
    if (!scene || !seen || !W || !scene.ready()) return; const d = Math.min(60, dt) / 1000; clock += d;
    if (still) { if (!dirty) return; dirty = false; Object.assign(at, want); draw(); return; }
    const e = 1 - Math.pow(0.012, d); let far = 0; Object.keys(want).forEach((k) => { if (k === 'lamp') return; const g = want[k] - at[k]; far = Math.max(far, Math.abs(g) / (k === 'turn' || k === 'lean' ? 40 : Math.max(1, Math.abs(want[k])))); at[k] += g * (k === 'piles' ? e * 0.6 : e); });
    const sway = held ? 0 : Math.sin(clock * 0.7) * 1.6, shine = role === 'finish' || role === 'paper' ? Math.sin(clock * 0.9) * 0.75 : Math.sin(clock * 0.35) * 0.22; at.lamp += (shine - at.lamp) * 0.08;
    const t = at.turn; at.turn += sway; draw(); at.turn = t; void far;
  };

  /* turning it by hand */
  if (live) {
    el.addEventListener('pointerdown', (e) => { if (e.button) return; held = { x: e.clientX, y: e.clientY, far: 0 }; try { el.setPointerCapture(e.pointerId); } catch { /* gone */ } el.classList.add('p3-held'); });
    el.addEventListener('pointermove', (e) => { if (!held) return; const dx = e.clientX - held.x, dy = e.clientY - held.y; held.x = e.clientX; held.y = e.clientY; held.far += Math.abs(dx) + Math.abs(dy); if (held.far < 5) return; hint.classList.add('off'); hand.turn += dx * 0.5; want.turn += dx * 0.5; if (e.pointerType === 'mouse') { const l = Math.max(-12, Math.min(80, want.lean + dy * 0.25)); hand.lean += l - want.lean; want.lean = l; } dirty = true; });
    const up = () => { held = null; el.classList.remove('p3-held'); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('keydown', (e) => { if (e.target !== el) return; const d = e.key === 'ArrowLeft' ? -20 : e.key === 'ArrowRight' ? 20 : 0; if (!d) return; e.preventDefault(); hand.turn += d; want.turn += d; hint.classList.add('off'); dirty = true; });
  }
  const far = new IntersectionObserver((es) => { const n = es[es.length - 1].isIntersecting; if (n === near) return; near = n; if (n) void load(); else release(); }, { rootMargin: '900px 0px' });
  const eye = new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; dirty = true; }), ro = new ResizeObserver(size);
  const offLogo = o.tryLogo ? onLogo(() => { void visitorLogo().then((l) => { logo = l; logoN++; apply(); }); }) : null;
  const stop = () => { if (gone) return; gone = true; gsap.ticker.remove(frame); far.disconnect(); eye.disconnect(); ro.disconnect(); if (offLogo) offLogo(); release(); };
  const api = {
    el, live, stop, onFail: /** @type {null | (() => void)} */ (null), design,
    /** Shows a look, from where a question about it is best seen. x: { big, friend ('person', 'pen', 'none', true), ghosts, view } */
    show(l, r = '', x = {}) { if (r !== role || (look && l.kind !== look.kind)) hand.turn = hand.lean = 0; look = l; role = r; extra = x; apply(); },
    colour(color, pop) { design.color = color; if (pop) design.pop = pop; apply(); },
  };
  if (live) { gsap.ticker.add(frame); far.observe(el); eye.observe(el); ro.observe(el); } else el.classList.add('p3-off');
  if (o.dispose) o.dispose(stop);
  return api;
}
