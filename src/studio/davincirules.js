/* ================= DA VINCI · THE FREE MAKER (rules, no AI) =================
   Composes new section designs from parts that go together: where the words stand, how the pictures are grouped, how a
   row of services is built, a picture frame, decorations, a ground colour and an edge. Thousands of outcomes, each one
   passes cleanSpec() (davinci.js). makeDesigns() gives a few that differ from each other and from what is kept already.
   Rows are 28px with a 16px gap, so 44px each. Heights here are the least: davinci.js gives words the room they need.
   Pure: rng can be fixed in tests (tests/davinci.test.ts). */
import { cleanSpec, specSig, tokenWords, JOB_IDS } from './davinci';

const one = (rng, ...l) => l[Math.floor(rng() * l.length) % l.length];
const chance = (rng, p) => rng() < p;
const S = (slot, d, more = {}) => ({ slot, d, ...more });
/** Mirrored: what stood at the start stands at the end. */
const mirror = (boxes) => boxes.map((b) => ({ ...b, d: [14 - b.d[0] - b.d[2], ...b.d.slice(1)] }));
/** The same design with its sides changed: words that began on one line still do. */
function flip(boxes) {
  const T = boxes.find((b) => b.slot === 'title'), words = (b) => ['small', 'title', 'text', 'button', 'button2'].includes(b.slot) && b.align !== 'center', at = T ? 14 - T.d[0] - T.d[2] : 1;
  return boxes.map((b) => { if (!T || !words(b)) return { ...b, d: [14 - b.d[0] - b.d[2], ...b.d.slice(1)] }; const c = Math.min(12, at + b.d[0] - T.d[0]); return { ...b, d: [c, b.d[1], Math.min(b.d[2], 13 - c), b.d[3]] }; });
}

const FRAME_WORDS = { '': 'rounded', square: 'square', pill: 'tall pill', arch: 'arch', circle: 'round', blob: 'soft', leaf: 'leaf' };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/* ---------- groups of pictures: c = first column, 6 columns wide, R rows tall ---------- */
const GROUPS = {
  one: (c, R) => [[c, 1, 6, R]],
  pair: (c, R) => [[c, 1, 3, R - 2], [c + 3, 3, 3, R - 2]],
  overlap: (c, R) => [[c, 1, 5, R - 3], [c + 3, R - 5, 3, 6]],
  steps: (c, R) => [[c, 4, 2, R - 3], [c + 2, 2, 2, R - 3], [c + 4, 1, 2, R - 3]],
  tower: (c, R) => [[c, 1, 4, R], [c + 4, 1, 2, Math.ceil(R / 2)], [c + 4, 1 + Math.ceil(R / 2), 2, Math.floor(R / 2)]],
  window: (c, R) => { const h = Math.floor(R / 2); return [[c, 1, 3, h], [c + 3, 1, 3, h], [c, 1 + h, 3, h], [c + 3, 1 + h, 3, h]]; },
};
const GROUP_WORDS = { one: ['one big picture', 'solo'], pair: ['two pictures out of step', 'pair'], overlap: ['a small picture over a big one', 'overlap'], steps: ['three pictures climbing', 'steps'], tower: ['one tall picture and two small ones', 'tower'], window: ['four pictures like a window', 'window'] };
const FRAMES_FOR = { one: ['', 'arch', 'circle', 'blob', 'leaf', 'square'], pair: ['pill', 'arch', '', 'square', 'leaf'], overlap: ['', 'square', 'leaf', 'circle'], steps: ['pill', 'arch', 'square', ''], tower: ['', 'square', 'leaf'], window: ['', 'square', 'leaf', 'circle'] };
function group(rng, c, R, pics) {
  const fits = Object.keys(GROUPS).filter((k) => GROUPS[k](1, 12).length <= Math.max(1, pics)), rich = fits.filter((k) => k !== 'one');
  const kind = rich.length && chance(rng, 0.8) ? one(rng, ...rich) : 'one', frame = one(rng, ...FRAMES_FOR[kind]), line = chance(rng, 0.2);
  /* a leaf or arch only looks right on every picture; an overlap may mix */
  return { kind, frame, boxes: GROUPS[kind](c, R).map((d, i) => S('pic', d, { i, frame: kind === 'overlap' && i ? one(rng, frame, 'circle', '') : frame, outline: line && !i })) };
}
/** Decorations behind the pictures: at most two, always half hidden by them. */
function decor(rng, c, R, n = 2) {
  const out = [], spots = [[c + 3, 1, 3, Math.ceil(R * 0.55)], [c, Math.ceil(R * 0.5), 3, Math.ceil(R * 0.5)], [c + 1, Math.ceil(R * 0.2), 4, Math.ceil(R * 0.6)]];
  const k = one(rng, 0, 1, 1, 2); for (let i = 0; i < Math.min(k, n); i++) { const sp = spots.splice(Math.floor(rng() * spots.length), 1)[0]; const shape = one(rng, 'circle', 'ring', 'dots', 'blob', 'half', 'round'); out.push(S('shape', sp, { shape, color: one(rng, 'pop', 'pop', 'second', 'soft'), opacity: shape === 'dots' || shape === 'ring' ? 0.7 : one(rng, 0.25, 0.5, 0.9) })); }
  return out;
}

