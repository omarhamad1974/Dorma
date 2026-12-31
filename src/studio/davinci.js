/* ================= DA VINCI · NEW SECTIONS AND PAGE STYLES (rules) =================
   Design → Da Vinci makes section designs and page styles the studio did not have, and keeps the ones you like in
   the templates library (`cfg.davinci = { sections: [], styles: [] }`).
   A saved design is a SPEC: where each part stands and how it looks, never the words. The words and pictures are poured
   in when it is shown or used, so one design fits any service, page or section.

   A section spec: { ground, edge, anim, rowH, gap, boxes: [{ slot, i, d: [c,r,w,h], … }] }
     slot   words: small, title, text, itemNo, itemTitle, itemText · pictures: pic, itemPic · buttons: button, button2
            shapes: shape (decoration), panel (a card behind words), card (a card behind item i)
     i      which item (itemX, card) or which picture (pic: 0 is the main one)
     d      place on computers: column, row, width, height on 12 columns
     colour names (ground, shape colours) are roles of the site's own colours (TOKENS), never fixed colours.
   pour() turns a spec into an ordinary Free layout section (freelayout.js), so every part can be edited by hand after.
   It gives every line of words the room it needs in English and in Arabic, keeps words off pictures unless they stand on
   a card, and lays out tablets and phones itself.
   The designs come from davincirules.js (free, no AI) or from the AI (ai-write action "davinci"); both go through
   cleanSpec() here, so a bad answer can never reach a page.
   Pure: no DOM. Tested in tests/davinci.test.ts. */
import { FRAME_IDS, SHAPE_IDS, clampPlace } from './freelayout';
import { hexOk, contrast, mix } from './palettes';
import { setSectionColour } from './quickbg';
import { siteContacts } from './contact';
import { quoteButton } from './needs';
import { rulePool } from './smartfill';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const copy = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const T2 = (en, ar) => ({ en, ar });
const both = (v) => (isObj(v) ? [String(v.en || ''), String(v.ar || '')] : [String(v ?? ''), String(v ?? '')]);
export const filled = (v) => both(v).some((s) => s.trim() !== '');
const linkOn = (a) => isObj(a) && !!a.type && a.type !== 'none';
const clamp = (v, a, b, d) => { const n = +v; return v === '' || v == null || isNaN(n) ? d : Math.max(a, Math.min(b, n)); };
const one = (v, list, d) => (list.includes(v) ? v : d);

/** What a section is for. */
export const JOBS = [
  ['open', 'An opening', 'The first thing on a page: big words and pictures.'],
  ['services', 'Services or cards', 'Several things side by side, each with its name.'],
  ['story', 'Words and a picture', 'One idea told with a few lines.'],
  ['pictures', 'Pictures', 'A wall of your work.'],
  ['contact', 'Get in touch', 'The closing words with your buttons.'],
  ['offer', 'An offer', 'One loud message with one button.'],
];
export const JOB_IDS = JOBS.map((j) => j[0]);
export const jobLabel = (id) => (JOBS.find((j) => j[0] === id) || ['', 'Section'])[1];

/* ---------- colours by role ---------- */
/** Colour roles a design may use. '' = as the site's sections are. */
export const TOKENS = ['', 'paper', 'tint', 'deep', 'panel', 'pop', 'soft', 'second'];
const TOKEN_WORDS = { '': 'the site’s own background', paper: 'white', tint: 'a light tint', deep: 'your dark colour', panel: 'your second dark colour', pop: 'your pop colour', soft: 'a soft pop tint', second: 'your title colour' };
export const tokenWords = (t) => TOKEN_WORDS[t] || TOKEN_WORDS[''];
const pick = (...l) => l.find((c) => hexOk(c));
/** The site's own colour for each role. */
export function siteColours(theme) {
  const T = theme || {}, L = isObj(T.light) ? T.light : {};
  const paper = pick(L.ink, '#ffffff'), deep = pick(T.ink, T.bg, '#0b1630'), pop = pick(T.accent, L.accent, '#ffcb08');
  return { paper, tint: pick(L.panel, '#f2f5f9'), deep, panel: pick(T.panel, mix(deep, '#ffffff', 0.1)), pop, soft: mix(paper, pop, 0.22), second: pick(L.heading, L.accent, '#0072bc') };
}
/** A shape's colour that can be seen on this ground: the one asked for, else the next that stands out. */
export function shapeColour(C, token, ground) {
  const bg = C[ground]; if (!bg) return token && C[token] ? C[token] : '';
  return [token, 'pop', 'second', 'soft', 'panel', 'paper'].map((t) => C[t]).find((c) => c && contrast(c, bg) >= 1.25) || C.pop;
}

/* ---------- a spec with every key valid ---------- */
const WORD_SLOTS = ['small', 'title', 'text', 'itemNo', 'itemTitle', 'itemText'], PIC_SLOTS = ['pic', 'itemPic'], BTN_SLOTS = ['button', 'button2'], SHAPE_SLOTS = ['shape', 'panel', 'card'];
export const SLOTS = [...WORD_SLOTS, ...PIC_SLOTS, ...BTN_SLOTS, ...SHAPE_SLOTS];
const ITEM_SLOTS = new Set(['itemNo', 'itemTitle', 'itemText', 'itemPic', 'card']);
const SIZE = { small: ['xs', 's'], title: ['l', 'xl', 'm'], text: ['s', 'm'], itemNo: ['m', 'l', 'xl', 'xs'], itemTitle: ['m', 'l', 's'], itemText: ['s'] };
const SIDES = ['start', 'center', 'end'], CHIP_IDS = ['', 'panel', 'pop', 'soft'];
export const ANIMS = ['', 'rise', 'fade', 'scale', 'blur', 'wipe', 'slideLeft', 'stagger'];
export const EDGES = ['none', 'wave', 'curve', 'curveIn', 'slant', 'zigzag', 'torn'];
export const MOST_BOXES = 44, MOST_ITEMS = 8;
const isWords = (b) => WORD_SLOTS.includes(b.slot), isPic = (b) => PIC_SLOTS.includes(b.slot), isBtn = (b) => BTN_SLOTS.includes(b.slot), isItem = (b) => ITEM_SLOTS.has(b.slot);

