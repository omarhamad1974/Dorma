/* ================= SECTION BACKGROUNDS (backdrops) =================
   A still background drawn behind a section's content: textures (paper, grain, linen), patterns (dots, grid, lines,
   checks, crosses, plus signs, waves), gradients (soft glow, two-colour, corner light, sunrise, mesh) and halftone
   (dot fade, CMYK rosette, halftone corner). Pure CSS (gradients and small SVG pictures in data: addresses), nothing
   to download, nothing that moves, so it costs nothing and never slows the page.
   Levels: a section's own `sec.backdrop` → its page's `page.backdrop` (a page theme can set it) → the site's
   `theme.sections.backdrop` → none. It sits under a section's animated background effect (bgfx), so both show.
   Heroes, carousels, banners, photos and videos never get one from the page or site, only their own.
   One backdrop: { kind, color, color2, strength 0–100, size 50–200, angle } ('' color = the site's pop colour / title colour).
   Pure: no DOM. Tested in tests/backdrops.test.ts. */

export const BACKDROP_GROUPS = [
  ['texture', 'Textures'],
  ['pattern', 'Patterns'],
  ['gradient', 'Gradients'],
  ['halftone', 'Halftone'],
];
/** id, words, group. */
export const BACKDROPS = [
  ['paper', 'Paper fibre', 'texture'],
  ['grain', 'Film grain', 'texture'],
  ['linen', 'Linen weave', 'texture'],
  ['dots', 'Dots', 'pattern'],
  ['grid', 'Grid', 'pattern'],
  ['lines', 'Diagonal lines', 'pattern'],
  ['checks', 'Checks', 'pattern'],
  ['plus', 'Plus signs', 'pattern'],
  ['cross', 'Crop marks', 'pattern'],
  ['waves', 'Wavy lines', 'pattern'],
  ['glow', 'Soft glow', 'gradient'],
  ['duo', 'Two-colour sweep', 'gradient'],
  ['corner', 'Corner light', 'gradient'],
  ['sunrise', 'Sunrise from below', 'gradient'],
  ['mesh', 'Mesh (three soft lights)', 'gradient'],
  ['dotfade', 'Dot fade', 'halftone'],
  ['rosette', 'CMYK rosette', 'halftone'],
  ['htcorner', 'Halftone corner', 'halftone'],
];
export const BACKDROP_OPTIONS = [['', 'None'], ...BACKDROPS.map(([id, label, g]) => [id, (BACKDROP_GROUPS.find((x) => x[0] === g) || [])[1] + ': ' + label])];
export const BACKDROP_DEFAULTS = { kind: '', color: '', color2: '', strength: 35, size: 100, angle: 135 };
const KINDS = new Set(BACKDROPS.map((b) => b[0]));
const NO_INHERIT = new Set(['hero', 'heroCarousel', 'hero3d', 'forCover', 'spotCover', 'pageBanner', 'banner', 'photo', 'video', 'slider3d', 'lottie', 'marquee', 'block']);
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const hexOk = (v) => typeof v === 'string' && /^#([\da-f]{3}|[\da-f]{6})$/i.test(v);
const clamp = (v, a, b, d) => { const n = +v; return v === '' || v == null || isNaN(n) ? d : Math.max(a, Math.min(b, n)); };

/** A backdrop with every key valid, or null when it has no known kind. 'none' = switched off here. */
export function cleanBackdrop(o) {
  if (!isObj(o)) return null;
  if (o.kind === 'none') return { kind: 'none' };
  if (!KINDS.has(o.kind)) return null;
  return { kind: o.kind, color: hexOk(o.color) ? o.color : '', color2: hexOk(o.color2) ? o.color2 : '',
    strength: clamp(o.strength, 0, 100, 35), size: clamp(o.size, 50, 200, 100), angle: clamp(o.angle, 0, 360, 135) };
}

/** The backdrop a section uses and where it comes from: { bd, from: 'section'|'page'|'site'|'' }. bd null = none. */
export function backdropFor(cfg, sec, page) {
  const own = cleanBackdrop(sec && sec.backdrop);
  if (own) return own.kind === 'none' ? { bd: null, from: 'section' } : { bd: own, from: 'section' };
  if (!sec || NO_INHERIT.has(sec.type)) return { bd: null, from: '' };
  const pg = cleanBackdrop(page && page.backdrop);
  if (pg) return pg.kind === 'none' ? { bd: null, from: 'page' } : { bd: pg, from: 'page' };
  const site = cleanBackdrop(cfg && cfg.theme && cfg.theme.sections && cfg.theme.sections.backdrop);
  if (site && site.kind !== 'none') return { bd: site, from: 'site' };
  return { bd: null, from: '' };
}

