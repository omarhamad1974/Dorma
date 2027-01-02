/* ================= STUDIO › BUILDING BLOCKS › MY CAROUSELS =================
   Every carousel made on its own: start from a template (or save one from a page), name it, time it on the timeline, then
   use it: on pages (linked, or as a copy), as a video, as swipe pictures. It took the place of Ads only carousels.
   Data and rules: adcarousels.js (the list, linked like a saved block), carouselstarts.js (templates and what fills them),
   carouseltime.js + carouseltimepanel.js (the timeline), adpreview.js (the preview). */
import { h, esc, plain } from './core';
import { Store, route } from './store';
import { isSystem } from './dormax';
import { Site } from './site';
import { IC, card, toast, touch, openPanel, masterDetail, Admin, carouselBody, categorySelect, F, confirmInline } from './admin';
import { panelLevel } from './roles';
import { adCarousels, siteCarousels, carouselName, adName, makeAdCopy, adFrom } from './adcarousels';
import { blockUses, deleteBlock, placement, copyOf, blockById } from './blocks';
import { carouselStarts, startSection, planCarousel, savePlan, placeOn, openingOf } from './carouselstarts';
import { adPreview } from './adpreview';
import { carouselTimeline } from './carouseltimepanel';
import { openCarousel } from './carouselpanel';
import { openFilm, filmOpen, closeFilm, panelFilm, savedFilm, setFilm } from './carouselfilmpanel';
import { servicePick } from './servicepick';
import { brings, depthOr, fillVoices } from './servicesource';
import { filmLength } from './carouselfilmplan';
import { carouselTimes, secsWords } from './carouseltime';
import { carouselSets, setById, applySet, readSet, filmWith } from './carouselsets';
import { nameIssue } from './names';
import { trySaved } from './testpagebar';
import { setsRow } from './carouselsetsui';
import './servicepick.css';

const KEY = 'carouselLib', PICKED = new Map();
/* A new carousel being set up. video: it is made to become a video straight away. */
const NEW = { on: false, start: '', kind: 'service', src: { id: '', depth: '' }, video: false, page: '', text: '', pics: '', name: '', set: '' };
const canPage = () => ['edit', 'publish'].includes(panelLevel(Store.perms, 'outline'));
const canSocial = () => !isSystem(Store.siteId); // every site has its own Social; Dorma X is not a website
const pageName = (p) => plain(p.title) || p.id;
const slidesWords = (a) => (a.source === 'tree' ? 'from your services' : (() => { const n = (a.slides || []).filter((x) => x && !x.hidden).length; return n + (n === 1 ? ' slide' : ' slides'); })());
const usesWords = (a) => { const n = blockUses(Store.draft, a.id).length; return n ? 'on ' + n + (n === 1 ? ' page' : ' pages') : 'not on a page'; };
const startNew = (video) => { NEW.on = true; NEW.video = video; if (video) NEW.kind = 'service'; openPanel(KEY); };
/** Opens "Video from a service", with this service picked when one is given. */
const fresh = () => Object.assign(NEW, { start: '', kind: 'service', src: { id: '', depth: '' }, text: '', pics: '', name: '', set: '' }); // nothing left over from the last one
export function newFrom(id, video = false) { fresh(); NEW.kind = 'service'; NEW.src = { id, depth: '' }; startNew(video && canSocial()); }
const open = (id) => { Admin.sel[KEY] = id; NEW.on = false; openPanel(KEY); };