const hits = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
const inside = (a, b) => a[0] >= b[0] && a[1] >= b[1] && a[0] + a[2] <= b[0] + b[2] && a[1] + a[3] <= b[1] + b[3];

/** One box with known values only, or null. */
function cleanBox(o) {
  if (!isObj(o) || !SLOTS.includes(o.slot) || !Array.isArray(o.d)) return null;
  const p = clampPlace({ c: o.d[0], r: o.d[1], w: o.d[2], h: o.d[3] }, 12), b = { slot: o.slot, d: [p.c, p.r, p.w, p.h] };
  if (isItem(b) || b.slot === 'pic') b.i = Math.round(clamp(o.i, 0, 11, 0));
  if (isWords(b)) { b.size = one(o.size, SIZE[b.slot], SIZE[b.slot][0]); b.align = one(o.align, SIDES, 'start'); b.valign = one(o.valign, SIDES, 'start'); const chip = one(o.chip, CHIP_IDS, ''); if (chip) b.chip = chip; }
  if (isBtn(b)) b.align = one(o.align, SIDES, 'start');
  if (isPic(b)) { const f = one(o.frame, FRAME_IDS, ''); if (f) b.frame = f; if (o.outline === true) b.outline = true; if (b.slot === 'pic' && b.i > 0 && o.decor === true) b.decor = true; }
  if (b.slot === 'shape') { if (o.keep === true) b.keep = true; b.shape = one(o.shape, SHAPE_IDS, 'circle'); b.color = one(o.color, TOKENS, 'pop'); b.opacity = clamp(o.opacity, 0.05, 1, 0.5); }
  if (b.slot === 'panel' || b.slot === 'card') b.opacity = clamp(o.opacity, 0.5, 1, 0.94);
  return b;
}
/** Moves words and buttons that share a place apart: the lower one goes down, and everything under it too. */
function apart(boxes) {
  const free = () => boxes.filter((b) => isWords(b) || isBtn(b)).sort((a, b) => a.d[1] - b.d[1] || a.d[0] - b.d[0]);
  for (let guard = 0; guard < 60; guard++) {
    const l = free(); let pair = null;
    for (let x = 0; x < l.length && !pair; x++) for (let y = x + 1; y < l.length && !pair; y++) if (hits(l[x].d, l[y].d)) pair = [l[x], l[y]];
    if (!pair) break;
    const [up, low] = pair, by = up.d[1] + up.d[3] - low.d[1]; pushDown(boxes, low.d[1], by, (b) => b !== up && !covers(b, up)); if (hits(up.d, low.d)) low.d[1] = up.d[1] + up.d[3];
  }
  return boxes;
}
/**
 * A design with known values only and its faults put right: no words over words, words over a picture stand on a card,
 * one title, items numbered from 0. Returns null when it is not a design at all (no title or name to show, or nothing else).
 * @param {any} o @param {string} [job]
 */
export function cleanSpec(o, job = '') {
  if (!isObj(o) || !Array.isArray(o.boxes)) return null;
  const J = one(job || o.job, JOB_IDS, 'story'), seen = new Set();
  let boxes = o.boxes.slice(0, MOST_BOXES).map(cleanBox).filter((b) => {
    if (!b) return false; if (b.slot === 'shape') return true;
    const k = b.slot + ':' + (b.i ?? ''); if (seen.has(k)) return false; seen.add(k); return true; });
  /* items without a name are no items; the rest are numbered 0, 1, 2… */
  const ids = [...new Set(boxes.filter((b) => b.slot === 'itemTitle').map((b) => b.i))].sort((a, b) => a - b).slice(0, MOST_ITEMS);
  boxes = boxes.filter((b) => !isItem(b) || ids.includes(b.i)); boxes.forEach((b) => { if (isItem(b)) b.i = ids.indexOf(b.i); });
  const pics = boxes.filter((b) => b.slot === 'pic').sort((a, b) => a.i - b.i); pics.forEach((b, n) => { b.i = n; if (!n) delete b.decor; });
  if (!boxes.some((b) => b.slot === 'title') || boxes.filter((b) => b.slot !== 'shape' && b.slot !== 'panel').length < 2) return null;
  if (J === 'services' && ids.length < 2) return null;
  if (J === 'pictures' && pics.length < 3) return null;
  /* decorations and cards lie under everything, pictures above them, words and buttons on top */
  const layer = (b) => (b.slot === 'shape' ? 0 : b.slot === 'card' ? 1 : isPic(b) ? 2 : b.slot === 'panel' ? 3 : 4);
  boxes = boxes.map((b, n) => ({ b, n })).sort((x, y) => layer(x.b) - layer(y.b) || x.n - y.n).map((x) => x.b);
  /* words and buttons never on top of each other: the lower one moves down, and everything under it too */
  /* a bare button never lies on a picture: it goes under it */
  boxes.forEach((b) => { if (!isBtn(b) || boxes.some((x) => x.slot === 'panel' && inside(b.d, x.d))) return; for (let k = 0; k < 4; k++) { const p = boxes.find((x) => isPic(x) && hits(b.d, x.d)); if (!p) break; b.d[1] = p.d[1] + p.d[3]; } });
  apart(boxes);
  /* words that touch a picture need a card under them */
  boxes.forEach((b) => { if (!isWords(b) || b.chip) return;
    const under = boxes.filter((x) => isPic(x) && hits(b.d, x.d)); if (!under.length) return;
    if (!boxes.some((x) => x.slot === 'panel' && inside(b.d, x.d))) b.chip = 'panel'; });
  /* a shape behind bare words stays faint, so the words can be read */
  boxes.forEach((b) => { if (b.slot === 'shape' && b.shape !== 'line' && boxes.some((x) => isWords(x) && !x.chip && hits(x.d, b.d) && !boxes.some((y) => (y.slot === 'panel' || y.slot === 'card') && inside(x.d, y.d)))) b.opacity = Math.min(b.opacity, 0.18); });
  const spec = { job: J, ground: one(o.ground, TOKENS, ''), rowH: Math.round(clamp(o.rowH, 20, 48, 28)), gap: Math.round(clamp(o.gap, 8, 32, 16)), boxes };
  const anim = one(o.anim, ANIMS, ''), edge = one(o.edge, EDGES, 'none');
  if (anim) spec.anim = anim; if (edge !== 'none') spec.edge = edge;
  const words = cleanWords(o.words); if (words) spec.words = words;
  return spec;
}
/** Words a design brings itself (davincishelf.js): a closing says its own thing, not the name of the service. small: '@title' = that name. */
function cleanWords(o) {
  if (!isObj(o)) return null; const out = {};
  ['small', 'title', 'text'].forEach((k) => { if (o[k] === '@title') out[k] = o[k]; else if (isObj(o[k]) && filled(o[k])) out[k] = { en: String(o[k].en || '').slice(0, 200), ar: String(o[k].ar || '').slice(0, 200) }; });
  if (o.close === true) out.close = true; return Object.keys(out).length ? out : null;
}
const covers = (b, words) => !isWords(b) && !isBtn(b) && b.d[1] <= words.d[1] && b.d[1] + b.d[3] >= words.d[1] + words.d[3];
/** Everything starting at row r or below moves down; what stands across that row grows. */
function pushDown(boxes, r, by, ok = () => true) {
  boxes.forEach((b) => { if (!ok(b)) return; if (b.d[1] >= r) b.d[1] += by; else if (b.d[1] + b.d[3] > r && !isWords(b) && !isBtn(b)) b.d[3] += by; });
}
/** Two designs with the same places and shapes are the same design. */
export const specSig = (s) => JSON.stringify([s.job, s.boxes.map((b) => [b.slot, b.i, b.d, b.frame, b.shape])]);
/** The signature in a few letters, kept on a section made from the design. */
export function specKey(s) { let n = 5381; const t = specSig(s); for (let k = 0; k < t.length; k++) n = ((n * 33) ^ t.charCodeAt(k)) >>> 0; return n.toString(36); }
/** How many items and pictures of its own a design is drawn for. */
export const specItems = (s) => s.boxes.filter((b) => b.slot === 'itemTitle').length;
export const specPics = (s) => s.boxes.filter((b) => b.slot === 'pic').length;

