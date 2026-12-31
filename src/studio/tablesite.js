/* ================= SITE: "ON THE TABLE" SECTIONS (tablemodel.js) =================
   tableAsk      I need help with … : client needs as choices; the title, the answer and three photos follow the choice
   tableDoors    two doors side by side, each a company with its services
   tableDesk     photos lying on a table: drag them, or press to tidy them up
   tableTalk     questions and answers as a conversation
   tableStack    big cards that pile up while the page scrolls
   tableHero     words beside a picture in a soft shape
   tableContact  WhatsApp, call, email and a short form, as chat bubbles
   tableTry      visitors type a name and see it on the picture
   tablePick     choices; the picture follows
   tableLine     photo steps, one after the other
   Each part that stands on a solid colour takes readable words from toneVars (quickbg.js). */
import './table.css';
import { gsap } from 'gsap';
import { h, ui, esc, plain, eyebrowEl, emphasize, richText, mediaBox, mediaItem, buttonEl, runAction, loadFonts, reduce, ARROW_SVG, iconSvg } from './core';
import { toneVars } from './quickbg';
import { galleryPhotos } from './blocks';
import { siteContacts } from './contact';
import { tableColours, toneOf, turnTone, spot, tidyCols, stackItems, isAction } from './tablemodel';
import { STYLES, modeColours, styleOf } from './stylekit';
import { luminance } from './palettes';
import { waIcon } from './waicon';
import { preferMarked } from './webmark';

