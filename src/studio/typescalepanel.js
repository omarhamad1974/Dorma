/* ================= STUDIO › TITLE AND TEXT SCALE =================
   Design → Text and icons → Text → "Title and text scale": pick a ratio (Gentle, Balanced, Strong, Dramatic) and one body text size;
   every title and text level follows. The ladder shows every level in English and Arabic, on computers or phones.
   "Places with their own sizes" lists pages, pop-ups, sections and slides set to Custom sizes, each with Back to scale.
   scaleBadge() puts the same Custom badge + Back to scale beside a place's own size fields.
   The model is in typescale.js. */
import { h } from './core';
import { Store } from './store';
import { Admin, touch, goToSlot, card, openPanel } from './admin';
import { askConfirm } from './confirmdlg';
import { undoToast } from './sitestylepanel';
import { PRESETS, LEVELS, SCALE_DEFAULTS, scaleOf, scaleSizes, customSizePlaces, backToScale, allBackToScale, globalSizesSet, placeFor, ratioOf } from './typescale';
import './typescale.css';

const before = () => { if (Admin.hist) Admin.hist.commit(); };
const TOPS = [[5, 'Moderate'], [6, 'Large'], [7, 'Very large'], [8, 'Huge']];

function scaleBox(D) {
  const ty = D.theme.type;
  if (!ty.scale || typeof ty.scale !== 'object') ty.scale = { ...SCALE_DEFAULTS };
  return ty.scale;
}
const redraw = () => { const y = scrollY; openPanel(Admin.panel); requestAnimationFrame(() => scrollTo(0, y)); };

