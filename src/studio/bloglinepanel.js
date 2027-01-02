/* ================= CONTENT PLAN › ARTICLES =================
   The blog line on one screen: write the approved topics, read and approve, put them on the site. Rules: blogline.js.
   A run goes on when another view is opened; every finished article is saved in the plan at once, so a stop loses nothing. */
import { h, uid } from './core';
import { Store, callFunction, scheduleSave, allowed } from './store';
import { askAi, isFatal, isStopped, pause, stopper } from './aicall';
import { Admin, toast, touch, openPanel } from './admin';
import { aiOrder } from './aitext';
import { refsFor, pickCover } from './articlepanel';
import { articleRequest, articleFields, translateSource, bodyFromTranslation, txGet } from './articlemodel';
import { glossaryForRequest } from '../../supabase/functions/ai-write/glossary';
import { Plan, saveTopic } from './contentstore';
import { topicTitle } from './contentplan';
import { toWrite, writeForm, articlePiece, toRead, toPlace, placeArticles, publishDays, blogState, addBlog } from './blogline';

const GAP_MS = 8000;
const R = { run: null, say: '', draw: null, off: new Set(), pick: new Set(), mode: 'draft', start: '', every: 7, length: 'medium', undo: null };
const btn = (text, onclick, cls = '', off = false) => h('button', { type: 'button', class: 'btn sm' + (cls ? ' ' + cls : ''), text, onclick, disabled: off || null });
const day = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const many = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const short = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const redraw = () => { if (R.draw) R.draw(); };

const send = (signal) => (b) => askAi((x, s) => callFunction('ai-write', x, { signal: s }), b, { signal, onWait: (w) => { R.say = w; redraw(); } });
const catName = (D, id) => { const cat = (D.categories || []).find((c) => c && c.id === id); return cat ? { en: txGet(cat.label, 'en'), ar: txGet(cat.label, 'ar') } : { en: '', ar: '' }; };
/** The Arabic of an English article { title, excerpt, body }: { ar } or { ar: null, r: the failed answer }. */
async function arabicOf(D, form, en, signal) {
  const src = translateSource(en), r = await send(signal)(articleRequest({ ...form, topic: en.title, notes: '' }, { ai: D.ai, mode: 'translate', lang: 'ar', from: src, categoryName: catName(D, form.category), glossary: glossaryForRequest(D.glossary, [src.title, src.excerpt, ...src.paragraphs].join('\n')), order: aiOrder(D.ai) }));
  const body = r.ok ? bodyFromTranslation(en.body, r.article.paragraphs) : ''; return body ? { ar: { title: r.article.title, excerpt: r.article.excerpt, body } } : { ar: null, r };
}
/** One article: the English, then the Arabic. Returns a plan piece, or the failed answer. */
async function writeOne(D, t, signal) {
  const form = writeForm(D, Plan.setup, t, { length: R.length }), ref = refsFor(D, form);
  const r = await send(signal)(articleRequest(form, { ai: D.ai, categoryName: catName(D, form.category), svcRef: ref.svc ? ref.svc.text : '', refUrls: ref.urls, glossary: glossaryForRequest(D.glossary, form.topic + '\n' + form.notes), order: aiOrder(D.ai) }));
  if (!r.ok) return r;
  const en = articleFields(r.article); if (!en.title || !en.body) return { ok: false, code: 'empty', message: 'The AI answer was empty.' };
  if (!await pause(GAP_MS, signal)) return { ok: true, piece: articlePiece(t.division, en, null), stopped: true };
  const a = await arabicOf(D, form, en, signal);
  return { ok: true, piece: articlePiece(t.division, en, a.ar), halt: a.r && !a.r.ok && (isFatal(a.r) || isStopped(a.r)) ? a.r : null };
}
async function write(list) {
  const D = Store.draft, run = R.run = stopper(); let done = 0, failed = 0, end = '', why = '';
  for (const t of list) {
    R.say = `${done + failed + 1} of ${list.length}: ${topicTitle(t)}…`; redraw();
    const r = await writeOne(D, t, run.signal);
    if (!r.ok) { if (isStopped(r)) { end = 'Stopped. '; break; } if (isFatal(r)) { end = (r.message || 'The AI stopped.') + ' '; break; } failed++; why = r.message || ''; }
    else {
      const now = Plan.topics.find((x) => x.id === t.id); // the plan may have been read again meanwhile
      if (now && !now.pieces.some((p) => p.kind === 'article' && p.div === t.division)) { now.pieces.push(r.piece); if (!(await saveTopic(now))) { now.pieces.pop(); end = Plan.message + ' '; break; } done++; }
      if (r.stopped || r.halt) { end = (r.halt && r.halt.message) || 'Stopped. '; break; }
    }
    if (t !== list[list.length - 1] && !await pause(GAP_MS, run.signal)) { end = 'Stopped. '; break; }
  }
  R.run = null; R.say = end + many(done, 'article') + ' written' + (failed ? ', ' + failed + ' did not work (' + (why ? why.replace(/\.$/, '') + '; ' : '') + 'press again to retry)' : '') + '. Read them under step 2.'; redraw();
}