/* ---------- each job ---------- */
/** Words on one side, a group of pictures on the other. */
function beside(rng, have, { size = 'xl' } = {}) {
  const R = one(rng, 12, 13, 14), g = group(rng, 7, R, have.pics), wide = g.kind === 'pair' || g.kind === 'steps' ? 6 : 5, top = one(rng, 2, 3, 4);
  let boxes = [...decor(rng, 7, R), ...g.boxes, S('small', [1, top, wide, 1]), S('title', [1, top + 1, wide, 3], { size, valign: 'start' }), S('text', [1, top + 4, Math.min(5, wide), 2]), S('button', [1, top + 7, 3, 1]), S('button2', [4, top + 7, 3, 1])];
  const other = chance(rng, 0.45); if (other) boxes = flip(boxes);
  return { boxes, name: cap(FRAME_WORDS[g.frame]) + ' ' + GROUP_WORDS[g.kind][1] + (other ? ' first' : ''), say: 'Words beside ' + GROUP_WORDS[g.kind][0] };
}
/** A wide picture with the words on a card over its edge. */
function overPicture(rng, have) {
  const side = one(rng, 'start', 'middle', 'end'), c = side === 'start' ? 1 : side === 'end' ? 6 : 3, w = side === 'middle' ? 8 : 7, R = one(rng, 11, 12, 13), low = R - 3, frame = one(rng, '', 'square', 'leaf'), extra = have.pics > 1 && side !== 'middle' && chance(rng, 0.6);
  const align = side === 'middle' ? 'center' : 'start';
  const boxes = [S('pic', side === 'middle' || !extra ? [1, 1, 12, R] : side === 'start' ? [3, 1, 10, R] : [1, 1, 10, R], { i: 0, frame }), ...(extra ? [S('pic', [side === 'start' ? 9 : 1, low + 1, 4, 6], { i: 1, frame: one(rng, frame, 'circle', '') })] : []),
    S('panel', [c, low - 1, w, 9], { opacity: one(rng, 0.9, 1) }), S('small', [c + 1, low, w - 2, 1], { align }), S('title', [c + 1, low + 1, w - 2, 2], { size: 'l', align }), S('text', [c + 1, low + 3, w - 2, 2], { align }), S('button', [c + 1, low + 5, side === 'middle' ? 3 : 3, 1], { align: side === 'middle' ? 'end' : 'start' }), S('button2', [c + 4, low + 5, side === 'middle' ? 3 : 2, 1])];
  return { boxes, name: extra ? 'Card on two pictures' : side === 'middle' ? 'Card in the middle' : 'Card on the corner', say: 'A card of words over a wide picture' };
}
/** Huge words across the page, pictures standing under them. */
function giant(rng, have) {
  const centre = chance(rng, 0.5), n = Math.min(have.pics, one(rng, 3, 3, 4)), align = centre ? 'center' : 'start', boxes = [];
  if (n < 2) return beside(rng, have);
  boxes.push(S('small', [1, 1, 12, 1], { align }), S('title', [1, 2, 12, 3], { size: 'xl', align }));
  if (centre) boxes.push(S('text', [3, 5, 8, 1], { align }), S('button', [4, 7, 3, 1], { align: 'end' }), S('button2', [7, 7, 3, 1]));
  else boxes.push(S('text', [1, 5, 6, 1]), S('button', [7, 5, 3, 1]), S('button2', [10, 5, 3, 1]));
  const y = centre ? 9 : 8, frame = one(rng, 'pill', 'arch', '', 'square'), wave = one(rng, 'step', 'hill', 'flat'), w = 12 / n;
  if (12 % n) return beside(rng, have);
  for (let i = 0; i < n; i++) { const off = wave === 'flat' ? 0 : wave === 'step' ? i * 1 : (i === 0 || i === n - 1 ? 2 : 0); boxes.push(S('pic', [1 + i * w, y + off, w, n === 4 ? 8 : 9], { i, frame })); }
  if (chance(rng, 0.6)) boxes.push(S('shape', [one(rng, 1, 4, 9), y + 4, 4, 7], { shape: one(rng, 'circle', 'blob', 'dots', 'ring'), color: one(rng, 'pop', 'second'), opacity: 0.6 }));
  return { boxes, name: 'Big words, ' + n + ' ' + FRAME_WORDS[frame] + ' pictures', say: 'Very big words across the page with ' + n + ' pictures under them' };
}
/** The title and a picture share a row; the text stands under them beside a second picture. */
function corners(rng, have) {
  const frame = one(rng, '', 'leaf', 'square', 'arch'), two = have.pics > 1;
  let boxes = [S('small', [1, 1, 7, 1]), S('title', [1, 2, 7, 4], { size: 'xl' }), S('pic', [8, 1, 5, 9], { i: 0, frame }), ...(two ? [S('pic', [1, 8, 4, 7], { i: 1, frame: frame === 'arch' ? '' : frame })] : []),
    S('text', [two ? 5 : 1, 11, two ? 5 : 6, 2]), S('button', [two ? 5 : 1, 13, 3, 1]), S('button2', [two ? 8 : 4, 13, 3, 1]), S('shape', [one(rng, 10, 11), 9, 2, 4], { shape: one(rng, 'circle', 'dots', 'ring', 'sparkle'), color: 'pop', opacity: 0.9 })];
  if (chance(rng, 0.5)) { boxes = mirror(boxes); const at = boxes.find((b) => b.slot === 'text').d[0]; boxes.forEach((b) => { if (b.slot === 'button') b.d = [at, b.d[1], 3, 1]; if (b.slot === 'button2') b.d = [at + 3, b.d[1], two ? 2 : 3, 1]; }); }
  return { boxes, name: cap(FRAME_WORDS[frame]) + ' corners', say: 'Big words and pictures in opposite corners' };
}

