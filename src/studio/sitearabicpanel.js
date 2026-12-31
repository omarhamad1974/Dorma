/* ================= STUDIO › MISSING TRANSLATIONS › ARABIC FOR THE WHOLE SITE =================
   A card at the top of Writing help → Missing translations with two site-wide buttons:
   - "Fill all missing Arabic from the English": every shown text that has English but no Arabic yet.
   - "Update all Arabic from the English": writes every shown text's Arabic again, replacing what is there. It
     needs a tick ("I understand…") and a "Replace or keep?" question first.
   Both: a safety copy in Site care → Backups and versions first, batches through the free AI writer (ai-write,
   action translateBatch, 8 s apart, the AI glossary applied), progress with Stop, the count of AI requests against
   today's allowance, a list of what was filled and Undo (puts back only the boxes that were changed).
   A run keeps going if the editor opens another tab. A stopped or limit-reached run can be continued: missing
   Arabic simply stays missing, and "Update all" remembers the boxes done in this browser (localStorage).
   The plain helpers are in sitearabic.js and translate.js. */
import { h } from './core';
import { Store, callFunction, saveSnapshot } from './store';
import { askAi, isFatal, isStopped, pause, stopper } from './aicall';
import { card, toast, touch, updateTop } from './admin';
import { SECTION_TYPES } from './data';
import { checkAi, aiEnabled } from './ai';
import { STATUS_TEXT } from './aitext';
import { batchRequest, applyBatch, summaryLine } from './translate';
import { siteArabicPlan, boxPrint, batchContext, keepBefore, putBack, requestsLine } from './sitearabic';
import { resultLists } from './pagewide';
import { askConfirm } from './confirmdlg';
import './pagewide.css';

const GAP_MS = 8000; // between batches: the AI service allows 8 requests a minute per editor
const p = (n, one, many) => n + ' ' + (n === 1 ? one : many);

/* one run at a time for the whole studio; the card redraws from this when the panel is opened again */
const RUN = { busy: false, mode: '', line: '', pct: 0, stop: false, last: null, halt: null };
const UI = { el: null, hidden: () => false, onChange: () => {} };

/** true while a whole-site run is going */
export const siteArabicBusy = () => RUN.busy;

/* "Update all" progress kept in this browser, per site */
const resumeKey = () => 'dorma.arabicAll.' + (Store.siteId || 'dorma');
function readResume() { try { const r = JSON.parse(localStorage.getItem(resumeKey()) || 'null'); return r && Array.isArray(r.done) ? r : null; } catch { return null; } }
function writeResume(r) { try { if (r) localStorage.setItem(resumeKey(), JSON.stringify(r)); else localStorage.removeItem(resumeKey()); } catch { /* private mode */ } }

/**
 * The card. @param {{hidden:() => boolean, onChange:() => void}} o
 *   hidden: whether "Include hidden parts and drafts" is ticked; onChange: redraws the Language check list.
 */
export function siteArabicCard({ hidden, onChange }) {
  const el = h('div', { class: 'pw-tr sa' });
  UI.el = el; UI.hidden = hidden; UI.onChange = onChange;
  draw();
  return card(h('span', { class: 'grow' }, 'Arabic for the whole site'), el);
}

