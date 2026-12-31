/* ================= FREE LAYOUT (rules) =================
   Section "Free layout": boxes (words, a picture, a button, a shape, an icon) placed anywhere on a grid, each with its
   own place per screen size, and allowed to overlap (the order decides which is on top).
     Computers 12 columns · Tablets 6 columns · Phones 4 columns. Rows are sec.rowH px high (phones: sec.rowPhone).
   A box's place: at.desk {c,r,w,h} (column, row, width in columns, height in rows, counted from 1). at.tab and at.phone
   are optional: empty = worked out from the computer place (tablet: scaled to 6 columns; phone: the boxes stacked in
   reading order, full width). Moving or resizing on a screen gives that screen its own place.
   Arabic pages mirror the columns by themselves (CSS grid follows the page direction).
   Pure: no DOM. Tested in tests/freelayout.test.ts. */

export const SCREENS = [['desk', 'Computer', 12], ['tab', 'Tablet', 6], ['phone', 'Phone', 4]];
export const COLS = { desk: 12, tab: 6, phone: 4 };
export const BOX_KINDS = [['text', 'Words'], ['picture', 'Picture'], ['model', '3D model'], ['button', 'Button'], ['buttons', 'Buttons (a group)'], ['flow', 'Flow'], ['logo', 'Logo'], ['shape', 'Shape'], ['icon', 'Icon'], ['saved', 'Saved section (form, accordion, cards, slider…)']];
/** Boxes whose height follows what is in them. */
export const growsTall = (b) => !!b && (b.kind === 'saved' || b.kind === 'flow' || b.kind === 'buttons');
export const TEXT_SIZES = [['xl', 'Very big title'], ['l', 'Title'], ['m', 'Sub-title'], ['s', 'Paragraph'], ['xs', 'Small label']];
export const SHAPES = [['rect', 'Rectangle'], ['round', 'Rounded panel'], ['circle', 'Circle'], ['line', 'Line'], ['ring', 'Ring'],
  ['sparkle', 'Sparkle (four points)'], ['star', 'Star'], ['dots', 'Dot grid'], ['blob', 'Soft blob'], ['half', 'Half circle'], ['pill', 'Pill']];
export const SHAPE_IDS = SHAPES.map((s) => s[0]);
/** Picture frames (a picture box's outline): free layout boxes and every picture in a section (frames.js). */
export const FRAMES = [['', 'As designed (rounded corners)'], ['square', 'Square corners'], ['pill', 'Tall pill'], ['arch', 'Arch (round top)'], ['circle', 'Circle'], ['blob', 'Soft blob'], ['leaf', 'Leaf (two round corners)']];
export const FRAME_IDS = FRAMES.map((f) => f[0]).filter(Boolean);
/** A small coloured card behind words (badges, labels): none, the site's panel, the pop colour, or a soft pop tint. */
export const CHIPS = [['', 'None'], ['panel', 'Panel card'], ['pop', 'Pop colour'], ['soft', 'Soft pop tint']];
export const MAX_ROWS = 160;
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const int = (v, d) => { const n = Math.round(+v); return isNaN(n) ? d : n; };

/** A place kept inside the grid: whole numbers, at least 1×1, never past the last column. */
export function clampPlace(p, cols) {
  const o = isObj(p) ? p : {};
  const w = Math.max(1, Math.min(cols, int(o.w, Math.min(4, cols))));
  const c = Math.max(1, Math.min(cols - w + 1, int(o.c, 1)));
  const h = Math.max(1, Math.min(MAX_ROWS, int(o.h, 2)));
  const r = Math.max(1, Math.min(MAX_ROWS, int(o.r, 1)));
  return { c, r, w, h };
}

/** Boxes in reading order on computers (top to bottom, then start to end). */
export function readingOrder(boxes) {
  return (boxes || []).filter(isObj).map((b, i) => ({ b, i, p: clampPlace(b.at && b.at.desk, 12) }))
    .sort((x, y) => x.p.r - y.p.r || x.p.c - y.p.c || x.i - y.i).map((x) => x.b);
}

