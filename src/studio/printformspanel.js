/* ================= STUDIO › PAGES AND CONTENT › PRINT ORDER FORMS =================
   One card per print product: its words, the questions with their choices, the quantities and its private rates.
   Products and choices go live with Publish; rates save on their own (print_rates) and never reach the public settings.
   Model: printforms.js. Site: printformsite.js. */
import './printforms.css';
import { h, plain, uid, iconSvg, mediaNode } from './core';
import { Store, PrintRates, loadPrintRates, schedulePrintRates } from './store';
import { IC, Admin, card, toast, touch, openPanel, fieldsFor, subCard } from './admin';
import { armedSortable } from './dragarm';
import { askConfirm } from './confirmdlg';
import { TEMPLATES } from './blocks';
import { V_KINDS, V_ROLES, kindOf, looksOf, roleOf, valueOf } from './printvisual';
import { KINDS, MAX_BY, STANDARD, PRINT_BLANK, GROUP_BLANK, OPTION_BLANK, normalizePrint, addStandard, cleanQtys, cleanRates, rate, rateRows, rateGaps, shownGroups } from './printforms';
import { COUNT, ownRange, pageRule, pageWords } from './printrules';

const redraw = () => openPanel('printForms');
const editable = () => !Admin.readOnly;
const clone = (o) => JSON.parse(JSON.stringify(o));
const langs = (D) => (D.site.languages === 'en' ? ['en'] : D.site.languages === 'ar' ? ['ar'] : ['en', 'ar']);
const lab = (v) => plain(v) || (v && typeof v === 'object' ? v.en || v.ar : '') || '';

export function panelPrintForms(body) {
  const D = Store.draft; normalizePrint(D);
  const S = D.shop.print, list = S.products;
  body.append(h('p', { class: 'adm-intro', text: 'One order form for each thing you print. Visitors choose the size, paper and finishing, in 3D or with tick boxes, pick a quantity and send the request to your Inbox. A product with prices also shows an instant estimate.' }));

  const box = h('div', { class: 'sub-list' });
  list.forEach((p, i) => box.append(subCard(p, { title: () => lab(p.title) || 'New product', kind: p.instant ? 'Instant price' : '', open: Admin.sel.printForms === p.id,
    thumb: () => h('span', { class: 'sub-thumb' + (p.media ? '' : ' st-empty'), html: p.media ? '' : (p.icon && iconSvg(D, p.icon)) || '' }, p.media ? mediaNode(D, p.media, { res: 200 }) : null),
    body: () => detail(D, p),
    onToggleHidden: () => { p.hidden = !p.hidden; touch(); },
    onDuplicate: () => { const c = { ...clone(p), id: uid('pf'), instant: false }; list.splice(i + 1, 0, c); Admin.sel.printForms = c.id; touch(); redraw(); toast('Copied. Prices are not copied.'); },
    onRemove: () => { list.splice(i, 1); touch(); redraw(); } })));
  if (list.length > 1) armedSortable(box, { handle: '.handle', draggable: '.sub-item', animation: 180, ghostClass: 'sortable-ghost', onEnd: (e) => { if (e.oldIndex === e.newIndex) return; const [m] = list.splice(e.oldIndex, 1); list.splice(e.newIndex, 0, m); touch(); redraw(); } });
  if (!list.length) box.append(h('p', { class: 'hint', text: 'No products yet. Start with the standard ones and change them, or add your own.' }));
  const left = STANDARD().filter((s) => !list.some((p) => p.id === s.id));
  const pick = left.length && list.length ? h('select', { 'aria-label': 'Add a standard product' }, h('option', { value: '', text: '＋ Add a standard product…' }), ...left.map((s) => h('option', { value: s.id, text: s.title.en }))) : null;
  if (pick) pick.addEventListener('change', () => { if (!pick.value) return; addStandard(D, [pick.value]); Admin.sel.printForms = pick.value; touch(); redraw(); });
  const add = h('div', { class: 'sub-add' }, !list.length ? h('button', { class: 'btn sm primary', type: 'button', text: 'Add the standard products', onclick: () => { const n = addStandard(D); touch(); redraw(); toast(n + ' products added. Take out anything you don\'t offer.'); } }) : null,
    h('button', { class: 'btn sm', type: 'button', html: IC.plus + 'Add your own product', onclick: () => { const p = PRINT_BLANK(); p.groups = [{ ...GROUP_BLANK(), label: { en: 'Size', ar: 'المقاس' }, required: true }]; list.push(p); Admin.sel.printForms = p.id; touch(); redraw(); } }), pick);
  body.append(card('Products', h('p', { class: 'hint', style: 'margin:0 0 10px', text: 'Shown in this order. Drag to reorder.' }), box, editable() ? add : null));

  body.append(placesCard(D), card('Prices', fieldsFor(D.shop, [['currency', 'text', 'Currency (shared with the shop, e.g. EGP)', { placeholder: 'EGP' }]], () => touch()),
    fieldsFor(S, [['note', 'text', 'Note under an instant price (empty = “We will confirm the final price when we reply.”)', { wide: true, hint: 'A good place to say if VAT or delivery is included.' }]], () => touch())));
}