function draw() {
  const el = UI.el; if (!el) return;
  el.textContent = '';
  if (RUN.busy) return drawRunning(el);
  if (RUN.last) return drawResult(el, RUN.last);
  if (!aiEnabled()) { el.append(h('p', { class: 'hint pw-hint', text: 'AI writing is switched off under Writing help → AI writer.' })); return; }
  const D = Store.draft, withHidden = UI.hidden();
  const miss = siteArabicPlan(D, SECTION_TYPES, { hidden: withHidden });
  const res = readResume();
  const allPlan = siteArabicPlan(D, SECTION_TYPES, { overwrite: true, hidden: withHidden });
  const st = { used: undefined, limit: undefined };
  const reqMiss = h('span'), reqAll = h('span');
  const fillReq = () => { reqMiss.textContent = miss.todo.length ? requestsLine(miss.parts.length, st) : ''; reqAll.textContent = allPlan.todo.length ? requestsLine(allPlan.parts.length, st) : ''; };
  fillReq();
  checkAi().then((s) => { if (s && s.limit) { st.used = s.used; st.limit = s.limit; fillReq(); } });

  el.append(h('p', { class: 'hint pw-hint', text: 'Translates the English of every page, section, pop-up, flow, published post, linked saved section and the site\'s own words (footer, menus) with Write with AI, a few boxes per request. Names, numbers, links and pictures stay as they are, and your Approved wording is followed. A safety copy is saved first, you see everything that was filled, and Undo puts it all back.' + (withHidden ? ' Hidden parts and drafts are included (the switch below).' : ' Only what visitors can see; tick "Include hidden parts and drafts" below for the rest.') }));

  /* 1. fill what is missing */
  el.append(h('b', { class: 'pw-sub', text: 'Fill all missing Arabic' }),
    h('p', { class: 'hint pw-hint' }, miss.todo.length ? p(miss.todo.length, 'text has', 'texts have') + ' English but no Arabic yet' + (miss.kept.length ? ' (' + miss.kept.length + ' already in Arabic are kept)' : '') + '. ' : 'Every text with English already has its Arabic.', reqMiss),
    h('div', { class: 'pw-acts' }, h('button', { class: 'btn primary sm', type: 'button', disabled: !miss.todo.length, text: 'Fill all missing Arabic from the English' + (miss.todo.length ? ' (' + miss.todo.length + ')' : ''), onclick: () => start('missing') })));

  /* 2. write all Arabic again */
  const ok = h('input', { type: 'checkbox' });
  const goAll = h('button', { class: 'btn sm', type: 'button', disabled: true, text: 'Update all Arabic from the English' + (allPlan.todo.length ? ' (' + allPlan.todo.length + ')' : ''), onclick: () => confirmAll(allPlan.todo.length, allPlan.parts.length, false) });
  ok.addEventListener('change', () => { goAll.disabled = !ok.checked || !allPlan.todo.length; });
  el.append(h('b', { class: 'pw-sub sa-gap', text: 'Update all Arabic' }),
    h('p', { class: 'hint pw-hint' }, 'Writes the Arabic again for all ' + p(allPlan.todo.length, 'text', 'texts') + ' with English, replacing the Arabic that is there now, also Arabic you wrote or corrected yourself. Use it after big changes to the English. ', reqAll),
    h('label', { class: 'toggle pw-over' }, ok, 'I understand the Arabic already written will be replaced'),
    h('div', { class: 'pw-acts' }, goAll));

  /* a stopped "Update all" run */
  if (res) {
    const left = siteArabicPlan(D, SECTION_TYPES, { overwrite: true, hidden: !!res.hidden, done: res.done });
    if (left.todo.length) {
      el.append(h('div', { class: 'sa-resume' },
        h('p', { class: 'pw-sum', text: 'An "Update all Arabic" was stopped with ' + res.done.length + ' of ' + (res.done.length + left.todo.length) + ' texts done. ' + requestsLine(left.parts.length, st) }),
        h('div', { class: 'pw-acts' },
          h('button', { class: 'btn primary sm', type: 'button', text: 'Continue updating (' + left.todo.length + ' left)', onclick: () => start('all', true) }),
          h('button', { class: 'btn sm', type: 'button', text: 'Forget it', onclick: () => { writeResume(null); draw(); } }))));
    } else writeResume(null);
  }
}

function confirmAll(n, req, cont) {
  askConfirm({
    msg: 'Replace the Arabic of ' + p(n, 'text', 'texts') + ' across the whole site with a new translation of the English?\nArabic you wrote or corrected yourself is replaced too. A safety copy is saved first, and Undo puts it back. It takes ' + p(req, 'AI request', 'AI requests') + '.',
    yesLabel: 'Replace all Arabic', noLabel: 'Keep my Arabic',
    yes: () => { start('all', cont); },
  });
}

