/* Design → Colours → Palettes: ready-made palettes for dark AND light mode, each with two small quick-view windows
   (page, header, section, title, text, panel, pop colour) and every colour in words. One press applies a palette,
   Undo puts the colours back. Then: lighter/darker and strength sliders, the hover colour, and matching extra
   colours. Rules and palettes: palettes.js (pure). */
import { h, hexOk, applyTheme, clone } from './core';
import { Store } from './store';
import { card, touch, toast, openPanel, colorPanel } from './admin';
import { askConfirm } from './confirmdlg';
import { PALETTES, PALETTE_GROUPS, PALETTE_ROLES, STRENGTHS, paletteChecks, paletteScore, paletteWords, colourWords, contrast, readWords, hoverFor,
  matchingColours, usePalette, paletteFromTheme, upgradeSaved, inUse, tuneBase, tuneColour, tuneOf, roleColour, strengthOf, setStrength, over, shade, sectionShade } from './palettes';
import { photoPaletteCard } from './photopalettepanel';
import './palettes.css';

let UNDO = null;            // { theme, name }: the colours before the last palette
let GROUP = 'all';          // filter chip
let MODE = 'dark';          // fine-tune mode
const redraw = () => { const y = scrollY; openPanel('theme'); requestAnimationFrame(() => scrollTo(0, y)); };
const rgbaOf = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };

/** A very small window showing one mode of a palette: page, header, a section band with a title and text, a panel
    with a pop colour button and link. Labels are in words, so nothing depends on seeing the hue. */
export function quickView(m, { light = false, label = '' } = {}) {
  const sec = over(m.section, m.page, light ? (m.sectionAlpha ?? 1) : (m.sectionAlpha ?? 0.55));
  const soft = rgbaOf(m.text, light ? 0.72 : 0.66);
  const win = h('div', { class: 'pq', style: `background:${m.page};color:${m.text}`, role: 'img',
    'aria-label': (label || (light ? 'Light mode' : 'Dark mode')) + ': ' + paletteWords(m) },
    h('div', { class: 'pq-head', style: `background:${rgbaOf(m.header || m.page, light ? 0.96 : (m.headerAlpha ?? 0.88))};border-color:${rgbaOf(m.text, 0.14)}` },
      h('b', { style: `color:${m.text}`, text: 'Logo' }), h('span', { style: `color:${soft}`, text: 'Menu' }), h('i', { style: `background:${m.pop}` })),
    h('div', { class: 'pq-sec', style: `background:${sec}` },
      h('strong', { style: `color:${m.title}`, text: 'Title' }),
      h('span', { style: `color:${soft}`, text: 'Body text reads like this.' }),
      h('div', { class: 'pq-panel', style: `background:${m.panel};border-color:${rgbaOf(m.text, 0.12)}` },
        h('em', { style: `color:${m.title}`, text: 'Panel' }),
        h('span', { class: 'pq-btn', style: `border-color:${m.pop};color:${m.text};box-shadow:0 0 10px -3px ${m.pop}`, text: 'Button' }),
        h('u', { style: `color:${m.pop}`, text: 'Link' }))),
    h('span', { class: 'pq-mode', style: `color:${soft}`, text: light ? 'Light' : 'Dark' }));
  return win;
}
/** The 60-30-10 bar: page, sections and panels, pop colour. */
const ratioBar = m => h('div', { class: 'pq-ratio', title: '60% page, 30% sections and panels, 10% pop colour' },
  h('i', { style: `background:${m.page};flex:6` }), h('i', { style: `background:${m.section};flex:1.5` }), h('i', { style: `background:${m.panel};flex:1.5` }), h('i', { style: `background:${m.pop};flex:1` }));
const dot = hex => h('i', { class: 'pq-dot', style: 'background:' + hex, 'aria-hidden': 'true' });

