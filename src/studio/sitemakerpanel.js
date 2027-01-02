/* ================= DESIGN › DA VINCI › A WHOLE WEBSITE =================
   The card "Make a whole website": the style first (or a surprise), then ten questions, already filled in from what this
   studio knows; three home pages side by side (designpicker.js); the list of pages and what goes on About; then a new site of its own (table sites), as a draft. This site is not
   touched. The rules are in sitemaker.js; no AI is used here. */
import './sitemakerpanel.css';
import { h, plain } from './core';
import { SysLib, loadSystem, Store, media, ownsMediaPath, normalize, listSites, createSite } from './store';
import { card, toast, libBrowser, mediaThumb, IC } from './admin';
import { openDesignPicker } from './designpicker';
import { makeOwnCopies } from './libtools';
import { markShared } from './sharedlib';
import { filesChoice } from './sharedlibpanel';
import { siteIdFrom, siteIdOk, sizeKB } from './sitekits';
import { studioUrl } from './sitespanel';
import { face } from './stylespanel';
import { styleOf } from './stylekit';
import { allLabels } from './labels';
import { shownCategories, catFamily } from './libcats';
import { ALL, canJoin, companyOf, switchRoot, switchDepth, WORK_MIN, WORK_MAX, GOALS, FEELS, LEVELS_3D, rootsFor, mainServices, hasGroups, PAGE_DEPTHS, MAKER_STYLES, briefFrom, cleanBrief, makeHomes, planPages, leftOut, workPictures, homeFits, buildWebsite } from './sitemaker';
import { withTaste, homeParts } from './taste';
import { rating } from './tasteui';
import { myHomes } from './davincikeep';
import { planBrief, planLeft, planRows, planSource, makeFromPlan } from './siteplan';
import { keptPlan, planStep } from './siteplanpanel';

/** What has been answered so far; it survives redraws while the studio is open. */
const blank = () => ({ step: 'start', brief: null, homes: [], home: null, pages: [], id: '', idEdited: false, taken: [], made: '', madeName: '', busy: '', error: '', auto: null, picks: {}, picking: false, share: true, plan: null, src: null });
let W = blank(), SEEN = new Set(), SEED = 0, PICK = null;
const may = () => Store.isOwner || Store.mode === 'local';
/* plan = the answers of a plan (siteplan.js); src = the site made from it that everything below starts from, instead of this one */
const source = () => W.src || Store.draft;
const makeSite = (b, home, o) => (W.plan ? makeFromPlan(source(), b, home, W.plan, o) : buildWebsite(source(), b, home, o));
const PLAN_STEPS = [['plan', 'The plan'], ['pages', 'The pages'], ['done', 'Your site']];
/** Opens the card at the plan (Site care → Other sites). */
export function startPlan() { W = { ...blank(), step: 'plan' }; }
const STEPS = [['style', 'The style'], ['brief', 'The brief'], ['pages', 'The pages'], ['done', 'Your site']];

/* ---------- small fields ---------- */
let n = 0;
const field = (label, el, hint) => { el.id = el.id || 'stm' + ++n; return h('div', { class: 'field stm-f' }, h('label', { for: el.id, text: label }), el, hint ? h('p', { class: 'hint', text: hint }) : null); };
const text = (label, value, set, o = {}) => { const i = h(o.area ? 'textarea' : 'input', { type: o.area ? null : 'text', rows: o.area ? 2 : null, dir: o.dir || 'auto', maxlength: o.max || 200, placeholder: o.placeholder || '' }); i.value = value || ''; i.addEventListener('input', () => set(i.value)); return field(label, i, o.hint); };
const both = (label, v, o = {}) => h('div', { class: 'stm-two' }, text(label + ' (English)', v.en, (x) => { v.en = x; }, { ...o, dir: 'ltr' }), text(label + ' (Arabic)', v.ar, (x) => { v.ar = x; }, { ...o, dir: 'rtl', hint: '' }));
const select = (label, value, options, set, hint) => { const s = h('select', {}, ...options.map(([v, l]) => h('option', { value: v, text: l, selected: v === value || null }))); s.addEventListener('change', () => set(s.value)); return field(label, s, hint); };
const tick = (label, on, set, o = {}) => { const i = h('input', { type: 'checkbox', disabled: o.off ? true : null }); i.checked = !!on; i.addEventListener('change', () => set(i.checked)); return h('label', { class: 'toggle stm-tick' }, i, h('span', { text: label })); };
const chips = (label, options, isOn, press) => h('div', { class: 'stm-chips', role: 'group', 'aria-label': label }, ...options.map(([v, l]) => h('button', { type: 'button', class: 'chip b' + (isOn(v) ? ' on' : ''), 'aria-pressed': String(isOn(v)), text: l, onclick: () => press(v) })));
const colour = (label, value, set, optional) => { const i = h('input', { type: 'color', 'aria-label': label }); i.value = value || '#888888'; i.addEventListener('input', () => set(i.value)); i.addEventListener('change', () => set(i.value, true));
  return h('div', { class: 'stm-c' + (value ? '' : ' is-off') }, i, h('span', { text: value ? label : label + ': none' }), optional && value ? h('button', { type: 'button', class: 'btn sm ghost', 'aria-label': 'No ' + label.toLowerCase(), text: '×', onclick: () => set('', true) }) : null); };
