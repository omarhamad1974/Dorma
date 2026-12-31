/* ================= CAROUSELS WITH ONE CHOSEN SLIDE: THE RULES =================
   Three looks of the section styleSlides (stagesite.js draws them): panels (the chosen picture opens wide, the others wait as
   narrow strips), reel (a strip of film with a line of stages under it) and window (a big round picture, its neighbours
   looking in from the sides). Pure; tested in tests/stagemodel.test.ts. */
export const STAGE_LOOKS = ['panels', 'reel', 'window'];
/** The slide after a move, going round at both ends. */
export const turnTo = (at, by, n) => (n > 0 ? (((at + by) % n) + n) % n : 0);
/** How far slide i is from the chosen one the short way round: 0, 1 (next), -1 (previous), 2… */
export function apart(i, at, n) {
  if (n < 2) return 0;
  const d = turnTo(i, -at, n); return d > n / 2 ? d - n : d;
}
/** Where a slide stands in the round window: 'now', 'next', 'prev', or 'after' / 'before' (out of sight on that side). With two slides the other one is always next. */
export function windowPlace(i, at, n) {
  const d = apart(i, at, n);
  return d === 0 ? 'now' : d === 1 ? 'next' : d === -1 ? 'prev' : d > 0 ? 'after' : 'before';
}
/** A swipe: 1 = next, -1 = previous, 0 = not a swipe (too short, or the visitor was scrolling the page). In Arabic next comes from the left. */
export function swipeOf(dx, dy, rtl = false) {
  if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.4) return 0;
  return (dx < 0 ? 1 : -1) * (rtl ? -1 : 1);
}
/** "03": the number of a slide as the counter writes it. */
export const two = (n) => String(n).padStart(2, '0');
