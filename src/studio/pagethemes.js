/* ================= PAGE THEMES =================
   Pages → a page → Page theme. One press gives ONE page a whole look, built from what the site already has
   (it never duplicates them): Page rhythm (rhythm.js), the page's card and button look (page.deco), a section
   background for the page (page.backdrop, backdrops.js) and a motion level for the page (page.motionLevel,
   motionlevel.js). Colours and fonts stay the site's (Moods change those for the whole site).
   applyPageTheme returns an Undo snapshot; "Back to site style" (clearPageTheme) takes every part of it away again.
   A section's own settings always win over the page theme. Pure: no DOM. Tested in tests/pagethemes.test.ts. */

import { cleanBackdrop } from './backdrops';

/** id, name, one line, and what it sets. */
export const PAGE_THEMES = [
  { id: 'calm', label: 'Calm studio', say: 'Soft tint on every second section, flat cards, paper texture, quiet motion.',
    set: { rhythm: 'calm', deco: { cardLook: 'flat', cardRound: 'soft', cardSpace: 'roomy', btnLook: 'pill' }, backdrop: { kind: 'paper', strength: 30 }, motionLevel: 'subtle' } },
  { id: 'print', label: 'Print shop', say: 'Strong rhythm, print-style cards and buttons, CMYK rosette dots.',
    set: { rhythm: 'bold', deco: { cardLook: 'print', cardRound: 'sharp', cardSpace: '', btnLook: 'print' }, backdrop: { kind: 'rosette', strength: 30 }, motionLevel: 'standard' } },
  { id: 'editorial', label: 'Editorial', say: 'Headings beside the content, open rows, fine grain, calm fades.',
    set: { rhythm: 'editorial', deco: { cardLook: 'line', cardRound: 'sharp', cardSpace: 'roomy', btnLook: 'outline' }, backdrop: { kind: 'grain', strength: 22 }, motionLevel: 'subtle' } },
  { id: 'showcase', label: 'Showcase', say: 'Big headings, glass cards, soft colour lights, cinematic motion.',
    set: { rhythm: 'bold', deco: { cardLook: 'glass', cardRound: 'round', cardSpace: 'roomy', btnLook: 'glass' }, backdrop: { kind: 'mesh', strength: 40 }, motionLevel: 'cinematic' } },
  { id: 'blueprint', label: 'Blueprint', say: 'Outline cards on a fine grid, square corners, standard motion.',
    set: { rhythm: 'calm', deco: { cardLook: 'outline', cardRound: 'sharp', cardSpace: 'compact', btnLook: 'outline' }, backdrop: { kind: 'grid', strength: 18 }, motionLevel: 'standard' } },
  { id: 'warm', label: 'Warm glow', say: 'Soft shadows, rounded cards, a glow of the pop colour, gentle motion.',
    set: { rhythm: 'calm', deco: { cardLook: 'shadow', cardRound: 'round', cardSpace: 'roomy', btnLook: 'lifted' }, backdrop: { kind: 'glow', strength: 35 }, motionLevel: 'subtle' } },
  { id: 'press', label: 'On press', say: 'White paper, ink colours, big bold titles, pictures that print in. Made for print and production pages.',
    set: { rhythm: '', deco: { cardLook: 'print', cardRound: 'sharp', cardSpace: 'roomy', btnLook: 'pill' }, backdrop: { kind: 'none' }, motionLevel: 'standard', skin: 'press' } },
  { id: 'street', label: 'On the street', say: 'Dark, huge and wide: giant titles, full-screen pictures and pop-ups. Made for signage, outdoor and events.',
    set: { rhythm: '', deco: { cardLook: 'flat', cardRound: 'sharp', cardSpace: 'roomy', btnLook: '' }, backdrop: { kind: 'none' }, motionLevel: 'standard', skin: 'street' } },
  { id: 'table', label: 'On the table', say: 'Friendly and hands-on: big round titles, solid colour parts, soft pop-ups. Made for agency and client need pages.',
    set: { rhythm: '', deco: { cardLook: 'solid', cardRound: 'pill', cardSpace: 'roomy', btnLook: 'pill' }, backdrop: { kind: 'none' }, motionLevel: 'standard', skin: 'table' } },
  { id: 'screen', label: 'On screen', say: 'Dark and cinematic: a turning cube of pictures, scenes, spotlights. Made for the agency, film and photography.',
    set: { rhythm: '', deco: { cardLook: 'glass', cardRound: 'soft', cardSpace: 'roomy', btnLook: '' }, backdrop: { kind: 'none' }, motionLevel: 'standard', skin: 'screen' } },
  { id: 'show', label: 'On show', say: 'Light and spacious like a product launch, with 3D models. Made for exhibitions, displays and packaging.',
    set: { rhythm: '', deco: { cardLook: 'solid', cardRound: 'round', cardSpace: 'roomy', btnLook: 'pill' }, backdrop: { kind: 'none' }, motionLevel: 'standard', skin: 'show' } },
  { id: 'wall', label: 'On the wall', say: 'Loud print colours, simple shapes, posters that break and slide. Made for campaigns, offers and events.',
    set: { rhythm: '', deco: { cardLook: 'solid', cardRound: 'sharp', cardSpace: 'roomy', btnLook: '' }, backdrop: { kind: 'none' }, motionLevel: 'standard', skin: 'wall' } },
  { id: 'cover', label: 'On the cover', say: 'Calm and elegant like a printed magazine. Made for corporate clients, case studies and news.',
    set: { rhythm: '', deco: { cardLook: 'line', cardRound: 'sharp', cardSpace: 'roomy', btnLook: 'outline' }, backdrop: { kind: 'none' }, motionLevel: 'standard', skin: 'cover' } },
  { id: 'quiet', label: 'Quiet and still', say: 'No rhythm, flat cards, no background, nothing moves. Good for long reading.',
    set: { rhythm: '', deco: { cardLook: 'flat', cardRound: 'soft', cardSpace: '', btnLook: 'pill' }, backdrop: { kind: 'none' }, motionLevel: 'static' } },
];
const KEYS = ['rhythm', 'deco', 'backdrop', 'motionLevel', 'pageTheme', 'skin', 'look']; // look: a Da Vinci page style (davincistyle.js); skin: a look that also dresses the header and pop-ups (tablesite.js applySkin; stylekit.js holds the site styles)
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const copy = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));

