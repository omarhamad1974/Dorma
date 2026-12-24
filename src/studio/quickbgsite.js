/* ================= QUICK BACKGROUND (site) =================
   Draws what the studio's Background box sets (quickbg.js): a section's own picture, words that adapt to the section's
   background, and the colour or picture behind its cards. Called for every built section (site.js decorateSection).
   The picture is a layer of its own (.qbg), not a .ph box, so picture frames, reveals and hovers leave it alone. */
import { h, $$, mediaNode, overlayEl, setVar, rgba } from './core';
import { cleanBg, cardBgFor, canCardBg, canItemBg, canSectionBg, wordsOn, sectionWordsOn, toneVars, withoutOwn } from './quickbg';
import './quickbg.css';

const CARD_SEL = '.card,.ft-item,.qt,.bk-person,.bk-step,.bt-tile,.sv-col,.sv-tile,.sv-mos-i,.sv-feat,.sv-pn,.sv-acc-g,.sh-card,.rl-card,.mt-card,.pf-card,.br-card';
/* cards that are a photo with white words over it: the photo is their background */
const PHOTO_CARD = '.sv-tile.has-pic,.sv-mos-i.has-pic,.sv-feat.has-pic,.sv-pn.has-pic,.bt-overlay .bt-tile.has-pic,.cs-overlay .bk-card.has-pic,.sv-card.pl-bg';
/* service designs where one card is one service */
const SVC_CARD = '.sv-card,.sv-wd,.sv-mos-i,.sv-feat,.sv-pn';

function layer(cfg, bg) {
  const node = mediaNode(cfg, bg.media, { w: 1600, hh: 1000 }); if (!node) return null;
  if (node.tagName === 'IMG') { node.alt = ''; node.removeAttribute('title'); }
  const box = h('div', { class: 'qbg', 'aria-hidden': 'true' }, node, overlayEl(cfg, bg.media));
  if (bg.blur > 0) { box.style.setProperty('--qbg-blur', bg.blur + 'px'); box.style.setProperty('--qbg-grow', String(bg.blur / 100)); } // a little bigger, so the blurred rim stays outside
  if (bg.shade > 0) { const s = h('span', { class: 'qbg-shade' }); s.style.background = rgba(bg.shadeColor, bg.shade); box.append(s); }
  return box;
}
function tone(el, theme, on, sec) {
  if (!on) return;
  const { vars } = toneVars(theme, on);
  Object.entries(sec ? withoutOwn(vars, sec) : vars).forEach(([k, v]) => setVar(el.style, k, v));
  el.classList.add('qb-tone');
}
function paintCard(cfg, card, bg) {
  card.classList.add('cbg');
  if (bg.color) card.style.background = bg.color;
  if (bg.media) { const l = layer(cfg, bg); if (l) { card.prepend(l); card.classList.add('has-qbg'); } }
  tone(card, cfg.theme, wordsOn(bg), null);
}

export function applyQuickBg(cfg, sec, el) {
  if (canSectionBg(sec)) {
    const pic = cleanBg(sec.bgPic);
    if (pic && pic.media) { const l = layer(cfg, pic); if (l) { el.prepend(l); el.classList.add('has-qbg'); } }
    tone(el, cfg.theme, sectionWordsOn(sec), sec);
  }
  if (!canCardBg(sec)) return;
  const cards = $$(CARD_SEL, el).filter((c) => !c.parentElement.closest(CARD_SEL));
  /* which saved item each card shows (hidden ones are skipped), so a tap on the page and a card's own background find it */
  let shown = [];
  if (canItemBg(sec)) { const all = sec.items.map((it, i) => ({ it, i })), vis = all.filter((x) => x.it && !x.it.hidden); shown = vis.length === cards.length ? vis : all.length === cards.length ? all : []; }
  cards.forEach((card, n) => {
    const at = shown[n];
    let svc = '';
    if (at) card.dataset.carditem = String(at.i);
    else if (card.matches(SVC_CARD)) { const t = card.matches('[data-svc]') ? card : card.querySelector('[data-svc]'); svc = t ? t.dataset.svc : ''; if (svc) card.dataset.cardsvc = svc; }
    const bg = cardBgFor(sec, { item: at && at.it, svc });
    if (bg && !card.matches(PHOTO_CARD)) paintCard(cfg, card, bg);
  });
}