function detail(D, p) {
  const wrap = h('div'), groups = h('div'), rates = h('div');
  const drawRates = () => { rates.textContent = ''; rates.append(ratesBox(D, p)); };
  const changed = () => { touch(); drawRates(); };
  const drawGroups = () => { groups.textContent = ''; p.groups.forEach((g, i) => groups.append(groupBox(D, p, g, i, drawGroups, changed)));
    if (editable()) groups.append(h('button', { class: 'btn sm', type: 'button', html: IC.plus + 'Add a question', onclick: () => { p.groups.push(GROUP_BLANK()); drawGroups(); changed(); } })); };
  const qty = h('input', { type: 'text', value: p.qtys.join(', '), inputmode: 'numeric', 'aria-label': 'Quantities', placeholder: '100, 250, 500, 1000' });
  qty.addEventListener('change', () => { p.qtys = cleanQtys(qty.value); qty.value = p.qtys.join(', '); changed(); });
  wrap.append(fieldsFor(p, [['title', 'text', 'Name', { wide: true }], ['text', 'area', 'One short line', { wide: true }], ['media', 'media', 'Picture', { wide: true, allowNone: true }], ['icon', 'icon', 'Icon (when there is no picture)', { adv: true }], ['service', 'category', 'Service it belongs to', { services: true, emptyLabel: 'None', adv: true }]], () => touch()),
    h('div', { class: 'field wide' }, h('span', { class: 'lbl', text: 'Questions and choices' }), groups),
    h('div', { class: 'fields' }, h('div', { class: 'field wide' }, h('span', { class: 'lbl', text: 'Quantities, with commas between them' }), qty)),
    fieldsFor(p, [['otherQty', 'toggle', 'Visitors can type another quantity (you price it yourself)']], () => touch()), visualBox(p), rates);
  drawGroups(); drawRates();
  return wrap;
}

