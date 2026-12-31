/* ================= SITE: "ON PRESS" SECTIONS (stylekit.js) =================
   pressHero     a picture that prints in colour by colour while the page scrolls, then the title and one button
   pressIntro    a very big title on paper, with a wide picture under it
   pressState    one sentence whose words ink in as you scroll
   pressFan      your services as an open colour swatch book: pick one, its line and button follow
   pressSheets   big prints piling up, one over the other
   pressCards    loose sheets lying side by side (mission, vision, values)
   pressFollow   words that scroll beside a picture that changes with them
   pressContact  a tear-off ticket: WhatsApp, call, email and a short form
   The colour plates are exact: each layer keeps one colour of the picture, and the layers multiplied give it back. */
import './presssite.css';
import { h, ui, plain, eyebrowEl, emphasize, richText, mediaBox, mediaItem, buttonEl, reduce } from './core';
import { galleryPhotos } from './blocks';
import { preferMarked } from './webmark';
import { stackItems, isAction } from './tablemodel';
import { styleTone } from './stylekit';
import { paint, head, btn, go, scrub, contactWays } from './tablesite';

const P = (v) => plain(v == null ? '' : v);
const cl = (x) => Math.max(0, Math.min(1, x));
const rtl = () => document.documentElement.dir === 'rtl';
const num = (v, lo, hi, d) => { const n = +v; return v !== '' && v != null && Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
const first = (sec, page) => !!page && (page.sections || []).find((x) => x && !x.hidden) === sec;
const shell = (cfg, sec, cls, ...kids) => { const s = h('section', { class: 'sec tb-sec ps ' + cls }, ...kids), t = styleTone(sec); paint(cfg, s, t, 'press'); if (!t) s.classList.add('tb-bare'); return s; };
const buttons = (cfg, sec) => { if (sec.hideButtons) return null; const a = h('div', { class: 'tb-acts' }, btn(cfg, sec.button), buttonEl(cfg, sec.button2 && P(sec.button2.label) ? sec.button2 : null, 'arrow-link')); return a.childElementCount ? a : null; };

const PLATE = (id, m) => `<filter id="${id}" color-interpolation-filters="sRGB" x="0" y="0" width="1" height="1"><feColorMatrix values="${m}"/></filter>`;
const FX = '<svg width="0" height="0" style="position:absolute" aria-hidden="true">' + PLATE('ps-c', '1 0 0 0 0  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0') + PLATE('ps-m', '0 0 0 0 1  0 1 0 0 0  0 0 0 0 1  0 0 0 1 0') + PLATE('ps-y', '0 0 0 0 1  0 0 0 0 1  0 0 1 0 0  0 0 0 1 0')
  + '<filter id="ps-l" color-interpolation-filters="sRGB" x="0" y="0" width="1" height="1"><feColorMatrix type="saturate" values="0"/><feGaussianBlur stdDeviation=".7"/><feConvolveMatrix order="3" preserveAlpha="true" kernelMatrix="-1 -1 -1 -1 8 -1 -1 -1 -1"/><feComponentTransfer><feFuncR type="linear" slope="-5" intercept="1.12"/><feFuncG type="linear" slope="-5" intercept="1.12"/><feFuncB type="linear" slope="-5" intercept="1.15"/></feComponentTransfer></filter></svg>';

/* ---------- prints in ---------- */
function pressHero(cfg, sec, page) {
  const m = mediaItem(cfg, sec.media), layers = m && m.kind === 'image' && sec.plates !== false && !reduce, T = first(sec, page) ? 'h1' : 'h2';
  const pic = () => mediaBox(cfg, sec.media, { ratio: 16 / 9, res: 1800 }), sheet = h('div', { class: 'ps-sheet' });
  const L = {}; if (layers) { sheet.insertAdjacentHTML('beforeend', FX); ['l', 'c', 'm', 'y'].forEach((k) => { L[k] = h('div', { class: 'ps-plate ps-' + k, 'aria-hidden': 'true' }, pic()); sheet.append(L[k]); }); L.all = h('div', { class: 'ps-plate ps-plain ps-done' }, pic()); sheet.append(L.all); }
  else if (sec.media) sheet.append(h('div', { class: 'ps-plate ps-plain' }, pic()));
  const veil = h('div', { class: 'ps-veil', 'aria-hidden': 'true' }), a = P(sec.first) ? h('div', { class: 'ps-say ps-a' }, h('p', { class: 'h2' }, h('span', { text: P(sec.first) }))) : null;
  const b = h('div', { class: 'ps-say ps-b' }, eyebrowEl('', P(sec.eyebrow)), P(sec.title) ? h(T, { class: 'h2', html: emphasize(P(sec.title)) }) : null, P(sec.text) ? richText('p', { class: 'lede' }, P(sec.text)) : null, buttons(cfg, sec));
  sheet.append(veil); if (a) sheet.append(a); sheet.append(b);
  const s = shell(cfg, sec, 'ps-hero' + (reduce ? ' ps-still' : '') + (sec.media ? '' : ' no-pic'), sheet);
  if (reduce || !sec.media) { s.classList.add('ps-still'); return s; }
  s.style.setProperty('--len', String(num(sec.length, 1.6, 5, 3)));
  const put = (n, p, from, x, y) => { const e = 1 - (1 - cl((p - from) / .18)) ** 3, g = 1 - cl((p - .6) / .14); n.style.setProperty('--o', cl((p - from) / .07)); n.style.transform = `translate(${x * ((1 - e) * 12 + g * .9)}%,${y * g * .8}%)`; };
  s._after = () => { if (layers && typeof IntersectionObserver === 'function') { const io = new IntersectionObserver((e) => { if (!s.isConnected) io.disconnect(); else s.classList.toggle('ps-away', !e[0].isIntersecting); }); io.observe(s); } // colour plates cost work: none while the part is off the screen
    scrub(s, (p) => {
    if (layers) { put(L.c, p, .1, -1, .6); put(L.m, p, .28, 1, -.5); put(L.y, p, .46, -.7, -.8); L.l.style.setProperty('--o', 1 - cl((p - .55) / .16)); s.classList.toggle('ps-printed', p >= .74); }
    const e = cl((p - .74) / .14); veil.style.setProperty('--o', e); b.style.setProperty('--o', e); b.classList.toggle('on', e > .02); if (a) a.style.setProperty('--o', 1 - cl((p - .52) / .12)); }); };
  return s;
}

/* ---------- very big title on paper ---------- */
function pressIntro(cfg, sec, page) {
  const w = h('div', { class: 'wrap' }, eyebrowEl('', P(sec.eyebrow)), P(sec.title) ? h(first(sec, page) ? 'h1' : 'h2', { class: 'h2', html: emphasize(P(sec.title)) }) : null, P(sec.text) ? richText('p', { class: 'lede' }, P(sec.text)) : null, buttons(cfg, sec));
  const wide = sec.media ? h('figure', { class: 'ps-wide' }, mediaBox(cfg, sec.media, { ratio: 16 / 9, res: 1900 })) : null, s = shell(cfg, sec, 'ps-intro' + (wide ? '' : ' no-pic'), w, wide);
  if (wide && !reduce) s._after = () => { const move = () => { const r = wide.getBoundingClientRect(); wide.style.setProperty('--y', (-16 * cl((innerHeight - r.top) / (innerHeight + r.height))).toFixed(2) + '%'); }; scrub(s, move); };
  return s;
}

/* ---------- a sentence that inks in ---------- */
function pressState(cfg, sec) {
  const words = P(sec.text).split(/\s+/).filter(Boolean); if (!words.length) return null;
  const p = h('p', { class: 'h2 ps-words' }); words.forEach((w, i) => { if (i) p.append(' '); p.append(h('span', { text: w })); });
  const s = shell(cfg, sec, 'ps-state', h('div', { class: 'wrap' }, eyebrowEl('', P(sec.eyebrow)), p, buttons(cfg, sec)));
  if (!reduce && sec.ink !== false) { const W = [...p.children]; s.classList.add('ps-inks'); s._after = () => scrub(s, () => { const r = p.getBoundingClientRect(), k = cl((innerHeight * .88 - r.top) / (innerHeight * .55 + r.height * .3)); W.forEach((n, i) => n.style.setProperty('--o', (.16 + .84 * cl(k * W.length - i)).toFixed(3))); }); }
  return s;
}

/* ---------- swatch book ---------- */
function pressFan(cfg, sec) {
  const items = stackItems(sec); if (!items.length) return null;
  const pk = h('div', { class: 'ps-pick', 'aria-live': 'polite' }), fan = h('div', { class: 'ps-fan', role: 'group', 'aria-label': P(sec.title) || ui('Choose one') }), t = head(sec) || h('span');
  let at = Math.floor((items.length - 1) / 2), open = reduce ? 1 : .15;
  const sw = items.map((it, i) => { const b = h('button', { type: 'button', class: 'ps-sw', 'data-svc': it._cat || null, onclick: () => { at = i; lay(true); } }, it.media ? mediaBox(cfg, it.media, { ratio: 1, res: 520 }) : h('div', { class: 'ph ps-ink', style: '--n:' + i }), h('span', { text: P(it.title) }));
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && at !== i) { at = i; lay(true); } }); fan.append(b); return b; });
  function lay(say) {
    const n = sw.length, step = Math.min(innerWidth < 761 ? 7.5 : 9.5, (innerWidth < 761 ? 44 : 84) / n) * open * (rtl() ? -1 : 1);
    sw.forEach((b, i) => { const on = i === at; b.style.transform = `rotate(${((i - (n - 1) / 2) * step).toFixed(2)}deg) translateY(${on ? -46 : 0}px)`; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    if (!say) return; const it = items[at]; pk.textContent = '';
    pk.append(h('h3', { class: 'h3', text: P(it.title) })); if (P(it.text)) pk.append(richText('p', {}, P(it.text))); if (!sec.hideButtons && !it.hideButtons && isAction(it.action)) pk.append(go(cfg, P(it.label) || P(sec.moreLabel) || ui('See more'), it.action));
  }
  const s = shell(cfg, sec, 'ps-fanwrap', h('div', { class: 'wrap ps-fanhead' }, t, pk), fan); lay(true);
  s._after = () => { const io = new IntersectionObserver((e) => { if (!s.isConnected) { io.disconnect(); return; } if (e[0].isIntersecting) { open = 1; lay(); io.disconnect(); } }, { threshold: .3 }); io.observe(fan); };
  return s;
}

/* ---------- big prints piling up ---------- */
/** The pictures a photo section shows: the site's own rule about pictures marked For the website counts (webmark.js). */
export function stylePhotos(cfg, sec, d) {
  const all = galleryPhotos(cfg, { ...sec, limit: 0 }).filter((p) => p.m && p.m.kind === 'image'), good = sec.source === 'library' ? preferMarked(cfg, all.map((p) => p.m)) : null;
  return (good ? all.filter((p) => good.includes(p.m)) : all).slice(0, num(sec.limit, 1, 16, d));
}
function pressSheets(cfg, sec) {
  const list = stylePhotos(cfg, sec, 5); if (!list.length) return null; const w = h('div', { class: 'wrap' }), t = head(sec); if (t) w.append(t);
  list.forEach((p, i) => w.append(h('figure', { class: 'ps-pr', style: '--r:' + [-1.2, .9, -.6, 1.3, 0][i % 5] + 'deg' }, mediaBox(cfg, p.media, { ratio: 16 / 9, res: 1700 }), sec.names === true && P(p.caption) ? h('figcaption', { text: P(p.caption) }) : null)));
  return shell(cfg, sec, 'ps-stack', w);
}

/* ---------- loose sheets ---------- */
function pressCards(cfg, sec) {
  const items = (sec.items || []).filter((x) => x && !x.hidden); if (!items.length) return null; const w = h('div', { class: 'wrap' }), t = head(sec); if (t) w.append(t);
  w.append(h('div', { class: 'ps-loose', style: '--n:' + Math.min(3, items.length) }, ...items.map((it) => paint(cfg, h('article', { class: 'ps-sh' }, it.media ? mediaBox(cfg, it.media, { ratio: 4 / 3, res: 900 }) : null, P(it.title) ? h('h3', { class: 'h3', html: emphasize(P(it.title)) }) : null, P(it.text) ? richText('p', {}, P(it.text)) : null, sec.hideButtons ? null : btn(cfg, it.button)), 'paper', 'press'))));
  return shell(cfg, sec, 'ps-cards', w);
}

/* ---------- words beside a picture that follows them ---------- */
function pressFollow(cfg, sec, page) {
  const items = stackItems(sec), stick = h('div', { class: 'ps-stick', 'aria-hidden': 'true' }), col = h('div', { class: 'ps-col' }), at = []; const add = (id, el) => { let k = -1; if (id) { k = stick.children.length; stick.append(mediaBox(cfg, id, { ratio: 1, res: 1400 })); } at.push(k); col.append(el); };
  if (P(sec.title) || P(sec.text)) add(sec.media, h('div', { class: 'ps-top' }, eyebrowEl('', P(sec.eyebrow)), h(first(sec, page) ? 'h1' : 'h2', { class: 'h2', html: emphasize(P(sec.title)) }), P(sec.text) ? richText('p', { class: 'lede' }, P(sec.text)) : null, buttons(cfg, sec)));
  items.forEach((it) => add(it.media, h('div', { 'data-svc': it._cat || null }, h('h3', { class: 'h2', html: emphasize(P(it.title)) }), P(it.text) ? richText('p', { class: 'lede' }, P(it.text)) : null, sec.hideButtons || it.hideButtons || !isAction(it.action) ? null : go(cfg, P(it.label) || P(sec.moreLabel) || ui('See more'), it.action))));
  if (!at.length) return null; const s = shell(cfg, sec, 'ps-follow' + (sec.flip ? ' ps-flip' : '') + (stick.children.length ? '' : ' no-pic'), stick, col);
  const show = (i) => { let k = -1; for (let j = 0; j <= i; j++) if (at[j] >= 0) k = at[j]; [...stick.children].forEach((m, j) => m.classList.toggle('on', j <= Math.max(0, k))); }; show(0);
  s._after = () => { const io = new IntersectionObserver((es) => { if (!s.isConnected) { io.disconnect(); return; } es.forEach((e) => { if (e.isIntersecting) show([...col.children].indexOf(e.target)); }); }, { rootMargin: innerWidth < 761 ? '-70% 0px -29% 0px' : '-50% 0px -49% 0px' }); [...col.children].forEach((d) => io.observe(d)); };
  return s;
}

/* ---------- the ticket ---------- */
export function pressContact(cfg, sec, { form } = {}) {
  const box = paint(cfg, h('div', { class: 'ps-ticket' }, head(sec)), styleTone(sec) === 'paper' ? 'pop' : 'paper', 'press'), ways = h('div', { class: 'ps-ways' });
  contactWays(cfg, sec, form).forEach(({ kind, el }) => ways.append(kind === 'whatsapp' ? paint(cfg, el, styleTone(sec) === 'paper' ? 'deep' : 'pop', 'press') : el));
  box.append(ways); return shell(cfg, sec, 'ps-contact', h('div', { class: 'wrap' }, box));
}

export const PRESS_SECTIONS = { pressHero, pressIntro, pressState, pressFan, pressSheets, pressCards, pressFollow };