/** Left off phones unless placed there by hand: decorative shapes, glass panels and small decorative pictures (decor). */
export const offPhones = (b) => !!b && b.phoneHide !== false && (b.kind === 'shape' ? !!(b.decor || b.panel) : !!b.decor);

/** The phone places worked out from the computer layout: stacked, full width; words take one row that grows with them, pictures up to 4 rows. */
function stacked(boxes, cols) {
  const out = new Map(); let r = 1;
  readingOrder(boxes).forEach((b) => {
    const d = clampPlace(b.at && b.at.desk, 12);
    // text and buttons take one row that grows with the words; pictures keep up to 4 rows, 3D models 4 to 6
    const h = b.kind === 'model' ? Math.max(4, Math.min(6, d.h)) : b.kind === 'picture' ? Math.max(2, Math.min(4, d.h)) : b.kind === 'shape' ? Math.min(2, d.h) : b.kind === 'icon' ? Math.min(2, d.h) : 1;
    if (offPhones(b)) return; // decorations and panels behind words stay off phones
    out.set(b, { c: 1, r, w: cols, h }); r += h;
  });
  return out;
}

/** Where one box sits on a screen: its own place for that screen, else worked out from the computer place. */
export function placeFor(box, screen, boxes = [box]) {
  const cols = COLS[screen] || 12;
  const own = box && box.at && box.at[screen];
  if (isObj(own)) return clampPlace(own, cols);
  const d = clampPlace(box && box.at && box.at.desk, 12);
  if (screen === 'desk') return d;
  if (screen === 'tab') {
    const c = Math.floor((d.c - 1) / 2) + 1, w = Math.max(1, Math.round(d.w / 2));
    return clampPlace({ c, r: d.r, w, h: d.h }, cols);
  }
  return stacked(boxes, cols).get(box) || null;
}
/** Every box with its place on one screen (phones may leave out decorations): [{ box, p }]. */
export function layoutFor(boxes, screen) {
  return (boxes || []).filter(isObj).map((b) => ({ box: b, p: placeFor(b, screen, boxes) })).filter((x) => x.p);
}
/** How many rows a screen needs. */
export function rowsUsed(boxes, screen) {
  return layoutFor(boxes, screen).reduce((m, x) => Math.max(m, x.p.r + x.p.h - 1), 1);
}
/** Sets a box's place on one screen (snapped and kept in the grid). Returns the place. */
export function setPlace(box, screen, p) {
  const cols = COLS[screen] || 12;
  box.at = isObj(box.at) ? box.at : {};
  box.at[screen] = clampPlace(p, cols);
  return box.at[screen];
}
/** Moves a box by whole columns and rows on one screen (its own place for that screen from now on). */
export function moveBy(box, screen, dc, dr, boxes) {
  const p = placeFor(box, screen, boxes) || { c: 1, r: 1, w: 4, h: 2 };
  return setPlace(box, screen, { ...p, c: p.c + int(dc, 0), r: p.r + int(dr, 0) });
}
/** Resizes a box by whole columns and rows on one screen. */
export function resizeBy(box, screen, dw, dh, boxes) {
  const p = placeFor(box, screen, boxes) || { c: 1, r: 1, w: 4, h: 2 };
  return setPlace(box, screen, { ...p, w: p.w + int(dw, 0), h: p.h + int(dh, 0) });
}
/** Drops a screen's own places, so it follows the computer layout again. */
export function resetScreen(boxes, screen) {
  if (screen === 'desk') return 0;
  let n = 0; (boxes || []).forEach((b) => { if (b && b.at && b.at[screen]) { delete b.at[screen]; n++; } });
  return n;
}
/** "Lay out the rest for me" (Tablet or Phone): boxes this screen already has its own place for stay put; every other box
 *  shown on this screen gets its own place in the first free space at or below the previous one, in reading order, keeping
 *  its worked-out size. Nothing lands on a box you placed.
 *  Returns how many boxes were placed. Computers are never changed. */