/** Every colour of a palette in words, dark and light side by side, plus the reading checks. */
function wordsTable(p) {
  const rows = PALETTE_ROLES.map(r => h('tr', {}, h('th', { text: r.label, title: r.what }),
    ...['dark', 'light'].map(m => h('td', {}, dot(p[m][r.id]), h('span', { text: colourWords(p[m][r.id]) }), h('small', { class: 'mono', text: p[m][r.id] })))));
  const hv = ['dark', 'light'].map(m => p[m].hover || hoverFor(p[m].pop, p[m].page));
  rows.push(h('tr', {}, h('th', { text: 'Hover (automatic)', title: 'Worked out from the pop colour: lighter on a dark page, darker on a light page' }),
    ...hv.map(x => h('td', {}, dot(x), h('span', { text: colourWords(x) }), h('small', { class: 'mono', text: x })))));
  const checks = h('ul', { class: 'pq-checks' }, ...['dark', 'light'].flatMap(m => paletteChecks(p[m], { light: m === 'light' }).map(c =>
    h('li', { class: 'lv-' + c.level }, h('b', { text: (m === 'dark' ? 'Dark: ' : 'Light: ') + c.label }), ' ', c.words + ' (' + c.ratio + ' to 1)'))));
  return [h('table', { class: 'pq-words' }, h('thead', {}, h('tr', {}, h('th', {}), h('th', { text: 'Dark mode' }), h('th', { text: 'Light mode' }))), h('tbody', {}, ...rows)),
    h('p', { class: 'pm-why', text: 'How easy each pair is to tell apart. This is about lightness, so it holds for colour-blind eyes too.' }), checks];
}

function applyOne(p, name) {
  const T = Store.draft.theme;
  UNDO = { theme: clone(T), name };
  usePalette(T, p);
  touch({ theme: true }); toast('"' + name + '" is on the draft for dark and light mode. Undo is at the top of Palettes.'); redraw();
}
function undo() {
  if (!UNDO) return; const T = Store.draft.theme;
  Object.keys(T).forEach(k => delete T[k]); Object.assign(T, UNDO.theme); UNDO = null;
  touch({ theme: true }); toast('Your colours are back.'); redraw();
}

export function tile(p, { saved = null, extra = null } = {}) {
  const T = Store.draft.theme, on = inUse(T, p), name = p.name || 'My palette', light = p.light;
  const score = light ? paletteScore(p) : null;
  const badges = h('div', { class: 'pq-badges' },
    on ? h('span', { class: 'pq-b on', text: 'In use' }) : null,
    p.safe ? h('span', { class: 'pq-b safe', text: 'Colour-blind safe' }) : null,
    score ? h('span', { class: 'pq-b lv-' + score.level, title: 'The weakest pair: ' + score.label, text: score.level === 'great' ? 'Very easy to read' : score.level === 'good' ? 'Easy to read' : 'Check the text' }) : null,
    !light ? h('span', { class: 'pq-b', text: 'Dark mode only (older palette)' }) : null,
    p.photo ? h('span', { class: 'pq-b', text: 'From your picture' }) : null);
  const more = h('details', { class: 'pq-more' }, h('summary', { text: 'Colours in words' }), ...(light ? wordsTable(p) : [h('p', { class: 'hint', text: paletteWords(p.dark) })]));
  const use = h('button', { class: 'btn sm' + (on ? '' : ' primary'), type: 'button', text: on ? 'In use' : 'Use this palette', onclick: () => applyOne(p, name) });
  const rm = saved ? h('button', { class: 'btn sm', type: 'button', text: 'Remove', onclick: () => askConfirm({ msg: 'Remove the saved palette "' + name + '"? The site colours do not change.', yes: () => { saved(); touch(); redraw(); } }) }) : null;
  return h('article', { class: 'pq-tile' + (on ? ' on' : '') },
    h('div', { class: 'pq-top' }, h('strong', { text: name }), badges),
    h('div', { class: 'pq-pair' }, quickView(p.dark, { label: name + ', dark mode' }), light ? quickView(p.light, { light: true, label: name + ', light mode' }) : null),
    ratioBar(p.dark),
    h('p', { class: 'pq-note', text: p.note || paletteWords(p.dark) }),
    h('p', { class: 'pq-sum' }, h('b', { text: 'Dark: ' }), paletteWords(p.dark), light ? h('br') : null, light ? h('b', { text: 'Light: ' }) : null, light ? paletteWords(p.light) : null),
    more, h('div', { class: 'pq-actions' }, use, rm, extra));
}

