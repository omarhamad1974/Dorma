/* ================= DESIGN › DA VINCI › A WHOLE WEBSITE =================
   The card "Make a whole website": the style first (or a surprise), then ten questions, already filled in from what this
   studio knows; three home pages side by side (designpicker.js); the list of pages and what goes on About; then a new site of its own (table sites), as a draft. This site is not
   touched. The rules are in sitemaker.js; no AI is used here. */
import './sitemakerpanel.css';
import { h, plain } from './core';
import { Store, media, ownsMediaPath, normalize, listSites, createSite } from './store';
import { card, toast } from './admin';
import { openDesignPicker } from './designpicker';
import { makeOwnCopies } from './libtools';
import { siteIdFrom, siteIdOk, sizeKB } from './sitekits';
import { studioUrl } from './sitespanel';
import { face } from './stylespanel';
import { styleOf } from './stylekit';
import { allLabels } from './labels';
import { GOALS, FEELS, LEVELS_3D, rootsFor, mainServices, hasGroups, PAGE_DEPTHS, MAKER_STYLES, briefFrom, cleanBrief, makeHomes, planPages, leftOut, workPictures, homeFits, buildWebsite } from './sitemaker';
import { withTaste, homeParts } from './taste';
import { rating } from './tasteui';
import { myHomes } from './davincikeep';

