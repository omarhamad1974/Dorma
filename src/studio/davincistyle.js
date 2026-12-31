/* ================= DA VINCI · PAGE STYLES =================
   A page style made by Da Vinci: one press dresses a whole page. It uses what a page theme uses (rhythm, card and button
   look, a background pattern, a motion level) and adds a look of its own, kept on the page as
     page.look = { name, grounds: ['paper','tint','deep'…], edge, edgeSize, head, hover, anim }
   grounds are roles of the site's own colours (davinci.js TOKENS): the sections take them in turn, words adapt. When the
   site's colours change, the page follows. A section with its own colour, edge or heading look keeps it; openings,
   pictures, videos and the site styles' own parts are left alone.
   The look is a copy on the page, so removing the style from the library changes no page.
   Pure: no DOM. applyLook runs in site.js renderSite. Tested in tests/davincistyle.test.ts. */
import { TOKENS, siteColours, tokenWords, EDGES, ANIMS } from './davinci';
import { canSectionBg, sectionColour, setSectionColour } from './quickbg';
import { cleanBackdrop, BACKDROPS } from './backdrops';
import { snapshot } from './pagethemes';
import { styleOfType } from './stylekit';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const copy = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const one = (v, list, d) => (list.includes(v) ? v : d);
/** The choices a style may use (also what the AI is offered). */
export const STYLE_CHOICES = {
  ground: TOKENS.filter(Boolean),
  edge: EDGES,
  head: ['none', 'gradient', 'marker', 'underline', 'outline', 'cmyk', 'shimmer'],
  hover: ['none', 'lift', 'glow', 'zoom', 'border', 'shine'],
  anim: ANIMS.filter(Boolean),
  rhythm: ['', 'calm', 'bold', 'editorial'],
  card: ['', 'flat', 'outline', 'solid', 'glass', 'shadow', 'accent', 'line', 'lifted', 'print'],
  round: ['', 'sharp', 'soft', 'round', 'pill'],
  space: ['', 'compact', 'roomy'],
  button: ['', 'solid', 'outline', 'glass', 'lifted', 'print', 'pill'],
  backdrop: ['none', ...BACKDROPS.map((b) => b[0])],
  motion: ['subtle', 'standard', 'cinematic'],
};
const C = STYLE_CHOICES;
/** A style with known values only, or null. */
export function cleanStyle(o) {
  if (!isObj(o)) return null;
  const grounds = (Array.isArray(o.grounds) ? o.grounds : []).filter((g) => C.ground.includes(g)).slice(0, 5); if (!grounds.length) return null;
  const bd = cleanBackdrop(isObj(o.backdrop) ? o.backdrop : { kind: o.backdrop, strength: 28 }) || { kind: 'none' };
  return { grounds, edge: one(o.edge, C.edge, 'none'), edgeSize: Math.max(30, Math.min(120, Math.round(+o.edgeSize) || 60)), head: one(o.head, C.head, 'none'), hover: one(o.hover, C.hover, 'none'), anim: one(o.anim, C.anim, 'rise'),
    rhythm: one(o.rhythm, C.rhythm, ''), card: one(o.card, C.card, ''), round: one(o.round, C.round, ''), space: one(o.space, C.space, ''), button: one(o.button, C.button, ''), backdrop: bd, motion: one(o.motion, C.motion, 'standard') };
}
export const styleSig = (s) => JSON.stringify([s.grounds, s.edge, s.card, s.button, s.backdrop.kind, s.head]);
export const isMine = (page) => !!page && /^dv:/.test(page.pageTheme || '') && isObj(page.look);

/** Puts a style on a page. Returns the snapshot to undo it. e: { id, name, style }. */
export function wearStyle(page, e) {
  const s = cleanStyle(e && e.style); if (!s || !isObj(page)) return null;
  const snap = snapshot(page), set = (k, v) => { if (v) page[k] = v; else delete page[k]; };
  set('rhythm', s.rhythm); set('motionLevel', s.motion === 'standard' ? '' : s.motion); delete page.skin;
  const deco = { ...(isObj(page.deco) ? page.deco : {}) }; Object.entries({ cardLook: s.card, cardRound: s.round, cardSpace: s.space, btnLook: s.button }).forEach(([k, v]) => { if (v) deco[k] = v; else delete deco[k]; });
  set('deco', Object.keys(deco).length ? deco : null);
  page.backdrop = copy(s.backdrop);
  page.look = { name: String(e.name || 'Da Vinci style').slice(0, 60), grounds: s.grounds, edge: s.edge, edgeSize: s.edgeSize, head: s.head, hover: s.hover, anim: s.anim };
  page.pageTheme = 'dv:' + (e.id || 'new');
  return snap;
}

