/* Card arrangements (Cards section → "Card layout"): how the cards sit, apart from how each card looks (Design → Cards and rows).
   Pure list and check; the CSS is in cardarrange.css (phones keep a plain one-column list). */
export const CARD_ARRANGE = [
  ["grid", "Even grid"],
  ["stagger", "Staggered (every other card sits lower)"],
  ["collage", "Collage (one big card, the rest around it)"],
  ["tilted", "Tilted (like cards pinned on a board)"],
  ["overlap", "Overlapping (cards slightly over each other)"]
];
export const arrangeOf = (v) => (CARD_ARRANGE.some((o) => o[0] === v) ? v : "grid");