export function panelCarouselLib(body) {
  const D = Store.draft; if (!Array.isArray(D.adCarousels)) D.adCarousels = [];
  const f = canSocial() ? filmOpen() : null; if (f && f.id === Admin.sel[KEY] && !NEW.on) { panelFilm(body, f); return; } closeFilm();
  if (NEW.on || !adCarousels(D).length) { newCarousel(body); return; }
  const site = siteCarousels(D);
  body.append(h('div', { class: 'cln-row field' }, h('button', { class: 'btn primary', type: 'button', html: IC.plus + 'New carousel', onclick: () => { fresh(); startNew(false); } }), canSocial() ? h('button', { class: 'btn', type: 'button', html: IC.plus + 'Video from a service', title: 'Pick a service: its pictures, words and voice come by themselves', onclick: () => { fresh(); startNew(true); } }) : null, fromPageRow(site)));
  masterDetail(body, { items: () => adCarousels(D), selKey: KEY, blank: true, label: (a) => adName(a), kind: (a) => slidesWords(a) + ' · ' + usesWords(a) + (a.tpl ? ' · template' : ''), detail: (a, redraw) => detail(D, a, redraw) });
}
/** "Save one from a page": a copy, the page keeps its own. */
function fromPageRow(site) {
  if (!site.length) return null;
  const s = h('select', { 'aria-label': 'Save a carousel from a page' }, h('option', { value: '', text: 'Save one from a page…' }), ...site.map(({ s: x, p }) => h('option', { value: x.id, text: carouselName(x, p) + ' · ' + pageName(p) + (x.hidden ? ' (hidden)' : '') })));
  s.addEventListener('change', () => { const a = makeAdCopy(Store.draft, s.value); if (!a) return; touch(); open(a.id); toast('Saved as “' + adName(a) + '”. The page keeps its own.'); });
  return s;
}

/* ---------- one carousel ---------- */
function detail(D, a, redraw) {
  const again = () => openPanel(KEY), full = () => { Site.preview = true; const k = '_ad/' + a.id; if (location.hash.slice(1) === k) route(); else location.hash = k; };
  let time = null; const slot = h('div');
  const pv = adPreview(a, { onShape: () => touch(), onAt: (s, step) => { if (time) time._at(s, step); } });
  const drawTime = () => { time = carouselTimeline(a, { picked: PICKED.get(a.id) || 0, onPick: (i) => PICKED.set(a.id, i), go: (i, stay) => pv._go(i, { stay }), onName: () => redraw() }); slot.replaceChildren(time); };
  drawTime();
  return [
    card('Preview', pv),
    card(h('span', { class: 'grow' }, 'Timeline'), h('p', { class: 'hint', style: 'margin:0', text: 'Tap a slide to work on it. Drag its right edge to keep it longer; drag a coloured line to choose when it appears.' }), slot),
    card('Saved settings', setsRow({ read: () => readSet(D, a, { film: savedFilm(a.id) }), use: (s) => { if (!s) return; applySet(D, a, s); setFilm(a.id, s); touch(); again(); toast('“' + s.name + '” is on this carousel.' + (s.film ? ' Its video uses it too.' : '')); } })),
    useCard(D, a, redraw),
    card(h('span', { class: 'grow' }, 'Name and settings'),
      F(a, 'name', 'text', 'Name in the studio', {}, () => redraw()),
      h('label', { class: 'toggle' }, h('input', { type: 'checkbox', checked: !!a.tpl, onchange: (e) => { a.tpl = e.target.checked; if (!a.tpl) delete a.tpl; touch(); redraw(); toast(a.tpl ? 'Offered under New carousel as your own template.' : 'No longer a template.'); } }), 'Use as a template for new carousels'),
      carouselBody(a, { noSlides: true, again, onName: () => redraw() }),
      h('p', { class: 'hint', style: 'margin:0', text: adFrom(D, a) + '.' }),
      h('div', { class: 'cln-row field' },
        h('button', { class: 'btn sm', type: 'button', html: IC.eye + 'Full screen', onclick: full }),
        h('button', { class: 'btn sm', type: 'button', html: IC.eye + 'Try it on the Test page', title: 'A page only you see: check it there on your phone, then put it on a real page', onclick: () => trySaved(a.id) }),
        h('button', { class: 'btn sm', type: 'button', html: IC.copy + 'Duplicate', onclick: () => { const c = makeAdCopy(D, a.id); touch(); open(c.id); toast('Duplicated. The copy isn’t on any page.'); } }),
        h('button', { class: 'btn danger sm', type: 'button', text: 'Delete', onclick: (e) => { const n = blockUses(D, a.id).length;
          confirmInline(e.currentTarget, 'Delete “' + adName(a) + '”?' + (n ? ' ' + (n === 1 ? 'The page' : 'The ' + n + ' pages') + ' showing it keep a copy, so nothing disappears.' : '') + ' Videos and pictures already made from it stay in Saved work.', () => { deleteBlock(D, a.id); touch(); openPanel(KEY); toast('Carousel deleted.'); }); } })))
  ];
}