/** Full pictures and moving parts stand as they are. */
const ALONE = new Set(['photo', 'hotspots', 'magnifier', 'scratch', 'video', 'marquee', 'logoWall', 'slider3d', 'lottie', 'turn3d', 'hero3d', 'modelHero', 'modelGallery', 'modelTour', 'modelMenu', 'styleDots', 'styleDotsVideo']);
const takes = (s) => isObj(s) && !s.hidden && canSectionBg(s) && !ALONE.has(s.type) && !styleOfType(s.type);
/** The page as it is drawn: its sections (copies) wear the page's look where they have no choice of their own. */
export function applyLook(cfg, page) {
  if (!isMine(page) || !Array.isArray(page.sections)) return page;
  const L = page.look, col = siteColours(cfg && cfg.theme), grounds = (Array.isArray(L.grounds) ? L.grounds : []).filter((g) => col[g]); if (!grounds.length) return page;
  let n = 0;
  return { ...page, sections: page.sections.map((s) => {
    if (!takes(s)) return s;
    const x = copy(s), own = !!sectionColour(s) || (isObj(s.bgPic) && s.bgPic.media), at = n++;
    if (!own) setSectionColour(x, col[grounds[at % grounds.length]]);
    if (L.edge && L.edge !== 'none' && ['edgeTop', 'edgeBottom'].every((k) => !s[k] || s[k] === 'default')) { x.edgeBottom = L.edge; if (!(+s.edgeSize > 0)) x.edgeSize = L.edgeSize; if (at % 2) x.edgeFlip = true; }
    if (!s.headStyle && L.head && L.head !== 'none') x.headStyle = L.head;
    if (!s.cardHover && L.hover && L.hover !== 'none') x.cardHover = L.hover;
    if (L.anim && !(isObj(s.anim) && s.anim.in)) x.anim = { ...(isObj(s.anim) ? s.anim : {}), in: L.anim };
    return x;
  }) };
}

/* ---------- new styles by rule ---------- */
const SETS = [ // grounds that sit well together, with the feel they give
  [['paper', 'tint'], 'Bright'], [['paper', 'soft'], 'Warm'], [['deep', 'panel'], 'Night'], [['paper', 'deep'], 'Contrast'], [['tint', 'paper', 'deep'], 'Dawn'], [['deep', 'deep', 'pop'], 'Spark'],
  [['paper', 'soft', 'second'], 'Colour'], [['second', 'paper'], 'Blueprint'], [['paper', 'pop', 'deep'], 'Poster'], [['soft', 'paper', 'panel'], 'Sunset'], [['tint', 'second', 'paper'], 'Harbour'], [['panel', 'deep', 'soft'], 'Lantern'],
];
const FEEL = [ // cards, corners, buttons, headings, motion that belong together
  { w: 'studio', card: ['flat', 'solid'], round: ['soft', 'round'], button: ['pill', 'solid'], head: ['none', 'underline'], hover: ['lift', 'zoom'], anim: ['rise', 'fade'], motion: ['subtle', 'standard'], edge: ['none', 'curve'], bd: ['none', 'paper', 'glow'], rhythm: ['', 'calm'] },
  { w: 'gazette', card: ['line'], round: ['sharp'], button: ['outline'], head: ['none', 'marker'], hover: ['none', 'border'], anim: ['fade', 'wipe'], motion: ['subtle'], edge: ['none', 'torn'], bd: ['grain', 'linen', 'lines'], rhythm: ['editorial'] },
  { w: 'workshop', card: ['print', 'outline'], round: ['sharp'], button: ['print', 'outline'], head: ['cmyk', 'outline', 'none'], hover: ['border', 'lift'], anim: ['wipe', 'slideLeft'], motion: ['standard'], edge: ['zigzag', 'slant', 'torn'], bd: ['cross', 'rosette', 'dotfade', 'grid'], rhythm: ['bold', ''] },
  { w: 'theatre', card: ['glass', 'shadow'], round: ['round'], button: ['glass', 'lifted'], head: ['shimmer', 'gradient'], hover: ['glow', 'shine'], anim: ['blur', 'scale'], motion: ['cinematic'], edge: ['curveIn', 'wave', 'none'], bd: ['mesh', 'corner', 'none'], rhythm: ['bold', ''] },
  { w: 'garden', card: ['lifted', 'shadow'], round: ['pill', 'round'], button: ['pill', 'lifted'], head: ['none', 'marker', 'gradient'], hover: ['lift', 'zoom'], anim: ['rise', 'stagger'], motion: ['subtle', 'standard'], edge: ['wave', 'curve'], bd: ['waves', 'sunrise', 'dots'], rhythm: ['calm', ''] },
];
export function styleWords(s) {
  const g = [...new Set(s.grounds)].map(tokenWords), bd = BACKDROPS.find((b) => b[0] === s.backdrop.kind);
  return 'Sections in ' + (g.length > 1 ? g.slice(0, -1).join(', ') + ' and ' + g[g.length - 1] : g[0]) + (s.edge !== 'none' ? ', ' + ({ curveIn: 'scooped', wave: 'wavy', curve: 'curved', slant: 'slanted', zigzag: 'zigzag', torn: 'torn paper' }[s.edge]) + ' edges' : '') + (bd ? ', ' + bd[1].toLowerCase().replace('cmyk', 'CMYK') + ' behind' : '') + '.';
}
const STRONG = new Set(['pop', 'second']);
/** Does a style suit a level: Close to mine = light or dark, quiet; Wild = a strong colour and shaped edges. */
export function styleFits(style, level) {
  const strong = style.grounds.some((g) => STRONG.has(g));
  if (level === 'close') return !strong && ['none', 'curve', 'wave'].includes(style.edge) && style.motion !== 'cinematic';
  if (level === 'wild') return strong && style.edge !== 'none';
  return true;
}
/** n new page styles, unlike each other. level: close / fresh / wild. */
export function makeStyles({ n = 3, rng = Math.random, seen = new Set(), level = 'fresh', ok = () => true } = {}) {
  const out = [], used = new Set(), any = (l) => l[Math.floor(rng() * l.length) % l.length];
  for (let t = 0; t < 400 && out.length < n; t++) {
    const [grounds, word] = any(SETS), F = any(FEEL), style = cleanStyle({ grounds, edge: any(F.edge), edgeSize: any([40, 60, 80]), head: any(F.head), hover: any(F.hover), anim: any(F.anim), rhythm: any(F.rhythm), card: any(F.card), round: any(F.round), space: any(['', 'roomy']), button: any(F.button), backdrop: { kind: any(F.bd), strength: any([20, 28, 36]) }, motion: any(F.motion) });
    const sig = styleSig(style); if (seen.has(sig) || !ok({ style }) || (t < 300 && !styleFits(style, level)) || ((used.has(word) || used.has(F.w)) && t < 200)) continue;
    seen.add(sig); used.add(word); used.add(F.w); out.push({ name: word + ' ' + F.w, say: styleWords(style), by: 'rules', style });
  }
  return out;
}