/** The Palettes card. */
export function palettesCard() {
  const T = Store.draft.theme;
  T.myPalettes = Array.isArray(T.myPalettes) ? T.myPalettes : [];
  const mine = T.myPalettes.map((pl, i) => ({ p: upgradeSaved(pl), i })).filter(x => x.p);
  const chips = h('div', { class: 'pq-chips', role: 'group', 'aria-label': 'Show palettes' },
    ...[...PALETTE_GROUPS, ['mine', 'My palettes (' + mine.length + ')']].map(([id, label]) =>
      h('button', { type: 'button', class: 'chip' + (GROUP === id ? ' on' : ''), 'aria-pressed': GROUP === id ? 'true' : 'false', text: label, onclick: () => { GROUP = id; redraw(); } })));
  const grid = h('div', { class: 'pq-grid' });
  if (GROUP === 'mine') {
    if (!mine.length) grid.append(h('p', { class: 'hint', text: 'No saved palettes yet. Save your colours below.' }));
    mine.forEach(({ p, i }) => grid.append(tile(p, { saved: () => T.myPalettes.splice(i, 1) })));
  } else PALETTES.filter(p => GROUP === 'all' || p.group === GROUP || (GROUP === 'safe' && p.safe)).forEach(p => grid.append(tile(p)));
  const nm = h('input', { type: 'text', placeholder: 'Palette name, e.g. Dorma summer', 'aria-label': 'Name for the saved palette', style: 'max-width:240px' });
  const save = h('div', { class: 'pq-save' }, nm, h('button', { class: 'btn sm', type: 'button', text: 'Save my colours as a palette', onclick: () => {
    T.myPalettes.push(paletteFromTheme(T, nm.value.trim() || 'My palette ' + (T.myPalettes.length + 1))); touch(); toast('Palette saved under My palettes.'); GROUP = 'mine'; redraw(); } }));
  const undoBar = UNDO ? h('div', { class: 'pq-undo', role: 'status' }, h('span', { text: '"' + UNDO.name + '" is in place.' }),
    h('button', { class: 'btn sm primary', type: 'button', text: 'Undo: bring my colours back', onclick: undo })) : null;
  return card('Palettes',
    h('p', { class: 'adm-intro', style: 'margin:0', text: 'Ready-made colours for the whole site, dark and light mode together. One press sets the page, sections (and how strongly they show over the page), panels, header, titles, text and one pop colour. The pop colour is what used to be called Accent: buttons, links, highlighted words, icons, and the hover colour, which is worked out from it. Each palette keeps to 60-30-10: about 60% page, 30% sections and panels, 10% pop colour. Pages, sections and pop-ups set to Custom keep their own colours.' }),
    undoBar, photoPaletteCard(), chips, grid, save);
}

