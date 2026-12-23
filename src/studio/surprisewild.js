/* ================= SURPRISE ME · THE WILD LEVEL =================
   Pure helpers (no DOM; tested in tests/surprisewild.test.ts). Wild sits above Wow (Wow itself is unchanged):
   - It starts from everything Wow does (wowDress, wowTouches, the Wow kinds) and then loosens the "not too busy" limits:
     up to six eye-catching effects on one section, a moving shape AND a background effect together, a line, edges on both sides.
   - New looks for blocks, so pages do not all feel alike: card looks and corners (the studio's own Design → Cards and rows options: flat, shadow, lifted, glass, print…), button looks, card arrangements (staggered, collage, tilted, overlapping), very large titles, and pages that repeat or reorder
     the Wow kinds (two moving strips, a picture-in-a-word between a collage and a timeline).
   - Colours: a section may use VARIATIONS of the site's own colours (the accent turned a little round the colour wheel, lighter or
     deeper, and a soft wash of it behind the section). Titles and text colours are never changed, so words stay readable.
   - Fonts are NEVER touched: no font key is ever set (tested).
   - Still true on a Wild page: heroes stay one clean screen, no picture effects on heroes, at most five sections with something
     moving behind, and never three neighbours in a row. */
import { styleKind } from './secstyle';
import { choose, any, wowDress, wowTouches, WOW_MOODS } from './surprisewow';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const HEROES = new Set(['hero', 'pageBanner', 'heroCarousel', 'hero3d']);
const CARD_KINDS = new Set(['cards', 'features', 'bento', 'tabs', 'services', 'steps']);
const hexOk = (v) => typeof v === 'string' && /^#[\da-f]{6}$/i.test(v);

