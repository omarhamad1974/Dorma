/* ================= STUDIO → DESIGN → PHONE BOTTOM MENU =================
   Everything about cfg.bottomBar: on or off, which screens, which pages, the buttons (icon, EN/AR label, what each
   opens, which one stands out), and the look (colours, sizes, shape, labels, arrival, hide while scrolling).
   A phone-sized preview on the tab redraws with every change. Rules and defaults: bottombar.js. */
import { h, txt, plain } from './core';
import { Store } from './store';
import { Admin, F, fieldsFor, card, touch, confirmInline, toast, openPanel } from './admin';
import { BAR_DEFAULTS, BAR_STARTERS, BAR_LIMIT, barFor, barProblems } from './bottombar';
import { barEl } from './bottombarsite';
import { A } from './data';

const ON = [['phone', 'Phones (up to 700 px wide)'], ['tablet', 'Phones and tablets (up to 1024 px)'], ['all', 'Every screen, computers too']];
const LOOKS = [['bar', 'Bar along the bottom edge'], ['float', 'Floating strip with rounded corners'], ['pill', 'Narrow pill in the middle']];
const LABELS = [['below', 'Words under the icons'], ['none', 'Icons only (the words are read out to screen readers)']];
const HL = [['raised', 'Raised circle above the bar'], ['filled', 'Filled button'], ['none', 'Same as the others']];
const ARRIVE = [['slide', 'Slides up'], ['fade', 'Fades in'], ['none', 'Already there']];