/* ---------- fine-tune ---------- */
function roleSlider(T, mode, r, after) {
  const cur = roleColour(T, mode, r.id) || tuneBase(T)[mode][r.id];
  const sw = dot(cur), words = h('span', { class: 'pt-words', text: colourWords(cur) });
  const page = () => roleColour(T, mode, 'page') || tuneBase(T)[mode].page;
  const read = h('small', { class: 'pt-read' });
  const showRead = hex => { if (r.id === 'page' || r.id === 'section' || r.id === 'panel' || r.id === 'header') { read.textContent = ''; return; }
    const w = readWords(contrast(hex, page())); read.className = 'pt-read lv-' + w.level; read.textContent = w.words; };
  showRead(cur);
  const i = h('input', { type: 'range', min: '-1', max: '1', step: '0.05', value: String(tuneOf(T, mode, r.id)), 'aria-label': r.label + ': darker or lighter' });
  i.addEventListener('input', () => { const hex = tuneColour(T, mode, r.id, +i.value); sw.style.background = hex; words.textContent = colourWords(hex); showRead(hex); applyTheme(Store.draft); after(); });
  i.addEventListener('change', () => touch({ theme: true }));
  const reset = h('button', { type: 'button', class: 'linkish', text: 'Middle', title: 'Back to the palette colour', onclick: () => { i.value = '0'; i.dispatchEvent(new Event('input')); touch({ theme: true }); } });
  return h('div', { class: 'pt-row' }, h('div', { class: 'pt-name' }, sw, h('b', { text: r.label }), words, read),
    h('div', { class: 'pt-slide' }, h('span', { text: 'Darker' }), i, h('span', { text: 'Lighter' }), reset));
}
function strengthSlider(T, mode, s, after) {
  const v = strengthOf(T, mode, s), out = h('output', { text: Math.round(v * 100) + '%' });
  const i = h('input', { type: 'range', min: '0', max: '1', step: '0.05', value: String(v), 'aria-label': s.label + ' strength' });
  i.addEventListener('input', () => { setStrength(T, mode, s, +i.value); out.textContent = Math.round(+i.value * 100) + '%'; after(); });
  i.addEventListener('change', () => touch({ theme: true }));
  return h('div', { class: 'pt-row' }, h('div', { class: 'pt-name' }, h('b', { text: s.label + ' strength' }), h('small', { class: 'pt-what', text: s.what + (mode === 'light' && !s.light ? ' Shared with dark mode.' : '') })),
    h('div', { class: 'pt-slide' }, h('span', { text: 'See-through' }), i, h('span', { text: 'Solid' }), out));
}
function hoverRow(T, mode, after) {
  const L = mode === 'light' ? (T.light = T.light || {}) : T, page = roleColour(T, mode, 'page'), pop = roleColour(T, mode, 'pop');
  const own = hexOk(L.hover), hv = own ? L.hover : hoverFor(pop, page);
  const sw = h('button', { type: 'button', class: 'cp-swatch', style: 'background:' + hv, 'aria-label': 'Choose your own hover colour', onclick: e => colorPanel(e.currentTarget, { value: hv, title: 'Hover colour', onPick: hex => { L.hover = hex; touch({ theme: true }); after(); redraw(); } }) });
  return h('div', { class: 'pt-row' }, h('div', { class: 'pt-name' }, sw, h('b', { text: 'Hover' }), h('span', { class: 'pt-words', text: colourWords(hv) + (own ? ' (your own)' : ' (automatic)') }),
    h('small', { class: 'pt-what', text: 'What links, menu items, arrows and cards turn when the mouse is on them. Automatic: the pop colour a little lighter on a dark page, a little darker on a light page.' })),
    own ? h('div', { class: 'pt-slide' }, h('button', { type: 'button', class: 'btn sm', text: 'Back to automatic', onclick: () => { L.hover = ''; touch({ theme: true }); redraw(); } })) : null);
}

/** "Fine-tune the colours": lighter/darker per colour, strengths, hover, with a live quick view. */
export function fineTuneCard() {
  const T = Store.draft.theme, base = tuneBase(T);
  const view = h('div', { class: 'pt-view' });
  const drawView = () => { view.textContent = ''; const m = paletteFromTheme(T)[MODE]; view.append(quickView(m, { light: MODE === 'light' }), ratioBar(m)); };
  drawView();
  const modes = h('div', { class: 'pq-chips', role: 'group', 'aria-label': 'Mode to change' }, ...[['dark', 'Dark mode'], ['light', 'Light mode']].map(([id, l]) =>
    h('button', { type: 'button', class: 'chip' + (MODE === id ? ' on' : ''), 'aria-pressed': MODE === id ? 'true' : 'false', text: l, onclick: () => { MODE = id; redraw(); } })));
  const rows = h('div', { class: 'pt-rows' }, ...PALETTE_ROLES.map(r => roleSlider(T, MODE, r, drawView)),
    hoverRow(T, MODE, drawView), ...STRENGTHS.map(s => strengthSlider(T, MODE, s, drawView)));
  return card('Fine-tune the colours',
    h('p', { class: 'adm-intro', style: 'margin:0', text: 'Make any colour a little lighter or darker, and choose how strongly sections, the header and pop-ups show over the page. The sliders start from ' + (base.name ? 'the palette "' + base.name + '"' : 'your colours') + '; the middle is that colour again. Text and titles say how easy they are to read on the page.' }),
    modes, h('div', { class: 'pt-wrap' }, view, rows));
}