export function layOutRest(boxes, screen) {
  if (screen === 'desk' || !COLS[screen]) return 0;
  const cols = COLS[screen], list = (boxes || []).filter(isObj);
  const own = (b) => isObj(b.at && b.at[screen]);
  const used = new Set(), key = (c, r) => c + ':' + r;
  const fill = (p) => { for (let r = p.r; r < p.r + p.h; r++) for (let c = p.c; c < p.c + p.w; c++) used.add(key(c, r)); };
  const free = (p) => { for (let r = p.r; r < p.r + p.h; r++) for (let c = p.c; c < p.c + p.w; c++) if (used.has(key(c, r))) return false; return true; };
  list.filter((b) => own(b) && !b.hidden).forEach((b) => fill(clampPlace(b.at[screen], cols)));
  const todo = readingOrder(list.filter((b) => !own(b))).map((b) => ({ b, p: placeFor(b, screen, list) })).filter((x) => x.p);
  let row = 1, n = 0;
  todo.forEach(({ b, p }) => {
    let spot = null;
    for (let r = row; !spot && r <= MAX_ROWS; r++) {
      for (let c = 1; !spot && c + p.w - 1 <= cols; c++) { const q = { c, r, w: p.w, h: p.h }; if (free(q)) spot = q; }
    }
    if (!spot) spot = { c: 1, r: MAX_ROWS, w: p.w, h: 1 };
    setPlace(b, screen, spot); if (!b.hidden) fill(b.at[screen]); row = spot.r; n++;
  });
  return n;
}
/** Pixel movement → whole grid steps (snap): px / (cell + gap), rounded. */
export const snapSteps = (px, cell, gap) => Math.round(px / Math.max(1, cell + gap));

/** Stacking order: 'front' / 'back' / 'up' / 'down'. Changes the order of the list (later = on top). */
export function restack(boxes, box, how) {
  const i = boxes.indexOf(box); if (i < 0) return boxes;
  boxes.splice(i, 1);
  const j = how === 'front' ? boxes.length : how === 'back' ? 0 : how === 'up' ? Math.min(boxes.length, i + 1) : Math.max(0, i - 1);
  boxes.splice(j, 0, box);
  return boxes;
}

/** A new box of a kind, placed under everything else on computers. */
export function newBox(kind, boxes, uid) {
  const r = (boxes && boxes.length) ? rowsUsed(boxes, 'desk') + 1 : 1;
  const base = { id: uid('fb'), kind: BOX_KINDS.some((k) => k[0] === kind) ? kind : 'text', at: { desk: { c: 1, r, w: kind === 'button' || kind === 'logo' ? 3 : kind === 'icon' ? 1 : 6, h: kind === 'model' ? 6 : kind === 'picture' || kind === 'saved' ? 4 : kind === 'icon' || kind === 'button' ? 1 : 2 } } };
  if (base.kind === 'text') Object.assign(base, { text: { en: 'Your words here', ar: 'اكتب هنا' }, size: 'l', align: 'start', valign: 'center' });
  if (base.kind === 'picture') Object.assign(base, { media: '', fit: 'cover', round: true, frame: '', outline: false, cut: false });
  if (base.kind === 'model') Object.assign(base, { model: '3d-models/roll-up-banner.glb', size: 1, spin: true, sway: false, start: -28, tilt: 10, shadow: true });
  if (base.kind === 'button') Object.assign(base, { button: { label: { en: 'Get in touch', ar: 'تواصل معنا' }, action: { type: 'none', target: '' } }, align: 'start', valign: 'center' });
  if (base.kind === 'shape') Object.assign(base, { shape: 'round', color: '', opacity: 0.25, decor: true });
  if (base.kind === 'icon') Object.assign(base, { icon: '', color: '', align: 'center', valign: 'center' });
  if (base.kind === 'buttons') Object.assign(base, { items: [newButton({ en: 'Get in touch', ar: 'تواصل معنا' }), newButton({ en: 'See more', ar: 'المزيد' }, 'link')], stack: false, align: 'start', valign: 'center' });
  if (base.kind === 'flow') Object.assign(base, { flowId: '', display: '', valign: 'center' });
  if (base.kind === 'logo') Object.assign(base, { version: 'auto', size: 120, phone: '', loop: 'none', align: 'start', valign: 'center' });
  if (base.kind === 'saved') Object.assign(base, { blockId: '', valign: 'start' });
  return base;
}
/** One button of a group. */
export const newButton = (label = { en: 'New button', ar: 'زر جديد' }, look = '') => ({ button: { label, action: { type: 'none', target: '' } }, look });
/** A copy of a box, one row lower, with a new id. */
export function duplicateBox(box, uid) {
  const b = JSON.parse(JSON.stringify(box)); b.id = uid('fb');
  Object.keys(b.at || {}).forEach((k) => { if (isObj(b.at[k])) b.at[k].r = Math.min(MAX_ROWS, (b.at[k].r || 1) + 1); });
  return b;
}
/** CSS grid placement for one place. */
export const gridArea = (p) => p.r + ' / ' + p.c + ' / span ' + p.h + ' / span ' + p.w;

