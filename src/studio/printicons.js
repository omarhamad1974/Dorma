/* ================= CHOOSE PRINT IN 3D · SMALL DRAWINGS OF THE CHOICES (pure) =================
   The picture on each choice of printbuilder.js: sizes drawn to scale beside each other, a stack that grows with the
   pages, the binding from the side, papers and finishes as swatches (the shine is CSS, printstage.css). Returns HTML. */
const svg = (body, cls = '') => '<svg viewBox="0 0 64 64" class="pi ' + cls + '" aria-hidden="true">' + body + '</svg>';
const line = (d, cls = '') => '<path d="' + d + '"' + (cls ? ' class="' + cls + '"' : '') + '/>';
const rect = (x, y, w, h, cls = '', r = 1.5) => '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="' + r + '"' + (cls ? ' class="' + cls + '"' : '') + '/>';

const BIND = {
  staple: line('M14 44 32 38 50 44M14 39 32 33 50 39M14 34 32 28 50 34') + line('M32 25v5M32 42v5', 'a'),
  glue: line('M20 18h32M20 24h32M20 30h32M20 36h32M20 42h32') + line('M20 14h-5v32h5', 'a f'),
  wire: line('M22 16h30v32H22z') + [20, 26, 32, 38, 44].map((y) => '<ellipse cx="21" cy="' + y + '" rx="6" ry="2.2" class="a"/>').join(''),
  hard: rect(15, 13, 37, 5, 'a f') + rect(15, 46, 37, 5, 'a f') + rect(12, 13, 5, 38, 'a f') + line('M20 24h29M20 30h29M20 36h29M20 42h29'),
};
const FOLD = {
  half: line('M10 46 32 38 54 46V22L32 14 10 22z') + line('M32 14v24', 'a'), tri: line('M8 44 24 38 40 44 56 38V16L40 22 24 16 8 22z') + line('M24 16v22M40 22v22', 'a'), z: line('M8 40 24 46 40 38 56 44V20L40 14 24 22 8 16z') + line('M24 22v24M40 14v24', 'a'),
  gate: line('M18 16h28v32H18z') + line('M18 16 8 22v32l10-6M46 16l10 6v32l-10-6', 'a'),
};
const SHAPE = { round: '<circle cx="32" cy="32" r="19"/>', square: rect(14, 14, 36, 36), rect: rect(9, 20, 46, 24), cut: line('M32 10c5 7 10 2 15 5s1 9 6 13-2 9-1 15-8 3-12 7-9-1-14 0-3-8-9-10 1-9-3-13 6-6 7-11 7 0 11-6z') };
const POCKET = { one: rect(8, 12, 24, 38) + rect(32, 12, 24, 38) + rect(33, 36, 22, 14, 'a f'), two: rect(8, 12, 24, 38) + rect(32, 12, 24, 38) + rect(33, 36, 22, 14, 'a f') + rect(9, 36, 22, 14, 'a f') };
const SUPPLY = { rolls: '<circle cx="28" cy="32" r="19"/><circle cx="28" cy="32" r="8"/>' + line('M28 51h28', 'a'), sheets: rect(12, 9, 40, 46) + '<circle cx="23" cy="22" r="6" class="a f"/><circle cx="41" cy="22" r="6" class="a f"/><circle cx="23" cy="41" r="6" class="a f"/><circle cx="41" cy="41" r="6" class="a f"/>', single: '<circle cx="32" cy="32" r="15" class="a f"/>', pads: rect(14, 10, 36, 42) + line('M14 16h36', 'a') + line('M14 55h36M14 58h36') };
const papers = ['gloss', 'matte', 'offset', 'ivory', 'board', 'duplex', 'kraft', 'news', 'sticker', 'vinyl', 'banner', 'mesh', 'canvas', 'foam', 'acrylic'], fins = ['mlam', 'glam', 'uv', 'foil', 'silver', 'emboss', 'round'];
/** A small sheet of a paper or a finish. */
export const swatch = (v) => '<span class="pi pi-sw pi-' + v + '" aria-hidden="true"><i></i></span>';