/** The Arabic alone, for an article whose translation did not come. */
async function writeArabic(t, p) {
  const D = Store.draft, run = R.run = stopper(), d = p.data; R.say = 'Arabic: ' + topicTitle(t) + '…'; redraw();
  const a = await arabicOf(D, writeForm(D, Plan.setup, t), { title: d.title.en, excerpt: d.summary.en, body: d.body.en }, run.signal);
  const now = Plan.topics.find((x) => x.id === t.id), q = now && now.pieces.find((x) => x.kind === 'article' && x.div === p.div);
  if (a.ar && q && !q.data.body.ar.trim()) { q.data.title.ar = q.data.title.ar || a.ar.title; q.data.summary.ar = q.data.summary.ar || a.ar.excerpt; q.data.body.ar = a.ar.body; R.say = (await saveTopic(now)) ? 'Arabic written.' : Plan.message; }
  else R.say = (a.r && a.r.message) || 'The Arabic did not match the English. Try again.';
  R.run = null; redraw();
}

/** The Articles view. div = the division whose articles go to this site; open(id) shows one topic. */
export function articlesView(el, { div, open, avoid }) {
  const box = h('div', { class: 'cpl-list' }), edit = !Admin.readOnly, may = edit && allowed('social', 'publish'); el.append(box);
  R.draw = () => { if (box.isConnected || !box.childNodes.length) draw(); };
  const tick = (key, label, small, on, set) => { const i = h('input', { type: 'checkbox', 'aria-label': label }); i.checked = on; i.disabled = !edit || !!R.run; i.addEventListener('change', () => { set(i.checked); draw(); }); return h('label', { class: 'cpl-in-row' }, i, h('span', { class: 'cpl-w' }, h('b', { text: label }), small ? h('small', { text: small }) : null)); };
  const step = (title, hint, ...rest) => h('section', { class: 'card-a' }, h('h2', { text: title }), h('p', { class: 'hint', text: hint }), ...rest);
  function draw() {
    const D = Store.draft, w = toWrite(Plan.topics, div), rd = toRead(Plan.setup, Plan.topics, div, avoid), pl = toPlace(D, Plan.topics, div), st = blogState(D);
    box.replaceChildren();

    /* the page they appear on */
    if (!st.page || !st.home) box.append(h('div', { class: 'cpl-topic' }, h('span', { class: 'cpl-w' }, h('b', { text: !st.page ? 'This site has no page for its articles yet' : 'The home page shows no articles yet' }), h('small', { text: !st.page ? 'Adds an Articles page to the menu' + (st.home ? '' : ' and the three latest to the home page') + '. Move or change them like any section.' : 'Adds the three latest before its last section.' })),
      edit ? btn(!st.page ? 'Add the blog page' : 'Add them to the home page', () => { const r = addBlog(D, () => uid('s')); R.undo = r.undo; touch(); toast(r.page ? 'Articles page added to the draft.' : 'Added to the home page.'); draw(); }, 'primary') : null));
    if (R.undo) box.append(h('div', { class: 'sr-undo' }, h('span', { text: 'The blog page is in the draft. Visitors see it after Publish.' }), btn('Undo', () => { R.undo(); R.undo = null; touch(); draw(); })));

    /* 1 */
    const on = (x) => (x.needs ? R.pick.has(x.t.id) : !R.off.has(x.t.id)), go = w.filter(on);
    const len = h('select', { 'aria-label': 'Length' }, ...[['short', 'Short'], ['medium', 'Medium'], ['long', 'Long']].map(([k, l]) => h('option', { value: k, text: l }))); len.value = R.length; len.addEventListener('change', () => { R.length = len.value; });
    box.append(step('1. Write the approved topics', 'The free AI writes each one in English from the topic, its service\'s references and the company fact sheet, then puts it into Arabic: two requests for each article.',
      w.length ? h('div', { class: 'cpl-rows' }, ...w.map((x) => tick(x.t.id, topicTitle(x.t), x.needs ? 'Waiting for: ' + x.needs : x.t.brief.en, on(x), (v) => { const S = x.needs ? R.pick : R.off; if (v === !!x.needs) S.add(x.t.id); else S.delete(x.t.id); })))
        : h('p', { class: 'cpl-say', text: Plan.topics.some((t) => t.division === div && t.status === 'idea') ? 'No approved topic is waiting for an article. Approve some under Topics.' : 'No topics yet. Suggest some under Topics, or bring in a file.' }),
      h('div', { class: 'cpl-row' }, edit && w.length ? len : null, edit && w.length ? btn(go.length ? 'Write ' + many(go.length, 'article') : 'Tick the ones to write', () => void write(go.map((x) => x.t)), 'primary', !go.length || !!R.run) : null, R.run ? btn('Stop', () => R.run && R.run.stop()) : null, h('p', { class: 'cpl-say', role: 'status', text: R.say }))));

    /* 2 */
    const ready = rd.filter((x) => !x.stop.length);
    box.append(step('2. Read and approve', 'Open one to read English beside Arabic and change any word. One with something missing can\'t be approved.',
      rd.length ? h('div', { class: 'cpl-rows' }, ...rd.map((x) => h('div', { class: 'cpl-topic' }, h('span', { class: 'cpl-w' }, h('b', { text: x.p.data.title.en || topicTitle(x.t) }), h('small', { class: x.stop.length ? 'cpl-bad' : '', text: x.stop.length ? x.stop.join('. ') : x.look.length ? 'Worth a look: ' + x.look.join('. ') : 'Complete' })), edit && x.p.data.body.en.trim() && !x.p.data.body.ar.trim() ? btn('Write its Arabic', () => void writeArabic(x.t, x.p), '', !!R.run) : null, btn('Read', () => open(x.t, div))))) : h('p', { class: 'cpl-say', text: 'Nothing to read.' }),
      may && ready.length ? h('div', { class: 'cpl-row' }, btn('Approve the ' + many(ready.length, 'complete one'), async () => {
        let n = 0; for (const x of ready) { x.p.status = 'approved'; if (await saveTopic(x.t)) n++; else { x.p.status = 'draft'; toast(Plan.message); break; } } if (n) toast(many(n, 'article') + ' approved'); draw();
      }, 'primary')) : null));

    /* 3 */
    const mode = h('select', { 'aria-label': 'How they go on the site' }, h('option', { value: 'draft', text: 'As drafts, I publish each one' }), h('option', { value: 'dates', text: 'Each on its own day, by itself' })); mode.value = R.mode; mode.addEventListener('change', () => { R.mode = mode.value; draw(); });
    const start = h('input', { type: 'date', value: R.start || day(), min: day(), 'aria-label': 'First day' }); start.addEventListener('change', () => { R.start = start.value; draw(); });
    const every = h('input', { type: 'number', min: 1, max: 60, value: R.every, 'aria-label': 'Days between articles', style: 'width:5em' }); every.addEventListener('change', () => { R.every = Math.max(1, Math.min(60, Math.round(+every.value) || 7)); draw(); });
    const dates = R.mode === 'dates' ? publishDays(pl.length, R.start || day(), R.every) : [];
    box.append(step('3. Put them on the site', 'Each one goes into News and articles with its service, and a cover picture from that service\'s Library pictures when there is one.',
      pl.length ? h('div', { class: 'cpl-rows' }, ...pl.map((x, i) => h('div', { class: 'cpl-topic' }, h('span', { class: 'cpl-w' }, h('b', { text: x.p.data.title.en || topicTitle(x.t) }), dates[i] ? h('small', { text: 'Appears on ' + short(dates[i]) }) : null)))) : h('p', { class: 'cpl-say', text: 'No approved article is waiting.' }),
      pl.length && edit ? h('div', { class: 'cpl-row' }, mode, ...(R.mode === 'dates' ? [h('label', { class: 'cpl-row' }, 'First day', start), h('label', { class: 'cpl-row' }, 'then every', every, 'days')] : []),
        btn('Make ' + many(pl.length, 'article'), async () => {
          const made = placeArticles(D, pl, { mode: R.mode, start: R.start, every: R.every, today: day(), id: () => uid('p'), cover: (c, seed) => pickCover(D, c, seed) }); scheduleSave(); touch();
          for (const m of made) { m.p.sent = { ref: m.post.id, at: day() }; if (!(await saveTopic(m.t))) { toast(Plan.message); break; } }
          R.say = ''; toast(many(made.length, 'article') + (R.mode === 'dates' ? ' made, each with its day. Press Publish once so the site has them.' : ' made as drafts in News and articles.')); draw();
        }, 'primary')) : null,
      h('div', { class: 'cpl-row' }, btn('Open News and articles', () => openPanel('blog'), 'ghost'))));
  }
  draw();
}
