/* ================= STUDIO › SOCIAL › CONTENT PLAN =================
   Five views: Articles (bloglinepanel.js), Topics (review and approve, English beside Arabic), Bring in a file (the file for the AI, and its answers),
   The mix (pillars against their share) and Divisions (voices, targets, pillars). Saves on its own (contentstore.ts),
   never in the site settings. Rules: contentplan.js; the file for the AI: contentbrief.js. */
import './contentplan.css';
import { h } from './core';
import { Store, allowed, listSites, scheduleSave, loadSocial, scheduleSocialSave, saveSocial, Social } from './store';
import { sendTarget, sendKey, findPost, findEntry, postFromPiece } from './contentsend';
import { Admin, toast, openPanel } from './admin';
import { confirmed } from './confirmdlg';
import { articlesView } from './bloglinepanel';
import { ideaBox, resetIdeas, showPillars } from './contentideas';
import { shownCategories, isServiceCat, topCategories, labelOf, levelMark } from './libcats';
import { offCategories } from './serviceoff';
import { Plan, loadPlan, saveTopic, topicLater, setupLater, putTopics, removeTopic } from './contentstore';
import { KINDS, kindName, GOALS, STATUSES, TARGETS, divisionOf, divisionShort, pillarOf, pillarMix, cleanTopic, pieceOf, divsOf, topicTitle, newPiece, nextId, filterTopics, flagWords, pieceIssues, parsePlanFile, parsePillars, planImport, countRows, applyImport, exportPlan, writeContent } from './contentplan';

