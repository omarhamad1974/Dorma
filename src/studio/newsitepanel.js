/* ================= SITE CARE › OTHER SITES: A SITE FROM A FILE, AND WHAT A NEW SITE TAKES FROM DORMA X =================
   Rules in newsite.js. Everything made here is a draft; nothing is published and no other site changes. */
import './fromsystem.css';
import { h, plain } from './core';
import { SysLib, loadSystem, readSite } from './store';
import { buildBackup, backupFileName } from './backup';
import { offers, tick } from './fromsystem';
import { joinSystem, readSheet, readSiteFile } from './newsite';
import { card, toast } from './admin';

const many = (n, one) => n + ' ' + one + (n === 1 ? '' : 's');
const filePick = (label, accept, several, take) => { const i = h('input', { type: 'file', accept, hidden: true, multiple: several || null, 'aria-label': label });
  i.addEventListener('change', async () => { const list = [...(i.files || [])]; i.value = ''; if (list.length) await take(list); });
  return [h('button', { class: 'btn sm', type: 'button', text: label, onclick: () => i.click() }), i]; };

/** Saves a site's file on this device. The New site from a file card brings it back as a new site. */
export async function downloadSite(s) {
  const r = await readSite(s.id); if (!r) { toast("Couldn't read the site. Check the connection."); return false; }
  const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(buildBackup({ draft: r.draft, live: r.live, brand: s.name }))], { type: 'application/json' })), download: backupFileName(s.name) });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); toast('A copy of "' + s.name + '" is saved on this device. Pictures stay in the Library.'); return true;
}

const F = { list: [], busy: false };
/** save(id, name, kind, kit, cfg) → error text or null. */
export function fromFileCard({ taken, save, done, studioUrl }) {
  const box = h('div', { style: 'display:grid;gap:12px' });
  const draw = () => {
    const ready = F.list.filter((x) => x.ok && !x.made);
    box.replaceChildren(h('p', { class: 'adm-intro', text: 'Bring in a whole website from its file: one that was prepared for you, or one you saved with Download a copy. Each file becomes a new site, as a draft. If it has the same services as Dorma X, they follow Dorma X from then on.' }),
      h('div', { class: 'row' }, ...filePick('Choose files (.json)', '.json,application/json', true, async (files) => { const used = taken(); F.list = [];
        for (const f of files) { const r = readSiteFile(await f.text(), [...used, ...F.list.map((x) => x.id).filter(Boolean)]); F.list.push({ file: f.name, ...r }); } draw(); })),
      ...F.list.map((x) => h('div', { class: 'sk-site' }, h('div', { class: 'sk-site-t' }, h('b', { dir: 'auto', text: x.ok ? x.name : x.file }), h('span', { class: 'mono', role: 'status', text: x.error || (x.made ? 'Made as a draft · ' : '') + [many(x.pages, 'page'), many(x.files, 'file'), x.id].join(' · ') })),
        x.made ? h('div', { class: 'sk-site-a' }, h('a', { class: 'btn sm primary', href: studioUrl(x.id), text: 'Open its studio' })) : null)),
      ...(ready.length ? [h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', disabled: F.busy || null, text: F.busy ? 'Making…' : ready.length === 1 ? 'Make this site' : 'Make these ' + ready.length + ' sites', onclick: async () => {
        F.busy = true; draw(); const sys = await loadSystem(true);
        for (const x of ready) { let err = ''; try { joinSystem(x.cfg, sys); err = (await save(x.id, x.name, 'saved', 'file', x.cfg)) || ''; } catch (e) { err = (e && e.message) || "Couldn't make the site."; } if (err) { x.error = err; x.ok = false; } else { x.made = true; x.cfg = null; } draw(); }
        F.busy = false; await done(); } }), h('button', { class: 'btn', type: 'button', text: 'Cancel', disabled: F.busy || null, onclick: () => { F.list = []; draw(); } }))] : []));
  };
  draw(); return card('New site from a file', box);
}

/** New site › Brand: the company's fact sheet from a file. */
export function sheetChoice(W, redraw) {
  return h('div', { class: 'field wide' }, h('label', { text: 'Company fact sheet (optional)' }), h('div', { class: 'row' }, ...filePick(W.sheet ? 'Choose another file' : 'Bring in a file (.md)', '.md,.markdown,.txt,text/markdown,text/plain', false, async ([f]) => {
    const r = readSheet(await f.text()); if (!r) { toast('Nothing known in ' + f.name + '. Keep the headings of the sheet.'); return; } W.sheet = { ...r, name: f.name }; redraw(); }),
  W.sheet ? h('button', { class: 'btn sm', type: 'button', text: 'Without it', onclick: () => { W.sheet = null; redraw(); } }) : null),
  h('p', { class: 'hint', role: 'status', text: W.sheet ? W.sheet.name + ': ' + many(W.sheet.count, 'part') + ' filled in.' : 'The same file as in Site basics. The AI then writes as this company from the first text.' }));
}

/** New site › Services: what the new site takes from Dorma X. */
export function systemChoice(W) {
  W.sys = W.sys || { set: new Set(), words: true, writer: true };
  const box = h('div', { class: 'fx' }), T = W.sys;
  const draw = () => { const sys = SysLib.src;
    if (!sys) { box.replaceChildren(h('p', { class: 'hint', role: 'status', text: SysLib.at ? SysLib.error || 'Dorma X is not set up yet. You can go on without it.' : 'Reading Dorma X…' })); return; }
    const all = offers(sys, {}), tree = h('ul', { class: 'fx-tree' }), sum = h('p', { class: 'hint', role: 'status' });
    const say = () => { const on = all.filter((o) => T.set.has(o.id)); sum.textContent = on.length ? many(on.filter((o) => o.service).length, 'service') + ' and ' + many(on.reduce((n, o) => n + o.files, 0), 'file') + ' ticked.' : 'Nothing ticked: the site starts with words to replace.'; };
    const boxes = new Map(), row = (o) => { const i = h('input', { type: 'checkbox' }); i.checked = T.set.has(o.id); boxes.set(o.id, i);
      i.addEventListener('change', () => { T.set = tick(sys, T.set, o.id, i.checked); boxes.forEach((b, id) => { b.checked = T.set.has(id); }); say(); });
      return h('li', { style: '--d:' + o.depth, class: o.depth ? '' : 'top' }, h('label', {}, i, h('span', { dir: 'auto', text: plain(o.label) || o.id }), h('small', { text: [o.lines ? many(o.lines, 'sentence') : '', o.files ? many(o.files, 'file') : ''].filter(Boolean).join(' · ') }))); };
    const opt = (k, text) => { const i = h('input', { type: 'checkbox' }); i.checked = T[k]; i.addEventListener('change', () => { T[k] = i.checked; }); return h('label', { class: 'fx-opt' }, i, h('span', { text })); };
    const part = (t, l) => (l.length ? [h('li', { class: 'fx-h' }, h('b', { text: t })), ...l.map(row)] : []); tree.append(...part('Services', all.filter((o) => o.service)), ...part('Library folders', all.filter((o) => !o.service)));
    say(); box.replaceChildren(h('p', { class: 'adm-intro', text: 'Tick what this company offers. The site starts with these services, their texts, sentences and pictures, and the lists of services on its pages show them. Files are not copied.' }), tree, sum, opt('words', 'With the approved wording'), opt('writer', 'With the way the AI writes')); };
  draw(); void loadSystem(true).then(() => { if (!T.drawn || box.isConnected) { T.drawn = true; draw(); } }); return box;
}