const question = (num, title, ...kids) => h('section', { class: 'stm-q' }, h('h4', {}, h('i', { text: String(num) }), h('span', { text: title })), h('div', { class: 'stm-a' }, ...kids));

/** What to redraw beside this card after a thumbs up or down (the lists of the tab). */
let onTaste = () => {};
/** The card on Design → Da Vinci. */
export function websiteCard(after = () => {}) {
  onTaste = after;
  const box = h('div', { class: 'stm' }), draw = () => box.replaceChildren(view(draw)); draw(); return box;
}
function view(draw) {
  const D = source();
  if (W.step === 'start') {
    const roots = rootsFor(D);
    return card('Make a whole website', h('p', { class: 'adm-intro', text: 'Choose a style, answer a short brief, pick one of three home pages, and Da Vinci builds every page in that look, in English and Arabic. It becomes a separate site, as a draft: this site does not change, and nobody sees the new one until you publish it.' }),
      may() ? h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn primary', disabled: roots.length ? null : true, text: 'Choose the style', onclick: () => { const brief = briefFrom(D, (roots.find((r) => /agency/.test(r.id)) || roots[0]).id); W = { ...blank(), step: 'style', brief, auto: { name: { ...brief.name }, line: { ...brief.line }, audience: { ...brief.audience } } }; draw(); } })) : h('p', { class: 'hint', text: 'Only the owner can make new sites.' }),
      may() && !roots.length ? h('p', { class: 'hint', text: 'Choose the style makes the pages from the services of this site: add them first (Pages and content → Services and categories).' }) : null,
      may() ? h('div', { class: 'stm-door' }, h('b', { text: 'For another company, or from a file' }), h('p', { class: 'stm-note', text: 'Write one plan: the company, its services, projects, articles and look. Fill it in here, or save it as a file, fill it in outside, for example with ChatGPT, and bring it back.' }),
        h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', text: keptPlan() ? 'Go on with your plan' : 'Start from a plan', onclick: () => { startPlan(); draw(); } }))) : null);
  }
  const list = W.plan || W.step === 'plan' ? PLAN_STEPS : STEPS, at = list.findIndex((s) => s[0] === W.step), bar = h('ol', { class: 'stm-steps' }, ...list.map(([, l], i) => h('li', { class: i === at ? 'on' : i < at ? 'done' : '', 'aria-current': i === at ? 'step' : null, text: l })));
  return card('Make a whole website', bar, W.step === 'plan' ? planStep({ ui: { text, select, chips, colour, field }, cancel: () => { W = blank(); draw(); }, go: (plan) => fromPlan(plan, draw), busy: W.busy, error: W.error }) : W.step === 'style' ? styleStep(D, draw) : W.step === 'brief' ? briefStep(D, draw) : W.step === 'pages' ? pagesStep(D, draw) : doneStep(draw));
}

/* ---------- from a plan ---------- */
async function fromPlan(plan, draw) {
  if (W.busy) return; W.busy = 'Making three home pages…'; W.error = ''; draw();
  try { const sys = await loadSystem(); W.plan = plan; W.src = normalize(planSource(plan, normalize(null), sys)); W.brief = planBrief(W.src, plan); W.sysNote = SysLib.error || ''; W.busy = ''; draw(); showHomes(draw); }
  catch (e) { W.busy = ''; W.plan = null; W.src = null; W.error = (e && e.message) || 'The home pages could not be made. Try again.'; draw(); }
}

/* ---------- 1. the style ---------- */
function styleStep(D, draw) {
  const use = (id) => { W.brief.style = id; W.step = 'brief'; draw(); }, now = W.brief.style;
  return h('div', { class: 'stm-body' }, h('p', { class: 'stm-note', text: 'Every page of the new site is made in one style. You then see three home pages in it. You can change the style of any page later.' }),
    h('div', { class: 'sty-grid stm-styles' }, ...MAKER_STYLES.map((id) => h('button', { type: 'button', class: 'sty-t' + (now === id ? ' on' : ''), 'aria-pressed': String(now === id), onclick: () => use(id) }, ...face(styleOf(id), false)))),
    h('div', { class: 'row stm-go' }, h('button', { type: 'button', class: 'btn primary', text: 'Surprise me with three styles', onclick: () => use('') }), h('button', { type: 'button', class: 'btn', text: 'Cancel', onclick: () => { W = blank(); draw(); } })));
}

/* ---------- 2. the brief ---------- */
function briefStep(D, draw) {
  const b = W.brief, roots = rootsFor(D), list = mainServices(D, b.root, b.depth), st = styleOf(b.style), logos = (D.categories || []).filter((c) => c && !c.parent && c.kind !== 'service' && (D.media || []).some((m) => m && m.category === c.id && m.kind === 'image'));
  const set = (k, v) => { b[k] = v; draw(); }, flip = (k, v, max = 99) => set(k, b[k].includes(v) ? b[k].filter((x) => x !== v) : [...b[k], v].slice(-max));
  const typed = ['name', 'line', 'audience'].some((k) => ['en', 'ar'].some((l) => (b[k][l] || '') !== (((W.auto || {})[k] || {})[l] || '')));
  /* the words follow the company chosen in question 4 until someone types in them */
  const again = h('button', { type: 'button', class: 'btn sm', text: 'Put back the words from this site', hidden: !typed, onclick: () => { const f = briefFrom(D, b.root); ['name', 'line', 'audience'].forEach((k) => { b[k] = { ...f[k] }; }); W.auto = { name: { ...f.name }, line: { ...f.line }, audience: { ...f.audience } }; draw(); } });
  const one = (c) => [c.id, plain(c.label)], pick = (v) => { if (b.services.length === 1 && b.services[0] === v) { toast('Keep at least one service.'); return; } flip('services', v); };
  /** With several companies: each one's services under its name, all or none in one press. */
  const groups = () => { const by = new Map(); list.forEach((c) => { const g = companyOf(D, c.id); by.set(g, [...(by.get(g) || []), c]); });
    return [...by].map(([g, L]) => { const ids = L.map((c) => c.id), n = ids.filter((x) => b.services.includes(x)).length, rest = b.services.filter((x) => !ids.includes(x));
      return h('div', { class: 'stm-group' }, h('div', { class: 'stm-gh' }, h('b', { text: plain(g.label) }), h('span', { class: 'stm-note', text: n + ' of ' + ids.length }),
        h('button', { type: 'button', class: 'btn sm', 'aria-label': (n === ids.length ? 'None of ' : 'All of ') + plain(g.label), text: n === ids.length ? 'None' : 'All', onclick: () => { if (n === ids.length && !rest.length) { toast('Keep at least one service.'); return; } set('services', n === ids.length ? rest : [...rest, ...ids]); } })), chips(plain(g.label), L.map(one), (v) => b.services.includes(v), pick)); }); };
  return h('div', { class: 'stm-body' }, h('p', { class: 'stm-note' }, h('b', { text: st ? 'Style: ' + st.label + '. ' : 'Three different styles to choose from. ' }), 'Everything below is filled in from this site. Change what is not right.'),
    question(1, 'What is the site called, and whose is it?', both('Name', b.name, { max: 60 }), both('One line about it', b.line, { max: 160 }),
      again, tick('It is part of this company: use the same logo, phone, WhatsApp and addresses', b.own, (v) => set('own', v)), b.own ? null : h('p', { class: 'hint', text: 'The new site starts with its name as the logo and no phone numbers. Add its own in Site basics.' })),
    question(2, 'Who is it for?', text('The people you want to reach', b.audience.en, (v) => { b.audience.en = v; }, { max: 160, hint: 'Kept in the new site for Write with AI.' })),
    question(3, 'What should a visitor do?', chips('What should a visitor do?', GOALS, (v) => b.goal === v, (v) => set('goal', v))),
    question(4, 'Which services does it show?', select('From', b.root, [...(canJoin(D) ? [[ALL, 'All of them, on one site']] : []), ...roots.map((r) => [r.id, (r.parent ? '— ' : '') + plain(r.label)])], (v) => { const r = switchRoot(D, b, W.auto, v, W.picks); W.brief = r.brief; W.auto = r.auto; draw(); }),
      hasGroups(D, b.root) ? h('div', { class: 'field stm-f' }, h('b', { text: 'How deep? These get a page of their own' }), chips('How deep', PAGE_DEPTHS, (v) => b.depth === v, (v) => { W.brief = switchDepth(D, b, v, W.picks); draw(); })) : null,
      ...(b.root === ALL ? groups() : [chips('Services', list.map(one), (v) => b.services.includes(v), pick)]),
      h('p', { class: 'stm-note', role: 'status', text: pageCount(D, b) })),
    question(5, 'Which languages?', h('div', { class: 'stm-two' }, select('Languages', b.languages, [['both', 'English and Arabic'], ['en', 'English only'], ['ar', 'Arabic only']], (v) => set('languages', v)), b.languages === 'both' ? select('First language', b.defaultLang, [['en', 'English'], ['ar', 'Arabic']], (v) => set('defaultLang', v)) : null)),
    st ? null : question(6, 'How should it feel?', chips('How should it feel?', FEELS, (v) => b.feel.includes(v), (v) => flip('feel', v, 3)), h('p', { class: 'hint', text: 'Up to three. They decide which site styles come first.' })),
    question(6 + +!st, 'Which colours?', h('div', { class: 'stm-cs' }, ...['Main colour', 'Second colour', 'Third colour'].map((l, i) => colour(l, b.colours[i], (v, end) => { b.colours[i] = v; if (end) draw(); }, i > 0))), chips('Background', [['dark', 'On a dark background'], ['light', 'On a light background']], (v) => (v === 'dark') === b.dark, (v) => set('dark', v === 'dark'))),
    question(7 + +!st, 'How much 3D?', chips('How much 3D?', LEVELS_3D, (v) => b.level === v, (v) => set('level', v)), h('p', { class: 'hint', text: '3D loads only when a visitor gets near it. Older phones see still pictures.' })),
    question(8 + +!st, 'What real things may it show?', tick('The numbers already on this site', b.facts, (v) => { b.facts = v; }), tick('Mission, vision and values from this site', b.values, (v) => { b.values = v; }),
      select('Client logos', b.logos, [['', 'None'], ...logos.map((c) => [c.id, plain(c.label) || c.id])], (v) => { b.logos = v; }), workBox(D, b, set, draw)),
    question(9 + +!st, 'Anything to remember or to avoid?', text('Notes', b.note, (v) => { b.note = v; }, { area: true, max: 600, hint: 'Kept in the new site for Write with AI. The three home pages follow the answers above.' })),
    h('div', { class: 'row stm-go' }, h('button', { type: 'button', class: 'btn primary', text: 'Show three home pages', onclick: () => showHomes(draw) }), likedHomes(D, cleanBrief(D, b)).length ? h('button', { type: 'button', class: 'btn', text: 'Show the ones you liked', onclick: () => showHomes(draw, true) }) : null, h('button', { type: 'button', class: 'btn', text: 'Back to the style', onclick: () => { W.step = 'style'; draw(); } }), h('button', { type: 'button', class: 'btn', text: 'Cancel', onclick: () => { W = blank(); draw(); } })));
}

/** How many pages the answers make. */
function pageCount(D, b) { const n = planPages(D, b).filter((p) => p.on).length; return n + ' pages in all: one for each service, and Home, Services, About and Start a project' + (workPictures(D, b).length >= WORK_MIN ? ', and Work' : '') + '. You can leave some out later.'; }
/** Pictures of real work: labels, folders and single pictures together, with the ones that will show. */
function workBox(D, b, set, draw) {
  const L = workPictures(D, b), shown = L.slice(0, WORK_MAX), pics = (D.media || []).filter((m) => m && m.kind === 'image' && !m.hidden);
  const any = b.workTags.length || b.workCats.length || b.workIds.length, count = (id) => { const f = catFamily(D, id); return pics.filter((m) => f.has(m.category)).length; };
  const adder = (words, options, key) => { const s = h('select', { 'aria-label': words }, h('option', { value: '', text: words }), ...options.map(([v, l]) => h('option', { value: v, text: l }))); s.addEventListener('change', () => { if (s.value) set(key, [...b[key], s.value]); }); return s; };
  const labels = allLabels(pics).filter((l) => !b.workTags.some((t) => t.toLowerCase() === l.label.toLowerCase())).sort((x, y) => y.count - x.count).map((l) => [l.label, l.label + ' (' + l.count + ')']);
  const folders = shownCategories(D).filter((c) => !b.workCats.includes(c.id)).map((c) => [c.id, (c.parent ? '— ' : '') + plain(c.label), count(c.id)]).filter((x) => x[2]).map(([id, l, n]) => [id, l + ' (' + n + ')']);
  const chosen = [...b.workTags.map((t) => ['workTags', t, 'Label: ' + t]), ...b.workCats.map((c) => ['workCats', c, 'Folder: ' + (plain((D.categories.find((x) => x.id === c) || {}).label) || c)]), ...(b.workIds.length ? [['workIds', '', b.workIds.length + ' picked one by one']] : [])];
  const tray = h('div', { class: 'stm-tray' });
  if (W.picking) tray.append(libBrowser({ multi: true, kinds: ['image'], noun: 'pictures', addLabel: 'Use as real work', onClose: () => { W.picking = false; draw(); }, onAdd: (ids) => { W.picking = false; b.workOff = b.workOff.filter((x) => !ids.includes(x)); set('workIds', [...new Set([...b.workIds, ...ids])]); } }));
  return h('div', { class: 'field stm-f stm-work' }, h('b', { text: 'Pictures of real work' }),
    chosen.length ? h('div', { class: 'stm-chips' }, ...chosen.map(([key, v, l]) => h('button', { type: 'button', class: 'chip b on', 'aria-label': 'Remove ' + l, text: l + ' ×', onclick: () => set(key, v ? b[key].filter((x) => x !== v) : []) }))) : null,
    h('div', { class: 'stm-two' }, adder('Add a label…', labels, 'workTags'), adder('Add a folder…', folders, 'workCats')),
    W.picking ? null : h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn sm', html: IC.plus + 'Pick pictures one by one', onclick: () => { W.picking = true; draw(); } })), tray,
    h('p', { class: 'stm-note', role: 'status', text: !any ? 'None yet, so there is no Work page. Choose at least ' + WORK_MIN + ' pictures of real projects. Nothing is ever invented to fill it.' : L.length < WORK_MIN ? (L.length === 1 ? 'Only 1 picture' : 'Only ' + L.length + ' pictures') + '. A Work page needs ' + WORK_MIN + ', so it is left out for now.' : L.length > WORK_MAX ? L.length + ' pictures. The Work page shows these ' + WORK_MAX + '. Take out any that is not a real project and the next one comes in.' : L.length + ' pictures. They get a Work page. Take out any that is not a real project.' }),
    shown.length ? h('ul', { class: 'stm-pics' }, ...shown.map((m) => h('li', {}, mediaThumb(m.id), h('button', { type: 'button', 'aria-label': 'Take out ' + (plain(m.title) || plain(m.label) || 'this picture'), title: 'Take out', text: '×', onclick: () => { b.workIds = b.workIds.filter((x) => x !== m.id); set('workOff', [...b.workOff, m.id]); } })))) : null,
    b.workOff.length ? h('button', { type: 'button', class: 'btn sm ghost', text: 'Bring back the ' + b.workOff.length + ' taken out', onclick: () => set('workOff', []) }) : null);
}

/* ---------- 3. three home pages ---------- */
function next(b) {
  /* nothing like a home page with a thumbs down */
  const three = (seen) => withTaste(Store.draft, 3, (count, ok, have) => makeHomes(source(), b, { seed: ++SEED, seen: new Set([...seen, ...have.map((x) => x.key)]), count, ok: (o) => ok('home', homeParts(o)) }));
  let L = three(SEEN);
  if (L.length < 3) { SEEN = new Set(); L = three(SEEN); } // every mix has been shown: start again
  L.forEach((x) => SEEN.add(x.key)); return L;
}
const likedHomes = (D, b) => myHomes(D).filter((e) => homeFits(D, b, e.home));
/** liked: the home pages kept with a thumbs up instead of three new ones. */
function showHomes(draw, liked = false) {
  const D = source(), b = (W.brief = cleanBrief(D, W.brief)); if (!SEED) SEED = Math.floor(Math.random() * 9000);
  let made = [];
  const kept = liked ? likedHomes(D, b).slice(-3).reverse().map((e) => e.home) : [], fresh = (first = false) => { W.homes = first && kept.length ? kept : next(b); made = []; };
  const items = () => W.homes.map((x) => ({ label: x.name, sub: x.say }));
  fresh(true); if (PICK) PICK.close();
  PICK = openDesignPicker({
    head: 'Da Vinci', title: (kept.length ? 'Home pages you liked, for ' : 'Three home pages for ') + plain(b.name), note: 'Scroll inside each one. Look at the phone and the Arabic too. The other pages follow the one you pick.', noNow: true, langs: b.languages === 'both', tall: true, list: items(), moreLabel: 'Three more', useLabel: 'Build this one',
    scene: (i) => { const k = Math.max(0, i); /* no switch: light or dark picked on this device for the site itself never changes what the brief says */
      if (!made[k]) { made[k] = normalize(makeSite(b, W.homes[k], { only: ['home'] })); made[k].colorMode = { ...made[k].colorMode, toggle: false }; } return { cfg: made[k], page: 'home', modal: '' }; },
    rate: rating((i) => { const x = W.homes[i]; return x ? { of: x, kind: 'home', name: x.name + ': ' + x.say, parts: homeParts(x), keep: { home: x } } : null; }, () => { draw(); onTaste(); }),
    onMore: () => { fresh(); if (PICK) PICK.update({ list: items() }); }, onClose: () => { PICK = null; if (W.step === 'plan') { W.plan = null; W.src = null; draw(); } },
    onUse: async (i) => { PICK = null; if (!W.homes[i]) return; W.home = W.homes[i]; W.pages = W.plan ? planRows(D, b, W.plan) : planPages(D, b); W.step = 'pages'; W.idEdited = false; W.id = siteIdFrom(b.name.en || b.name.ar, W.taken); W.error = ''; draw();
      try { W.taken = (await listSites() || []).map((s) => s.id); } catch { W.taken = []; } if (!W.idEdited && W.taken.includes(W.id)) { W.id = siteIdFrom(b.name.en || b.name.ar, W.taken); if (W.step === 'pages') draw(); } },
  });
}

/* ---------- 4. the pages, then the site ---------- */
function pagesStep(D, draw) {
  const left = W.plan ? [...(W.sysNote ? [W.sysNote + ' Services that are there too come without its texts and pictures.'] : []), ...planLeft(D, W.brief, W.plan, SysLib.src)] : leftOut(D, W.brief), on = W.pages.filter((p) => p.on).length;
  const row = (p) => { const i = h('input', { type: 'text', class: 'stm-i', 'aria-label': 'Name in English', dir: 'ltr', maxlength: 60 }), a = h('input', { type: 'text', class: 'stm-i', 'aria-label': 'Name in Arabic', dir: 'rtl', maxlength: 60 }); i.value = p.title.en; a.value = p.title.ar; i.addEventListener('input', () => { p.title = { ...p.title, en: i.value }; }); a.addEventListener('input', () => { p.title = { ...p.title, ar: a.value }; });
    const c = h('input', { type: 'checkbox', 'aria-label': 'Make “' + (p.title.en || p.title.ar) + '”', disabled: p.must || p.off || W.busy ? true : null }); c.checked = p.on; c.addEventListener('change', () => { p.on = c.checked; draw(); });
    return h('li', { class: (p.on ? '' : 'is-off') + (p.under ? ' is-under' : '') }, c, h('div', { class: 'field stm-names' }, i, a), h('small', { class: 'stm-note', text: p.note }), p.parts && p.on ? h('div', { class: 'stm-parts', role: 'group', 'aria-label': 'What the About page shows' }, ...p.parts.map((x) => tick(x.label + (x.off ? ' (nothing to show yet)' : ''), x.on && !x.off, (v) => { x.on = v; }, { off: x.off || !!W.busy }))) : null); };
  const id = h('input', { type: 'text', dir: 'ltr', maxlength: 40, spellcheck: 'false' }); id.value = W.id;
  const good = () => siteIdOk(W.id) && !W.taken.includes(W.id), say = h('p', { class: 'stm-note', role: 'status' });
  const go = h('button', { type: 'button', class: 'btn primary', text: 'Build ' + on + ' pages', onclick: () => build(draw) });
  const check = () => { say.textContent = good() ? 'Small letters, numbers and dashes. It can’t be changed later.' : W.taken.includes(W.id) ? 'There is already a site with this address.' : 'Use at least three small letters, numbers or dashes.'; go.disabled = !!W.busy || !good(); };
  id.addEventListener('input', () => { W.id = id.value.trim().toLowerCase(); W.idEdited = true; check(); }); check();
  return h('div', { class: 'stm-body' }, h('p', { class: 'stm-note', text: 'Home page: ' + W.home.name + ', ' + W.home.say[0].toLowerCase() + W.home.say.slice(1) + '.' }), h('ul', { class: 'stm-pages' }, ...W.pages.flatMap((p, i) => [p.group && p.group !== (W.pages[i - 1] || {}).group ? h('li', { class: 'stm-ph' }, h('b', { text: p.group })) : null, row(p)].filter(Boolean))),
    left.length ? h('div', { class: 'stm-left' }, h('b', { text: W.plan ? 'Still to add, now or later' : 'Left out for now' }), h('ul', {}, ...left.map((x) => h('li', { text: x })))) : null,
    field('Address of the new site', id), say, Store.siteId || W.plan ? null : filesChoice(W.share, (v) => { W.share = v; }, !!W.busy), W.error ? h('p', { class: 'stm-err', role: 'alert', text: W.error }) : null, W.busy ? h('p', { class: 'stm-note', role: 'status', id: 'stmBusy', text: W.busy }) : null,
    h('div', { class: 'row stm-go' }, go, h('button', { type: 'button', class: 'btn', disabled: W.busy ? true : null, text: 'Other home pages', onclick: () => showHomes(draw) }), h('button', { type: 'button', class: 'btn', disabled: W.busy ? true : null, text: W.plan ? 'Back to the plan' : 'Back to the brief', onclick: () => { if (W.plan) startPlan(); else W.step = 'brief'; draw(); } })));
}
async function build(draw) {
  if (W.busy) return;
  const say = (t) => { W.busy = t; const el = document.getElementById('stmBusy'); if (el) el.textContent = t; };
  W.busy = 'Making the pages…'; W.error = ''; draw();
  try {
    const id = W.id, cfg = normalize(makeSite(W.brief, W.home, { pages: W.pages }));
    if (sizeKB(cfg) > 4000) throw new Error('This site is very large (' + sizeKB(cfg) + ' KB). Choose fewer services and try again.');
    const share = W.share && !Store.siteId, api = media(); // share: it shows Dorma's stored files; else its files get their own copies in the new site's folder
    if (api) { const r = await makeOwnCopies(cfg, (p) => ownsMediaPath(p, id) || (share && ownsMediaPath(p, '')), (p) => api.copy(p, id), (i, t) => say('Copying picture ' + i + ' of ' + t + '…')); if (r.failed) throw new Error(r.failed + ' pictures couldn’t be copied for the new site. Check the connection and try again.'); }
    if (share) markShared(cfg);
    say('Saving the new site…');
    const err = await createSite(id, plain(W.brief.name).trim(), W.plan ? 'plan' : 'davinci', W.plan ? 'plan' : 'da-vinci', cfg); if (err) throw new Error(err);
    W.made = id; W.madeName = plain(W.brief.name); W.step = 'done';
  } catch (e) { W.error = (e && e.message) || 'The site could not be made. Try again.'; }
  W.busy = ''; draw();
}
function doneStep(draw) {
  return h('div', { class: 'stm-body' }, h('p', {}, h('b', { text: '“' + W.madeName + '” is ready as a draft.' }), ' Open its studio to look at every page in the Live preview and change anything you like. It goes live only when you press Publish there.'),
    h('p', { class: 'stm-note', text: 'Next: Site care → Missing texts shows any text that still needs writing or translating, and can fill it with the free AI.' }),
    h('div', { class: 'row stm-go' }, h('a', { class: 'btn primary', href: studioUrl(W.made), text: 'Open its studio' }), h('button', { type: 'button', class: 'btn', text: 'Make another', onclick: () => { W = blank(); draw(); } })));
}
