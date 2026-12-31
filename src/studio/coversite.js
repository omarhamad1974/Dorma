/* ================= SITE: "ON THE COVER" SECTIONS (stylekit.js) =================
   coverOpen      a magazine cover: your name across the top, a picture, the title, and services as cover lines
   coverIntro     the opening of an article: a large title, text in columns, a wide picture
   coverServices  a contents page: one line per service, its picture beside the list
   coverDetail    services as spreads: a picture on one page, words on the other
   coverWork      pictures laid out with white space and captions
   coverCards     three columns with rules between them
   coverContact   a postcard */
import './stylebits.css';
import './coversite.css';
import { h, emphasize, richText, mediaBox, runAction, reduce } from './core';
import { paint, head, btn, scrub, contactWays } from './tablesite';
import { toneVars } from './quickbg';
import { stylePhotos } from './presssite';
import { onFonts } from './modelsite';
import { P, cl, buttons, cards, eyebrow, lede, more, opens, reveal, services, shell, title } from './stylebits';

/* ---------- the cover ---------- */
function coverOpen(cfg, sec, page) {
  const items = services(sec).slice(0, 5), name = P(sec.word) || P((cfg.site || {}).brand), mast = name ? h('p', { class: 'cv-mast' }, h('span', { text: name })) : null, pic = sec.media ? h('div', { class: 'cv-pic' }, mediaBox(cfg, sec.media, { ratio: 16 / 10, res: 1900 })) : null;
  const lines = items.length ? h('ul', { class: 'cv-lines' }, items.map((it) => { const can = opens(sec, it); return h('li', { 'data-svc': it._cat || null }, h(can ? 'button' : 'div', { type: can ? 'button' : null, onclick: can ? () => runAction(cfg, it.action) : null }, h('b', { text: P(it.title) }), P(it.text) ? h('span', { text: P(it.text) }) : null)); })) : null;
  const page1 = h('div', { class: 'cv-page' }, pic, h('div', { class: 'cv-shade', 'aria-hidden': 'true' }), mast, h('div', { class: 'cv-main' }, eyebrow(sec), title(sec, page), lede(sec), buttons(cfg, sec)), lines), s = shell(cfg, sec, 'cv-open' + (pic ? '' : ' no-pic'), page1);
  s._after = () => { if (mast) fitName(s, mast); if (pic && !reduce) scrub(s, () => { const r = s.getBoundingClientRect(); pic.style.setProperty('--y', (cl(-r.top / r.height) * 9).toFixed(2) + '%'); }); };
  return s;
}
/** The name fills the width of the cover, whatever its length. */
function fitName(root, mast) {
  const t = mast.firstChild, fit = () => { if (!mast.isConnected) return; let size = 100; for (let i = 0; i < 4; i++) { mast.style.fontSize = size.toFixed(1) + 'px'; const w = t.offsetWidth || 1; size = Math.min(size * mast.clientWidth * .995 / w, innerHeight * .3); } mast.style.fontSize = size.toFixed(1) + 'px'; }; // measured again at each size: the letters of this font get wider as they get smaller
  const ro = new ResizeObserver(fit); ro.observe(root); fit(); onFonts(fit, mast);
}

/* ---------- article opening ---------- */
function coverIntro(cfg, sec, page) {
  const s = shell(cfg, sec, 'cv-intro' + (sec.media ? '' : ' no-pic'), h('div', { class: 'wrap' }, h('div', { class: 'cv-rule' }), eyebrow(sec), title(sec, page), h('div', { class: 'cv-cols' }, lede(sec), buttons(cfg, sec)), sec.media ? h('figure', { class: 'cv-wide' }, mediaBox(cfg, sec.media, { ratio: 21 / 9, res: 1900 })) : null));
  s._after = () => reveal(s, s.querySelectorAll('.cv-wide')); return s;
}