const P = (v) => plain(v == null ? '' : v);
const clampN = (v, lo, hi, d) => { const n = +v; return v !== '' && v != null && Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
const phone = () => typeof matchMedia === 'function' && matchMedia('(max-width:760px)').matches;
const isRtl = () => typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
let N = 0;
const lightNow = () => typeof document !== 'undefined' && document.documentElement.classList.contains('mode-light');

/** Paints an element in one of the four colours and gives its words, lines and buttons readable ones. */
export function paint(cfg, el, tone, id = 'table') {
  if (!tone) return el;
  const M = modeColours(cfg.theme, id, lightNow()), col = M.colours, c = M.surface[tone]; if (!c) return el;
  const t = toneVars(cfg.theme, c); Object.entries(t.vars).forEach(([k, v]) => el.style.setProperty(k, v));
  /* white and yellow are light: the filled button takes the dark colour there, the pop colour elsewhere */
  const btn = t.light ? col.deep : col.pop, bt = toneVars(cfg.theme, btn);
  el.style.setProperty('--tb', c); el.style.setProperty('--tb-btn', btn); el.style.setProperty('--tb-btn-fg', bt.vars['--fg']);
  el.classList.add('tb-tone', 'tb-' + tone); return el;
}
function shell(cfg, sec, cls, ...kids) {
  const s = h('section', { class: 'sec tb-sec ' + cls }, ...kids);
  paint(cfg, s, toneOf(sec)); if (!toneOf(sec)) s.classList.add('tb-bare');
  return s;
}
export function head(sec, cls = '') {
  const box = h('div', { class: 'txt tb-head' + (cls ? ' ' + cls : ''), 'data-rv': '' }), eb = eyebrowEl('', P(sec.eyebrow)); if (eb) box.append(eb);
  if (P(sec.title)) box.append(h('h2', { class: 'h2', html: emphasize(P(sec.title)) }));
  if (P(sec.text)) box.append(richText('p', { class: 'lede' }, P(sec.text)));
  return box.childElementCount ? box : null;
}
export const btn = (cfg, b) => { const e = buttonEl(cfg, b && P(b.label) ? { ...b, label: P(b.label) } : null, 'more tb-btn'); return e; };
export const go = (cfg, label, action, cls = 'more tb-btn') => h('button', { type: 'button', class: cls, html: waIcon(cfg, action) + esc(label) + ARROW_SVG, onclick: () => runAction(cfg, action) });
const pic = (cfg, id, o) => mediaBox(cfg, id, o);

/* ---------- I need help with … ---------- */
function tableAsk(cfg, sec) {
  const cards = sec.askCards || [], w = h('div', { class: 'wrap tb-ask-in' }), s = shell(cfg, sec, 'tb-ask', w);
  const eb = eyebrowEl('', P(sec.eyebrow)); if (eb) w.append(eb);
  if (!cards.length) { w.append(h('h2', { class: 'h2', text: P(sec.lead) }), h('p', { class: 'lede', text: ui('Ideas are on the way.') })); return s; }
  const word = h('em', {}), lead = h('h2', { class: 'h2 tb-lead' }, h('span', { text: P(sec.lead) || ui('I need help with') }), ' ', word);
  const chips = h('div', { class: 'tb-chips', role: 'group', 'aria-label': P(sec.lead) || ui('I need help with') }), ans = h('div', { class: 'tb-ans', 'aria-live': 'polite' }), trio = h('div', { class: 'tb-trio', 'aria-hidden': 'true' });
  const n = clampN(sec.photos, 0, 3, 3);
  const show = (i, first) => {
    const c = cards[i]; word.textContent = P(c.title); [...chips.children].forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
    ans.textContent = ''; if (P(c.text)) ans.append(h('p', { text: P(c.text) }));
    const acts = h('div', { class: 'tb-acts' });
    if (!sec.hideButtons) { if (c.quote) acts.append(go(cfg, P(sec.quoteLabel) || P(c.quote.label), c.quote.action)); if (sec.showSee !== false) acts.append(go(cfg, P(sec.seeLabel) || ui('See how we help'), c.action, 'arrow-link')); }
    if (acts.childElementCount) ans.append(acts);
    const swap = () => { trio.textContent = ''; (c.pics || []).slice(0, n).forEach((id, k) => trio.append(h('div', { class: 'tb-ph tb-ph' + k }, pic(cfg, id, { ratio: k === 1 ? 1 : 4 / 3, res: k ? 700 : 1100 })))); };
    if (first || reduce) { swap(); return; }
    gsap.fromTo(word, { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .5, ease: 'back.out(2)', overwrite: true, clearProps: 'transform' });
    gsap.killTweensOf(trio.children);
    gsap.to(trio.children, { y: 90, scale: .7, autoAlpha: 0, duration: .25, stagger: .05, ease: 'power2.in', onComplete() { swap(); gsap.fromTo(trio.children, { y: 110, scale: .6, autoAlpha: 0 }, { y: 0, scale: 1, autoAlpha: 1, duration: .8, stagger: .09, ease: 'back.out(1.5)', clearProps: 'transform' }); } });
  };
  cards.forEach((c, i) => chips.append(h('button', { type: 'button', class: 'tb-chip', text: P(c.title), onclick: () => show(i) })));
  w.append(h('div', { class: 'tb-ask-txt' }, lead, chips, ans), trio); show(0, true);
  if (sec.follow !== false && !reduce) s.addEventListener('pointermove', (e) => { // the photos lean a little after the pointer
    if (e.pointerType !== 'mouse' || phone()) return; const r = s.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    [...trio.children].forEach((m, k) => { m.style.translate = x * [30, -46, 22][k] + 'px ' + y * [24, -30, 40][k] + 'px'; }); });
  return s;
}

/* ---------- two doors ---------- */
function tableDoors(cfg, sec) {
  const row = h('div', { class: 'tb-doors' }), s = h('section', { class: 'sec tb-sec tb-doors-sec' });
  const t = head(sec); if (t) s.append(h('div', { class: 'wrap tb-doors-head' }, t));
  (sec.doorCards || []).forEach((d, i) => {
    const el = paint(cfg, h('div', { class: 'tb-door' }), d.tone && d.tone !== 'none' ? d.tone : ['pop', 'paper', 'deep', 'ground'][i % 4]);
    el.append(h('div', { class: 'tb-door-h' }, h('h2', { class: 'h2', html: emphasize(P(d.title)) }), P(d.text) ? h('p', { class: 'lede', text: P(d.text) }) : null),
      h('ul', { class: 'tb-svcs' }, ...(d.items || []).map((it) => h('li', {}, h('button', { type: 'button', class: 'tb-svc', 'data-svc': it._cat || null, onclick: () => runAction(cfg, it.action) },
        sec.showPics === false ? null : it.media ? h('span', { class: 'tb-svc-p' }, pic(cfg, it.media, { ratio: 1, res: 160 })) : it.icon ? h('span', { class: 'tb-svc-p tb-svc-i', html: iconSvg(cfg, it.icon) }) : null, h('span', { text: P(it.title) })))))); row.append(el); });
  s.append(row); return s;
}

/* ---------- photos on the table ---------- */
function tableDesk(cfg, sec) {
  /* from the Library: the site's own rule about pictures marked For the website counts here too (webmark.js) */
  const all = galleryPhotos(cfg, { ...sec, limit: 0 }).filter((p) => p.m && p.m.kind === 'image'), good = sec.source === 'library' ? preferMarked(cfg, all.map((p) => p.m)) : null;
  const list = (good ? all.filter((p) => good.includes(p.m)) : all).slice(0, clampN(sec.limit, 2, 16, 8)), w = h('div', { class: 'wrap' }), s = shell(cfg, sec, 'tb-desk', w);
  if (!list.length) return null;
  const words = [P(sec.tidyLabel) || ui('Tidy up'), P(sec.messLabel) || ui('Mess it up')]; let tidy = sec.start === 'tidy', top = 20, W = 0;
  const b = h('button', { type: 'button', class: 'more tb-btn', onclick: () => { tidy = !tidy; lay(); } }), t = head(sec);
  w.append(h('div', { class: 'tb-desk-h' }, t || h('span'), sec.showTidy === false ? null : b));
  const table = h('div', { class: 'tb-table' }); w.append(table); const pos = [];
  const cards = list.map((p, i) => { const c = h('figure', { class: 'tb-card', tabindex: '0' }, pic(cfg, p.media, { ratio: 4 / 3, res: 800 }), sec.names === true && P(p.caption) ? h('figcaption', { text: P(p.caption) }) : null);
    let from = null;
    c.addEventListener('pointerdown', (e) => { if (e.button) return; from = [e.clientX - pos[i].x, e.clientY - pos[i].y]; try { c.setPointerCapture(e.pointerId); } catch { /* gone already */ } c.style.zIndex = String(++top); c.classList.add('drag'); });
    c.addEventListener('pointermove', (e) => { if (!from) return; pos[i].x = e.clientX - from[0]; pos[i].y = e.clientY - from[1]; put(i); });
    ['pointerup', 'pointercancel'].forEach((k) => c.addEventListener(k, () => { from = null; c.classList.remove('drag'); }));
    c.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key]; if (!d) return; e.preventDefault(); c.style.zIndex = String(++top); pos[i].x += d[0]; pos[i].y += d[1]; put(i); });
    c.addEventListener('dragstart', (e) => e.preventDefault());
    table.append(c); return c; });
  const put = (i) => { cards[i].style.transform = `translate(${pos[i].x}px,${pos[i].y}px) rotate(${pos[i].r}deg)`; };
  function lay() {
    W = table.clientWidth; if (!W) return; const sm = W < 700, n = cards.length, cols = tidyCols(n, sm), cap = sec.names === true ? 48 : 18;
    const wd = tidy ? (W - 18 * (cols - 1)) / cols : W * (sm ? .54 : n > 8 ? .24 : .28), ht = wd * .75 + cap;
    const rows = Math.ceil(n / cols), H = tidy ? rows * ht + (rows - 1) * 18 : ht * (sm ? 1 + n * .36 : Math.max(1.9, 1.2 + n * .13));
    table.style.height = Math.round(H + 24) + 'px'; b.textContent = words[tidy ? 1 : 0];
    cards.forEach((c, i) => { const p = spot(i, { phone: sm }); c.style.setProperty('--w', wd + 'px');
      const last = tidy && i >= (rows - 1) * cols ? n - (rows - 1) * cols : cols, pad = tidy ? (W - last * wd - (last - 1) * 18) / 2 : 0, col = isRtl() ? last - 1 - i % cols : i % cols;
      pos[i] = tidy ? { x: pad + col * (wd + 18), y: Math.floor(i / cols) * (ht + 18), r: 0 } : { x: p.x * (W - wd), y: 8 + p.y * (H - ht), r: p.r }; put(i); });
  }
  s._after = () => { lay(); if (typeof ResizeObserver === 'function') { const ro = new ResizeObserver(() => { if (!s.isConnected) { ro.disconnect(); return; } if (Math.abs(table.clientWidth - W) > 2) lay(); }); ro.observe(table); } };
  return s;
}