const kindName = (v) => (V_KINDS.find((k) => k[0] === v) || ['', 'nothing'])[1];
/** How the product looks in the 3D order form. Worked out from its questions; everything here can stay empty. */
function visualBox(p) {
  if (!p.v3 || typeof p.v3 !== 'object') p.v3 = {}; const box = h('div', { class: 'field wide' }), draw = () => { box.textContent = ''; const auto = kindOf({ ...p, v3: {} }), now = kindOf(p);
    box.append(h('span', { class: 'lbl', text: 'In 3D' }), h('p', { class: 'hint', text: p.v3.kind ? '' : auto ? 'Shown as: ' + kindName(auto) + '. Worked out from its questions.' : 'Its questions don\'t say what it looks like, so visitors get tick boxes. Choose an object below to show it in 3D.' }),
      fieldsFor(p.v3, [['kind', 'select', 'What it is', { options: V_KINDS, preview: false, wide: true }], ...(now ? [['cover', 'media', 'Picture on the front (empty = a sample design in your colours)', { wide: true, allowNone: true }], ...(now === 'booklet' ? [['inside', 'media', 'Picture on the inside pages', { wide: true, allowNone: true }]] : []), ['name', 'text', 'Name printed on it (empty = the site\'s name)', { adv: true }], ['color', 'color', 'Colour of the sample design (empty = the site\'s colour)', { adv: true }]] : [])], (v, k) => { touch(); if (k === 'kind') draw(); })); }; draw(); return box;
}
/** What a question and its choices change on the 3D object, and the line under each choice. */
function lookBox(g) {
  const box = h('details', { class: 'pfe-look' }, h('summary', { text: 'In 3D: what it changes, and a line under each choice' })), inner = h('div'); box.append(inner);
  const draw = () => { inner.textContent = ''; const auto = roleOf({ ...g, shows: '' }), role = roleOf(g), list = looksOf(role), L = langs(Store.draft);
    inner.append(fieldsFor(g, [['shows', 'select', 'This question changes', { options: V_ROLES.map(([v, l]) => (v ? [v, l] : ['', 'Automatic' + (auto ? ' (' + (V_ROLES.find((r) => r[0] === auto) || ['', ''])[1].toLowerCase() + ')' : ' (nothing)')])), preview: false, wide: true }]], () => { touch(); draw(); }));
    if (g.kind === 'one' || g.kind === 'many') g.options.forEach((o) => { const row = h('div', { class: 'pfe-o pfe-l' }, h('b', { text: lab(o.label) || 'Choice' }));
      if (list.length) { const a = valueOf(role, { ...o, shows: '' }), s = h('select', { 'aria-label': 'What ' + (lab(o.label) || 'this choice') + ' looks like' }, h('option', { value: '', text: 'Automatic (' + ((list.find((x) => x[0] === a) || ['', 'plain'])[1]).toLowerCase() + ')' }), ...list.map(([v, l]) => h('option', { value: v, text: l }))); s.value = o.shows || ''; s.addEventListener('change', () => { o.shows = s.value; touch(); }); row.append(s); }
      L.forEach((l) => { const i = h('input', { type: 'text', dir: l === 'ar' ? 'rtl' : 'ltr', value: (o.help && typeof o.help === 'object' ? o.help[l] : l === 'en' ? o.help : '') || '', placeholder: l === 'ar' ? 'سطر تحت الاختيار' : 'Line under it (empty = a ready one)', 'aria-label': 'Line under ' + (lab(o.label) || 'the choice') + (l === 'ar' ? ', Arabic' : ', English') });
        i.addEventListener('input', () => { o.help = { en: '', ar: '', ...(o.help && typeof o.help === 'object' ? o.help : { en: o.help || '' }), [l]: i.value }; touch(); }); row.append(i); }); inner.append(row); }); };
  box.addEventListener('toggle', () => { if (box.open) draw(); }); return box;
}