/** Use it: on a page, as a video, as swipe pictures. */
function useCard(D, a, redraw) {
  const uses = h('div', { class: 'blk-uses' }), place = h('div', { class: 'cln-row field' });
  const draw = () => { uses.textContent = ''; blockUses(D, a.id).forEach((u) => uses.append(h('div', { class: 'blk-use' }, h('span', { class: 'k', text: 'Page' }), h('b', { text: u.title }), u.hidden ? h('span', { class: 'warn', text: ' · hidden there' }) : null,
      h('button', { class: 'btn sm', type: 'button', text: 'Open', onclick: () => { Admin.sel.pages = u.id; Admin.openSec = u.section; openPanel('pages'); } })))); };
  if (canPage()) {
    const where = h('select', { 'aria-label': 'Page' }, ...D.pages.map((p) => h('option', { value: p.id, text: pageName(p) }))), spot = h('select', { 'aria-label': 'Where on the page' });
    const drawSpot = () => { const p = D.pages.find((x) => x.id === where.value), op = openingOf(p); spot.replaceChildren(...[op ? h('option', { value: 'instead', text: 'Instead of its opening (kept there, hidden)' }) : null, h('option', { value: 'start', text: 'At the top' }), h('option', { value: 'end', text: 'At the end' })].filter(Boolean)); };
    where.addEventListener('change', drawSpot); drawSpot();
    const put = (linked) => { const p = D.pages.find((x) => x.id === where.value); if (!p) return; const s = linked ? placement(a.id) : copyOf(blockById(D, a.id)), old = placeOn(p, s, spot.value); touch(); draw(); drawSpot(); redraw();
      toast((linked ? 'Linked on ' : 'Copied to ') + pageName(p) + (old ? '. Its old opening is still there, hidden.' : '.')); };
    place.append(where, spot, h('button', { class: 'btn sm primary', type: 'button', html: IC.link + 'Put it there, linked', title: 'Later changes here show on that page too', onclick: () => put(true) }), h('button', { class: 'btn sm', type: 'button', html: IC.copy + 'Put a copy', title: 'That page gets its own, to change on its own', onclick: () => put(false) }));
  }
  draw();
  return card(h('span', { class: 'grow' }, 'Use it'), uses, place.children.length ? place : null,
    canSocial() ? h('div', { class: 'cln-row field' },
      h('button', { class: 'btn sm', type: 'button', text: 'Make a video', onclick: () => openFilm(a.id) }),
      h('button', { class: 'btn sm', type: 'button', text: 'Swipe pictures and PDF', onclick: () => { openCarousel('ad:' + a.id); } })) : null,
    canSocial() ? F(a, 'linkPage', 'page', 'Page your posts link to', {}, () => redraw()) : null);
}

