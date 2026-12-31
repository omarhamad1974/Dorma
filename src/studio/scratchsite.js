/* ================= SITE: SCRATCH TO REVEAL (rules: scratch.js) =================
   The picture is an ordinary one; a canvas lies over it. Without a canvas (static copy, printing) the picture is simply there. */
import './scratch.css';
import { gsap } from 'gsap';
import { h, ui, plain, eyebrowEl, emphasize, esc, richText, buttonEl, mediaBox, hexOk, reduce } from './core';
import { newGrid, scratchLine, share, brushOf, enoughOf, hintAt } from './scratch';

const P = (v) => plain(v == null ? '' : v);
const PAINT = { '': ['#e9ebed', '#b3b8bd', '#d9dcdf', '#9ea4aa', '#eef0f1'], gold: ['#ffeeb8', '#cf9a35', '#f5cf6d', '#b27a1c', '#ffe9a6'], paper: ['#ffffff', '#eeece6', '#fbfaf6', '#e6e3da', '#ffffff'] };
const COIN = '<svg viewBox="0 0 100 100"><defs><linearGradient id="scr-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0c0"/><stop offset=".45" stop-color="#cf9f45"/><stop offset="1" stop-color="#8c5f16"/></linearGradient></defs><circle cx="50" cy="53" r="46" fill="#6d4a10"/><circle cx="50" cy="49" r="46" fill="url(#scr-g)"/><circle cx="50" cy="49" r="38" fill="none" stroke="#7d5614" stroke-width="2.4" stroke-dasharray="2 3.2"/><path d="M50 24l7.4 15.4 17 2.3-12.4 11.8 3 16.9L50 62.2l-15 8.2 3-16.9-12.4-11.8 17-2.3z" fill="#f6d98e" stroke="#7d5614" stroke-width="2"/></svg>';