/** @param {string} role @param {any} v  what valueOf() gave @param {{ max?: number }} o  max: the longest side among the sizes on offer */
export function choiceArt(role, v, { max = 30 } = {}) {
  if (!v) return '';
  if (role === 'size' && v.w) { const k = 52 / max, w = Math.max(5, v.w * k), h = Math.max(5, v.h * k); return svg(rect((64 - w) / 2, 58 - h, w, h, 'a f')); }
  if (role === 'pages') { const n = Math.max(1, Math.min(13, Math.round(Math.sqrt(v) * 1.6))); return svg(Array.from({ length: n }, (_, i) => line('M12 ' + (52 - i * 3.1).toFixed(1) + 'l20 5 20-5')).join('') + line('M12 ' + (52 - n * 3.1).toFixed(1) + 'l20-5 20 5-20 5z', 'a f')); }
  if (role === 'bind') return BIND[v] ? svg(BIND[v]) : ''; if (role === 'fold') return FOLD[v] ? svg(FOLD[v]) : ''; if (role === 'shape') return SHAPE[v] ? svg(SHAPE[v], 'pi-shape') : ''; if (role === 'pockets') return POCKET[v] ? svg(POCKET[v]) : ''; if (role === 'supply') return SUPPLY[v] ? svg(SUPPLY[v]) : '';
  if (role === 'cover') return v === 'same' ? svg(line('M14 40 32 45 50 40M14 36 32 41 50 36') + line('M14 32 32 27 50 32 32 37z', 'a f')) : v === 'thick' ? svg(line('M14 44 32 49 50 44M14 40 32 45 50 40') + line('M14 30 32 25 50 30 32 35z', 'a f') + line('M14 30v5l18 5 18-5v-5', 'a f')) : swatch(v);
  if (role === 'sides') return svg(v === 's2' ? rect(9, 16, 27, 36, 'a f') + rect(28, 10, 27, 36, 'a f') : rect(9, 16, 27, 36, 'a f') + rect(28, 10, 27, 36));
  if (role === 'colour') return v === 'bw' ? svg('<circle cx="32" cy="32" r="18"/><path d="M32 14a18 18 0 0 1 0 36z" class="f0"/>') : svg('<circle cx="25" cy="27" r="12" style="fill:#00a3e0;opacity:.8;stroke:none"/><circle cx="39" cy="27" r="12" style="fill:#e5007e;opacity:.8;stroke:none"/><circle cx="32" cy="39" r="12" style="fill:#ffd400;opacity:.8;stroke:none"/>');
  if (role === 'window') return svg(rect(8, 17, 48, 30) + (v === 'yes' ? rect(13, 30, 20, 11, 'a f') : line('M34 34h15M34 39h11')));
  if (role === 'slot') return svg(rect(10, 14, 44, 38) + rect(20, 28, 24, 15, 'a f'));
  if (papers.includes(v) || fins.includes(v)) return swatch(v);
  return '';
}

/* a product on its card, before it opens in 3D */
const THING = {
  booklet: line('M14 20 34 12l34 8v40l-34 8-20-8z') + line('M34 12v56', 'a') + line('M34 12 68 20v40l-34 8z', 'a f') + line('M42 28l17 4M42 36l17 4M42 44l11 2.6'),
  fold: line('M10 26 30 18v40l-20 8z', 'a f') + line('M30 18 50 26v40l-20-8z') + line('M50 26 70 18v40l-20 8z', 'a f') + line('M35 30l10 4M35 37l10 4M35 44l10 4'),
  card: line('M12 36 54 24l14 24-42 13z') + line('M12 28 54 16l14 24-42 13z', 'a f') + line('M27 34l17-5M30 40l11-3.2'),
  folder: line('M10 20 40 14v46l-30 6z') + line('M40 14 70 20v46l-30-6z') + line('M40 44 70 50v16l-30-6z', 'a f') + line('M47 24l15 3M47 31l15 3'),
  envelope: rect(10, 20, 60, 40) + line('M10 22 40 44 70 22', 'a') + line('M10 60 32 38M70 60 48 38'),
  sticker: '<circle cx="28" cy="40" r="20"/><circle cx="28" cy="40" r="8"/>' + '<circle cx="58" cy="26" r="11" class="a f"/>' + line('M28 60h42', 'a') + '<circle cx="58" cy="50" r="7" class="a f"/>',
  sign: '<circle cx="18" cy="26" r="5"/>' + line('M10 36q8-5 16 0v16h-3v16h-4V54h-2v14h-4V52h-3z') + rect(34, 20, 38, 28, 'a f') + line('M42 30h14M42 37h9'),
};
/** The drawing of a kind of product (printvisual.js kindOf). */
export const thingArt = (kind) => (THING[kind] ? '<svg viewBox="0 0 80 80" class="pi pi-thing" aria-hidden="true">' + THING[kind] + '</svg>' : '');