/* ---------- a new one ---------- */
/** A drawing of a template from its own settings: where the words and the picture sit, and how pictures change. */
function startArt(sec) {
  const mid = sec.wordsAlign === 'center', side = sec.layout === 'side', dots = sec.change === 'dots', x = mid ? 80 : 14, y = mid ? 40 : side ? 36 : 52;
  const line = (w, yy, hh, f, o = 1) => `<rect x="${mid ? 80 - w / 2 : x}" y="${yy}" width="${w}" height="${hh}" rx="${hh / 2}" fill="${f}" opacity="${o}"/>`;
  const pic = side ? `<circle cx="118" cy="45" r="30" fill="${esc(sec.sideColor || '#ed0677')}"/><circle cx="118" cy="38" r="11" fill="#f4d9c6"/><path d="M98 68c2-13 10-19 20-19s18 6 20 19z" fill="#f4d9c6"/>`
    : '<path d="M0 62 38 32l26 20 34-30 62 44v24H0z" fill="#2f6ea3"/><circle cx="126" cy="20" r="9" fill="#ffd66b"/><path d="M0 40h160v50H0z" fill="#06101f" opacity=".55"/>';
  let ink = ''; if (dots) for (let i = 0; i < 10; i++) for (let j = 0; j < 6; j++) ink += `<circle cx="${84 + i * 8 + (j % 2) * 4}" cy="${6 + j * 8}" r="${(0.6 + i * 0.32).toFixed(2)}" fill="${['#00aeef', '#ec008c', '#ffd400'][(i + j) % 3]}"/>`;
  const thing = sec.object ? `<g transform="translate(116 ${mid ? 22 : 42})"><path d="M0-26 24-14v26L0 26-24 12v-26z" fill="#ffd400"/><path d="M0-2 24-14v26L0 26z" fill="#c79a00"/><path d="M0-26 24-14 0-2-24-14z" fill="#ffe98a"/></g><path d="M82 70c12 10 52 12 68 0" fill="none" stroke="#fff" stroke-width="2" opacity=".6"/><path d="m150 70-9 0m9 0-3 8" stroke="#fff" stroke-width="2" opacity=".6"/>` : '', plain = sec.object && sec.objBehind === 'colour';
  const steps = sec.steps === 'stay' ? [0, 1, 2].map((i) => `<rect x="${14 + i * 30}" y="74" width="26" height="8" rx="4" fill="${i ? 'none' : '#ffd400'}" stroke="#ffd400"/>`).join('') : `<rect x="${mid ? 66 : 14}" y="${y + 22}" width="28" height="8" rx="4" fill="#ffd400"/>`;
  return `<svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="160" height="90" fill="${plain ? esc(sec.objBg || '#0b3a66') : '#0e2440'}"/>${plain ? '' : pic}${ink}${thing}${line(mid ? 84 : 64, y, 8, '#fff')}${line(mid ? 56 : 44, y + 12, 4, '#fff', 0.7)}${steps}</svg>`;
}
const BLANK_ART = '<svg viewBox="0 0 160 90" aria-hidden="true"><rect x="8" y="8" width="144" height="74" rx="8" fill="none" stroke="currentColor" stroke-dasharray="5 5" opacity=".5"/><path d="M80 33v24M68 45h24" stroke="currentColor" stroke-width="3" opacity=".7"/></svg>';
/** What a service brought, in words: "6 slides, about 48 s: 6 pictures, 6 short texts, English voice for 2." */
function broughtWords(D, plan, video) {
  const sec = plan.section, slides = JSON.parse(JSON.stringify(sec.slides || [])); fillVoices(D, slides); const b = brings(slides), many = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const len = secsWords(Math.round(filmLength(carouselTimes({ ...D, flows: [...(D.flows || []), ...plan.flows] }, sec).rows, D.motion, sec))), v = b.voices;
  return many(b.slides, 'slide') + (video ? ', about ' + len + ' before any voice' : '') + ': ' + many(b.pictures, 'picture') + ', ' + many(b.texts, 'short text')
    + (video ? (v.en || v.ar ? ', a voice for ' + [v.en ? v.en + ' in English' : '', v.ar ? v.ar + ' in Arabic' : ''].filter(Boolean).join(' and ') : ', no recorded voice yet (you can record it next)') : '') + '.'
    + (b.bare.length ? ' No picture to use for ' + b.bare.join(', ') + ': add one in the Library' + (((D.motion || {}).deco || {}).picsMarked === 'strict' ? ', marked For the website.' : '.') : '');
}
function newCarousel(body) {
  const D = Store.draft, starts = carouselStarts(D), first = !adCarousels(D).length, video = NEW.video && canSocial();
  if (!starts.some((s) => s.id === NEW.start)) NEW.start = starts[0].id;
  if (!NEW.page) NEW.page = D.site.homePage || (D.pages[0] || {}).id || '';
  const fits = () => (startSection(D, NEW.start).steps === 'stay' ? 'all' : '1'), deepNow = () => (NEW.src.id ? depthOr(D, NEW.src.id, NEW.src.depth || fits(), 'all') : '');
  const about = () => (NEW.kind === 'service' ? { kind: NEW.src.id ? 'service' : '', id: NEW.src.id, depth: deepNow(), n: NEW.src.n, per: NEW.src.per, lines: NEW.src.lines } : NEW.kind === 'page' ? { kind: 'page', id: NEW.page } : NEW.kind === 'words' ? { kind: NEW.text.trim() ? 'words' : '', text: NEW.text, pics: NEW.pics } : { kind: '' });
  let plan = null, make = null; const say = h('p', { class: 'hint', style: 'margin:0', role: 'status' }), name = h('input', { type: 'text', value: NEW.name, 'aria-label': 'Name of the carousel' });
  name.addEventListener('input', () => { NEW.name = name.value; });
  const temp = { id: 'ad-new', type: 'heroCarousel' };
  const replan = () => { plan = planCarousel(D, NEW.start, about()); const set = setById(D, NEW.set); if (set) applySet({ ...D, flows: [...(D.flows || []), ...plan.flows] }, plan.section, set); const n = (plan.section.slides || []).length; name.placeholder = plan.name;
    if (about().kind === 'service') say.textContent = broughtWords(D, plan, video); else say.textContent = n + (n === 1 ? ' slide' : ' slides') + (about().kind ? '' : ', with sample words to replace') + '. Everything can be changed on the timeline.';
    if (make) make.disabled = video && !NEW.src.id; };
  replan();
  const cfgOf = () => ({ ...D, flows: [...(D.flows || []), ...plan.flows], adCarousels: [{ ...plan.section, id: 'ad-new', name: plan.name }] });
  const pv = adPreview(temp, { cfgOf, shapes: false, note: 'A preview of what you will get. Nothing is saved until you press Make it.' });
  let t = 0; const changed = () => { clearTimeout(t); t = setTimeout(() => { replan(); pv._push(); }, 250); };
  const tiles = h('div', { class: 'cln-tiles', role: 'radiogroup', 'aria-label': 'Template' });
  const drawTiles = () => tiles.replaceChildren(...starts.map((s) => h('button', { class: 'cln-tile' + (s.id === NEW.start ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': String(s.id === NEW.start), title: s.hint, onclick: () => { NEW.start = s.id; drawTiles(); drawAbout(); changed(); } },
    h('span', { html: s.id === 'blank' ? BLANK_ART : startArt(startSection(D, s.id)) }), h('b', { text: s.label }), s.own ? h('small', { text: 'Your template' }) : null)));
  drawTiles();
  const box = h('div', { class: 'cln-about field' }), KINDS = [['service', 'A service or folder'], ['page', 'A page'], ['words', 'My own words'], ['', 'Sample words']];
  const drawAbout = () => { box.textContent = '';
    if (!video) box.append(h('div', { class: 'chips' }, ...KINDS.map(([k, l]) => h('button', { type: 'button', class: 'chip' + (NEW.kind === k ? ' on' : ''), 'aria-pressed': String(NEW.kind === k), text: l, onclick: () => { NEW.kind = k; drawAbout(); changed(); } }))));
    if (NEW.kind === 'service') box.append(servicePick(NEW.src, { onChange: changed, fallback: fits, perOn: () => startSection(D, NEW.start).steps !== 'stay' }));
    if (NEW.kind === 'page') { const s = h('select', { 'aria-label': 'Page' }, ...D.pages.map((p) => { const o = h('option', { value: p.id, text: pageName(p) }); if (p.id === NEW.page) o.selected = true; return o; })); s.addEventListener('change', () => { NEW.page = s.value; changed(); }); box.append(s); }
    if (NEW.kind === 'words') { const x = h('textarea', { placeholder: 'One slide per line, for example:\nPacked to be noticed: boxes made to your size\nReady for the shelf: cut, folded and delivered', 'aria-label': 'Your words, one slide per line', dir: 'auto' }); x.value = NEW.text; x.addEventListener('input', () => { NEW.text = x.value; changed(); });
      box.append(x, categorySelect(NEW.pics, (v) => { NEW.pics = v; changed(); }, { allLabel: 'Pictures: I will pick them later' })); } };
  drawAbout();
  make = h('button', { class: 'btn primary', type: 'button', html: IC.check + (video ? 'Go on to the video' : 'Make it'), disabled: video && !NEW.src.id, onclick: () => { clearTimeout(t); replan(); const bad = nameIssue(NEW.name.trim() || (about().kind ? plan.name : '')); if (bad) { toast(bad); name.focus(); return; } const a = savePlan(D, plan, NEW.name.trim()); NEW.name = '';
    if (video) { fillVoices(D, a.slides); touch(); NEW.on = false; NEW.video = false; const film = filmWith({}, setById(D, NEW.set)); openFilm(a.id, { ...film, voice: { ...(film.voice || {}), on: true } }); return; }
    touch(); open(a.id); toast('“' + adName(a) + '” is ready. Its slides are on the timeline.'); } });
  body.append(...[
    h('div', { class: 'cln-row field' }, first ? null : h('button', { class: 'btn sm', type: 'button', text: '← Back to my carousels', onclick: () => { NEW.on = false; NEW.video = false; openPanel(KEY); } }), video ? null : fromPageRow(siteCarousels(D)),
      first && canSocial() ? h('button', { class: 'btn sm', type: 'button', text: video ? 'Make a carousel instead' : 'Video from a service', onclick: () => startNew(!video) }) : null),
    video ? h('p', { class: 'adm-intro', text: 'Pick a service and how deep to go. Its pictures, short texts and recorded voice come by themselves. A Library folder, such as office photos, works too. Then you check it all and make the video.' }) : null,
    card(h('span', { class: 'grow' }, '1. What is it about?'), box, say),
    card(h('span', { class: 'grow' }, '2. Pick a template'), tiles),
    carouselSets(D).length ? card('Saved settings', setsRow({ read: null, picked: NEW.set, use: (s) => { NEW.set = s ? s.id : ''; if (s && s.per) NEW.src.per = s.per; drawAbout(); changed(); } })) : null,
    card('Preview', pv),
    card(h('span', { class: 'grow' }, '3. Name it'), h('div', { class: 'cln-row field' }, name, make))].filter(Boolean));
}

/* ---------- on a page's own carousel ---------- */
/** Two buttons for a carousel edited on its page: keep a copy in the list, or move it there and show it linked. */
export function saveFromPage(s, list, redraw) {
  const D = Store.draft;
  const copy = () => { const a = makeAdCopy(D, s.id); if (!a) return; touch(); toast('Saved as “' + adName(a) + '” under My carousels.'); };
  const link = () => { const a = makeAdCopy(D, s.id), i = list.indexOf(s); if (!a || i < 0) return; const pl = placement(a.id); pl.id = s.id; if (s.anchor) pl.anchor = s.anchor; if (s.hidden) pl.hidden = true; if (s.previewOnly) pl.previewOnly = true; list[i] = pl; touch(); redraw(); toast('Saved as “' + adName(a) + '”. This page now shows it linked.'); };
  return [h('button', { class: 'btn sm', type: 'button', html: IC.copy + 'Save to My carousels', title: 'Keeps this one here and saves a copy you can time, place on other pages, or turn into a video', onclick: copy }),
    h('button', { class: 'btn sm', type: 'button', html: IC.link + 'Save and link here', title: 'Moves it to My carousels; this page shows it linked, so one edit changes every page that has it', onclick: link })];
}
