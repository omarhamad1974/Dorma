/* ================= STUDIO → DESIGN → WHATSAPP BUTTON =================
   Everything about cfg.waButton: on or off, the number and ready message (EN/AR), which corner and screens, pages without
   it, words beside it, a greeting bubble, and the look. A phone or computer preview redraws with every change.
   Rules and defaults: wabutton.js. Site: wabuttonsite.js. */
import { h, plain } from './core';
import { Store } from './store';
import { Admin, fieldsFor, card, touch, toast, openPanel } from './admin';
import { WA_DEFAULTS, WA_GREEN, waProblems, waLink } from './wabutton';
import { waEl } from './wabuttonsite';

const ON = [['all', 'Every screen, phones and computers'], ['phone', 'Phones only (up to 700 px wide)'], ['tablet', 'Phones and tablets (up to 1024 px)'], ['desktop', 'Computers and tablets only (wider than 700 px)']];
const SIDES = [['end', 'Right in English, left in Arabic'], ['start', 'Left in English, right in Arabic'], ['right', 'Always right'], ['left', 'Always left']];
const LABEL_ON = [['wide', 'On computers and tablets (phones show just the circle)'], ['all', 'On every screen']];
const ARRIVE = [['pop', 'Pops in'], ['fade', 'Fades in'], ['none', 'Already there']];
const WHEN_BAR = [['auto', 'Automatic: step aside if the menu has a WhatsApp button, else sit above it'], ['above', 'Sit above the menu'], ['hide', 'Step aside (hide it there)']];