/** What has been answered so far; it survives redraws while the studio is open. */
const blank = () => ({ step: 'start', brief: null, homes: [], home: null, pages: [], id: '', idEdited: false, taken: [], made: '', madeName: '', busy: '', error: '' });
let W = blank(), SEEN = new Set(), SEED = 0, PICK = null;
const may = () => Store.isOwner || Store.mode === 'local';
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
  const D = Store.draft;
  if (W.step === 'start') {
    const roots = rootsFor(D);
    return card('Make a whole website', h('p', { class: 'adm-intro', text: 'Choose a style, answer a short brief, pick one of three home pages, and Da Vinci builds every page in that look, in English and Arabic. It becomes a separate site, as a draft: this site does not change, and nobody sees the new one until you publish it.' }),
      may() ? h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn primary', disabled: roots.length ? null : true, text: 'Choose the style', onclick: () => { W = { ...blank(), step: 'style', brief: briefFrom(D, (roots.find((r) => /agency/.test(r.id)) || roots[0]).id) }; draw(); } })) : h('p', { class: 'hint', text: 'Only the owner can make new sites.' }),
      may() && !roots.length ? h('p', { class: 'hint', text: 'Add your services first (Pages and content → Services and categories): the pages are made from them.' }) : null);
  }
  const at = STEPS.findIndex((s) => s[0] === W.step), bar = h('ol', { class: 'stm-steps' }, ...STEPS.map(([, l], i) => h('li', { class: i === at ? 'on' : i < at ? 'done' : '', 'aria-current': i === at ? 'step' : null, text: l })));
  return card('Make a whole website', bar, W.step === 'style' ? styleStep(D, draw) : W.step === 'brief' ? briefStep(D, draw) : W.step === 'pages' ? pagesStep(D, draw) : doneStep(draw));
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
  const b = W.brief, roots = rootsFor(D), list = mainServices(D, b.root, b.depth), st = styleOf(b.style), labels = allLabels(D.media), logos = (D.categories || []).filter((c) => c && !c.parent && c.kind !== 'service' && (D.media || []).some((m) => m && m.category === c.id && m.kind === 'image'));
  const set = (k, v) => { b[k] = v; draw(); }, flip = (k, v, max = 99) => set(k, b[k].includes(v) ? b[k].filter((x) => x !== v) : [...b[k], v].slice(-max));
  const work = workPictures(D, b).length;
  return h('div', { class: 'stm-body' }, h('p', { class: 'stm-note' }, h('b', { text: st ? 'Style: ' + st.label + '. ' : 'Three different styles to choose from. ' }), 'Everything below is filled in from this site. Change what is not right.'),
    question(1, 'What is the site called, and whose is it?', both('Name', b.name, { max: 60 }), both('One line about it', b.line, { max: 160 }),
      tick('It is part of this company: use the same logo, phone, WhatsApp and addresses', b.own, (v) => set('own', v)), b.own ? null : h('p', { class: 'hint', text: 'The new site starts with its name as the logo and no phone numbers. Add its own in Site basics.' })),
    question(2, 'Who is it for?', text('The people you want to reach', b.audience.en, (v) => { b.audience.en = v; }, { max: 160, hint: 'Kept in the new site for Write with AI.' })),
    question(3, 'What should a visitor do?', chips('What should a visitor do?', GOALS, (v) => b.goal === v, (v) => set('goal', v))),
    question(4, 'Which services does it show?', select('From', b.root, roots.map((r) => [r.id, (r.parent ? '— ' : '') + plain(r.label)]), (v) => { const f = briefFrom(D, v); W.brief = { ...b, root: v, depth: 'all', services: f.services, line: f.line, name: f.name }; draw(); }),
      hasGroups(D, b.root) ? h('div', { class: 'field stm-f' }, h('b', { text: 'How deep? These get a page of their own' }), chips('How deep', PAGE_DEPTHS, (v) => b.depth === v, (v) => { b.services = mainServices(D, b.root, v).map((c) => c.id); set('depth', v); })) : null,
      chips('Services', list.map((c) => [c.id, plain(c.label)]), (v) => b.services.includes(v), (v) => { if (b.services.length === 1 && b.services[0] === v) { toast('Keep at least one service.'); return; } flip('services', v); })),
    question(5, 'Which languages?', h('div', { class: 'stm-two' }, select('Languages', b.languages, [['both', 'English and Arabic'], ['en', 'English only'], ['ar', 'Arabic only']], (v) => set('languages', v)), b.languages === 'both' ? select('First language', b.defaultLang, [['en', 'English'], ['ar', 'Arabic']], (v) => set('defaultLang', v)) : null)),
    st ? null : question(6, 'How should it feel?', chips('How should it feel?', FEELS, (v) => b.feel.includes(v), (v) => flip('feel', v, 3)), h('p', { class: 'hint', text: 'Up to three. They decide which site styles come first.' })),
    question(6 + +!st, 'Which colours?', h('div', { class: 'stm-cs' }, ...['Main colour', 'Second colour', 'Third colour'].map((l, i) => colour(l, b.colours[i], (v, end) => { b.colours[i] = v; if (end) draw(); }, i > 0))), chips('Background', [['dark', 'On a dark background'], ['light', 'On a light background']], (v) => (v === 'dark') === b.dark, (v) => set('dark', v === 'dark'))),
    question(7 + +!st, 'How much 3D?', chips('How much 3D?', LEVELS_3D, (v) => b.level === v, (v) => set('level', v)), h('p', { class: 'hint', text: '3D loads only when a visitor gets near it. Older phones see still pictures.' })),
    question(8 + +!st, 'What real things may it show?', tick('The numbers already on this site', b.facts, (v) => { b.facts = v; }), tick('Mission, vision and values from this site', b.values, (v) => { b.values = v; }),
      h('div', { class: 'stm-two' }, select('Client logos', b.logos, [['', 'None'], ...logos.map((c) => [c.id, plain(c.label) || c.id])], (v) => { b.logos = v; }), select('Pictures of real work', b.workTag, [['', 'None yet'], ...labels.map((l) => [l.label, 'Labelled “' + l.label + '” (' + l.count + ')'])], (v) => set('workTag', v))),
      h('p', { class: 'stm-note', text: b.workTag ? (work >= 3 ? work + ' pictures. They get a Work page.' : 'Only ' + work + ' with this label. A Work page needs three.') : 'Give pictures of real projects a label in the Library to get a Work page. Nothing is ever invented to fill it.' })),
    question(9 + +!st, 'Anything to remember or to avoid?', text('Notes', b.note, (v) => { b.note = v; }, { area: true, max: 600, hint: 'Kept in the new site for Write with AI. The three home pages follow the answers above.' })),
    h('div', { class: 'row stm-go' }, h('button', { type: 'button', class: 'btn primary', text: 'Show three home pages', onclick: () => showHomes(draw) }), likedHomes(D, cleanBrief(D, b)).length ? h('button', { type: 'button', class: 'btn', text: 'Show the ones you liked', onclick: () => showHomes(draw, true) }) : null, h('button', { type: 'button', class: 'btn', text: 'Back to the style', onclick: () => { W.step = 'style'; draw(); } }), h('button', { type: 'button', class: 'btn', text: 'Cancel', onclick: () => { W = blank(); draw(); } })));
}

