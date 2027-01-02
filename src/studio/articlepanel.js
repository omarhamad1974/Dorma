/* ================= STUDIO › NEWS AND ARTICLES › CREATE AN ARTICLE =================
   1. The "Create an article" card: type, tone, length, category, topic, notes and a main link. The AI writes the title, the
      short text and the article in English (ai-write action articleWrite), from the category's own writing reference,
      the global reference links and the main link, in the studio's article template (headings, lists, a closing line, tags), then puts it into Arabic. A cover
      picture is picked from the category's Library pictures. "Suggest topics" gives ideas the site has no article about yet.
   2. The Sections card, on every post: each paragraph is a section with its own AI button; between sections the editor can
      insert a Library picture or video, a button or link, or a picture picked from the category. Pictures and buttons go
      into the post's body ([[id|caption]] and [[button:Label|target]]), so nothing else in the site changes.
   3. "Translate to Arabic": one press puts the English title, short text and sections into Arabic, section for section.
   The live preview window (live preview, top of the studio) follows the post and updates on every change.
   Plain rules are in articlemodel.js (tested in tests/article.test.ts). */
import './article.css';
import { h, uid, plain, mediaNode } from './core';
import { Store, callFunction } from './store';
import { IC, card, toast, touch, openPanel, categorySelect, libBrowser, Admin } from './admin';
import { aiButton, checkAi, aiEnabled } from './ai';
import { STATUS_TEXT, TUNE, aiOrder, viaNote, pickRefs } from './aitext';
import { svcFor } from './svcrefsui';
import { makePicker, rulePool } from './smartfill';
import { askAi, stopper } from './aicall';
import { isServiceCat } from './libcats';
import { lengthsLink } from './lengthspanel';
import { askConfirm } from './confirmdlg';
import { glossaryForRequest } from '../../supabase/functions/ai-write/glossary';
import { ARTICLE_TYPES, ARTICLE_LENGTHS, ARTICLE_LAYOUTS, FORM_BLANK, lengthHint, topicsRequest, cleanForm, kindFor, normalizeLink, mergeRefs, refSummary, articleRequest,
  sectionsOf, insertBlock, replaceBlock, removeBlock, moveBlock, changeBoth, mediaToken, buttonToken, articleFields, translateSource,
  bodyFromTranslation, txGet, txSet, wordCount, madeNote, slugFor } from './articlemodel';

const TONES = TUNE.tone.options;                    // [key, label, rule]
const AS = { form: null, lang: 'en', busy: false, msg: '', topics: [], stop: null };
const todayIso = () => new Date().toISOString().slice(0, 10);
const siteL = () => (Store.draft.site && Store.draft.site.languages) || 'en';
const isBoth = () => siteL() === 'both';
const catNames = (D, id) => { const c = (D.categories || []).find((x) => x && x.id === id); return c ? { en: txGet(c.label, 'en'), ar: txGet(c.label, 'ar') } : { en: '', ar: '' }; };
const catName = (D, id) => { const n = catNames(D, id); return n.en || n.ar || id; };

function formState(D) {
  if (!AS.form) AS.form = cleanForm({ ...(D.ai && D.ai.article), topic: '', notes: '', link: '' }, TONES.map((t) => t[0]));
  return AS.form;
}
/** The choices kept for next time (the topic, notes and link are for one article only). */
function remember(D) {
  const f = AS.form; D.ai = D.ai || {}; D.ai.article = { type: f.type, tone: f.tone, length: f.length, layout: f.layout, arabic: f.arabic, category: f.category }; touch();
}

