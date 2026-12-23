/* "Where each colour goes" (Design → Colours → Show me): the colour roles of the site, where each is stored for dark
   and light mode, and which part of the sample page each one paints. Pure: no DOM, so tests can import it.
   The rules follow core.js applyTheme / lightTheme and textlook.js globalText: an empty colour follows another one. */

const hexOk = v => typeof v === 'string' && /^#[\da-f]{6}$/i.test(v);
const num = (v, d) => (v === '' || v == null || isNaN(+v) ? d : +v);

/** The colours shown in the window, in list order. `dark` / `light` are paths in cfg.theme; `alpha` (when there is one)
    is the strength that must be above 0 for the colour to show; `follows` names the role used when the colour is empty. */
export const ROLES = [
  { id: 'ink', label: 'Page background', what: 'The colour behind everything. Sections and the header show it too when they have no colour of their own.',
    dark: ['ink'], light: ['light', 'ink'] },
  { id: 'panel', label: 'Panels and cards', what: 'Boxes that sit on top of the page: cards, pop-ups, flow detail boxes, the wish list and the phone bottom menu.',
    dark: ['panel'], light: ['light', 'panel'] },
  { id: 'accent', label: 'Accent', what: 'The colour that invites a click: the glow and edge of buttons, highlighted words (between *stars*), the number before a small line, the active step of a flow, links, and icons that have no colour of their own.',
    dark: ['accent'], light: ['light', 'accent'] },
  { id: 'fg', label: 'Base text', what: 'Menu links, words on buttons, labels and thin lines. Headings, small lines and paragraphs use it too when they have no colour of their own.',
    dark: ['fg'], light: ['light', 'fg'] },
  { id: 'heading', label: 'Headings', what: 'Section titles, card titles and pop-up titles.', follows: 'fg',
    dark: ['heading'], light: ['light', 'heading'] },
  { id: 'sub', label: 'Small lines above titles', what: 'The small line above a title.', follows: 'fg', soft: true,
    dark: ['type', 'subColor'], light: ['light', 'sub'] },
  { id: 'text', label: 'Paragraph text', what: 'Paragraphs in sections, cards and pop-ups.', follows: 'fg', soft: true,
    dark: ['type', 'textColor'], light: ['light', 'text'] },
  { id: 'icon', label: 'Icons', what: 'Icons in cards, services and flows. A service with its own colour keeps it.', follows: 'accent',
    dark: ['iconColor'], light: ['light', 'icon'] },
  { id: 'section', label: 'Section background', what: 'A band of colour behind every section. Each section can have its own.', follows: 'ink',
    dark: ['sections', 'bg'], light: ['light', 'sectionBg'], alphaDark: ['sections', 'bgAlpha'] },
  { id: 'header', label: 'Header background', what: 'The bar at the top with the logo and the menu. Over a carousel it stays see-through.', follows: 'ink',
    dark: ['header', 'bg'], light: ['light', 'headerBg'], alphaDark: ['header', 'bgAlpha'], alphaLight: ['header', 'bgAlpha'] }
];
export const ROLE = Object.fromEntries(ROLES.map(r => [r.id, r]));

/** The parts of the sample page, with words for the label on each. */
export const PARTS = {
  page: 'Page', header: 'Header', menu: 'Menu links', section: 'Section', eyebrow: 'Small line above the title', eyebrowNum: 'Small line number',
  heading: 'Heading', text: 'Paragraph', highlight: 'Highlighted words', button: 'Button edge and glow', buttonText: 'Button words',
  flowActive: 'Active flow step', flowStep: 'Flow step', line: 'Lines', card: 'Card', cardIcon: 'Icon', cardTitle: 'Card title',
  cardText: 'Card text', modal: 'Pop-up', modalTitle: 'Pop-up title'
};

const get = (o, path) => path.reduce((a, k) => (a == null ? a : a[k]), o);
function put(o, path, v) { let a = o; path.slice(0, -1).forEach(k => { if (!a[k] || typeof a[k] !== 'object') a[k] = {}; a = a[k]; }); a[path[path.length - 1]] = v; }

const LIGHT_BASE = { ink: '#f4f6fb', panel: '#ffffff', fg: '#0b1630', accent: '#0072bc' };

