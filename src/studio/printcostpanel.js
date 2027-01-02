/* ================= STUDIO › CLIENTS AND MESSAGES › PRINT PRICE CALCULATOR =================
   Two views: Price a job (what it costs, line by line, and what to charge) and Your costs (the lists, the margin and the
   file to fill in). Costs save on their own in print_costs and never reach the site settings. Model: printcost.js. */
import './printcost.css';
import { h } from './core';
import { PrintCosts, loadPrintCosts, schedulePrintCosts } from './store';
import { IC, Admin, card, toast } from './admin';
import { askConfirm } from './confirmdlg';
import { takeFile } from './anyfile';
import { fileHere } from './anyfilepanel';
import { printVoice } from './printvoicepanel';
import { LISTS, LIST_KEYS, PARTS, PER, RULES, OFF_FOR, JOB_KINDS, JOB_BLANK, isBlankJob, usualMargin, JOB_STARTS, TABLE_QTYS, num, nums, fmt, cleanRow, cleanCosts, cleanJob, startRows, shownRows, paperName, costed, costOf,
  priceJob, priceTable, jobWords, writeCosts, readCosts, mergeCosts, costChanges, addHistory, readDate, sayDate } from './printcost';

const KEY = 'dorma.printJob', V = { view: 'job', list: 'papers', job: null };
const editable = () => !Admin.readOnly;
const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const C = () => PrintCosts.data;
const readJob = () => { try { return cleanJob(JSON.parse(localStorage.getItem(KEY) || 'null') || JOB_BLANK()); } catch { return JOB_BLANK(); } };
const keepJob = () => { try { localStorage.setItem(KEY, JSON.stringify(V.job)); } catch { /* storage blocked */ } };
const field = (label, el, hint) => h('label', { class: 'field pc-f' }, h('span', { class: 'lbl', text: label }), el, hint ? h('small', { class: 'hint', text: hint }) : null);
const numBox = (v, set, attrs = {}) => { const i = h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', value: v === '' || v == null ? '' : String(v), ...attrs }); i.addEventListener('input', () => set(num(i.value) ?? '')); return i; };
const pick = (v, options, set, attrs = {}) => { const s = h('select', attrs, ...options.map(([k, l]) => h('option', { value: k, text: l }))); s.value = String(v); if (s.selectedIndex < 0) s.selectedIndex = 0; s.addEventListener('change', () => set(s.value)); return s; };
const tick = (on, label, set) => { const i = h('input', { type: 'checkbox' }); i.checked = !!on; i.addEventListener('change', () => set(i.checked)); return h('label', { class: 'toggle' }, i, label); };
const chips = (label, list, now, go) => h('div', { class: 'pc-chips', role: 'group', 'aria-label': label }, ...list.map(([k, l]) => h('button', { type: 'button', class: 'btn sm' + (now === k ? ' on' : ''), 'aria-pressed': String(now === k), text: l, onclick: () => go(k) })));
const cur = () => (C().rules.currency ? ' ' + C().rules.currency : '');

export function panelPrintCosts(body) {
  body.append(h('p', { class: 'adm-intro', text: 'What a print job costs you, and what to charge. Only you see this, and anyone whose role you give Print costs and prices (Team → Permissions). Visitors never do.' }));
  const box = h('div', { class: 'pc' }, h('p', { class: 'hint', text: 'Loading your costs…' })); body.append(box);
  void loadPrintCosts().then(() => {
    if (PrintCosts.missing) { box.textContent = ''; box.append(h('p', { class: 'hint', text: 'Your costs could not be loaded, so they can\'t be shown or changed now. Reload the studio and try again.' })); return; }
    V.job = readJob(); V.again = !isBlankJob(V.job); V.voice = printVoice({ costs: C, job: () => V.job, use: (job) => { V.job = job; keepJob(); if (V.view === 'job') draw(); } }); if (!shownRows(C().papers).length && !shownRows(C().materials).length) V.view = 'costs';
    V.file = takeFile('costs'); if (V.file && editable()) V.view = 'costs';
    draw();
  });
  function draw() {
    if (V.view !== 'job') V.voice.stop();
    box.textContent = '';
    box.append(chips('View', [['job', 'Price a job'], ['costs', 'Your costs'], ['rules', 'Margin, VAT and discounts']], V.view, (k) => { V.view = k; draw(); }), saveLine());
    (V.view === 'job' ? jobView : V.view === 'costs' ? costsView : rulesView)(box, draw);
  }
}
function saveLine() {
  const st = h('p', { class: 'hint pc-save', role: 'status' });
  const say = () => { if (st.wasOn && !st.isConnected) { PrintCosts.listeners = PrintCosts.listeners.filter((f) => f !== say); return; } if (st.isConnected) st.wasOn = true; st.classList.toggle('bad', PrintCosts.status === 'error'); st.textContent = PrintCosts.status === 'error' ? 'Not saved: ' + PrintCosts.message : PrintCosts.status === 'saved' ? '' : 'Saving…'; };
  PrintCosts.listeners.push(say); say(); return st;
}

/* ---------- price a job ---------- */
const INKS = [[4, 'Full colour'], [1, 'Black only'], [2, '2 colours'], [3, '3 colours'], [5, '5 colours'], [6, '6 colours'], [0, 'Not printed']];
function jobView(box, redraw) {
  if (shownRows(C().papers).length || shownRows(C().materials).length) box.append(V.voice.el);
  const left = h('div', { class: 'pc-ask' }), right = h('div', { class: 'pc-out', 'aria-live': 'polite' }), wrap = h('div', { class: 'pc-two' }, left, right); box.append(wrap);
  const j = V.job, go = (part, id) => { if (part === 'rules') V.view = 'rules'; else { V.view = 'costs'; V.list = part || 'papers'; V.row = id || ''; } redraw(); };
  const set = (k, v, again) => { j[k] = v; byHand(); if (again) redraw(); else answer(); };
  const first = (list, k) => { const rows = shownRows(C()[list]); if (rows.length && !rows.some((r) => r.id === j[k])) j[k] = (rows.find((r) => costed(list, r)) || rows[0]).id; return rows; };
  const missing = (words, list) => h('button', { type: 'button', class: 'btn sm', html: IC.plus + words, onclick: () => go(list) });
  const byHand = () => { V.again = false; keepJob(); V.voice.edited(); };
  const starts = h('select', { 'aria-label': 'Start from a usual job' }, h('option', { value: '', text: 'Start from a usual job…' }), ...JOB_STARTS.map(([l], i) => h('option', { value: String(i), text: l })));
  starts.addEventListener('change', () => { if (starts.value === '') return; const s = JOB_STARTS[+starts.value][1]; V.job = cleanJob({ ...JOB_BLANK(s.kind), paper: j.paper, coverPaper: j.coverPaper, bind: j.bind, material: j.material, ...s }); byHand(); redraw(); });
  left.append(h('div', { class: 'pc-row pc-new' }, h('button', { type: 'button', class: 'btn sm primary', html: IC.plus + 'New job', title: 'Clears the sizes, the quantity, the finishing and any special margin', onclick: () => { V.job = JOB_BLANK(j.kind); keepJob(); V.voice.fresh(); redraw(); } }),
    V.again ? h('span', { class: 'hint', text: 'This is the last job you priced on this device.' }) : null));
  left.append(chips('Kind of job', JOB_KINDS, j.kind, (k) => { if (k === j.kind) return; V.job = cleanJob({ ...JOB_BLANK(k), paper: j.paper, material: j.material, bind: j.bind }); byHand(); redraw(); }), starts);
  const cm = { 'aria-describedby': 'pc-cm' };
  const grid = h('div', { class: 'pc-grid' }, field(j.kind === 'booklet' ? 'Page width (cm)' : 'Width (cm)', numBox(j.w, (v) => set('w', v), cm)), field(j.kind === 'booklet' ? 'Page height (cm)' : 'Height (cm)', numBox(j.h, (v) => set('h', v), cm)), field('Quantity', numBox(j.qty, (v) => set('qty', v))));
  left.append(grid);
  if (j.kind === 'sheet') left.append(h('p', { class: 'hint', id: 'pc-cm', text: 'For something folded, type the size when it is open.' }));
  const wide = (el) => { el.classList.add('pc-paper'); return el; };
  const papers = (k, label, none) => { const rows = none ? shownRows(C().papers) : first('papers', k); return rows.length ? wide(field(label, pick(j[k], [...(none ? [['', none]] : []), ...rows.map((p) => [p.id, paperName(p)])], (v) => set(k, v, k === 'coverPaper')))) : missing('Add a paper first', 'papers'); };
  const ink = (k, label, zero) => field(label, pick(j[k], INKS.filter(([n]) => zero || n), (v) => set(k, +v)));
  const presses = () => { const list = [...shownRows(C().digital), ...shownRows(C().offset)]; return list.length ? field('Press', pick(j.press, [['', 'The cheapest'], ...(shownRows(C().digital).length ? [['digital', 'Digital only']] : []), ...(shownRows(C().offset).length ? [['offset', 'Offset only']] : []), ...list.map((p) => [p.id, p.name])], (v) => set('press', v))) : missing('Add a press first', 'digital'); };
  if (j.kind === 'sheet') left.append(h('div', { class: 'pc-grid' }, papers('paper', 'Paper'), ink('front', 'Front'), ink('back', 'Back', true), presses()));
  if (j.kind === 'booklet') { const binds = first('binding', 'bind');
    left.append(h('div', { class: 'pc-grid' }, field('Pages, cover included', numBox(j.pages, (v) => set('pages', v))), papers('paper', 'Inside paper'), ink('inside', 'Inside printing'), papers('coverPaper', 'Cover', 'Same paper as inside'),
      ...(j.coverPaper ? [ink('coverOut', 'Outside of the cover'), ink('coverIn', 'Inside of the cover', true)] : []), binds.length ? field('Binding', pick(j.bind, binds.map((b) => [b.id, b.name]), (v) => set('bind', v))) : missing('Add a binding first', 'binding'), presses())); }
  if (j.kind === 'large') { const mats = first('materials', 'material'); left.append(h('div', { class: 'pc-grid' }, mats.length ? field('Material', pick(j.material, mats.map((m) => [m.id, m.name]), (v) => set('material', v))) : missing('Add a material first', 'materials'))); }
  const fl = j.kind === 'large' ? 'large' : 'finishing', fins = shownRows(C()[fl]);
  if (fins.length) left.append(h('fieldset', { class: 'pc-fin' }, h('legend', { class: 'lbl', text: j.kind === 'booklet' ? 'Cover finishing and extras' : 'Finishing' }), ...fins.map((f) => {
    const two = f.per === 'm2' || f.per === 'sheet', both = h('button', { type: 'button', class: 'btn xs' + (j.finish[f.id] === 2 ? ' on' : ''), 'aria-pressed': String(j.finish[f.id] === 2), text: 'Both sides', 'aria-label': f.name + ': both sides', hidden: !j.finish[f.id] || !two || j.kind === 'large' || null });
    both.addEventListener('click', () => { j.finish[f.id] = j.finish[f.id] === 2 ? 1 : 2; both.classList.toggle('on', j.finish[f.id] === 2); both.setAttribute('aria-pressed', String(j.finish[f.id] === 2)); byHand(); answer(); });
    return h('div', { class: 'pc-tick' }, tick(j.finish[f.id], f.name, (on) => { if (on) j.finish[f.id] = 1; else delete j.finish[f.id]; both.hidden = !on || !two || j.kind === 'large'; both.classList.remove('on'); byHand(); answer(); }), both); })));
  left.append(h('div', { class: 'pc-grid' }, field('Margin for this job (%)', numBox(j.margin, (v) => set('margin', v), { placeholder: 'Your usual margin' }))));
  keepJob(); answer();

  function answer() {
    const p = priceJob(C(), j), money = (n) => fmt(n) + cur(); right.textContent = '';
    /* a margin typed for one job stays with it, so it is said out loud and is one press to drop */
    if (num(j.margin) != null) { const own = usualMargin(C(), j.kind);
      if (own !== num(j.margin)) right.append(h('div', { class: 'pc-own', role: 'note' }, h('span', { text: 'This job has its own margin of ' + fmt(num(j.margin)) + '%' + (own == null ? '.' : ', not your usual ' + fmt(own) + '%.') }), h('button', { type: 'button', class: 'btn sm', text: own == null ? 'Remove it' : 'Use my usual margin', onclick: () => { j.margin = ''; byHand(); redraw(); } }))); }
    if (p.ok) {
      right.append(h('div', { class: 'pc-price' }, h('small', { text: p.withVat ? 'Price with VAT' : 'Price before VAT' }), h('b', { text: money(p.total) }),
        h('span', { text: p.m2 ? money(Math.round(p.total / p.m2 * 100) / 100) + ' for each m²' : fmt(p.each, p.each < 1 ? 3 : 2) + cur() + ' each' })));
      if (p.vatPct != null) right.append(tick(p.withVat, 'Show prices with VAT (' + fmt(p.vatPct) + '%)', (on) => { C().rules.showVat = on; if (editable()) schedulePrintCosts('rules'); answer(); }));
    } else if (p.costOk) right.append(h('div', { class: 'pc-price wait' }, h('small', { text: 'It costs you' }), h('b', { text: money(p.cost) }), h('span', { text: 'Set your margin to get a price.' })));
    else right.append(h('div', { class: 'pc-price wait' }, h('b', { text: 'No price yet' }), h('span', { text: 'Nothing is guessed. Still needed:' })));
    if (p.gaps.length) right.append(h('ul', { class: 'pc-gaps' }, ...p.gaps.map((g) => h('li', {}, g.where && editable() ? h('button', { type: 'button', class: 'linkish', text: g.words, onclick: () => go(g.where[0], g.where[1]) }) : g.words))));
    if (p.used && p.used.length) right.append(h('ul', { class: 'hint pc-used' }, ...p.used.map((u) => h('li', { text: u }))));
    if (p.costOk && p.lines.length) {
      const tr = (a, b, n, cls) => h('tr', { class: cls || null }, h('th', { scope: 'row' }, a, b ? h('small', { text: b }) : null), h('td', { text: fmt(n) }));
      right.append(h('table', { class: 'pc-lines' }, h('caption', { class: 'lbl', text: 'What it costs you' + (cur() ? ' (' + cur().trim() + ')' : '') }), h('tbody', {}, ...p.lines.map((l) => tr(l.label, l.detail, l.amount)), tr('Cost', '', p.cost, 'sum'),
        ...(p.ok ? [tr('Margin', fmt(p.pct) + '% of the cost', p.margin), p.off ? tr('Quantity discount', fmt(p.off.pct) + '% off', -p.off.less) : null, tr('Price before VAT', p.small ? 'your smallest order' : num(C().rules.round) ? 'rounded up' : '', p.price, 'sum'), p.vat != null ? tr('VAT', fmt(p.vatPct) + '%', p.vat) : null] : []))));
    }
    if (p.options.length > 1) right.append(h('div', { class: 'pc-opts' }, h('span', { class: 'lbl', text: j.kind === 'booklet' ? 'Inside pages: printing and paper on each press' : 'Printing and paper on each press' }), h('ul', {}, ...p.options.map((o, i) => h('li', { class: i ? null : 'on' }, h('span', { text: o.name }), h('b', { text: o.ok ? money(o.cost) : 'a cost is empty' }))))));
    if (p.notes.length) right.append(h('ul', { class: 'hint pc-notes' }, ...p.notes.map((n) => h('li', { text: n }))));
    if (p.ok) {
      const qs = [...new Set([...TABLE_QTYS[j.kind], +j.qty])].sort((a, b) => a - b), rows = priceTable(C(), j, qs);
      right.append(h('table', { class: 'pc-lines pc-qty' }, h('caption', { class: 'lbl', text: 'Other quantities' }), h('thead', {}, h('tr', {}, ...['Quantity', 'Price', 'Each', ...(j.kind === 'large' ? [] : ['Press'])].map((t) => h('th', { scope: 'col', text: t })))),
        h('tbody', {}, ...rows.map((r) => h('tr', { class: r.qty === +j.qty ? 'on' : null }, h('th', { scope: 'row', text: fmt(r.qty) }), h('td', { text: r.ok ? fmt(r.total) : '' }), h('td', { text: r.ok ? fmt(r.each, r.each < 1 ? 3 : 2) : '' }), j.kind === 'large' ? null : h('td', { text: r.by }))))));
      const copy = (lang, label) => h('button', { type: 'button', class: 'btn sm', text: label, onclick: async () => { try { await navigator.clipboard.writeText(jobWords(C(), p, lang)); toast('Copied, without your costs.'); } catch { toast('Copying is blocked in this browser.'); } } });
      right.append(h('div', { class: 'pc-row' }, copy('en', 'Copy for a client'), copy('ar', 'Copy in Arabic')));
    }
  }
}

/* ---------- your costs ---------- */
function costsView(box, redraw) {
  if (editable()) box.append(fileCard(redraw));
  const R = C().rules, sum = LIST_KEYS.map((k) => [k, shownRows(C()[k])]);
  box.append(h('p', { class: 'hint', text: (R.date ? 'Costs of ' + sayDate(R.date) + '. ' : '') + 'All costs are what you pay, before margin and VAT. Sizes are in cm. An empty cost is never guessed.' }),
    chips('List', sum.map(([k, rows]) => { const empty = rows.filter((r) => !costed(k, r)).length; return [k, LISTS[k].title + (rows.length ? ' ' + (rows.length - empty) + '/' + rows.length : '')]; }), V.list, (k) => { V.list = k; V.row = ''; redraw(); }), listCard(V.list, redraw));
  const more = h('div', { class: 'pc-grid' }, ...['file', 'bleed', 'eyelet'].map((k) => ruleBox(k)));
  box.append(card('A few general ones', more, tick(R.turn, 'Print both sides with the same plates when the sheet can be turned', (on) => { R.turn = on; schedulePrintCosts('rules'); })));
  if (R.notes) box.append(card('How you work', h('p', { class: 'pc-pre', text: R.notes })));
  box.append(historyCard(redraw));
}
function ruleBox(k) { const [, label, kind] = RULES.find((r) => r[0] === k), R = C().rules; const change = (v) => { R[k] = v; schedulePrintCosts('rules'); };
  if (kind === 'num') return field(label, numBox(R[k], change)); const i = h('input', { type: 'text', value: R[k] }); i.addEventListener('input', () => change(i.value.trim())); return field(label, i); }
function listCard(k, redraw) {
  const L = LISTS[k], rows = C()[k], save = () => schedulePrintCosts(k), touchRow = (r, col) => { if (costOf(k, { [col]: 1 }).some((v) => v === 1)) r.at = today(); save(); };
  const cellOf = (r, [key, title, kind]) => { const name = title + ': ' + (r.name || L.item), up = (v) => { r[key] = v; touchRow(r, key); };
    if (kind === 'num') return numBox(r[key], up, { 'aria-label': name });
    if (kind === 'yes') { const i = h('input', { type: 'checkbox', 'aria-label': name }); i.checked = !!r[key]; i.addEventListener('change', () => up(i.checked)); return i; }
    if (kind === 'per') return pick(r[key], L.per.map((p) => [p, PER[p]]), up, { 'aria-label': name });
    if (kind === 'form') return pick(r[key], [['roll', 'Roll'], ['board', 'Board']], (v) => { up(v); redraw(); }, { 'aria-label': name });
    const i = h('input', { type: 'text', value: kind === 'nums' ? r[key].join(', ') : r[key], 'aria-label': name, class: kind === 'text' ? 'wide' : null }); i.addEventListener('input', () => up(kind === 'nums' ? nums(i.value) : i.value.slice(0, 120))); return i; };
  const skip = (r, key) => k === 'materials' && (r.form === 'board' ? ['rolls', 'm2'].includes(key) : ['w', 'h', 'board'].includes(key));
  const body = h('tbody', {}, ...rows.map((r, i) => h('tr', { class: [r.hidden ? 'off' : '', V.row === r.id ? 'here' : ''].join(' ').trim() || null }, ...L.cols.map((c) => h('td', { 'data-l': c[1], class: skip(r, c[0]) ? 'na' : c[2] === 'text' ? 'nm' : null }, skip(r, c[0]) ? '' : cellOf(r, c))),
    h('td', { class: 'pc-tools' }, r.at ? h('small', { class: 'hint', text: sayDate(r.at), title: 'Cost last changed ' + sayDate(r.at) }) : null,
      editable() ? h('button', { type: 'button', class: 'x', html: r.hidden ? IC.eyeOff : IC.eye, title: r.hidden ? 'Not used. Use it again' : 'In use. Stop using it', 'aria-label': (r.hidden ? 'Use again: ' : 'Stop using: ') + (r.name || L.item), onclick: () => { if (r.hidden) delete r.hidden; else r.hidden = true; save(); redraw(); } }) : null,
      editable() ? h('button', { type: 'button', class: 'x', html: IC.x, title: 'Remove', 'aria-label': 'Remove ' + (r.name || L.item), onclick: () => askConfirm({ msg: 'Remove ' + (r.name || 'this ' + L.item) + ' and its costs?', yes: () => { rows.splice(i, 1); save(); redraw(); } }) }) : null))));
  const el = card(L.title, h('p', { class: 'hint', text: L.say }));
  if (rows.length) el.append(h('div', { class: 'pc-scroll', tabindex: '0', role: 'region', 'aria-label': L.title }, h('table', { class: 'pc-t' }, h('thead', {}, h('tr', {}, ...L.cols.map((c) => h('th', { scope: 'col', text: c[1] })), h('th', { scope: 'col', text: 'Changed' }))), body)));
  else el.append(h('p', { class: 'hint', text: 'Nothing here yet.' }));
  if (editable()) el.append(h('div', { class: 'pc-row' }, h('button', { type: 'button', class: 'btn sm', html: IC.plus + 'Add ' + (/^[aeiou]/.test(L.item) ? 'an ' : 'a ') + L.item, onclick: () => { const last = rows[rows.length - 1]; const r = cleanRow(k, k === 'papers' && last ? { name: last.name, w: last.w, h: last.h } : { name: '' }); rows.push(r); V.row = r.id; save(); redraw(); const b = document.querySelector('.pc-t tr.here input'); if (b) b.focus(); } }),
    rows.length ? null : h('button', { type: 'button', class: 'btn sm', text: 'Add the usual names', onclick: () => { rows.push(...startRows(k)); save(); redraw(); toast('Names added. Type your costs.'); } })));
  if (V.row) setTimeout(() => { const t = document.querySelector('.pc-t tr.here'); if (t) t.scrollIntoView({ block: 'center' }); }, 30);
  return el;
}
/** Puts new lists in place of the ones on screen; the older ones go to the history first. */
function replaceAll(next) { PrintCosts.history = addHistory(PrintCosts.history, C(), new Date().toISOString()); PrintCosts.data = next; PARTS.forEach((p) => schedulePrintCosts(p, 0)); schedulePrintCosts('history', 0); }
function download(text, name) { const a = h('a', { href: URL.createObjectURL(new Blob([text], { type: 'text/markdown;charset=utf-8' })), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
function fileCard(redraw) {
  const out = h('div', { 'aria-live': 'polite' }), inp = h('input', { type: 'file', accept: '.md,.markdown,.txt,text/markdown,text/plain', hidden: true });
  inp.addEventListener('change', async () => { const f = inp.files && inp.files[0]; if (!f) return; const t = f.size < 2e6 ? await f.text() : ''; inp.value = ''; preview(t, f.name); });
  const paste = h('textarea', { rows: 3, placeholder: 'Or paste the filled file here', 'aria-label': 'Paste the filled file' });
  paste.addEventListener('input', () => { if (/^\s*#+\s/m.test(paste.value) && paste.value.length > 60) preview(paste.value, 'the pasted text'); });
  const has = LIST_KEYS.some((k) => C()[k].length);
  const el = card('Fill in a file, or read one back', h('p', { class: 'hint', text: 'The file asks what each thing costs you, with the date. Read it back here when it is filled in. Reading it again later updates the costs it holds and keeps the older list below.' }),
    h('div', { class: 'pc-row' }, h('button', { type: 'button', class: 'btn sm primary', text: 'Read a filled file', onclick: () => inp.click() }), h('button', { type: 'button', class: 'btn sm', text: has ? 'Download with my costs' : 'Download the empty file', onclick: () => download(writeCosts(C()), 'print-costs' + (C().rules.date ? '-' + C().rules.date : '') + '.md') }), inp), paste, out);
  if (V.file) { const w = V.file; V.file = null; fileHere('costs', el, preview, w); }
  return el;
  function preview(text, name) {
    const r = readCosts(text), keys = LIST_KEYS.filter((k) => r.counts[k]); out.textContent = '';
    if (!keys.length && !Object.keys(r.costs.rules).length) { out.append(h('p', { class: 'ai-warn', text: 'No costs found in ' + name + '. Use the file from Download, and keep its headings and column titles.' })); return; }
    const filled = keys.reduce((n, k) => n + r.counts[k].rows - r.counts[k].empty, 0), ch = costChanges(C(), r.costs), d = readDate(r.costs.rules.date), old = d && C().rules.date && d < C().rules.date;
    out.append(h('div', { class: 'pc-read' }, h('b', { text: 'In ' + name + (d ? ', costs of ' + sayDate(d) : '') }),
      h('ul', {}, ...keys.map((k) => h('li', { text: LISTS[k].title + ': ' + (r.counts[k].rows - r.counts[k].empty) + ' of ' + r.counts[k].rows + ' with costs' }))),
      old ? h('p', { class: 'ai-warn', text: 'This file is older than the costs you have now (' + sayDate(C().rules.date) + ').' }) : null,
      r.costs.rules.date === '' || !d ? h('p', { class: 'hint', text: 'No date in the file, so today\'s date is used.' }) : null,
      ch.change.length ? h('details', {}, h('summary', { text: ch.change.length + (ch.change.length === 1 ? ' cost changes' : ' costs change') }), h('ul', {}, ...ch.change.slice(0, 60).map((c) => h('li', { text: c.name + ': ' + (c.from === '' ? 'empty' : fmt(c.from)) + ' → ' + fmt(c.to) })))) : null,
      r.unknown.length ? h('p', { class: 'hint', text: 'Not read: ' + r.unknown.slice(0, 6).join(', ') + '.' }) : null,
      h('div', { class: 'pc-row' }, h('button', { type: 'button', class: 'btn sm primary', text: 'Use these costs', onclick: () => { replaceAll(mergeCosts(C(), r.costs, today())); toast(filled + ' rows with costs are in.'); V.list = keys[0] || V.list; redraw(); } }), h('button', { type: 'button', class: 'btn sm', text: 'Not now', onclick: () => { out.textContent = ''; } }))));
  }
}
function historyCard(redraw) {
  const list = PrintCosts.history; const el = h('details', { class: 'card-a pc-old' }, h('summary', {}, h('h2', { text: 'Older costs' + (list.length ? ' (' + list.length + ')' : '') })));
  if (!list.length) { el.append(h('p', { class: 'hint', text: 'When you read in a new file, the list you had is kept here with its date.' })); return el; }
  el.append(h('ul', { class: 'pc-hist' }, ...list.map((x) => h('li', {}, h('span', { text: (x.date ? 'Costs of ' + sayDate(x.date) + ', replaced ' : 'Replaced ') + sayDate(String(x.at).slice(0, 10)) }),
    h('button', { type: 'button', class: 'btn xs', text: 'Download', onclick: () => download(writeCosts(x.costs), 'print-costs-' + (x.date || 'older') + '.md') }),
    editable() ? h('button', { type: 'button', class: 'btn xs', text: 'Use again', onclick: () => askConfirm({ title: 'Go back to these costs?', msg: 'The costs you have now are kept in this list. Your margin, VAT and discounts stay as they are.', yesLabel: 'Use them', noLabel: 'Cancel', yes: () => { const now = C().rules, o = cleanCosts(x.costs); replaceAll({ ...o, rules: { ...now, date: o.rules.date, file: o.rules.file, bleed: o.rules.bleed, eyelet: o.rules.eyelet } }); toast('Older costs are back.'); redraw(); } }) }) : null))));
  return el;
}

/* ---------- margin, VAT and discounts ---------- */
function rulesView(box, redraw) {
  const R = C().rules, save = () => schedulePrintCosts('rules');
  box.append(card('Margin', h('p', { class: 'hint', text: 'A percentage added to the cost. A kind of job left empty uses the normal margin, and a single job can have its own.' }), h('div', { class: 'pc-grid' }, ...['margin', 'mSheet', 'mBooklet', 'mLarge'].map(ruleBox))),
    card('VAT and rounding', h('div', { class: 'pc-grid' }, ...['vat', 'round', 'min', 'currency'].map(ruleBox)), tick(R.showVat, 'Show prices with VAT', (on) => { R.showVat = on; save(); })));
  const offs = h('div', { class: 'pc-offs' }, ...R.offs.map((o, i) => h('div', { class: 'pc-off' }, field('For', pick(o.for, OFF_FOR, (v) => { o.for = v; save(); redraw(); })), field(o.for === 'large' ? 'From (m²)' : 'From (pieces)', numBox(o.from, (v) => { o.from = v; save(); })), field('Discount (%)', numBox(o.pct, (v) => { o.pct = v; save(); })),
    editable() ? h('button', { type: 'button', class: 'x', html: IC.x, title: 'Remove', 'aria-label': 'Remove this discount', onclick: () => { R.offs.splice(i, 1); save(); redraw(); } }) : null)));
  box.append(card('Quantity discounts', h('p', { class: 'hint', text: 'Taken off after your margin. Larger quantities already get cheaper by themselves, because plates and set-up are shared, so this can stay empty.' }), offs,
    editable() ? h('button', { type: 'button', class: 'btn sm', html: IC.plus + 'Add a discount', onclick: () => { R.offs.push({ for: 'sheet', from: '', pct: '' }); save(); redraw(); } }) : null));
}
