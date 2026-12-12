/* ================= PICTURE FEATHERING (soft edges) =================
   Pure rules (no DOM): which soft-edge style a picture uses and the CSS mask that draws it.
   Site default: motion.imageFx.feather + featherSize (Design → Pictures → Soft edges).
   A section: sec.imgfx.feather + featherSize ("" follows the site). One picture everywhere it shows:
   Library item m.feather + m.featherSize ("" follows the section). Arabic pages mirror the one-sided styles. */

/** [value, studio label]. "" (follow) is added in front by the studio where it applies. */
export const FEATHER_STYLES = [
  ['none', 'None (sharp edges)'],
  ['edges', 'Soft all edges'],
  ['oval', 'Soft oval (vignette)'],
  ['circle', 'Soft circle'],
  ['bottom', 'Fade out at the bottom'],
  ['top', 'Fade out at the top'],
  ['topBottom', 'Fade at the top and bottom'],
  ['sides', 'Fade at both sides'],
  ['start', 'Fade at the start side (left; right in Arabic)'],
  ['end', 'Fade at the end side (right; left in Arabic)'],
  ['corner', 'Fade toward one corner (mirrors in Arabic)'],
  ['blob', 'Soft blob'],
  ['brush', 'Brush strokes (painted edge)'],
  ['spray', 'Spray (speckled edge)'],
];
export const FEATHER_KEYS = new Set(FEATHER_STYLES.map((o) => o[0]));
export const FEATHER_DEFAULT_SIZE = 35;

const has = (v) => v !== '' && v != null && v !== 'default';
const clampSize = (v) => { const n = +v; return v === '' || v == null || isNaN(n) ? null : Math.max(5, Math.min(100, Math.round(n))); };

/** The style and amount for one picture: Library item, then section, then the site. */
export function featherFor(cfg, sec, mediaId) {
  const G = (cfg && cfg.motion && cfg.motion.imageFx) || {}, S = (sec && sec.imgfx) || {};
  const m = mediaId && cfg && Array.isArray(cfg.media) ? cfg.media.find((x) => x && x.id === mediaId) : null;
  const levels = [['item', m && m.feather, m && m.featherSize], ['section', S.feather, S.featherSize], ['site', G.feather, G.featherSize]];
  const at = levels.find((l) => has(l[1]) && FEATHER_KEYS.has(l[1]));
  const size = clampSize(at && at[2]) ?? clampSize(S.featherSize) ?? clampSize(G.featherSize) ?? FEATHER_DEFAULT_SIZE;
  return { style: at ? at[1] : 'none', size, from: at ? at[0] : 'site' };
}

const svgUrl = (body) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none">${body}</svg>`)}")`;
const r1 = (n) => Math.round(n * 10) / 10;

/** The CSS mask for a style. Returns null for none, else { image, composite } (composite only for the two-gradient styles).
    size 5–100: how much of the picture fades. rtl mirrors the one-sided styles. */
export function featherMask(style, size = FEATHER_DEFAULT_SIZE, { rtl = false } = {}) {
  if (!FEATHER_KEYS.has(style) || style === 'none') return null;
  const s = clampSize(size) ?? FEATHER_DEFAULT_SIZE, w = r1(s * 0.5), solid = r1(Math.max(0, 100 - s));
  const lin = (dir) => `linear-gradient(${dir},transparent 0%,#000 ${w}%,#000 ${r1(100 - w)}%,transparent 100%)`;
  const one = (dir) => `linear-gradient(${dir},#000 ${r1(100 - Math.min(95, s))}%,transparent 100%)`;
  switch (style) {
    case 'edges': return { image: `${lin('to right')},${lin('to bottom')}`, composite: true };
    case 'oval': return { image: `radial-gradient(ellipse closest-side at 50% 50%,#000 ${solid}%,transparent 100%)` };
    case 'circle': return { image: `radial-gradient(circle closest-side at 50% 50%,#000 ${solid}%,transparent 100%)` };
    case 'bottom': return { image: one('to bottom') };
    case 'top': return { image: one('to top') };
    case 'topBottom': return { image: lin('to bottom') };
    case 'sides': return { image: lin('to right') };
    case 'start': return { image: one(rtl ? 'to right' : 'to left') };
    case 'end': return { image: one(rtl ? 'to left' : 'to right') };
    case 'corner': return { image: `linear-gradient(${rtl ? 'to bottom left' : 'to bottom right'},#000 ${r1(100 - Math.min(95, s))}%,transparent 100%)` };
    case 'blob': {
      const b = r1(1 + s * 0.09), k = r1(Math.min(14, s * 0.12));
      const path = `M${50} ${4 + k}C${72 - k} ${2 + k} ${96 - k} ${14 + k} ${95 - k} ${40}S${88 - k} ${92 - k} ${58} ${95 - k}S${8 + k} ${90 - k} ${5 + k} ${62}S${22 + k} ${6 + k} ${50} ${4 + k}Z`;
      return { image: svgUrl(`<filter id="f" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${b}"/></filter><path d="${path}" filter="url(#f)"/>`) };
    }
    case 'brush': {
      const m = r1(4 + s * 0.12), d = r1(6 + s * 0.22), b = r1(0.3 + s * 0.02);
      return { image: svgUrl(`<filter id="f" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.035 0.09" numOctaves="3" seed="7"/><feDisplacementMap in="SourceGraphic" scale="${d}" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="${b}"/></filter><rect x="${m}" y="${m}" width="${r1(100 - 2 * m)}" height="${r1(100 - 2 * m)}" filter="url(#f)"/>`) };
    }
    case 'spray': {
      const m = r1(3 + s * 0.1), b = r1(1 + s * 0.06);
      return { image: svgUrl(`<filter id="f" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur in="SourceGraphic" stdDeviation="${b}" result="soft"/><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="3" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.2 1.25" result="g"/><feComposite in="soft" in2="g" operator="arithmetic" k1="1.6" k2="0.5" k3="0" k4="-0.15"/></filter><rect x="${m}" y="${m}" width="${r1(100 - 2 * m)}" height="${r1(100 - 2 * m)}" filter="url(#f)"/>`) };
    }
  }
  return null;
}

/** Style properties to set on a picture box (all empty strings to clear). */
export function featherStyleProps(style, size, opts) {
  const f = featherMask(style, size, opts);
  if (!f) return { maskImage: '', webkitMaskImage: '', maskComposite: '', webkitMaskComposite: '', maskSize: '', webkitMaskSize: '', maskRepeat: '', webkitMaskRepeat: '' };
  return {
    maskImage: f.image, webkitMaskImage: f.image,
    maskComposite: f.composite ? 'intersect' : '', webkitMaskComposite: f.composite ? 'source-in' : '',
    maskSize: '100% 100%', webkitMaskSize: '100% 100%', maskRepeat: 'no-repeat', webkitMaskRepeat: 'no-repeat',
  };
}