/** Does this section or page use its own backdrop (or "None here") instead of the site's? Heroes and the like never follow the site, so they don't count. */
export const ownBackdrop = (o) => !!cleanBackdrop(o && o.backdrop) && !NO_INHERIT.has(o.type);
/** Every page and section follows the site's backdrop again (heroes and the like keep what they chose). Returns how many changed. */
export function followSiteBackdrop(cfg) {
  let n = 0;
  const clear = (o) => { if (ownBackdrop(o)) { delete o.backdrop; n++; } };
  ((cfg && cfg.pages) || []).forEach((p) => { if (!p) return; clear(p); (p.sections || []).forEach(clear); });
  ((cfg && cfg.modals) || []).forEach((m) => { if (m) (m.sections || []).forEach(clear); });
  return n;
}

const enc = (svg) => 'url("data:image/svg+xml,' + encodeURIComponent(svg).replace(/'/g, '%27') + '")';
/* Colours inside SVG pictures can't read CSS variables: a hex is used, else a neutral grey that the layer's opacity softens. */
const solid = (c, d = '#808080') => (hexOk(c) ? c : d);

/**
 * CSS for a backdrop: { image, size, position, repeat, blend }. Colours: c1 = color or var(--accent), c2 = color2 or var(--fg).
 * Strength becomes the layer's opacity (set separately, opacity()).
 */
export function backdropCss(bd) {
  const b = cleanBackdrop(bd); if (!b || b.kind === 'none') return null;
  const c1 = b.color || 'var(--accent)', c2 = b.color2 || 'var(--fg, #ffffff)', s = b.size / 100, a = b.angle;
  const px = (n) => Math.round(n * s) + 'px';
  const h1 = solid(b.color, '#888888'), h2 = solid(b.color2, '#888888');
  switch (b.kind) {
    case 'paper': return { image: enc(`<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.012 .9' numOctaves='3' seed='4'/><feColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 .55 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`), size: px(220), repeat: 'repeat', position: '0 0', blend: 'overlay' };
    case 'grain': return { image: enc(`<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 .7 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`), size: px(160), repeat: 'repeat', position: '0 0', blend: 'overlay' };
    case 'linen': return { image: `repeating-linear-gradient(0deg, ${c2} 0 1px, transparent 1px ${px(4)}), repeating-linear-gradient(90deg, ${c2} 0 1px, transparent 1px ${px(5)})`, size: 'auto', repeat: 'repeat', position: '0 0', blend: 'soft-light' };
    case 'dots': return { image: `radial-gradient(${c1} ${(1.4 * s).toFixed(1)}px, transparent ${(1.6 * s).toFixed(1)}px)`, size: px(22) + ' ' + px(22), repeat: 'repeat', position: '0 0', blend: 'normal' };
    case 'grid': return { image: `linear-gradient(${c1} 1px, transparent 1px), linear-gradient(90deg, ${c1} 1px, transparent 1px)`, size: px(40) + ' ' + px(40), repeat: 'repeat', position: '-1px -1px', blend: 'normal' };
    case 'lines': return { image: `repeating-linear-gradient(${a}deg, ${c1} 0 1px, transparent 1px ${px(14)})`, size: 'auto', repeat: 'repeat', position: '0 0', blend: 'normal' };
    case 'checks': return { image: `conic-gradient(${c1} 25%, transparent 0 50%, ${c1} 0 75%, transparent 0)`, size: px(48) + ' ' + px(48), repeat: 'repeat', position: '0 0', blend: 'normal' };
    case 'plus': return { image: enc(`<svg xmlns='http://www.w3.org/2000/svg' width='36' height='36'><path d='M18 13v10M13 18h10' stroke='${h1}' stroke-width='1.4' fill='none'/></svg>`), size: px(36) + ' ' + px(36), repeat: 'repeat', position: '0 0', blend: 'normal' };
    case 'cross': return { image: enc(`<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'><path d='M0 10h8M10 0v8M112 10h8M110 0v8M0 110h8M10 112v8M112 110h8M110 112v8' stroke='${h1}' stroke-width='1.2' fill='none'/></svg>`), size: px(120) + ' ' + px(120), repeat: 'repeat', position: '0 0', blend: 'normal' };
    case 'waves': return { image: enc(`<svg xmlns='http://www.w3.org/2000/svg' width='80' height='24'><path d='M0 12c10-10 30-10 40 0s30 10 40 0' stroke='${h1}' stroke-width='1.2' fill='none'/></svg>`), size: px(80) + ' ' + px(24), repeat: 'repeat', position: '0 0', blend: 'normal' };
    case 'glow': return { image: `radial-gradient(60% 70% at 50% 40%, ${c1}, transparent 70%)`, size: 'cover', repeat: 'no-repeat', position: 'center', blend: 'normal' };
    case 'duo': return { image: `linear-gradient(${a}deg, ${c1}, transparent 55%, ${c2})`, size: 'cover', repeat: 'no-repeat', position: 'center', blend: 'normal' };
    case 'corner': return { image: `radial-gradient(80% 90% at 100% 0%, ${c1}, transparent 60%)`, size: 'cover', repeat: 'no-repeat', position: 'center', blend: 'normal', rtlImage: `radial-gradient(80% 90% at 0% 0%, ${c1}, transparent 60%)` };
    case 'sunrise': return { image: `radial-gradient(120% 70% at 50% 110%, ${c1}, transparent 65%)`, size: 'cover', repeat: 'no-repeat', position: 'center', blend: 'normal' };
    case 'mesh': return { image: `radial-gradient(40% 50% at 15% 20%, ${c1}, transparent 70%), radial-gradient(45% 55% at 85% 30%, ${c2}, transparent 70%), radial-gradient(50% 60% at 50% 100%, ${c1}, transparent 70%)`, size: 'cover', repeat: 'no-repeat', position: 'center', blend: 'normal' };
    case 'dotfade': return { image: `radial-gradient(${c1} ${(1.8 * s).toFixed(1)}px, transparent ${(2 * s).toFixed(1)}px)`, size: px(14) + ' ' + px(14), repeat: 'repeat', position: '0 0', blend: 'normal', mask: `linear-gradient(${a}deg, #000, transparent 75%)` };
    case 'rosette': return { image: `radial-gradient(#00aeef ${(1.5 * s).toFixed(1)}px, transparent ${(1.7 * s).toFixed(1)}px), radial-gradient(#ec008c ${(1.5 * s).toFixed(1)}px, transparent ${(1.7 * s).toFixed(1)}px), radial-gradient(#ffd200 ${(1.5 * s).toFixed(1)}px, transparent ${(1.7 * s).toFixed(1)}px)`, size: [px(16), px(16)].join(' ') + ', ' + [px(18), px(18)].join(' ') + ', ' + [px(20), px(20)].join(' '), repeat: 'repeat', position: '0 0, 5px 3px, 9px 7px', blend: 'normal', mask: `radial-gradient(70% 80% at 80% 30%, #000, transparent 75%)` };
    case 'htcorner': return { image: `radial-gradient(${h2 === '#888888' ? c1 : c2} ${(2.4 * s).toFixed(1)}px, transparent ${(2.6 * s).toFixed(1)}px)`, size: px(12) + ' ' + px(12), repeat: 'repeat', position: '0 0', blend: 'normal', mask: 'radial-gradient(90% 90% at 100% 100%, #000, transparent 70%)', rtlMask: 'radial-gradient(90% 90% at 0% 100%, #000, transparent 70%)' };
  }
  return null;
}
/** The layer's opacity for a strength 0–100 (textures blend, so they need more). */
export const backdropOpacity = (bd) => { const b = cleanBackdrop(bd); if (!b) return 0; const t = (BACKDROPS.find((x) => x[0] === b.kind) || [])[2]; return +((b.strength / 100) * (t === 'texture' ? 1 : 0.8)).toFixed(3); };
/** Words for a backdrop. */
export const backdropWords = (bd) => { const b = cleanBackdrop(bd); if (!b) return 'None'; if (b.kind === 'none') return 'Off here'; return (BACKDROPS.find((x) => x[0] === b.kind) || [])[1] || b.kind; };