/** The heading over a row of services: how it stands, and the first free row under it. */
function heading(rng) {
  const k = one(rng, 'split', 'centre', 'start', 'giant');
  if (k === 'split') return { k, y: 6, boxes: [S('small', [1, 1, 7, 1]), S('title', [1, 2, 7, 2], { size: 'l' }), S('text', [9, 2, 4, 2], { valign: 'end' })] };
  if (k === 'centre') return { k, y: 6, boxes: [S('small', [3, 1, 8, 1], { align: 'center' }), S('title', [2, 2, 10, 2], { size: 'l', align: 'center' }), S('text', [3, 4, 8, 1], { align: 'center' })] };
  if (k === 'giant') return { k, y: 7, boxes: [S('small', [1, 1, 12, 1]), S('title', [1, 2, 12, 3], { size: 'xl' }), S('text', [1, 5, 6, 1])] };
  return { k, y: 6, boxes: [S('small', [1, 1, 8, 1]), S('title', [1, 2, 9, 2], { size: 'l' }), S('text', [1, 4, 7, 1])] };
}
const colsFor = (n) => (n === 4 || n === 7 || n === 8 ? 4 : n === 2 ? 2 : 3);
const ITEMS = {
  /** Pictures with the words under them, every second one lower. */
  stagger(rng, n, y) {
    const k = colsFor(n), w = 12 / k, frame = one(rng, '', 'arch', 'pill', 'leaf', 'square'), low = one(rng, 0, 2, 3), align = frame === 'arch' || frame === 'pill' ? one(rng, 'start', 'center') : 'start', ph = k === 2 ? 9 : one(rng, 6, 7, 8), out = [];
    for (let i = 0; i < n; i++) { const c = 1 + (i % k) * w, r = y + Math.floor(i / k) * (ph + 6) + ((i % k) % 2 ? low : 0); out.push(S('itemPic', [c, r, w, ph], { i, frame }), S('itemTitle', [c, r + ph, w, 1], { i, size: 'm', align }), S('itemText', [c, r + ph + 1, w, 2], { i, align })); }
    return { boxes: out, name: cap(FRAME_WORDS[frame]) + (low ? ' staircase' : ' row'), say: low ? 'Pictures that step up and down with their names under them' : 'Pictures in a row with their names under them' };
  },
  /** Names on a card over the foot of each picture. */
  labels(rng, n, y) {
    const k = colsFor(n), w = 12 / k, frame = one(rng, '', 'square', 'leaf'), chip = one(rng, 'panel', 'pop', 'soft'), out = [], tall = one(rng, 9, 10, 11);
    for (let i = 0; i < n; i++) { const c = 1 + (i % k) * w, r = y + Math.floor(i / k) * (tall + 5), up = i % 2 ? 0 : 2; out.push(S('itemPic', [c, r + up, w, tall - up], { i, frame }), S('itemTitle', [c, r + tall - 1, w - (w > 3 ? 1 : 0), 2], { i, size: 'm', chip }), S('itemText', [c, r + tall + 1, w, 2], { i })); }
    return { boxes: out, name: 'Name tags', say: 'Tall pictures, each with its name on a tag' };
  },
  /** A numbered list with lines between, one service per row. */
  index(rng, n, y) {
    const big = one(rng, 'l', 'm'), out = [], pic = chance(rng, 0.7), end = chance(rng, 0.5);
    for (let i = 0; i < n; i++) { const r = y + i * 5; out.push(S('shape', [1, r, 12, 1], { shape: 'line', color: 'pop', opacity: 0.6 }), S('itemNo', [1, r + 1, 1, 2], { i, size: 'm' }), S('itemTitle', [2, r + 1, pic ? 4 : 5, 2], { i, size: big }), S('itemText', [pic && !end ? 9 : pic ? 6 : 7, r + 1, pic ? 4 : 6, 2], { i })); if (pic) out.push(S('itemPic', [end ? 11 : 7, r + 1, 2, 3], { i, frame: one(rng, '', 'pill', 'circle') === 'circle' ? 'circle' : '' })); }
    return { boxes: out, name: 'Contents page', say: 'A numbered list, like the contents page of a magazine' };
  },
  /** Picture and words change sides on every row. */
  zigzag(rng, n, y) {
    const frame = one(rng, '', 'arch', 'leaf', 'blob', 'circle'), w = one(rng, 5, 6), h = 8, out = [], tight = chance(rng, 0.5) && w === 6;
    for (let i = 0; i < n; i++) { const r = y + i * (tight ? h - 2 : h + 1), left = i % 2 === 0, x = left ? w + 2 : 1, ww = 11 - w; out.push(S('itemPic', [left ? 1 : 13 - w, r, w, h], { i, frame }), S('itemNo', [x, r + (tight ? 2 : 1), ww, 1], { i, size: 'xs' }), S('itemTitle', [x, r + (tight ? 3 : 2), ww, 2], { i, size: 'l' }), S('itemText', [x, r + (tight ? 5 : 4), ww, 1], { i })); }
    return { boxes: out, name: cap(FRAME_WORDS[frame]) + ' zigzag', say: 'Pictures and words that change sides on the way down' };
  },
  /** One service large, the others in a list beside it. */
  lead(rng, n, y) {
    const frame = one(rng, '', 'leaf', 'square'), small = one(rng, '', 'circle', 'square'), h = Math.max(8, (n - 1) * 4 - 1), out = [S('itemPic', [1, y, 6, h], { i: 0, frame }), S('itemTitle', [1, y + h, 6, 2], { i: 0, size: 'l' }), S('itemText', [1, y + h + 2, 6, 1], { i: 0 })];
    for (let i = 1; i < n; i++) { const r = y + (i - 1) * 4; out.push(S('itemPic', [8, r, 2, 3], { i, frame: small }), S('itemTitle', [10, r, 3, 1], { i, size: 'm' }), S('itemText', [10, r + 1, 3, 2], { i })); }
    return { boxes: out, name: 'One first, then the rest', say: 'The first one large, the others in a list beside it' };
  },
  /** Cards with the picture hanging out over the top. */
  popout(rng, n, y) {
    const k = colsFor(n), w = 12 / k, frame = one(rng, 'circle', 'arch', '', 'blob'), align = one(rng, 'center', 'start'), out = [], ph = 6;
    for (let i = 0; i < n; i++) { const c = 1 + (i % k) * w, r = y + Math.floor(i / k) * (ph + 7); out.push(S('card', [c, r + 3, w, ph], { i }), S('itemPic', w > 3 ? [c + 1, r, w - 2, ph] : [c, r, w, ph], { i, frame }), S('itemTitle', [c, r + ph, w, 1], { i, size: 'm', align: 'center' }), S('itemText', [c, r + ph + 1, w, 1], { i, align: 'center' })); }
    void align; return { boxes: out, name: cap(FRAME_WORDS[frame]) + ' pop-outs', say: 'Cards with the picture standing out over the top' };
  },
};
/** Only names and words: when the services have no pictures. */
const PLAIN_ITEMS = {
  index: (rng, n, y) => { const r = ITEMS.index(() => 0.99, n, y); return { ...r, boxes: r.boxes.map((b) => (b.slot === 'itemTitle' ? { ...b, size: one(rng, 'l', 'm') } : b)) }; },
  cards(rng, n, y) {
    const k = colsFor(n), w = 12 / k, out = [], low = one(rng, 0, 1, 2);
    for (let i = 0; i < n; i++) { const c = 1 + (i % k) * w, r = y + Math.floor(i / k) * 8 + ((i % k) % 2 ? low : 0); out.push(S('itemNo', [c, r, w, 2], { i, size: one(rng, 'l', 'xl') === 'xl' ? 'xl' : 'l' }), S('shape', [c, r + 2, w, 1], { shape: 'line', color: 'pop', opacity: 0.9 }), S('itemTitle', [c, r + 3, w, 1], { i, size: 'm' }), S('itemText', [c, r + 4, w, 2], { i })); }
    const size = one(rng, 'l', 'xl'); return { boxes: out.map((b) => (b.slot === 'itemNo' ? { ...b, size } : b)), name: 'Big numbers', say: 'Big numbers with a name and a line under each' };
  },
};
function services(rng, have) {
  const n = Math.max(2, Math.min(8, have.items || 3)), H = heading(rng), pool = have.itemPics === false ? PLAIN_ITEMS : ITEMS;
  const keys = Object.keys(pool).filter((k) => (k !== 'lead' || (n >= 3 && n <= 4)) && (k !== 'zigzag' || n <= 5));
  const I = pool[one(rng, ...keys)](rng, n, H.y);
  return { boxes: [...H.boxes, ...I.boxes], name: I.name + (H.k === 'giant' ? ', big title' : H.k === 'centre' ? ', centred' : ''), say: I.say };
}
/* walls of pictures: [c, r, w, h] each, the title has its own place */
const WALLS = [
  { t: [1, 1, 5, 5], p: [[6, 1, 7, 8], [1, 6, 5, 7], [6, 9, 3, 6], [9, 9, 4, 6], [1, 13, 5, 2]], name: 'Wall with a corner title' },
  { t: [1, 1, 12, 4], p: [[1, 6, 4, 11], [5, 6, 5, 6], [10, 6, 3, 6], [5, 12, 3, 5], [8, 12, 5, 5]], name: 'Tall one and four' },
  { t: [1, 1, 12, 4], p: [[1, 6, 3, 8], [4, 7, 3, 8], [7, 6, 3, 8], [10, 7, 3, 8]], name: 'Four in a wave' },
  { t: [5, 6, 4, 6], p: [[1, 1, 4, 8], [5, 1, 4, 5], [9, 1, 4, 7], [1, 9, 4, 8], [9, 8, 4, 9], [5, 12, 4, 5]], name: 'Title in the middle', mid: true },
  { t: [1, 1, 12, 4], p: [[1, 6, 8, 9], [9, 6, 4, 4], [9, 10, 4, 5]], name: 'One wide, two beside' },
  { t: [8, 1, 5, 5], p: [[1, 1, 4, 7], [5, 1, 3, 7], [1, 8, 3, 7], [4, 8, 4, 7], [8, 6, 5, 9]], name: 'Bricks' },
  { t: [1, 1, 12, 4], p: [[1, 6, 2, 9], [3, 6, 2, 9], [5, 6, 2, 9], [7, 6, 2, 9], [9, 6, 2, 9], [11, 6, 2, 9]], name: 'Six slim windows', slim: true },
];
function pictures(rng, have) {
  const list = WALLS.filter((w) => w.p.length <= Math.max(3, have.pics)), W = one(rng, ...list), frame = W.slim ? one(rng, 'pill', 'arch', 'square') : one(rng, '', '', 'square', 'leaf'), align = W.mid ? 'center' : W.t[2] === 12 ? one(rng, 'start', 'center') : 'start', [c, r, w] = W.t;
  let boxes = [S('small', [c, r, w, 1], { align }), S('title', [c, r + 1, w, 2], { size: 'l', align }), S('text', [w === 12 && align === 'center' ? 3 : c, r + 3, w === 12 ? 8 : w, 1], { align }), ...W.p.map((d, i) => S('pic', d, { i, frame }))];
  if (chance(rng, 0.4) && !W.mid) boxes = flip(boxes);
  return { boxes, name: W.name + (frame ? ', ' + FRAME_WORDS[frame] : ''), say: W.p.length + ' pictures of different sizes with the title among them' };
}
function contact(rng, have) {
  const k = one(rng, 'centre', 'split', ...(have.pics ? ['picture', 'picture'] : []));
  if (k === 'picture') { const o = beside(rng, { ...have, pics: Math.min(have.pics, 3) }, { size: one(rng, 'xl', 'l') }); return { ...o, name: 'Closing, ' + o.name.toLowerCase(), say: o.say + ', with your buttons' }; }
  if (k === 'split') return { boxes: [S('shape', [9, 1, 4, 9], { shape: one(rng, 'circle', 'ring', 'blob', 'half'), color: one(rng, 'pop', 'second'), opacity: one(rng, 0.4, 0.8) }), S('small', [1, 1, 7, 1]), S('title', [1, 2, 8, 4], { size: 'xl' }), S('text', [1, 7, 6, 1]), S('button', [1, 9, 3, 1]), S('button2', [4, 9, 3, 1])], name: 'Big words and a shape', say: 'Very big closing words with your buttons under them' };
  const sh = one(rng, 'circle', 'dots', 'ring', 'blob');
  return { boxes: [S('shape', [1, 6, 2, 5], { shape: sh, color: 'pop', opacity: 0.6 }), S('shape', [11, 1, 2, 5], { shape: one(rng, sh, 'sparkle', 'half'), color: one(rng, 'second', 'pop'), opacity: 0.6 }), S('small', [3, 2, 8, 1], { align: 'center' }), S('title', [3, 3, 8, 3], { size: 'xl', align: 'center' }), S('text', [3, 7, 8, 1], { align: 'center' }), S('button', [4, 9, 3, 1], { align: 'end' }), S('button2', [7, 9, 3, 1])], name: 'Centre stage', say: 'Closing words in the middle between two shapes' };
}
function offer(rng, have) {
  const chip = one(rng, 'pop', 'soft', 'panel'), frame = one(rng, 'circle', 'blob', '', 'leaf'), R = 12;
  if (!have.pics || chance(rng, 0.25)) return { boxes: [S('shape', [1, 1, 12, 10], { shape: 'round', color: 'soft', opacity: 0.18 }), S('small', [5, 2, 4, 2], { align: 'center', chip }), S('title', [2, 5, 10, 3], { size: 'xl', align: 'center' }), S('text', [3, 8, 8, 1], { align: 'center' }), S('button', [5, 10, 4, 1], { align: 'center' })], name: 'Poster', say: 'One loud message on a poster' };
  let boxes = [S('shape', [7, 1, 6, R], { shape: one(rng, 'circle', 'round', 'blob'), color: 'pop', opacity: 0.9 }), S('pic', [8, 2, 4, R - 2], { i: 0, frame }), S('small', [1, 2, 3, 2], { chip }), S('title', [1, 4, 6, 4], { size: 'xl' }), S('text', [1, 8, 5, 1]), S('button', [1, 10, 4, 1])];
  if (chance(rng, 0.5)) boxes = flip(boxes);
  return { boxes, name: cap(FRAME_WORDS[frame]) + ' offer', say: 'A loud message, a small tag and one picture on a coloured shape' };
}
const MAKE = {
  open: (rng, h) => one(rng, beside, beside, overPicture, giant, corners)(rng, h),
  story: (rng, h) => one(rng, (r, x) => beside(r, x, { size: 'l' }), (r, x) => beside(r, x, { size: 'l' }), overPicture)(rng, h),
  services, pictures, contact, offer,
};
const GROUNDS = { open: ['', '', 'deep', 'paper', 'tint', 'soft'], services: ['', '', 'paper', 'tint', 'deep', 'panel'], story: ['', 'paper', 'tint', 'soft', 'deep'], pictures: ['', 'deep', 'paper', 'panel'], contact: ['deep', 'pop', 'second', 'panel', 'soft'], offer: ['pop', 'deep', 'soft', 'second', 'paper'] };

