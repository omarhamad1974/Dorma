/* ================= PICTURE FRAMES AND SMALL SHAPES =================
   Frames give a picture a shape: tall pill, arch (round top), circle, soft blob, leaf, square corners. Used by Free layout
   picture boxes (box.frame, box.outline) and by every picture in a section (sec.imgfx.frame, sec.imgfx.frameLine:
   Pages → a section → Pictures → Picture frame). Heroes, banners and full-screen backgrounds keep their shape.
   Small decorative shapes for Free layout (sparkle, star, dot grid, blob, half circle) are drawn here as tiny SVGs.
   The rules are pure; applyFrames only adds classes (styles in frames.css). Tested in tests/frames.test.ts. */
import { FRAMES, FRAME_IDS } from './freelayout';
export { FRAMES, FRAME_IDS };

/** A section's picture frame: '' (as designed) or one of FRAME_IDS. */
export function sectionFrame(sec) {
  const fx = sec && sec.imgfx && typeof sec.imgfx === 'object' ? sec.imgfx : {};
  return { frame: FRAME_IDS.includes(fx.frame) ? fx.frame : '', line: !!fx.frameLine && FRAME_IDS.includes(fx.frame) };
}
/** Section types whose pictures are full-screen backgrounds or logos: frames never apply. */
export const NO_FRAME_TYPES = new Set(['hero', 'heroCarousel', 'hero3d', 'pageBanner', 'forCover', 'video', 'logoWall', 'marquee', 'logo', 'freeLayout', 'slider3d', 'lottie', 'turn3d', 'modelHero', 'modelGallery', 'modelTour', 'modelMenu', 'hotspots', 'magnifier', 'scratch']);

/** Adds the frame classes to a built section's pictures (not full-screen ones, not inside a carousel). Returns how many. */
export function applyFrames(sec, el) {
  if (!el || !el.querySelectorAll || !sec || NO_FRAME_TYPES.has(sec.type)) return 0;
  const { frame, line } = sectionFrame(sec); if (!frame) return 0;
  let n = 0;
  el.querySelectorAll('.ph').forEach((box) => {
    if (box.classList.contains('bleed') || box.closest('.hc')) return;
    box.classList.add('pf', 'pf-' + frame); if (line) box.classList.add('pf-line'); n++;
  });
  return n;
}

const SVG = (body, vb = '0 0 100 100') => `<svg viewBox="${vb}" aria-hidden="true" focusable="false">${body}</svg>`;
/** The SVG drawing of a small Free layout shape, or '' for shapes drawn with CSS only (rect, round, circle, line, ring, dots, pill). */
export function shapeSvg(id) {
  if (id === 'sparkle') return SVG('<path fill="currentColor" d="M50 2C53 36 64 47 98 50C64 53 53 64 50 98C47 64 36 53 2 50C36 47 47 36 50 2Z"/>');
  if (id === 'star') return SVG('<path fill="currentColor" d="M50 4l13.2 28.6 31.3 3.5-23.3 21.2 6.4 30.8L50 72.3 22.4 88.1l6.4-30.8L5.5 36.1l31.3-3.5Z"/>');
  if (id === 'blob') return SVG('<path fill="currentColor" d="M147 23c27 15 44 47 41 79s-24 62-55 76-71 12-96-8S2 113 9 81 40 22 72 12s48-4 75 11Z"/>', '0 0 200 200');
  if (id === 'half') return SVG('<path fill="currentColor" d="M2 98a48 48 0 0 1 96 0Z"/>');
  return '';
}