/* ---------- the room words need ---------- */
const REM = 16;
/** Title and text sizes in px at a screen width, as freelayout.css draws them. */
const PX = { xl: (w) => Math.min(5.6 * REM, Math.max(2.2 * REM, w * 0.06)), l: (w) => Math.min(3.2 * REM, Math.max(1.7 * REM, w * 0.036)), m: (w) => Math.min(1.7 * REM, Math.max(1.2 * REM, w * 0.02)), s: () => 17.9, xs: () => 11.6 };
const LINE = { xl: 1.02, l: 1.1, m: 1.1, s: 1.56, xs: 1.5 };
const EM = { xl: [0.63, 0.56], l: [0.62, 0.56], m: [0.61, 0.56], s: [0.55, 0.5], xs: [0.78, 0.62] }; // average letter width, English and Arabic
function linesOf(text, width, px, em) {
  let lines = 0;
  String(text).split('\n').forEach((par) => { let at = 0; lines++; par.split(/\s+/).filter(Boolean).forEach((w) => { const l = w.length * px * em; if (at && at + px * em + l > width) { lines++; at = l; } else at += (at ? px * em : 0) + l; }); });
  return lines;
}
const longest = (text) => Math.max(0, ...String(text).split(/\s+/).map((w) => w.length));
/* the narrowest computer and tablet screens and the widest, so the words fit on all of them */
const SCREENS = { desk: { cols: 12, at: [[1100, 1004], [1440, 1224]] }, tab: { cols: 6, at: [[768, 672], [1099, 1003]] } };
const widthOf = (screen, w, inner, gap, chip) => ((inner - gap * (SCREENS[screen].cols - 1)) / SCREENS[screen].cols) * w + gap * (w - 1) - (chip ? 44 : 0);
/** The size words can have in this width: big titles step down when a word would not fit or the title would run too long. */
export function sizeFor(text, size, w, { gap = 16, chip = false, screen = 'desk' } = {}) {
  const steps = ['xl', 'l', 'm'], from = steps.indexOf(size); if (from < 0) return size;
  for (let k = from; k < steps.length - 1; k++) {
    const s = steps[k];
    const ok = SCREENS[screen].at.every(([vw, inner]) => both(text).every((t, n) => { const px = PX[s](vw), W = widthOf(screen, w, inner, gap, chip); return longest(t) * px * EM[s][n] <= W && linesOf(t, W, px, EM[s][n]) <= (s === 'xl' ? 3 : 4); }));
    if (ok) return s;
  }
  return 'm';
}
/** Rows a text needs on a screen, for the longer of its two languages. */
export function rowsFor(text, size, w, { gap = 16, rowH = 28, chip = false, pad = false, screen = 'desk' } = {}) {
  const need = SCREENS[screen].at.map(([vw, inner]) => Math.max(...both(text).map((t, n) => linesOf(t, widthOf(screen, w, inner, gap, chip || pad), PX[size](vw), EM[size][n])) ) * PX[size](vw) * LINE[size] + (chip ? 32 : 0));
  return Math.max(1, Math.ceil((Math.max(...need) + gap - 2) / (rowH + gap)));
}

