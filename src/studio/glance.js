/* ================= SITE AT A GLANCE =================
   Design → Whole look → "Site at a glance": every choice that changes the whole site, one dropdown each, on one screen.
   Each row reads and writes the same keys as its own Design tab (no new data), so the topic tabs keep the detail.
   Pure: no DOM, so tests/glance.test.ts can check it. The card is drawn by glancepanel.js. */
import { OPT } from './data';
import { PALETTES, inUse, usePalette } from './palettes';
import { PRESETS, SCALE_DEFAULTS } from './typescale';
import { TONE_OPTIONS } from './modeltone';
import { MOTION_LEVELS } from './motionlevel';
import { BACKDROP_OPTIONS, BACKDROP_DEFAULTS } from './backdrops';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const box = (o, k) => { if (!isObj(o[k])) o[k] = {}; return o[k]; };
const theme = (cfg) => box(cfg, 'theme');
const deco = (cfg) => box(box(cfg, 'motion'), 'deco');
const str = (v) => (v == null ? '' : String(v));
const fonts = () => (OPT.fonts || []).map((f) => [f, f]);
/** "" when top and bottom edges differ: the row then shows "Different top and bottom". */
const MIXED = '__mixed';
const CUSTOM = '__own';

/**
 * The rows, in screen order. Each: id, label, tab (Design tab with the detail), group, options [[value, words]],
 * get(cfg) → value, set(cfg, value), ov (overrides.js kind for "N places use their own"), theme (re-apply the theme).
 */