/* ---------- what the AI will use ---------- */
export function refsFor(D, form) {
  const svc = svcFor(D, { pick: form.category || '', text: form.topic });
  const parts = { main: form.link, category: svc ? svc.urls : [], global: pickRefs(D.ai.refs || [], '') };
  return { svc, parts, urls: mergeRefs(parts), sum: refSummary(parts) };
}
function usedLine(D, form) {
  const R = refsFor(D, form), bits = [], S = R.sum;
  if (S.main) bits.push('your main link');
  if (R.svc) bits.push('the ' + R.svc.names[0] + ' reference (brief' + (S.category ? ' and ' + S.category + (S.category === 1 ? ' link' : ' links') : '') + ')');
  if (S.global) bits.push(S.global + ' global reference ' + (S.global === 1 ? 'link' : 'links'));
  if (!bits.length) return 'No references yet: the AI will use the topic, your notes and the brand notes. Add references under Writing help → AI writer (global) or in a category\'s "Writing reference for the AI".';
  return 'The AI will use ' + bits.join(', ') + '.' + (S.over ? ' It reads 3 pages at most, your main link first (' + S.over + ' left out).' : '');
}
function pictureLine(D, form) {
  if (!form.category) return 'Choose a category to get its references and a cover picture from its Library pictures.';
  const n = rulePool(D, { cats: [form.category], kinds: 'image' }).length;
  return n ? 'The cover picture is picked from ' + catName(D, form.category) + ' (' + n + (n === 1 ? ' picture' : ' pictures') + ', ones not used yet first). You can change it after.'
    : 'There are no pictures in ' + catName(D, form.category) + ' yet, so the article starts without a cover. Add some in the Library, or pick one by hand after.';
}
export function pickCover(D, category, seed) {
  if (!category) return '';
  const rule = { cats: [category], kinds: 'image', order: 'shuffle', unusedFirst: true, seed };
  const n = rulePool(D, rule).length; if (!n) return '';
  return makePicker(D).take(rule, 1)[0] || '';
}

/* ---------- writing ---------- */
async function aiReady() {
  if (!aiEnabled()) return 'AI writing is switched off (Writing help → AI writer).';
  const st = await checkAi(); return st.state === 'ready' ? '' : (STATUS_TEXT[st.state] || 'AI writing is not ready.') + (st.message ? ' ' + st.message : '');
}
/** One request with retries; the Stop button (AS.stop) cancels it at once. */
const ask = (body, say) => askAi((b, signal) => callFunction('ai-write', b, { signal }), body, { signal: AS.stop && AS.stop.signal, onWait: say });
const failText = (r) => (r && r.message) || 'The AI could not write this. Try again in a moment.';

/** Writes the English article and either makes a new post (into = null) or replaces the English parts of one. */
async function writeEnglish(D, form, into, say) {
  const why = await aiReady(); if (why) { say(why); return null; }
  const R = refsFor(D, form), topic = form.topic.trim();
  const body = articleRequest(form, { ai: D.ai, mode: 'write', lang: 'en', categoryName: catNames(D, form.category), svcRef: R.svc ? R.svc.text : '', refUrls: R.urls,
    glossary: glossaryForRequest(D.glossary, [topic, form.notes].join('\n')), order: aiOrder(D.ai) });
  const r = await ask(body, say);
  if (!r || !r.ok) { say(failText(r)); return null; }
  const a = articleFields(r.article), L = siteL();
  if (!a.title || !a.body) { say('The AI answer was empty. Try again.'); return null; }
  let p = into;
  if (!p) {
    const taken = D.posts.map((x) => x.slug || x.id);
    p = { id: uid('p'), slug: slugFor(a.title, taken), kind: kindFor(form.type), title: '', date: todayIso(), category: form.category || '', tags: [], author: (D.site && D.site.brand) || '',
      cover: pickCover(D, form.category, topic), excerpt: '', body: '', published: false, publishAt: '', hideAt: '' };
    D.posts.push(p);
  }
  p.title = txSet(into ? p.title : '', 'en', a.title, L); p.excerpt = txSet(into ? p.excerpt : '', 'en', a.excerpt, L); p.body = txSet(into ? p.body : '', 'en', a.body, L);
  if (into && L !== 'en') { p.title.ar = ''; p.excerpt.ar = ''; p.body.ar = ''; }       // the Arabic belonged to the old English
  if (a.tags.length && !(p.tags || []).length) p.tags = a.tags;
  p.made = madeNote(form);
  const notes = (r.notes || []).filter(Boolean);
  return { post: p, via: viaNote(r), notes, refs: (r.refs || []).length };
}

