/* ================= SCRATCH TO REVEAL · RULES =================
   A picture under a layer the visitor scratches off (section `scratch`, drawn by scratchsite.js). What is off is kept in a
   small grid, so nothing is read from the canvas: pictures of any host work. Only a way of showing something: never a real
   prize or a secret, the picture is on the page for everyone. Pure (tests/scratch.test.ts). */
export const COLS = 28, ROWS = 20;
/** Fields and blank of the section (data.js). */
export const SCRATCH_TYPE = { label: 'Scratch to reveal', aka: ['Scratch card', 'Scratch off', 'Reveal a picture', 'Coin'], fields: [['eyebrow', 'text', 'Small line above the title'], ['title', 'text', 'Heading', { wide: true }], ['text', 'area', 'Short paragraph (optional)', { wide: true }], ['button', 'button', 'Button beside the picture (works without scratching; empty label hides it)'],
  ['media', 'media', 'The picture underneath', { wide: true }], ['ratio', 'select', 'Shape on computers', { options: [['4/3', 'Wide'], ['1/1', 'Square'], ['4/5', 'Tall'], ['16/9', 'Very wide']] }], ['side', 'select', 'Picture stands', { options: [['', 'After the words'], ['start', 'Before the words'], ['full', 'Under the words, full width']] }],
  ['cover', 'select', 'The layer on top', { options: [['', 'Silver foil'], ['gold', 'Gold foil'], ['paper', 'White paper'], ['colour', 'A colour'], ['photo', 'Another picture']] }], ['coverColor', 'color', 'Its colour', { optional: true, when: (o) => o.cover === 'colour' }], ['coverMedia', 'media', 'The picture on top (for a before and after)', { wide: true, when: (o) => o.cover === 'photo' }],
  ['coverWords', 'text', 'Words on the layer (empty: Scratch here)', { wide: true }], ['tool', 'select', 'What scratches', { options: [['', 'A coin'], ['none', 'Only the finger or the mouse']] }], ['brush', 'range', 'Width of a scratch', { min: 4, max: 24, step: 1 }], ['enough', 'range', 'Opens by itself after this much is off (%)', { min: 20, max: 95, step: 5 }],
  ['hint', 'toggle', 'The coin shows how, once, when the section comes into view'], ['buttons', 'toggle', 'Show the buttons Reveal and Cover again (Reveal always stays for the keyboard)'], ['doneText', 'text', 'A line that appears when it is open (optional)', { wide: true }]] };
export const SCRATCH_BLANK = () => ({ eyebrow: '', title: 'Scratch to reveal', text: '', button: { label: '', action: { type: 'none', target: '' } }, media: '', ratio: '4/3', side: '', cover: '', coverColor: '', coverMedia: '', coverWords: '', tool: '', brush: 11, enough: 55, hint: true, buttons: true, doneText: '' });

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const brushOf = (sec) => clamp(+sec.brush || 11, 4, 24) / 100;
export const enoughOf = (sec) => clamp(+sec.enough || 55, 20, 95) / 100;
export const newGrid = () => new Uint8Array(COLS * ROWS);
/** Takes off everything nearer than r to the line a-b. Points are 0 to 1 of the picture, r is a share of its width; ratio = width / height. */
export function scratchLine(grid, a, b, r, ratio = 1) {
  const ay = a[1] / ratio, by = b[1] / ratio, dx = b[0] - a[0], dy = by - ay, len = dx * dx + dy * dy;
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const px = (x + .5) / COLS, py = (y + .5) / ROWS / ratio, t = len ? clamp(((px - a[0]) * dx + (py - ay) * dy) / len, 0, 1) : 0;
    if (Math.hypot(px - a[0] - t * dx, py - ay - t * dy) <= r) grid[y * COLS + x] = 1; }
  return grid;
}
/** How much is off, 0 to 1. */
export const share = (grid) => grid.reduce((s, v) => s + v, 0) / grid.length;
/** The way the coin goes to show how: a few strokes to and fro across the middle. p = 0 to 1. */
export function hintAt(p) {
  const turns = [[.26, .62], [.6, .3], [.4, .68], [.74, .36]], q = clamp(p, 0, 1) * (turns.length - 1), i = Math.min(turns.length - 2, Math.floor(q)), f = q - i, e = f * f * (3 - 2 * f);
  return [turns[i][0] + (turns[i + 1][0] - turns[i][0]) * e, turns[i][1] + (turns[i + 1][1] - turns[i][1]) * e];
}