export function scratchSection(cfg, sec) {
  const words = h('div', { class: 'scr-words txt', 'data-rv': '' }), eb = eyebrowEl('', sec.eyebrow); if (eb) words.append(eb);
  if (P(sec.title)) words.append(h('h2', { class: 'h2', html: emphasize(esc(P(sec.title))) })); if (P(sec.text)) words.append(richText('p', { class: 'lede' }, P(sec.text)));
  const btn = sec.hideButtons ? null : buttonEl(cfg, sec.button); if (btn) words.append(btn);
  const side = ['start', 'full'].includes(sec.side) ? sec.side : 'end', root = h('section', { class: `sec scr scr-${side}` });
  if (!sec.media) { if (!words.children.length) root.hidden = true; root.append(h('div', { class: 'wrap' }, words)); return root; }
  const ratio = /^\d+\/\d+$/.test(sec.ratio || '') ? sec.ratio : '4/3', brush = brushOf(sec), enough = enoughOf(sec);
  const pic = mediaBox(cfg, sec.media, { ratio: ratio.split('/').reduce((a, b) => a / b), res: 1700 }), canvas = h('canvas', { class: 'scr-top', 'aria-hidden': 'true' }), coin = sec.tool === 'none' ? null : h('span', { class: 'scr-coin', 'aria-hidden': 'true', html: COIN });
  const say = h('p', { class: 'scr-say', role: 'status' }), toggle = h('button', { type: 'button', class: 'scr-btn', onclick: () => (open ? cover() : reveal()) });
  const art = h('div', { class: 'scr-art', style: '--ratio:' + ratio }, pic, canvas, coin), box = h('div', { class: 'scr-box', 'data-rv': '' }, art, h('div', { class: 'scr-foot' + (sec.buttons === false ? ' scr-quiet' : '') }, toggle, say));
  root.append(h('div', { class: 'wrap' }, h('div', { class: 'scr-in' }, side === 'start' ? [box, words] : [words, box])));
  let g = null, W = 0, H = 0, grid = newGrid(), strokes = [], open = false, used = false, overPic = null, hinting = null;
  const label = () => { toggle.textContent = ui(open ? 'Cover again' : 'Reveal'); };
  /* the layer: foil with brushed lines and grain, or a picture; the same every time */
  const paint = () => { g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    if (sec.cover === 'photo' && overPic) { const nw = overPic.naturalWidth || overPic.width, nh = overPic.naturalHeight || overPic.height, k = Math.max(W / nw, H / nh); g.drawImage(overPic, (W - nw * k) / 2, (H - nh * k) / 2, nw * k, nh * k); }
    else { const own = sec.cover === 'colour' ? (hexOk(sec.coverColor) ? sec.coverColor : getComputedStyle(root).getPropertyValue('--accent').trim() || '#1787c9') : '', set = PAINT[sec.cover] || PAINT[''];
      if (own) g.fillStyle = own; else { const l = g.createLinearGradient(0, 0, W, H); set.forEach((c, i) => l.addColorStop(i / 4, c)); g.fillStyle = l; } g.fillRect(0, 0, W, H);
      const many = Math.round(W * H / 900); g.lineCap = 'round'; for (let i = 0; i < many; i++) { const x = rnd() * W, y = rnd() * H, l = (6 + rnd() * 34) * W / 900; g.strokeStyle = rnd() > .5 ? `rgba(255,255,255,${(.1 + rnd() * .28).toFixed(2)})` : `rgba(0,0,0,${(.03 + rnd() * .1).toFixed(2)})`; g.lineWidth = (.6 + rnd() * 1.4) * W / 900; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y - l * .45); g.stroke(); } }
    const t = P(sec.coverWords) || ui('Scratch here'), light = sec.cover === 'photo' || sec.cover === 'colour'; let size = W * .085; const st = getComputedStyle(root); g.direction = st.direction === 'rtl' ? 'rtl' : 'ltr'; g.textAlign = 'center'; g.textBaseline = 'middle'; const fam = st.getPropertyValue('--display') || 'sans-serif';
    do { g.font = `700 ${size}px ${fam}`; size *= .92; } while (g.measureText(t).width > W * .84 && size > 8);
    g.fillStyle = light ? 'rgba(255,255,255,.92)' : 'rgba(30,34,40,.62)'; if (light) { g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = W * .02; } g.fillText(t, W / 2, H / 2); g.shadowBlur = 0; g.shadowColor = 'transparent';
    strokes.forEach((s) => wipe(...s)); };
  /* one scratch: many thin lines side by side, some of them short, so the edge looks torn */
  const wipe = (a, b, no) => { let seed = 1 + (no * 7919) % 100000; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), r = brush * W, x0 = a[0] * W, y0 = a[1] * H, x1 = b[0] * W, y1 = b[1] * H, d = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / d, uy = (y1 - y0) / d;
    g.globalCompositeOperation = 'destination-out'; g.strokeStyle = '#000'; g.lineCap = 'round'; g.lineWidth = r * 1.5; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1 + .01, y1); g.stroke();
    for (let i = 0; i < 9; i++) { const o = (rnd() * 2 - 1) * r, s = -rnd() * r * .5, e = d + rnd() * r * .5; g.lineWidth = r * (.05 + rnd() * .22); g.beginPath(); g.moveTo(x0 + ux * s - uy * o, y0 + uy * s + ux * o); g.lineTo(x0 + ux * e - uy * o, y0 + uy * e + ux * o); g.stroke(); } };
  const scratch = (a, b) => { const s = [a, b, strokes.length + 1]; strokes.push(s); if (g) wipe(...s); scratchLine(grid, a, b, brush, W / H); if (!open && share(grid) >= enough) reveal(); };
  function reveal() { stopHint(); open = true; used = true; root.classList.add('scr-open'); if (coin) coin.classList.remove('on'); label(); say.textContent = P(sec.doneText); }
  function cover() { open = false; strokes = []; grid = newGrid(); if (g) paint(); root.classList.remove('scr-open'); label(); say.textContent = ''; }
  function stopHint() { if (hinting) { hinting.kill(); hinting = null; if (coin) coin.classList.remove('on'); } }
  const at = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }, coinTo = (p) => { if (coin) { coin.style.left = p[0] * 100 + '%'; coin.style.top = p[1] * 100 + '%'; coin.classList.add('on'); } };
  let last = null; canvas.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); used = true; stopHint(); last = at(e); try { canvas.setPointerCapture(e.pointerId); } catch { /* already gone */ } coinTo(last); scratch(last, last); });
  canvas.addEventListener('pointermove', (e) => { const p = at(e); if (e.pointerType === 'mouse' && !hinting) coinTo(p); if (!last || open) return; if (Math.hypot(p[0] - last[0], p[1] - last[1]) < .006) return; scratch(last, p); last = p; });
  ['pointerup', 'pointercancel'].forEach((n) => canvas.addEventListener(n, (e) => { last = null; if (coin && e.pointerType !== 'mouse') coin.classList.remove('on'); })); canvas.addEventListener('pointerleave', () => { if (!last && coin && !hinting) coin.classList.remove('on'); });
  const size = () => { const w = art.clientWidth, hh = art.clientHeight; if (!w || !hh) return; const k = Math.min(2, devicePixelRatio || 1), nw = Math.round(w * k), nh = Math.round(hh * k); if (nw === W && nh === H) return; W = nw; H = nh; canvas.width = W; canvas.height = H; g = canvas.getContext('2d'); if (!g) { reveal(); return; } paint(); };
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(size).observe(art); requestAnimationFrame(size); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (g && !strokes.length) paint(); });
  if (sec.cover === 'photo' && sec.coverMedia) { const n = mediaBox(cfg, sec.coverMedia, { ratio: 4 / 3, res: 1700 }).querySelector('img,canvas'), ready = () => { overPic = n; if (g) paint(); }; if (n && n.tagName === 'IMG') { n.loading = 'eager'; if (n.complete && n.naturalWidth) ready(); else n.addEventListener('load', ready); } else if (n) ready(); }
  label();
  if (sec.hint !== false && typeof IntersectionObserver !== 'undefined') { const io = new IntersectionObserver((es) => { if (!es.some((e) => e.isIntersecting)) return; io.disconnect(); if (used || open) return;
    if (reduce) { for (let i = 0; i < 16; i++) scratch(hintAt(i / 16), hintAt((i + 1) / 16)); return; } /* already begun, nothing moves */
    const p = { v: 0 }; let from = hintAt(0); hinting = gsap.to(p, { v: 1, duration: 2.2, delay: .5, ease: 'none', onUpdate: () => { const to = hintAt(p.v); if (Math.hypot(to[0] - from[0], to[1] - from[1]) < .004) return; coinTo(to); scratch(from, to); from = to; }, onComplete: stopHint }); }, { threshold: .55 }); io.observe(art); }
  return root;
}
