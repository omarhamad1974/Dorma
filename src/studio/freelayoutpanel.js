/* ================= STUDIO › FREE LAYOUT EDITOR =================
   Pages → a Free layout section → Layout. A small copy of the grid for the screen chosen (Computer 12 columns,
   Tablet 6, Phone 4): tap a box to pick it, then drag it (it snaps to the grid) or drag its corner to resize it.
   Arrow keys move the picked box, Shift + arrows resize it; the buttons under the grid do the same on a phone.
   Boxes may overlap: Bring to front / Send to back. Moving a box on Tablet or Phone gives that screen its own place;
   "Follow the computer layout" takes those away again. The picked box's words, picture, button, shape or icon are
   edited under the grid. Rules: freelayout.js. */
import { h, plain, uid, mediaItem, mediaUrl, modelThumb, iconSvg, hexOk } from './core';
import { Store } from './store';
import { Admin, fieldsFor, touch, openPanel, toast } from './admin';
import { OPT } from './data';
import { shownTemplates, sectionFromTemplate, blankSection, addBlock, blockById } from './blocks';
import { fitsInside, INSIDE_NEW } from './insidebox';
import { askConfirm } from './confirmdlg';
import { SCREENS, COLS, BOX_KINDS, TEXT_SIZES, SHAPES, FRAMES, CHIPS, STARTS, layoutFor, rowsUsed, moveBy, resizeBy, setPlace, placeFor, resetScreen, restack, newBox, duplicateBox, snapSteps, startLayout, newButton, gridArea, layOutRest } from './freelayout';
import { LAYOUT_DESIGNS, designBoxes } from './layoutstarts';
import { shapeSvg } from './frames';
import { MODEL_BOX_FIELDS, modelOf } from './modelsections';
import './freelayoutpanel.css';

const ROW = 34, GAP = 6; // the editor's own small grid
const KIND_NAME = Object.fromEntries(BOX_KINDS);
const ALIGNS = [['start', 'Start'], ['center', 'Centre'], ['end', 'End']];
const VALIGNS = [['start', 'Top'], ['center', 'Middle'], ['end', 'Bottom']];
const before = () => { if (Admin.hist) Admin.hist.commit(); };