export const GLANCE_ROWS = [
  { id: 'palette', group: 'Colours and text', label: 'Colours (palette for dark and light mode)', tab: 'theme', theme: true,
    options: () => [[CUSTOM, 'Your own colours'], ...PALETTES.map((p) => [p.id, p.name])],
    get: (cfg) => (PALETTES.find((p) => inUse(theme(cfg), p)) || {}).id || CUSTOM,
    set: (cfg, v) => { const p = PALETTES.find((x) => x.id === v); if (p) usePalette(theme(cfg), p); } },
  { id: 'display', group: 'Colours and text', label: 'Titles font', tab: 'text', theme: true, options: fonts,
    get: (cfg) => str(theme(cfg).display), set: (cfg, v) => { if (v) theme(cfg).display = v; } },
  { id: 'body', group: 'Colours and text', label: 'Text font', tab: 'text', theme: true, options: fonts,
    get: (cfg) => str(theme(cfg).body), set: (cfg, v) => { if (v) theme(cfg).body = v; } },
  { id: 'scale', group: 'Colours and text', label: 'Title and text sizes', tab: 'text', theme: true, ov: 'textLook',
    options: () => [['', 'As designed'], ...PRESETS.map((p) => [p.id, p.label + ': ' + p.hint.toLowerCase()])],
    get: (cfg) => str((isObj(theme(cfg).type) && isObj(theme(cfg).type.scale) && theme(cfg).type.scale.preset) || ''),
    set: (cfg, v) => { const t = box(theme(cfg), 'type'); t.scale = { ...SCALE_DEFAULTS, ...(isObj(t.scale) ? t.scale : {}), preset: v }; } },
  { id: 'cardLook', group: 'Cards and buttons', label: 'Card look', tab: 'cards', ov: 'decoLook', theme: true,
    options: () => OPT.cardLook, get: (cfg) => str(deco(cfg).cardLook), set: (cfg, v) => { deco(cfg).cardLook = v; } },
  { id: 'cardRound', group: 'Cards and buttons', label: 'Card corners', tab: 'cards', ov: 'decoLook', theme: true,
    options: () => OPT.cardRound, get: (cfg) => str(deco(cfg).cardRound), set: (cfg, v) => { deco(cfg).cardRound = v; } },
  { id: 'cardDesc', group: 'Cards and buttons', label: 'Short descriptions on cards', tab: 'cards', ov: 'decoLook', theme: true,
    options: () => OPT.cardDesc, get: (cfg) => str(deco(cfg).cardDesc), set: (cfg, v) => { deco(cfg).cardDesc = v; } },
  { id: 'btnLook', group: 'Cards and buttons', label: 'Button look', tab: 'buttons', ov: 'decoLook', theme: true,
    options: () => OPT.btnLook, get: (cfg) => str(deco(cfg).btnLook), set: (cfg, v) => { deco(cfg).btnLook = v; } },
  { id: 'waIcon', group: 'Cards and buttons', label: 'WhatsApp icon on buttons that open WhatsApp', tab: 'buttons', theme: true,
    options: () => OPT.waIcon, get: (cfg) => str(deco(cfg).waIcon), set: (cfg, v) => { deco(cfg).waIcon = v; } },
  { id: 'backdrop', group: 'Sections', label: 'Section background (texture, pattern or gradient)', tab: 'layout', ov: 'backdrop', theme: true,
    options: () => BACKDROP_OPTIONS,
    get: (cfg) => { const b = box(theme(cfg), 'sections').backdrop; return isObj(b) ? str(b.kind) : ''; },
    set: (cfg, v) => { const S = box(theme(cfg), 'sections'); S.backdrop = { ...BACKDROP_DEFAULTS, ...(isObj(S.backdrop) ? S.backdrop : {}), kind: v }; } },
  { id: 'edges', group: 'Sections', label: 'Section edges (top and bottom)', tab: 'layout', theme: true,
    options: (cfg) => { const o = OPT.edgeShapes || []; return glanceRow('edges').get(cfg) === MIXED ? [[MIXED, 'Different top and bottom'], ...o] : o; },
    get: (cfg) => { const S = box(theme(cfg), 'sections'), t = str(S.edgeTop) || 'none', b = str(S.edgeBottom) || 'none'; return t === b ? t : MIXED; },
    set: (cfg, v) => { if (v === MIXED) return; const S = box(theme(cfg), 'sections'); S.edgeTop = v; S.edgeBottom = v; } },
  { id: 'level', group: 'Pictures and motion', label: 'How much the site moves', tab: 'motion', theme: true,
    options: () => MOTION_LEVELS, get: (cfg) => str(box(cfg, 'motion').level), set: (cfg, v) => { box(cfg, 'motion').level = v; } },
  { id: 'modelTone', group: 'Pictures and motion', label: 'Colours of 3D objects', tab: 'pictures', theme: true,
    options: () => TONE_OPTIONS, get: (cfg) => str(theme(cfg).modelTone), set: (cfg, v) => { theme(cfg).modelTone = v; } },
  { id: 'captions', group: 'Pictures and motion', label: 'Captions under pictures and videos', tab: 'pictures', ov: 'captions', theme: true,
    options: () => [['show', 'Show'], ['hide', 'Hide']],
    get: (cfg) => (theme(cfg).captions === 'hide' ? 'hide' : 'show'), set: (cfg, v) => { theme(cfg).captions = v === 'hide' ? 'hide' : 'show'; } },
  { id: 'numbers', group: 'Pictures and motion', label: 'Numbering (01, 02… on counters, steps and badges)', tab: 'site',
    options: () => [['hide', 'Hide'], ['show', 'Show']],
    get: (cfg) => (box(cfg, 'site').showNumbers ? 'show' : 'hide'), set: (cfg, v) => { box(cfg, 'site').showNumbers = v === 'show'; } },
];

export const GLANCE_GROUPS = [...new Set(GLANCE_ROWS.map((r) => r.group))];
export function glanceRow(id) { return GLANCE_ROWS.find((r) => r.id === id) || null; }

/** Every row with its options and current value, ready to draw. A value the list doesn't know is added as "Now: …". */
export function glanceRows(cfg) {
  return GLANCE_ROWS.map((r) => {
    const value = r.get(cfg), options = (r.options(cfg) || []).map((o) => (Array.isArray(o) ? [str(o[0]), str(o[1])] : [str(o), str(o)]));
    if (!options.some((o) => o[0] === value)) options.unshift([value, 'Now: ' + (value || 'as designed')]);
    return { id: r.id, group: r.group, label: r.label, tab: r.tab, ov: r.ov || '', theme: !!r.theme, value, options };
  });
}

/** Sets one row. Returns true when something changed. */
export function setGlance(cfg, id, value) {
  const r = glanceRow(id);
  if (!r || !isObj(cfg)) return false;
  const before = JSON.stringify(r.get(cfg));
  r.set(cfg, str(value));
  return JSON.stringify(r.get(cfg)) !== before;
}

export { MIXED as GLANCE_MIXED, CUSTOM as GLANCE_OWN };