/* ---------- colour variations (pure maths, no libraries) ---------- */
const rgbOf = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hexOf = (rgb) => '#' + rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
export function hslOf(hex) {
  const [r, g, b] = rgbOf(hex).map((v) => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(hh * 60 + 360) % 360, s, l];
}
export function hexFromHsl(h, s, l) {
  h = ((h % 360) + 360) % 360; const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return hexOf([(r + m) * 255, (g + m) * 255, (b + m) * 255]);
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** A variation of one site colour: turned round the colour wheel, a little lighter or deeper, kept lively (never grey, never near white or black). */
export function varyColour(hex, rng) {
  if (!hexOk(hex)) return '';
  const [hu, sa, li] = hslOf(hex), turn = any([-40, -25, -12, 12, 25, 40], rng), dl = any([-0.08, -0.04, 0, 0.05, 0.1], rng);
  return hexFromHsl(hu + turn, clamp(sa, 0.4, 0.9), clamp(li + dl, 0.42, 0.7));
}
/** A wash of a colour for behind a section: the variation, strength kept low so the site's text stays readable on it. */
export function washFor(hex, rng) {
  return { bg: varyColour(hex, rng), bgAlpha: any([0.1, 0.14, 0.18, 0.22], rng) };
}
/** Own colours for one section from the site's own accent: { accent, bg, bgAlpha } or null when the site has no accent colour. */
export function wildColours(colors, rng) {
  const a = colors && colors.accent;
  if (!hexOk(a)) return null;
  const wash = washFor(a, rng);
  return { accent: rng() < 0.6 ? varyColour(a, rng) : a, ...wash };
}

/* ---------- wild moods: new families (every id is one of the studio's own options) ---------- */
export const WILD_MOODS = [
  { id: 'poster', label: 'Poster', in: ['wipe', 'skew', 'scale'], head: ['outline', 'gradient', 'marker'], headIn: ['chars', 'lines', 'words'], hover: ['lift', 'zoom', 'border'],
    reveal: ['diagonal', 'split', 'shutters', 'tiles'], shape: ['slant', 'notch', 'none'], feather: ['none'], imgHover: ['zoom', 'color'],
    bgfx: ['stripes', 'halftone', 'type', 'grid'], moving: ['geo', 'drop'], line: ['zigzag', 'cmyk'], edge: ['slant', 'zigzag', 'torn'], icon: ['pop', 'spin'], flow: ['pop', 'flip'], cta: ['nudge', 'shine'],
    cardLook: ['print', 'accent', 'flat'], round: ['sharp'], btn: ['print', 'solid'], arrange: ['collage', 'stagger'], big: 0.8, wash: 0.7 },
  { id: 'neon', label: 'Neon glass', in: ['blur', 'iris', 'zoom'], head: ['glow', 'shimmer', 'gradient'], headIn: ['blur', 'words'], hover: ['glow', 'shine', 'tilt'],
    reveal: ['spot', 'iris', 'blur'], shape: ['circle', 'arch', 'none'], feather: ['oval', 'circle'], imgHover: ['spot', 'lift'],
    bgfx: ['aurora', 'beams', 'starfield', 'orbits', 'rays'], moving: ['blob', 'geo'], line: ['loop', 'wave'], edge: ['wave', 'curve'], icon: ['glow', 'pulse'], flow: ['blur', 'scale'], cta: ['glow', 'breathe'],
    cardLook: ['glass', 'lifted', 'shadow'], round: ['round', 'pill'], btn: ['glass', 'outline'], arrange: ['overlap', 'stagger', 'grid'], big: 0.3, wash: 0.8 },
  { id: 'pinboard', label: 'Pinboard', in: ['rise', 'tilt', 'stagger'], head: ['marker', 'underline', 'none'], headIn: ['lines', 'fade'], hover: ['lift', 'tilt', 'shine'],
    reveal: ['wipe', 'zoom', 'curtain'], shape: ['rounded', 'blob', 'leaf'], feather: ['brush', 'blob', 'none'], imgHover: ['lift', 'tilt'],
    bgfx: ['dotwave', 'contours', 'ripples', 'bubbles'], moving: ['blob', 'cmyk'], line: ['wave', 'loop'], edge: ['torn', 'curve', 'wave'], icon: ['swing', 'float', 'pop'], flow: ['rise', 'pop'], cta: ['breathe', 'nudge'],
    cardLook: ['lifted', 'shadow', 'solid'], round: ['soft', 'round'], btn: ['lifted', 'pill'], arrange: ['tilted', 'collage', 'overlap'], big: 0.3, wash: 0.5 },
  { id: 'blockprint', label: 'Block print', in: ['skew', 'slideLeft', 'stagger'], head: ['cmyk', 'outline', 'marker'], headIn: ['chars', 'type'], hover: ['border', 'shine', 'lift'],
    reveal: ['cmyk', 'bars', 'blinds', 'tiles'], shape: ['hexagon', 'diamond', 'notch', 'slant'], feather: ['spray', 'none'], imgHover: ['color', 'zoom'],
    bgfx: ['registration', 'halftone', 'tiles', 'zigzag'], moving: ['cmyk', 'geo'], line: ['cmyk', 'zigzag'], edge: ['cmyk', 'zigzag', 'slant'], icon: ['draw', 'spin'], flow: ['flip', 'slideLeft'], cta: ['shine', 'pulse'],
    cardLook: ['print', 'line', 'accent', 'flat'], round: ['sharp'], btn: ['print', 'solid'], arrange: ['collage', 'grid', 'stagger'], big: 0.7, wash: 0.6 },
];
/** Wild draws from its own families and from the Wow ones. */
export const WILD_ALL_MOODS = [...WILD_MOODS, ...WOW_MOODS];

/* ---------- dressing ---------- */
const ALL_LOOKS = ['flat', 'outline', 'solid', 'glass', 'shadow', 'accent', 'lifted', 'print'], ALL_ROUND = ['sharp', 'soft', 'round', 'pill'], ALL_BTN = ['solid', 'outline', 'glass', 'lifted', 'print', 'pill'], ALL_ARRANGE = ['grid', 'stagger', 'collage', 'tilted', 'overlap'];
/**
 * Dresses a section the Wild way: everything Wow does, then looser limits, a card template, a card arrangement, a bigger title
 * and the site's colours in variation. o: the same options as wowDress, plus colors ({ accent, ink }: the site's own colours).
 * @param {any} s @param {any} md @param {() => number} rng @param {any} [o]
 */
export function wildDress(s, md, rng, o = {}) {
  const { colors = null, ...rest } = o;
  wowDress(s, md, rng, rest);
  const hero = HEROES.has(s.type);
  if (!hero) {
    /* a moving shape and a background effect together, and a line, which Wow keeps apart */
    if (s.bgfx && s.bgfx.type && !s.shape && rng() < 0.6) { s.shape = choose('moving', md.moving, rng); s.shapeSide = any(['end', 'start', 'center'], rng); s.shapeSize = 320 + Math.round(rng() * 6) * 40; s.shapeAlpha = 0.16 + Math.round(rng() * 4) * 0.03; }
    if (!s.line && rng() < 0.5) { s.line = choose('line', md.line, rng); s.lineSide = s.shapeSide === 'start' ? 'end' : 'start'; }
    if (rng() < 0.45) { const e = choose('edge', md.edge, rng); if (!s.edgeTop || s.edgeTop === 'none') { s.edgeTop = e; if (!s.edgeSize) s.edgeSize = 60; } }
  }
  if (CARD_KINDS.has(s.type)) {
    s.cardLook = any(md.cardLook && md.cardLook.length ? md.cardLook : ALL_LOOKS, rng);
    s.cardRound = any(md.round && md.round.length ? md.round : ALL_ROUND, rng);
  }
  if (s.type === 'cards' && Array.isArray(s.items) && s.items.length >= 3) s.arrange = any(md.arrange && md.arrange.length ? md.arrange : ALL_ARRANGE, rng);
  /* a very large title on some sections (never on a hero) and a colour variation; the title and text colours stay the site's, and no font is touched */
  if (!hero && rng() < 0.6) s.btnLook = any(md.btn && md.btn.length ? md.btn : ALL_BTN, rng);
  const st = { ...(isObj(s.style) ? s.style : styleKind(s) ? { kind: styleKind(s) } : {}) };
  let own = false;
  if (!hero && rng() < (md.big == null ? 0.25 : md.big)) { st.titleSize = any([1.4, 1.6, 1.8], rng); own = true; }
  if (!hero) { const c = rng() < (md.wash == null ? 0.5 : md.wash) ? wildColours(colors, rng) : null; if (c) { st.accent = c.accent; st.bg = c.bg; st.bgAlpha = c.bgAlpha; own = true; } }
  if (own) s.style = { ...st, custom: true };
  return s;
}
/** Wow touches (card styles, tile sizes, a flow under a short section) plus wild card looks on card sections. */
/** @param {any} s @param {any} M @param {any} md @param {() => number} rng @param {(p: string) => string} uid @param {any[]} flows */
export function wildTouches(s, M, md, rng, uid, flows) {
  wowTouches(s, M, md, rng, uid, flows);
  if (s.type === 'bento') { s.hover = any(['zoom', 'lift', 'glow', 'tilt'], rng); }
  return s;
}

/* ---------- wild pages: unusual orders, a kind may come twice ---------- */
export const WILD_PAGE_PLANS = [
  ['hero3d', 'photo', 'cards', 'marquee', 'timeline', 'bento', 'cta'],
  ['carousel', 'marquee', 'cards', 'photo', 'flowStrip', 'cta'],
  ['pageBanner', 'cards', 'photo', 'slider3d', 'about', 'marquee', 'cta'],
  ['hero', 'photo', 'bento', 'cards', 'timeline', 'cta'],
  ['hero3d', 'about', 'cards', 'flowStrip', 'photo', 'marquee', 'cta'],
  ['carousel', 'bento', 'photo', 'cards', 'slider3d', 'cta'],
];
/** Neighbour rules for a Wild page: at most five sections with something moving behind, never three in a row, one edge per boundary. */
export function wildNeighbours(sections) {
  let n = 0, run = 0;
  const moving = (s) => !!((s.bgfx && s.bgfx.type) || (s.shape && s.shape !== 'none'));
  sections.forEach((s, i) => {
    const prev = sections[i - 1];
    if (prev && prev.edgeBottom && prev.edgeBottom !== 'none' && s.edgeTop && s.edgeTop !== 'none') delete s.edgeTop;
    if (moving(s)) {
      if (run >= 2 || n >= 5) { delete s.bgfx; delete s.shape; delete s.shapeSide; delete s.shapeSize; delete s.shapeAlpha; run = 0; } else { n++; run++; }
    } else run = 0;
  });
  return sections;
}
