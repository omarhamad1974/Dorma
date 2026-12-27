/* ================= SITE: "ON THE STREET" SECTIONS (stylekit.js) =================
   streetGate     your name cut out of a full screen of colour: scrolling walks the visitor through it into the picture
   streetHero     a full-screen picture that moves slower than the page, title and button at its foot
   streetRoad     pictures standing along a road that rolls sideways as the page scrolls
   streetList     your services as giant lines; the picture follows the pointer (phones: a small picture on each line)
   streetFull     full screens, one after the other: a picture, a title and a line (about, mission, vision)
   streetPanels   tall panels side by side; the one you touch opens wide
   streetContact  giant lines: WhatsApp, call, email and a short form */
import './streetsite.css';
import { h, ui, plain, eyebrowEl, emphasize, richText, mediaBox, buttonEl, runAction, reduce } from './core';
import { stackItems, isAction } from './tablemodel';
import { styleTone } from './stylekit';
import { paint, head, btn, go, scrub, contactWays } from './tablesite';
import { stylePhotos } from './presssite';

const P = (v) => plain(v == null ? '' : v);
const cl = (x) => Math.max(0, Math.min(1, x));
const rtl = () => document.documentElement.dir === 'rtl';
const first = (sec, page) => !!page && (page.sections || []).find((x) => x && !x.hidden) === sec;
const shell = (cfg, sec, cls, ...kids) => { const s = h('section', { class: 'sec tb-sec ss ' + cls }, ...kids), t = styleTone(sec); paint(cfg, s, t, 'street'); if (!t) s.classList.add('tb-bare'); return s; };
const buttons = (cfg, sec) => { if (sec.hideButtons) return null; const a = h('div', { class: 'tb-acts' }, btn(cfg, sec.button), buttonEl(cfg, sec.button2 && P(sec.button2.label) ? sec.button2 : null, 'arrow-link')); return a.childElementCount ? a : null; };
/* a long title takes a size that still leaves the header, the paragraph and the button on the screen */
const words = (cfg, sec, page) => h('div', { class: 'ss-say' + (P(sec.title).length > 26 ? ' long' : '') }, eyebrowEl('', P(sec.eyebrow)), P(sec.title) ? h(first(sec, page) ? 'h1' : 'h2', { class: 'h2', html: emphasize(P(sec.title)) }) : null, P(sec.text) ? richText('p', { class: 'lede' }, P(sec.text)) : null, buttons(cfg, sec));
const svg = (tag, a) => { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); Object.entries(a || {}).forEach(([k, v]) => n.setAttribute(k, String(v))); return n; };
const face = (px) => { const s = getComputedStyle(document.documentElement).getPropertyValue('--display').trim() || 'sans-serif'; return `900 ${px}px ${s}`; };

/** The point deepest inside the word's strokes, as parts of its drawn box (0 to 1): the walk goes through it, not into a wall of colour. */
function inkPoint(word) {
  try {
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); x.font = face(90); const w = Math.max(20, Math.min(900, Math.ceil(x.measureText(word).width))), H = 130; c.width = w; c.height = H;
    x.font = face(90); x.textBaseline = 'alphabetic'; x.fillText(word, rtl() ? w : 0, 95); const d = x.getImageData(0, 0, w, H).data, on = (i, j) => i >= 0 && j >= 0 && i < w && j < H && d[(j * w + i) * 4 + 3] > 128;
    let best = 0, at = null;
    for (let j = 30; j < 100; j += 3) for (let i = Math.round(w * .15); i < w * .85; i += 3) { if (!on(i, j)) continue; let r = 0; while (r < 60 && on(i - r, j) && on(i + r, j) && on(i, j - r) && on(i, j + r)) r++; const k = r - Math.abs(i / w - .5) * 3; if (k > best) { best = k; at = [i / w, (j - 95) / 90]; } }
    return at; // x along the word, y from its baseline in font sizes
  } catch { return null; }
}

