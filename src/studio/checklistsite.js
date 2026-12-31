/* ================= SITE: CHECKLIST TO AN ENQUIRY (checklist.js) ================= */
import './checklist.css';
import { gsap } from 'gsap';
import { h, ui, plain, esc, eyebrowEl, emphasize, richText, mediaBox, iconSvg, reduce, ARROW_SVG } from './core';
import { checkRows, checkNote, briefPick } from './checklist';
import { askAbout, askTarget } from './asksite';
import { waIcon } from './waicon';
import { puzzleBoard } from './puzzlesite';

const P = (v) => plain(v == null ? '' : v);
let seq = 0;
export function checklistSection(cfg, sec, page) {
  const rows = checkRows(cfg, sec, (page && page.category) || ''), key = 'dorma.check.' + sec.id, id = 'ckl' + ++seq;
  const picked = new Set(rows.filter((r) => r.on).map((r) => r.key)); let note = '', review = false;
  try { const v = JSON.parse(sessionStorage.getItem(key) || 'null'); if (Array.isArray(v)) { picked.clear(); v.forEach((k) => picked.add(k)); } } catch { /* nothing kept */ }
  const chosen = () => rows.filter((r) => picked.has(r.key)), keep = () => { try { sessionStorage.setItem(key, JSON.stringify([...picked])); } catch { /* storage blocked */ } };
  const head = h('div', { class: 'ck-head' }), eb = eyebrowEl('', sec.eyebrow); if (eb) head.append(eb);
  if (P(sec.title)) head.append(h('h2', { class: 'h2', html: emphasize(esc(P(sec.title))) })); if (P(sec.text)) head.append(richText('p', { class: 'lede' }, P(sec.text)));
  const puzzle = sec.look === 'puzzle', body = h('div', { class: 'ck-body' }), pic = sec.media && !puzzle ? mediaBox(cfg, sec.media, { ratio: 1, res: 1400 }) : null;
  const icon = (r) => { const svg = r.icon && sec.showIcons !== false ? iconSvg(cfg, r.icon) : ''; return svg ? h('span', { class: 'ck-ic', html: svg, 'aria-hidden': 'true' }) : null; };
  const main = (label, on, cls = '') => h('button', { type: 'button', class: 'btn-main ck-go' + cls, html: label, onclick: on });
  const say = h('p', { class: 'ck-say', role: 'status' });
  const draw = (move) => {
    say.textContent = ''; body.classList.toggle('ck-rev', review);
    if (!review) {
      const list = puzzle ? puzzleBoard(rows, sec, { id, icon, label: P(sec.title) || ui('Services'), picked: (k) => picked.has(k), change: (k, on) => { if (on) picked.add(k); else picked.delete(k); say.textContent = ''; keep(); } }) : h('div', { class: 'ck-list', role: 'group', 'aria-label': P(sec.title) || ui('Services') }, rows.map((r, i) => { const box = h('input', { type: 'checkbox', id: `${id}-${i}` }); box.checked = picked.has(r.key);
        const row = h('label', { class: 'ck-row' + (box.checked ? ' on' : ''), for: `${id}-${i}` }, box, h('span', { class: 'ck-box', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24"><path pathLength="1" d="M5 12.5l4.5 4.5L19 7.5"/></svg>' }), h('span', { class: 'ck-t' }, h('b', { text: r.title }), sec.showText !== false && r.text ? h('small', { text: r.text }) : null), icon(r));
        box.addEventListener('change', () => { if (box.checked) picked.add(r.key); else picked.delete(r.key); row.classList.toggle('on', box.checked); say.textContent = ''; keep(); }); return row; }));
      body.replaceChildren(list, say, main(esc(P(sec.reviewLabel) || ui('Review your choices')) + ARROW_SVG, () => { if (!chosen().length) { say.textContent = ui('Please pick at least one.'); return; } review = true; draw(true); }));
    } else {
      const to = askTarget(sec.action, sec.briefHere !== false), text = h('textarea', { rows: '3', id: id + '-n' }); text.value = note; text.addEventListener('input', () => { note = text.value; });
      const title = h('h3', { class: 'h3', tabindex: '-1', text: ui('Your choices') });
      const send = () => { const list = chosen(), a = sec.action || {}; if (!list.length) { review = false; draw(true); return; }
        if (to === 'here' || a.type === 'page' || a.type === 'modal') { const b = briefPick(list, note); askAbout(cfg, { action: a, briefHere: sec.briefHere !== false, note: b.notes, services: b.services }); }
        else askAbout(cfg, { action: a, note: checkNote(list, { title: P(sec.title), note, oneLine: a.type === 'email' }) }); };
      body.replaceChildren(title, h('ul', { class: 'ck-sum' }, chosen().map((r) => h('li', {}, icon(r), h('b', { text: r.title }), h('button', { type: 'button', class: 'ck-x', 'aria-label': ui('Remove') + ': ' + r.title, text: '×', onclick: () => { picked.delete(r.key); keep(); if (!picked.size) review = false; draw(true); } })))),
        ...(sec.askNote !== false ? [h('label', { class: 'ck-note', for: id + '-n' }, h('span', { text: ui('Anything else we should know?') }), text)] : []), say,
        h('div', { class: 'ck-acts' }, h('button', { type: 'button', class: 'ck-back', text: ui('Back'), onclick: () => { review = false; draw(true); } }),
          to ? main((to === 'action' ? waIcon(cfg, sec.action) : '') + esc(P(sec.sendLabel) || ui(to === 'here' ? 'Continue to your details' : sec.action.type === 'whatsapp' ? 'Send on WhatsApp' : 'Send request')) + ARROW_SVG, send) : null));
      if (move) title.focus({ preventScroll: true });
    }
    if (move && !reduce) gsap.fromTo([...body.children], { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .4, stagger: .05, ease: 'power3.out', clearProps: 'transform' });
  };
  draw(false);
  const root = h('section', { class: 'sec ck-sec' + (puzzle ? ' ck-pz' : pic ? '' : ' ck-none') + (sec.side === 'end' ? ' ck-end' : '') }, h('div', { class: 'wrap' }, h('div', { class: 'ck-in' }, pic ? h('div', { class: 'ck-pic', 'data-rv': '' }, pic) : null, h('div', { class: 'ck-side', 'data-rv': '' }, head, body))));
  if (!rows.length && !P(sec.title)) root.hidden = true; return root;
}