const V = { view: 'topics', div: '', pillar: '', status: '', q: '', waiting: false, open: '', shown: 30, rows: null, says: [], text: '', only: '', openPieces: new Set(), redraw: null, jump: false };
const PAGE = 30;
const editable = () => !Admin.readOnly, approver = () => allowed('social', 'publish');
const avoid = () => ((Store.draft || {}).ai || {}).avoid || '';
/** This plan is another company's own (Dorma's own plan has divisions). */
const own = () => !!Plan.setup.us;
const us = () => (own() ? Plan.setup.us.en : 'Dorma');
const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const many = (n, one, more) => n + ' ' + (n === 1 ? one : more || one + 's');
const btn = (text, onclick, cls = '', attrs = {}) => h('button', { type: 'button', class: 'btn sm' + (cls ? ' ' + cls : ''), text, onclick, ...attrs });
const chips = (label, list, now, go) => h('div', { class: 'cpl-chips', role: 'group', 'aria-label': label }, ...list.map(([k, l]) => btn(l, () => go(k), now === k ? 'on' : '', { 'aria-pressed': String(now === k) })));
const tag = (text, cls = '') => h('span', { class: 'cpl-tag' + (cls ? ' ' + cls : ''), text });
const pick = (label, v, options, set, attrs = {}) => { const s = h('select', { 'aria-label': label, ...attrs }, ...options.map(([k, l]) => h('option', { value: k, text: l }))); s.value = v; if (s.selectedIndex < 0) s.selectedIndex = 0; s.addEventListener('change', () => set(s.value)); return s; };
const low = (k) => kindName(k).replace(/^(?!LinkedIn|Facebook|Instagram)./, (c) => c.toLowerCase());
let N = 0;
/* one labelled box. lang: ar = right to left with the Arabic font; rows = how tall */
function box(label, value, set, { lang = '', rows = 0, type = 'text', hint = '', off = false, wide = false } = {}) {
  const id = 'cpl' + ++N, el = rows ? h('textarea', { id, rows }) : h('input', { id, type }); el.value = value == null ? '' : String(value);
  if (lang === 'ar') { el.dir = 'rtl'; el.lang = 'ar'; el.classList.add('cpl-ar'); } else if (lang) { el.dir = 'ltr'; el.lang = 'en'; }
  el.disabled = !!off; el.addEventListener('input', () => set(el.value));
  return h('div', { class: 'field' + (wide ? ' wide' : '') }, h('label', { for: id, text: label }), el, hint ? h('small', { class: 'hint', text: hint }) : null);
}
/* English beside Arabic */
const pair = (label, o, changed, opts = {}) => h('div', { class: 'cpl-pair' }, box(label + ', English', o.en, (v) => { o.en = v; changed(); }, { ...opts, lang: 'en' }), box(label + ', Arabic', o.ar, (v) => { o.ar = v; changed(); }, { ...opts, lang: 'ar' }));
const listBox = (label, arr, by, set, opts) => box(label, arr.join(by === ';' ? '; ' : ', '), (v) => set(v.split(by).map((x) => x.trim()).filter(Boolean)), opts);
function save(name, text) { const a = h('a', { href: URL.createObjectURL(new Blob([text], { type: 'text/markdown;charset=utf-8' })), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
const services = () => { const c = Store.draft, off = offCategories(c); return shownCategories(c, '', { all: true }).filter((x) => isServiceCat(c, x.id) && !off.has(x.id)); };
const serviceName = (id) => { const c = (Store.draft.categories || []).find((x) => x && x.id === id); return c ? labelOf(c) || id : id; };

export function panelContentPlan(body) {
  const el = h('div', { class: 'cpl' }, h('p', { class: 'hint', text: 'Loading the content plan…' })); body.append(el);
  resetIdeas();
  void loadPlan().then((ok) => {
    if (!el.isConnected) return;
    if (!ok) { el.textContent = ''; el.append(h('p', { class: 'cpl-say', text: Plan.missing ? 'The content plan isn\'t in the database yet. It arrives with the next update from GitHub; then reload the studio.' : 'The content plan could not be loaded, so it can\'t be shown or changed now. Reload the studio and try again.' })); return; }
    V.redraw = draw;
    if (!Plan.topics.length && V.view === 'topics') V.view = !editable() ? 'topics' : Plan.setup.divisions.some((d) => d.pillars.length) ? 'bring' : 'divisions';
    draw();
  });
  function draw() {
    const at = V.open && Plan.topics.find((t) => t.id === V.open); if (V.open && !at) V.open = '';
    el.textContent = '';
    if (Plan.where === 'local') el.append(h('p', { class: 'hint', text: 'This studio saves in this browser only: the plan stays here.' }));
    if (at) { el.append(topicView(at, draw), saveLine()); return; }
    el.append(chips('View', [['topics', 'Topics'], ...(editable() ? [['articles', 'Articles'], ['bring', 'Bring in a file']] : []), ['mix', 'The mix'], ['divisions', own() ? 'Company and pillars' : 'Divisions']], V.view, (k) => { V.view = k; draw(); }), saveLine());
    ({ articles: articlesHere, topics: topicsView, bring: bringView, mix: mixView, divisions: divisionsView })[V.view](el, draw);
  }
}
function saveLine() {
  const st = h('p', { class: 'cpl-say cpl-save', role: 'status' }); let was = false;
  const say = () => { if (was && !st.isConnected) { Plan.listeners = Plan.listeners.filter((f) => f !== say); return; } was = was || st.isConnected; st.classList.toggle('bad', Plan.status === 'error'); st.textContent = Plan.status === 'error' ? Plan.message : Plan.status === 'saving' ? 'Saving…' : ''; };
  Plan.listeners.push(say); say(); return st;
}
/* the articles that go to the website open now */
function articlesHere(el, redraw) {
  const d = Plan.setup.divisions.find((x) => (x.site || '') === (Store.siteId || ''));
  if (!d) { el.append(h('p', { class: 'cpl-say', text: 'No division of this plan has this website.' })); return; }
  articlesView(el, { div: d.id, avoid: avoid(), open: (t, div) => { V.open = t.id; V.openPieces.add(t.id + div + 'article'); redraw(); scrollTo(0, 0); } });
}
const divChips = (redraw) => (Plan.setup.divisions.length < 2 ? null : chips('Division', [['', 'All'], ...Plan.setup.divisions.map((d) => [d.id, d.short])], V.div, (k) => { V.div = k; if (V.pillar && k && (pillarOf(Plan.setup, V.pillar) || { division: {} }).division.id !== k) V.pillar = ''; V.shown = PAGE; redraw(); }));
const pillarList = () => Plan.setup.divisions.filter((d) => !V.div || d.id === V.div).flatMap((d) => d.pillars.map((p) => [p.id, (V.div || own() ? '' : d.short + ': ') + (p.name.en || p.id)]));

/* ---------- topics ---------- */
function topicsView(el, redraw) {
  const list = h('div', { class: 'cpl-list' }), q = h('input', { type: 'search', placeholder: 'Find a topic', 'aria-label': 'Find a topic', value: V.q });
  q.addEventListener('input', () => { V.q = q.value; V.shown = PAGE; show(); });
  const again = (k) => (v) => { V[k] = v; V.shown = PAGE; show(); };
  el.append(...[divChips(redraw)].filter(Boolean), h('div', { class: 'cpl-tools' }, q, pick('Pillar', V.pillar, [['', 'Every pillar'], ...pillarList()], again('pillar')),
    pick('State', V.waiting ? 'waiting' : V.status, [['', 'Every state'], ...STATUSES, ['waiting', 'Has drafts to review']], (v) => { V.waiting = v === 'waiting'; V.status = V.waiting ? '' : v; V.shown = PAGE; show(); }),
    editable() ? btn('＋ Add a topic', () => addTopic(redraw), 'primary') : null), ...(editable() ? [ideaBox('topics', { div: V.div, pillar: V.pillar, services, redraw })] : []), list);
  const show = () => {
    const all = filterTopics(Plan.topics, { division: V.div, pillar: V.pillar, status: V.status, q: V.q, waiting: V.waiting }), ideas = all.filter((t) => t.status === 'idea');
    list.textContent = '';
    if (!all.length) { list.append(h('p', { class: 'cpl-say', text: Plan.topics.length ? 'No topic fits these filters.' : 'No topics yet. Open Bring in a file to get the file for your AI and bring its answer in.' })); return; }
    list.append(h('div', { class: 'cpl-row' }, h('span', { class: 'hint', text: many(all.length, 'topic') + (ideas.length ? ', ' + ideas.length + ' waiting for your yes' : '') }),
      btn('Save these as a file', () => save((Store.siteId || 'dorma') + '-content-plan-' + today() + '.md', exportPlan(all)))));
    all.slice(0, V.shown).forEach((t) => list.append(topicRow(t, redraw)));
    if (all.length > V.shown) list.append(btn('Show ' + Math.min(PAGE, all.length - V.shown) + ' more', () => { V.shown += PAGE; show(); }));
  };
  show();
}
const stateTag = (t) => tag(STATUSES.find((s) => s[0] === t.status)[1], t.status);
function topicRow(t, redraw) {
  const p = pillarOf(Plan.setup, t.pillar), ok = t.pieces.filter((x) => x.status === 'approved').length;
  return h('div', { class: 'cpl-topic' },
    h('button', { type: 'button', class: 'cpl-open', onclick: () => { V.open = t.id; redraw(); scrollTo(0, 0); } }, h('b', { text: topicTitle(t) }), t.title.en && t.title.ar ? h('span', { class: 'cpl-ar', dir: 'rtl', lang: 'ar', text: t.title.ar }) : null,
      h('small', { text: [divsOf(t).map((d) => divisionShort(Plan.setup, d)).join(' and '), p ? p.pillar.name.en : t.pillar, t.services.map(serviceName).join(', ')].filter(Boolean).join(' · ') })),
    h('div', { class: 'cpl-side' }, stateTag(t), t.pieces.length ? tag(ok + ' of ' + t.pieces.length + ' texts approved', ok === t.pieces.length ? 'approved' : '') : null,
      t.status === 'idea' && approver() && editable() ? btn('Approve', () => setStatus(t, 'approved', redraw), '', { 'aria-label': 'Approve ' + topicTitle(t) }) : null,
      t.status === 'idea' && editable() ? btn('Set aside', () => setStatus(t, 'parked', redraw), 'ghost', { 'aria-label': 'Set aside ' + topicTitle(t) }) : null));
}
async function setStatus(t, s, redraw) { const was = t.status; t.status = s; redraw(); if (!(await saveTopic(t))) { t.status = was; redraw(); toast(Plan.message); } }
function addTopic(redraw) {
  const d = divisionOf(Plan.setup, V.div) || Plan.setup.divisions[0], id = V.pillar || (d.pillars.find((p) => !p.hidden) || {}).id; if (!id) { toast('Add a pillar first, in ' + (own() ? 'Company and pillars' : 'Divisions')); return; }
  const at = pillarOf(Plan.setup, id), t = cleanTopic({ division: at.division.id, pillar: id, title: { en: '', ar: '' }, formats: KINDS.map((k) => k[0]), edited: true }, nextId(Plan.topics, id));
  void putTopics([t]).then((n) => { if (n) { V.open = t.id; redraw(); } else toast(Plan.message); });
}

/* ---------- one topic ---------- */
function topicView(t, redraw) {
  const setup = Plan.setup, locked = !editable() || t.status === 'approved', at = pillarOf(setup, t.pillar);
  const touch = () => { t.edited = true; topicLater(t); }, o = { off: locked };
  const el = h('div', { class: 'cpl-one' }, h('div', { class: 'cpl-row' }, btn('‹ All topics', () => { V.open = ''; redraw(); }), h('code', { text: t.id }), stateTag(t)),
    h('div', {}, h('h2', { text: topicTitle(t) }), t.title.en && t.title.ar ? h('p', { class: 'cpl-ar cpl-h', dir: 'rtl', lang: 'ar', text: t.title.ar }) : null, h('p', { class: 'cpl-say', text: [divisionShort(setup, t.division), at ? at.pillar.name.en : t.pillar, t.services.map(serviceName).join(', ')].filter(Boolean).join(' · ') })));
  if (editable()) el.append(h('div', { class: 'cpl-row' },
    t.status !== 'approved' && approver() ? btn('Approve this topic', () => setStatus(t, 'approved', redraw), 'primary') : null,
    t.status === 'approved' ? btn('Take the approval back', () => setStatus(t, 'idea', redraw)) : null, t.status === 'idea' ? btn('Set aside', () => setStatus(t, 'parked', redraw)) : null, t.status === 'parked' ? btn('Back to ideas', () => setStatus(t, 'idea', redraw)) : null,
    btn('Delete', async () => { const ok = t.pieces.filter((p) => p.status === 'approved').length; if (!(await confirmed({ msg: 'Delete "' + topicTitle(t) + '"' + (t.pieces.length ? ' and its ' + many(t.pieces.length, 'text') + (ok ? ' (' + ok + ' approved)' : '') : '') + '? This can\'t be undone.', yesLabel: 'Delete' }))) return; if (await removeTopic(t)) { V.open = ''; redraw(); toast('Deleted'); } else toast(Plan.message); }, 'ghost')));

  /* the idea */
  const tick = (label, on, set) => { const i = h('input', { type: 'checkbox' }); i.checked = on; i.disabled = locked; i.addEventListener('change', () => { set(i.checked); touch(); }); return h('label', { class: 'toggle' }, i, label); };
  const flip = (arr, v, on) => { const i = arr.indexOf(v); if (on && i < 0) arr.push(v); if (!on && i >= 0) arr.splice(i, 1); };
  const svcBox = h('div', { class: 'cpl-svcs' }), drawSvcs = () => {
    svcBox.textContent = ''; t.services.forEach((id) => svcBox.append(h('span', { class: 'cpl-tag' }, serviceName(id), locked ? null : h('button', { type: 'button', class: 'x', 'aria-label': 'Remove ' + serviceName(id), text: '×', onclick: () => { flip(t.services, id, false); touch(); drawSvcs(); } }))));
    if (!locked) svcBox.append(pick('Add a service', '', [['', '＋ Add a service'], ...services().filter((c) => !t.services.includes(c.id)).map((c) => [c.id, levelMark(Store.draft, c) + labelOf(c)])], (v) => { if (v) { flip(t.services, v, true); touch(); drawSvcs(); } }));
  }; drawSvcs();
  const goal = h('div', { class: 'field' }, h('span', { class: 'lbl-a', text: 'Goal' }), pick('Goal', t.goal, [['', 'Not set'], ...[...new Set([...GOALS, t.goal].filter(Boolean))].map((g) => [g, g])], (v) => { t.goal = v; touch(); }, locked ? { disabled: true } : {}));
  const idea = h('details', { class: 'cpl-part' }, h('summary', {}, h('b', { text: 'The idea' }), h('span', { class: 'hint', text: locked && t.status === 'approved' ? 'Approved. Take the approval back to change it.' : t.brief.en || t.brief.ar || 'Title, brief, audience' })), h('div', { class: 'cpl-in' },
    pair('Title', t.title, touch, o), pair('Brief', t.brief, touch, { ...o, rows: 4 }), h('div', { class: 'field' }, h('span', { class: 'lbl-a', text: 'Services, the main one first' }), svcBox),
    h('div', { class: 'cpl-grid' }, listBox('Series', t.series, ';', (v) => { t.series = v; touch(); }, { ...o, hint: 'Separate with ;' }), goal, box('Audience', t.audience, (v) => { t.audience = v; touch(); }, o), box('Industry', t.industry, (v) => { t.industry = v; touch(); }, o), box('Client need', t.need, (v) => { t.need = v; touch(); }, o), box('Season', t.season, (v) => { t.season = v; touch(); }, o)),
    h('div', { class: 'field' }, h('span', { class: 'lbl-a', text: 'Also written for' }), h('div', { class: 'cpl-ticks' }, ...setup.divisions.filter((d) => d.id !== t.division).map((d) => tick(d.short, t.also.includes(d.id), (on) => { flip(t.also, d.id, on); })))),
    h('div', { class: 'field' }, h('span', { class: 'lbl-a', text: 'Formats' }), h('div', { class: 'cpl-ticks' }, ...KINDS.map(([k, l]) => tick(l, t.formats.includes(k), (on) => flip(t.formats, k, on))))),
    box('What ' + us() + ' has to supply', t.needs, (v) => { t.needs = v; touch(); }, { ...o, rows: 2 }), box('Sources', t.sources, (v) => { t.sources = v; touch(); }, { ...o, rows: 2 })));
  idea.open = !t.pieces.length; el.append(idea, box('Notes for the team', t.notes, (v) => { t.notes = v; topicLater(t); }, { rows: 2, off: !editable() }));

  /* what is written, one group per division */
  divsOf(t).forEach((d) => {
    const mine = KINDS.map(([k]) => pieceOf(t, d, k)).filter(Boolean), words = flagWords(setup, d, avoid()), ready = mine.filter((p) => p.status === 'draft' && !pieceIssues(p, words).stop.length), left = KINDS.filter(([k]) => !pieceOf(t, d, k));
    const D = divisionOf(setup, d), x = t.extra[d];
    el.append(h('div', { class: 'cpl-div' }, h('h3', { text: own() ? 'The texts' : 'For ' + (D ? D.short : d) }), h('div', { class: 'cpl-row' },
      ready.length > 1 && approver() && editable() ? btn('Approve all ' + ready.length + ' that are complete', () => void approve(t, ready, redraw), 'primary') : null,
      mine.length ? btn('Copy as text', () => { void navigator.clipboard.writeText(writeContent(t, d)).then(() => toast('Copied'), () => toast('Could not copy')); }) : null,
      editable() && left.length ? pick('Add a text', '', [['', '＋ Write one by hand'], ...left], (k) => { if (!k) return; const p = newPiece(d, k); t.pieces.push(p); V.openPieces.add(t.id + d + k); topicLater(t); redraw(); }) : null)));
    if (!mine.length) el.append(h('p', { class: 'cpl-say', text: t.status === 'approved' ? 'Nothing written yet. Make the file for the AI again (Bring in a file) and send it: STEP 2 for topic ' + t.id + (d === t.division ? '' : ' for ' + d) : 'Nothing written yet. Approve the topic first, then have the AI write it.' }));
    mine.forEach((p) => el.append(pieceBox(t, p, words, redraw)));
    if (x && (x.facts || x.photos || x.button.en || x.sources)) el.append(h('div', { class: 'cpl-check' }, ...[['Facts to confirm', x.facts], ['Photos or videos needed', x.photos], ['Button', [x.button.en, x.button.ar].filter(Boolean).join(' / ') + (x.opens ? ' (opens ' + x.opens + ')' : '')], ['Sources used', x.sources]].filter(([, v]) => v).map(([l, v]) => h('p', {}, h('b', { text: l + ': ' }), v))));
  });
  return el;
}
async function approve(t, pieces, redraw) {
  pieces.forEach((p) => { p.status = 'approved'; }); redraw();
  if (await saveTopic(t)) toast(pieces.length === 1 ? kindName(pieces[0].kind) + ' approved' : pieces.length + ' texts approved'); else { pieces.forEach((p) => { p.status = 'draft'; }); redraw(); toast(Plan.message); }
}
function pieceBox(t, p, words, redraw) {
  const key = t.id + p.div + p.kind, off = p.status === 'approved' || !editable(), d = p.data, issues = h('div', { class: 'cpl-iss' }), go = h('div', { class: 'cpl-row' }), o = { off };
  const check = () => {
    const i = pieceIssues(p, words); issues.textContent = ''; go.textContent = '';
    if (p.status === 'draft') { i.stop.forEach((x) => issues.append(h('p', { class: 'stop', text: x }))); i.look.forEach((x) => issues.append(h('p', { text: x }))); }
    if (!editable()) return;
    if (p.status === 'approved') { go.append(btn('Take the approval back to change it', () => { p.status = 'draft'; topicLater(t); redraw(); })); sendRow(t, p, go, redraw); }
    else { if (approver()) go.append(btn('Approve this ' + low(p.kind), () => void approve(t, [p], redraw), 'primary', { disabled: i.stop.length ? true : null }));
      go.append(btn('Delete', async () => { if (await confirmed({ msg: 'Delete this ' + low(p.kind) + '? This can\'t be undone.', yesLabel: 'Delete' })) { t.pieces.splice(t.pieces.indexOf(p), 1); topicLater(t); redraw(); } }, 'ghost')); }
  };
  const touch = () => { p.edited = true; topicLater(t); check(); }, body = h('div', { class: 'cpl-in' });
  const parts = (arr, name, blank, draw) => {
    arr.forEach((s, i) => body.append(h('div', { class: 'cpl-sub' }, h('div', { class: 'cpl-row' }, h('b', { text: name + ' ' + (i + 1) }), off ? null : btn('Remove', () => { arr.splice(i, 1); touch(); redraw(); }, 'ghost', { 'aria-label': 'Remove ' + name.toLowerCase() + ' ' + (i + 1) })), ...draw(s))));
    if (!off) body.append(btn('＋ Add a ' + name.toLowerCase(), () => { arr.push(blank()); touch(); redraw(); }));
  };
  if (p.kind === 'article') body.append(pair('Title', d.title, touch, o), pair('Summary', d.summary, touch, { ...o, rows: 2 }), pair('Tags', d.tags, touch, o), pair('Text', d.body, touch, { ...o, rows: 18 }));
  else if (p.kind === 'carousel') parts(d.slides, 'Slide', () => ({ title: { en: '', ar: '' }, text: { en: '', ar: '' }, picture: '' }), (s) => [pair('Title', s.title, touch, o), pair('Text', s.text, touch, { ...o, rows: 2 }), box('What the picture shows', s.picture, (v) => { s.picture = v; touch(); }, o)]);
  else if (p.kind === 'video') parts(d.scenes, 'Scene', () => ({ secs: 5, screen: { en: '', ar: '' }, voice: { en: '', ar: '' }, picture: '' }), (s) => [pair('On screen', s.screen, touch, o), pair('Voice', s.voice, touch, { ...o, rows: 2 }), h('div', { class: 'cpl-grid' }, box('Seconds', s.secs, (v) => { s.secs = Math.max(0, +v || 0); touch(); }, { ...o, type: 'number' }), box('What is shown', s.picture, (v) => { s.picture = v; touch(); }, o))]);
  else body.append(pair('Text', d.text, touch, { ...o, rows: 9 }));
  check();
  const first = p.kind === 'article' ? d.title.en : p.kind === 'carousel' ? many(d.slides.length, 'slide') : p.kind === 'video' ? many(d.scenes.length, 'scene') + ', ' + d.scenes.reduce((a, s) => a + s.secs, 0) + ' seconds' : d.text.en;
  const n = p.status === 'draft' ? pieceIssues(p, words).stop.length : 0, el = h('details', { class: 'cpl-part' }, h('summary', {}, h('b', { text: kindName(p.kind) }), h('span', { class: 'hint', text: first || '' }), n ? tag(many(n, 'thing') + ' to finish', 'stop') : null, tag(p.status === 'approved' ? 'Approved' : 'Draft', p.status)), body, issues, go);
  el.open = V.openPieces.has(key); el.addEventListener('toggle', () => { if (el.open) V.openPieces.add(key); else V.openPieces.delete(key); });
  return el;
}

/* ---------- an approved text goes on (contentsend.js) ---------- */
function sendRow(t, p, go, redraw) {
  const to = sendTarget(p.kind); if (!to) return;
  if (p.sent) go.append(h('span', { class: 'hint', text: 'Sent on ' + p.sent.at }));
  const mark = async (ref) => { p.sent = { ref, at: today() }; if (!(await saveTopic(t))) toast(Plan.message); redraw(); };
  if (to === 'article') {
    // an article goes to the website the studio is open on; a division of another website is sent from that one.
    const D = divisionOf(Plan.setup, p.div);
    if (!D || (D.site || '') !== (Store.siteId || '')) { go.append(h('span', { class: 'hint', text: 'This division has its own website. Open that site\'s studio: its Content plan can take these topics over (Company and pillars), and sends the article there.' })); return; }
    go.append(btn('Make a draft article', async () => {
      const cfg = Store.draft;
      if (findPost(cfg.posts, t, p)) { toast('Already in News and articles.'); return; }
      const post = postFromPiece(cfg, t, p, { id: 'p' + Date.now().toString(36), today: today() });
      cfg.posts.push(post); scheduleSave(); await mark(post.id);
      toast('Draft article made. Add a picture, then switch on Published in News and articles.');
    }, 'primary'), btn('Open News and articles', () => openPanel('blog'), 'ghost'));
    return;
  }
  if (Store.siteId) { go.append(btn('Copy the text', () => { void navigator.clipboard.writeText([p.data.text.en, p.data.text.ar].filter(Boolean).join('\n\n')).then(() => toast('Copied'), () => toast('Could not copy')); }), h('span', { class: 'hint', text: 'The Social calendar is in Dorma\'s studio for now.' })); return; }
  const day = h('input', { type: 'date', value: today(), 'aria-label': 'Day in the calendar' });
  go.append(day, btn('Add to the calendar', async () => {
    await loadSocial();
    const soc = await import('./social'), S = Social.data;
    if (findEntry(S.posts, t, p)) { toast('Already in the Social calendar.'); return; }
    const found = soc.PLATFORMS.find(([id]) => id === p.kind);
    if (!found || !S.platforms[p.kind] || !S.platforms[p.kind].on) { toast(kindName(p.kind).replace(' post', '') + ' is switched off in Social settings.'); return; }
    const entry = soc.newEntry({ date: day.value || today(), time: '', platform: p.kind, source: sendKey(t, p), label: topicTitle(t), topic: 'blog', image: '', format: S.platforms[p.kind].format, en: p.data.text.en, ar: p.data.text.ar });
    S.posts.push(entry); scheduleSocialSave(); await saveSocial();
    if (Social.status === 'error') { toast('Not saved. Check the connection and open Social to try again.'); return; }
    await mark(entry.id); toast('Added to the Social calendar.');
  }, 'primary'));
}

/* ---------- the file for the AI, and what it answers ---------- */
function bringView(el, redraw) {
  const file = h('input', { type: 'file', accept: '.md,.markdown,.txt,text/markdown,text/plain', multiple: true, 'aria-label': 'Choose the files', class: 'cpl-file' }), area = h('textarea', { rows: 5, 'aria-label': 'Or paste the answer here', placeholder: 'Or paste the answer here', dir: 'auto' }), out = h('div', { class: 'cpl-out', 'aria-live': 'polite', tabindex: '-1' }), say = h('p', { class: 'cpl-say', role: 'status' });
  area.value = V.text; area.addEventListener('input', () => { V.text = area.value; });
  const read = (texts) => {
    const pl = texts.flatMap(({ text }) => parsePillars(text)); if (pl.length) { V.text = ''; V.view = 'divisions'; showPillars(V.div || Plan.setup.divisions[0].id, pl, 'your file'); redraw(); return; }
    const all = { topics: [], contents: [] }; V.says = [];
    texts.forEach(({ name, text }) => { const p = parsePlanFile(text); all.topics.push(...p.topics); all.contents.push(...p.contents); p.problems.forEach((x) => V.says.push((name ? name + ': ' : '') + x)); });
    V.rows = planImport(Plan.setup, Plan.topics, all, { services: services().map((c) => c.id), avoid: avoid() }); found();
  };
  // the result sits below the box: go to it. A studio that drew itself again while the file was being chosen shows it on its new page
  const found = () => { V.jump = true; if (el.isConnected || !V.redraw) show(); else V.redraw(); };
  const trouble = (text) => { V.rows = null; V.says = [text]; found(); };
  file.addEventListener('change', async () => {
    const fs = [...file.files]; if (!fs.length) return; if (fs.some((f) => f.size > 4e6)) { file.value = ''; trouble('A file is too big. Text files of up to 4 MB can be read.'); return; }
    say.textContent = 'Reading ' + fs.map((f) => f.name).join(', ') + '…';
    try { const texts = await Promise.all(fs.map(async (f) => ({ name: f.name, text: await f.text() }))); read(texts); } catch { trouble('The file could not be read. If it is in Google Drive or a chat, save it on this device first and choose it there, or paste its text.'); }
    say.textContent = ''; file.value = ''; // emptied last, so the same file can be chosen again
  });
  const waiting = Plan.topics.filter((t) => t.status === 'approved' && !t.pieces.length).length;
  el.append(h('section', { class: 'card-a' }, h('h2', { text: '1. The file for your AI' }), h('p', { class: 'hint', text: 'Holds the rules, pillars, services with their references and sentences, the approved wording and what is already in the plan. Give it to ChatGPT, Claude or another AI and follow the steps at its top. Make it again after you approve topics: it then lists the ones to write.' }), waiting ? h('p', { text: many(waiting, 'approved topic') + (waiting === 1 ? ' is' : ' are') + ' waiting for content.' }) : null,
    h('div', { class: 'cpl-row' }, own() ? null : pick('For', V.only, [['', 'Both divisions'], ...Plan.setup.divisions.map((d) => [d.id, d.short + ' only'])], (v) => { V.only = v; }), btn('Make the file', async () => { const m = await import('./contentbrief'); save((Store.siteId || 'dorma') + '-content-generator-' + (V.only ? V.only + '-' : '') + today() + '.md', m.generatorFile(Store.draft, Plan.setup, Plan.topics, { only: V.only, today: today() })); toast('File saved'); }, 'primary'))),
  h('section', { class: 'card-a' }, h('h2', { text: '2. Bring in its answer' }), h('p', { class: 'hint', text: 'One or more .md files, or paste the text. You see what will come in before anything is saved. Everything enters as a draft, and what you approved is never changed.' }),
    h('div', { class: 'cpl-row' }, h('label', { class: 'btn sm primary cpl-pick' }, 'Choose files', file)), say, area, h('div', { class: 'cpl-row' }, btn('Read the text', () => { if (area.value.trim()) read([{ name: '', text: area.value }]); else toast('Paste the answer first'); }))), out);
  const show = () => {
    out.textContent = ''; V.says.forEach((s) => out.append(h('p', { class: 'cpl-bad', text: s })));
    if (V.jump) { V.jump = false; setTimeout(() => { if (out.isConnected && out.childNodes.length) { out.scrollIntoView({ block: 'start' }); out.focus({ preventScroll: true }); } }, 60); }
    if (!V.rows || !V.rows.length) return;
    const c = countRows(V.rows), name = { new: 'New', changed: 'Changes a draft', same: 'Same as now', locked: 'Approved, left alone', problem: 'Can\'t come in' }, tick = () => V.rows.filter((r) => r.on).length;
    const go = btn('', async () => {
      const list = applyImport(Plan.topics, V.rows); go.disabled = true; go.textContent = 'Bringing in…';
      const n = await putTopics(list); if (n < list.length) { toast(many(list.length - n, 'topic') + ' could not be saved. ' + Plan.message); V.rows = null; V.says = ['Not everything was saved. Read the file again to bring in the rest.']; redraw(); return; }
      V.rows = null; V.text = ''; V.view = 'topics'; V.q = ''; V.pillar = ''; V.status = ''; V.waiting = false; V.div = ''; redraw(); toast(many(n, 'topic') + ' brought in or updated');
    }, 'primary');
    const count = () => { const n = tick(); go.disabled = !n; go.textContent = n ? 'Bring in the ' + n + ' ticked' : 'Nothing ticked'; }; count();
    out.append(h('section', { class: 'card-a' }, h('h2', { text: 'What will come in' }), h('p', { class: 'hint', text: Object.keys(name).filter((k) => c[k]).map((k) => c[k] + ' ' + name[k].toLowerCase()).join(', ') + '.' }),
      h('div', { class: 'cpl-rows' }, ...V.rows.map((r) => {
        const free = r.state === 'new' || r.state === 'changed', i = h('input', { type: 'checkbox', 'aria-label': r.id + ' ' + (r.type === 'topic' ? 'topic' : kindName(r.kind)) }); i.checked = !!r.on; i.disabled = !free; i.addEventListener('change', () => { r.on = i.checked; count(); });
        return h('label', { class: 'cpl-in-row' + (r.type === 'piece' ? ' sub' : '') + (free ? '' : ' off') }, i, h('span', { class: 'cpl-w' }, h('b', { text: r.type === 'topic' ? r.title : r.kind ? kindName(r.kind) : 'Content' }), h('small', { text: [r.id, r.div ? divisionShort(Plan.setup, r.div) : ''].filter(Boolean).join(' · ') }), r.edited && free ? h('small', { class: 'cpl-note', text: 'You changed this draft by hand, so it is not ticked' }) : null, ...r.notes.slice(0, 4).map((x) => h('small', { class: 'cpl-note', text: x })), r.notes.length > 4 ? h('small', { class: 'cpl-note', text: 'and ' + (r.notes.length - 4) + ' more' }) : null), tag(name[r.state], r.state));
      })), h('div', { class: 'cpl-row' }, go, btn('Cancel', () => { V.rows = null; V.says = []; show(); }, 'ghost'))));
  };
  show();
}

/* ---------- the mix ---------- */
function mixView(el, redraw) {
  el.append(...[divChips(redraw)].filter(Boolean), h('p', { class: 'hint', text: 'How many topics each pillar should get in three months, from its share and the monthly target, against what is in the plan now. Tap a pillar to see its topics.' }));
  Plan.setup.divisions.filter((d) => !V.div || d.id === V.div).forEach((d) => {
    const rows = pillarMix(Plan.setup, Plan.topics, d.id);
    el.append(h('section', { class: 'card-a' }, h('h2', { text: d.short }), h('p', { class: 'hint', text: 'Every month: ' + TARGETS.map(([k, l]) => d.targets[k] + ' ' + l.replace(/^New /, '').replace(/^(?!LinkedIn|Facebook)./, (c) => c.toLowerCase())).join(', ') + '. Change them in ' + (own() ? 'Company and pillars' : 'Divisions') + '.' }),
      h('div', { class: 'cpl-mix' }, ...rows.map((r) => { const have = r.approved + r.ideas, w = (n) => Math.min(100, r.want ? (n / r.want) * 100 : n ? 100 : 0);
        return h('button', { type: 'button', class: 'cpl-mixrow', onclick: () => { V.pillar = r.pillar.id; V.div = d.id; V.status = ''; V.waiting = false; V.q = ''; V.view = 'topics'; redraw(); } }, h('span', { class: 'cpl-w' }, h('b', { text: r.pillar.name.en }), h('small', { text: r.pillar.share + '% · ' + r.approved + ' approved, ' + many(r.ideas, 'idea') + (r.want > have ? ', ' + (r.want - have) + ' more to find' : '') })),
          h('span', { class: 'cpl-bar', 'aria-hidden': 'true' }, h('i', { class: 'idea', style: 'width:' + w(have) + '%' }), h('i', { style: 'width:' + w(r.approved) + '%' })), h('span', { class: 'cpl-n', text: have + ' of ' + r.want })); }))));
  });
}

/* ---------- divisions, targets and pillars ---------- */
let SITES = null;
function divisionsView(el, redraw) {
  const s = Plan.setup, off = !editable(), o = { off }, D = Store.draft;
  if (!SITES) void listSites().then((l) => { SITES = l; if (el.isConnected && V.view === 'divisions' && !V.open && !el.contains(document.activeElement)) redraw(); }, () => { SITES = []; });
  el.append(h('p', { class: 'hint', text: own() ? 'What this company writes about and how it speaks. Boxes left empty follow its company fact sheet. Nothing here changes the website.' : 'Who owns the content, how each one speaks and what it may claim. All of it goes into the file for the AI. Nothing here changes a website.' }));
  s.divisions.forEach((d) => {
    const set = (k) => (v) => { d[k] = v; setupLater(); }, total = h('p', { class: 'hint' }), say = () => { const n = d.pillars.filter((p) => !p.hidden).reduce((a, p) => a + p.share, 0); total.textContent = n === 100 ? 'The shares add up to 100%.' : 'The shares add up to ' + n + '%. They work as proportions, but 100% is easier to read.'; total.classList.toggle('cpl-bad', n !== 100); }; say();
    const sites = [['', 'Dorma\'s main website'], ...(SITES || []).map((x) => [x.id, x.name + (x.hasLive ? '' : ' (not published)')])]; if (d.site && !sites.some((x) => x[0] === d.site)) sites.push([d.site, d.site]);
    const roots = topCategories(D).filter((c) => c.kind === 'service').map((c) => [c.id, labelOf(c)]);
    const choose = (label, sel) => { sel.disabled = off; return h('div', { class: 'field' }, h('span', { class: 'lbl-a', text: label }), sel); };
    /* another company's own plan opens on its pillars: they come first there */
    const voice = () => [box('Who reads it', d.readers, set('readers'), { ...o, rows: 2 }), box('Voice', d.voice, set('voice'), { ...o, rows: 2 }), box('What it may claim', d.may, set('may'), { ...o, rows: 2 }), box('What it must never claim', d.never, set('never'), { ...o, rows: 2 }), box('Usual call to action', d.cta, set('cta'), o),
      box('Words to warn about', d.flags, set('flags'), { ...o, hint: 'Separate with commas. A text that uses one shows a note before you approve it.' }),
      h('h3', { text: 'Every month' }), h('div', { class: 'cpl-grid tight' }, ...TARGETS.map(([k, l]) => box(l, d.targets[k], (v) => { d.targets[k] = Math.max(0, Math.round(+v || 0)); setupLater(); }, { ...o, type: 'number' })))];
    const pillars = () => [h('h3', { text: 'Pillars' }), d.pillars.length ? total : h('p', { class: 'hint', text: 'No pillars yet. Pillars are the lasting themes this company writes about; every topic belongs to one.' }), off ? null : ideaBox('pillars', { div: d.id, services, redraw, sites: SITES || [] }), ...d.pillars.map((p) => pillarBox(d, p, off, say, redraw)), off ? null : btn('＋ Add a pillar', () => { const start = (d.pillars[0] || { id: d.id + '-' }).id.split('-')[0] + '-pillar-'; let n = 1; while (pillarOf(s, start + n)) n++; d.pillars.push({ id: start + n, name: { en: 'New pillar', ar: '' }, share: 0, about: '', series: [], hidden: false }); V.newPillar = start + n; setupLater(); redraw(); })];
    el.append(h('section', { class: 'card-a' }, h('h2', { text: d.short }), pair('Name', d.name, setupLater, o),
      h('div', { class: 'cpl-grid' }, box('Short name in the studio', d.short, set('short'), o), ...(own() ? [] : [choose('Its website', pick('Its website', d.site, sites, set('site'))), choose('Its services in the tree', pick('Its services in the tree', d.root, [['', 'Not set'], ...roots], set('root')))])),
      ...(own() ? [...pillars(), ...voice()] : [...voice(), ...pillars()])));
  });
  el.append(h('section', { class: 'card-a' }, h('h2', { text: own() ? 'For every text' : 'For every division' }), box('About ' + us() + ', for the AI', s.about, (v) => { s.about = v; setupLater(); }, { ...o, rows: 5, hint: 'Leave empty to use About in Writing help → AI writer.' }), box('Rules for the AI', s.rules, (v) => { s.rules = v; setupLater(); }, { ...o, rows: 4, hint: 'One rule per line.' }), box('Words to warn about', s.flags, (v) => { s.flags = v; setupLater(); }, { ...o, hint: 'Separate with commas. The words to avoid from the AI writer are added by themselves.' })));
}
function pillarBox(d, p, off, say, redraw) {
  const o = { off }, used = Plan.topics.filter((t) => t.pillar === p.id).length, share = h('span', { class: 'hint', text: p.share + '%' });
  const el = h('details', { class: 'cpl-part' }, h('summary', {}, h('b', { text: p.name.en || p.id }), share, p.hidden ? tag('Paused') : null), h('div', { class: 'cpl-in' }, pair('Name', p.name, setupLater, o),
    h('div', { class: 'cpl-grid' }, box('Share, %', p.share, (v) => { p.share = Math.min(100, Math.max(0, Math.round(+v || 0))); share.textContent = p.share + '%'; say(); setupLater(); }, { ...o, type: 'number' }), listBox('Series', p.series, ';', (v) => { p.series = v; setupLater(); }, { ...o, hint: 'Separate with ;' })), box('About', p.about, (v) => { p.about = v; setupLater(); }, { ...o, rows: 2 }),
    h('p', { class: 'hint', text: 'Id: ' + p.id + '. Topics are numbered from it.' }), off ? null : h('div', { class: 'cpl-row' }, btn(p.hidden ? 'Use it again' : 'Pause', () => { p.hidden = !p.hidden; setupLater(); redraw(); }),
      used ? h('span', { class: 'hint', text: many(used, 'topic') + ' in it, so it can be paused but not deleted' }) : btn('Delete', async () => { if (await confirmed({ msg: 'Delete the pillar "' + (p.name.en || p.id) + '"?', yesLabel: 'Delete' })) { d.pillars.splice(d.pillars.indexOf(p), 1); setupLater(); redraw(); } }, 'ghost'))));
  el.open = V.newPillar === p.id; return el;
}
