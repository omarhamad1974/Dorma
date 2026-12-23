/* ================= STUDIO › SPOTLIGHT PAGES =================
   A Spotlight page is edited like any other page (Pages and content → Pages, its own group at the top of the list).
   Here: its first card (on or off, instead of the site or before it, dates, how often), the pictures of its cover and
   the ready designs. Rules: spotlight.js. */
import './spotlight.css';
import { h, plain, uid } from './core';
import { Store } from './store';
import { IC, card, fieldsFor, touch, toast, whenField, fmtWhen, libBrowser, mediaThumb, previewDraft } from './admin';
import { untilText } from './schedule';
import { siteContacts } from './contact';
import { SPOT_DEFAULTS, SPOT_DESIGNS, SPOT_MODES, SPOT_OFTEN, SPOT_WHERE, coverIn, isSpot, makeSpot, spotClashes, spotNow, spotOf, spotState, suggestPictures } from './spotlight';

const nameOf = (p) => plain(p.title) || p.id;
const liveCopy = (p) => ((Store.live && Store.live.pages) || []).find((x) => x && x.id === p.id && isSpot(x)) || null;
const SAME = ['on', 'mode', 'hide', 'from', 'to', 'where', 'often'];

/** One word for the list: Off, Live, Scheduled, Ended (what the draft says). */
export const spotWord = (p) => ({ off: 'Off', scheduled: 'Scheduled ' + fmtWhen(spotOf(p).from), live: 'On', ended: 'Ended' })[spotState(p)];

/** What visitors get, in one or two sentences. */
function sayState(p) {
  const s = spotOf(p), st = spotState(p), L = liveCopy(p), on = L ? spotState(L) : 'off', shown = !!L && (spotNow(Store.live) || {}).id === p.id;
  const same = !!L && SAME.every((k) => (spotOf(L)[k] || '') === (s[k] || ''));
  if (st === 'off') return on === 'live' ? 'Still on for visitors. Publish to take it down.' : 'Off: visitors don’t see it. Turn it on, then Publish.';
  if (s.from && s.to && Date.parse(s.to) <= Date.parse(s.from)) return 'The end is before the start, so it never shows. Change one of the two.';
  if (st === 'ended') return 'Its end time has passed, so visitors see the site. Change or clear the end to show it again.';
  const when = st === 'scheduled' ? 'It appears by itself ' + untilText(s.from) + ' (' + fmtWhen(s.from) + ')' : 'It shows ' + (s.to ? 'until ' + fmtWhen(s.to) : 'until you turn it off');
  if (!same) return 'Not live yet: press Publish once. ' + when + '. Other changes in your draft are published too.';
  return st === 'scheduled' ? 'Ready. ' + when + '.' : (shown ? 'On now. ' : 'On, but another page is showing. ') + when + '.';
}

export function spotCard(p, redraw) {
  const D = Store.draft, S = p.spot = { ...SPOT_DEFAULTS(), ...p.spot };
  const state = h('p', { class: 'adm-intro', role: 'status', style: 'margin:0' }), clash = h('div'), box = h('div', { class: 'spot-set' });
  const say = () => {
    state.textContent = sayState(p);
    clash.replaceChildren(...spotClashes(D, p).map(({ page, wins }) => h('p', { class: 'hint spot-warn', text: 'Same time as “' + nameOf(page) + '”. Only one shows at a time: visitors see “' + nameOf(wins ? page : p) + '”.' })));
  };
  const changed = () => { say(); redraw(); };
  const draw = () => {
    const before = S.mode === 'before';
    box.replaceChildren(
      fieldsFor(S, [['mode', 'select', 'Where it shows', { options: SPOT_MODES, wide: true, preview: false }]], () => { draw(); changed(); }),
      h('div', { class: 'fields' }, whenField(S, 'from', 'Start (empty: as soon as you publish)', 'It appears by itself at this time.', changed), whenField(S, 'to', 'End (empty: until you turn it off)', 'It comes down by itself at this time.', changed)),
      before ? fieldsFor(S, [['where', 'select', 'Visitors see it when', { options: SPOT_WHERE, preview: false }], ['often', 'select', 'How often the same visitor sees it', { options: SPOT_OFTEN, preview: false }], ['cont', 'text', 'Words on the button to the site', { wide: true }]], changed)
        : fieldsFor(S, [['hide', 'toggle', 'Keep the site private meanwhile (also out of Google)', { hint: 'For work in progress. Leave it off for an offer or a season, so Google keeps your pages.' }], ['signIn', 'toggle', 'Show a small Team sign in link at the bottom']], changed));
  };
  say(); draw();
  return card('Spotlight page', h('p', { class: 'adm-intro', style: 'margin:0', text: 'A temporary page visitors see instead of the site or before it. Anyone signed in to the studio on their browser sees the real site, so use the preview to look at it.' }),
    fieldsFor(S, [['on', 'toggle', 'Show this page to visitors (goes on and off with Publish)']], changed), state, clash, box,
    h('div', {}, h('button', { type: 'button', class: 'btn', html: IC.eye + 'Preview the page', onclick: () => previewDraft() })));
}

