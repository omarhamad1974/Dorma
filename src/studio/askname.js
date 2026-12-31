/* ================= STUDIO › GIVE IT A NAME =================
   The small window before something new is made: a page, section, pop-up, carousel, flow or saved section. The box starts with
   a suggestion, so one tap is enough; a name that says nothing ("New page", "test") is refused with the reason
   (rules: names.js). A section also offers "Try it on the Test page". */
import { h } from './core';
import { askConfirm } from './confirmdlg';
import { nameIssue, uniqueName } from './names';
import './askname.css';

const AR = { page: 'سمِّ الصفحة', section: 'سمِّ القسم', 'pop-up': 'سمِّ النافذة', carousel: 'سمِّ الشرائح', flow: 'سمِّ الخطوات', 'saved section': 'سمِّ القسم المحفوظ' };
/**
 * Asks for a real name.
 * @param {{ what: string, suggest?: string, taken?: any[], note?: string, yesLabel?: string, onTry?: ((name: string) => void) | null, yes: (name: string) => void }} o
 *   what: "page", "section", "pop-up"…; taken: names already used (the suggestion gets a number); onTry adds "Try it on the Test page".
 */
export function askName({ what, suggest = '', taken = [], note = '', yesLabel = '', onTry = null, yes }) {
  const box = h('input', { type: 'text', dir: 'auto', maxlength: 80, value: suggest && !nameIssue(suggest) ? uniqueName(suggest, taken) : '', placeholder: 'e.g. Digital Printing: photos', 'aria-label': 'Name of the ' + what });
  const why = h('p', { class: 'an-why', role: 'alert', hidden: true });
  const check = () => { const bad = nameIssue(box.value); why.textContent = bad; why.hidden = !bad; box.classList.toggle('bad', !!bad); if (bad) box.focus(); return !bad; };
  const go = (fn) => { if (!check()) return false; const name = box.value.trim(); fn(name); return true; };
  box.addEventListener('input', () => { if (!why.hidden) check(); });
  let close = () => {};
  box.addEventListener('keydown', (e) => { if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); if (check()) { const name = box.value.trim(); close(); yes(name); } });
  close = askConfirm({ title: 'Name this ' + what, titleAr: AR[what] || 'اختر اسمًا', msg: note || 'So you can find it later in the lists.', yesLabel: yesLabel || 'Make it', noLabel: 'Cancel',
    extra: [h('div', { class: 'an-box' }, box, why), onTry ? h('button', { type: 'button', class: 'btn sm an-try', text: 'Try it on the Test page first', title: 'Opens it full screen on a page only you see', onclick: () => { if (!check()) return; const name = box.value.trim(); close(); onTry(name); } }) : null].filter(Boolean),
    yes: () => go((n) => setTimeout(() => yes(n), 0)) });
  if (!matchMedia('(pointer:coarse)').matches) box.select();
}