/* ---------- walk in through the name ---------- */
let N = 0;
function streetGate(cfg, sec, page) {
  const word = P(sec.word) || P((cfg.site || {}).brand) || 'Hello', id = 'ss-k' + (++N), dk = h('div', { class: 'ss-dark', 'aria-hidden': 'true' }), say = words(cfg, sec, page);
  const box = h('div', { class: 'ss-in' }, sec.media ? h('div', { class: 'ss-bg' }, mediaBox(cfg, sec.media, { ratio: 16 / 9, res: 1900 })) : null, dk);
  const s = shell(cfg, sec, 'ss-gate' + (sec.media ? '' : ' no-pic'), box);
  if (reduce || !sec.media) { s.classList.add('ss-still'); say.prepend(h('p', { class: 'h2 ss-name', text: word })); box.append(say); return s; }
  const z = svg('g'), t = svg('text', { 'text-anchor': 'middle', class: 'ss-word' }); t.textContent = word; z.append(t);
  const mask = svg('mask', { id, maskUnits: 'userSpaceOnUse' }), wall = svg('rect', { fill: '#fff' }), plate = svg('rect', { class: 'ss-wall', mask: `url(#${id})` }), g = svg('svg', { 'aria-hidden': 'true', class: 'ss-svg' }), defs = svg('defs');
  mask.append(wall, z); defs.append(mask); g.append(defs, plate); box.append(g);
  const f = P(sec.first) ? h('p', { class: 'ss-first', text: P(sec.first) }) : null; if (f) box.append(f); box.append(say);
  let C = [0, 0], max = 40;
  const fit = () => { const W = box.clientWidth, H = box.clientHeight; if (!W || !H) return; g.setAttribute('viewBox', `0 0 ${W} ${H}`);
    [mask, wall, plate].forEach((n) => { n.setAttribute('x', -W); n.setAttribute('y', -H); n.setAttribute('width', W * 3); n.setAttribute('height', H * 3); });
    t.style.fontSize = '100px'; t.setAttribute('x', 0); t.setAttribute('y', 0); let len = 0; try { len = t.getComputedTextLength(); } catch { /* not drawn yet */ }
    const px = Math.min(H * .62, (W * .9 / Math.max(20, len || word.length * 55)) * 100), y = H * .5 + px * (rtl() ? .2 : .34), wide = (len || word.length * 55) * px / 100;
    t.style.fontSize = px + 'px'; t.setAttribute('x', W / 2); t.setAttribute('y', y); const k = inkPoint(word); C = k ? [W / 2 - wide / 2 + k[0] * wide, y + k[1] * px] : [W / 2, y - px * .3]; max = Math.max(26, 7000 / px); };
  let last = 0;
  const draw = (p) => { last = p; const e = cl(p / .74), q = 1 + e ** 3 * max; z.setAttribute('transform', `translate(${C[0]} ${C[1]}) scale(${q}) translate(${-C[0]} ${-C[1]})`); plate.style.opacity = String(Math.max(.001, 1 - cl((p - .5) / .16)));
    if (f) f.style.setProperty('--o', 1 - cl(p / .15)); const a = cl((p - .7) / .14); dk.style.setProperty('--o', a); say.style.setProperty('--o', a); say.classList.toggle('on', a > .02); };
  s._after = () => { fit(); scrub(s, draw); const again = () => { if (s.isConnected) { fit(); draw(last); } }; if (document.fonts) { document.fonts.load(face(60), word).then(again, () => {}); const late = () => (s.isConnected ? again() : document.fonts.removeEventListener('loadingdone', late)); document.fonts.addEventListener('loadingdone', late); } /* the style's own font may arrive later: measure the word again */ if (typeof ResizeObserver === 'function') { const ro = new ResizeObserver(() => (s.isConnected ? again() : ro.disconnect())); ro.observe(box); } };
  return s;
}