/* ---------- 3. three home pages ---------- */
function next(b) {
  /* nothing like a home page with a thumbs down */
  const three = (seen) => withTaste(Store.draft, 3, (count, ok, have) => makeHomes(Store.draft, b, { seed: ++SEED, seen: new Set([...seen, ...have.map((x) => x.key)]), count, ok: (o) => ok('home', homeParts(o)) }));
  let L = three(SEEN);
  if (L.length < 3) { SEEN = new Set(); L = three(SEEN); } // every mix has been shown: start again
  L.forEach((x) => SEEN.add(x.key)); return L;
}
const likedHomes = (D, b) => myHomes(D).filter((e) => homeFits(D, b, e.home));
/** liked: the home pages kept with a thumbs up instead of three new ones. */
function showHomes(draw, liked = false) {
  const D = Store.draft, b = (W.brief = cleanBrief(D, W.brief)); if (!SEED) SEED = Math.floor(Math.random() * 9000);
  let made = [];
  const kept = liked ? likedHomes(D, b).slice(-3).reverse().map((e) => e.home) : [], fresh = (first = false) => { W.homes = first && kept.length ? kept : next(b); made = []; };
  const items = () => W.homes.map((x) => ({ label: x.name, sub: x.say }));
  fresh(true); if (PICK) PICK.close();
  PICK = openDesignPicker({
    head: 'Da Vinci', title: (kept.length ? 'Home pages you liked, for ' : 'Three home pages for ') + plain(b.name), note: 'Scroll inside each one. Look at the phone and the Arabic too. The other pages follow the one you pick.', noNow: true, langs: b.languages === 'both', tall: true, list: items(), moreLabel: 'Three more', useLabel: 'Build this one',
    scene: (i) => { const k = Math.max(0, i); return { cfg: (made[k] = made[k] || normalize(buildWebsite(D, b, W.homes[k], { only: ['home'] }))), page: 'home', modal: '' }; },
    rate: rating((i) => { const x = W.homes[i]; return x ? { of: x, kind: 'home', name: x.name + ': ' + x.say, parts: homeParts(x), keep: { home: x } } : null; }, () => { draw(); onTaste(); }),
    onMore: () => { fresh(); if (PICK) PICK.update({ list: items() }); }, onClose: () => { PICK = null; },
    onUse: async (i) => { PICK = null; W.home = W.homes[i]; W.pages = planPages(D, b); W.step = 'pages'; W.idEdited = false; W.id = siteIdFrom(b.name.en || b.name.ar, W.taken); W.error = ''; draw();
      try { W.taken = (await listSites() || []).map((s) => s.id); } catch { W.taken = []; } if (!W.idEdited && W.taken.includes(W.id)) { W.id = siteIdFrom(b.name.en || b.name.ar, W.taken); if (W.step === 'pages') draw(); } },
  });
}