/* ---------- a conversation ---------- */
function tableTalk(cfg, sec) {
  const on = toneOf(sec), w = h('div', { class: 'wrap tb-talk-in' }), s = shell(cfg, sec, 'tb-talk', w), t = head(sec); if (t) w.append(t);
  const Q = on === 'paper' ? 'ground' : 'paper', R = on === 'pop' ? 'deep' : 'pop';
  (sec.items || []).filter((x) => x && !x.hidden).forEach((x) => {
    if (P(x.title)) w.append(paint(cfg, h('div', { class: 'tb-say tb-q', 'data-rv': '' }, h('h3', { class: 'h2', html: emphasize(P(x.title)) })), Q));
    if (P(x.text) || x.media || isAction((x.button || {}).action)) w.append(paint(cfg, h('div', { class: 'tb-say tb-a', 'data-rv': '' }, x.media ? pic(cfg, x.media, { ratio: 16 / 9, res: 1100 }) : null, P(x.text) ? richText('p', {}, P(x.text)) : null, btn(cfg, x.button)), R)); });
  return s;
}

/* ---------- cards that pile up ---------- */
function tableStack(cfg, sec) {
  const items = stackItems(sec), on = toneOf(sec), w = h('div', { class: 'wrap' }), s = shell(cfg, sec, 'tb-stack' + (sec.pile === false ? ' tb-flat' : ''), w), t = head(sec);
  if (!items.length) return null; if (t) w.append(t);
  const list = h('div', { class: 'tb-cards' }); w.append(list);
  items.forEach((it, i) => { const c = paint(cfg, h('article', { class: 'tb-cd', style: '--i:' + i, 'data-svc': it._cat || null }), turnTone(i, on, it.tone));
    const b = sec.hideButtons || it.hideButtons ? null : isAction(it.action) ? go(cfg, P(it.label) || P(sec.moreLabel) || ui('See more'), it.action) : null;
    c.append(h('div', { class: 'tb-cd-t' }, h('h3', { class: 'h2', html: emphasize(P(it.title)) }), P(it.text) ? richText('p', { class: 'lede' }, P(it.text)) : null, b), it.media ? h('figure', {}, pic(cfg, it.media, { ratio: 1, res: 1100 })) : null);
    if (!it.media) c.classList.add('no-pic'); list.append(c); });
  return s;
}

