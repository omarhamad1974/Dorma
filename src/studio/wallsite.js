/* ================= SITE: "ON THE WALL" SECTIONS (stylekit.js) =================
   wallOpen      one large poster of simple shapes; scrolling breaks it into pieces, and each piece is a service
   wallIntro     a title among blocks of colour, shapes and a picture
   wallServices  services as blocks that fall and bounce into place
   wallDetail    a chequerboard: a picture, a block of words, a picture…
   wallWork      columns of posters sliding past each other
   wallCards     three posters side by side
   wallContact   each way to reach you as one big block of colour */
import './stylebits.css';
import './wallsite.css';
import { gsap } from 'gsap';
import { h, emphasize, richText, mediaBox, runAction, reduce } from './core';
import { paint, head, btn, scrub, contactWays } from './tablesite';
import { stylePhotos } from './presssite';
import { blockTone, styleTone } from './stylekit';
import { P, cl, buttons, cards, eyebrow, lede, more, opens, reveal, services, shell, title } from './stylebits';

/* simple shapes in the style's colours: one drawing for the poster, one each for the small blocks */
const c = (k) => `var(--sk-${k},${{ pop: '#ffcb08', ground: '#0072bc', deep: '#14171c', extra: '#ed0677', paper: '#fff' }[k]})`;
const svg = (box, body) => `<svg viewBox="0 0 ${box}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${body}</svg>`;
const POSTER = () => svg('1200 800', `<rect width="1200" height="800" fill="${c('ground')}"/><path d="M0 800V430a370 370 0 0 1 370 370z" fill="${c('deep')}"/><circle cx="840" cy="330" r="290" fill="${c('pop')}"/><path d="M840 40a290 290 0 0 1 0 580z" fill="${c('extra')}"/><path d="M620 800l580-580v200L820 800z" fill="${c('paper')}"/><path d="M880 800l320-320v110L990 800z" fill="${c('deep')}"/><circle cx="1110" cy="110" r="52" fill="${c('paper')}"/>`);
const SHAPES = [(a) => `<circle cx="50" cy="50" r="38" fill="${a}"/>`, (a) => `<path d="M0 100A100 100 0 0 1 100 0V100z" fill="${a}"/>`, (a) => [0, 1, 2].map((i) => `<path d="M${i * 36 - 20} 100L${i * 36 + 30} 0h18L${i * 36 - 2} 100z" fill="${a}"/>`).join(''), (a) => `<path d="M10 50a40 40 0 0 1 80 0z" fill="${a}"/><path d="M10 94a40 40 0 0 1 80 0z" fill="${a}"/>`, (a) => `<path d="M50 6l12 32 32 12-32 12-12 32-12-32L6 50l32-12z" fill="${a}"/>`];
const shape = (n, col) => h('span', { class: 'wl-shape', 'aria-hidden': 'true', html: svg('100 100', SHAPES[n % SHAPES.length](col)) });

