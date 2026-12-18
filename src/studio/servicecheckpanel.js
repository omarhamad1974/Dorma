/* ================= STUDIO › SERVICES AND CATEGORIES › "CHECK EVERY SERVICE'S TEXTS" =================
   One table: a row per service in the tree, a column per text (name, short name, short and longer description,
   AI brief, sentences). Each cell says if the English and the Arabic are written and, on hover or tap, where the site
   shows it. Filters (something missing, English missing, Arabic missing, not on the site, no AI brief…), Find,
   Download as a table (CSV), and "Fill the gaps": missing English written with the AI from each service's reference
   (ai-write serviceWrite, as Write every service), missing Arabic translated (translateBatch), checked in a list
   before anything changes, then Undo. Edit opens the service's row in the list below. Rules: servicecheck.js. */
import { h, plain } from './core';
import { Store, callFunction, saveSnapshot } from './store';
import { askAi, isFatal, isStopped, pause, stopper } from './aicall';
import { toast, touch } from './admin';
import { checkAi, aiEnabled } from './ai';
import { STATUS_TEXT } from './aitext';
import { glossaryForRequest } from '../../supabase/functions/ai-write/glossary';
import { serviceRequest, applyWritten } from './svcrefs';
import { svcPrefs } from './svcrefsui';
import { batches, batchRequest, applyBatch } from './translate';
import { boxWords } from './ailengths';
import { serviceCheck, checkCounts, CHECK_FIELDS, CHECK_FILTERS, passes, notShownWhy, gapPlan, checkCsv, pairOf } from './servicecheck';
import { foldText } from './searchtext';
import './servicecheck.css';

const GAP_MS = 8000; // the AI service allows 8 requests a minute per editor
const S = { filter: 'gaps', q: '', undo: null }; // kept while the tab redraws
const STATE_WORD = { full: 'written', noAr: 'Arabic missing', noEn: 'English missing', empty: 'empty' };
const MARK = { full: '✓', noAr: 'EN', noEn: 'AR', empty: '–' };
const LABEL = Object.fromEntries(CHECK_FIELDS.map((f) => [f.key, f.label]));