export function panelBottomBar(body) {
  const D = Store.draft;
  D.bottomBar = { ...BAR_DEFAULTS, ...(D.bottomBar || {}) };
  const B = D.bottomBar; if (!Array.isArray(B.items)) B.items = []; if (!Array.isArray(B.hideOnPages)) B.hideOnPages = [];
  B.items.forEach((it, i) => { if (!it.id) it.id = 'bb-' + Date.now().toString(36) + i; if (!it.action) it.action = A(); });
  body.append(h('p', { class: 'adm-intro', text: 'Buttons that stay at the bottom of the screen on phones. Choose the buttons, what each opens, their icons, words and colours.' }));

  /* ---- preview ---- */
  const langs = D.site.languages === 'both' ? ['en', 'ar'] : [D.site.languages === 'ar' ? 'ar' : 'en'];
  let lang = langs[0];
  const frame = h('div', { class: 'bb-demo preview-box', 'aria-label': 'Preview of the bottom menu on a phone' });
  const probs = h('div', { class: 'bb-probs' });
  const drawPreview = () => {
    frame.textContent = ''; frame.dir = lang === 'ar' ? 'rtl' : 'ltr';
    const cfg = { ...D, bottomBar: { ...barFor(D), arrive: 'none', items: barFor(D).items.map(it => ({ ...it, label: txt(it.label, lang) })) } };
    const homeTitle = plain(((D.pages || []).find(p => p.id === D.site.homePage) || {}).title) || 'Home';
    frame.append(h('div', { class: 'bb-demo-page' }, h('b', { text: homeTitle }), h('i'), h('i'), h('i', { style: 'width:60%' })));
    const el = barEl(cfg, { pageId: D.site.homePage, still: true, onClick: it => toast('On the site this ' + (it.action.type === 'none' ? 'does nothing' : 'runs: ' + actionWords(it.action)) + '.') });
    if (el) { el.classList.add('studio-demo'); frame.append(el); }
    else frame.append(h('p', { class: 'bb-demo-empty', text: 'No buttons to show yet. Add one below and pick what it opens.' }));
    if (!B.show) frame.append(h('span', { class: 'bb-demo-off', text: 'Off: visitors don’t see it yet' }));
    probs.textContent = '';
    barProblems(D).forEach(p => probs.append(h('p', { class: 'hint warn', text: p })));
  };
  const langRow = langs.length > 1 ? h('div', { class: 'seg', role: 'group', 'aria-label': 'Preview language' }, ...langs.map(l => { const b = h('button', { type: 'button', class: 'btn sm' + (l === lang ? ' primary' : ''), text: l === 'ar' ? 'العربية' : 'English', onclick: () => { lang = l; [...langRow.children].forEach(x => x.classList.toggle('primary', x === b)); drawPreview(); } }); return b; })) : null;
  const upd = () => { drawPreview(); };
  Admin.refresh = upd;

  /* ---- on / where ---- */
  const pageChecks = h('div', { class: 'cat-checks', role: 'group', 'aria-label': 'Pages without the bottom menu' });
  (D.pages || []).filter(p => p && !/^for\//.test(p.id)).forEach(p => { const i = h('input', { type: 'checkbox' }); i.checked = B.hideOnPages.includes(p.id);
    i.addEventListener('change', () => { B.hideOnPages = B.hideOnPages.filter(x => x !== p.id); if (i.checked) B.hideOnPages.push(p.id); touch(); });
    pageChecks.append(h('label', { class: 'toggle cat-check' }, i, plain(p.title) || p.id)); });
  body.append(card('Show it', h('div', { class: 'bb-top' },
    h('div', { class: 'bb-top-l' },
      fieldsFor(B, [['show', 'toggle', 'Show the bottom menu on the site'], ['on', 'select', 'Screens', { options: ON, preview: false }],
        ['hideHeaderButton', 'toggle', 'Hide the header’s menu button where the bar shows (only when the bar has a Menu button)'],
        ['inPresentations', 'toggle', 'Show it in client presentations too', { adv: true }]], upd),
      h('details', { class: 'adv' }, h('summary', { text: 'Pages without the bottom menu' + (B.hideOnPages.length ? ' (' + B.hideOnPages.length + ')' : '') }), pageChecks)),
    h('div', { class: 'bb-top-r' }, frame, langRow, probs))));

  /* ---- buttons ---- */
  const list = h('div');
  const drawList = () => { list.textContent = '';
    list.append(F(B, 'items', 'list', 'Buttons (left to right; up to ' + BAR_LIMIT + ', 4 or 5 read best)', { itemName: 'button', title: 'label', hideable: true,
      fields: [['label', 'text', 'Words under the icon'], ['icon', 'icon', 'Icon', { wide: true }], ['action', 'action', 'What it does', { wide: true }],
        ['highlight', 'toggle', 'Make this button stand out (one per bar)'], ['color', 'color', 'Icon and word colour', { optional: true, placeholder: 'Bar', globalLabel: 'Same as the bar' }],
        ['bg', 'color', 'Circle or fill colour when it stands out', { optional: true, placeholder: 'Bar', globalLabel: 'Same as the bar', adv: true }]],
      blank: () => ({ id: 'bb-' + Date.now().toString(36), label: { en: 'New', ar: '' }, icon: '', action: A() }) }, upd)); };
  const starters = h('div', { class: 'imp-links' }, h('span', { class: 'hint', style: 'margin:0', text: 'Start from:' }),
    ...BAR_STARTERS.map(([k, name, make]) => h('button', { class: 'btn sm', type: 'button', text: name, onclick: e => {
      const go = () => { B.items = make(D.site.homePage || 'home').map((x, i) => ({ id: 'bb-' + k + '-' + Date.now().toString(36) + i, ...x }));
        const missing = B.items.map(x => x.icon).filter(id => id && !(D.icons || []).some(ic => ic.id === id));
        drawList(); upd(); touch(); toast(missing.length ? 'Buttons replaced. Some icons are missing; pick them on each button.' : 'Buttons replaced. Fill in the phone numbers and pages they open.'); };
      if (B.items.length) confirmInline(e.currentTarget.parentNode, 'Replace the ' + B.items.length + ' buttons with this set?', go, 'Replace'); else go(); } })));
  body.append(card('Buttons', h('p', { class: 'hint', style: 'margin:0', text: 'Pages, pop-ups, calls, WhatsApp, email, links, the menu or back to the top.' }), starters, list,
    h('p', { class: 'hint', style: 'margin:0' }, 'Need another icon? ', h('button', { type: 'button', class: 'linkish', text: 'Add icons or SVG files', onclick: () => openPanel('icons') }), ' (they show up in every icon picker).')));
  drawList();

  /* ---- look ---- */
  body.append(card('Look', fieldsFor(B, [
    ['look', 'select', 'Shape', { options: LOOKS, preview: false }], ['labels', 'select', 'Words', { options: LABELS, preview: false }],
    ['bg', 'color', 'Background', { optional: true, placeholder: 'Site panel', globalLabel: 'Site colour' }],
    ['bgAlpha', 'range', 'Background solidity (lower lets the page show through)', { min: .3, max: 1, step: .02 }],
    ['fg', 'color', 'Icons and words', { optional: true, placeholder: 'Site text', globalLabel: 'Site colour' }],
    ['active', 'color', 'Button of the page being shown', { optional: true, placeholder: 'Accent', globalLabel: 'Accent' }],
    ['hlStyle', 'select', 'The button that stands out', { options: HL, preview: false }],
    ['hlBg', 'color', 'Its colour', { optional: true, placeholder: 'Accent', globalLabel: 'Accent' }],
    ['hlFg', 'color', 'Its icon colour', { optional: true, placeholder: 'Dark', globalLabel: 'Default' }],
    ['glow', 'toggle', 'It glows gently to invite a tap'],
    ['iconSize', 'number', 'Icon size (px)', { min: 14, max: 40, step: 1 }], ['labelSize', 'number', 'Word size (px)', { min: 8, max: 16, step: 1 }],
    ['line', 'color', 'Top line or border', { optional: true, placeholder: 'Faint', globalLabel: 'Default', adv: true }],
    ['blur', 'number', 'Blur behind it (px, 0 = none)', { min: 0, max: 30, step: 1, adv: true }],
    ['shadow', 'toggle', 'Shadow', { adv: true }],
    ['arrive', 'select', 'How it arrives', { options: ARRIVE, preview: false, adv: true }],
    ['hideOnScroll', 'toggle', 'Slide away while scrolling down, come back when scrolling up', { adv: true }]], upd)));
  drawPreview();
}

function actionWords(a) {
  const D = Store.draft, name = (l, id) => { const x = (l || []).find(v => v.id === id); return x ? plain(x.name) || plain(x.title) || id : id; };
  switch (a.type) {
    case 'page': return 'go to ' + name(D.pages, a.target);
    case 'modal': return 'open ' + name(D.modals, a.target);
    case 'call': return 'call ' + (a.target || '(no number yet)');
    case 'whatsapp': return 'WhatsApp ' + (a.target || '(no number yet)');
    case 'email': return 'email ' + (a.target || '(no address yet)');
    case 'menu': return 'open the site menu';
    case 'top': return 'back to the top';
    case 'url': return 'open ' + (a.target || '(no link yet)');
    default: return a.type;
  }
}