/* ---------- the library ---------- */
export const myStyles = (cfg) => ((cfg && isObj(cfg.davinci) && cfg.davinci.styles) || []).filter((x) => isObj(x) && x.id).map((x) => ({ ...x, style: cleanStyle(x.style) })).filter((x) => x.style);
export function keepStyle(cfg, e, uid) {
  const o = isObj(cfg.davinci) ? cfg.davinci : (cfg.davinci = {}); if (!Array.isArray(o.sections)) o.sections = []; if (!Array.isArray(o.styles)) o.styles = [];
  const style = cleanStyle(e.style), old = o.styles.find((x) => x.style && JSON.stringify(cleanStyle(x.style)) === JSON.stringify(style)); if (old) return old;
  let name = String(e.name || '').trim().slice(0, 60) || 'Da Vinci style', k = 2; const base = name; while (o.styles.some((x) => x.name === name)) name = base + ' ' + k++;
  const x = { id: uid('dy'), name, say: String(e.say || styleWords(style)).slice(0, 200), by: one(e.by, ['rules', 'ai', 'claude'], 'rules'), at: new Date().toISOString(), style }; o.styles.push(x); return x;
}
/** Small drawing: the grounds as bands with cards on them. */
export function styleDrawing(style, theme) {
  const c = siteColours(theme), l = [0, 1, 2].map((i) => c[style.grounds[i % style.grounds.length]]), r = { sharp: 0, soft: 1.5, round: 3, pill: 5 }[style.round] ?? 2;
  const edge = ({ wave: `q15 -8 30 0t30 0 30 0 30 0`, curve: `q60 -14 120 0`, curveIn: `q60 14 120 0`, slant: `l120 -8`, zigzag: Array.from({ length: 12 }, () => 'l5 -5l5 5').join(''), torn: Array.from({ length: 10 }, (_, i) => `l12 ${i % 2 ? 3 : -3}`).join('') }[style.edge] || 'h120');
  return `<svg viewBox="0 0 120 80" aria-hidden="true" preserveAspectRatio="xMidYMid slice">${l.map((f, i) => `<path d="M0 ${i * 27 + (i ? 0 : -10)}${i ? edge : 'h120'}V90H0z" fill="${f}"/>`).join('')}${l.map((_, i) => [10, 45, 80].map((x) => `<rect x="${x}" y="${i * 27 + 9}" width="30" height="12" rx="${r}" fill="#fff" fill-opacity=".55" stroke="${c.pop}" stroke-width="${style.card === 'outline' || style.card === 'print' ? 1 : 0.3}"/>`).join('')).join('')}</svg>`;
}
