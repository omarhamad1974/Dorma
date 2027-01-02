// @ts-nocheck
/* The box at the top of Pages and content → Import from a file: choose, drop or paste any text file the studio knows.
   It says what each file is (anyfile.js) and opens the reader of that kind, which shows what will change before anything does. */
import './anyfile.css';
import { h } from './core';
import { Store } from './store';
import { openPanel, toast } from './admin';
import { openAround } from './reveal';
import { KINDS, handFile, kindLabel, kindTab, recognise, takeFile } from './anyfile';

const A = { list: [], paste: false }; // kept while the studio is open, so the rest of several files waits here
const btn = (text, onclick, cls = 'btn sm', o = {}) => h('button', { type: 'button', class: cls, text, onclick, ...o });
const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
let N = 0;

/** may(kind) = this person and this site can use it. here(type, text, name) shows the import box of the panel itself. */
export function anyFileBox({ may, here }) {
  const out = h('div', { class: 'af-list', 'aria-live': 'polite' }), kinds = KINDS.filter(([id]) => may(id));
  const add = (name, text) => { const r = recognise(text, Store.draft, today()); A.list.unshift({ key: ++N, name, raw: text, ...r, kind: r.kind, done: false }); };
  const take = async (files) => {
    for (const f of [...files]) {
      if (f.size > 4e6 || !/\.(md|markdown|txt|json)$/i.test(f.name) && !/^text\/|json/.test(f.type)) { A.list.unshift({ key: ++N, name: f.name, raw: '', kind: '', fixed: true, error: f.size > 4e6 ? 'Too big for a text file. Up to 4 MB can be read.' : 'Only text files (.md, .txt) and website plans (.json) go here. Pictures and videos go in the Library.' }); continue; }
      try { add(f.name, await f.text()); } catch { A.list.unshift({ key: ++N, name: f.name, raw: '', kind: '', fixed: true, error: 'The file could not be read. If it is in Google Drive or a chat, save it on this device first.' }); }
    }
    draw();
  };
  const open = (x) => {
    x.done = true; const text = x.text || x.raw;
    if (!kindTab(x.kind)) { draw(); here(x.kind, text, x.name); return; }
    handFile(x.kind, text, x.name); void goTo(x.kind);
  };
  const row = (x) => {
    const ok = x.kind && may(x.kind), which = x.fixed ? null : h('select', { 'aria-label': 'What ' + x.name + ' is' }, x.kind ? null : h('option', { value: '', text: 'Say what it is…' }), ...kinds.map(([id, l]) => h('option', { value: id, text: l, selected: x.kind === id || null })));
    if (which) which.addEventListener('change', () => { x.kind = which.value; x.say = ''; x.text = ''; x.error = ''; x.done = false; draw(); });
    return h('div', { class: 'af-row' + (x.done ? ' done' : '') }, h('div', { class: 'af-what' }, h('b', { dir: 'auto', text: x.name }),
      h('span', { class: x.error ? 'imp-warn' : 'af-say', text: x.error || (x.kind && !ok ? kindLabel(x.kind) + ': this isn’t available on this site or for your role.' : kindLabel(x.kind) + (x.say ? ' · ' + x.say : '')) + (x.done ? ' · opened' : '') })),
    h('div', { class: 'af-do' }, which, ok ? btn(x.done ? 'Open again' : 'See what changes', () => open(x), 'btn sm primary') : null, btn('Remove', () => { A.list = A.list.filter((y) => y !== x); draw(); }, 'btn sm', { 'aria-label': 'Remove ' + x.name + ' from this list' })));
  };
  const draw = () => out.replaceChildren(...A.list.map(row));
  const pick = h('input', { type: 'file', multiple: true, accept: '.md,.markdown,.txt,.json,text/markdown,text/plain,application/json', hidden: true, 'aria-label': 'Choose files' });
  pick.addEventListener('change', async () => { const fs = [...pick.files]; await take(fs); pick.value = ''; });
  const area = h('textarea', { rows: 5, dir: 'auto', 'aria-label': 'Paste the text', placeholder: 'Paste the whole text here' });
  const paste = h('div', { class: 'af-paste', hidden: !A.paste }, area, btn('Read it', () => { if (!area.value.trim()) { toast('Paste the text first.'); return; } add('Pasted text', area.value); area.value = ''; draw(); }));
  const box = h('div', { class: 'af-box' }, h('p', { class: 'adm-intro', style: 'margin:0', text: 'Bring any text file here: articles, pages, a fact sheet, service facts, short sentences, content plan answers, a website plan and more. The studio says what it is and shows what will change before anything does.' }),
    h('div', { class: 'af-drop' }, btn('Choose files', () => pick.click(), 'btn primary'), btn('Paste text', (e) => { A.paste = !A.paste; paste.hidden = !A.paste; e.currentTarget.setAttribute('aria-expanded', String(A.paste)); if (A.paste) area.focus(); }, 'btn', { 'aria-expanded': String(A.paste) }), h('span', { class: 'af-or', text: 'or drop them here' }), pick), paste, out);
  const over = (on) => (e) => { if (!e.dataTransfer || ![...e.dataTransfer.types].includes('Files')) return; e.preventDefault(); box.classList.toggle('over', on); };
  box.addEventListener('dragover', over(true)); box.addEventListener('dragleave', over(false));
  box.addEventListener('drop', (e) => { if (!e.dataTransfer || !e.dataTransfer.files.length) return; e.preventDefault(); box.classList.remove('over'); void take(e.dataTransfer.files); });
  draw(); return box;
}

/** Opens the tab that reads this kind; the tab picks the file up itself (fileHere, or takeFile). */
async function goTo(kind) {
  if (kind === 'plan') { const [m, p] = await Promise.all([import('./sitemakerpanel'), import('./siteplanpanel')]), w = takeFile('plan'); p.givePlan(w.text, w.name); m.startPlan(); }
  openPanel(kindTab(kind));
}

/** For a card that reads files: when one is waiting for it, show what it changes and go there. */
export function fileHere(kind, card, preview, w = takeFile(kind)) {
  if (!w) return; preview(w.text, w.name);
  setTimeout(() => goSee([...card.querySelectorAll('.sr-preview,.pc-read,.rf-many')].find((x) => x.childNodes.length) || card.lastElementChild), 120);
}
/** Opens the folds around a part and brings it under the bars at the top. */
export function goSee(el) { if (!el || !el.isConnected) return; openAround(el); el.style.scrollMarginTop = '220px'; el.scrollIntoView({ block: 'start' }); }