export const themeOf = (id) => PAGE_THEMES.find((t) => t.id === id) || null;

/** The page's parts a theme touches, as they are now (for Undo). */
export function snapshot(page) { const s = {}; KEYS.forEach((k) => { s[k] = copy(page[k]); }); return s; }
/** Puts a snapshot back. */
export function restore(page, snap) { KEYS.forEach((k) => { if (snap[k] === undefined) delete page[k]; else page[k] = copy(snap[k]); }); }

/** Gives a page a theme. Returns the snapshot to undo it (or null for an unknown theme). */
export function applyPageTheme(page, id) {
  const t = themeOf(id); if (!t || !isObj(page)) return null;
  const snap = snapshot(page);
  if (t.set.rhythm) page.rhythm = t.set.rhythm; else delete page.rhythm;
  const deco = { ...(isObj(page.deco) ? page.deco : {}) };
  Object.entries(t.set.deco).forEach(([k, v]) => { if (v) deco[k] = v; else delete deco[k]; });
  if (Object.keys(deco).length) page.deco = deco; else delete page.deco;
  page.backdrop = cleanBackdrop(t.set.backdrop) || { kind: 'none' };
  if (t.set.motionLevel && t.set.motionLevel !== 'standard') page.motionLevel = t.set.motionLevel; else delete page.motionLevel;
  if (t.set.skin) page.skin = t.set.skin; else delete page.skin;
  page.pageTheme = t.id; delete page.look;
  return snap;
}
/** "Back to site style": the page follows the site again for everything a theme sets. Returns the Undo snapshot. */
export function clearPageTheme(page) {
  const snap = snapshot(page);
  ['rhythm', 'backdrop', 'motionLevel', 'pageTheme', 'skin', 'look'].forEach((k) => delete page[k]);
  if (isObj(page.deco)) { ['cardLook', 'cardRound', 'cardSpace', 'btnLook'].forEach((k) => delete page.deco[k]); if (!Object.values(page.deco).some((v) => v !== '' && v != null)) delete page.deco; }
  return snap;
}
/** Has the page been changed by hand since its theme was applied? (any of the theme's parts differ) */
export function themeChanged(page) {
  const t = page && themeOf(page.pageTheme); if (!t) return false;
  if ((page.rhythm || '') !== (t.set.rhythm || '')) return true;
  if ((page.motionLevel || 'standard') !== (t.set.motionLevel || 'standard')) return true;
  if (!isObj(page.backdrop) || page.backdrop.kind !== t.set.backdrop.kind) return true;
  const d = isObj(page.deco) ? page.deco : {};
  return Object.entries(t.set.deco).some(([k, v]) => (d[k] || '') !== (v || ''));
}
/** Words for the page's theme: its name, "(changed)" when edited by hand, or "Site style". */
export function themeWords(page) {
  const t = page && themeOf(page.pageTheme); if (!t) return page && isObj(page.look) && /^dv:/.test(page.pageTheme || '') ? page.look.name + ' (made by Da Vinci)' : 'Site style';
  return t.label + (themeChanged(page) ? ' (changed)' : '');
}
