/* ================= HERO CAROUSEL · PICTURE BESIDE THE WORDS =================
   Options on a Hero carousel (Pages → the carousel): layout "side" puts each slide's picture on the end side, inside a
   big colour circle (or a ring, or nothing) on a plain dark background, and uses the picture's cut-out when it has one
   (Library → the picture → Cut out the subject), so the person stands in front of the circle.
   Also: a slide counter with bars ("02 ━━ ── ── 05", the current bar fills while the slide is on screen) and a round
   "Swipe" button with words beside the text. Arabic mirrors by itself. Pure rules; site in site.js, styles in heroside.css.
   Tested in tests/heroside.test.ts. */
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
export const SIDE_CIRCLES = [['circle', 'A filled circle'], ['ring', 'A thin ring'], ['none', 'Nothing']];
export const SIDE_SIZES = [['m', 'Medium'], ['s', 'Small'], ['l', 'Large']];
export const COUNTERS = [['', 'Numbers (01 / 05, when numbering is on)'], ['bars', 'Bars with numbers (02 ━ ─ ─ 05)'], ['none', 'None']];

/** The carousel's picture-beside-the-words settings, cleaned. */
export function heroSideOpts(sec) {
  const s = sec && typeof sec === 'object' ? sec : {};
  return {
    side: s.layout === 'side',
    circle: SIDE_CIRCLES.some((c) => c[0] === s.sideShape) ? s.sideShape : 'circle',
    color: HEX.test(s.sideColor || '') ? s.sideColor : '',
    bg: HEX.test(s.sideBg || '') ? s.sideBg : '',
    size: SIDE_SIZES.some((c) => c[0] === s.sideSize) ? s.sideSize : 'm',
    cut: s.useCutout !== false,
  };
}
/** The cut-out to show for a slide's picture: only in the side layout, when wanted and the picture has one. */
export function cutoutFor(m, opts) {
  return opts && opts.side && opts.cut && m && m.kind !== 'video' && typeof m.cutout === 'string' && m.cutout ? m.cutout : '';
}
/** The state of each bar: slides before the current one are 'done', the current one is 'now', the rest 'next'. */
export function barsPlan(n, cur) {
  const out = []; for (let i = 0; i < Math.max(0, n | 0); i++) out.push(i < cur ? 'done' : i === cur ? 'now' : 'next');
  return out;
}
/** The counter style: 'bars', 'none' or '' (the older numbers). */
export const counterStyle = (sec) => (sec && (sec.counter === 'bars' || sec.counter === 'none') ? sec.counter : '');