/** One new design for a job. have: { pics, items, itemPics } = what there is to show. */
export function makeSpec(job, have = {}, rng = Math.random) {
  const J = JOB_IDS.includes(job) ? job : 'open', h = { pics: 5, items: 3, itemPics: true, ...have };
  if ((J === 'open' || J === 'story') && !h.pics) h.pics = 1; // the main picture's place stays, to be filled in the studio
  const o = MAKE[J](rng, h), ground = one(rng, ...GROUNDS[J]), edge = ground && chance(rng, 0.4) ? one(rng, 'wave', 'curve', 'slant', 'zigzag', 'curveIn') : 'none';
  const spec = cleanSpec({ job: J, ground, edge, anim: one(rng, '', 'rise', 'fade', 'scale', 'blur', 'wipe'), rowH: 28, gap: one(rng, 16, 16, 20, 24), boxes: o.boxes }, J);
  return spec ? { name: o.name, say: o.say + ', on ' + tokenWords(ground) + '.', by: 'rules', spec } : null;
}
/** What the material offers a design. */
export const haveOf = (M) => ({ pics: (M.media || []).length, items: (M.items || []).length, itemPics: (M.items || []).some((x) => x.media) });
/**
 * n new designs, unlike each other and unlike the ones in `seen` (specSig). Different names first, so three are three ideas.
 * @param {string} job @param {any} have @param {{ n?: number, rng?: () => number, seen?: Set<string>, ok?: (d: any) => boolean }} [o]
 */
export function makeDesigns(job, have, { n = 3, rng = Math.random, seen = new Set(), ok = () => true } = {}) {
  const out = [], names = new Set();
  for (let t = 0; t < 160 && out.length < n; t++) {
    const d = makeSpec(job, have, rng); if (!d) continue;
    const sig = specSig(d.spec); if (seen.has(sig) || !ok(d)) continue;
    const kind = d.name.split(',')[0]; if (names.has(kind) && t < 110) continue;
    names.add(kind); seen.add(sig); out.push(d);
  }
  return out;
}