/* ---------- contents ---------- */
function coverServices(cfg, sec) {
  const items = services(sec); if (!items.length) return null; const pics = h('div', { class: 'cv-peek', 'aria-hidden': 'true' }, items.map((it) => (it.media ? mediaBox(cfg, it.media, { ratio: 4 / 5, res: 900 }) : h('div', { class: 'ph' })))), any = items.some((it) => it.media);
  const show = (i) => { if (!items[i].media) return; [...pics.children].forEach((p, j) => p.classList.toggle('on', j === i)); }; show(Math.max(0, items.findIndex((it) => it.media)) || 0);
  const list = h('ul', { class: 'cv-toc' }, items.map((it, i) => { const can = opens(sec, it), b = h(can ? 'button' : 'div', { type: can ? 'button' : null, onclick: can ? () => runAction(cfg, it.action) : null }, h('span', { class: 'cv-n' }, h('b', { text: P(it.title) }), h('i', { 'aria-hidden': 'true' }), can ? h('em', { 'aria-hidden': 'true' }) : null), P(it.text) ? h('small', { text: P(it.text) }) : null);
    b.addEventListener('pointerenter', () => show(i)); b.addEventListener('focus', () => show(i)); return h('li', { 'data-svc': it._cat || null }, b); }));
  return shell(cfg, sec, 'cv-services', h('div', { class: 'wrap cv-two' + (any ? '' : ' no-pic') }, h('div', { class: 'cv-stick' }, head(sec), any ? pics : null), list));
}

/* ---------- spreads ---------- */
function coverDetail(cfg, sec) {
  const items = services(sec); if (!items.length) return null; const t = head(sec);
  const s = shell(cfg, sec, 'cv-detail', h('div', { class: 'wrap' }, t, items.map((it, i) => h('article', { class: 'cv-spread' + (i % 2 ? ' swap' : '') + (it.media ? '' : ' no-pic'), 'data-svc': it._cat || null }, it.media ? h('div', { class: 'cv-p' }, mediaBox(cfg, it.media, { ratio: 5 / 4, res: 1300 })) : null, h('div', { class: 'cv-w' }, h('h3', { class: 'h2', html: emphasize(P(it.title)) }), P(it.text) ? richText('p', { class: 'cv-say' + (String(P(it.text)).length > 120 ? ' cv-drop' : '') }, P(it.text)) : null, more(cfg, sec, it))))));
  s._after = () => reveal(s, s.querySelectorAll('.cv-spread')); return s;
}

/* ---------- pictures ---------- */
function coverWork(cfg, sec) {
  const list = stylePhotos(cfg, sec, 7); if (!list.length) return null; const grid = h('div', { class: 'cv-grid' }, list.map((p) => h('figure', { class: 'cv-fig' }, mediaBox(cfg, p.media, { ratio: 4 / 3, res: 1300 }), sec.names === true && P(p.caption) ? h('figcaption', { text: P(p.caption) }) : null)));
  const s = shell(cfg, sec, 'cv-work', h('div', { class: 'wrap' }, head(sec), grid)); s._after = () => reveal(s, grid.children); return s;
}

/* ---------- three columns ---------- */
function coverCards(cfg, sec) {
  const items = cards(sec); if (!items.length) return null;
  return shell(cfg, sec, 'cv-cardsec', h('div', { class: 'wrap' }, head(sec), h('div', { class: 'cv-three', style: '--n:' + Math.min(3, items.length) }, items.map((it) => h('article', {}, it.media ? mediaBox(cfg, it.media, { ratio: 4 / 3, res: 900 }) : null, P(it.title) ? h('h3', { class: 'h3', html: emphasize(P(it.title)) }) : null, P(it.text) ? richText('p', { class: 'cv-say' + (String(P(it.text)).length > 120 ? ' cv-drop' : '') }, P(it.text)) : null, sec.hideButtons ? null : btn(cfg, it.button))))));
}

/* ---------- the postcard ---------- */
const CARD = '#fffdf8'; // its paper, as in coversite.css
export function coverContact(cfg, sec, { form } = {}) {
  const ways = h('div', { class: 'cv-ways' }); contactWays(cfg, sec, form).forEach(({ el }) => ways.append(el));
  const card = paint(cfg, h('div', { class: 'cv-card' }, h('div', { class: 'cv-msg' }, head(sec)), h('div', { class: 'cv-to' }, h('span', { class: 'cv-stamp', 'aria-hidden': 'true' }), ways)), 'paper', 'table');
  Object.entries(toneVars(cfg.theme, CARD).vars).forEach(([k, v]) => card.style.setProperty(k, v)); // the card is always light, also on a site whose own paper is dark
  return shell(cfg, sec, 'cv-contact', h('div', { class: 'wrap' }, card));
}

export const COVER_SECTIONS = { coverOpen, coverIntro, coverServices, coverDetail, coverWork, coverCards };