/** What goes with what: pages for a binding, choices that clash, the cover, a size of the visitor's own. Empty = no rule. */
function rulesBox(p, g) {
  const role = roleOf(g), chips = g.kind === 'one' || g.kind === 'many', others = p.groups.filter((x) => x !== g && (x.kind === 'one' || x.kind === 'many')), hasPages = role === 'bind' && p.groups.some((x) => roleOf(x) === 'pages');
  if (!chips && role !== 'pages') return null; const rows = chips && role !== 'pages'; // page numbers are ruled from the binding's side
  const box = h('details', { class: 'pfe-look' }, h('summary', { text: 'Rules: what goes with what' })), inner = h('div'), L = langs(Store.draft); box.append(inner);
  const nums = (o, list, done) => h('div', { class: 'pfe-nums' }, ...list.map(([k, label]) => { const i = h('input', { type: 'number', min: 1, step: 1, inputmode: 'numeric', value: o[k] || '', placeholder: 'Any' }); i.addEventListener('input', () => { o[k] = +i.value > 0 ? Math.round(+i.value) : ''; touch(); done(); }); return h('label', {}, label, i); }));
  const draw = () => {
    inner.textContent = '';
    if (role === 'pages') inner.append(fieldsFor(g, [['count', 'select', 'The number of pages', { options: COUNT, preview: false, wide: true, hint: 'Visitors read this under the question, and it is written in the request.' }]], () => touch()));
    if (role === 'size' && g.kind === 'one') { if (!g.own || typeof g.own !== 'object') g.own = { on: false, min: '', max: '' };
      inner.append(fieldsFor(g.own, [['on', 'toggle', 'Visitors can set their own size (you price it yourself)']], () => { touch(); draw(); }));
      if (g.own.on) { const say = h('p', { class: 'hint' }), tell = () => { const r = ownRange(p, g); say.textContent = r ? 'Visitors can set ' + Math.round(r[0] * 10) + ' to ' + Math.round(r[1] * 10) + ' mm, for the width and the height.' : 'The largest must be larger than the smallest.'; }; inner.append(nums(g.own, [['min', 'Smallest side, mm'], ['max', 'Largest side, mm']], tell), say); tell(); } }
    if (rows) g.options.forEach((o) => { const row = h('div', { class: 'pfe-r' }, h('b', { text: lab(o.label) || 'Choice' }));
      if (hasPages) { if (!o.pages || typeof o.pages !== 'object') o.pages = { step: '', min: '', max: '' }; const say = h('p', { class: 'hint' }), tell = () => { const r = pageRule(o); say.textContent = r ? 'Visitors read: ' + pageWords(r, (p.groups.find((x) => roleOf(x) === 'pages') || {}).count) : 'Any number of pages.'; };
        row.append(nums(o.pages, [['step', 'Pages in steps of'], ['min', 'Fewest pages'], ['max', 'Most pages']], tell), say); tell(); }
      if (others.length) { const list = Array.isArray(o.not) ? o.not : [], nameOf = (key) => { const [a, b] = key.split(':'), x = p.groups.find((y) => y.id === a), z = x && x.options.find((y) => y.id === b); return z ? lab(x.label) + ': ' + lab(z.label) : ''; };
        const add = h('select', { 'aria-label': (lab(o.label) || 'This choice') + ' can\'t go with' }, h('option', { value: '', text: 'Can\'t go with…' }), ...others.map((x) => h('optgroup', { label: lab(x.label) || 'Question' }, ...x.options.filter((y) => !list.includes(x.id + ':' + y.id)).map((y) => h('option', { value: x.id + ':' + y.id, text: lab(y.label) || 'Choice' })))));
        add.addEventListener('change', () => { if (!add.value) return; o.not = [...list, add.value]; touch(); draw(); });
        row.append(h('div', { class: 'pfe-nots' }, ...list.filter(nameOf).map((key) => h('button', { type: 'button', class: 'btn sm', html: IC.x, title: 'Remove', onclick: () => { o.not = list.filter((x) => x !== key); touch(); draw(); } }, ' ' + nameOf(key)))), add); }
      if (pageRule(o) || (o.not || []).length) L.forEach((l) => { const i = h('input', { type: 'text', dir: l === 'ar' ? 'rtl' : 'ltr', value: (o.why && typeof o.why === 'object' ? o.why[l] : l === 'en' ? o.why : '') || '', placeholder: l === 'ar' ? 'السبب الذي يقرأه الزائر' : 'The reason visitors read (empty = a ready one)', 'aria-label': 'Reason for ' + (lab(o.label) || 'the choice') + (l === 'ar' ? ', Arabic' : ', English') });
        i.addEventListener('input', () => { o.why = { en: '', ar: '', ...(o.why && typeof o.why === 'object' ? o.why : { en: o.why || '' }), [l]: i.value }; touch(); }); row.append(i); });
      inner.append(row); });
    if (rows) inner.append(h('p', { class: 'hint', text: 'A choice that can\'t be made stays on the form, with the reason beside it.' }));
  };
  box.addEventListener('toggle', () => { if (box.open) draw(); }); return box;
}