/* ---------- the words and pictures ---------- */
/** The quote button of the site, else its WhatsApp or phone. */
export function closingButtons(cfg) {
  const out = [], q = quoteButton(cfg, []); if (q) out.push(copy({ label: q.label, action: q.action }));
  const c = siteContacts(cfg);
  if (c.whatsapp) out.push({ label: T2('WhatsApp us', 'راسلنا عبر واتساب'), action: { type: 'whatsapp', target: '' } });
  if (c.phone) out.push({ label: T2('Call us', 'اتصل بنا'), action: { type: 'call', target: '' } });
  return out;
}
const btnOk = (b) => isObj(b) && filled(b.label);
/** gather()'s material (surprise.js) made ready for a job: pictures to use and buttons that go somewhere. */
export function material(cfg, M, job) {
  const media = [...new Set([...(M.media || []), ...(M.items || []).map((x) => x.media)].filter((m) => typeof m === 'string' && m))];
  /* sample words have no pictures of their own: the site's own pictures stand in, those marked For the website first */
  if (!media.length && M.from !== 'category' && !M.own) { const all = rulePool(cfg, { cats: M.catId ? [M.catId] : [] }); media.push(...[...all.filter((m) => m && m.forSite), ...all.filter((m) => m && !m.forSite)].slice(0, 12).map((m) => m.id)); }
  const close = closingButtons(cfg), quoteDead = isObj(M.button) && M.button.action && M.button.action.type === 'modal' && !(cfg.modals || []).some((m) => m && m.id === M.button.action.target);
  const own = btnOk(M.button) && !quoteDead ? M.button : null;
  const buttons = M.own ? [M.button, M.button2].filter(btnOk) : job === 'services' || job === 'pictures' || job === 'story' ? [own].filter(Boolean) : [own, ...close].filter(Boolean).slice(0, 2);
  return { eyebrow: M.eyebrow, title: M.title, text: M.text, media, items: (M.items || []).slice(0, MOST_ITEMS).map((x) => ({ title: x.title, text: x.text, media: x.media || '', action: x.action || null })), buttons };
}

/** Item groups made to fit: fewer are left out, more repeat the first ones further down. */
function fitItems(boxes, have) {
  const n = boxes.filter((b) => b.slot === 'itemTitle').length; if (!n || n === have) return boxes;
  if (have < n) return boxes.filter((b) => !isItem(b) || b.i < have);
  const mine = boxes.filter(isItem), top = Math.min(...mine.map((b) => b.d[1])), end = Math.max(...mine.map((b) => b.d[1] + b.d[3])), H = end - top, turns = Math.ceil(have / n) - 1;
  const out = boxes.map(copy); out.forEach((b) => { if (!isItem(b) && b.d[1] >= end) b.d[1] += H * turns; });
  const add = []; for (let k = n; k < have; k++) mine.filter((b) => b.i === k % n).forEach((b) => { const x = copy(b); x.i = k; x.d[1] += H * Math.floor(k / n); add.push(x); });
  const at = out.findIndex((b) => isWords(b) || isBtn(b)); out.splice(at < 0 ? out.length : at, 0, ...add.filter((b) => !isWords(b))); out.push(...add.filter(isWords));
  return out;
}
/** Rows with nothing in them go. */
function closeGaps(boxes) {
  const last = Math.max(0, ...boxes.map((b) => b.d[1] + b.d[3] - 1));
  for (let r = last; r >= 1; r--) {
    if (boxes.some((b) => (b.slot !== 'shape' || b.keep) && b.d[1] <= r && b.d[1] + b.d[3] > r)) continue;
    boxes.forEach((b) => { if (b.d[1] > r) b.d[1]--; else if (b.d[1] + b.d[3] > r && b.d[3] > 1) b.d[3]--; });
  }
  return boxes;
}
/** Gives every text the rows it needs on a screen; what is below moves down, pictures and cards beside it grow. */
function giveRoom(boxes, textOf, screen, o) {
  const words = boxes.filter((b) => isWords(b) || isBtn(b)), need = new Map(words.map((b) => [b, isBtn(b) ? Math.max(1, Math.ceil((52 + o.gap) / (o.rowH + o.gap))) : rowsFor(textOf(b), b.size, b.d[2], { ...o, chip: !!b.chip, pad: !!b.pad, screen })]));
  /* line by line: texts that end on the same row share one push, so three names side by side don't move the rest three times */
  const waiting = new Set(words);
  while (waiting.size) {
    const end = Math.min(...[...waiting].map((b) => b.d[1] + b.d[3])), row = [...waiting].filter((b) => b.d[1] + b.d[3] === end), by = Math.max(0, ...row.map((b) => need.get(b) - b.d[3]));
    row.forEach((b) => waiting.delete(b));
    if (!by) continue;
    boxes.forEach((x) => { if (row.includes(x)) return; if (x.d[1] >= end) x.d[1] += by; else if (x.d[1] + x.d[3] > end ? !isWords(x) && !isBtn(x) : row.some((b) => need.get(b) > b.d[3] && covers(x, b))) x.d[3] += by; });
    row.forEach((b) => { b.d[3] = Math.max(b.d[3], need.get(b)); });
  }
  /* a text follows its own name closely, also when the names beside it needed more lines */
  boxes.forEach((t) => { if (t.slot !== 'itemText') return; const n = boxes.find((b) => b.slot === 'itemTitle' && b.i === t.i && b.d[0] === t.d[0]), at = n ? n.d[1] + n.d[3] : 0; if (n && t.d[1] > at + 1) t.d[1] = at; });
  return boxes;
}