/* ---------- the poster that breaks ---------- */
function wallOpen(cfg, sec, page) {
  const items = services(sec).slice(0, 6), n = items.length, phone = innerWidth < 761, cols = phone ? (n > 1 ? 2 : 1) : n > 4 ? 3 : Math.max(1, Math.ceil(n / 2)), rows = Math.max(1, Math.ceil(n / cols));
  const say = h('div', { class: 'wl-say' }, eyebrow(sec), title(sec, page), lede(sec), buttons(cfg, sec)), wall = h('div', { class: 'wl-wall', style: `--c:${cols};--r:${rows}` });
  const still = reduce || n < 2, pieces = [], under = still ? null : h('div', { class: 'wl-under', 'aria-hidden': 'true', html: POSTER() }); // no hairlines between the pieces while they are together
  items.forEach((it, i) => { const x = i % cols, y = Math.floor(i / cols), last = i === n - 1 && x < cols - 1, wide = last ? cols - x : 1, can = opens(sec, it);
    const p = h(can ? 'button' : 'div', { type: can ? 'button' : null, class: 'wl-piece', 'data-svc': it._cat || null, style: `grid-column:span ${wide}`, onclick: can ? () => runAction(cfg, it.action) : null }, h('span', { class: 'wl-art', style: `--w:${cols / wide};--x:${x / wide};--y:${y}`, html: POSTER() }), h('span', { class: 'wl-face' }, it.media ? mediaBox(cfg, it.media, { ratio: 1, res: 700 }) : shape(i, 'currentColor'), h('b', { text: P(it.title) })));
    paint(cfg, p, blockTone(i + (cols === 2 ? Math.floor(i / 2) : 0)), 'wall'); wall.append(p); pieces.push([p, x - (cols - 1) / 2, y - (rows - 1) / 2]); });
  if (!n) wall.append(h('span', { class: 'wl-piece wl-one' }, h('span', { class: 'wl-art', style: '--w:1;--x:0;--y:0', html: POSTER() })));
  const s = shell(cfg, sec, 'wl-open' + (still ? ' wl-still' : ''), h('div', { class: 'wl-pin' }, under, wall, say)); if (still) return s;
  s.style.setProperty('--len', String(Math.max(1.6, Math.min(4, +sec.length || 2.6))));
  s._after = () => scrub(s, (p) => { const go = cl((p - .12) / .55), k = go * go * (3 - 2 * go), mid = Math.sin(Math.PI * go); wall.style.setProperty('--g', (k * 14).toFixed(1) + 'px'); wall.style.setProperty('--f', cl((p - .42) / .22).toFixed(3));
    under.hidden = k > 0; pieces.forEach(([el, x, y], i) => { el.style.transform = `translate(${(x * mid * 34).toFixed(1)}px,${(y * mid * 30).toFixed(1)}px) rotate(${(mid * (i % 2 ? 5 : -6)).toFixed(2)}deg)`; });
    const o = 1 - cl((p - .1) / .2); say.style.setProperty('--o', o.toFixed(3)); say.classList.toggle('off', o < .02); wall.classList.toggle('open', p > .5); });
  return s;
}

/* ---------- blocks ---------- */
function wallIntro(cfg, sec, page) {
  const main = paint(cfg, h('div', { class: 'wl-b wl-b1' }, eyebrow(sec), title(sec, page)), 'ground', 'wall'), low = paint(cfg, h('div', { class: 'wl-b wl-b3' }, lede(sec), buttons(cfg, sec)), 'pop', 'wall');
  const box = h('div', { class: 'wl-blocks' + (sec.media ? '' : ' no-pic') + (low.childElementCount ? '' : ' no-say') }, main, h('div', { class: 'wl-b wl-b2' }, sec.media ? mediaBox(cfg, sec.media, { ratio: 1, res: 1300 }) : shape(3, c('extra'))), low.childElementCount ? low : null, h('div', { class: 'wl-b wl-b4', style: 'background:' + c('deep') }, shape(1, c('extra'))), h('div', { class: 'wl-b wl-b5', style: 'background:' + c('extra') }, shape(0, c('paper'))));
  const s = shell(cfg, sec, 'wl-intro', box); if (!reduce) s._after = () => gsap.fromTo([...box.children], { scale: .6, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .8, ease: 'back.out(1.5)', stagger: .09, clearProps: 'transform' }); return s;
}

/* ---------- falling blocks ---------- */
const LEAN = [-3, 2, -1.5, 3.5, -2.5, 1.5, 4, -3.5];
function wallServices(cfg, sec) {
  const items = services(sec); if (!items.length) return null; const on = styleTone(sec);
  const pile = h('div', { class: 'wl-pile' }, items.map((it, i) => { const can = opens(sec, it); return paint(cfg, h(can ? 'button' : 'div', { type: can ? 'button' : null, class: 'wl-drop', 'data-svc': it._cat || null, style: `--l:${LEAN[i % 8]}deg`, onclick: can ? () => runAction(cfg, it.action) : null }, h('b', { text: P(it.title) }), i % 3 === 1 ? shape(i, 'currentColor') : null), blockTone(i, on), 'wall'); }));
  const s = shell(cfg, sec, 'wl-services', h('div', { class: 'wrap' }, head(sec), pile)); if (reduce) return s;
  s._after = () => { const L = [...pile.children]; gsap.set(L, { autoAlpha: 0 }); const io = new IntersectionObserver((e) => { if (!s.isConnected) { io.disconnect(); return; } if (!e[0].isIntersecting) return; io.disconnect();
    /* the ones at the bottom land first */
    gsap.fromTo(L, { y: () => -innerHeight * .9, rotation: (i) => LEAN[i % 8] * 7, autoAlpha: 1 }, { y: 0, rotation: (i) => LEAN[i % 8], duration: 1.25, ease: 'bounce.out', stagger: { each: .07, from: 'end' } }); }, { threshold: .15 }); io.observe(pile); };
  return s;
}

