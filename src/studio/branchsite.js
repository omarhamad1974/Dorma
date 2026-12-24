/* ================= SITE: BRANCHES (section "branches", branches.js) =================
   Two designs: cards, each with its own map; or a list beside one large map, where picking a branch opens its details
   and moves the map (on phones the map sits inside the open branch). Google's map loads only when it is reached, or
   when the visitor presses Show the map, so it never slows the page down. */
import './branches.css';
import { h, ui, esc, plain, eyebrowEl, emphasize, richText, mediaBox, LANG } from './core';
import { waIcon } from './waicon';
import { telHref, waHref, mailHref } from './contact';
import { shownBranches, mapSrc, directionsHref } from './branches';

const P = (v) => plain(v == null ? '' : v).trim();
const PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>';
let N = 0;

/** The map of one branch, or null when it has none. */
function mapBox(b, sec) {
  const src = mapSrc(b, LANG.cur); if (!src) return null;
  const box = h('div', { class: 'br-map', 'data-look': sec.mapLook || '', 'data-h': sec.mapHeight || 'm' });
  const name = P(b.title) || P(b.address);
  const load = () => { if (box.querySelector('iframe')) return; box.textContent = '';
    box.append(h('iframe', { src, title: ui('Map') + ': ' + name, loading: 'lazy', referrerpolicy: 'no-referrer-when-downgrade', allowfullscreen: '' })); };
  if (sec.mapLoad === 'tap' || typeof IntersectionObserver !== 'function') {
    box.append(h('button', { type: 'button', class: 'br-ph', html: PIN + '<span>' + esc(ui('Show the map')) + '</span>', onclick: load }));
    return box;
  }
  box.append(h('span', { class: 'br-ph', 'aria-hidden': 'true', html: PIN }));
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); load(); } }, { rootMargin: '250px' });
  io.observe(box);
  return box;
}

/** Address, hours, phone numbers and buttons. */
function details(cfg, b, sec) {
  const row = (label, ...kids) => h('div', { class: 'br-row' }, h('dt', { text: label }), h('dd', {}, ...kids));
  const link = (href, words) => (href ? h('a', { href, dir: 'ltr', text: words }) : h('span', { dir: 'ltr', text: words }));
  const dl = h('dl', { class: 'br-facts' });
  if (P(b.address)) dl.append(row(ui('Address'), richText('div', {}, P(b.address))));
  if (P(b.hours) && sec.showHours !== false) dl.append(row(ui('Working hours'), richText('div', {}, P(b.hours))));
  const tels = [b.phone, b.phone2].map(P).filter(Boolean); if (tels.length) dl.append(row(ui('Phone'), ...tels.map((t) => link(telHref(t), t))));
  if (P(b.email)) dl.append(row(ui('Email'), link(mailHref(b.email), P(b.email))));
  const btns = h('div', { class: 'br-btns' });
  const add = (href, html, out) => { if (href) btns.append(h('a', { class: 'more br-btn', href, html, ...(out ? { target: '_blank', rel: 'noopener' } : {}) })); };
  if (!sec.hideButtons) {
    if (sec.showDirections !== false) add(directionsHref(b), esc(P(sec.directionsText) || ui('Directions')), true);
    if (sec.showCall !== false) add(telHref(b.phone), esc(ui('Call')));
    if (sec.showWhatsapp !== false) add(waHref(b.whatsapp), waIcon(cfg, { type: 'whatsapp' }) + esc(ui('WhatsApp')), true);
  }
  return [dl.childElementCount ? dl : null, btns.childElementCount ? btns : null];
}
const kindOf = (b) => (P(b.what) ? h('span', { class: 'br-kind', text: P(b.what) }) : null);
const photo = (cfg, b, sec) => (sec.showPics !== false && b.media ? h('div', { class: 'br-pic' }, mediaBox(cfg, b.media, { ratio: 16 / 9, res: 900 })) : null);

function cards(cfg, sec, list) {
  return h('div', { class: 'br-grid', 'data-n': String(Math.min(list.length, 3)) }, ...list.map((b) => h('article', { class: 'br-card', 'data-rv': '' },
    photo(cfg, b, sec), h('div', { class: 'br-in' }, kindOf(b), P(b.title) ? h('h3', { class: 'br-name', text: P(b.title) }) : null, ...details(cfg, b, sec)),
    sec.showMap === false ? null : mapBox(b, sec))));
}

function listAndMap(cfg, sec, list) {
  const uid = 'br' + (++N), side = h('div', { class: 'br-side' }), acc = h('div', { class: 'br-list' });
  const phone = typeof matchMedia === 'function' ? matchMedia('(max-width:899px)') : null;
  let open = 0;
  const rows = list.map((b, i) => {
    const btn = h('button', { type: 'button', class: 'br-pick', id: uid + 'b' + i, 'aria-controls': uid + 'p' + i, onclick: () => { if (i !== open) pick(i); } }, h('span', { class: 'br-name', text: P(b.title) || P(b.address) }), kindOf(b));
    const pane = h('div', { class: 'br-pane', id: uid + 'p' + i, role: 'region', 'aria-labelledby': uid + 'b' + i }, photo(cfg, b, sec), ...details(cfg, b, sec), h('div', { class: 'br-slot' }));
    acc.append(h('div', { class: 'br-item' }, h('h3', {}, btn), pane));
    return { btn, pane, slot: pane.querySelector('.br-slot') };
  });
  const drawMap = () => { side.textContent = ''; rows.forEach((r) => { r.slot.textContent = ''; });
    const m = mapBox(list[open], sec); if (m) (phone && phone.matches ? rows[open].slot : side).append(m); };
  const pick = (i) => { open = i; rows.forEach((r, j) => { r.btn.setAttribute('aria-expanded', String(j === i)); r.pane.hidden = j !== i; r.btn.parentElement.parentElement.classList.toggle('on', j === i); }); drawMap(); };
  pick(0);
  if (phone && phone.addEventListener) { const on = () => { if (acc.isConnected) drawMap(); else phone.removeEventListener('change', on); }; phone.addEventListener('change', on); }
  return h('div', { class: 'br-split', 'data-rv': '' }, acc, side);
}

export function branchesSection(cfg, sec, { preview = false } = {}) {
  const list = shownBranches(cfg, sec);
  if (!list.length && !preview) return h('section', { class: 'sec branches-sec', hidden: true });
  const w = h('div', { class: 'wrap br-wrap' });
  const head = h('div', { class: 'txt br-head', 'data-rv': '' }), eb = eyebrowEl('', sec.eyebrow); if (eb) head.append(eb);
  if (P(sec.title)) head.append(h('h2', { class: 'h2', html: emphasize(esc(P(sec.title))) }));
  if (P(sec.text)) head.append(richText('p', { class: 'lede' }, P(sec.text)));
  if (head.childElementCount) w.append(head);
  if (list.length) w.append(sec.layout === 'map' && sec.showMap !== false ? listAndMap(cfg, sec, list) : cards(cfg, sec, list));
  else w.append(h('p', { class: 'lede', text: 'No branches yet. Add them in Pages and content → Site basics → Branches. Visitors don’t see this section until then.' }));
  return h('section', { class: 'sec branches-sec' }, w);
}
