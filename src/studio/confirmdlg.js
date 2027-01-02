/* ================= STUDIO › "DELETE OR KEEP?" AS A POP-UP =================
   Every studio question before deleting, removing or replacing something shows here: a small window in the
   middle of the screen, over everything (Live preview and Edit on page included), so it is seen straight away
   without scrolling. Keep is the safe choice: Esc, a tap outside the window and the Keep button all keep.
   Only one question shows at a time; a new one replaces the old (which keeps). */
import { h } from './core';

let OPEN = null;
const DANGER = /^(remove|delete|discard|move and remove|clear|reset|replace|حذف)/i;

/**
 * Ask before a change that can't easily be taken back.
 * @param {object} o
 * @param {string} o.msg       the question, in plain words (may hold Arabic names: each line follows its own direction)
 * @param {Function} o.yes      runs when the person confirms; return false to keep the window open (e.g. a choice is missing)
 * @param {string} [o.yesLabel="Remove"]
 * @param {string} [o.noLabel="Keep"]
 * @param {Node|Node[]} [o.extra] more controls shown under the question (e.g. "Move its items to …")
 * @param {Function} [o.no]     runs when the person keeps
 * @param {string} [o.title]     a heading of its own (e.g. "Make from this"), with titleAr, instead of "Are you sure?"
 * @returns {Function} close (as Keep)
 */
export function askConfirm({ msg, yes, yesLabel = 'Remove', noLabel = 'Keep', extra = null, no = null, title = '', titleAr = '' }) {
  if (OPEN) OPEN(false);
  const back = document.activeElement;
  const danger = DANGER.test(yesLabel);
  const id = 'cdlg-' + Math.random().toString(36).slice(2, 8);
  let done = false;
  const close = (ok) => {
    if (done) return; done = true; OPEN = null;
    document.removeEventListener('keydown', onKey, true);
    scrim.remove();
    if (back && back.isConnected && back.focus) try { back.focus({ preventScroll: true }); } catch (e) { /* gone */ }
    if (!ok && no) no();
  };
  const onKey = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(false); return; }
    if (e.key === 'Tab') { // keep the keyboard inside the window
      const f = [...box.querySelectorAll('button,select,input,textarea,[tabindex]:not([tabindex="-1"])')].filter((x) => !x.disabled);
      if (!f.length) return; const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  };
  const yesBtn = h('button', { type: 'button', class: 'btn ' + (danger ? 'danger' : 'primary'), text: yesLabel,
    onclick: async () => { if (done) return; let r; try { r = yes && yes(); } catch (e) { console.error(e); } if (r === false) return; close(true); if (r && r.then) r.catch((e) => console.error(e)); } });
  const noBtn = h('button', { type: 'button', class: 'btn', text: noLabel, onclick: () => close(false) });
  const lines = String(msg || '').split('\n').filter(Boolean);
  const box = h('div', { class: 'cdlg', dir: 'ltr', lang: 'en', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': id + '-t', 'aria-describedby': id + '-m' },
    h('div', { class: 'cdlg-head' },
      h('span', { class: 'cdlg-ic' + (danger ? ' danger' : ''), 'aria-hidden': 'true', text: danger ? '!' : title ? '+' : '?' }),
      h('div', { class: 'cdlg-t', id: id + '-t' }, h('b', { text: title || (danger ? 'Delete or keep?' : 'Are you sure?') }), title && !titleAr ? null : h('span', { class: 'cdlg-ar', lang: 'ar', dir: 'rtl', text: title ? titleAr : danger ? 'حذف أم إبقاء؟' : 'هل أنت متأكد؟' }))),
    h('div', { class: 'cdlg-m', id: id + '-m' }, ...lines.map((l) => h('p', { dir: 'auto', text: l }))),
    extra ? h('div', { class: 'cdlg-x' }, ...[].concat(extra)) : null,
    h('div', { class: 'cdlg-b' }, noBtn, yesBtn));
  const scrim = h('div', { class: 'cdlg-scrim', onclick: (e) => { if (e.target === scrim) close(false); } }, box);
  (document.querySelector('.adm') || document.body).append(scrim);
  document.addEventListener('keydown', onKey, true);
  const first = extra && box.querySelector('.cdlg-x select,.cdlg-x input');
  (first || noBtn).focus({ preventScroll: true });
  OPEN = close;
  return () => close(false);
}

/** Is a "delete or keep?" window showing now? */
export const confirmOpen = () => !!OPEN;

/** The same question for `if (await confirmed({ msg, yesLabel }))`: true on Yes, false on Keep.
    (`await askConfirm(…)` does NOT wait: it returns the close function at once.) */
export const confirmed = (o) => new Promise((ok) => { askConfirm({ ...o, yes: () => { ok(true); }, no: () => ok(false) }); });