/** Tablets, 6 columns: what is beside the items goes above them, items two in a row (or one when they are wide). */
function tabletBoxes(boxes) {
  const T = boxes.map(copy), items = T.filter(isItem), half = (d) => { const c = Math.floor((d[0] - 1) / 2) + 1, e = Math.max(c, Math.ceil((d[0] + d[2] - 1) / 2)); return [c, d[1], e - c + 1, d[3]]; };
  if (!items.length) {
    /* words narrower than half a tablet stack above the pictures */
    const narrow = T.some((b) => (b.slot === 'title' || b.slot === 'text') && b.d[2] < 6 && T.some((x) => isPic(x) && x.d[1] < b.d[1] + b.d[3] && b.d[1] < x.d[1] + x.d[3] && !hits(x.d, b.d)));
    /* half columns can push words onto a picture they stood beside: then they stack too */
    const H = T.map((b) => ({ b, d: half(b.d) })), onto = H.some((x) => isWords(x.b) && H.some((y) => isPic(y.b) && hits(x.d, y.d) && !hits(x.b.d, y.b.d)));
    if (!narrow && !onto) { H.forEach((x) => { x.b.d = x.d; }); return T; }
    return stack(T, 6);
  }
  const top = Math.min(...items.map((b) => b.d[1])), end = Math.max(...items.map((b) => b.d[1] + b.d[3]));
  const rest = T.filter((b) => !isItem(b)), above = rest.filter((b) => b.d[1] < top || (b.d[1] < end && b.slot !== 'button')), below = rest.filter((b) => !above.includes(b));
  const side = above.some((b) => isWords(b) && b.d[1] + b.d[3] > top);
  let r = 1;
  if (side || above.some((b) => isPic(b))) { stack(above, 6); r = 1 + Math.max(0, ...above.filter((b) => b.d).map((b) => b.d[1] + b.d[3] - 1)); }
  else { above.forEach((b) => { b.d = half(b.d); }); const flat = above.filter((b) => b.slot !== 'shape'); r = 1 + Math.max(0, ...flat.map((b) => b.d[1] + b.d[3] - 1)); above.filter((b) => b.slot === 'shape').forEach((b) => { b.d[3] = Math.min(b.d[3], Math.max(1, r - b.d[1])); }); }
  const ids = [...new Set(items.map((b) => b.i))].sort((a, b) => a - b), box = (i) => { const l = items.filter((b) => b.i === i), c = Math.min(...l.map((b) => b.d[0])), y = Math.min(...l.map((b) => b.d[1])); return { l, c, y, w: Math.max(...l.map((b) => b.d[0] + b.d[2])) - c, h: Math.max(...l.map((b) => b.d[1] + b.d[3])) - y }; };
  const wide = box(ids[0]).w > 6 && ids.every((i) => box(i).w > 6), cols = wide ? 6 : 3; let row = r + 1, tall = 0;
  ids.forEach((i, n) => {
    const g = box(i), lone = !wide && n === ids.length - 1 && n % 2 === 0, W = lone ? 6 : cols, at = wide || n % 2 === 0 ? 1 : 4;
    g.l.forEach((b) => { const x = Math.round(((b.d[0] - g.c) / g.w) * W), w = Math.max(1, Math.round((b.d[2] / g.w) * W)); b.d = [at + Math.min(x, W - 1), row + b.d[1] - g.y, Math.min(w, W - Math.min(x, W - 1)), b.d[3]]; });
    tall = Math.max(tall, g.h); if (wide || n % 2 === 1 || lone) { row += tall + 1; tall = 0; }
  });
  if (below.length) { const y = Math.min(...below.map((b) => b.d[1])); below.forEach((b) => { b.d = half(b.d); b.d[1] = row + b.d[1] - y; }); }
  return T;
}
const ORDER = { small: 0, title: 1, text: 2, button: 3, button2: 4, pic: 5 };
/** One under the other: words, buttons, then the pictures (the main one large, the rest in pairs). Decorations go. */
function stack(list, cols, at = 1) {
  let r = at, half = 0; const tab = cols === 6;
  const seq = list.filter((b) => ORDER[b.slot] !== undefined).sort((a, b) => ORDER[a.slot] - ORDER[b.slot] || (a.i || 0) - (b.i || 0)), rest = seq.filter((b) => b.slot === 'pic' && b.i > 0).length;
  /* a picture that stands above the title on computers stays above it */
  const title = list.find((b) => b.slot === 'title'), main = list.find((b) => b.slot === 'pic' && !b.i); if (title && main && main.d[1] + main.d[3] <= title.d[1]) { seq.splice(seq.indexOf(main), 1); seq.unshift(main); }
  seq.forEach((b) => {
    if (b.slot === 'pic') {
      const big = !b.i || (rest % 2 === 1 && b.i === rest), h = big ? (tab ? 9 : 6) : tab ? 6 : 4;
      if (big) { r += half ? h : 0; half = 0; b.d = [1, r, cols, h]; r += h; } else if (!half) { b.d = [1, r, cols / 2, h]; half = h; } else { b.d = [cols / 2 + 1, r, cols / 2, h]; r += h; half = 0; }
      return;
    }
    if (b.slot === 'button2' && seq.some((x) => x.slot === 'button') && tab) { b.d = [4, r - 1, 3, 1]; return; }
    b.d = b.slot === 'button' && tab ? [1, r, 3, 1] : [1, r, cols, 1]; r++;
  });
  list.forEach((b) => { if (ORDER[b.slot] === undefined) b.d = null; });
  return list;
}
/** Phones, 4 columns: words, buttons, pictures, then item after item; a closing button stays at the end. */
function phoneBoxes(boxes) {
  const P = boxes.map(copy), items = P.filter(isItem); if (!items.length) { stack(P, 4); const sign = P.find((b) => b.slot === 'shape' && b.keep && b.shape !== 'line'); if (sign) { P.forEach((b) => { if (b.d) b.d[1] += 3; }); sign.d = [2, 1, 2, 3]; } return P; } // a drawing the design is about (keep) stands on top
  const end = Math.max(...items.map((b) => b.d[1] + b.d[3])), late = P.filter((b) => isBtn(b) && b.d[1] >= end - 1), early = P.filter((b) => !isItem(b) && !late.includes(b));
  stack(early, 4); let r = 1 + Math.max(0, ...early.filter((b) => b.d).map((b) => b.d[1] + b.d[3] - 1));
  const K = { itemPic: 0, itemNo: 1, itemTitle: 2, itemText: 3 };
  [...new Set(items.map((b) => b.i))].sort((a, b) => a - b).forEach((i) => items.filter((b) => b.i === i).sort((a, b) => (K[a.slot] ?? 9) - (K[b.slot] ?? 9)).forEach((b) => { if (b.slot === 'card') { b.d = null; return; } const h = b.slot === 'itemPic' ? (b.frame === 'pill' || b.frame === 'arch' ? 7 : 5) : 1; b.d = [1, r, 4, h]; r += h; }));
  late.forEach((b) => { b.d = [1, r++, 4, 1]; });
  return P;
}
const place = (d) => ({ c: d[0], r: d[1], w: d[2], h: d[3] });

