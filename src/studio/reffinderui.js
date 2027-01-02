/* ================= STUDIO › FIND REFERENCES =================
   Proposed reference pages for a service or Library folder, each with where it comes from; the editor ticks and keeps
   (rules in reffinder.js). finder() sits inside every writing reference (svcrefsui.js refEditor); finderCard() does many
   services at once, in the studio or through a file for Claude or ChatGPT. Proposals wait in this browser only. */
import { h } from './core';
import { Store, callFunction } from './store';
import { askAi, isFatal, isStopped, pause, stopper } from './aicall';
import { card, toast, touch } from './admin';
import { aiOrder } from './aitext';
import { fileHere } from './anyfilepanel';
import { confirmed } from './confirmdlg';
import { labelOf } from './libcats';
import { hostOf, serviceCats, MAX_LINKS } from './svcrefs';
import { FROM, joinFound, keepFound, roomFor, findRequest, wikiUrl, readWiki, requestFile, readAnswer, withoutLinks } from './reffinder';
import { download } from './svcrefsui';
import './reffinder.css';

const GAP_MS = 8000; // the AI service allows 8 requests a minute per editor
const KEY = () => 'dorma.refsfound.' + (Store.siteId || 'main');
let box = null, boxKey = '';
/** Proposals not decided on yet: { serviceId: [found] }, kept in this browser so a reload doesn't lose them. */
function waiting() {
  if (boxKey !== KEY()) { boxKey = KEY(); try { box = JSON.parse(localStorage.getItem(boxKey) || '{}') || {}; } catch { box = {}; } }
  return box;
}
function setWaiting(c, list) {
  const w = waiting(); if (list.length) w[c.id] = list; else delete w[c.id];
  try { localStorage.setItem(KEY(), JSON.stringify(w)); } catch { /* full or blocked: kept until the page closes */ }
}
const add = (c, more) => { const before = (waiting()[c.id] || []).length; setWaiting(c, joinFound(c, waiting()[c.id], more)); return (waiting()[c.id] || []).length - before; };
const nameOf = (c) => labelOf(c) || (c.label && c.label.ar) || c.id;
const btn = (text, onclick, cls = 'btn sm', title = null) => h('button', { type: 'button', class: cls, text, title, onclick });