/** The card at the top of Design → Text and icons → Text. */
export function scaleCard() {
  const D = Store.draft, S = scaleBox(D), now = scaleOf(D);
  const set = (k, v) => { before(); S[k] = v; touch({ theme: true }); redraw(); };

  const chips = h('div', { class: 'tsc-presets', role: 'radiogroup', 'aria-label': 'Title and text scale' },
    chip('', 'As designed', 'Each part keeps its own designed size', now.preset === ''),
    ...PRESETS.map((p) => chip(p.id, p.label, p.hint + ' · ×' + p.ratio, now.preset === p.id)));
  function chip(id, label, hint, on) {
    return h('button', { type: 'button', class: 'tsc-chip' + (on ? ' on' : ''), role: 'radio', 'aria-checked': String(on), onclick: () => { if (!on) set('preset', id); } },
      h('b', { text: label }), h('small', { text: hint }));
  }

  const opts = (list, cur) => list.map(([v, t]) => h('option', { value: String(v), text: t, selected: String(v) === String(cur) }));
  const row = (label, el) => h('label', { class: 'tsc-field' }, h('span', { text: label }), el);
  const baseIn = h('input', { type: 'range', min: '14', max: '20', step: '0.5', value: String(now.base) });
  const baseOut = h('output', { text: now.base + ' px' });
  baseIn.addEventListener('input', () => { baseOut.textContent = baseIn.value + ' px'; drawLadder({ ...now, base: +baseIn.value }); });
  baseIn.addEventListener('change', () => set('base', +baseIn.value));
  const topSel = h('select', {}, ...opts(TOPS, now.top)); topSel.addEventListener('change', () => set('top', +topSel.value));
  const phoneSel = h('select', {}, ...opts([['gentle', 'Gentler steps (recommended)'], ['same', 'Same steps as computers']], now.phone)); phoneSel.addEventListener('change', () => set('phone', phoneSel.value));
  const fields = now.preset ? h('div', { class: 'tsc-fields' },
    row('Body text size on computers', h('span', { class: 'tsc-range' }, baseIn, baseOut)),
    row('Biggest titles (carousels and banners)', topSel),
    row('On phones', phoneSel)) : null;

  /* ladder: every level, English beside Arabic, computer or phone sizes */
  let view = typeof matchMedia === 'function' && matchMedia('(max-width:700px)').matches ? 'phone' : 'desk';
  const ladder = h('div', { class: 'tsc-ladder' });
  const tabs = h('div', { class: 'tsc-view', role: 'tablist' },
    ...[['desk', 'Computer'], ['phone', 'Phone']].map(([v, t]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(v === view), text: t,
      onclick: (e) => { view = v; tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', String(b === e.currentTarget))); drawLadder(now); } })));
  function drawLadder(sc) {
    const sizes = scaleSizes(sc.preset ? sc : { ...sc, preset: 'balanced' });
    ladder.textContent = '';
    ladder.classList.toggle('phone', view === 'phone');
    sizes.forEach((x, i) => {
      const lv = LEVELS[i], px = view === 'phone' ? x.phone : x.desk;
      const style = 'font-size:' + px + 'px' + (lv.id === 'caption' ? ';letter-spacing:.12em' : '');
      const cls = 'tsc-s lv-' + lv.id;
      ladder.append(h('div', { class: 'tsc-row' },
        h('div', { class: 'tsc-lbl' }, h('b', { text: lv.label }), h('small', { text: Math.round(x.desk) + ' px computer · ' + Math.round(x.phone) + ' px phone' })),
        h('div', { class: cls, style, lang: 'en', dir: 'ltr', text: lv.sample.en }),
        h('div', { class: cls + ' ar', style, lang: 'ar', dir: 'rtl', text: lv.sample.ar })));
    });
  }
  drawLadder(now);

  const intro = now.preset
    ? 'Every title and text size on the site comes from one body size and one step (×' + ratioOf(now.preset) + '), so titles sit in the same order everywhere.'
    : 'Pick a scale to give every title and text one clear order: carousel and banner titles, then section titles, service titles, card titles, sub-services, body text and captions. Until you pick one, the site keeps its designed sizes. The ladder below shows Balanced.';
  const kids = [h('p', { class: 'adm-intro', style: 'margin:0', text: intro }), chips, fields, h('div', { class: 'tsc-head' }, h('b', { text: 'How the sizes line up' }), tabs), ladder];

  if (now.preset) {
    const g = globalSizesSet(D);
    if (g.length) kids.push(h('p', { class: 'hint tsc-note', text: 'The scale takes the place of these Design sizes while it is on: ' + g.map((x) => x.label.toLowerCase() + ' ×' + x.value).join(', ') + '. They come back if you choose "As designed".' }));
    kids.push(placesBox(D));
  }
  return card('Title and text scale', ...kids.filter(Boolean));
}

/** Places with their own sizes, each with a Custom badge, Go there and Back to scale. */
function placesBox(D) {
  const list = customSizePlaces(D);
  const box = h('div', { class: 'tsc-places' });
  if (!list.length) { box.append(h('p', { class: 'hint', style: 'margin:0', text: 'Every page, pop-up and section follows the scale. ✓' })); return box; }
  box.append(h('div', { class: 'tsc-head' }, h('b', { text: 'Places with their own sizes (' + list.length + ')' }),
    h('button', { type: 'button', class: 'btn sm', text: 'Put every place back on the scale',
      onclick: () => askConfirm({ msg: 'Put ' + list.length + (list.length === 1 ? ' place' : ' places') + ' back on the scale?\nTheir own title and text sizes go; colours, fonts and words stay. Undo brings them back.', yesLabel: 'Back to scale', noLabel: 'Keep',
        yes: () => { before(); const r = allBackToScale(D); touch({ theme: true }); redraw(); undoToast(r.places + (r.places === 1 ? ' place follows' : ' places follow') + ' the scale now.'); } }) })));
  const ul = h('ul', { class: 'tsc-list' });
  list.slice(0, 120).forEach((p) => {
    const kind = p.kind === 'modal' ? 'Pop-up' : p.kind === 'slide' ? 'Slide' : p.kind === 'page' ? 'Page' : 'Section';
    const go = p.kind === 'page' || p.kind === 'modal' ? { panel: p.kind === 'modal' ? 'modals' : 'pages', sel: p.id }
      : { panel: p.holderKind === 'modal' ? 'modals' : 'pages', sel: p.holderId, section: String(p.id).split(':')[0] };
    ul.append(h('li', {},
      h('span', { class: 'tsc-badge', text: 'Custom' }),
      h('span', { class: 'tsc-pl' }, h('b', { text: kind + ': ' + p.label }), h('small', { text: (p.where ? 'On ' + p.where + ' · ' : '') + p.sizes.map((s) => s.label.toLowerCase() + ' ×' + s.value).join(', ') })),
      h('button', { type: 'button', class: 'btn sm', text: 'Go there', onclick: () => goToSlot(go) }),
      h('button', { type: 'button', class: 'btn sm', text: 'Back to scale', onclick: () => { before(); backToScale(p); touch({ theme: true }); redraw(); undoToast('“' + p.label + '” follows the scale now.'); } })));
  });
  box.append(ul);
  return box;
}

/** Beside a place's own size fields: "Custom size" + Back to scale, while the scale is on and the place has its own sizes. */
export function scaleBadge(o, kind, onChange = () => {}) {
  const wrap = h('div', { class: 'tsc-inline' });
  const sync = () => {
    wrap.textContent = '';
    if (!scaleOf(Store.draft).preset) { wrap.hidden = true; return; }
    const p = placeFor(o, kind);
    wrap.hidden = false;
    if (!p.sizes.length) { wrap.append(h('span', { class: 'tsc-badge off', text: 'On the scale' }), h('small', { text: 'Sizes follow Design → Text and icons → Text → Title and text scale.' })); return; }
    wrap.append(h('span', { class: 'tsc-badge', text: 'Custom size' }), h('small', { text: p.sizes.map((s) => s.label.toLowerCase() + ' ×' + s.value).join(', ') + ' on top of the scale' }),
      h('button', { type: 'button', class: 'btn sm', text: 'Back to scale', onclick: () => { before(); backToScale(p); touch({ theme: true }); onChange(); redraw(); undoToast('Sizes follow the scale again.'); } }));
  };
  sync();
  return wrap;
}