/** Puts the English article into Arabic, section for section. */
async function translateArabic(D, p, say) {
  const src = translateSource(p);
  if (!src.title && !src.excerpt && !src.paragraphs.length) { say('Write the English article first.'); return false; }
  const why = await aiReady(); if (why) { say(why); return false; }
  const m = p.made || {}, form = { ...FORM_BLANK(), type: m.type || 'news', tone: m.tone || 'auto', length: m.length || 'medium', layout: m.layout || 'headings', topic: m.topic || src.title };
  const r = await ask(articleRequest(form, { ai: D.ai, mode: 'translate', lang: 'ar', from: src, categoryName: catNames(D, p.category),
    glossary: glossaryForRequest(D.glossary, [src.title, src.excerpt, ...src.paragraphs].join('\n')), order: aiOrder(D.ai) }), say);
  if (!r || !r.ok) { say(failText(r)); return false; }
  const a = r.article, ar = bodyFromTranslation(txGet(p.body, 'en'), a.paragraphs), L = siteL();
  if (!ar) { say('The Arabic came back with a different number of sections. Press Translate again.'); return false; }
  p.title = txSet(p.title, 'ar', a.title, L); p.excerpt = txSet(p.excerpt, 'ar', a.excerpt, L); p.body = txSet(p.body, 'ar', ar, L);
  return true;
}

/** Five ideas for the chosen service (or for any service), leaving out what the site already has an article about. */
async function suggestTopics(D, form, hint, say) {
  const why = await aiReady(); if (why) { say(why); return null; }
  const svc = svcFor(D, { pick: form.category || '', text: '' });
  const services = (D.categories || []).filter((c) => c && c.id && !c.off && isServiceCat(D, c.id)).map((c) => catName(D, c.id));
  const r = await ask(topicsRequest(D, { ai: D.ai, categoryName: catNames(D, form.category), svcRef: form.category && svc ? svc.text : '', services, hint, order: aiOrder(D.ai) }), say);
  if (!r || !r.ok) { say(failText(r)); return null; }
  return r.topics || [];
}

