/* ================= SITE: "ON SHOW" SECTIONS (stylekit.js) =================
   showOpen      a giant title behind one of your 3D models (the 3D opening of modelsite.js, in this style)
   showIntro     a title in a soft panel, with a model or a picture
   showServices  your services as large names with a 3D model beside them (the 3D service menu)
   showDetail    product tiles: a service's model, else its picture, on a soft ground
   showWork      pictures standing on shelves
   showCards     rounded cards in your colours
   showContact   a soft panel with round buttons and a short form */
import './stylebits.css';
import './showsite.css';
import { h, emphasize, richText, mediaBox, modelThumb, runAction } from './core';
import { paint, head, btn, contactWays } from './tablesite';
import { stylePhotos } from './presssite';
import { modelSection } from './modelsite';
import { modelOf } from './modelsections';
import { styleTone } from './stylekit';
import { P, buttons, cards, eyebrow, lede, more, opens, reveal, services, shell, title } from './stylebits';

/** A 3D section wearing this style. */
function staged(cfg, sec, page, o, cls, as) {
  const s = modelSection(cfg, { ...sec, ...as }, { ...o, page }); if (!s) return null;
  s.classList.add('tb-sec', 'sx', cls); const t = styleTone(sec); paint(cfg, s, t, 'show'); if (!t) s.classList.add('tb-bare'); return s;
}
const showOpen = (cfg, sec, page, o) => staged(cfg, sec, page, o, 'shw-open', { type: 'modelHero', layout: 'behind' });
function showIntro(cfg, sec, page, o) {
  if (!sec.media) return staged(cfg, sec, page, o, 'shw-intro', { type: 'modelHero', layout: 'side' });
  return shell(cfg, sec, 'shw-intro shw-pic' + (sec.flip ? ' shw-flip' : ''), h('div', { class: 'wrap' }, h('div', { class: 'shw-panel' }, h('div', { class: 'shw-words', 'data-rv': '' }, eyebrow(sec), title(sec, page), lede(sec), buttons(cfg, sec)), h('div', { class: 'shw-photo' }, mediaBox(cfg, sec.media, { ratio: 4 / 5, res: 1300 })))));
}
const showServices = (cfg, sec, page, o) => staged(cfg, { ...sec, menuCards: sec.stackCards || sec.menuCards }, page, o, 'shw-services', { type: 'modelMenu' });

/* ---------- product tiles ---------- */
function showDetail(cfg, sec) {
  const items = services(sec); if (!items.length) return null;
  const grid = h('div', { class: 'shw-tiles' }, items.map((it) => { const m = it.model ? modelOf(cfg, it.model) : null, thumb = m && modelThumb(m), can = opens(sec, it);
    const t = h('article', { class: 'shw-tile' + (thumb ? ' model' : it.media ? '' : ' no-pic'), 'data-svc': it._cat || null }, thumb ? h('div', { class: 'shw-stand' }, h('img', { src: thumb, alt: '', loading: 'lazy', decoding: 'async' })) : it.media ? mediaBox(cfg, it.media, { ratio: 4 / 3, res: 900 }) : null,
      h('div', { class: 'shw-tt' }, h('h3', { class: 'h3', text: P(it.title) }), P(it.text) ? richText('p', {}, P(it.text)) : null, more(cfg, sec, it)));
    if (can) { t.classList.add('can'); t.addEventListener('click', (e) => { if (!e.target.closest('button,a')) runAction(cfg, it.action); }); } return t; }));
  const s = shell(cfg, sec, 'shw-detail', h('div', { class: 'wrap' }, head(sec), grid)); s._after = () => reveal(s, grid.children); return s;
}

/* ---------- shelves ---------- */
function showWork(cfg, sec) {
  const list = stylePhotos(cfg, sec, 8); if (!list.length) return null; const rows = [], per = innerWidth < 761 ? 2 : 4;
  for (let i = 0; i < list.length; i += per) { const part = list.slice(i, i + per); if (part.length === 1 && rows.length) { rows[rows.length - 1].push(part[0]); break; } rows.push(part); }
  const w = h('div', { class: 'wrap' }, head(sec), rows.map((row, r) => h('div', { class: 'shw-shelf' }, row.map((p, i) => { const f = h('figure', { class: 'shw-stood', style: '--h:' + [1, .8, .92, .74][(i + r * 2) % 4] }, mediaBox(cfg, p.media, { ratio: 1, res: 900 }), sec.names === true && P(p.caption) ? h('figcaption', { text: P(p.caption) }) : null);
    /* each picture keeps its own shape on the shelf */
    const im = f.querySelector('img'), fit = () => { if (im.naturalWidth) f.style.setProperty('--ar', String(Math.max(.68, Math.min(1.7, im.naturalWidth / im.naturalHeight)))); }; if (im) { if (im.complete) fit(); im.addEventListener('load', fit); } return f; }))));
  const s = shell(cfg, sec, 'shw-work', w); s._after = () => reveal(s, s.querySelectorAll('.shw-stood')); return s;
}

/* ---------- rounded cards ---------- */
const TURN = ['deep', 'pop', 'ground'];
function showCards(cfg, sec) {
  const items = cards(sec); if (!items.length) return null;
  const row = h('div', { class: 'shw-cards', style: '--n:' + Math.min(3, items.length) }, items.map((it, i) => paint(cfg, h('article', { class: 'shw-card' }, it.media ? mediaBox(cfg, it.media, { ratio: 16 / 10, res: 900 }) : null, P(it.title) ? h('h3', { class: 'h3', html: emphasize(P(it.title)) }) : null, P(it.text) ? richText('p', {}, P(it.text)) : null, sec.hideButtons ? null : btn(cfg, it.button)), TURN[i % 3], 'show')));
  const s = shell(cfg, sec, 'shw-cardsec', h('div', { class: 'wrap' }, head(sec), row)); s._after = () => reveal(s, row.children); return s;
}

/* ---------- contact ---------- */
export function showContact(cfg, sec, { form } = {}) {
  const box = paint(cfg, h('div', { class: 'shw-talk' }, head(sec)), styleTone(sec) === 'deep' ? 'pop' : 'deep', 'show'), ways = h('div', { class: 'shw-ways' }); contactWays(cfg, sec, form).forEach(({ el }) => ways.append(el)); box.append(ways);
  return shell(cfg, sec, 'shw-contact', h('div', { class: 'wrap' }, box));
}

export const SHOW_SECTIONS = { showOpen, showIntro, showServices, showDetail, showWork, showCards };