/** The colour stored for a role in a mode ('' when it follows another). Base colours in light mode fall back to Dorma's. */
export function getColour(theme, id, mode = 'dark') {
  const r = ROLE[id]; if (!r) return '';
  const v = get(theme || {}, mode === 'light' ? r.light : r.dark);
  if (hexOk(v)) return v.toLowerCase();
  return mode === 'light' && LIGHT_BASE[id] ? LIGHT_BASE[id] : '';
}
/** Store a colour ('' clears an optional one so it follows again). */
export function setColour(theme, id, mode, hex) {
  const r = ROLE[id]; if (!r || !theme) return;
  if (hex !== '' && !hexOk(hex)) return;
  if (hex === '' && !r.follows) return; // base colours can't be emptied
  put(theme, mode === 'light' ? r.light : r.dark, hex === '' ? '' : hex.toLowerCase());
}
/** The strength path of a role in a mode, or null when it has none. */
export const alphaPath = (id, mode) => { const r = ROLE[id]; return r ? (mode === 'light' ? r.alphaLight : r.alphaDark) || null : null; };
/** True when a role has a colour but it can't be seen because its strength is 0 (a see-through header or section). */
export function seeThrough(theme, id, mode) {
  const p = alphaPath(id, mode); if (!p) return false;
  return num(get(theme || {}, p), 0) <= 0;
}
/** Make a see-through role solid (strength 1). */
export function makeSolid(theme, id, mode) { const p = alphaPath(id, mode); if (p && theme) put(theme, p, 1); }

/** Which role really paints a role's place: itself when set (and visible), else what it follows. */
export function effectiveRole(theme, id, mode) {
  const r = ROLE[id]; if (!r) return id;
  if (!r.follows) return id;
  const own = getColour(theme, id, mode);
  if (!own) return effectiveRole(theme, r.follows, mode);
  if (id === 'header' && mode === 'light') return seeThrough(theme, id, mode) ? 'ink' : id;
  if (seeThrough(theme, id, mode)) return effectiveRole(theme, r.follows, mode);
  return id;
}
/** Light mode header: lightTheme uses headerBg, else the light page colour, at the dark header's strength. */
function headerPainter(theme, mode) {
  if (mode === 'light') { if (seeThrough(theme, 'header', mode)) return 'ink'; return getColour(theme, 'header', mode) ? 'header' : 'ink'; }
  return effectiveRole(theme, 'header', mode);
}

/** Every part of the sample → the role whose colour it shows. */
export function painters(theme, mode = 'dark') {
  const e = id => effectiveRole(theme, id, mode);
  return {
    page: 'ink', header: headerPainter(theme, mode), menu: 'fg', section: e('section'),
    eyebrow: e('sub'), eyebrowNum: 'accent', heading: e('heading'), text: e('text'), highlight: 'accent',
    button: 'accent', buttonText: 'fg', flowActive: 'accent', flowStep: 'fg', line: 'fg',
    card: 'panel', cardIcon: e('icon'), cardTitle: e('heading'), cardText: e('text'), modal: 'panel', modalTitle: e('heading')
  };
}
/** The parts a role paints in a mode. */
export function partsOf(theme, id, mode) { const p = painters(theme, mode); return Object.keys(p).filter(k => p[k] === id); }

function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; }

/** The colours the sample page uses (CSS values), like applyTheme does for the site. */
export function sampleColours(theme, mode = 'dark') {
  const t = theme || {}, light = mode === 'light', c = id => getColour(t, id, mode);
  const fg = c('fg') || '#eef2fa', accent = c('accent') || '#ffc93c', ink = c('ink') || '#040915', panel = c('panel') || '#0b1630';
  const muted = rgba(fg, light ? Math.max(0.62, num(t.mutedOpacity, 0.66)) : num(t.mutedOpacity, 0.66));
  const line = rgba(fg, light ? Math.max(0.16, num(t.lineOpacity, 0.14)) : num(t.lineOpacity, 0.14));
  const show = id => effectiveRole(t, id, mode) === id;
  const sa = light ? 1 : Math.max(0, Math.min(1, num(get(t, ['sections', 'bgAlpha']), 0)));
  const ha = Math.max(0, Math.min(1, num(get(t, ['header', 'bgAlpha']), 0)));
  const hp = headerPainter(t, mode);
  return {
    ink, panel, fg, accent, muted, line,
    heading: show('heading') ? c('heading') : fg,
    sub: show('sub') ? c('sub') : muted,
    text: show('text') ? c('text') : muted,
    icon: show('icon') ? c('icon') : accent,
    section: show('section') ? rgba(c('section'), light ? 1 : sa) : 'transparent',
    header: hp === 'header' ? rgba(c('header'), ha) : light && ha > 0 ? rgba(ink, ha) : 'transparent',
    accentSoft: rgba(accent, 0.12), accentLine: rgba(accent, 0.55), accentGlow: rgba(accent, 0.5)
  };
}

/** A short line under a role: what it follows when empty, or why it can't be seen. */
export function roleNote(theme, id, mode) {
  const r = ROLE[id]; if (!r) return '';
  if (r.follows && !getColour(theme, id, mode)) return 'Empty: uses ' + ROLE[r.follows].label + (r.soft ? ' (a little softer)' : '');
  if (seeThrough(theme, id, mode)) return 'See-through now, so this colour does not show.';
  return '';
}