/** The card's body. editor: the Services list (its _reveal(id) opens a row); redraw: draws the tab again. */
export function serviceCheckCard(D, editor, redraw) {
  const box = h('div', { class: 'sck' });
  let rows = serviceCheck(D);
  if (!rows.length) return null;
  const arabic = ['both', 'ar'].includes((D.site && D.site.languages) || 'both');
  const sum = h('div', { class: 'sck-sum' });
  const filter = h('select', { 'aria-label': 'Show' });
  const find = h('input', { type: 'search', class: 'sck-find', placeholder: 'Find a service', 'aria-label': 'Find a service', dir: 'auto', value: S.q });
  const table = h('div', { class: 'sck-wrap' });
  const out = h('div', { class: 'sck-run' });
  const draw = () => {
    rows = serviceCheck(D); const n = checkCounts(rows);
    sum.replaceChildren(...[
      ['complete', n.complete, 'complete'], ['missingEn', n.missingEn, 'English missing'], ['missingAr', n.missingAr, 'Arabic missing'],
      ['notOnSite', n.notOnSite, 'not on the site'], ['noBrief', n.noBrief, 'no AI brief'], ['off', n.off, 'hidden for now'],
    ].filter(([, k]) => k || true).map(([f, k, t]) => h('button', { type: 'button', class: 'sck-chip' + (S.filter === f ? ' on' : '') + (k && f !== 'complete' && f !== 'off' ? ' warn' : ''),
      onclick: () => { S.filter = S.filter === f ? 'all' : f; filter.value = S.filter; draw(); } }, h('b', { text: String(k) }), ' ' + t)));
    filter.replaceChildren(...CHECK_FILTERS.map(([v, t]) => h('option', { value: v, text: t, selected: v === S.filter || null })));
    const q = foldText(S.q.trim());
    const shown = rows.filter((r) => passes(r, S.filter) && (!q || foldText(r.en + ' ' + r.ar + ' ' + r.id).includes(q)));
    const head = h('tr', {}, h('th', { scope: 'col', text: 'Service' }), ...CHECK_FIELDS.map((f) => h('th', { scope: 'col', title: f.hint, text: f.short })), h('th', { scope: 'col', text: 'On the site' }), h('th', { scope: 'col' }));
    const body = h('tbody');
    shown.forEach((r) => {
      const cells = CHECK_FIELDS.map((f) => {
        const x = r.fields[f.key], why = notShownWhy(r, f.key);
        const st = f.key === 'lines' && !x.n ? 'empty' : x.state;
        const tip = [LABEL[f.key] + ': ' + (f.key === 'lines' && x.n ? x.n + (x.n === 1 ? ' sentence' : ' sentences') + (st === 'full' ? '' : ', ' + STATE_WORD[st]) : STATE_WORD[st]),
          x.en ? 'EN: ' + x.en.slice(0, 120) : '', x.ar ? 'AR: ' + x.ar.slice(0, 120) : '',
          x.shown.length ? 'Shows on: ' + x.shown.join('; ') : why ? 'Not shown: ' + why : f.ai ? 'Never shown to visitors.' : ''].filter(Boolean).join('\n');
        const optional = !f.core && !(f.key === 'short' && x.shown.length);
        return h('td', { class: 'sck-c ' + st + (optional ? ' opt' : '') + (why ? ' unseen' : ''), title: tip, 'data-label': f.short },
          h('span', { class: 'sck-m', 'aria-label': tip, text: f.key === 'lines' && x.n ? String(x.n) : MARK[st] }), why ? h('span', { class: 'sck-eye', 'aria-hidden': 'true', text: '◌' }) : null);
      });
      const kinds = [...new Set(r.places.map((p) => ({ card: 'cards', group: 'group heading', chip: 'sub-list', slide: 'carousel', popup: 'pop-up', page: 'page' }[p.kind])))];
      const where = r.off ? h('span', { class: 'sck-off', text: 'Hidden for now' }) : r.onSite ? h('span', { class: 'sck-on', title: [...new Set(r.places.map((p) => p.where))].join('\n'), text: kinds.join(', ') })
        : h('span', { class: 'sck-no', title: 'No page, pop-up, Services section or carousel shows it. Use Make from this on its row, or add a Services section that follows the tree.', text: 'Not shown' });
      const edit = editor && editor._reveal ? h('button', { type: 'button', class: 'btn sm', text: 'Edit', 'aria-label': 'Edit ' + r.en, onclick: () => editor._reveal(r.id) }) : null;
      body.append(h('tr', { class: 'lv' + r.depth + (r.off ? ' is-off' : '') },
        h('th', { scope: 'row', class: 'sck-name' }, h('b', { text: r.en }), r.ar ? h('small', { lang: 'ar', dir: 'rtl', text: r.ar }) : null), ...cells, h('td', { class: 'sck-where', 'data-label': 'On the site' }, where), h('td', {}, edit)));
    });
    table.replaceChildren(shown.length ? h('table', { class: 'sck-t' }, h('thead', {}, head), body) : h('p', { class: 'hint', text: S.filter === 'gaps' ? 'Every service has its name, short and longer description in ' + (arabic ? 'English and Arabic.' : 'English.') : 'No service matches.' }));
    const plan = gapPlan(rows.filter((r) => passes(r, S.filter) && (!q || foldText(r.en + ' ' + r.ar + ' ' + r.id).includes(q))));
    const nw = plan.write.length, nt = plan.translate.length;
    fill.disabled = !nw && !nt;
    fillNote.textContent = nw || nt ? [nw ? nw + (nw === 1 ? ' service needs' : ' services need') + ' English written (' + nw + ' AI request' + (nw === 1 ? '' : 's') + ')' : '', nt ? nt + ' text' + (nt === 1 ? '' : 's') + ' to put into Arabic' : ''].filter(Boolean).join(' · ') + '. Only the services listed above.' : 'Nothing missing in the services listed above.';
  };
  const fill = h('button', { type: 'button', class: 'btn primary', text: 'Fill the gaps' });
  const fillNote = h('span', { class: 'sck-note' });
  fill.addEventListener('click', () => { const q = foldText(S.q.trim()); runFill(D, gapPlan(rows.filter((r) => passes(r, S.filter) && (!q || foldText(r.en + ' ' + r.ar + ' ' + r.id).includes(q)))), out, () => { draw(); redraw && redraw(); }); });
  filter.addEventListener('change', () => { S.filter = filter.value; draw(); });
  find.addEventListener('input', () => { S.q = find.value; draw(); });
  const csv = h('button', { type: 'button', class: 'btn sm', text: 'Download as a table', title: 'Every service with each text in English and Arabic, where it shows and what is missing (opens in Excel or Google Sheets)',
    onclick: () => { const a = h('a', { href: URL.createObjectURL(new Blob([checkCsv(D, serviceCheck(D))], { type: 'text/csv;charset=utf-8' })), download: 'service-texts.csv' }); document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); } });
  const undo = S.undo ? h('button', { type: 'button', class: 'btn sm', text: 'Undo: ' + S.undo.what, onclick: () => { S.undo.undo(); S.undo = null; touch(); toast('Put back as it was.'); redraw ? redraw() : draw(); } }) : null;
  box.append(h('p', { class: 'adm-intro', text: 'Every service and its texts in one list. ✓ = written in ' + (arabic ? 'English and Arabic' : 'English') + (arabic ? ', EN = the Arabic is missing, AR = the English is missing' : '') + ', – = empty. A ◌ means it is written but the site doesn\'t show it anywhere now. Hover or tap a box to see the words and where they show. Faint columns are optional.' }),
    sum, h('div', { class: 'sck-tools' }, find, h('label', { class: 'sck-f' }, h('span', { text: 'Show' }), filter), csv, undo),
    table, h('div', { class: 'ai-row sck-fill' }, fill, fillNote), out);
  draw();
  return box;
}