/* ---------- words beside a soft shape ---------- */
function tableHero(cfg, sec, page) {
  const first = page && (page.sections || []).find((x) => x && !x.hidden) === sec;
  const eb = eyebrowEl('', P(sec.eyebrow)), title = P(sec.title) ? h(first ? 'h1' : 'h2', { class: 'h2', html: emphasize(P(sec.title)) }) : null;
  const acts = h('div', { class: 'tb-acts' }, btn(cfg, sec.button), buttonEl(cfg, sec.button2 && P(sec.button2.label) ? sec.button2 : null, 'arrow-link'));
  const txt = h('div', { class: 'txt tb-hero-t' + (P(sec.title).length > 26 ? ' long' : ''), 'data-rv': '' }, eb, title, P(sec.text) ? richText('p', { class: 'lede' }, P(sec.text)) : null, acts.childElementCount && !sec.hideButtons ? acts : null);
  const shape = ['blob', 'circle', 'arch', 'round'].includes(sec.shape) ? sec.shape : 'blob';
  return shell(cfg, sec, 'tb-hero' + (sec.flip ? ' tb-flip' : ''), h('div', { class: 'wrap tb-hero-in' + (sec.media ? '' : ' no-pic') }, txt, sec.media ? h('figure', { class: 'tb-shape tb-s-' + shape }, pic(cfg, sec.media, { ratio: 1, res: 1200 })) : null));
}

