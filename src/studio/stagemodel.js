/* ================= CAROUSELS WITH ONE CHOSEN SLIDE: THE RULES =================
   Five looks of the section styleSlides (stagesite.js draws them): panels (the chosen picture opens wide, the others wait as
   narrow strips), reel (a strip of film with a line of stages under it) and window (a big round picture, its neighbours
   looking in from the sides). Pure; tested in tests/stagemodel.test.ts. */
export const STAGE_LOOKS = ['panels', 'reel', 'window', 'dealer', 'billboard'];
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
/**
 * Where a card stands in the dealer's fan: x in card widths and y in card heights from the chosen one, turned by turn degrees, order = which lies on top.
 * wide = degrees between two cards. Cards further than two away wait under the fan, out of sight.
 */
export function fanPlace(i, at, n, wide = 9, rtl = false) {
  const d = apart(i, at, n), f = Math.abs(d), side = Math.sign(d) * (rtl ? -1 : 1), k = Math.min(f, 2), w = Math.max(0, Math.min(16, Number.isFinite(+wide) ? +wide : 9));
  return { d, x: +(side * k * (0.34 + w * 0.04 - (k - 1) * 0.03)).toFixed(3) || 0, y: k ? +((k * k * w * 0.0065) + 0.05).toFixed(3) : 0, turn: side * k * w || 0, order: 10 - f, seen: f <= 2 };
}
/** A swipe: 1 = next, -1 = previous, 0 = not a swipe (too short, or the visitor was scrolling the page). In Arabic next comes from the left. */
export function swipeOf(dx, dy, rtl = false) {
  if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.4) return 0;
  return (dx < 0 ? 1 : -1) * (rtl ? -1 : 1);
}
/** How many slats a billboard has: what the editor chose, fewer where they would get too thin to turn well. */
export const slatCount = (want, width) => Math.max(3, Math.min(Number.isFinite(+want) && +want ? Math.min(24, Math.round(+want)) : 12, Math.floor(width / 28)));
/**
 * How far every slat has turned (0 to 120 degrees) at moment p (0 to 1). spread = how much of the time passes before the last one starts;
 * back = the wave comes from the other side.
 */
export function slatTurns(n, p, { spread = .55, back = false } = {}) {
  const s = Math.max(0, Math.min(.85, spread));
  return Array.from({ length: n }, (_, i) => { const k = back ? n - 1 - i : i, q = Math.max(0, Math.min(1, (p - (n > 1 ? k / (n - 1) : 0) * s) / (1 - s))); return 120 * (q < .5 ? 4 * q * q * q : 1 - ((-2 * q + 2) ** 3) / 2); });
}
/** "03": the number of a slide as the counter writes it. */
export const two = (n) => String(n).padStart(2, '0');