function boxLabel(b) {
  if (b.kind === 'text') return plain(b.text) || 'Words';
  if (b.kind === 'button') return plain(b.button && b.button.label) || 'Button';
  if (b.kind === 'picture') { const m = b.media ? mediaItem(Store.draft, b.media) : null; return m ? plain(m.title) || plain(m.label) || 'Picture' : 'Picture (choose one)'; }
  if (b.kind === 'model') { const m = modelOf(Store.draft, b.model); return m ? plain(m.title) || plain(m.label) || '3D model' : '3D model (choose one)'; }
  if (b.kind === 'shape') return (SHAPES.find((s) => s[0] === b.shape) || ['', 'Shape'])[1];
  if (b.kind === 'buttons') return (b.items || []).map((x) => plain(x && x.button && x.button.label)).filter(Boolean).join(' · ') || 'Buttons';
  if (b.kind === 'logo') return 'Logo';
  if (b.kind === 'flow') { const f = (Store.draft.flows || []).find((x) => x.id === b.flowId); return f ? 'Flow: ' + (plain(f.name) || f.id) : 'Flow (choose one)'; }
  if (b.kind === 'saved') { const s = blockById(Store.draft, b.blockId); return s ? plain(s.name) || 'Saved section' : 'Saved section (choose one)'; }
  return 'Icon';
}
/** A new saved section of a kind, with sample words, made from the box editor. key can carry a style: "blog:slider". */
function makeSaved(key, name) {
  const [type, style] = key.split(':');
  const t = shownTemplates().find((x) => x.type === type && (!style || x.make().style === style));
  const section = t ? sectionFromTemplate(t.id) : { type, ...blankSection(type) }; if (style) section.style = style;
  if (section.fresh) section.fresh = ''; // the plain design: the modern ones are drawn for the full width
  return addBlock(Store.draft, { section, name: name.replace(/\s*\(.*$/, ''), group: t ? t.group : '' });
}

/** The editor for sec.boxes. */
export function freeLayoutEditor(sec, { onChange = () => {} } = {}) {
  const boxes = sec.boxes;
  const st = { screen: 'desk', pick: boxes[0] ? boxes[0].id : '' };
  const root = h('div', { class: 'fle' });
  const changed = () => { touch(); onChange(); draw(); };
  const picked = () => boxes.find((b) => b.id === st.pick) || null;

  const draw = () => {
    root.textContent = '';
    /* screens */
    root.append(h('div', { class: 'fle-bar', role: 'group', 'aria-label': 'Screen size' },
      SCREENS.map(([k, l, n]) => h('button', { type: 'button', class: 'btn sm' + (st.screen === k ? ' on' : ''), 'aria-pressed': st.screen === k ? 'true' : 'false', text: l + ' · ' + n + ' columns', onclick: () => { st.screen = k; draw(); } })),
      st.screen !== 'desk' ? h('button', { type: 'button', class: 'btn sm ghost', text: 'Follow the computer layout', title: 'Take away this screen\'s own places',
        onclick: () => { before(); const n = resetScreen(boxes, st.screen); changed(); if (!n) return; } }) : null,
      st.screen !== 'desk' && boxes.some((x) => x && x.at && x.at[st.screen]) && boxes.some((x) => x && !(x.at && x.at[st.screen]) && placeFor(x, st.screen, boxes))
        ? h('button', { type: 'button', class: 'btn sm', text: 'Lay out the rest for me', title: 'Every box you have not moved on this screen goes into the free space around yours, in reading order. Undo brings it back.',
          onclick: () => { before(); layOutRest(boxes, st.screen); changed(); } }) : null));
    if (st.screen !== 'desk') root.append(h('p', { class: 'hint', style: 'margin:0', text: st.screen === 'phone' ? 'Phones: boxes are stacked in reading order, full width, until you move one here. Decorative shapes stay off phones. After moving a box, Lay out the rest for me puts the others around it.' : 'Tablets: the computer layout at half the columns, until you move a box here.' }));
    /* the grid */
    const gridHost = h('div', { class: 'fle-host' }); root.append(gridHost); drawGrid(gridHost);
    /* add */
    root.append(h('div', { class: 'fle-bar' }, h('span', { class: 'fle-k', text: 'Add' }),
      BOX_KINDS.map(([k, l]) => h('button', { type: 'button', class: 'btn sm', text: '＋ ' + l, onclick: () => { before(); const b = newBox(k, boxes, uid); boxes.push(b); st.pick = b.id; changed(); } }))));
    if (!boxes.length) root.append(h('div', { class: 'fle-bar' }, h('span', { class: 'fle-k', text: 'Start from' }),
      STARTS.filter((s) => s[0] !== 'blank').map(([k, l]) => h('button', { type: 'button', class: 'btn sm', text: l, onclick: () => { before(); boxes.push(...startLayout(k, uid)); st.pick = boxes[0] ? boxes[0].id : ''; changed(); } }))));
    if (!boxes.length) root.append(h('div', { class: 'fle-bar' }, h('span', { class: 'fle-k', text: 'Ready designs' }),
      LAYOUT_DESIGNS.map(([k, l, hint, , more]) => h('button', { type: 'button', class: 'btn sm', text: l, title: hint, onclick: () => { before();
        boxes.push(...designBoxes(k, uid)); Object.entries(more || {}).forEach(([key, v]) => { if (key === 'style') { if (!sec.style || !sec.style.custom) sec.style = JSON.parse(JSON.stringify(v)); } else sec[key] = v; });
        st.pick = boxes[0] ? boxes[0].id : ''; changed(); } }))),
      h('p', { class: 'hint', style: 'margin:0', text: 'Ready designs come with their own phone version. Pick your photos in each picture box; for a cut-out person, cut the photo out first (Library → the picture → Cut out the subject).' }));
    const b = picked();
    if (b) root.append(boxEditor(b));
    else if (boxes.length) root.append(h('p', { class: 'hint', text: 'Tap a box in the grid to pick it.' }));
  };


  function drawGrid(host) {
    const cols = COLS[st.screen];
    const lay = layoutFor(boxes, st.screen), rows = Math.max(6, rowsUsed(boxes, st.screen) + 2);
    const grid = h('div', { class: 'fle-grid', style: `--cols:${cols};--rows:${rows};--row:${ROW}px;--gap:${GAP}px` });
    const lines = h('div', { class: 'fle-lines', 'aria-hidden': 'true' }); for (let i = 0; i < cols * rows; i++) lines.append(h('i')); grid.append(lines);
    lay.forEach(({ box: b, p }) => {
      const on = b.id === st.pick;
      const el = h('div', { class: 'fle-box k-' + b.kind + (on ? ' on' : '') + (b.hidden ? ' off' : ''), style: 'grid-area:' + gridArea(p) + ';z-index:' + (boxes.indexOf(b) + 2), tabindex: '0', role: 'button',
        'aria-label': KIND_NAME[b.kind] + ': ' + boxLabel(b) + ', column ' + p.c + ', row ' + p.r + ', ' + p.w + ' wide, ' + p.h + ' high' });
      el.append(preview(b));
      if (on) el.append(h('span', { class: 'fle-grip', 'aria-hidden': 'true', title: 'Drag to resize' }));
      el.addEventListener('pointerdown', (e) => {
        if (b.id !== st.pick) { st.pick = b.id; draw(); return; } // tap to pick first, then drag
        startDrag(e, el, b, e.target.classList.contains('fle-grip') ? 'size' : 'move', grid, cols);
      });
      el.addEventListener('keydown', (e) => keys(e, b));
      grid.append(el);
    });
    host.textContent = ''; host.append(grid);
  }

  function keys(e, b) {
    const k = e.key, d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
    if (!d) return;
    e.preventDefault(); st.pick = b.id; before();
    const rtl = getComputedStyle(e.currentTarget).direction === 'rtl', dx = rtl ? -d[0] : d[0];
    if (e.shiftKey) resizeBy(b, st.screen, dx, d[1], boxes); else moveBy(b, st.screen, dx, d[1], boxes);
    touch(); onChange(); draw();
    const again = root.querySelector('.fle-box.on'); if (again) again.focus();
  }

  function startDrag(e, el, b, mode, grid, cols) {
    e.preventDefault();
    const r = grid.getBoundingClientRect(), cw = (r.width - GAP * (cols - 1)) / cols;
    const rtl = getComputedStyle(grid).direction === 'rtl';
    const start = placeFor(b, st.screen, boxes), x0 = e.clientX, y0 = e.clientY;
    let last = '';
    el.setPointerCapture(e.pointerId); el.classList.add('drag');
    const move = (ev) => {
      const dc = snapSteps((ev.clientX - x0) * (rtl ? -1 : 1), cw, GAP), dr = snapSteps(ev.clientY - y0, ROW, GAP);
      const p = mode === 'size' ? { ...start, w: start.w + dc, h: start.h + dr } : { ...start, c: start.c + dc, r: start.r + dr };
      const key = JSON.stringify(p); if (key === last) return; last = key;
      el.style.gridArea = gridArea({ ...start, ...p, c: Math.max(1, Math.min(cols - (p.w || start.w) + 1, p.c)), r: Math.max(1, p.r), w: Math.max(1, Math.min(cols, p.w)), h: Math.max(1, p.h) });
    };
    const up = (ev) => {
      el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
      const dc = snapSteps((ev.clientX - x0) * (rtl ? -1 : 1), cw, GAP), dr = snapSteps(ev.clientY - y0, ROW, GAP);
      if (!dc && !dr) { el.classList.remove('drag'); return; }
      before();
      setPlace(b, st.screen, mode === 'size' ? { ...start, w: start.w + dc, h: start.h + dr } : { ...start, c: start.c + dc, r: start.r + dr });
      touch(); onChange(); draw();
    };
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  }

  function preview(b) {
    const D = Store.draft;
    if (b.kind === 'picture') { const m = b.media ? mediaItem(D, b.media) : null, u = m && m.kind === 'image' ? (b.cut && m.cutout ? m.cutout : mediaUrl(m)) : '';
      const fr = b.cut ? 'cut' : b.frame || '';
      return u ? h('img', { src: u, alt: '', draggable: 'false', class: fr ? 'fr-' + fr : null }) : h('span', { class: 'fle-w' + (fr ? ' fr-' + fr : ''), text: b.cut ? 'Cut-out' : 'Picture' }); }
    if (b.kind === 'model') { const m = modelOf(D, b.model), t = m && modelThumb(m); return t ? h('img', { src: t, alt: '', draggable: 'false', class: 'fr-model' }) : h('span', { class: 'fle-w', text: boxLabel(b) }); }
    if (b.kind === 'shape') { const svg = shapeSvg(b.shape), s = h('span', { class: 'fle-sh s-' + (b.shape || 'round'), html: svg || null }); s.style.setProperty('--c', hexOk(b.color) ? b.color : 'var(--accent)'); return s; }
    if (b.kind === 'buttons') return h('span', { class: 'fle-btns' }, (b.items || []).filter((x) => x && !x.hidden).map((x) => h('span', { class: x.look === 'link' ? 'fle-w' : 'fle-btn', text: plain(x.button && x.button.label) || 'Button' })));
    if (b.kind === 'icon') { const svg = b.icon ? iconSvg(D, b.icon) : ''; return svg ? h('span', { class: 'fle-ic', html: svg }) : h('span', { class: 'fle-w', text: 'Icon' }); }
    if (b.kind === 'button') return h('span', { class: 'fle-btn', text: boxLabel(b) });
    return h('span', { class: 'fle-w sz-' + (b.size || 'l'), text: boxLabel(b) });
  }

  function boxEditor(b) {
    const ed = h('div', { class: 'fle-ed' });
    const p = placeFor(b, st.screen, boxes) || { c: 1, r: 1, w: 1, h: 1 };
    const nudge = (label, fn) => h('button', { type: 'button', class: 'btn sm', text: label, onclick: () => { before(); fn(); changed(); } });
    ed.append(h('p', { class: 'deco-h', text: KIND_NAME[b.kind] + ' · ' + boxLabel(b) + ' · column ' + p.c + ', row ' + p.r + ', ' + p.w + '×' + p.h + ' on ' + SCREENS.find((s) => s[0] === st.screen)[1].toLowerCase() }));
    ed.append(h('div', { class: 'fle-bar' },
      nudge('←', () => moveBy(b, st.screen, -1, 0, boxes)), nudge('→', () => moveBy(b, st.screen, 1, 0, boxes)), nudge('↑', () => moveBy(b, st.screen, 0, -1, boxes)), nudge('↓', () => moveBy(b, st.screen, 0, 1, boxes)),
      nudge('Narrower', () => resizeBy(b, st.screen, -1, 0, boxes)), nudge('Wider', () => resizeBy(b, st.screen, 1, 0, boxes)), nudge('Shorter', () => resizeBy(b, st.screen, 0, -1, boxes)), nudge('Taller', () => resizeBy(b, st.screen, 0, 1, boxes))));
    ed.append(h('div', { class: 'fle-bar' },
      nudge('Bring to front', () => restack(boxes, b, 'front')), nudge('Send to back', () => restack(boxes, b, 'back')),
      nudge('Duplicate', () => { const c = duplicateBox(b, uid); boxes.splice(boxes.indexOf(b) + 1, 0, c); st.pick = c.id; }),
      nudge(b.hidden ? 'Show' : 'Hide', () => { b.hidden = !b.hidden; }),
      h('button', { type: 'button', class: 'btn sm ghost', text: 'Delete', onclick: () => askConfirm({ msg: 'Delete this ' + KIND_NAME[b.kind].toLowerCase() + ' box? ' + boxLabel(b), yes: () => { before(); boxes.splice(boxes.indexOf(b), 1); st.pick = boxes[0] ? boxes[0].id : ''; changed(); } }) })));
    const f = (list) => fieldsFor(b, list, () => { onChange(); redrawSoon(); });
    if (b.kind === 'text') ed.append(f([['text', 'area', 'Words (*star* highlights a word)', { wide: true }], ['size', 'select', 'Size', { options: TEXT_SIZES }], ['align', 'select', 'Across', { options: ALIGNS }], ['valign', 'select', 'Up and down', { options: VALIGNS }], ['color', 'color', 'Colour', { optional: true, placeholder: 'As designed' }],
      ['chip', 'select', 'Small card behind the words (badges)', { options: CHIPS }], ['action', 'action', 'When pressed', { adv: true }]]));
    if (b.kind === 'picture') {
      const m = b.media ? mediaItem(Store.draft, b.media) : null;
      ed.append(f([['media', 'media', 'Picture', { wide: true }], ['frame', 'select', 'Frame', { options: FRAMES, aka: ['pill', 'arch', 'circle frame', 'blob'] }], ['outline', 'toggle', 'Thin outline around the frame'],
        ['fit', 'select', 'Fit', { options: [['cover', 'Fill the box (crop)'], ['contain', 'Whole picture']] }], ['round', 'toggle', 'Rounded corners (when the frame is As designed)'],
        ['cut', 'toggle', 'Use the cut-out (the person or object alone, no background)'], ['decor', 'toggle', 'Small decoration: leave it off phones'], ['action', 'action', 'When pressed', { adv: true }]]));
      if (b.cut && !(m && m.cutout)) ed.append(h('p', { class: 'hint', text: m ? 'This picture has no cut-out yet: Library → the picture → Cut out the subject. Until then the whole photo shows.' : 'Pick a picture, then cut it out in Library → the picture → Cut out the subject.' }));
    }
    if (b.kind === 'model') ed.append(f(MODEL_BOX_FIELDS), h('p', { class: 'hint', text: 'Drag the box’s corner to give the model more room. Choose Phone above the grid to place and size its box there.' }));
    if (b.kind === 'button') ed.append(f([['button', 'button', 'Button'], ['align', 'select', 'Across', { options: ALIGNS }], ['valign', 'select', 'Up and down', { options: VALIGNS }]]));
    if (b.kind === 'buttons') ed.append(f([['items', 'list', 'Buttons', { itemName: 'button', titleOf: (x) => plain(x.button && x.button.label), hideable: true, fields: [['button', 'button', 'Button'], ['look', 'select', 'Look', { options: [['', 'Button'], ['link', 'Text link with an arrow']] }]], blank: () => newButton() }],
      ['stack', 'toggle', 'One under the other'], ['align', 'select', 'Across', { options: ALIGNS }], ['valign', 'select', 'Up and down', { options: VALIGNS }]]));
    if (b.kind === 'flow') ed.append(f([['flowId', 'flow', 'Flow'], ['display', 'select', 'How it behaves', { options: [['', 'As set on the flow'], ...OPT.flowDisplays] }], ['valign', 'select', 'Up and down', { options: VALIGNS }]]));
    if (b.kind === 'logo') ed.append(f([['version', 'logoVersion', 'Version'], ['size', 'number', 'Height in px', { min: 12, step: 2 }], ['phone', 'number', 'Height on phones (empty = same)', { optional: true, min: 12, step: 2 }], ['align', 'select', 'Across', { options: ALIGNS }], ['valign', 'select', 'Up and down', { options: VALIGNS }], ['loop', 'select', 'Keeps moving', { options: OPT.blockLoop, adv: true }], ['action', 'action', 'When pressed', { adv: true }]]));
    if (b.kind === 'saved') ed.append(savedEditor(b));
    if (b.kind === 'shape') ed.append(f([['shape', 'select', 'Shape', { options: SHAPES }], ['color', 'color', 'Colour', { optional: true, placeholder: 'Pop colour' }], ['opacity', 'range', 'Strength', { min: 0.05, max: 1, step: 0.05 }], ['panel', 'toggle', 'Glass panel (the site\'s panel colour)'], ['decor', 'toggle', 'Decoration only: leave it off phones']]));
    if (b.kind === 'icon') ed.append(f([['icon', 'icon', 'Icon', { wide: true }], ['color', 'color', 'Colour', { optional: true, placeholder: 'Pop colour' }], ['align', 'select', 'Across', { options: ALIGNS }], ['valign', 'select', 'Up and down', { options: VALIGNS }]]));
    return ed;
  }
  /* a whole saved section in the box: pick one, or make one on the spot; its words are edited under Saved sections */
  function savedEditor(b) {
    const D = Store.draft, all = (D.blocks || []).filter((x) => x && fitsInside(x.section)), left = (D.blocks || []).length - all.length, cur = blockById(D, b.blockId);
    const use = (id) => { before(); b.blockId = id; changed(); };
    const pick = h('select', { 'aria-label': 'Saved section' }, h('option', { value: '', text: all.length ? 'Choose a saved section' : 'None saved yet' }), all.map((x) => h('option', { value: x.id, text: plain(x.name) || x.id, selected: x.id === b.blockId ? 'selected' : null })));
    pick.addEventListener('change', () => use(pick.value));
    const make = h('select', { 'aria-label': 'Make a new one' }, h('option', { value: '', text: '＋ Make a new one…' }), INSIDE_NEW.map(([k, l]) => h('option', { value: k, text: l })));
    make.addEventListener('change', () => { const it = INSIDE_NEW.find((x) => x[0] === make.value); if (!it) return; before(); const s = makeSaved(it[0], it[1]); if (!s) return; b.blockId = s.id; changed(); toast('Made and placed here. Press Edit it to change its words and pictures.'); });
    return h('div', { class: 'fle-saved' },
      h('div', { class: 'fle-bar' }, pick, make, cur ? h('button', { type: 'button', class: 'btn sm primary', text: 'Edit it', onclick: () => { Admin.sel.blockLib = cur.id; openPanel('blockLib'); } }) : null),
      h('p', { class: 'hint', style: 'margin:0', text: 'The box grows with what is in it, for example when a question opens. Editing the saved section changes it everywhere it is used.' + (left > 0 ? ' Saved sections drawn for the full width are not listed (' + left + ').' : '') }));
  }
  let soon = 0;
  const redrawSoon = () => { clearTimeout(soon); soon = setTimeout(() => { const g = root.querySelector('.fle-host'); if (g) drawGrid(g); }, 300); };

  draw();
  return root;
}