async function start(mode, cont = false) {
  if (RUN.busy) { toast('Arabic is already being filled.'); return; }
  const D = Store.draft, withHidden = mode === 'all' && cont ? !!(readResume() || {}).hidden : UI.hidden();
  const res = mode === 'all' && cont ? readResume() : null;
  const plan = siteArabicPlan(D, SECTION_TYPES, { overwrite: mode === 'all', hidden: withHidden, done: res ? res.done : null });
  if (!plan.todo.length) { toast('Nothing to translate.'); draw(); return; }
  const st = await checkAi(true);
  if (st.state !== 'ready') { toast(st.message || STATUS_TEXT[st.state] || STATUS_TEXT.error); return; }
  if (st.limit && st.used >= st.limit) { toast('All of today\'s AI requests are used. They reset at midnight (UTC); come back then and press Continue.'); return; }
  const resume = mode === 'all' ? (res || { done: [], hidden: withHidden, at: Date.now() }) : null;
  if (resume) writeResume(resume);
  const S = stopper();
  Object.assign(RUN, { busy: true, mode, line: 'Saving a safety copy first…', pct: 0, stop: false, last: null, halt: () => { RUN.stop = true; S.stop(); } });
  UI.onChange(true); draw();
  const safe = Store.mode === 'db' ? await saveSnapshot(mode === 'all' ? 'Before updating all Arabic' : 'Before filling all missing Arabic', 'auto') : false;
  const parts = plan.parts, before = [], all = { filled: [], failed: [], check: [], words: [] };
  let used = st.used ?? null, limit = st.limit ?? null, error = '';
  const set = (line, pct) => { RUN.line = line; RUN.pct = pct; const b = UI.el && UI.el.querySelector('.pw-bar i'), l = UI.el && UI.el.querySelector('.sa-line'); if (b) b.style.width = pct + '%'; if (l) l.textContent = line; };
  for (let i = 0; i < parts.length; i++) {
    if (RUN.stop) break;
    set('Batch ' + (i + 1) + ' of ' + parts.length + ' · ' + all.filled.length + ' filled so far', Math.round(i / parts.length * 100));
    const { body, keeps } = batchRequest(parts[i], { context: batchContext(parts[i]), ai: Store.draft.ai || {}, glossary: Store.draft.glossary, cfg: Store.draft });
    const line = RUN.line;
    const r = await askAi((b, signal) => callFunction('ai-write', b, { signal }), body, { signal: S.signal, onWait: (t) => set(t, RUN.pct) });
    if (isStopped(r)) break;
    if (!r.ok && isFatal(r)) { error = r.message || 'The AI service didn\'t answer.'; if (r.used != null) used = r.used; parts.slice(i).flat().forEach((b) => all.failed.push({ box: b, why: 'Not sent: ' + error })); break; }
    set(line, RUN.pct);
    if (!r.ok) { parts[i].forEach((b) => all.failed.push({ box: b, why: 'Not written: ' + (r.message || 'the AI didn\'t answer') })); error = 'Some batches got no answer from the AI. Continue tries them again.'; if (i < parts.length - 1) await pause(GAP_MS, S.signal); continue; }
    used = r.used ?? used; limit = r.limit ?? limit;
    keepBefore(parts[i], before);
    const got = applyBatch(parts[i], r.items || {}, keeps, Store.draft.glossary);
    all.filled.push(...got.filled); all.failed.push(...got.failed); all.check.push(...got.check); all.words.push(...got.words);
    if (got.filled.length) { touch(); if (resume) { got.filled.forEach((b) => resume.done.push(boxPrint(b))); writeResume(resume); } }
    if (i < parts.length - 1) await pause(GAP_MS, S.signal);
  }
  const stopped = RUN.stop;
  if (stopped) { const seen = new Set([...all.filled, ...all.failed.map((f) => f.box)]); plan.todo.filter((b) => !seen.has(b)).forEach((b) => all.failed.push({ box: b, why: 'Stopped before this one' })); }
  const unfinished = stopped || !!error;
  if (resume && !unfinished) writeResume(null);
  Object.assign(RUN, { busy: false, stop: false, halt: null, last: { mode, before, safe, all, kept: plan.kept.length, used, limit, error, stopped, unfinished, skipped: plan.skipped } });
  try { updateTop(); } catch { /* studio closed */ }
  UI.onChange(false); draw();
  toast(all.filled.length ? p(all.filled.length, 'text', 'texts') + ' got Arabic. Read it before you publish.' : 'No Arabic was filled.');
}