/* ---------- chat contact ---------- */
export function tableContact(cfg, sec, { form } = {}) {
  const c = siteContacts(cfg), on = toneOf(sec), col = h('div', { class: 'tb-ways' }), w = h('div', { class: 'wrap tb-contact-in' }), s = shell(cfg, sec, 'tb-contact', w);
  const eb = eyebrowEl('', P(sec.eyebrow)); if (eb) w.append(eb);
  if (P(sec.title)) w.append(paint(cfg, h('div', { class: 'tb-say tb-q', 'data-rv': '' }, h('h2', { class: 'h2', html: emphasize(P(sec.title)) }), P(sec.text) ? richText('p', { class: 'lede' }, P(sec.text)) : null), on === 'paper' ? 'ground' : 'paper'));
  const T = ['ground', 'deep', 'pop', 'paper'].filter((x) => x !== on); let k = 0;
  const way = (show, value, label, action) => { if (show === false || !value) return; col.append(paint(cfg, h('button', { type: 'button', class: 'tb-way', 'data-rv': '', onclick: () => runAction(cfg, action) }, h('b', { html: waIcon(cfg, action) + esc(label) }), h('span', { dir: 'ltr', text: value })), T[k++ % T.length])); };
  way(sec.showWhatsapp, c.whatsapp, P(sec.waLabel) || ui('WhatsApp us'), { type: 'whatsapp', target: '' });
  way(sec.showCall, c.phone, P(sec.callLabel) || ui('Call us'), { type: 'call', target: '' });
  way(sec.showEmail, c.email, P(sec.emailLabel) || ui('Email us'), { type: 'email', target: '' });
  if (sec.showForm !== false && form) { const f = form(); if (f) { const d = paint(cfg, h('details', { class: 'tb-way tb-form', open: sec.formOpen ? '' : null, 'data-rv': '' }, h('summary', {}, h('b', { text: P(sec.formLabel) || ui('Write to us here') })), f), on === 'paper' ? 'pop' : 'paper'); col.append(d); } }
  w.append(col); return s;
}

/* ---------- your name on it ---------- */
function tableTry(cfg, sec) {
  const id = 'tb-name' + (++N), start = P(sec.plate) || ui('Your name'), plate = h('span', { class: 'tb-plate', dir: 'auto', text: start });
  const input = h('input', { id, type: 'text', maxlength: String(clampN(sec.max, 4, 40, 18)), autocomplete: 'off', placeholder: start, dir: 'auto' });
  input.addEventListener('input', () => { plate.textContent = input.value.trim() || start; });
  const stage = h('div', { class: 'tb-stage tb-at-' + (['top', 'middle', 'bottom'].includes(sec.place) ? sec.place : 'bottom') }, sec.media && mediaItem(cfg, sec.media) ? pic(cfg, sec.media, { ratio: 16 / 10, res: 1300 }) : h('div', { class: 'ph tb-blank' }), plate);
  const w = h('div', { class: 'wrap' }), t = head(sec); if (t) w.append(t);
  w.append(stage, h('label', { class: 'tb-in', for: id }, h('span', { text: P(sec.ask) || ui('Type a name to see it here') }), input)); const b = btn(cfg, sec.button); if (b) w.append(b);
  const s = shell(cfg, sec, 'tb-try', w); { const c = tableColours(cfg.theme); s.style.setProperty('--plate', c.paper); s.style.setProperty('--plate-fg', c.deep); } return s;
}