/**
 * A design filled with words and pictures: an ordinary Free layout section.
 * @param {any} cfg @param {any} spec cleanSpec()'s answer @param {any} M gather()'s material, or contentOf a section with own:true
 * @param {{ uid?: (p: string) => string, id?: string, name?: string }} [o]
 */
export function pour(cfg, spec, M, { uid = (p) => p + '-' + Math.random().toString(36).slice(2, 8), id = '', name = '' } = {}) {
  const S = copy(spec), D = material(cfg, M, S.job), C = siteColours(cfg && cfg.theme), o = { gap: S.gap, rowH: S.rowH };
  /* the design's own words, unless these words are the editor's already */
  if (S.words && !M.own) { const w = S.words, name = D.title, say = (k, was) => (w[k] === '@title' ? name : w[k] || was); D.eyebrow = say('small', D.eyebrow); D.text = say('text', D.text); D.title = say('title', D.title); if (w.close) { const l = closingButtons(cfg).slice(0, 2); if (l.length) D.buttons = l; } }
  let boxes = fitItems(S.boxes, D.items.length);
  /* only what there is something for: no empty words, buttons or picture boxes (the main picture stays, so it can be chosen) */
  const wantPics = boxes.filter((b) => b.slot === 'pic').length, itemPics = boxes.some((b) => b.slot === 'itemPic');
  const used = new Set(itemPics ? D.items.map((x) => x.media).filter(Boolean) : []), spare = D.media.filter((m) => !used.has(m)), pics = (spare.length >= Math.min(1, wantPics) ? spare : D.media).slice(0, wantPics);
  const textOf = (b) => (b.slot === 'small' ? D.eyebrow : b.slot === 'title' ? D.title : b.slot === 'text' ? D.text : b.slot === 'itemNo' ? String(b.i + 1).padStart(2, '0') : b.slot === 'itemTitle' ? D.items[b.i].title : b.slot === 'itemText' ? D.items[b.i].text : '');
  const anyPic = D.items.some((x) => x.media);
  boxes = boxes.filter((b) => (isWords(b) ? filled(textOf(b)) : b.slot === 'button' ? !!D.buttons[0] : b.slot === 'button2' ? !!D.buttons[1] : b.slot === 'pic' ? b.i < pics.length || (!b.i && !M.own) : b.slot === 'itemPic' ? anyPic : true));
  closeGaps(boxes);
  const TAB = tabletBoxes(boxes), PHONE = phoneBoxes(boxes), shownTab = apart(TAB.filter((b) => b.d));
  /* words as wide as the card behind them keep a margin inside it */
  boxes.forEach((b, n) => { if (isWords(b) && !b.chip && boxes.some((x) => (x.slot === 'card' || x.slot === 'panel') && inside(b.d, x.d) && (x.d[0] === b.d[0] || x.d[0] + x.d[2] === b.d[0] + b.d[2]))) { b.pad = true; TAB[n].pad = true; } });
  /* one size per text on every screen: the smaller of what a computer and a tablet have room for */
  const steps = ['xl', 'l', 'm'];
  boxes.forEach((b, n) => { if (!isWords(b) || !steps.includes(b.size)) return; const w = { gap: S.gap, chip: !!b.chip || !!b.pad }, d = sizeFor(textOf(b), b.size, b.d[2], w), t = TAB[n].d ? sizeFor(textOf(b), b.size, TAB[n].d[2], { ...w, screen: 'tab' }) : d; b.size = TAB[n].size = steps[Math.max(steps.indexOf(d), steps.indexOf(t))]; });
  /* a title stands right above its text: room it doesn't need goes over it, not between the two */
  boxes.forEach((b) => { if (b.slot === 'title' && b.valign === 'start' && boxes.some((x) => x.slot === 'text' && x.d[1] >= b.d[1] + b.d[3] && x.d[1] <= b.d[1] + b.d[3] + 1 && x.d[0] < b.d[0] + b.d[2] && b.d[0] < x.d[0] + x.d[2])) b.valign = 'end'; });
  const desk = giveRoom(boxes, textOf, 'desk', o); giveRoom(shownTab, textOf, 'tab', o);
  const out = desk.map((b, n) => {
    const x = { id: uid('fb'), kind: 'text', slot: b.slot, at: { desk: place(b.d) } }; if (b.i !== undefined) x.i = b.i;
    if (TAB[n].d) x.at.tab = place(TAB[n].d); if (PHONE[n].d) x.at.phone = place(PHONE[n].d);
    const it = isItem(b) ? D.items[b.i] : null, open = it && linkOn(it.action) ? copy(it.action) : null;
    if (isWords(b)) { Object.assign(x, { text: copy(textOf(b)), size: b.size, align: b.align, valign: b.valign }); if (b.chip) x.chip = b.chip; if (b.pad) x.pad = true; if (open && b.slot === 'itemTitle') x.action = open; }
    else if (isBtn(b)) Object.assign(x, { kind: 'button', button: copy(D.buttons[b.slot === 'button' ? 0 : 1]), align: b.align, valign: 'center' }, boxes.some((t) => t.slot === 'title' && t.align === 'center') ? { mid: true } : null);
    else if (isPic(b)) { Object.assign(x, { kind: 'picture', media: b.slot === 'pic' ? pics[b.i] || '' : it.media || '', fit: 'cover', round: true, frame: b.frame || '', outline: !!b.outline, cut: false }); if (open) x.action = open; }
    else if (b.slot === 'shape') Object.assign(x, { kind: 'shape', shape: b.shape, color: shapeColour(C, b.color, S.ground), opacity: b.opacity, decor: true }, b.keep && b.shape !== 'line' ? { phoneHide: false } : null);
    else Object.assign(x, { kind: 'shape', shape: 'round', color: '', opacity: b.opacity, decor: false, panel: true });
    return x;
  });
  const sec = { id: id || uid('s'), type: 'freeLayout', num: '', eyebrow: '', title: '', rowH: S.rowH, rowPhone: 28, gap: S.gap, boxes: out, dv: S.job, dvKey: specKey(spec) };
  if (name) sec.name = name;
  if (S.anim) sec.anim = { in: S.anim };
  if (S.edge) Object.assign(sec, { edgeBottom: S.edge, edgeSize: 60 });
  if (S.ground && C[S.ground]) setSectionColour(sec, C[S.ground]);
  return sec;
}