/* ---------- picture that moves slower than the page ---------- */
function streetHero(cfg, sec, page) {
  const bg = sec.media ? h('div', { class: 'ss-bg' }, mediaBox(cfg, sec.media, { ratio: 16 / 9, res: 1900 })) : null, s = shell(cfg, sec, 'ss-hero' + (bg ? '' : ' no-pic'), bg, h('div', { class: 'ss-dark', 'aria-hidden': 'true' }), words(cfg, sec, page));
  if (bg && !reduce) s._after = () => scrub(s, () => { const r = s.getBoundingClientRect(); bg.style.setProperty('--y', (cl(-r.top / r.height) * 22).toFixed(2) + '%'); });
  return s;
}

/* ---------- the road ---------- */
const TALL = [62, 46, 54, 66, 58, 42, 50, 60];
function streetRoad(cfg, sec) {
  const list = stylePhotos(cfg, sec, 8); if (!list.length) return null;
  const track = h('div', { class: 'ss-track' }, h('div', { class: 'ss-road-t' }, eyebrowEl('', P(sec.eyebrow)), P(sec.title) ? h('h2', { class: 'h2', html: emphasize(P(sec.title)) }) : null, P(sec.text) ? richText('p', { class: 'lede' }, P(sec.text)) : null));
  list.forEach((p, i) => { const f = h('figure', { class: 'ss-post', style: `--ph:${TALL[i % TALL.length]}vh` }, sec.names === true && P(p.caption) ? h('figcaption', { text: P(p.caption) }) : null, mediaBox(cfg, p.media, { ratio: 4 / 3, res: 1300 }));
    const im = f.querySelector('img'), shape = () => { if (im.naturalWidth) f.querySelector('.ph').style.aspectRatio = String(Math.max(.7, Math.min(1.9, im.naturalWidth / im.naturalHeight))); }; if (im) { im.loading = 'eager'; if (im.complete) shape(); im.addEventListener('load', shape); } track.append(f); });
  const box = h('div', { class: 'ss-in' }, track), s = shell(cfg, sec, 'ss-road' + (reduce ? ' ss-still' : ''), box); if (reduce) return s;
  s._after = () => { let far = 0; const fit = () => { if (!s.isConnected) { ro && ro.disconnect(); return; } far = Math.max(0, track.scrollWidth - box.clientWidth); const H = Math.round(box.clientHeight + far) + 'px'; if (s.style.height !== H) s.style.height = H; };
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null; if (ro) { ro.observe(track); ro.observe(box); } fit();
    scrub(s, (p) => { track.style.transform = `translate3d(${(rtl() ? 1 : -1) * p * far}px,0,0)`; }); };
  return s;
}

/* ---------- giant list ---------- */
function streetList(cfg, sec) {
  const items = stackItems(sec); if (!items.length) return null; const w = h('div', { class: 'wrap' }), t = head(sec), ul = h('ul', { class: 'ss-list' }), float = h('div', { class: 'ss-float', 'aria-hidden': 'true' }), s = shell(cfg, sec, 'ss-services', w, float);
  if (t) w.append(t); w.append(ul);
  items.forEach((it) => { const can = isAction(it.action), pic = it.media ? mediaBox(cfg, it.media, { ratio: 4 / 3, res: 220 }) : null, big = it.media ? mediaBox(cfg, it.media, { ratio: 4 / 3, res: 900 }) : null; if (big) float.append(big);
    const b = h(can ? 'button' : 'div', { type: can ? 'button' : null, class: 'ss-line', 'data-svc': it._cat || null, onclick: can ? () => runAction(cfg, it.action) : null }, h('span', { text: P(it.title) }), pic); ul.append(h('li', {}, b));
    if (big && sec.follow !== false) { b.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'mouse') return; [...float.children].forEach((m) => m.classList.toggle('on', m === big)); float.classList.add('on'); }); b.addEventListener('pointerleave', () => float.classList.remove('on')); } });
  s.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || sec.follow === false) return; const r = s.getBoundingClientRect(), W = float.offsetWidth, H = float.offsetHeight, x = Math.min(r.width - W - 20, Math.max(20, e.clientX - r.left + (rtl() ? -W - 40 : 40))), y = Math.min(innerHeight - H - 20, Math.max(80, e.clientY - H / 2)) - r.top;
    float.style.transform = `translate(${x}px,${y}px) rotate(${reduce ? 0 : Math.max(-9, Math.min(9, e.movementX * .4))}deg)`; });
  return s;
}