/* ---------- 4. the pages, then the site ---------- */
function pagesStep(D, draw) {
  const left = leftOut(D, W.brief), on = W.pages.filter((p) => p.on).length;
  const row = (p) => { const i = h('input', { type: 'text', class: 'stm-i', 'aria-label': 'Name in English', dir: 'ltr', maxlength: 60 }), a = h('input', { type: 'text', class: 'stm-i', 'aria-label': 'Name in Arabic', dir: 'rtl', maxlength: 60 }); i.value = p.title.en; a.value = p.title.ar; i.addEventListener('input', () => { p.title = { ...p.title, en: i.value }; }); a.addEventListener('input', () => { p.title = { ...p.title, ar: a.value }; });
    const c = h('input', { type: 'checkbox', 'aria-label': 'Make “' + (p.title.en || p.title.ar) + '”', disabled: p.must || p.off || W.busy ? true : null }); c.checked = p.on; c.addEventListener('change', () => { p.on = c.checked; draw(); });
    return h('li', { class: (p.on ? '' : 'is-off') + (p.under ? ' is-under' : '') }, c, h('div', { class: 'field stm-names' }, i, a), h('small', { class: 'stm-note', text: p.note }), p.parts && p.on ? h('div', { class: 'stm-parts', role: 'group', 'aria-label': 'What the About page shows' }, ...p.parts.map((x) => tick(x.label + (x.off ? ' (nothing to show yet)' : ''), x.on && !x.off, (v) => { x.on = v; }, { off: x.off || !!W.busy }))) : null); };
  const id = h('input', { type: 'text', dir: 'ltr', maxlength: 40, spellcheck: 'false' }); id.value = W.id;
  const good = () => siteIdOk(W.id) && !W.taken.includes(W.id), say = h('p', { class: 'stm-note', role: 'status' });
  const go = h('button', { type: 'button', class: 'btn primary', text: 'Build ' + on + ' pages', onclick: () => build(draw) });
  const check = () => { say.textContent = good() ? 'Small letters, numbers and dashes. It can’t be changed later.' : W.taken.includes(W.id) ? 'There is already a site with this address.' : 'Use at least three small letters, numbers or dashes.'; go.disabled = !!W.busy || !good(); };
  id.addEventListener('input', () => { W.id = id.value.trim().toLowerCase(); W.idEdited = true; check(); }); check();
  return h('div', { class: 'stm-body' }, h('p', { class: 'stm-note', text: 'Home page: ' + W.home.name + ', ' + W.home.say[0].toLowerCase() + W.home.say.slice(1) + '.' }), h('ul', { class: 'stm-pages' }, ...W.pages.map(row)),
    left.length ? h('div', { class: 'stm-left' }, h('b', { text: 'Left out for now' }), h('ul', {}, ...left.map((x) => h('li', { text: x })))) : null,
    field('Address of the new site', id), say, W.error ? h('p', { class: 'stm-err', role: 'alert', text: W.error }) : null, W.busy ? h('p', { class: 'stm-note', role: 'status', id: 'stmBusy', text: W.busy }) : null,
    h('div', { class: 'row stm-go' }, go, h('button', { type: 'button', class: 'btn', disabled: W.busy ? true : null, text: 'Other home pages', onclick: () => showHomes(draw) }), h('button', { type: 'button', class: 'btn', disabled: W.busy ? true : null, text: 'Back to the brief', onclick: () => { W.step = 'brief'; draw(); } })));
}
async function build(draw) {
  if (W.busy) return;
  const say = (t) => { W.busy = t; const el = document.getElementById('stmBusy'); if (el) el.textContent = t; };
  W.busy = 'Making the pages…'; W.error = ''; draw();
  try {
    const id = W.id, cfg = normalize(buildWebsite(Store.draft, W.brief, W.home, { pages: W.pages }));
    if (sizeKB(cfg) > 4000) throw new Error('This site is very large (' + sizeKB(cfg) + ' KB). Choose fewer services and try again.');
    const api = media(); // its pictures get their own copies in the new site's folder, so no file is shared
    if (api) { const r = await makeOwnCopies(cfg, (p) => ownsMediaPath(p, id), (p) => api.copy(p, id), (i, t) => say('Copying picture ' + i + ' of ' + t + '…')); if (r.failed) throw new Error(r.failed + ' pictures couldn’t be copied for the new site. Check the connection and try again.'); }
    say('Saving the new site…');
    const err = await createSite(id, plain(W.brief.name).trim(), 'davinci', 'da-vinci', cfg); if (err) throw new Error(err);
    W.made = id; W.madeName = plain(W.brief.name); W.step = 'done';
  } catch (e) { W.error = (e && e.message) || 'The site could not be made. Try again.'; }
  W.busy = ''; draw();
}
function doneStep(draw) {
  return h('div', { class: 'stm-body' }, h('p', {}, h('b', { text: '“' + W.madeName + '” is ready as a draft.' }), ' Open its studio to look at every page in the Live preview and change anything you like. It goes live only when you press Publish there.'),
    h('p', { class: 'stm-note', text: 'Next: Site care → Missing texts shows any text that still needs writing or translating, and can fill it with the free AI.' }),
    h('div', { class: 'row stm-go' }, h('a', { class: 'btn primary', href: studioUrl(W.made), text: 'Open its studio' }), h('button', { type: 'button', class: 'btn', text: 'Make another', onclick: () => { W = blank(); draw(); } })));
}
