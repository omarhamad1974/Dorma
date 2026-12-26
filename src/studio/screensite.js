/* ================= SITE: "ON SCREEN" SECTIONS (stylekit.js) =================
   screenOpen      your pictures on a cube that turns; visitors can turn it, and the service in front can be opened
   screenIntro     a small frame that grows into a full scene while scrolling
   screenServices  picture tiles; one press shows a service's line and its button
   screenDetail    services as scenes: the full-screen picture changes as the words pass
   screenWork      wide and narrow frames that open like curtains
   screenCards     dark cards with a light that follows the pointer
   screenContact   ways to reach you beside an open form */
import './stylebits.css';
import './screensite.css';
import { h, ui, emphasize, richText, mediaBox, runAction, reduce } from './core';
import { head, btn, scrub, contactWays } from './tablesite';
import { stylePhotos } from './presssite';
import { P, cl, buttons, cards, eyebrow, lede, more, opens, reveal, services, shell, title } from './stylebits';

/* ---------- the cube ---------- */
const FACES = [['front', 0, 0], ['right', 0, 90], ['back', 0, 180], ['left', 0, 270], ['top', -90, 0], ['under', 90, 0]];
function screenOpen(cfg, sec, page) {
  const items = services(sec).filter((x) => x.media), cube = h('div', { class: 'sc-cube' }), stage = h('div', { class: 'sc-stage', tabindex: items.length ? '0' : null, role: 'group', 'aria-label': ui('Drag to turn') }, cube);
  FACES.forEach(([n], i) => { const it = items[i % Math.max(1, items.length)]; cube.append(h('div', { class: 'sc-face sc-' + n, 'aria-hidden': 'true' }, it ? mediaBox(cfg, it.media, { ratio: 1, res: 900 }) : null)); });
  const name = h('p', { class: 'sc-name' }), side = h('div', { class: 'sc-side' }, stage, name);
  const s = shell(cfg, sec, 'sc-open', h('div', { class: 'wrap sc-in' }, h('div', { class: 'sc-words', 'data-rv': '' }, eyebrow(sec), title(sec, page), lede(sec), buttons(cfg, sec)), side));
  let x = -16, y = -32, vx = 0, vy = reduce || sec.spin === false ? 0 : .22, drag = null, now = -1, raf = 0, seen = false;
  const base = vy;
  const draw = () => {
    cube.style.transform = `rotateX(${x.toFixed(2)}deg) rotateY(${y.toFixed(2)}deg)`; if (!items.length) return;
    const side4 = ((Math.round(-y / 90) % 4) + 4) % 4, k = side4 % items.length; if (k === now) return; now = k; const it = items[k];
    name.replaceChildren(opens(sec, it) ? h('button', { type: 'button', class: 'sc-go', onclick: () => runAction(cfg, it.action) }, P(it.title), h('i', { 'aria-hidden': 'true' })) : h('span', { text: P(it.title) }));
  };
  const tick = () => { raf = 0; if (!s.isConnected || !seen) return; if (!drag) { y += vy; x += vx; vx *= .94; vy = base + (vy - base) * .95; x += (-16 - x) * .012; } draw(); if (drag || base || Math.abs(vy) > .02 || Math.abs(vx) > .02) wake(); };
  const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
  stage.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; stage.setPointerCapture(e.pointerId); wake(); });
  stage.addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; y += dx * .45; x = Math.max(-60, Math.min(60, x - dy * .3)); vy = dx * .3; vx = 0; drag = { x: e.clientX, y: e.clientY }; draw(); });
  ['pointerup', 'pointercancel'].forEach((n) => stage.addEventListener(n, () => { drag = null; wake(); }));
  stage.addEventListener('keydown', (e) => { const d = { ArrowLeft: -90, ArrowRight: 90 }[e.key]; if (!d) return; e.preventDefault(); y = Math.round(y / 90) * 90 + d; draw(); });
  draw();
  s._after = () => { const io = new IntersectionObserver((e) => { if (!s.isConnected) { io.disconnect(); return; } seen = e[0].isIntersecting; if (seen) wake(); }); io.observe(stage); };
  return s;
}

/* ---------- the frame that opens ---------- */
function screenIntro(cfg, sec, page) {
  const pic = sec.media ? h('div', { class: 'sc-port' }, mediaBox(cfg, sec.media, { ratio: 16 / 9, res: 1900 })) : null, acts = buttons(cfg, sec), low = h('div', { class: 'sc-low' }, lede(sec), acts);
  const box = h('div', { class: 'sc-pin' }, pic, h('div', { class: 'sc-shade', 'aria-hidden': 'true' }), h('div', { class: 'sc-mid' }, eyebrow(sec), title(sec, page)), low), s = shell(cfg, sec, 'sc-intro' + (pic ? '' : ' no-pic'), box);
  if (!pic || reduce) { s.classList.add('sc-still'); return s; }
  s.style.setProperty('--len', String(Math.max(1.6, Math.min(4, +sec.length || 2.4))));
  s._after = () => scrub(s, (p) => { const e = 1 - (1 - cl(p / .7)) ** 2; box.style.setProperty('--e', e.toFixed(4)); const a = cl((p - .55) / .2); low.style.setProperty('--o', a.toFixed(3)); low.classList.toggle('on', a > .02); });
  return s;
}

