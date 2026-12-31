/* ================= DA VINCI · THUMBS UP, THUMBS DOWN =================
   The two thumbs under every design in the Da Vinci picker (designpicker.js), and the card "What you don't like" on
   Design → Da Vinci. Up keeps the design as a template (davincikeep.js), down keeps it and anything like it away from now
   on (taste.js). Both are part of the draft, so Undo works, and pressing a thumb again takes it back. */
import './tasteui.css';
import { h, uid } from './core';
import { Store } from './store';
import { touch, toast, card } from './admin';
import { askConfirm } from './confirmdlg';
import { KIND_WORDS, partsOf, choicesOf, dislikes, dislike, undislike, pointAt, neverPart, patterns } from './taste';
import { keepLiked, removeLiked, allKept } from './davincikeep';

const THUMB = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11v9H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1zM7 11l4-8a2.4 2.4 0 0 1 2.4 2.4V9h5.3a2 2 0 0 1 2 2.3l-1.2 7A2 2 0 0 1 17.5 20H7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>';
/** Which dislike or template a design shown in this visit became. */
const NO = new WeakMap(), YES = new WeakMap();
const noOf = (o) => dislikes(Store.draft).find((x) => x.id === NO.get(o)) || null;
const yesOf = (o) => allKept(Store.draft).find((x) => x.id === YES.get(o)) || null;

/** Chips to point at what was wrong: all of it, or one or more ingredients. */
function reasons(e, redraw) {
  const list = choicesOf(e.parts), chip = (on, text, press) => h('button', { type: 'button', class: 'chip b' + (on ? ' on' : ''), 'aria-pressed': String(on), text, onclick: press });
  if (!list.length) return null;
  return h('div', { class: 'tst-why', role: 'group', 'aria-label': 'What put you off?' }, chip(!e.never.length, 'The whole idea', () => { e.never.forEach((p) => pointAt(Store.draft, e.id, p, false)); touch(); redraw(); }),
    ...list.map((c) => chip(e.never.includes(c.p), c.words, () => { pointAt(Store.draft, e.id, c.p, !e.never.includes(c.p)); touch(); redraw(); })));
}
/**
 * The thumbs for the picker. item(i) → { of (the design itself), kind, name, parts, keep (what keepLiked takes) } or null.
 * onChange: after every press.
 */
export function rating(item, onChange = () => {}) {
  return (i) => {
    const it = item(i); if (!it) return null; const D = () => Store.draft;
    const up = h('button', { type: 'button', class: 'tst-b up', html: THUMB, 'aria-label': 'I like it: keep it as a template', title: 'I like it: keep it as a template' }), down = h('button', { type: 'button', class: 'tst-b down', html: THUMB, 'aria-label': 'I don’t like it: nothing like this again', title: 'I don’t like it: nothing like this again' });
    const note = h('div', { class: 'tst-note', role: 'status' });
    const draw = () => {
      const no = noOf(it.of), yes = yesOf(it.of); up.setAttribute('aria-pressed', String(!!yes)); down.setAttribute('aria-pressed', String(!!no)); note.hidden = !no && !yes;
      note.replaceChildren(...(no ? [h('p', {}, h('b', { text: 'Nothing like this again.' }), ' What put you off?'), reasons(no, () => { draw(); onChange(); })] : yes ? [h('p', {}, h('b', { text: 'Kept as “' + yes.name + '”.' }), ' Find it in ' + (YES_WHERE.get(it.of) || 'your templates') + '.')] : []).filter(Boolean));
    };
    const done = () => { touch(); draw(); onChange(); };
    up.addEventListener('click', () => {
      const had = yesOf(it.of); if (had) { removeLiked(D(), had.id); YES.delete(it.of); done(); return; }
      const no = noOf(it.of); if (no) { undislike(D(), no.id); NO.delete(it.of); }
      const r = keepLiked(D(), { name: it.name, say: it.say || '', by: it.by, ...it.keep }, uid); if (!r) { toast('This one could not be kept.'); return; }
      YES.set(it.of, r.id); YES_WHERE.set(it.of, r.where); done();
    });
    down.addEventListener('click', () => {
      const had = noOf(it.of); if (had) { undislike(D(), had.id); NO.delete(it.of); done(); return; }
      const yes = yesOf(it.of); if (yes) { removeLiked(D(), yes.id); YES.delete(it.of); }
      const e = dislike(D(), it, uid); if (e) NO.set(it.of, e.id); done();
    });
    draw(); return { buttons: h('span', { class: 'tst', role: 'group', 'aria-label': 'Do you like it?' }, up, down), note };
  };
}
const YES_WHERE = new WeakMap();

/* ---------- the list ---------- */
let ALL = false;
/** Design → Da Vinci: everything with a thumbs down, newest first, each with its reasons and a way back. */
export function dislikesCard(redraw) {
  const D = Store.draft, L = dislikes(D).reverse(), title = 'What you don’t like';
  if (!L.length) return card(title, h('p', { class: 'hint', style: 'margin:0', text: 'Press the thumbs down under a design and nothing like it is offered again, here and on your pages. Everything you press shows here, and you can take it back.' }));
  const back = (e) => { undislike(D, e.id); touch(); redraw(); toast('Da Vinci may offer it again.'); };
  const liked = allKept(D).map((e) => (e.spec || e.style || e.mix ? partsOf(e) : [])), often = patterns(D, liked);
  const row = (e) => h('li', { class: 'tst-row' }, h('div', { class: 'tst-h' }, h('span', {}, h('b', { text: e.name }), h('small', { class: 'hint', text: KIND_WORDS[e.kind] + (e.kind === 'any' ? ': never offered' : '') })), h('button', { type: 'button', class: 'btn sm', text: 'Allow again', 'aria-label': 'Allow “' + e.name + '” again', onclick: () => back(e) })), e.kind === 'any' ? null : reasons(e, redraw));
  return card(title, h('p', { class: 'hint', style: 'margin:0', text: 'Nothing like these is offered. “The whole idea” keeps away designs built the same way. Press a word to keep away only that, in every kind of design.' }),
    often.length ? h('div', { class: 'tst-often' }, ...often.map((x) => h('p', {}, h('span', { text: 'You turned down ' + x.n + ' designs with ' + x.words + '. ' }), h('button', { type: 'button', class: 'btn sm', text: 'Never offer it', onclick: () => { neverPart(D, x.p, uid); touch(); redraw(); toast('Never again: ' + x.words + '.'); } })))) : null,
    h('ul', { class: 'tst-list' }, ...(ALL ? L : L.slice(0, 6)).map(row)),
    h('div', { class: 'row' }, L.length > 6 ? h('button', { type: 'button', class: 'btn sm', text: ALL ? 'Show fewer' : 'Show all ' + L.length, onclick: () => { ALL = !ALL; redraw(); } }) : null,
      h('button', { type: 'button', class: 'btn sm ghost', text: 'Forget them all', onclick: () => askConfirm({ msg: 'Forget all ' + L.length + ' dislikes? Da Vinci may offer designs like them again.', yes: () => { L.forEach((e) => undislike(D, e.id)); touch(); redraw(); toast('Forgotten. Undo brings them back.'); } }) })));
}