function groupBox(D, p, g, i, redrawGroups, changed) {
  const L = langs(D), el = h('div', { class: 'pfe-g' }), opts = h('div', { class: 'pfe-opts' });
  const x = (html, title, on, disabled) => h('button', { class: 'x', type: 'button', html, title, 'aria-label': title + ': ' + (lab(g.label) || 'question'), disabled: disabled || null, onclick: on });
  const move = (d) => { p.groups.splice(i, 1); p.groups.splice(i + d, 0, g); redrawGroups(); changed(); };
  const drawOpts = () => {
    opts.textContent = ''; if (g.kind !== 'one' && g.kind !== 'many') return;
    g.options.forEach((o, k) => { const get = (l) => (o.label && typeof o.label === 'object' ? o.label[l] || '' : l === 'en' ? o.label || '' : '');
      opts.append(h('div', { class: 'pfe-o' }, ...L.map((l) => { const inp = h('input', { type: 'text', dir: l === 'ar' ? 'rtl' : 'ltr', value: get(l), placeholder: l === 'ar' ? 'بالعربية' : 'Choice ' + (k + 1), 'aria-label': 'Choice ' + (k + 1) + (l === 'ar' ? ', Arabic' : ', English') });
        inp.addEventListener('input', () => { o.label = { en: get('en'), ar: get('ar'), [l]: inp.value }; touch(); }); inp.addEventListener('change', changed); return inp; }),
        x(o.hidden ? IC.eyeOff : IC.eye, o.hidden ? 'Hidden. Show choice ' + (k + 1) : 'Shown. Hide choice ' + (k + 1), () => { o.hidden = !o.hidden; drawOpts(); changed(); }),
        x(IC.x, 'Remove choice ' + (k + 1), () => { g.options.splice(k, 1); drawOpts(); changed(); }))); });
    if (editable()) opts.append(h('button', { class: 'btn sm', type: 'button', html: IC.plus + 'Add a choice', onclick: () => { g.options.push(OPTION_BLANK()); drawOpts(); changed(); const all = opts.querySelectorAll('.pfe-o'); all[all.length - 1].querySelector('input').focus(); } }));
  };
  drawOpts();
  el.append(h('div', { class: 'pfe-tools' }, x('↑', 'Move up', () => move(-1), i === 0), x('↓', 'Move down', () => move(1), i === p.groups.length - 1),
    x(g.hidden ? IC.eyeOff : IC.eye, g.hidden ? 'Hidden. Show it' : 'Shown. Hide it', () => { g.hidden = !g.hidden; redrawGroups(); changed(); }),
    x(IC.x, 'Remove', () => askConfirm({ msg: 'Remove the question “' + (lab(g.label) || 'New question') + '” and its choices?', yes: () => { p.groups.splice(i, 1); redrawGroups(); changed(); } }))),
  fieldsFor(g, [['label', 'text', g.hidden ? 'Question (hidden)' : 'Question', { wide: true }], ['kind', 'select', 'Answer', { options: KINDS, preview: false }], ['required', 'toggle', 'Must be answered'], ['help', 'text', 'Small help under the question', { wide: true, adv: true }]], (v, k) => { if (k === 'kind') drawOpts(); if (k === 'label') touch(); else changed(); }), opts, lookBox(g), rulesBox(p, g));
  return el;
}