/* ---------- chequerboard ---------- */
function wallDetail(cfg, sec) {
  const items = services(sec); if (!items.length) return null;
  const board = h('div', { class: 'wl-board' }, items.map((it, i) => h('article', { class: 'wl-pair' + (i % 4 > 1 ? ' swap' : ''), 'data-svc': it._cat || null }, h('div', { class: 'wl-sq' }, it.media ? mediaBox(cfg, it.media, { ratio: 1, res: 1000 }) : shape(i, c(blockTone(i + 1)))),
    paint(cfg, h('div', { class: 'wl-sq wl-txt' }, h('h3', { class: 'h3', text: P(it.title) }), P(it.text) ? richText('p', {}, P(it.text)) : null, more(cfg, sec, it)), blockTone(i), 'wall'))));
  const t = head(sec), s = shell(cfg, sec, 'wl-detail', t ? h('div', { class: 'wrap' }, t) : null, board); s._after = () => reveal(s, board.children); return s;
}

/* ---------- sliding posters ---------- */
function wallWork(cfg, sec) {
  const list = stylePhotos(cfg, sec, 12); if (!list.length) return null; const n = innerWidth < 761 ? 2 : list.length < 6 ? Math.min(3, list.length) : 4, cols = Array.from({ length: n }, () => []); list.forEach((p, i) => cols[i % n].push(p));
  const slide = !reduce && list.length >= n * 2, box = h('div', { class: 'wl-cols' }, cols.map((col, i) => h('div', { class: 'wl-col', style: '--n:' + i }, col.map((p) => h('figure', {}, mediaBox(cfg, p.media, { ratio: 3 / 4, res: 900 }), sec.names === true && P(p.caption) ? h('figcaption', { text: P(p.caption) }) : null)))));
  const s = shell(cfg, sec, 'wl-work' + (slide ? ' slide' : ''), P(sec.title) || P(sec.text) || P(sec.eyebrow) ? h('div', { class: 'wrap' }, head(sec)) : null, box);
  if (slide) s._after = () => { const L = [...box.children]; scrub(s, () => { const r = box.getBoundingClientRect(), k = cl((innerHeight - r.top) / (innerHeight + r.height)); L.forEach((el, i) => { const far = Math.max(0, el.scrollHeight - r.height); el.style.transform = `translate3d(0,${(-far * (i % 2 ? 1 - k : k)).toFixed(1)}px,0)`; }); }); };
  return s;
}

/* ---------- three posters ---------- */
function wallCards(cfg, sec) {
  const items = cards(sec); if (!items.length) return null;
  const row = h('div', { class: 'wl-cards', style: '--n:' + Math.min(3, items.length) }, items.map((it, i) => paint(cfg, h('article', { class: 'wl-card' }, it.media ? mediaBox(cfg, it.media, { ratio: 1, res: 900 }) : shape([1, 0, 4][i % 3], c(blockTone(i + 1))), h('div', {}, P(it.title) ? h('h3', { class: 'h3', html: emphasize(P(it.title)) }) : null, P(it.text) ? richText('p', {}, P(it.text)) : null, sec.hideButtons ? null : btn(cfg, it.button))), blockTone(i), 'wall')));
  const s = shell(cfg, sec, 'wl-cardsec', h('div', { class: 'wrap' }, head(sec), row)); s._after = () => reveal(s, row.children); return s;
}

/* ---------- contact ---------- */
export function wallContact(cfg, sec, { form } = {}) {
  const on = styleTone(sec), ways = h('div', { class: 'wl-ways' }); contactWays(cfg, sec, form).forEach(({ kind, el }, i) => ways.append(paint(cfg, el, kind === 'form' ? 'deep' : blockTone(i, on), 'wall')));
  return shell(cfg, sec, 'wl-contact', h('div', { class: 'wrap' }, head(sec), ways));
}

export const WALL_SECTIONS = { wallOpen, wallIntro, wallServices, wallDetail, wallWork, wallCards };