/* ---------- Fill the gaps ---------- */
async function runFill(D, plan, out, done) {
  if (!aiEnabled()) { toast('AI writing is switched off under Writing help → AI writer.'); return; }
  const status = await checkAi();
  out.textContent = '';
  if (status && status.state && status.state !== 'ready') { out.append(h('p', { class: 'ai-warn', text: STATUS_TEXT[status.state] || 'AI writing is not ready.' })); return; }
  const arabic = ['both', 'ar'].includes((D.site && D.site.languages) || 'both');
  const byId = new Map((D.categories || []).map((c) => [c && c.id, c]));
  const S = stopper(), bar = h('div', { class: 'sr-bar' }, h('span', {})), msg = h('p', { class: 'hint' }), waitLine = h('p', { class: 'hint' });
  const R = { quit: false, get stop() { return this.quit || S.stopped; }, set stop(v) { this.quit = v; } };
  const stop = h('button', { type: 'button', class: 'btn sm', text: 'Stop', onclick: () => { S.stop(); stop.disabled = true; msg.textContent = 'Stopped. Showing what was written…'; } });
  out.append(bar, msg, waitLine, h('div', { class: 'ai-row' }, stop));
  const rows = [], fails = [];
  const total = plan.write.length + Math.ceil(plan.translate.length / 20);
  let step = 0;
  const call = async (body) => { const r = await askAi((b, signal) => callFunction('ai-write', b, { signal }), body, { signal: S.signal, onWait: (t) => { waitLine.textContent = t; } });
    waitLine.textContent = ''; return r; };
  /* 1. English missing: write it (and its Arabic) from the service's reference */
  for (const w of plan.write) {
    if (R.stop) break; const c = byId.get(w.id); if (!c) continue;
    msg.textContent = `Writing ${++step} of ${total}: ${plain(pairOf(c.label).en) || c.id}`; bar.firstChild.style.width = Math.round(step / total * 100) + '%';
    const P = svcPrefs(); // Writing help → AI writer → Lengths and style: how service texts are written (lengths: cfg.ai.lengths)
    const body = serviceRequest(D, c.id, w.want, { ai: D.ai || {}, tune: { ...(P.style || (D.ai && D.ai.style) || {}) }, note: P.note || '', general: P.general == null ? !!(D.ai && D.ai.general) : !!P.general, glossary: glossaryForRequest(D.glossary, pairOf(c.label).en) });
    const r = await call(body);
    if (isStopped(r)) break;
    if (!r.ok) { fails.push((pairOf(c.label).en || c.id) + ': ' + (r.message || 'no answer')); if (isFatal(r)) { R.stop = true; break; } continue; }
    const f = r.fields || {};
    w.want.forEach((k) => { const v = f[k]; if (!v) return; const key = { short: 'short', brief: 'text', desc: 'desc' }[k];
      rows.push({ id: c.id, part: k, key, en: v.en || '', ar: v.ar || '', now: pairOf(c[key]), use: true }); });
    await pause(GAP_MS, S.signal);
  }
  /* 2. only Arabic missing: translate the English (the English stays as it is) */
  const boxes = R.stop ? [] : plan.translate.map((t, i) => { const c = byId.get(t.id); if (!c) return null; const now = pairOf(c[t.key]);
    return { id: 'b' + i, obj: { v: c[t.key] }, key: 'v', kind: 'text', label: LABEL[t.key === 'label' ? 'name' : t.key] || t.key, en: now.en, ar: '', cat: c.id, field: t.key, now, words: boxWords(D, c, t.key) }; }).filter((b) => b && b.en);
  for (const part of batches(boxes)) {
    if (R.stop) break;
    msg.textContent = `Translating ${++step} of ${total}`; bar.firstChild.style.width = Math.round(step / total * 100) + '%';
    const { body, keeps } = batchRequest(part, { context: 'Service names and descriptions of the services tree', ai: D.ai || {}, glossary: D.glossary });
    const r = await call(body);
    if (isStopped(r)) break;
    if (!r.ok) { fails.push('Arabic: ' + (r.message || 'no answer')); if (isFatal(r)) break; continue; }
    const got = applyBatch(part, r.items || {}, keeps, D.glossary); // writes into the scratch copies only
    got.failed.forEach((x) => fails.push(x.box.label + ' (' + x.box.en.slice(0, 40) + '): ' + x.why));
    got.filled.forEach((b) => rows.push({ id: b.cat, part: b.field === 'label' ? 'nameAr' : { short: 'short', text: 'brief', desc: 'desc' }[b.field], key: b.field, en: b.field === 'label' ? '' : b.en, ar: pairOf(b.obj.v).ar, now: b.now, use: true, arOnly: true }));
    await pause(GAP_MS, S.signal);
  }
  bar.firstChild.style.width = '100%';
  review(D, rows, fails, out, arabic, done);
}