/* ================= THE "CREATE AN ARTICLE" CARD ================= */
export function articleCard() {
  const D = Store.draft, F = formState(D), box = h('div', { class: 'ar-make' });
  const status = h('p', { class: 'hint ar-status', role: 'status', text: AS.msg });
  const used = h('p', { class: 'hint ar-info' }), pic = h('p', { class: 'hint ar-info' });
  const info = () => { used.textContent = usedLine(D, F); pic.textContent = pictureLine(D, F); };
  const say = (t) => { AS.msg = t; status.textContent = t; };
  const field = (label, el, hint, wide) => h('div', { class: 'field' + (wide ? ' wide' : '') }, h('label', { text: label }), ...[].concat(el), hint ? h('span', { class: 'hint', text: hint }) : null);
  const sel = (key, list, hintFn) => {
    const s = h('select', { 'aria-label': key }, ...list.map(([k, l]) => h('option', { value: k, text: l, selected: F[key] === k })));
    const hint = h('span', { class: 'hint', text: hintFn(F[key]) });
    s.addEventListener('change', () => { F[key] = s.value; hint.textContent = hintFn(s.value); remember(D); });
    return { s, hint };
  };
  const type = sel('type', ARTICLE_TYPES.map((t) => [t[0], t[1]]), (k) => (ARTICLE_TYPES.find((t) => t[0] === k) || [])[3] || '');
  const tone = sel('tone', TONES.map((t) => [t[0], t[1]]), (k) => (k === 'auto' ? 'The company’s voice, from the fact sheet and your notes.' : ''));
  const len = sel('length', ARTICLE_LENGTHS.map((l) => [l[0], l[1]]), (k) => lengthHint(D.ai, k, F.layout));
  const layout = sel('layout', ARTICLE_LAYOUTS.map((l) => [l[0], l[1]]), (k) => (ARTICLE_LAYOUTS.find((l) => l[0] === k) || [])[2] || '');
  layout.s.addEventListener('change', () => { len.hint.textContent = lengthHint(D.ai, F.length, F.layout); });
  const catSel = categorySelect(F.category, (v) => { F.category = v; AS.topics = []; drawIdeas(); remember(D); info(); }, { allLabel: 'No category', placeholder: 'Choose a category…' });
  const topic = h('input', { type: 'text', value: F.topic, placeholder: 'e.g. New laser cutting machine now in our workshop', 'aria-label': 'Topic', maxlength: 300 });
  topic.addEventListener('input', () => { F.topic = topic.value; });
  topic.addEventListener('change', info);
  const notes = h('textarea', { rows: 3, placeholder: 'Facts to use: names, dates, numbers you want mentioned. The AI never makes these up.', 'aria-label': 'Notes' }); notes.value = F.notes;
  notes.addEventListener('input', () => { F.notes = notes.value; });
  const link = h('input', { type: 'text', value: F.link, placeholder: 'https://… (a page the article is about)', 'aria-label': 'Main reference link' });
  link.addEventListener('input', () => { F.link = link.value; });
  link.addEventListener('change', () => { const u = normalizeLink(link.value); if (link.value.trim() && !u) say('That main link is not a web address, so it will not be used.'); info(); });
  /* ----- topic ideas ----- */
  const ideas = h('div', { class: 'ar-ideas' });
  const drawIdeas = () => {
    ideas.replaceChildren(...AS.topics.map((t) => h('button', { type: 'button', class: 'ar-idea' + (F.topic === t.topic ? ' on' : ''), 'aria-pressed': String(F.topic === t.topic), onclick: () => {
      F.topic = t.topic; topic.value = t.topic; if (F.type !== t.type) { F.type = t.type; type.s.value = t.type; type.s.dispatchEvent(new Event('change')); }
      drawIdeas(); info(); } }, h('b', { text: t.topic }), t.why ? h('span', { text: t.why }) : null)));
    ideas.hidden = !AS.topics.length;
  };
  const suggest = h('button', { class: 'btn sm', type: 'button', text: 'Suggest topics', title: 'Ideas for this service that the site has no article about yet' });
  suggest.addEventListener('click', () => busy(suggest, 'Thinking of topics…', async () => {
    const typed = F.topic.trim(), hint = AS.topics.some((t) => t.topic === typed) ? '' : typed;
    const got = await suggestTopics(D, F, hint, say); if (!got) return;
    AS.topics = got; drawIdeas(); say('Pick a topic, change it if you like, then press Write the article.');
  }));
  const both = isBoth(), ar = h('input', { type: 'checkbox', checked: F.arabic || null });
  ar.addEventListener('change', () => { F.arabic = ar.checked; remember(D); });

  /* ----- one request at a time, with Stop ----- */
  const stop = h('button', { class: 'btn', type: 'button', text: 'Stop', hidden: true, onclick: () => { if (AS.stop) AS.stop.stop(); } });
  async function busy(btn, msg, fn) {
    if (AS.busy) return;
    AS.busy = true; AS.stop = stopper(); go.disabled = suggest.disabled = true; stop.hidden = false; say(msg);
    try { await fn(); } finally { AS.busy = false; AS.stop = null; go.disabled = suggest.disabled = false; stop.hidden = true; }
  }
  const go = h('button', { class: 'btn primary', type: 'button', html: IC.plus + 'Write the article' });
  go.addEventListener('click', async () => {
    if (AS.busy) return;
    if (!F.topic.trim()) { say('What is the article about? Write the topic first.'); topic.focus(); return; }
    let res = null, arabic = '';
    await busy(go, 'Reading the references and writing the English… this takes up to a minute.', async () => {
      res = await writeEnglish(D, F, null, say); if (!res) return;
      touch();                                               // the English is kept whatever happens to the Arabic
      if (!both || !F.arabic) return;
      say('The English is ready. Now the Arabic…');
      let why = '';
      arabic = (await translateArabic(D, res.post, (t) => { why = t; say(t); })) ? 'The Arabic is ready too: switch to it above the sections.'
        : 'The Arabic is not there yet (' + why.replace(/\.$/, '') + '). Press Translate to Arabic under Article sections.';
    });
    if (!res) return;
    const p = res.post;
    AS.topics = [];
    AS.lang = 'en'; AS.msg = 'Done. The article is a draft (not published). Tune anything below; the live preview follows your changes.' + (arabic ? ' ' + arabic : '') + (res.notes.length ? ' ' + res.notes.join(' ') : '') + (res.via ? ' ' + res.via : '');
    F.topic = ''; F.notes = ''; F.link = '';
    Admin.sel.blog = p.id; touch(); openPanel('blog'); if (Admin.openLive) Admin.openLive();
  });
  box.append(
    h('p', { class: 'adm-intro', text: 'Choose a service and press Suggest topics, or type your own topic. The AI writes the title, the short text, the article and its tags, in English and then Arabic, using the category\'s own writing reference, your general references and the main link. It starts as a draft: you see it, tune it and publish it.' }),
    h('div', { class: 'fields' }, field('Type', [type.s, type.hint], null), field('Tone', [tone.s, tone.hint], null), field('Length', [len.s, len.hint], null), field('Layout', [layout.s, layout.hint], null), field('Category (service)', catSel, null)),
    h('div', { class: 'row ar-suggest' }, suggest, h('span', { class: 'hint', text: 'Five ideas your site has no article about yet. Type a word or two in Topic first to steer them.' })), ideas,
    h('div', { class: 'fields' }, field('Topic', topic, 'One line: what is it about?', true), field('Notes (optional)', notes, null, true), field('Main reference link (optional)', link, 'Read first, together with the category\'s and the global references.', true)),
    both ? h('label', { class: 'toggle ar-both' }, ar, h('span', { text: 'Write the Arabic too' })) : null,
    used, pic, h('div', { class: 'row ar-go' }, go, stop), status, lengthsLink(['artShort', 'artMedium', 'artLong']));
  info(); drawIdeas();
  return card('Create an article with AI', box);
}