/** Field kind "spotPics": the pictures of a cover, in order. */
export function spotPics(sec, key, onChange) {
  const D = Store.draft; sec[key] = Array.isArray(sec[key]) ? sec[key] : [];
  const pics = h('div', { class: 'hold-picks' }), tray = h('div');
  const set = (v) => { sec[key] = v; onChange(); draw(); };
  const draw = () => {
    const L = sec[key], mv = (i, d) => { const a = [...L], [x] = a.splice(i, 1); a.splice(i + d, 0, x); set(a); };
    pics.replaceChildren(...L.map((id, i) => { const m = (D.media || []).find((x) => x.id === id), name = m ? plain(m.label) || 'Picture' : 'Missing picture';
      return h('div', { class: 'hold-pick' }, m ? mediaThumb(id) : null, h('div', {},
        h('button', { type: 'button', class: 'btn sm', text: '←', title: 'Earlier', 'aria-label': 'Move ' + name + ' earlier', disabled: i === 0, onclick: () => mv(i, -1) }),
        h('button', { type: 'button', class: 'btn sm', text: '→', title: 'Later', 'aria-label': 'Move ' + name + ' later', disabled: i === L.length - 1, onclick: () => mv(i, 1) }),
        h('button', { type: 'button', class: 'btn sm', text: '×', title: 'Take out of the slider', 'aria-label': 'Take ' + name + ' out of the slider', onclick: () => set(L.filter((_, j) => j !== i)) }))); }));
    if (!L.length) pics.append(h('p', { class: 'hint', style: 'margin:0', text: 'No pictures yet: the page shows the logo and the words on the dark background.' }));
  };
  const add = (ids) => { tray.textContent = ''; set([...new Set([...sec[key], ...ids])]); };
  draw();
  return h('div', { class: 'spot-pics' }, pics, h('div', { style: 'display:flex;gap:10px;flex-wrap:wrap' },
    h('button', { type: 'button', class: 'btn sm', html: IC.plus + 'Add from the Library', onclick: () => { if (tray.firstChild) { tray.textContent = ''; return; } tray.replaceChildren(libBrowser({ multi: true, itemName: 'picture', addLabel: 'Add to the slider', kinds: ['image'], onClose: () => { tray.textContent = ''; }, onAdd: add })); } }),
    h('button', { type: 'button', class: 'btn sm', text: 'Pick for me', title: 'The home page slides’ pictures, then pictures marked For the website', onclick: () => { const ids = suggestPictures(D); if (ids.length) add(ids); else toast('No home slide or For the website pictures found. Add them from the Library.'); } })), tray,
    siteContacts(D).whatsapp ? null : h('span', { class: 'hint', text: 'No WhatsApp number yet, so the WhatsApp button is not shown. Type it in Site basics → Your phone, WhatsApp and email.' }));
}

/** The ready designs as tiles; made(page) opens the new page. */
export function spotTiles(made) {
  return h('div', { class: 'pp-tiles' }, ...SPOT_DESIGNS.map((d) => h('button', { type: 'button', class: 'pp-tile', onclick: () => { const p = makeSpot(Store.draft, d.id, uid('s')); Store.draft.pages.push(p); touch(); made(p); } }, h('b', { text: d.label }), h('small', { text: d.hint }))));
}
export { coverIn };
