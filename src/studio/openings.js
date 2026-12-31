/* ================= WEBSITE OPENINGS · RULES, FIELDS AND STARTS (pure) =================
   Four large sections made for the top of a page: infiniteCanvas (Open board: drag and zoom), bigType (giant words with a picture or
   video inside the letters), tunnel (walk past lit posters) and glassNav (frosted cards over a soft scene).
   Their cards are typed, or come from the services tree (stylekit.js fillStyle → sec.stackCards, with the services' own pop-ups).
   Drawn by openingsite.js and textmask.js. Tested in tests/openings.test.ts. */
const num = (v, lo, hi, d) => { const n = +v; return v !== '' && v != null && Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
const said = (v) => !!(v && typeof v === 'object' ? String(v.en || '') + String(v.ar || '') : String(v ?? '')).trim();
const T2 = (en, ar) => ({ en, ar });

export const OPENING_KINDS = ['infiniteCanvas', 'bigType', 'tunnel', 'glassNav'];
export const TINTS = [['', 'Clear white'], ['rose', 'Rose'], ['violet', 'Violet'], ['amber', 'Amber'], ['aqua', 'Aqua']];
/** Dark at the top of a page: the header lies over it. */
export const darkOpening = (sec) => !!sec && (sec.type === 'tunnel' || (sec.type === 'bigType' && sec.ground === 'dark'));

/* ---------- the open board ---------- */
const COLUMNS = { 1: [46], 2: [40, 32], 3: [32, 26, 21], 4: [26, 18, 23, 15] }, DROP = [0, 6, 1.5, 9];
const GAP = 5, EDGE = 4;
/**
 * Where every card stands: x, y, w in percent of the board, no card over another. ratio = the board's width against its height,
 * wide = the board's width against the window. A card's own x, y or w wins.
 */
export function boardPlan(items) {
  const n = items.length, cols = COLUMNS[Math.min(4, Math.max(1, n > 4 ? 4 : n))], all = cols.reduce((a, b) => a + b, 0), gap = cols.length > 1 ? Math.min(GAP, (100 - 2 * EDGE - all) / (cols.length - 1)) : 0;
  const left = (100 - all - gap * (cols.length - 1)) / 2, xs = cols.map((_, i) => left + cols.slice(0, i).reduce((a, b) => a + b, 0) + gap * i), at = cols.map((_, i) => EDGE + (n > 1 ? DROP[i] : 0));
  const places = items.map(() => { const c = at.indexOf(Math.min(...at)), p = { x: xs[c], y: at[c], w: cols[c] }; at[c] += (cols[c] * 2) / 3 + GAP; return p; }); // y in hundredths of the board's width, for now
  const tall = Math.max(...at) + EDGE - 1;
  return { wide: n > 4 ? 1.35 : 1, ratio: 100 / tall, places: places.map((p, i) => { const it = items[i] || {}; return { x: num(it.x, 0, 95, p.x), y: num(it.y, 0, 95, (p.y / tall) * 100), w: num(it.w, 10, 60, p.w) }; }) };
}
/** Zoom keeping the point (px, py) of the window where it is. v = { x, y, k }. */
export function zoomAt(v, px, py, k) {
  const next = num(k, 0.4, 3, v.k), r = next / v.k;
  return { k: next, x: px - (px - v.x) * r, y: py - (py - v.y) * r };
}
/** The board can never be dragged completely out of sight. */
export function clampView(v, vw, vh, bw, bh) {
  const keep = (at, win, size) => Math.max(win * 0.25 - size, Math.min(win * 0.75, at));
  return { k: v.k, x: keep(v.x, vw, bw * v.k), y: keep(v.y, vh, bh * v.k) };
}
/** Where the board stands at first: its middle in the middle, its top at the top (a low board is centred). */
export const startView = (vw, vh, bw, bh) => ({ k: 1, x: (vw - bw) / 2, y: Math.max(0, (vh - bh) / 2) });
export const isDrag = (dx, dy) => Math.hypot(dx, dy) > 6;

/* ---------- cards ---------- */
/** The cards visitors see: from the tree, or typed ones with a name or a picture. */
export const openingCards = (sec) => (sec.source === 'tree' ? sec.stackCards || [] : Array.isArray(sec.items) ? sec.items : []).filter((x) => x && typeof x === 'object' && !x.hidden && (said(x.title) || x.media));

/* ---------- giant words ---------- */
/** The lines of the giant words: the editor's own line breaks, else a long line is broken between words into up to three even lines. */
export function headLines(text) {
  const own = String(text || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean); if (own.length !== 1) return own;
  const words = own[0].split(/\s+/), want = Math.min(3, words.length, Math.ceil(own[0].length / 11)); if (want < 2) return own;
  let best = null; const len = (a) => a.join(' ').length;
  const cut = (from, left, done) => { if (left === 1) { const L = [...done, words.slice(from)], m = Math.max(...L.map(len)); if (!best || m < best.m) best = { m, L }; return; }
    for (let i = from + 1; i <= words.length - left + 1; i++) cut(i, left - 1, [...done, words.slice(from, i)]); };
  if (words.length > 14) return own; cut(0, want, []); return best.L.map((l) => l.join(' '));
}
/** Font sizes for lines measured at 100 px: each as wide as the window, all of them never taller than tall. lead = line height. */
export function lineSizes(widths, wide, tall, lead = 0.95) {
  const s = widths.map((w) => (w > 0 ? Math.min(460, (100 * wide) / w) : 0)), sum = s.reduce((a, b) => a + b, 0) * lead, r = tall > 0 && sum > tall ? tall / sum : 1;
  return s.map((x) => Math.floor(x * r));
}

/* ---------- the tunnel ---------- */
export const stepTo = (now, by, count) => Math.max(-1, Math.min(count - 1, now + by));
/** Posters along both walls: the real ones first, then the same again so the tunnel is deep with a few services too. */
export const hallPosters = (count, deep = 14) => (count ? Array.from({ length: Math.max(count, deep) }, (_, i) => ({ i: i % count, real: i < count })) : []);

/* ---------- the studio's fields ---------- */
const A = () => ({ type: 'none', target: '' }), W = { wide: true };
const HEAD = [['eyebrow', 'text', 'Small line above the title (optional)'], ['title', 'text', 'Heading (optional)', W], ['text', 'area', 'Short paragraph (optional)', W]];
const CARD = (extra = []) => ['items', 'list', 'Cards (for “Ones I add below”)', { itemName: 'card', title: 'title', hideable: true, when: (o) => o.source !== 'tree',
  fields: [['title', 'text', 'Name', W], ['media', 'media', 'Picture', W], ['action', 'action', 'It opens (nothing = the card is not a button)'], ...extra], blank: () => ({ title: 'New card', media: '', action: A() }) }];
const FROM = (max, when = null) => { const w = (f) => (o) => (!when || when(o)) && f(o); return [['source', 'select', 'Cards', { options: [['tree', 'From Services and categories (fills itself)'], ['pick', 'Ones I add below']], when: w(() => true) }],
  ['category', 'category', "Services under (empty = the page's category, or all of them)", { services: true, emptyLabel: "The page's category, or all", when: w((o) => o.source === 'tree') }],
  ['limit', 'number', 'How many at most (fills itself)', { min: 1, max, step: 1, when: w((o) => o.source === 'tree') }], ['mix', 'toggle', 'Take turns between your companies (when “Services under” is empty)', { adv: true, when: w((o) => o.source === 'tree' && !o.category) }]]; };
const listed = (o) => o.list === true;
export const OPENING_TYPES = {
  infiniteCanvas: { label: 'Open board of projects', aka: ['Infinite canvas', 'Canvas', 'Moodboard', 'Pan and zoom', 'Drag'], fields: [...HEAD, ...FROM(16),
    CARD([['x', 'number', 'Board: from the left (%, empty = finds its own place)', { min: 0, max: 95, optional: true }], ['y', 'number', 'Board: from the top (%, empty = finds its own place)', { min: 0, max: 95, optional: true }], ['w', 'number', 'Board: width (%, empty = by itself)', { min: 10, max: 60, optional: true }]]),
    ['view', 'select', 'Computers open it as', { options: [['board', 'Open board'], ['grid', 'Simple grid']], preview: false, hint: 'Phones always start on the grid. Visitors can change it themselves.' }], ['map', 'toggle', 'Small map in the corner', { adv: true }]] },
  bigType: { label: 'Picture or video inside giant words', aka: ['Big type', 'Typography', 'Text mask', 'Giant words', 'Giant headline', 'Video in text'], fields: [['title', 'area', 'The giant words (press Enter for a new line; two or three short lines are best)', W],
    ['media', 'media', 'Picture or video inside the letters (none = the cover of your service, fills itself)', { wide: true, allowNone: true }], ['solid', 'toggle', 'No picture: plain solid letters'],
    ['ground', 'select', 'Around the letters', { options: [['', "Follows the page's light or dark mode"], ['white', 'White'], ['dark', 'Black']], preview: false }], ['drift', 'toggle', 'The picture moves slowly inside the letters', { when: (o) => !o.solid }],
    ['button', 'button', 'Button (empty label hides it)'], ['left', 'area', 'Words at the bottom, first side (optional)', { when: (o) => !listed(o) }], ['right', 'area', 'Words at the bottom, other side (optional)'],
    ['list', 'toggle', 'Your services as links at the bottom'], ...FROM(8, listed), ['items', 'list', 'Links (for “Ones I add below”)', { itemName: 'link', title: 'title', hideable: true, when: (o) => listed(o) && o.source !== 'tree', fields: [['title', 'text', 'Name', W], ['action', 'action', 'It opens']], blank: () => ({ title: 'New link', action: A() }) }],
    ['height', 'range', 'Tallest the words may be (% of the screen)', { min: 30, max: 90, step: 5, adv: true }], ['poster', 'media', 'Still picture for visitors who asked for less motion (for a video)', { wide: true, allowNone: true, noAuto: true, adv: true, when: (o) => !o.solid }]] },
  tunnel: { label: 'Tunnel of posters', aka: ['Tunnel', 'Corridor', 'Walk through', '3D posters'], fields: [...HEAD, ...FROM(16), CARD(),
    ['enterText', 'text', 'Words on the first button (empty = “Enter”)'], ['colorA', 'color', 'Colour of the posters on one side', { optional: true, adv: true }], ['colorB', 'color', 'Colour of the posters on the other side', { optional: true, adv: true }],
    ['flat', 'toggle', 'Always show the posters flat, without the tunnel', { adv: true }]] },
  glassNav: { label: 'Glass cards over a soft scene', aka: ['Glass', 'Glassmorphism', 'Frosted cards'], fields: [...HEAD, ...FROM(8), CARD(),
    ['media', 'media', 'Picture behind the glass (none = drawn soft shapes)', { wide: true, allowNone: true, noAuto: true }], ['tint', 'select', 'Tint', { options: TINTS, preview: false, when: (o) => !o.media }], ['sphere', 'toggle', 'Glass ball', { when: (o) => !o.media }], ['blur', 'range', 'How frosted the cards are', { min: 0, max: 30, step: 1, adv: true }]] },
};
const list = (limit) => ({ source: 'tree', category: '', limit, mix: false, items: [] }), H = () => ({ eyebrow: '', title: '', text: '' });
export const OPENING_BLANK = {
  infiniteCanvas: () => ({ ...H(), ...list(12), view: 'board', map: true }),
  bigType: () => ({ title: T2('Ideas\nmade real', 'أفكار\nتتحقق'), media: '', solid: false, ground: '', drift: true, button: { label: '', action: A() }, left: '', right: '', list: false, ...list(4), height: 55, poster: '' }),
  tunnel: () => ({ ...H(), ...list(12), enterText: '', colorA: '', colorB: '', flat: false }),
  glassNav: () => ({ ...H(), ...list(4), media: '', tint: '', sphere: true, blur: 14 }),
};
/** Their ready sections (blocks.js TEMPLATES). */
export const OPENING_TEMPLATES = [
  { id: 'canvas-board', group: 'services', type: 'infiniteCanvas', label: 'Open board of projects', hint: 'Your services as pictures of different sizes on a dotted board. Visitors drag it, zoom, or switch to a grid.', make: () => ({}) },
  { id: 'type-fill', group: 'intro', type: 'bigType', label: 'Giant words with a picture inside', hint: 'Two or three very large lines on white. A photo or a silent video shows through the letters, with your services under them.', make: () => ({ ground: 'white', list: true }) },
  { id: 'type-video', group: 'intro', type: 'bigType', label: 'Giant words on black, video inside', hint: 'The same giant words on a black page. Choose a silent video from the Library, or a picture that moves slowly.', make: () => ({ ground: 'dark', title: T2('Watch\nit happen', 'شاهدها\nتتحقق') }) },
  { id: 'tunnel-walk', group: 'services', type: 'tunnel', label: 'Tunnel of posters', hint: 'Visitors press Enter and walk past one lit poster for each service. Phones get a row to swipe.', make: () => ({}) },
  { id: 'glass-cards', group: 'services', type: 'glassNav', label: 'Glass cards over a soft scene', hint: 'Frosted cards that open your services, with a glass ball behind them.', make: () => ({ title: T2('What can we do for you?', 'كيف يمكننا مساعدتك؟') }) },
];

/* ---------- whole pages that start with one of them (New page) ---------- */
const KIT = [['board', 'Open board', 'canvas-board', 'about-statement'], ['words', 'Giant words', 'type-fill', 'about-statement'], ['tunnel', 'Tunnel', 'tunnel-walk', 'steps'], ['glass', 'Glass', 'glass-cards', 'about-statement']];
const WHO = { eyebrow: '', title: T2('Who we are', 'من نحن'), text: T2('[One line about the company]', '[سطر واحد عن الشركة]') };
export const KIT_TEMPLATES = KIT.flatMap(([id, name, open, second]) => [
  { id: id + '-home', label: name + ': Home', kind: 'page', needs: 'any', name: 'Home', ar: 'الرئيسية', say: 'Opens with ' + { board: 'the board', words: 'the giant words', tunnel: 'the tunnel', glass: 'the glass cards' }[id] + ', then about you, your work and contact.', own: [open], parts: [open, second, '@work', '@contact'] },
  { id: id + '-about', label: name + ': About', kind: 'page', needs: 'any', name: 'About us', ar: 'من نحن', say: 'Who you are first, then the same opening for your services.', own: [open], words: WHO, parts: ['@intro', 'about-statement', open, '@contact'] },
  { id: id + '-service', label: name + ': Service', kind: 'page', needs: 'service', name: '', say: 'One service: what is in it, its photos and a way to ask.', parts: [open, 'service-detail', 'gallery-latest', '@contact'] },
]);