/* ---------- tiles ---------- */
function screenServices(cfg, sec) {
  const items = services(sec); if (!items.length) return null; const grid = h('div', { class: 'sc-tiles n' + (items.length % 3) });
  items.forEach((it) => { const say = P(it.text), b = more(cfg, sec, it), has = !!(say || b), id = 'sc' + Math.random().toString(36).slice(2, 8);
    const t = h('article', { class: 'sc-tile' + (it.media ? '' : ' no-pic'), 'data-svc': it._cat || null }, it.media ? mediaBox(cfg, it.media, { ratio: 4 / 3, res: 1100 }) : null), bt = has ? h('button', { type: 'button', class: 'sc-plus', 'aria-expanded': 'false', 'aria-controls': id, 'aria-label': P(it.title) }, h('i', { 'aria-hidden': 'true' })) : null;
    const set = (on) => { t.classList.toggle('on', on); if (bt) bt.setAttribute('aria-expanded', String(on)); txt.inert = !on; }, txt = h('div', { class: 'sc-more', id }, h('div', {}, say ? richText('p', {}, say) : null, b));
    t.append(h('div', { class: 'sc-t' }, h('h3', { class: 'h3', text: P(it.title) }), has ? txt : null)); if (bt) { t.append(bt); bt.addEventListener('click', () => { const on = !t.classList.contains('on'); [...grid.children].forEach((n) => n._set && n._set(false)); set(on); }); t._set = set; set(false); }
    grid.append(t); });
  const s = shell(cfg, sec, 'sc-services', h('div', { class: 'wrap' }, head(sec), grid)); s._after = () => reveal(s, grid.children); return s;
}

/* ---------- scenes ---------- */
function screenDetail(cfg, sec, page) {
  const items = services(sec); if (!items.length) return null; const back = h('div', { class: 'sc-back', 'aria-hidden': 'true' }), steps = h('div', { class: 'sc-steps' }), at = [];
  const add = (media, el) => { let k = -1; if (media) { k = back.children.length; back.append(mediaBox(cfg, media, { ratio: 16 / 9, res: 1800 })); } at.push(k); steps.append(el); };
  if (P(sec.title) || P(sec.text)) add('', h('div', { class: 'sc-step sc-step-h' }, h('div', {}, eyebrow(sec), title(sec, page), lede(sec))));
  items.forEach((it) => add(it.media, h('div', { class: 'sc-step', 'data-svc': it._cat || null }, h('div', {}, h('h3', { class: 'h2', html: emphasize(P(it.title)) }), P(it.text) ? richText('p', { class: 'lede' }, P(it.text)) : null, more(cfg, sec, it)))));
  const s = shell(cfg, sec, 'sc-detail' + (back.children.length ? '' : ' no-pic'), h('div', { class: 'sc-stick' }, back), steps);
  const show = (i) => { let k = -1; for (let j = 0; j <= i; j++) if (at[j] >= 0) k = at[j]; if (k < 0) k = 0; [...back.children].forEach((m, j) => m.classList.toggle('on', j === k)); }; show(0);
  s._after = () => { const io = new IntersectionObserver((es) => { if (!s.isConnected) { io.disconnect(); return; } es.forEach((e) => { if (e.isIntersecting) show([...steps.children].indexOf(e.target)); }); }, { rootMargin: '-50% 0px -49% 0px' }); [...steps.children].forEach((d) => io.observe(d)); };
  return s;
}

/* ---------- frames ---------- */
function screenWork(cfg, sec) {
  const list = stylePhotos(cfg, sec, 6); if (!list.length) return null; const grid = h('div', { class: 'sc-work' }, list.map((p) => h('figure', { class: 'sc-fr' }, h('div', { class: 'sc-cut' }, mediaBox(cfg, p.media, { ratio: 16 / 10, res: 1300 })), sec.names === true && P(p.caption) ? h('figcaption', { text: P(p.caption) }) : null)));
  const s = shell(cfg, sec, 'sc-worksec', h('div', { class: 'wrap' }, head(sec), grid)); s._after = () => reveal(s, grid.children, '0px 0px -18% 0px'); return s;
}

/* ---------- spotlight ---------- */
function screenCards(cfg, sec) {
  const items = cards(sec); if (!items.length) return null;
  const row = h('div', { class: 'sc-cards', style: '--n:' + Math.min(3, items.length) }, items.map((it) => h('article', { class: 'sc-card' }, it.media ? mediaBox(cfg, it.media, { ratio: 16 / 10, res: 900 }) : null, P(it.title) ? h('h3', { class: 'h3', html: emphasize(P(it.title)) }) : null, P(it.text) ? richText('p', {}, P(it.text)) : null, sec.hideButtons ? null : btn(cfg, it.button))));
  row.addEventListener('pointermove', (e) => { [...row.children].forEach((c) => { const r = c.getBoundingClientRect(); c.style.setProperty('--x', e.clientX - r.left + 'px'); c.style.setProperty('--y', e.clientY - r.top + 'px'); }); });
  return shell(cfg, sec, 'sc-cardsec', h('div', { class: 'wrap' }, head(sec), row));
}

/* ---------- contact ---------- */
export function screenContact(cfg, sec, { form } = {}) {
  const ways = contactWays(cfg, sec, form), f = ways.find((w) => w.kind === 'form'), list = h('div', { class: 'sc-ways' }, ways.filter((w) => w !== f).map((w) => w.el));
  return shell(cfg, sec, 'sc-contact', h('div', { class: 'wrap sc-cg' + (f ? '' : ' one') }, h('div', {}, head(sec), list.childElementCount ? list : null), f ? h('div', { class: 'sc-form' }, f.el) : null));
}

export const SCREEN_SECTIONS = { screenOpen, screenIntro, screenServices, screenDetail, screenWork, screenCards };
