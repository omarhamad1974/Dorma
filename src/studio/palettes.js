/* Ready-made colour palettes (Design → Whole look → Palettes). One press sets every main colour of the site for dark AND
   light mode: page, sections (colour + how strongly they show over the page), panels, titles, text, header and one
   pop colour (the old "Accent": buttons, links, highlights, hover). Each palette follows 60-30-10: the page about 60%,
   sections and panels about 30%, the pop colour about 10%.
   Also: plain words for any colour (for people who can't rely on hue), contrast checks, the automatic hover colour
   and matching extra colours worked out from colour theory. Pure: no DOM, so tests can import it. */

export const hexOk = v => typeof v === 'string' && /^#[\da-f]{6}$/i.test(v);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const num = (v, d) => (v === '' || v == null || isNaN(+v) ? d : +v);

/* ---------- colour maths ---------- */
export function rgbOf(hex) { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
export const hexOf = rgb => '#' + rgb.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
/** Mix two colours: t = 0 gives a, 1 gives b. */
export const mix = (a, b, t) => { const x = rgbOf(a), y = rgbOf(b); return hexOf(x.map((v, i) => v + (y[i] - v) * t)); };
export function hslOf(hex) {
  const [r, g, b] = rgbOf(hex).map(v => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l * 100];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60; if (h < 0) h += 360;
  return [h, s * 100, l * 100];
}
export function hexFromHsl(h, s, l) {
  h = ((h % 360) + 360) % 360; s = clamp(s / 100); l = clamp(l / 100);
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return hexOf([r, g, b].map(v => (v + m) * 255));
}
/** Relative luminance (WCAG). */
export function luminance(hex) { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; const [r, g, b] = rgbOf(hex).map(f); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }
/** Contrast ratio between two colours, 1 to 21 (WCAG). Lightness difference: what colour-blind eyes rely on too. */
export function contrast(a, b) { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
/** A colour shown at a strength over a background, as the solid colour the eye sees. */
export const over = (fg, bg, alpha) => mix(bg, fg, clamp(alpha));
/** Words for a contrast ratio. */
export function readWords(ratio) {
  if (ratio >= 7) return { level: 'great', words: 'Very easy to read' };
  if (ratio >= 4.5) return { level: 'good', words: 'Easy to read' };
  if (ratio >= 3) return { level: 'ok', words: 'Fine for titles and buttons only' };
  return { level: 'bad', words: 'Hard to see' };
}

/* ---------- plain words for a colour ---------- */
const HUES = [[12, 'red'], [40, 'orange'], [50, 'golden yellow'], [64, 'yellow'], [80, 'lime'], [150, 'green'], [178, 'teal'], [196, 'turquoise'], [214, 'sky blue'], [240, 'blue'], [258, 'indigo'], [285, 'purple'], [318, 'magenta'], [345, 'pink'], [361, 'red']];
/** A colour in plain words, e.g. "very dark navy", "warm yellow", "off-white". Lightness words come first because
    they are what a colour-blind reader can rely on. */
export function colourWords(hex) {
  if (!hexOk(hex)) return '';
  const [h, s, l] = hslOf(hex);
  if (l <= 3) return 'black';
  if (l >= 97) return 'white';
  if (s < 10 || (l > 90 && s < 25) || (l < 12 && s < 25)) return l < 14 ? 'near black' : l < 28 ? 'charcoal grey' : l < 42 ? 'dark grey' : l < 68 ? 'grey' : l < 90 ? 'light grey' : 'off-white';
  let name = HUES.find(([top]) => h < top)[1];
  if (name === 'blue' && l < 30) name = 'navy';
  if (name === 'sky blue' && l < 25) name = 'navy';
  let fixed = false;
  if ((name === 'orange' || name === 'golden yellow') && l < 38) { if (s > 75 && l > 18) { name = name === 'orange' ? 'burnt orange' : 'deep gold'; fixed = true; } else name = 'brown'; }
  if ((name === 'yellow' || name === 'golden yellow' || name === 'orange') && l > 88) name = 'cream';
  if (name === 'red' && l > 75) name = 'pink';
  if (name === 'purple' && l < 25) name = 'plum';
  const shade = fixed ? '' : l < 12 ? 'very dark ' : l < 30 ? 'dark ' : l > 92 ? 'very pale ' : l > 78 ? 'pale ' : l > 64 ? 'light ' : '';
  const dull = s < 28 && !['navy', 'brown', 'cream'].includes(name) ? 'greyish ' : '';
  const bright = !shade && !dull && s > 85 && l > 40 && l < 64 ? 'bright ' : '';
  return (shade + dull + bright + name).replace('very pale cream', 'cream').trim();
}

/* ---------- the palette shape ---------- */
/** The colours of one mode, in list order, with plain labels. */
export const PALETTE_ROLES = [
  { id: 'page', label: 'Page background', share: 60, what: 'Behind everything on the site.' },
  { id: 'section', label: 'Sections', share: 30, what: 'The band behind each section, shown over the page at its strength.' },
  { id: 'panel', label: 'Panels and cards', share: 30, what: 'Cards, pop-ups, flow boxes and the phone bottom menu.' },
  { id: 'header', label: 'Header', share: 0, what: 'The bar at the top with the logo and the menu.' },
  { id: 'title', label: 'Titles', share: 0, what: 'Section, card and pop-up titles.' },
  { id: 'text', label: 'Text', share: 0, what: 'Paragraphs, menu links and words on buttons.' },
  { id: 'pop', label: 'Pop colour', share: 10, what: 'Buttons, links, highlighted words, icons and the hover colour. It replaces "Accent".' }
];
const MODE = (page, section, panel, title, text, pop, more = {}) => ({ page, section, panel, header: page, title, text, pop, ...more });
const P = (id, name, group, note, dark, light, more = {}) => ({
  id, name, group, note, safe: !!more.safe,
  dark: { sectionAlpha: 0.55, headerAlpha: 0.88, ...dark },
  light: { sectionAlpha: 1, ...light }
});

/** Groups for the filter chips. */
export const PALETTE_GROUPS = [['all', 'All'], ['dorma', 'Dorma'], ['safe', 'Colour-blind safe'], ['calm', 'Calm'], ['bold', 'Bold']];

/** Ready-made palettes. Every one passes the checks in tests/palettes.test.ts: text and titles easy to read on the page,
    sections and panels, and the pop colour clearly lighter or darker than the page in both modes. "safe" palettes also
    keep the pop colour away from red-green pairs and stand out by lightness, not only by hue. */
export const PALETTES = [
  /* Dorma */
  P('dorma-night', 'Dorma night', 'dorma', 'Dorma navy with Dorma yellow by night; navy and Dorma blue on white by day.',
    MODE('#040915', '#0b1630', '#0b1630', '#ffffff', '#eef2fa', '#ffc93c'),
    MODE('#f4f6fb', '#e9eef7', '#ffffff', '#0b1630', '#0b1630', '#0072bc', { header: '#ffffff' }), { safe: true }),
  P('dorma-blue', 'Dorma blue', 'dorma', 'Deep Dorma blue with yellow by night; white with Dorma blue titles and a gold pop by day.',
    MODE('#002a52', '#003d73', '#06386a', '#ffffff', '#e6f0fa', '#ffd23f'),
    MODE('#ffffff', '#eef5fc', '#f4f8fd', '#00508f', '#14213d', '#9a5f00'), { safe: true }),
  P('dorma-cmyk', 'Dorma CMYK', 'dorma', 'Printer\'s black with cyan by night; clean white with magenta by day, like the stripes in the Dorma D.',
    MODE('#0a0a0f', '#16161e', '#18181f', '#ffffff', '#ececf1', '#00aeef', { sectionAlpha: 0.7 }),
    MODE('#fafafa', '#f0f0f3', '#ffffff', '#111114', '#222228', '#c4006f')),
  P('dorma-print', 'Dorma print shop', 'dorma', 'Warm paper white with Dorma blue and a yellow highlight; charcoal with yellow by night.',
    MODE('#141414', '#1f1f1f', '#222222', '#fff8e6', '#ececec', '#ffc93c'),
    MODE('#fffaf0', '#f6efdf', '#ffffff', '#0072bc', '#1e1e1e', '#9a6400'), { safe: true }),
  /* colour-blind safe */
  P('blue-orange', 'Blue and orange', 'safe', 'The pair most colour-blind eyes tell apart best (Okabe-Ito colours).',
    MODE('#0b1a2e', '#12263f', '#142a45', '#ffffff', '#e8eef6', '#e69f00'),
    MODE('#f7f9fc', '#eaf1f8', '#ffffff', '#0b3c6e', '#1b2430', '#a85400'), { safe: true }),
  P('sky-sand', 'Sky and sand', 'safe', 'Warm sand with a sky blue pop by night; cream with deep blue by day.',
    MODE('#17130d', '#241d14', '#261f15', '#fff6e8', '#efe7da', '#56b4e9'),
    MODE('#fbf7ef', '#f3ebdc', '#ffffff', '#3d2a10', '#211b13', '#005f9e'), { safe: true }),
  P('max-contrast', 'Maximum contrast', 'safe', 'Black and white with a yellow pop by night, a strong blue pop by day. The easiest to read.',
    MODE('#000000', '#111111', '#141414', '#ffffff', '#ffffff', '#ffd400', { sectionAlpha: 1, headerAlpha: 1 }),
    MODE('#ffffff', '#f2f2f2', '#ffffff', '#000000', '#000000', '#0040a8'), { safe: true }),
  P('purple-yellow', 'Purple and yellow', 'safe', 'Deep purple with a yellow pop by night; white with purple by day. Opposites on the colour wheel.',
    MODE('#1b1035', '#26184a', '#28194d', '#ffffff', '#ece6f8', '#ffd23f'),
    MODE('#faf8ff', '#f0ebfb', '#ffffff', '#3b1f7a', '#241a3a', '#6a3fc8'), { safe: true }),
  P('slate-vermilion', 'Slate and vermilion', 'safe', 'Cool slate grey with an orange-red pop that stays bright for every eye.',
    MODE('#0f1720', '#18222d', '#1a2531', '#f5f7fa', '#e3e8ee', '#ff8a3d'),
    MODE('#f5f7fa', '#e9eef3', '#ffffff', '#1a2531', '#1a222b', '#b84a00'), { safe: true }),
  /* calm */
  P('graphite', 'Graphite and teal', 'calm', 'Quiet greys with a teal pop.',
    MODE('#121417', '#1a1d21', '#1e2226', '#f5f6f7', '#d9dde1', '#2ec4b6', { sectionAlpha: 0.8 }),
    MODE('#f5f6f7', '#eceef0', '#ffffff', '#121417', '#1c2024', '#00796b')),
  P('sand-ink', 'Sand and ink', 'calm', 'Paper and ink with an amber pop.',
    MODE('#1c1914', '#26221b', '#2a251d', '#f7efe0', '#e8e0d0', '#e8b04b'),
    MODE('#f6f1e7', '#efe7d8', '#fffdf8', '#2b2418', '#231d14', '#8a5a00'), { safe: true }),
  P('ocean', 'Ocean', 'calm', 'Deep sea blue with a bright aqua pop; white and sea blue by day.',
    MODE('#04161f', '#082431', '#0a2836', '#ffffff', '#e2eff4', '#4dd0e1'),
    MODE('#f2f9fb', '#e4f1f5', '#ffffff', '#06364a', '#0c2129', '#00748a')),
  P('forest', 'Forest', 'calm', 'Dark green with a fresh lime pop. Green shades: not the best pick for red-green colour blindness.',
    MODE('#0d1a14', '#14261d', '#162a20', '#f2f8f3', '#dfeae2', '#9be15d'),
    MODE('#f3f8f4', '#e6f0e8', '#ffffff', '#123524', '#13201a', '#2e7d32')),
  /* bold */
  P('ember', 'Ember', 'bold', 'Near black with a hot orange pop.',
    MODE('#0d0807', '#1a110e', '#1c1310', '#fff3ec', '#efe4de', '#ff7a3d'),
    MODE('#fff8f4', '#fbece4', '#ffffff', '#3a1206', '#2e1d17', '#c43e00')),
  P('rose', 'Rose', 'bold', 'Dark wine with a rose pink pop.',
    MODE('#12080d', '#1f0f17', '#22111a', '#fff0f5', '#f1e2e8', '#ff6b9a'),
    MODE('#fff6f9', '#fbe8ef', '#ffffff', '#4a0f26', '#33141f', '#c2185b')),
  P('violet', 'Violet', 'bold', 'Midnight with a soft violet pop.',
    MODE('#0c0a18', '#161229', '#18142d', '#f6f4ff', '#e6e2f6', '#a78bfa'),
    MODE('#f8f7ff', '#efecfd', '#ffffff', '#2e1065', '#241d3d', '#6d28d9')),
  P('magenta', 'Magenta night', 'bold', 'The magenta from the Dorma D as the only pop.',
    MODE('#120914', '#1e1021', '#211224', '#ffffff', '#f0e4f2', '#ff4fa3'),
    MODE('#fff7fb', '#fbeaf3', '#ffffff', '#3d0a2a', '#2c1424', '#b8005f'))
];
export const PALETTE = Object.fromEntries(PALETTES.map(p => [p.id, p]));

/* ---------- hover and matching colours ---------- */
/** The hover colour, worked out from the pop colour: a little lighter on a dark page, a little darker on a light page,
    so it still stands out from the page. */
export function hoverFor(pop, page) {
  if (!hexOk(pop)) return '';
  const darkPage = !hexOk(page) || luminance(page) < 0.2;
  let out = darkPage ? mix(pop, '#ffffff', 0.32) : mix(pop, '#000000', 0.22);
  if (hexOk(page) && contrast(out, page) < contrast(pop, page) * 0.9) out = darkPage ? mix(pop, '#ffffff', 0.15) : mix(pop, '#000000', 0.12);
  return out;
}

/** Extra colours that go with a palette, from colour theory: lighter and darker versions of the pop colour (tint and
    shade), its opposite on the colour wheel (complementary), its two neighbours (analogous) and the two colours a third
    of the way round (triad). Each keeps the pop colour's strength so it fits, with how well it reads on both pages. */
export function matchingColours(p) {
  if (!p || !p.dark) return [];
  const pop = p.dark.pop, [h, s, l] = hslOf(pop);
  const list = [
    ['tint', 'Lighter pop', 'The pop colour mixed with white. For soft backgrounds of buttons or tags.', mix(pop, '#ffffff', 0.45)],
    ['shade', 'Deeper pop', 'The pop colour mixed with black. For pressed buttons or small text on light pages.', mix(pop, '#000000', 0.35)],
    ['complement', 'Opposite colour', 'Straight across the colour wheel. Use very little: it shouts next to the pop colour.', hexFromHsl(h + 180, s, l)],
    ['analog1', 'Neighbour colour', 'Next to the pop colour on the wheel (30° one way). Calm partner for icons or charts.', hexFromHsl(h + 30, s, l)],
    ['analog2', 'Other neighbour', 'Next to the pop colour the other way (30°).', hexFromHsl(h - 30, s, l)],
    ['triad', 'Triad colour', 'A third of the way round the wheel (120°). Balanced third colour for charts or labels.', hexFromHsl(h + 120, s, l)]
  ];
  return list.map(([id, label, why, hex]) => ({ id, label, why, hex, words: colourWords(hex),
    onDark: readWords(contrast(hex, p.dark.page)), onLight: readWords(contrast(hex, p.light.page)),
    darkRatio: contrast(hex, p.dark.page), lightRatio: contrast(hex, p.light.page) }));
}

/* ---------- checks ---------- */
/** How readable a palette is in one mode: each pair the eye has to tell apart, with its contrast ratio and words.
    Paragraph text is softer on the site (shown at the secondary text strength), so it is checked that way. */
export function paletteChecks(m, { muted = 0.66, light = false } = {}) {
  const mu = light ? Math.max(0.62, muted) : muted;
  const sectionSeen = over(m.section, m.page, num(m.sectionAlpha, light ? 1 : 0.55));
  const soft = over(m.text, m.page, mu), softSec = over(m.text, sectionSeen, mu), softPanel = over(m.text, m.panel, mu);
  const rows = [
    ['title', 'Titles on the page', contrast(m.title, m.page)],
    ['text', 'Text on the page', contrast(soft, m.page)],
    ['textSection', 'Text on sections', contrast(softSec, sectionSeen)],
    ['textPanel', 'Text on panels', contrast(softPanel, m.panel)],
    ['pop', 'Pop colour on the page', contrast(m.pop, m.page)],
    ['popPanel', 'Pop colour on panels', contrast(m.pop, m.panel)]
  ];
  return rows.map(([id, label, ratio]) => ({ id, label, ratio: Math.round(ratio * 10) / 10, ...readWords(ratio) }));
}
/** The weakest check of a palette, for its badge. */
export function paletteScore(p, opts = {}) {
  const all = [...paletteChecks(p.dark, opts), ...paletteChecks(p.light, { ...opts, light: true })];
  return all.reduce((a, b) => (b.ratio < a.ratio ? b : a));
}
/** "Very dark navy page, white text, warm yellow pop": a palette in words. */
export function paletteWords(m) { return colourWords(m.page) + ' page, ' + colourWords(m.text) + ' text, ' + colourWords(m.pop) + ' pop'; }

/* ---------- reading and applying ---------- */
const FLOW_COLOURS = ['text', 'bg', 'border', 'accent', 'on', 'bgOn', 'borderOn', 'icon', 'sep'];
const o = (t, k) => { if (!t[k] || typeof t[k] !== 'object') t[k] = {}; return t[k]; };

/** Put a palette on the site's theme (both modes). Colours that followed the old accent or text start following the
    palette again (icons, subtitles, carousel text, header text, flow buttons, pop-up background). Items set to Custom
    keep their own colours. A palette without a light mode (an old saved one) leaves the light mode alone. */
export function applyPalette(theme, p) {
  if (!theme || !p || !p.dark) return theme;
  const d = p.dark, T = theme;
  Object.assign(T, { ink: d.page, panel: d.panel, fg: d.text, heading: d.title, accent: d.pop, hover: d.hover || '', iconColor: '' });
  Object.assign(o(T, 'type'), { subColor: '', textColor: '' });
  Object.assign(o(T, 'sections'), { bg: d.section, bgAlpha: num(d.sectionAlpha, 0.55) });
  Object.assign(o(T, 'header'), { bg: d.header || d.page, bgAlpha: num(d.headerAlpha, 0.88), text: '', link: '', accent: '' });
  Object.assign(o(T, 'slide'), { title: '', text: '', accent: '' });
  Object.assign(o(T, 'modals'), { bg: '' });
  Object.assign(o(T, 'menu'), { bg: '' });
  const f = o(T, 'flow'); FLOW_COLOURS.forEach(k => { if (k in f) f[k] = ''; });
  if (p.light) {
    const L = p.light;
    Object.assign(o(T, 'light'), { ink: L.page, panel: L.panel, fg: L.text, heading: L.title, accent: L.pop, hover: L.hover || '',
      sectionBg: L.section, sectionAlpha: num(L.sectionAlpha, 1), headerBg: L.header || L.page, sub: '', text: '', icon: '' });
  }
  return T;
}

/** The site's current colours as a palette (for "Save my colours as a palette" and to know which palette is in use). */
export function paletteFromTheme(theme, name = '') {
  const T = theme || {}, L = T.light || {}, S = T.sections || {}, H = T.header || {}, pick = (...v) => v.find(hexOk) || '';
  return { name, saved: true,
    dark: { page: pick(T.ink, '#040915'), section: pick(S.bg, T.ink, '#040915'), sectionAlpha: num(S.bgAlpha, 0), panel: pick(T.panel, '#0b1630'),
      header: pick(H.bg, T.ink, '#040915'), headerAlpha: num(H.bgAlpha, 0), title: pick(T.heading, T.fg, '#ffffff'), text: pick(T.fg, '#eef2fa'), pop: pick(T.accent, '#ffc93c'), hover: pick(T.hover) },
    light: { page: pick(L.ink, '#f4f6fb'), section: pick(L.sectionBg, L.ink, '#f4f6fb'), sectionAlpha: num(L.sectionAlpha, 1), panel: pick(L.panel, '#ffffff'),
      header: pick(L.headerBg, L.ink, '#f4f6fb'), title: pick(L.heading, L.fg, '#0b1630'), text: pick(L.fg, '#0b1630'), pop: pick(L.accent, '#0072bc'), hover: pick(L.hover) } };
}
/** A saved palette in the current shape. Old saved palettes ({accent, ink, panel, fg}) only had dark mode colours. */
export function upgradeSaved(pl) {
  if (!pl || typeof pl !== 'object') return null;
  if (pl.dark) return pl;
  if (!hexOk(pl.ink)) return null;
  return { name: pl.name || '', saved: true, light: null,
    dark: { page: pl.ink, section: pl.ink, sectionAlpha: 0, panel: hexOk(pl.panel) ? pl.panel : pl.ink, header: pl.ink, headerAlpha: 0,
      title: hexOk(pl.fg) ? pl.fg : '#ffffff', text: hexOk(pl.fg) ? pl.fg : '#ffffff', pop: hexOk(pl.accent) ? pl.accent : '#ffc93c' } };
}
/** True when the theme shows exactly this palette's main colours now. */
export function inUse(theme, p) {
  if (!p || !p.dark) return false;
  const cur = paletteFromTheme(theme), keys = ['page', 'panel', 'title', 'text', 'pop'];
  const same = (a, b) => keys.every(k => String(a[k] || '').toLowerCase() === String(b[k] || '').toLowerCase());
  return same(cur.dark, p.dark) && (!p.light || same(cur.light, p.light));
}

/* ---------- fine-tuning: lighter or darker, and strength ---------- */
/** A colour made lighter (amount above 0, toward white) or darker (below 0, toward black); -1 to 1. */
export function shade(hex, amount) {
  if (!hexOk(hex)) return hex; const a = clamp(num(amount, 0), -1, 1);
  return a >= 0 ? mix(hex, '#ffffff', a * 0.6) : mix(hex, '#000000', -a * 0.6);
}
const ROLE_PATHS = {
  dark: { page: ['ink'], section: ['sections', 'bg'], panel: ['panel'], header: ['header', 'bg'], title: ['heading'], text: ['fg'], pop: ['accent'] },
  light: { page: ['light', 'ink'], section: ['light', 'sectionBg'], panel: ['light', 'panel'], header: ['light', 'headerBg'], title: ['light', 'heading'], text: ['light', 'fg'], pop: ['light', 'accent'] }
};
/** The strengths that can be changed: how strongly sections, the header and pop-ups show over the page. */
export const STRENGTHS = [
  { id: 'section', label: 'Sections', what: 'How strongly the section colour shows over the page (0 = see-through, the page shows).', dark: ['sections', 'bgAlpha'], light: ['light', 'sectionAlpha'], d: [0.55, 1] },
  { id: 'header', label: 'Header', what: 'How solid the header bar is. In light mode it stays nearly solid so it reads over pictures.', dark: ['header', 'bgAlpha'], light: null, d: [0.88, 0.92] },
  { id: 'modal', label: 'Pop-ups', what: 'How solid pop-up windows are over the page behind them.', dark: ['modals', 'bgAlpha'], light: null, d: [0.88, 0.88] }
];
const getP = (t, path) => path.reduce((a, k) => (a == null ? a : a[k]), t);
function putP(t, path, v) { let a = t; path.slice(0, -1).forEach(k => { if (!a[k] || typeof a[k] !== 'object') a[k] = {}; a = a[k]; }); a[path[path.length - 1]] = v; }
/** Read / write one palette colour on the theme. */
export const roleColour = (theme, mode, role) => { const v = getP(theme || {}, ROLE_PATHS[mode][role]); return hexOk(v) ? v.toLowerCase() : ''; };
export function setRoleColour(theme, mode, role, hex) { if (theme && hexOk(hex) && ROLE_PATHS[mode] && ROLE_PATHS[mode][role]) putP(theme, ROLE_PATHS[mode][role], hex.toLowerCase()); }
export const strengthOf = (theme, mode, s) => { const path = mode === 'light' ? s.light || s.dark : s.dark; return clamp(num(getP(theme || {}, path), s.d[mode === 'light' ? 1 : 0])); };
export function setStrength(theme, mode, s, v) { const path = mode === 'light' ? s.light || s.dark : s.dark; if (theme) putP(theme, path, Math.round(clamp(num(v, 0)) * 100) / 100); }

/** Where the lighter/darker sliders start from: the palette last applied (kept in theme.paletteBase), else the colours
    the site has now. Moving a slider back to the middle gives that colour again. */
export function tuneBase(theme) {
  const b = theme && theme.paletteBase;
  return b && b.dark && b.light ? b : paletteFromTheme(theme);
}
/** Move one lighter/darker slider: stores its place in theme.paletteTune and sets the colour. */
export function tuneColour(theme, mode, role, amount) {
  if (!theme) return '';
  if (!theme.paletteBase || !theme.paletteBase.dark || !theme.paletteBase.light) theme.paletteBase = paletteFromTheme(theme);
  const t = theme.paletteTune = theme.paletteTune && typeof theme.paletteTune === 'object' ? theme.paletteTune : {};
  (t[mode] = t[mode] || {})[role] = clamp(num(amount, 0), -1, 1);
  const base = theme.paletteBase[mode][role], hex = shade(base, amount);
  setRoleColour(theme, mode, role, hex);
  return hex;
}
export const tuneOf = (theme, mode, role) => num(((theme && theme.paletteTune) || {})[mode] && theme.paletteTune[mode][role], 0);

/** Put a palette on the theme and remember it as the start of the sliders (sliders back to the middle). */
export function usePalette(theme, p) {
  applyPalette(theme, p);
  const full = p.light ? p : { ...p, light: paletteFromTheme(theme).light };
  theme.paletteBase = { id: p.id || '', name: p.name || '', dark: { ...full.dark }, light: { ...full.light } };
  theme.paletteTune = {};
  return theme;
}

/** A section's own background, lighter or darker than a start colour (the site's section colour by default). */
export function sectionShade(style, siteSection, amount) {
  if (!style) return '';
  const base = hexOk(style.bgBase) ? style.bgBase : hexOk(siteSection) ? siteSection : '';
  if (!base) return '';
  style.bgBase = base; style.bgShade = clamp(num(amount, 0), -1, 1); style.bg = shade(base, style.bgShade);
  return style.bg;
}