/* ---------- asking ---------- */
const askFree = (D, c, opt) => askAi((b, signal) => callFunction('ai-write', b, { signal }), findRequest(D, c, { order: aiOrder(D.ai), model: (D.ai && D.ai.model) || 'flash' }), opt);
async function askWiki(c) {
  const L = c.label && typeof c.label === 'object' ? c.label : { en: String(c.label || ''), ar: '' };
  const one = async (words, lang) => { const r = await fetch(wikiUrl(words, lang), { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error('HTTP ' + r.status); return readWiki(await r.json()); };
  const got = await Promise.allSettled([L.en && one(L.en, 'en'), L.ar && one(L.ar, 'ar')].filter(Boolean));
  if (got.length && got.every((g) => g.status === 'rejected')) throw new Error('no answer');
  return got.flatMap((g) => (g.status === 'fulfilled' ? g.value : []));
}
/** Opens the links that came from a file (no AI use). Says how far it got; leaves them as "not tried" when it can't. */
async function tryThem(list, line) {
  const todo = list.flatMap((c) => (waiting()[c.id] || []).filter((x) => x.ok == null).map((x) => ({ c, x })));
  for (let i = 0; i < todo.length; i += 8) {
    line(`Checking that the pages open: ${i} of ${todo.length}…`);
    const part = todo.slice(i, i + 8), r = await callFunction('ai-write', { action: 'checkRefs', urls: part.map((p) => p.x.url) });
    if (!r.ok) { line('The links could not be checked now (' + (r.message || 'no answer') + '). Open them yourself before keeping them.'); return; }
    const by = new Map((r.pages || []).map((p) => [p.asked, p]));
    part.forEach(({ x }) => { const p = by.get(x.url); if (!p) return; x.ok = p.ok; x.note = p.note || ''; if (p.title) x.title = p.title; if (p.ok) x.url = p.url; });
  }
  list.forEach((c) => setWaiting(c, waiting()[c.id] || []));
  line('');
}

/* ---------- the list to tick ---------- */
function foundList(c, changed) {
  const wrap = h('div', { class: 'rf-found' });
  const draw = () => {
    const list = waiting()[c.id] || []; wrap.replaceChildren(); if (!list.length) return;
    const good = list.filter((x) => x.ok !== false), bad = list.filter((x) => x.ok === false), room = roomFor(c);
    const count = h('span', { class: 'hint' }), keep = btn('', () => {
      const r = keepFound(c, list); if (!r.added) return;
      const before = list.slice(); setWaiting(c, joinFound(c, list, [])); touch(); changed(); draw();
      const u = h('div', { class: 'sr-undo', role: 'status' }, h('span', { text: `${r.added} added to ${nameOf(c)}.` + (r.left ? ` ${r.left} had no room: a service keeps ${MAX_LINKS} links.` : '') }),
        btn('Undo', () => { r.undo(); setWaiting(c, before); touch(); changed(); draw(); u.remove(); }));
      wrap.prepend(u);
    }, 'btn sm primary');
    const line = () => { const n = list.filter((x) => x.on).length; keep.textContent = n ? `Keep the ticked ones (${n})` : 'Keep the ticked ones'; keep.disabled = !n || !room;
      count.textContent = !room ? `This one already has ${MAX_LINKS} links. Remove one to add another.` : n > room ? `Room for ${room} more: the first ${room} ticked are kept.` : ''; };
    const row = (x) => {
      const t = h('input', { type: 'checkbox', checked: x.on || null, 'aria-label': 'Keep ' + (x.title || x.url) });
      t.addEventListener('change', () => { x.on = t.checked; setWaiting(c, list); line(); });
      return h('div', { class: 'rf-row' + (x.ok === false ? ' bad' : '') }, h('label', { class: 'rf-tick' }, t),
        h('div', { class: 'rf-what' }, h('b', { dir: 'auto', text: x.title || hostOf(x.url) }), x.why ? h('span', { dir: 'auto', text: x.why }) : null,
          h('small', { text: [hostOf(x.url), 'from ' + FROM[x.from], x.ok === true ? 'opens' : x.ok === false ? x.note || 'did not open' : 'not checked yet'].join(' · ') })),
        h('a', { class: 'btn sm', href: x.url, target: '_blank', rel: 'noopener noreferrer', text: 'Open' }));
    };
    wrap.append(...good.map(row));
    if (bad.length) wrap.append(h('details', { class: 'rf-bad' }, h('summary', { text: `Could not be read or off the subject (${bad.length})` }), h('p', { class: 'hint', text: 'The AI can\'t read these either, so they rarely help. Open one to see for yourself.' }), ...bad.map(row)));
    wrap.append(h('div', { class: 'ai-row' }, keep, btn('Clear this list', () => { setWaiting(c, []); changed(); draw(); }), count));
    line();
  };
  draw();
  return { el: wrap, draw };
}

/** "Find references" inside one service's or folder's writing reference. onKept runs when its links changed. */
export function finder(c, onKept) {
  const D = Store.draft, status = h('p', { class: 'hint', role: 'status' }), list = foundList(c, onKept);
  let run = null;
  const busy = (on) => { [free, wiki].forEach((b) => { b.disabled = on; }); stop.hidden = !on; };
  const free = btn('Find with the free AI', async () => {
    run = stopper(); busy(true); status.textContent = 'Looking, then opening each page. This can take half a minute…';
    const r = await askFree(D, c, { signal: run.signal, onWait: (t) => { status.textContent = t; } }); busy(false);
    if (!r.ok) { status.textContent = isStopped(r) ? 'Stopped.' : r.message || 'The AI did not answer.'; return; }
    const n = add(c, (r.pages || []).map((x) => ({ ...x, from: 'ai' }))), ok = (r.pages || []).filter((x) => x.ok).length;
    status.textContent = n ? `${ok} of ${r.pages.length} pages opened and fit. Tick the ones to keep.` : 'Nothing new this time.'; list.draw();
  });
  const wiki = btn('Search Wikipedia', async () => {
    busy(true); stop.hidden = true; status.textContent = 'Searching…';
    try { const got = await askWiki(c), n = add(c, got); status.textContent = n > 0 ? 'Tick the ones that are really about it.' : got.length ? 'Nothing new this time.' : 'Wikipedia has nothing under this name.'; } catch { status.textContent = 'Wikipedia did not answer. Try again in a moment.'; }
    busy(false); list.draw();
  }, 'btn sm', 'English and Arabic Wikipedia, by the service\'s name. No AI is used.');
  const stop = btn('Stop', () => run && run.stop()); stop.hidden = true;
  return h('div', { class: 'rf-box' }, h('span', { class: 'sr-lbl', text: 'Find reference pages (you choose which to keep; the AI reads them when it writes and never copies them)' }),
    h('div', { class: 'ai-row' }, free, wiki, stop), status, list.el);
}

/* ---------- many services at once ---------- */
export function finderCard(D, redraw) {
  const none = withoutLinks(D), all = serviceCats(D), status = h('p', { class: 'hint', role: 'status' }), say = (t) => { status.textContent = t; };
  const out = h('div', { class: 'rf-many' });
  const byId = (id) => (D.categories || []).find((c) => c && c.id === id);
  const drawOut = () => {
    const ids = Object.keys(waiting()).filter(byId); out.replaceChildren();
    if (!ids.length) return;
    out.append(h('h3', { class: 'rf-h', text: `Waiting for your choice (${ids.length})` }), ...ids.map((id) => {
      const c = byId(id), badge = h('span', { class: 'miss-badge' });
      const count = () => { const n = (waiting()[id] || []).filter((x) => x.ok !== false).length; badge.textContent = n ? n + (n === 1 ? ' page' : ' pages') : 'Done'; }; count();
      const det = h('details', { class: 'st-svc' }, h('summary', {}, h('span', { class: 'st-name' }, h('b', { text: nameOf(c) })), badge));
      det.addEventListener('toggle', () => { if (det.open && det.childNodes.length < 2) det.append(foundList(c, count).el); });
      return det;
    }));
  };
  let run = null;
  const go = btn(`Find for the ${none.length} without links`, async () => {
    const todo = withoutLinks(D).filter((c) => !(waiting()[c.id] || []).length);
    if (!todo.length) { say('Every one of them already has pages waiting below.'); return; }
    if (!await confirmed({ title: 'Find references', noLabel: 'Cancel', msg: `Ask the free AI about ${todo.length} services, one after the other? It uses ${todo.length} of today's AI requests. Nothing is kept until you tick it.`, yesLabel: 'Start' })) return;
    run = stopper(); go.disabled = true; stop.hidden = false; let done = 0, failed = 0, end = '';
    for (const c of todo) {
      say(`${done + failed + 1} of ${todo.length}: ${nameOf(c)}…`);
      const r = await askFree(D, c, { signal: run.signal, onWait: say });
      if (isStopped(r)) { end = 'Stopped. '; break; }
      if (isFatal(r)) { end = (r.message || 'The AI stopped.') + ' '; break; }
      if (r.ok) { done++; add(c, (r.pages || []).map((x) => ({ ...x, from: 'ai' }))); drawOut(); } else failed++;
      if (c !== todo[todo.length - 1] && !await pause(GAP_MS, run.signal)) { end = 'Stopped. '; break; }
    }
    go.disabled = false; stop.hidden = true;
    say(end + `Pages proposed for ${done} services` + (failed ? `, ${failed} did not answer (press again to retry them)` : '') + '.');
  }, 'btn primary');
  go.disabled = !none.length;
  const stop = btn('Stop', () => run && run.stop(), 'btn'); stop.hidden = true;

  /* through a file */
  const which = h('select', { 'aria-label': 'Services in the request' }, h('option', { value: 'none', text: `The ${none.length} without links` }), h('option', { value: 'all', text: `Every service (${all.length})` }),
    ...all.map((c) => h('option', { value: c.id, text: nameOf(c) })));
  if (!none.length) which.value = 'all';
  const asked = () => requestFile(D, which.value === 'none' ? none : which.value === 'all' ? all : [byId(which.value)].filter(Boolean));
  const paste = h('textarea', { rows: 3, placeholder: 'Or paste the answer here', 'aria-label': 'Paste the answer' });
  const read = async (text) => {
    const got = readAnswer(D, text), ok = got.filter((x) => x.id), lost = got.filter((x) => !x.id);
    if (!ok.length) { say(got.length ? 'None of the subjects in this answer is a service or folder of this site.' : 'No links found in this answer. Each subject needs a line like "## Name {#id}" with its links under it.'); return; }
    ok.forEach((x) => add(byId(x.id), x.found)); drawOut(); paste.value = '';
    await tryThem(ok.map((x) => byId(x.id)), say); drawOut();
    if (!status.textContent) say(`Pages for ${ok.length} ${ok.length === 1 ? 'service' : 'services'} are waiting below.`);
    if (lost.length) say(status.textContent + ' Not matched: ' + lost.map((x) => x.head).join(', ') + '.');
  };
  const pick = h('input', { type: 'file', accept: '.md,.markdown,.txt,text/markdown,text/plain', hidden: true });
  pick.addEventListener('change', async () => { const f = pick.files && pick.files[0]; pick.value = ''; if (f) read(await f.text()); });
  drawOut();
  const box = card('Find references',
    h('p', { class: 'hint', text: 'Get proposals for reference pages, see where each one comes from, and keep only the ones you tick. The free AI can\'t search the web: it names pages it knows, and the studio opens each one first. For a real web search, give the request to Claude or ChatGPT and bring the answer back.' }),
    h('div', { class: 'ai-row' }, go, stop), status,
    h('details', { class: 'rf-file' }, h('summary', { text: 'With Claude or ChatGPT (searches the web)' }),
      h('label', { class: 'field' }, h('span', { text: 'Ask about' }), which),
      h('div', { class: 'ai-row' }, btn('Copy the request', async () => { try { await navigator.clipboard.writeText(asked()); toast('Copied. Paste it into Claude or ChatGPT.'); } catch { download(asked(), 'find-references.md'); } }, 'btn'),
        btn('Download it as a file', () => download(asked(), 'find-references.md'), 'btn'), btn('Bring the answer back', () => pick.click(), 'btn primary'), pick),
      paste, h('div', { class: 'ai-row' }, btn('Read the pasted answer', () => { if (paste.value.trim()) read(paste.value); }))),
    out, h('div', { class: 'ai-row' }, btn('Show the services again', redraw, 'btn sm', 'Refresh the list above with the links you kept')));
  fileHere('found', box, (text) => { box.querySelector('.rf-file').open = true; read(text); }); return box;
}