/* ---------- private rates ---------- */
function ratesBox(D, p) {
  const box = h('div', { class: 'field wide' }, h('span', { class: 'lbl', text: 'Instant price' }));
  const inner = h('div', {}, h('p', { class: 'hint', text: 'Loading prices…' })); box.append(inner);
  void loadPrintRates().then(() => { if (PrintRates.missing) { inner.textContent = ''; inner.append(h('p', { class: 'hint', text: 'Prices could not be loaded, so they can\'t be changed now. Reload the studio and try again. The form itself still works.' })); return; } draw(); });
  const cur = plain((D.shop || {}).currency) || '';
  function draw() {
    const R = cleanRates((PrintRates.rows || {})[p.id]), groups = shownGroups(p), by = R.by.filter((id) => groups.some((g) => g.id === id && g.kind === 'one'));
    const could = groups.filter((g) => g.kind === 'one');
    const save = () => { schedulePrintRates(p.id, cleanRates(R)); gaps(); };
    inner.textContent = '';
    inner.append(fieldsFor(p, [['instant', 'toggle', 'Show an instant price on this form']], () => { touch(); gaps(); }),
      h('p', { class: 'hint', text: 'These prices are private: visitors only see the estimate for what they tick. They save at once, without Publish. A choice with an empty price shows “We\'ll send you a price”; type 0 when it costs nothing extra.' }),
      h('p', { class: 'hint', text: 'The price depends mostly on (choose one or two):' }),
      h('div', { class: 'pfe-by' }, ...could.map((g) => { const c = h('input', { type: 'checkbox' }); c.checked = by.includes(g.id);
        c.addEventListener('change', () => { const next = c.checked ? [...by, g.id] : by.filter((id) => id !== g.id); if (next.length > MAX_BY) { c.checked = false; toast('Choose two at most.'); return; }
          const go = () => { R.by = groups.filter((x) => next.includes(x.id)).map((x) => x.id); R.table = {}; save(); draw(); };
          if (Object.keys(R.table).length) { c.checked = !c.checked; askConfirm({ msg: 'Changing this empties the price table of ' + (lab(p.title) || 'this product') + '. Go on?', yes: go, yesLabel: 'Empty the table' }); } else go(); });
        return h('label', { class: 'toggle' }, c, lab(g.label)); })));
    if (!could.length) inner.append(h('p', { class: 'hint', text: 'Add a “Pick one” question first, such as the size.' }));
    const num = (get, set, label) => { const i = h('input', { type: 'number', min: 0, step: 'any', inputmode: 'decimal', value: get() ?? '', 'aria-label': label }); i.addEventListener('input', () => { set(rate(i.value)); save(); }); return i; };
    if (by.length) {
      const names = by.map((id) => lab(groups.find((g) => g.id === id).label)).join(' + ');
      inner.append(h('span', { class: 'lbl', text: 'Total price for each quantity' + (cur ? ' (' + cur + ')' : '') }), h('div', { class: 'pfe-scroll', tabindex: '0', role: 'region', 'aria-label': 'Price table' }, h('table', { class: 'pfe-t' },
        h('thead', {}, h('tr', {}, h('th', { scope: 'col', text: names }), ...p.qtys.map((q) => h('th', { scope: 'col', text: q.toLocaleString('en-US') })))),
        h('tbody', {}, ...rateRows(p, by).map((r) => { const name = r.labels.map(lab).join(' · '); return h('tr', {}, h('th', { scope: 'row', text: name }), ...p.qtys.map((q) => h('td', {}, num(() => (R.table[r.key] || {})[q], (v) => { const t = (R.table[r.key] = R.table[r.key] || {}); if (v == null) delete t[q]; else t[q] = v; }, name + ', ' + q)))); })))));
      const rest = groups.filter((g) => !by.includes(g.id) && g.kind !== 'text');
      if (rest.length) inner.append(h('span', { class: 'lbl', text: 'What the other choices add' }), h('div', { class: 'pfe-scroll', tabindex: '0', role: 'region', 'aria-label': 'Extra prices' }, h('table', { class: 'pfe-t' },
        h('thead', {}, h('tr', {}, ...['Choice', 'For each piece', 'Once per order'].map((t) => h('th', { scope: 'col', text: t })))),
        h('tbody', {}, ...rest.flatMap((g) => (g.kind === 'number' ? [h('tr', {}, h('th', { scope: 'row', text: lab(g.label) + ', for each one' }), h('td', {}, num(() => (R.num[g.id] || {}).each, (v) => { if (v == null) delete R.num[g.id]; else R.num[g.id] = { each: v }; }, lab(g.label) + ', for each one')), h('td'))]
          : g.options.map((o) => { const name = lab(g.label) + ': ' + lab(o.label), cell = (k, t) => h('td', {}, num(() => ((R.add[g.id] || {})[o.id] || {})[k], (v) => { const a = (R.add[g.id] = R.add[g.id] || {}), b = (a[o.id] = a[o.id] || {}); if (v == null) delete b[k]; else b[k] = v; }, name + ', ' + t));
            return h('tr', {}, h('th', { scope: 'row', text: name }), cell('each', 'for each piece'), cell('flat', 'once per order')); })))))));
    }
    const warn = h('div', { 'aria-live': 'polite' }); inner.append(warn);
    const st = h('p', { class: 'hint', role: 'status' }); inner.append(st);
    const say = () => { if (!st.isConnected) { PrintRates.listeners = PrintRates.listeners.filter((f) => f !== say); return; } st.textContent = PrintRates.status === 'error' ? 'Prices not saved: ' + PrintRates.message : PrintRates.status === 'saved' ? '' : 'Saving prices…'; };
    PrintRates.listeners.push(say);
    function gaps() { warn.textContent = ''; if (!p.instant) return; const l = rateGaps(p, R, lab); warn.append(h('p', { class: 'hint', text: l.length ? 'Shown as “We\'ll send you a price” until filled in:' : 'Every choice has a price.' })); if (l.length) warn.append(h('ul', { class: 'hint' }, ...l.map((t) => h('li', { text: t })))); }
    gaps();
  }
  return box;
}