/** A ready layout to start from (editors can change everything). */
export const STARTS = [
  ['split', 'Words beside a big picture'],
  ['overlap', 'Picture with a panel over it'],
  ['poster', 'Poster: big title over shapes'],
  ['blank', 'Empty grid'],
];
export function startLayout(id, uid) {
  const T = (en, ar) => ({ en, ar });
  const B = (kind, at, more) => ({ id: uid('fb'), kind, at: { desk: at }, ...more });
  if (id === 'split') return [
    B('text', { c: 1, r: 1, w: 5, h: 2 }, { text: T('A clear title', 'عنوان واضح'), size: 'l', align: 'start', valign: 'end' }),
    B('text', { c: 1, r: 3, w: 5, h: 2 }, { text: T('One or two sentences about it.', 'جملة أو جملتان عنه.'), size: 's', align: 'start', valign: 'start' }),
    B('button', { c: 1, r: 5, w: 3, h: 1 }, { button: { label: T('Get in touch', 'تواصل معنا'), action: { type: 'none', target: '' } }, align: 'start', valign: 'center' }),
    B('picture', { c: 7, r: 1, w: 6, h: 6 }, { media: '', fit: 'cover', round: true }),
  ];
  if (id === 'overlap') return [
    B('picture', { c: 1, r: 1, w: 8, h: 6 }, { media: '', fit: 'cover', round: true }),
    B('shape', { c: 6, r: 2, w: 6, h: 4 }, { shape: 'round', color: '', opacity: 0.92, decor: false, panel: true }),
    B('text', { c: 7, r: 2, w: 5, h: 2 }, { text: T('A title over the picture', 'عنوان فوق الصورة'), size: 'l', align: 'start', valign: 'end' }),
    B('text', { c: 7, r: 4, w: 5, h: 1 }, { text: T('A short line.', 'سطر قصير.'), size: 's', align: 'start', valign: 'start' }),
    B('button', { c: 7, r: 5, w: 3, h: 1 }, { button: { label: T('See more', 'المزيد'), action: { type: 'none', target: '' } }, align: 'start', valign: 'center' }),
  ];
  if (id === 'poster') return [
    B('shape', { c: 8, r: 1, w: 5, h: 5 }, { shape: 'circle', color: '', opacity: 0.25, decor: true }),
    B('shape', { c: 1, r: 4, w: 3, h: 3 }, { shape: 'ring', color: '', opacity: 0.4, decor: true }),
    B('text', { c: 2, r: 2, w: 10, h: 3 }, { text: T('Big words, made to be seen', 'كلمات كبيرة لتُرى'), size: 'xl', align: 'center', valign: 'center' }),
    B('button', { c: 5, r: 5, w: 4, h: 1 }, { button: { label: T('Request a quote', 'اطلب عرض سعر'), action: { type: 'none', target: '' } }, align: 'center', valign: 'center' }),
  ];
  return [];
}