function review(D, rows, fails, out, arabic, done) {
  out.textContent = '';
  if (fails.length) out.append(h('details', { class: 'ai-warn' }, h('summary', { text: `${fails.length} could not be written` }), h('ul', {}, ...fails.map((f) => h('li', { text: f })))));
  if (!rows.length) { out.append(h('p', { class: 'hint', text: 'Nothing came back to check.' })); return; }
  const byId = new Map((D.categories || []).map((c) => [c && c.id, c]));
  const list = h('div', { class: 'sr-review' }); let last = '';
  rows.forEach((r) => {
    const c = byId.get(r.id);
    if (r.id !== last) { last = r.id; list.append(h('h3', { class: 'sr-rh', text: plain(pairOf(c && c.label).en) || r.id })); }
    const use = h('input', { type: 'checkbox', checked: true }); use.addEventListener('change', () => { r.use = use.checked; });
    const ta = (l) => { const t = h('textarea', { rows: r.key === 'desc' ? 5 : r.key === 'text' ? 3 : 1, dir: l === 'ar' ? 'rtl' : null, lang: l, 'aria-label': LABEL[r.key === 'label' ? 'name' : r.key] + (l === 'ar' ? ' Arabic' : ' English') });
      t.value = r[l]; t.addEventListener('input', () => { r[l] = t.value; }); return h('div', { class: 'sr-col' }, t); };
    const two = arabic && !r.arOnly && r.part !== 'nameAr';
    list.append(h('div', { class: 'sr-rrow' }, h('label', { class: 'toggle' }, use, h('span', { text: (LABEL[r.key === 'label' ? 'name' : r.key] || r.key) + (r.arOnly ? ' · Arabic' : '') })),
      r.arOnly && r.now.en ? h('small', { class: 'ai-now', text: 'English: ' + r.now.en.slice(0, 220) }) : null,
      h('div', { class: 'sr-cols' + (two ? ' two' : '') }, r.arOnly || r.part === 'nameAr' ? ta('ar') : ta('en'), two ? ta('ar') : null)));
  });
  const keep = h('button', { type: 'button', class: 'btn primary', text: 'Put the ticked ones in', onclick: async () => {
    keep.disabled = true;
    if (Store.mode === 'db') await saveSnapshot('Before Fill the gaps (service texts)', 'auto');
    /* Arabic-only rows keep the English exactly as it is */
    const r = applyWritten(D, rows.map((x) => (x.arOnly && x.part !== 'nameAr' ? { ...x, en: x.now.en } : x)), { arabic });
    S.undo = { what: `${r.n} service text${r.n === 1 ? '' : 's'}`, undo: r.undo };
    touch(); toast(`Put in ${r.n} text${r.n === 1 ? '' : 's'}. Undo is at the top of the check.`); out.textContent = ''; done();
  } });
  out.append(h('p', {}, h('b', { text: 'Check the new texts. ' }), 'Untick or edit any, then put them in. Missing facts show as [To be supplied by Dorma].'), list,
    h('div', { class: 'ai-row' }, keep, h('button', { type: 'button', class: 'btn', text: 'Throw them away', onclick: () => { out.textContent = ''; } })));
}