/* ---------- a section that is already on a page ---------- */
const EASY = {
  hero: { job: 'open', head: { text: 'lede' } }, pageBanner: { job: 'open', head: { text: 'lede' } }, imageText: { job: 'story' }, about: { job: 'story', head: { button: 'link' } },
  cards: { job: 'services', items: true }, features: { job: 'services', items: true }, cta: { job: 'contact' }, gallery: { job: 'pictures' },
};
/** Keys whose content a Free layout has no place for: a section that uses one keeps its own designs. */
const NO_PLACE = ['num', 'bullets', 'flowId', 'caption', 'headIcon'];
/** What a section shows, as material for a design; null when some of it would be lost. */
export function materialOf(sec) {
  if (!isObj(sec)) return null;
  if (sec.type === 'freeLayout') return fromBoxes(sec);
  const K = EASY[sec.type]; if (!K) return null;
  if (NO_PLACE.some((k) => filled(sec[k])) || sec.source === 'library' || (sec.autoPics && sec.autoPics.on) || sec.mediaAuto || (Array.isArray(sec.filters) ? sec.filters.length : sec.filters === true)) return null;
  const k = (n) => sec[(K.head && K.head[n]) || n], M = { own: true, from: 'section', job: K.job, eyebrow: copy(k('eyebrow')) || '', title: copy(k('title')) || '', text: copy(k('text')) || '', button: copy(k('button')), button2: copy(sec.button2), media: [], items: [] };
  if (typeof sec.media === 'string' && sec.media) M.media.push(sec.media);
  if (sec.type === 'gallery') M.media.push(...(sec.photos || []).filter((x) => isObj(x) && x.media && !x.hidden).map((x) => x.media));
  if (sec.type === 'gallery' && (sec.photos || []).some((x) => isObj(x) && !x.hidden && filled(x.caption))) return null;
  if (K.items) {
    const l = (sec.items || []).filter((x) => isObj(x) && !x.hidden); if (l.length < 2 || l.length > MOST_ITEMS) return null;
    if (l.some((x) => filled(x.icon) || filled(x.kicker) || filled(x.tag) || !filled(x.title))) return null;
    M.items = l.map((x) => ({ title: copy(x.title), text: copy(x.text) || '', media: x.media || x.image || '', action: copy(x.button && linkOn(x.button.action) ? x.button.action : linkOn(x.action) ? x.action : null) }));
  } else if (Array.isArray(sec.items) && sec.items.length) return null;
  return filled(M.title) || filled(M.text) ? (filled(M.title) ? M : { ...M, title: M.text, text: '' }) : null;
}
/** A section made here, back to its words and pictures (boxes added by hand have no place in another design: null). */
function fromBoxes(sec) {
  const l = (sec.boxes || []).filter((b) => isObj(b) && !b.hidden); if (!sec.dv || !l.length || l.some((b) => !b.slot && b.kind !== 'shape')) return null;
  const at = (slot) => l.find((b) => b.slot === slot), M = { own: true, from: 'section', job: sec.dv, eyebrow: '', title: '', text: '', media: [], items: [] };
  [['small', 'eyebrow'], ['title', 'title'], ['text', 'text']].forEach(([s, k]) => { const b = at(s); if (b) M[k] = copy(b.text); });
  if (at('button')) M.button = copy(at('button').button); if (at('button2')) M.button2 = copy(at('button2').button);
  M.media = l.filter((b) => b.slot === 'pic' && b.media).sort((a, b) => a.i - b.i).map((b) => b.media);
  l.filter((b) => b.slot === 'itemTitle').sort((a, b) => a.i - b.i).forEach((b) => { const of = (s) => l.find((x) => x.slot === s && x.i === b.i), t = of('itemText'), p = of('itemPic'); M.items.push({ title: copy(b.text), text: t ? copy(t.text) : '', media: (p && p.media) || '', action: copy(b.action) || null }); });
  return M;
}
/** Can this design show everything in the material? */
export function shows(spec, M) {
  const has = (slot) => spec.boxes.some((b) => b.slot === slot), items = (M.items || []).length;
  if (filled(M.eyebrow) && !has('small')) return false;
  if (filled(M.text) && !has('text')) return false;
  if (btnOk(M.button) && !has('button')) return false;
  if (btnOk(M.button2) && !has('button2')) return false;
  if (!!items !== !!specItems(spec)) return false;
  if (items && ((M.items.some((x) => filled(x.text)) && !has('itemText')) || (M.items.some((x) => x.media) && !has('itemPic')))) return false;
  const pics = (M.media || []).length, own = specPics(spec);
  return items ? pics <= own : own ? pics >= 1 && pics <= own : pics === 0;
}
/** This section in one of the designs, keeping the ordinary section underneath (Back to the ordinary section). Null when it doesn't fit. */
export function redress(cfg, sec, spec, uid) {
  const M = materialOf(sec); if (!M || !shows(spec, M)) return null;
  const out = pour(cfg, spec, M, { uid, id: sec.id, name: sec.name || '' });
  ['anchor', 'hidden'].forEach((k) => { if (sec[k] !== undefined) out[k] = copy(sec[k]); });
  const std = isObj(sec.std) ? copy(sec.std) : sec.type === 'freeLayout' ? null : copy(sec); if (std) { delete std.id; out.std = std; }
  return out;
}
/** A section made here as plain words again, for going back to the ordinary section with the words as they are now. */
export function plainAgain(sec) {
  const M = fromBoxes(sec); if (!M) return null;
  return { id: sec.id, type: 'freeLayout', std: sec.std, eyebrow: M.eyebrow, title: M.title, text: M.text, button: M.button, media: M.media[0] || '',
    items: M.items.length ? M.items.map((x) => ({ title: x.title, text: x.text, media: x.media })) : undefined, photos: sec.dv === 'pictures' ? M.media.map((m) => ({ media: m })) : undefined };
}