/* ---------- pick one ---------- */
function tablePick(cfg, sec) {
  const items = (sec.items || []).filter((x) => x && !x.hidden); if (!items.length) return null;
  const w = h('div', { class: 'wrap' }), t = head(sec), stage = h('div', { class: 'tb-stage tb-swap' }), opts = h('div', { class: 'tb-chips', role: 'group', 'aria-label': P(sec.title) || ui('Choose one') }), say = h('div', { class: 'tb-ans', 'aria-live': 'polite' });
  items.forEach((it, i) => { stage.append(it.media ? pic(cfg, it.media, { ratio: 16 / 10, res: 1300 }) : h('div', { class: 'ph tb-blank' })); opts.append(h('button', { type: 'button', class: 'tb-chip', text: P(it.title), onclick: () => show(i) })); });
  function show(i) { [...stage.children].forEach((m, j) => m.classList.toggle('on', j === i)); [...opts.children].forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
    const it = items[i]; say.textContent = ''; if (P(it.text)) say.append(richText('p', {}, P(it.text))); if (isAction(it.action) && !sec.hideButtons) say.append(go(cfg, P(it.label) || ui('See more'), it.action, 'arrow-link')); }
  if (t) w.append(t); w.append(stage, opts, say); show(0); return shell(cfg, sec, 'tb-pick', w);
}

/* ---------- photo steps ---------- */
function tableLine(cfg, sec) {
  const items = (sec.items || []).filter((x) => x && !x.hidden); if (!items.length) return null;
  const w = h('div', { class: 'wrap' }), t = head(sec); if (t) w.append(t);
  w.append(h('ol', { class: 'tb-line', style: '--n:' + Math.min(4, items.length) }, ...items.map((it) => h('li', { 'data-rv': '' }, it.media ? pic(cfg, it.media, { ratio: 4 / 3, res: 700 }) : null, h('b', { text: P(it.title) }), P(it.text) ? richText('p', {}, P(it.text)) : null))));
  return shell(cfg, sec, 'tb-steps', w);
}

export const TABLE_SECTIONS = { tableAsk, tableDoors, tableDesk, tableTalk, tableStack, tableHero, tableTry, tablePick, tableLine };