/* ---------- where it shows ---------- */
function placesCard(D) {
  const has = (p) => (p.sections || []).filter((s) => s && s.type === 'printForms'), places = (D.pages || []).filter((p) => p && has(p).length), box = h('div');
  box.append(places.length ? h('ul', { class: 'shop-places' }, ...places.map((p) => h('li', {}, h('button', { type: 'button', class: 'linkish', text: 'Page: ' + (plain(p.title) || p.id), onclick: () => { Admin.sel.pages = p.id; openPanel('pages'); } }), has(p).every((s) => s.hidden) ? ' (hidden)' : '')))
    : h('p', { class: 'hint', text: 'Not on any page yet.' }));
  if (!places.length && editable()) box.append(h('button', { class: 'btn sm primary', type: 'button', html: IC.plus + 'Make a print order page', onclick: () => { makePrintPage(D); touch(); redraw(); toast('Page made. It is not in the menu; switch that on in Pages if you want it there.'); } }));
  box.append(h('p', { class: 'hint', text: 'On any page: press ＋ and choose Print order forms. The section can show every product or only one.' }));
  return card('Where the forms show', box);
}
function makePrintPage(D) {
  let id = 'order-print', k = 2; while (D.pages.some((p) => p && p.id === id)) id = 'order-print-' + k++;
  const t = TEMPLATES.find((x) => x.id === 'print-3d');
  D.pages.push({ id, title: { en: 'Order your printing', ar: 'اطلب مطبوعاتك' }, nav: false, layout: 'cinematic', category: '', sections: [{ id: uid('s'), type: t.type, ...clone(t.make()) }] });
  return id;
}