export function panelWaButton(body) {
  const D = Store.draft;
  D.waButton = { ...WA_DEFAULTS, ...(D.waButton || {}) };
  const W = D.waButton;
  if (!Array.isArray(W.hideOnPages)) W.hideOnPages = [];
  ['message', 'label', 'greeting'].forEach(k => { if (!W[k] || typeof W[k] !== 'object') W[k] = { en: String(W[k] || ''), ar: '' }; });
  body.append(h('p', { class: 'adm-intro', text: 'A round WhatsApp button in a bottom corner of every page. Visitors tap it and WhatsApp opens a chat with you, with your message already typed. It works on phones and computers, separate from the phone bottom menu.' }));

  /* ---- preview ---- */
  const langs = D.site.languages === 'both' ? ['en', 'ar'] : [D.site.languages === 'ar' ? 'ar' : 'en'];
  let lang = langs[0], screen = 'phone';
  const frame = h('div', { class: 'wa-demo preview-box phone', 'aria-label': 'Preview of the WhatsApp button' });
  const probs = h('div', { class: 'wa-probs' });
  const drawPreview = () => {
    frame.textContent = ''; frame.dir = lang === 'ar' ? 'rtl' : 'ltr';
    frame.className = 'wa-demo preview-box ' + screen;
    const homeTitle = plain(((D.pages || []).find(p => p.id === D.site.homePage) || {}).title) || 'Home';
    frame.append(h('div', { class: 'wa-demo-page' }, h('b', { text: homeTitle }), h('i'), h('i'), h('i', { style: 'width:60%' }), h('i'), h('i', { style: 'width:40%' })));
    const href = waLink(D, lang), on = W.on || 'all';
    const hiddenHere = (screen === 'phone' && on === 'desktop') || (screen === 'computer' && (on === 'phone' || on === 'tablet'));
    if (hiddenHere) frame.append(h('p', { class: 'wa-demo-hid', text: screen === 'phone' ? 'Not shown on phones (Screens).' : 'Not shown on computers (Screens).' }));
    else {
      const el = waEl(D, { lang, dir: lang === 'ar' ? 'rtl' : 'ltr', still: true,
        onClick: () => toast(href ? 'On the site this opens WhatsApp: ' + href : 'Add your WhatsApp number first.') });
      if (el) frame.append(el);
    }
    if (!W.show) frame.append(h('span', { class: 'wa-demo-off', text: 'Off: visitors don’t see it yet' }));
    probs.textContent = '';
    waProblems(D).forEach(p => probs.append(h('p', { class: 'hint' + (/^Using /.test(p) ? '' : ' warn'), text: p })));
  };
  const seg = (items, cur, pick) => { const row = h('div', { class: 'seg', role: 'group' }, ...items.map(([v, l]) => { const b = h('button', { type: 'button', class: 'btn sm' + (v === cur ? ' primary' : ''), text: l,
    onclick: () => { [...row.children].forEach(x => x.classList.toggle('primary', x === b)); pick(v); drawPreview(); } }); return b; })); return row; };
  const screenRow = seg([['phone', 'Phone'], ['computer', 'Computer']], screen, v => { screen = v; });
  screenRow.setAttribute('aria-label', 'Preview screen');
  const langRow = langs.length > 1 ? seg(langs.map(l => [l, l === 'ar' ? 'العربية' : 'English']), lang, v => { lang = v; }) : null;
  if (langRow) langRow.setAttribute('aria-label', 'Preview language');
  const upd = () => drawPreview();
  Admin.refresh = upd;

  /* ---- on / number ---- */
  const pageChecks = h('div', { class: 'cat-checks', role: 'group', 'aria-label': 'Pages without the WhatsApp button' });
  (D.pages || []).filter(p => p && !/^for\//.test(p.id)).forEach(p => { const i = h('input', { type: 'checkbox' }); i.checked = W.hideOnPages.includes(p.id);
    i.addEventListener('change', () => { W.hideOnPages = W.hideOnPages.filter(x => x !== p.id); if (i.checked) W.hideOnPages.push(p.id); touch(); upd(); });
    pageChecks.append(h('label', { class: 'toggle cat-check' }, i, plain(p.title) || p.id)); });
  body.append(card('Show it', h('div', { class: 'wa-top' },
    h('div', { class: 'wa-top-l' },
      fieldsFor(W, [['show', 'toggle', 'Show the WhatsApp button on the site'],
        ['number', 'text', 'WhatsApp number, with the country code', { placeholder: '+971 50 123 4567', hint: 'Empty uses the WhatsApp number of the phone bottom menu.' }],
        ['message', 'area', 'Message already typed for the visitor (optional)', { wide: true, rows: 2 }],
        ['on', 'select', 'Screens', { options: ON, preview: false }],
        ['side', 'select', 'Corner', { options: SIDES, preview: false }],
        ['whenBar', 'select', 'Where the phone bottom menu shows', { options: WHEN_BAR, preview: false }],
        ['inPresentations', 'toggle', 'Show it in client presentations too', { adv: true }]], upd),
      h('details', { class: 'adv' }, h('summary', { text: 'Pages without the WhatsApp button' + (W.hideOnPages.length ? ' (' + W.hideOnPages.length + ')' : '') }), pageChecks)),
    h('div', { class: 'wa-top-r' }, frame, h('div', { class: 'wa-segs' }, screenRow, langRow), probs))));

  /* ---- words ---- */
  body.append(card('Words and greeting', fieldsFor(W, [
    ['label', 'text', 'Words beside the circle (optional, e.g. Chat with us)'],
    ['labelOn', 'select', 'Show the words', { options: LABEL_ON, preview: false }],
    ['greeting', 'text', 'Greeting bubble (optional, pops up once per visit, e.g. Hi! How can we help?)', { wide: true }],
    ['greetAfter', 'number', 'Seconds before the greeting pops up', { min: 0, max: 120, step: 1 }]], upd)));

  /* ---- look ---- */
  const resetGreen = h('button', { type: 'button', class: 'btn sm', text: 'Back to WhatsApp green', onclick: () => { W.bg = WA_GREEN; W.fg = '#ffffff'; touch(); openPanel('waButton'); } });
  body.append(card('Look', fieldsFor(W, [
    ['size', 'number', 'Size (px)', { min: 40, max: 80, step: 1 }],
    ['bg', 'color', 'Button colour', { fallback: WA_GREEN }],
    ['fg', 'color', 'Logo colour', { fallback: '#ffffff' }],
    ['glow', 'toggle', 'Pulses gently to invite a tap'],
    ['shadow', 'toggle', 'Shadow'],
    ['arrive', 'select', 'How it arrives', { options: ARRIVE, preview: false }],
    ['appearAfter', 'number', 'Seconds after the page opens before it shows', { min: 0, max: 120, step: 1, adv: true }],
    ['edge', 'number', 'Space from the screen edges (px)', { min: 0, max: 80, step: 1, adv: true }],
    ['icon', 'icon', 'Own icon instead of the WhatsApp logo (empty = WhatsApp logo)', { wide: true, adv: true }]], upd), resetGreen));
  drawPreview();
}