/** "Matching extra colours": tints, shades and harmonies of the pop colour, one press adds them to My colours. */
export function matchingCard() {
  const T = Store.draft.theme, base = tuneBase(T);
  T.swatches = Array.isArray(T.swatches) ? T.swatches : [];
  const list = h('div', { class: 'pm-list' }, ...matchingColours(base).map(x => {
    const have = T.swatches.some(s => (s.hex || '').toLowerCase() === x.hex);
    return h('div', { class: 'pm-row' }, h('i', { class: 'pm-sw', style: 'background:' + x.hex, 'aria-hidden': 'true' }),
      h('div', {}, h('b', { text: x.label }), h('span', { class: 'pt-words', text: ' · ' + x.words }), h('small', { class: 'mono', text: ' ' + x.hex }),
        h('p', { class: 'pm-why', text: x.why }),
        h('small', { class: 'lv-' + x.onDark.level, text: 'On the dark page: ' + x.onDark.words }), h('small', { text: ' · ' }), h('small', { class: 'lv-' + x.onLight.level, text: 'On the light page: ' + x.onLight.words })),
      h('button', { class: 'btn sm', type: 'button', disabled: have, text: have ? 'In My colours' : 'Add to My colours', onclick: () => {
        T.swatches.push({ name: x.label + (base.name ? ' (' + base.name + ')' : ''), hex: x.hex, note: x.why }); touch(); toast('Added to My colours: it shows next to every colour picker.'); redraw(); } }));
  }));
  return card('Matching extra colours',
    h('p', { class: 'adm-intro', style: 'margin:0', text: 'A few more colours that go with ' + (base.name ? '"' + base.name + '"' : 'your colours') + ', worked out from the pop colour of the dark mode with colour wheel rules: lighter and deeper versions of it, the opposite colour, its two neighbours and a triad. Use them for small things like tags, charts or one special section. Add one to My colours and it shows next to every colour picker.' }),
    list);
}

/** Section Look → Custom: the section's own background a little lighter or darker than the site's section colour,
    or one of the palette colours in one press. */
export function sectionPaletteRow(style, onChange = () => {}) {
  const T = Store.draft.theme, light = document.documentElement.classList.contains('mode-light');
  const cur = paletteFromTheme(T).dark, siteSec = cur.section;
  const out = h('span', { class: 'pt-words' });
  const show = () => { out.textContent = hexOk(style.bg) ? colourWords(style.bg) + ' ' + style.bg : 'no colour of its own'; };
  show();
  const i = h('input', { type: 'range', min: '-1', max: '1', step: '0.05', value: String(+style.bgShade || 0), 'aria-label': 'Section background: darker or lighter' });
  i.addEventListener('input', () => { sectionShade(style, siteSec, +i.value); if (!(+style.bgAlpha > 0)) style.bgAlpha = 1; show(); });
  i.addEventListener('change', () => { touch(); onChange(); });
  const use = (label, hex) => h('button', { type: 'button', class: 'btn sm', onclick: () => { style.bgBase = hex; style.bgShade = 0; style.bg = hex; if (!(+style.bgAlpha > 0)) style.bgAlpha = 1; i.value = '0'; show(); touch(); onChange(); } }, dot(hex), label);
  return h('div', { class: 'pt-sec' },
    h('p', { class: 'hint', style: 'margin:0', text: 'Background from the palette (dark mode colours' + (light ? '; this section keeps them in light mode too' : '') + '):' }),
    h('div', { class: 'pq-actions' }, use('Section colour', siteSec), use('Panel colour', cur.panel), use('Pop colour', cur.pop), use('Page colour', cur.page)),
    h('div', { class: 'pt-slide' }, h('span', { text: 'Darker' }), i, h('span', { text: 'Lighter' })), out);
}
export { shade };