/* ---------- the library ---------- */
const lib = (cfg) => { const o = isObj(cfg.davinci) ? cfg.davinci : (cfg.davinci = {}); if (!Array.isArray(o.sections)) o.sections = []; if (!Array.isArray(o.styles)) o.styles = []; return o; };
const nameOf = (v) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, 60);
const freeName = (list, name) => { let n = name, k = 2; while (list.some((x) => x.name.toLowerCase() === n.toLowerCase())) n = name + ' ' + k++; return n; };
/** The kept section designs, checked again (a hand-changed file can't break a page). */
export const myDesigns = (cfg) => ((cfg && isObj(cfg.davinci) && cfg.davinci.sections) || []).filter((x) => isObj(x) && x.id && isObj(x.spec)).map((x) => ({ ...x, spec: cleanSpec(x.spec, x.spec.job) })).filter((x) => x.spec);
export const designById = (cfg, id) => myDesigns(cfg).find((x) => x.id === id) || null;
/** Keeps a design in the library. Returns the entry. d: { name, say, by, spec }. */
export function keepDesign(cfg, d, uid) {
  const L = lib(cfg).sections, sig = specSig(d.spec), old = L.find((x) => isObj(x.spec) && specSig(x.spec) === sig); if (old) return old;
  const e = { id: uid('dv'), name: freeName(L, nameOf(d.name) || 'Da Vinci design'), say: String(d.say || '').slice(0, 160), by: one(d.by, ['rules', 'ai', 'claude'], 'rules'), at: new Date().toISOString(), spec: copy(d.spec) };
  L.push(e); return e;
}
export function renameKept(cfg, id, name) { const e = [...lib(cfg).sections, ...lib(cfg).styles].find((x) => x.id === id); const n = nameOf(name); if (e && n) e.name = n; return !!(e && n); }
export function removeKept(cfg, id) { const L = lib(cfg), n = L.sections.length + L.styles.length; L.sections = L.sections.filter((x) => x.id !== id); L.styles = L.styles.filter((x) => x.id !== id); return L.sections.length + L.styles.length < n; }

/* ---------- a small drawing of a design ---------- */
/** SVG of a design with the site's colours (gallery tiles, the library list). */
export function specDrawing(spec, theme) {
  const C = siteColours(theme), bg = C[spec.ground] || C.deep, light = contrast('#0b1630', bg) >= contrast('#ffffff', bg), ink = light ? '#0b1630' : '#ffffff';
  const R = Math.max(1, ...spec.boxes.map((b) => b.d[1] + b.d[3] - 1)), W = 120, H = 80, pad = 6, cw = (W - pad * 2) / 12, rh = (H - pad * 2) / R, f = (n) => +n.toFixed(1);
  const parts = spec.boxes.map((b) => {
    const x = pad + (b.d[0] - 1) * cw, y = pad + (b.d[1] - 1) * rh, w = b.d[2] * cw - 1.5, h = Math.max(1, b.d[3] * rh - 1), rect = (r, fill, op = 1, hh = h, ww = w, xx = x, yy = y) => `<rect x="${f(xx)}" y="${f(yy)}" width="${f(ww)}" height="${f(hh)}" rx="${f(r)}" fill="${fill}" fill-opacity="${op}"/>`;
    if (isPic(b)) { const m = Math.min(w, h) / 2; if (b.frame === 'circle' || b.frame === 'blob') return `<circle cx="${f(x + w / 2)}" cy="${f(y + h / 2)}" r="${f(m)}" fill="${ink}" fill-opacity=".34"/>`; if (b.frame === 'arch') return `<path d="M${f(x)} ${f(y + h)}V${f(y + w / 2 > y + h ? y + h : y + Math.min(w / 2, h))}a${f(w / 2)} ${f(Math.min(w / 2, h))} 0 0 1 ${f(w)} 0V${f(y + h)}z" fill="${ink}" fill-opacity=".34"/>`; return rect(b.frame === 'pill' ? m : b.frame === 'square' ? 0 : 1.5, ink, 0.34); }
    if (b.slot === 'shape') { const c = shapeColour(C, b.color, spec.ground) || C.pop; return b.shape === 'line' ? rect(0, c, b.opacity, 0.8, w, x, y + h / 2) : ['circle', 'ring', 'blob', 'half'].includes(b.shape) ? `<circle cx="${f(x + w / 2)}" cy="${f(y + h / 2)}" r="${f(Math.min(w, h) / 2)}" ${b.shape === 'ring' ? `fill="none" stroke="${c}" stroke-opacity="${b.opacity}"` : `fill="${c}" fill-opacity="${b.opacity}"`}/>` : rect(2, c, b.opacity * 0.7); }
    if (b.slot === 'panel' || b.slot === 'card') return rect(2, light ? '#ffffff' : ink, light ? 0.9 : 0.12);
    if (isBtn(b)) return rect(2, C.pop, b.slot === 'button' ? 1 : 0.5, Math.min(5, h), Math.min(16, w), b.align === 'center' ? x + (w - Math.min(16, w)) / 2 : x);
    const tall = { xl: 7, l: 4.5, m: 2.6, s: 1.3, xs: 1.1 }[b.size] || 2, ww = w * (b.slot === 'small' ? 0.4 : b.slot === 'title' ? 0.86 : 0.72), xx = b.align === 'center' ? x + (w - ww) / 2 : b.align === 'end' ? x + w - ww : x;
    return rect(0.6, ink, b.slot === 'text' || b.slot === 'itemText' ? 0.5 : 0.95, tall, ww, xx, b.valign === 'end' ? y + h - tall : y) + (b.slot === 'title' && b.d[3] * rh > tall * 2 ? rect(0.6, ink, 0.95, tall, ww * 0.6, b.align === 'center' ? x + (w - ww * 0.6) / 2 : xx, b.valign === 'end' ? y + h - tall * 2.4 : y + tall * 1.4) : '');
  });
  return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><rect width="${W}" height="${H}" fill="${bg}"/>${parts.join('')}</svg>`;
}
