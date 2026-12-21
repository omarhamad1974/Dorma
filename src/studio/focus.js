/* A picture's or video's own focus point (Library → the item → Focus left–right / Focus top–bottom): which part stays in view when a box
   crops it (hero, cards, galleries, pop-ups). Empty or 0.5/0.5 = the middle, the same as before. Pure: tested in tests/focus.test.ts. */
export function focusCss(m) {
  const num = (v) => (v == null || v === '' ? 0.5 : Math.max(0, Math.min(1, +v)));
  const x = num(m && m.fx), y = num(m && m.fy);
  if (Number.isNaN(x) || Number.isNaN(y) || (x === 0.5 && y === 0.5)) return null;
  return 'object-position:' + Math.round(x * 1000) / 10 + '% ' + Math.round(y * 1000) / 10 + '%';
}