function drawRunning(el) {
  const stopBtn = h('button', { class: 'btn sm', type: 'button', text: RUN.stop ? 'Stopping…' : 'Stop', title: 'Stops now. The Arabic already filled stays.', disabled: RUN.stop, onclick: () => { if (RUN.halt) RUN.halt(); else RUN.stop = true; stopBtn.disabled = true; stopBtn.textContent = 'Stopping…'; } });
  const bar = h('div', { class: 'pw-bar' }, h('i'));
  bar.firstChild.style.width = RUN.pct + '%';
  el.append(h('b', { class: 'pw-sub', text: RUN.mode === 'all' ? 'Updating all Arabic' : 'Filling all missing Arabic' }), bar,
    h('p', { class: 'hint pw-hint sa-line', text: RUN.line }),
    h('p', { class: 'hint pw-hint', text: 'You can open other tabs meanwhile; it keeps going. Leave the texts below alone until it is done.' }),
    h('div', { class: 'pw-acts' }, stopBtn));
}

function drawResult(el, R) {
  const { mode, before, safe, all, kept, used, limit, error, unfinished } = R;
  const undone = { yes: false };
  const undo = h('button', { class: 'btn sm', type: 'button', text: 'Undo: put the Arabic back as it was', onclick: () => {
    askConfirm({ msg: 'Put back the Arabic of ' + p(before.length, 'text', 'texts') + ' as it was before this run?\nChanges you made to those texts since then are undone too.', yesLabel: 'Undo', noLabel: 'Keep the new Arabic', yes: () => {
      if (undone.yes) return; undone.yes = true; putBack(before);
      if (mode === 'all') writeResume(null);
      touch(); RUN.last = null; toast('The Arabic is back as it was.'); UI.onChange(false); draw();
    } });
  } });
  const done = h('button', { class: 'btn sm', type: 'button', text: 'Done', onclick: () => { RUN.last = null; draw(); } });
  const more = unfinished ? h('button', { class: 'btn primary sm', type: 'button', text: 'Continue', title: 'Carries on with the texts not done yet', onclick: () => { RUN.last = null; start(mode, mode === 'all'); } }) : null;
  el.append(...[h('b', { class: 'pw-sub', text: all.filled.length ? (mode === 'all' ? 'Arabic updated' : 'Missing Arabic filled') : 'No Arabic was filled' }),
    h('p', { class: 'pw-sum', text: summaryLine({ filled: all.filled.length, kept: mode === 'all' ? 0 : kept, failed: all.failed.length }) + '.' }),
    error ? h('p', { class: 'hc-err', role: 'alert', text: error }) : null,
    h('p', { class: 'hint pw-hint', text: [safe ? 'A safety copy is in Site care → Backups and versions.' : '', used != null && limit ? 'AI requests used today: ' + used + ' of ' + limit + '.' : '', unfinished ? 'Continue carries on with the rest' + (error ? ' (after midnight UTC if the daily limit was reached)' : '') + '.' : '', 'Read the Arabic before you publish.'].filter(Boolean).join(' ') }),
    h('div', { class: 'pw-acts' }, more, all.filled.length ? undo : null, done)].filter(Boolean));
  resultLists(el, all);
}