/* ================= THE SECTIONS CARD (every post) ================= */
export function articleSectionsCard(p) {
  const D = Store.draft, L = () => siteL(), box = h('div', { class: 'ar-ed' });
  const lang = () => (isBoth() ? AS.lang : L() === 'ar' ? 'ar' : 'en');
  const get = () => txGet(p.body, lang());
  const apply = (fn) => { const r = changeBoth(p.body, lang(), L(), fn); p.body = r.body; touch(); return r; };
  const setText = (t) => { p.body = txSet(p.body, lang(), t, L()); touch(); };
  const say = (t) => { AS.msg = t; const el = box.querySelector('.ar-status'); if (el) el.textContent = t; };
  const refresh = () => openPanel('blog');

  /* ----- inserting ----- */
  const insertAt = (i, tokenFor) => { apply((t, l) => insertBlock(t, i, tokenFor(l))); draw(); };
  const closeDrawer = (dr) => { dr.hidden = true; dr.textContent = ''; };
  const pickMedia = (i, dr) => {
    dr.textContent = ''; dr.hidden = false;
    dr.append(libBrowser({ kinds: ['image', 'video', 'scene'], noun: 'pictures and videos', onPick: (m) => { closeDrawer(dr); insertAt(i, () => mediaToken(m.id, '')); }, onClose: () => closeDrawer(dr) }));
  };
  const buttonForm = (i, dr) => {
    dr.textContent = ''; dr.hidden = false;
    const two = isBoth();
    const en = h('input', { type: 'text', placeholder: 'Button words, e.g. Request a quote', 'aria-label': 'Button words' });
    const ar = two ? h('input', { type: 'text', dir: 'rtl', placeholder: 'الكلمات بالعربية', 'aria-label': 'Button words in Arabic' }) : null;
    const to = h('select', { 'aria-label': 'Where it goes' }, h('option', { value: '', text: 'A web address…' }), ...(D.pages || []).filter((x) => x && x.id).map((x) => h('option', { value: x.id, text: 'Page: ' + (plain(x.title) || x.id) })));
    const url = h('input', { type: 'text', placeholder: 'https://…', 'aria-label': 'Web address' });
    to.addEventListener('change', () => { url.hidden = !!to.value; });
    const msg = h('span', { class: 'hint' });
    const ok = h('button', { type: 'button', class: 'btn sm primary', text: 'Insert button' });
    ok.addEventListener('click', () => {
      const words = { en: en.value.trim(), ar: ar ? ar.value.trim() : '' };
      let target = to.value; if (!target) { const u = normalizeLink(url.value).replace(/^http:/i, 'https:'); target = u; }
      if (!(words.en || words.ar)) { msg.textContent = 'Write the words on the button.'; return; }
      if (!target) { msg.textContent = 'Choose a page or type a web address.'; return; }
      closeDrawer(dr); insertAt(i, (l) => buttonToken(words[l] || words.en || words.ar, target));
    });
    dr.append(h('div', { class: 'fields ar-btnform' }, h('div', { class: 'field' }, h('label', { text: 'Words' }), en), ar ? h('div', { class: 'field' }, h('label', { text: 'Words (Arabic)' }), ar) : null,
      h('div', { class: 'field' }, h('label', { text: 'Goes to' }), to, url)), h('div', { class: 'row' }, ok, h('button', { type: 'button', class: 'btn sm', text: 'Cancel', onclick: () => closeDrawer(dr) }), msg));
  };
  const autoPic = (i) => {
    const cat = p.category || (AS.form && AS.form.category) || '';
    if (!cat) { say('Choose a category for this post first (Post card above), then pictures can come from it.'); return; }
    const rule = { cats: [cat], kinds: 'image', order: 'shuffle', unusedFirst: true, seed: (p.slug || p.id) + i };
    const n = rulePool(D, rule).length; if (!n) { say('There are no pictures in ' + catName(D, cat) + ' yet. Add some in the Library.'); return; }
    const inBody = new Set(['en', 'ar'].flatMap((l) => sectionsOf(txGet(p.body, l)).filter((s) => s.type === 'media').map((s) => s.id)));
    const order = makePicker(D).take(rule, n), id = order.find((x) => x !== p.cover && !inBody.has(x)) || order[0];
    insertAt(i, () => mediaToken(id, ''));
  };
  const slot = (i) => {
    const dr = h('div', { class: 'ar-drawer', hidden: true });
    const b = (label, fn, title) => h('button', { type: 'button', class: 'btn sm', text: label, title, onclick: fn });
    return h('div', { class: 'ar-slot' }, h('div', { class: 'ar-slotbar' }, h('span', { class: 'ar-plus', 'aria-hidden': 'true', text: '＋ Insert' }),
      b('Text', () => insertAt(i, () => (lang() === 'ar' ? 'فقرة جديدة. اكتب هنا.' : 'New paragraph. Write here.')), 'A new written section'),
      b('Picture or video', () => pickMedia(i, dr), 'Pick from the Library'),
      b('Button or link', () => buttonForm(i, dr), 'A button to a page or a web address'),
      b('Picture from the category', () => autoPic(i), 'The site picks one from the category\'s Library pictures')), dr);
  };

  /* ----- one section ----- */
  const controls = (k, n, remove) => h('div', { class: 'ar-ctl' },
    h('button', { type: 'button', class: 'btn sm', text: '↑', title: 'Move up', 'aria-label': 'Move up', disabled: k === 0, onclick: () => { apply((t) => moveBlock(t, k, -1)); draw(); } }),
    h('button', { type: 'button', class: 'btn sm', text: '↓', title: 'Move down', 'aria-label': 'Move down', disabled: k === n - 1, onclick: () => { apply((t) => moveBlock(t, k, 1)); draw(); } }),
    h('button', { type: 'button', class: 'btn sm danger', text: 'Delete', onclick: () => askConfirm({ msg: remove, yesLabel: 'Delete', yes: () => { apply((t) => removeBlock(t, k)); draw(); } }) }));
  const textSection = (s, k, n) => {
    const wrap = h('div', { class: 'ar-sec ar-text', 'data-n': String(k + 1) });
    const ta = h('textarea', { rows: Math.max(3, Math.min(10, Math.ceil(s.text.length / 80))), 'aria-label': 'Section ' + (k + 1), dir: lang() === 'ar' ? 'rtl' : null, spellcheck: 'true' }); ta.value = s.text;
    ta.addEventListener('input', () => { if (ta.value.trim()) setText(replaceBlock(get(), k, ta.value)); });
    ta.addEventListener('change', () => { if (!ta.value.trim()) { apply((t) => removeBlock(t, k)); draw(); } });
    const other = lang() === 'en' ? 'ar' : 'en', mine = sectionsOf(get()), theirs = sectionsOf(txGet(p.body, other));
    const aligned = isBoth() && theirs.length === mine.length && theirs[k] && theirs[k].type === 'text';
    const langs = aligned ? ['en', 'ar'] : [lang()];
    const ctx = { label: 'Section ' + (k + 1), group: plain(p.title) || 'Article', kind: 'area', key: 'body', langs, root: wrap, obj: p,
      get: () => { const o = {}; o[lang()] = ta.value; if (aligned) o[other] = theirs[k].text; return o; },
      set: (val) => { Object.keys(val).forEach((l) => { const cur = txGet(p.body, l); p.body = txSet(p.body, l, replaceBlock(cur, k, String(val[l] || '').trim() || (sectionsOf(cur)[k] || {}).block || ''), L()); }); touch(); draw(); } };
    wrap.append(h('div', { class: 'ar-head' }, h('b', { text: 'Section ' + (k + 1) }), h('span', { class: 'hint', text: s.text.split(/\s+/).filter(Boolean).length + ' words' }), aiButton(ctx), controls(k, n, 'Delete this section? Its text is removed.')), ta);
    return wrap;
  };
  const mediaSection = (s, k, n) => {
    const m = (D.media || []).find((x) => x.id === s.id), wrap = h('div', { class: 'ar-sec ar-media' });
    const thumb = h('div', { class: 'ar-thumb' }, (m && mediaNode(D, s.id, { w: 360, hh: 200 })) || h('span', { class: 'hint', text: 'This picture is no longer in the Library' }));
    const cap = h('input', { type: 'text', value: s.caption, placeholder: 'Caption (optional)', 'aria-label': 'Caption' });
    cap.addEventListener('change', () => { setText(replaceBlock(get(), k, mediaToken(s.id, cap.value))); });
    wrap.append(h('div', { class: 'ar-head' }, h('b', { text: m && m.kind === 'video' ? 'Video' : 'Picture' }), h('span', { class: 'hint', text: m ? plain(m.label) : '' }), controls(k, n, 'Delete this picture from the article? The Library keeps the file.')), thumb, cap);
    return wrap;
  };
  const buttonSection = (s, k, n) => {
    const wrap = h('div', { class: 'ar-sec ar-button' });
    const label = h('input', { type: 'text', value: s.label, 'aria-label': 'Button words', dir: lang() === 'ar' ? 'rtl' : null });
    label.addEventListener('change', () => { if (label.value.trim()) setText(replaceBlock(get(), k, buttonToken(label.value, s.target))); });
    const page = (D.pages || []).find((x) => x.id === s.target);
    wrap.append(h('div', { class: 'ar-head' }, h('b', { text: 'Button' }), h('span', { class: 'hint', text: '→ ' + (page ? 'page: ' + (plain(page.title) || page.id) : s.target) }), controls(k, n, 'Delete this button?')), label);
    return wrap;
  };

  /* ----- the whole card ----- */
  function draw() {
    box.textContent = '';
    const secs = sectionsOf(get()), n = secs.length;
    const tools = h('div', { class: 'ar-tools' });
    if (isBoth()) {
      const sw = h('div', { class: 'chips', role: 'group', 'aria-label': 'Language' });
      [['en', 'English'], ['ar', 'العربية']].forEach(([k, l]) => sw.append(h('button', { type: 'button', class: 'chip' + (AS.lang === k ? ' on' : ''), text: l, onclick: () => { AS.lang = k; draw(); } })));
      tools.append(sw);
    }
    tools.append(h('span', { class: 'hint', text: n + (n === 1 ? ' section' : ' sections') + ' · ' + wordCount(get()) + ' words' }));
    if (isBoth()) {
      const ar = !!(txGet(p.title, 'ar').trim() || txGet(p.body, 'ar').trim());
      const tr = h('button', { type: 'button', class: 'btn sm', text: ar ? 'Translate to Arabic again' : 'Translate to Arabic', title: 'Puts the English title, short text and sections into Arabic, section for section' });
      tr.addEventListener('click', () => {
        const run = async () => { if (AS.busy) return; AS.busy = true; tr.disabled = true; say('Translating into Arabic…'); let ok = false; try { ok = await translateArabic(D, p, say); } finally { AS.busy = false; tr.disabled = false; }
          if (ok) { AS.lang = 'ar'; AS.msg = 'Arabic is ready. Check it below; pictures and buttons stay where they are.'; touch(); refresh(); } };
        if (ar) askConfirm({ msg: 'Translate again? The Arabic title, short text and sections are replaced by a new translation of the English.', yesLabel: 'Translate again', yes: run }); else run();
      });
      tools.append(tr);
    }
    if (p.made && p.made.topic) {
      const again = h('button', { type: 'button', class: 'btn sm', text: 'Write the English again', title: 'A fresh version from the same type, tone, length and topic' });
      again.addEventListener('click', () => askConfirm({ msg: 'Write this article again? The English title, short text and sections are replaced (pictures and buttons you inserted go too), and the Arabic is cleared.', yesLabel: 'Write again', yes: async () => {
        if (AS.busy) return; AS.busy = true; again.disabled = true; say('Writing…');
        const m = p.made, form = { ...FORM_BLANK(), ...m, category: p.category || '', notes: '' };
        let res = null; try { res = await writeEnglish(D, form, p, say); } finally { AS.busy = false; again.disabled = false; }
        if (res) { AS.lang = 'en'; AS.msg = 'Written again.'; touch(); refresh(); } } }));
      tools.append(again);
    }
    if (Admin.openLive) tools.append(h('button', { type: 'button', class: 'btn sm', html: IC.eye + 'Live preview', onclick: () => Admin.openLive() }));
    box.append(tools);
    const list = h('div', { class: 'ar-list' }); list.append(slot(0));
    if (!n) list.append(h('p', { class: 'hint', text: 'No sections yet. Use Create an article above, or insert a text section.' }));
    secs.forEach((s, k) => { list.append(s.type === 'media' ? mediaSection(s, k, n) : s.type === 'button' ? buttonSection(s, k, n) : textSection(s, k, n), slot(k + 1)); });
    box.append(list, h('p', { class: 'hint ar-status', role: 'status', text: AS.msg }));
  }
  draw();
  return card('Article sections', h('p', { class: 'adm-intro', text: 'Each paragraph is a section with its own AI button (improve, shorten, lengthen, reword). Between sections you can insert a picture or video, a button or link, or a picture from the category. The title and short text are in the Post card above, each with its own AI button. The live preview shows the article page as you change it.' }), box);
}