/** Numbers → "Big shapes": gives the section and its figures their colours. */
export function paintNumbers(cfg, sec, el) {
  paint(cfg, el, toneOf(sec)); el.classList.add('tb-sec'); [...el.querySelectorAll('.st-shapes > div')].forEach((c, i) => paint(cfg, c, turnTone(i, toneOf(sec)))); return el;
}
/* The two dark looks paint their page, menu bar and pop-ups with the dark colour in their style sheets; in light mode those take the light one. */
const lightSkin = (id, bg) => `html.mode-light.sk-${id} :is(body,#main,#modalRoot .panel){background:${bg}}html.mode-light.sk-${id} .site-head{background:transparent;--head-fg:var(--fg);--head-link:var(--fg)}html.mode-light.sk-${id} .site-head::before{content:"";position:absolute;inset:0;z-index:-1;background:${bg}}`;
/** The page's skin: a class on <html>, so its header and its pop-ups take the look too (On the table, On press, On the street: stylekit.js). */
export function applySkin(cfg, page) {
  const st = styleOf(page && page.skin), root = document.documentElement, t = (st && cfg.theme && cfg.theme[st.id]) || {};
  STYLES.forEach((x) => root.classList.toggle('sk-' + x.id, x === st));
  const own = !!st && t.font !== 'site'; root.classList.toggle('sk-font', own); if (own) loadFonts(st.fonts);
  const M = st ? modeColours(cfg.theme, st.id, lightNow()) : null, c = M && M.colours;
  ['pop', 'paper', 'deep', 'ground', 'extra'].forEach((k) => (c && c[k] ? root.style.setProperty('--sk-' + k, c[k]) : root.style.removeProperty('--sk-' + k)));
  /* The words on the menu bar: the dark colour on light paper, white when the paper itself is dark */
  if (c && luminance(c.paper) < 0.4) { root.style.setProperty('--sk-ink', '#ffffff'); root.style.setProperty('--sk-btn', c.pop); root.style.setProperty('--sk-btnfg', luminance(c.pop) > 0.4 ? c.paper : '#ffffff'); } else ['--sk-ink', '--sk-btn', '--sk-btnfg'].forEach((k) => root.style.removeProperty(k));
  /* Every style but On the table also gives ordinary sections, the menu bar and pop-ups their ground, with words you can read on it */
  let tag = document.getElementById('sk-vars'); if (!tag) { tag = document.createElement('style'); tag.id = 'sk-vars'; document.head.append(tag); }
  const css = (bg) => Object.entries(toneVars(cfg.theme, bg).vars).map(([k, v]) => k + ':' + v).join(';'), base = M ? M.base : '';
  tag.textContent = base ? `html.sk-${st.id} :is(#main,.crumbs-bar,.site-head,#modalRoot .panel){${css(base)}}html.sk-${st.id} #main{color:var(--fg)}html.sk-${st.id} .site-foot{${css(c.deep)};background:${c.deep};box-shadow:0 0 0 100vmax ${c.deep};clip-path:inset(0 -100vmax)}` + (lightNow() && st.base === 'deep' ? lightSkin(st.id, base) : '') : ''; // the foot stands on the dark colour in both
}
/** Runs fn(0 to 1) while a tall section passes the screen, until the section leaves the page. */
export function scrub(el, fn) {
  let wait = 0;
  const run = () => { wait = 0; if (!el.isConnected) { stop(); return; } const r = el.getBoundingClientRect(); if (r.bottom < -200 || r.top > innerHeight + 200) return; fn(Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - innerHeight)))); };
  const on = () => { if (!wait) wait = requestAnimationFrame(run); };
  const stop = () => { removeEventListener('scroll', on); removeEventListener('resize', on); };
  addEventListener('scroll', on, { passive: true }); addEventListener('resize', on); fn(0); run();
}
/** The ways to reach you, as plain parts each style lays out: [{ kind, el }]. */
export function contactWays(cfg, sec, form, formCls) {
  const c = siteContacts(cfg), out = [];
  const way = (kind, show, value, label) => { if (show === false || !value) return; const a = { type: kind, target: '' };
    out.push({ kind, el: h('button', { type: 'button', class: 'st-way', onclick: () => runAction(cfg, a) }, h('b', { html: waIcon(cfg, a) + esc(label) }), h('span', { dir: 'ltr', text: value })) }); };
  way('whatsapp', sec.showWhatsapp, c.whatsapp, P(sec.waLabel) || ui('WhatsApp us')); way('call', sec.showCall, c.phone, P(sec.callLabel) || ui('Call us')); way('email', sec.showEmail, c.email, P(sec.emailLabel) || ui('Email us'));
  const f = sec.showForm !== false && form ? form() : null;
  if (f) out.push({ kind: 'form', el: h('details', { class: 'st-way tb-form' + (formCls ? ' ' + formCls : ''), open: sec.formOpen ? '' : null }, h('summary', {}, h('b', { text: P(sec.formLabel) || ui('Write to us here') })), f) });
  return out;
}