/* ---------- full screens ---------- */
function streetFull(cfg, sec, page) {
  const items = (sec.items || []).filter((x) => x && !x.hidden); if (!items.length) return null; const s = shell(cfg, sec, 'ss-full' + (reduce ? ' ss-still' : '')), isFirst = first(sec, page), t = P(sec.title) || P(sec.text) || P(sec.eyebrow);
  if (t) s.append(h('div', { class: 'wrap ss-full-h' }, head(sec)));
  items.forEach((it, i) => s.append(h('div', { class: 'ss-screen' + (it.media ? '' : ' no-pic') }, it.media ? h('div', { class: 'ss-bg' }, mediaBox(cfg, it.media, { ratio: 16 / 9, res: 1900 })) : null, h('div', { class: 'ss-dark', 'aria-hidden': 'true' }),
    h('div', { class: 'ss-say on' }, P(it.title) ? h(isFirst && !t && !i ? 'h1' : 'h2', { class: 'h2', html: emphasize(P(it.title)) }) : null, P(it.text) ? richText('p', { class: 'lede' }, P(it.text)) : null, sec.hideButtons ? null : btn(cfg, it.button)))));
  if (!reduce) s._after = () => { const L = [...s.querySelectorAll('.ss-screen')]; scrub(s, () => L.forEach((el, i) => { const nx = L[i + 1]; if (!nx) return; const k = cl(1 - nx.getBoundingClientRect().top / innerHeight); el.style.setProperty('--z', (1 + k * .12).toFixed(3)); })); };
  return s;
}

/* ---------- panels ---------- */
function streetPanels(cfg, sec) {
  const items = stackItems(sec); if (!items.length) return null; const t = head(sec), row = h('div', { class: 'ss-panels' + (items.length > 4 ? ' many' : '') }), s = shell(cfg, sec, 'ss-panels-sec', t ? h('div', { class: 'wrap ss-full-h' }, t) : null, row);
  const open = (n) => [...row.children].forEach((x) => { const on = x === n; x.classList.toggle('on', on); x.querySelector('.ss-pn-b').setAttribute('aria-expanded', String(on)); });
  items.forEach((it) => { const p = h('div', { class: 'ss-pn', 'data-svc': it._cat || null }, it.media ? mediaBox(cfg, it.media, { ratio: 3 / 4, res: 1200 }) : null, h('button', { type: 'button', class: 'ss-pn-b', 'aria-expanded': 'false', 'aria-label': P(it.title), onclick: () => open(p) }),
    h('div', { class: 'ss-pn-t' }, h('h3', { class: 'h3', text: P(it.title) }), h('div', { class: 'ss-pn-more' }, h('div', {}, P(it.text) ? richText('p', {}, P(it.text)) : null, sec.hideButtons || it.hideButtons || !isAction(it.action) ? null : go(cfg, P(it.label) || P(sec.moreLabel) || ui('See more'), it.action)))));
    p.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') open(p); }); p.addEventListener('focusin', () => open(p)); row.append(p); });
  open(row.children[0]); return s;
}

/* ---------- giant lines ---------- */
export function streetContact(cfg, sec, { form } = {}) {
  const ways = h('div', { class: 'ss-ways' }); contactWays(cfg, sec, form).forEach(({ el }) => ways.append(el));
  return shell(cfg, sec, 'ss-contact', h('div', { class: 'wrap' }, head(sec), ways));
}

export const STREET_SECTIONS = { streetGate, streetHero, streetRoad, streetList, streetFull, streetPanels };
