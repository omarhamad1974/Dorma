/* ================= SECTION EDGE SHAPES =================
   The top and bottom edge of a section can be a shape instead of a straight line: wave, curve, curve inward, slant,
   zigzag, torn paper or a CMYK stripe edge. The section is cut along the shape and slides a little over its
   neighbour, so what shows past the edge is really the next (or previous) section: its colour, picture or effect.
   - Site default: Design → Spacing and layout → Section edges (cfg.theme.sections.edgeTop, edgeBottom, edgeSize,
     edgeFlip, edgeStripes).
   - One section: Pages → section → More options → Edge shapes (sec.edgeTop, edgeBottom, edgeSize, edgeFlip).
     "" follows the site default; "none" means a straight edge for this section even when the site has a shape.
   - Flip mirrors the shape left to right. In Arabic (right to left) every shape is mirrored again, so a slant that
     rises to the right in English rises to the left in Arabic.
   - Phones get a lower edge (edgePhone, 60% of the height by default) so the shape does not eat the content.
   Pure: no DOM. The site part is edgesite.js. Tested in tests/edges.test.ts. */

export const EDGE_SHAPES = [
  ['none', 'Straight (no shape)'],
  ['wave', 'Wave'],
  ['curve', 'Curve (bulges out)'],
  ['curveIn', 'Curve inward (scoop)'],
  ['slant', 'Slant'],
  ['zigzag', 'Zigzag'],
  ['torn', 'Torn paper'],
  ['cmyk', 'CMYK stripe edge'],
];
const KNOWN = new Set(EDGE_SHAPES.map((x) => x[0]));
/** CMYK stripe colours used when the site has not chosen its own (cyan, magenta, yellow). */
export const STRIPE_DEFAULTS = ['#00aeef', '#ec008c', '#ffd400'];
export const EDGE_DEFAULTS = { edgeTop: 'none', edgeBottom: 'none', edgeSize: 70, edgeFlip: false, edgePhone: 0.6, edgeStripes: STRIPE_DEFAULTS.slice() };

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const follows = (v) => v === undefined || v === null || v === '' || v === 'default';
const hexOk = (v) => typeof v === 'string' && /^#[\da-f]{6}$/i.test(v);
const bool = (v) => v === true || v === 'true';
const num = (v, d) => (v === '' || v == null || isNaN(+v) ? d : +v);
const shape = (v) => (KNOWN.has(v) ? v : 'none');
/** Section types that never get an edge (they have no box of their own to cut). */
const NO_EDGE = new Set(['block']);

/** The site's edge settings with every gap filled. */
export function siteEdges(cfg) {
  const S = (cfg && cfg.theme && cfg.theme.sections) || {};
  const st = Array.isArray(S.edgeStripes) ? S.edgeStripes : [];
  return {
    top: shape(follows(S.edgeTop) ? EDGE_DEFAULTS.edgeTop : S.edgeTop),
    bottom: shape(follows(S.edgeBottom) ? EDGE_DEFAULTS.edgeBottom : S.edgeBottom),
    size: Math.max(10, Math.min(400, num(S.edgeSize, EDGE_DEFAULTS.edgeSize))),
    flip: bool(S.edgeFlip),
    phone: Math.max(0.2, Math.min(1, num(S.edgePhone, EDGE_DEFAULTS.edgePhone))),
    stripes: STRIPE_DEFAULTS.map((c, i) => (hexOk(st[i]) ? st[i] : c)),
  };
}

/**
 * The edges one section shows: its own choice, else the site default.
 * @returns {{ top: string, bottom: string, size: number, flip: boolean, phone: number, stripes: string[], own: boolean }}
 */
export function edgesFor(cfg, sec) {
  const G = siteEdges(cfg), s = isObj(sec) ? sec : {};
  if (NO_EDGE.has(s.type)) return { ...G, top: 'none', bottom: 'none', own: false };
  const own = ['edgeTop', 'edgeBottom', 'edgeSize', 'edgeFlip'].some((k) => !follows(s[k]));
  return {
    ...G,
    top: follows(s.edgeTop) ? G.top : shape(s.edgeTop),
    bottom: follows(s.edgeBottom) ? G.bottom : shape(s.edgeBottom),
    size: follows(s.edgeSize) ? G.size : Math.max(10, Math.min(400, num(s.edgeSize, G.size))),
    flip: follows(s.edgeFlip) ? G.flip : bool(s.edgeFlip),
    own,
  };
}

/**
 * Edges for every section of a page, in order. The first section gets no top edge (nothing above it but the header)
 * and the last one's bottom edge does not slide over the footer.
 * @returns {{ top: string, bottom: string, size: number, mirror: boolean, stripes: string[], phone: number, overTop: boolean, overBottom: boolean }[]}
 *   mirror: draw the shape mirrored (flip, and again for Arabic). overTop / overBottom: slide over the neighbour.
 */
export function pageEdges(cfg, sections, { rtl = false } = {}) {
  const list = Array.isArray(sections) ? sections : [];
  return list.map((sec, i) => {
    const e = edgesFor(cfg, sec);
    const top = i === 0 ? 'none' : e.top;
    return { top, bottom: e.bottom, size: e.size, phone: e.phone, stripes: e.stripes, mirror: e.flip !== !!rtl,
      overTop: top !== 'none', overBottom: e.bottom !== 'none' && i < list.length - 1 };
  });
}

/* ---------- shapes ----------
   Each shape is drawn in a 1200 × 100 box for a BOTTOM edge: the filled part is what stays of the section (its top
   is the section side, y = 0), the empty part shows the neighbour. A top edge is the same picture turned upside down. */
const W = 1200, H = 100;
const r1 = (n) => Math.round(n * 10) / 10;
/** A small fixed random so torn paper looks the same on every visit. */
function rand(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

/** The line the section is cut along, as points from left to right (x 0 … 1200, y 0 … 100 down from the section side). */
export function edgeLine(kind) {
  const pts = [];
  if (kind === 'wave') { for (let x = 0; x <= W; x += 20) pts.push([x, 50 + 45 * Math.sin((x / W) * Math.PI * 4 - Math.PI / 2) * -1]); }
  else if (kind === 'curve') { for (let x = 0; x <= W; x += 20) { const t = x / W * 2 - 1; pts.push([x, 100 * (1 - t * t)]); } }
  else if (kind === 'curveIn') { for (let x = 0; x <= W; x += 20) { const t = x / W * 2 - 1; pts.push([x, 100 * t * t]); } }
  else if (kind === 'slant') { pts.push([0, 100], [W, 0]); }
  else if (kind === 'zigzag') { const n = 24, w = W / n; for (let i = 0; i <= n; i++) pts.push([i * w, i % 2 ? 100 : 0]); }
  else if (kind === 'torn') { const R = rand(7); let y = 55; for (let x = 0; x <= W; x += 12) { y = Math.max(15, Math.min(95, y + (R() - 0.5) * 34)); pts.push([x, r1(y)]); } }
  else if (kind === 'cmyk') { pts.push([0, 100], [W, 30]); }
  else pts.push([0, 0], [W, 0]);
  return pts.map(([x, y]) => [r1(x), r1(Math.max(0, Math.min(H, y)))]);
}

/** The filled part (what stays of the section) as an SVG path, for a bottom edge. */
export function edgePath(kind) {
  const pts = edgeLine(kind);
  return 'M0,0H' + W + 'V' + pts[pts.length - 1][1] + pts.slice().reverse().map(([x, y]) => 'L' + x + ',' + y).join('') + 'Z';
}
/** The CMYK bands just inside the cut, each 9 units thick, the first closest to the edge. */
export function stripePaths(kind) {
  const pts = edgeLine(kind), band = 9;
  return [0, 1, 2].map((i) => {
    const lo = (y) => r1(Math.max(0, y - band * i - 2)), hi = (y) => r1(Math.max(0, y - band * (i + 1) - 2));
    return 'M' + pts.map(([x, y]) => x + ',' + lo(y)).join('L') + 'L' + pts.slice().reverse().map(([x, y]) => x + ',' + hi(y)).join('L') + 'Z';
  });
}

const enc = (svg) => 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
const turn = (side, mirror) => {
  const t = [];
  if (mirror) t.push('translate(' + W + ' 0) scale(-1 1)');
  if (side === 'top') t.push('translate(0 ' + H + ') scale(1 -1)');
  return t.length ? ' transform="' + t.join(' ') + '"' : '';
};
/** The mask picture for one edge (CSS url(...)), stretched across the section's width. */
export function edgeMask(kind, side, mirror) {
  return enc('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none"><g' + turn(side, mirror) + '><path d="' + edgePath(kind) + '"/></g></svg>');
}
/** The CMYK bands for one edge as an inline SVG (markup), or '' for other shapes. */
export function stripeSvg(kind, side, mirror, colors) {
  if (kind !== 'cmyk') return '';
  const c = (colors && colors.length === 3 ? colors : STRIPE_DEFAULTS);
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true" focusable="false"><g' + turn(side, mirror) + '>' +
    stripePaths(kind).map((d, i) => '<path fill="' + c[i] + '" d="' + d + '"/>').join('') + '</g></svg>';
}

/** Words for the studio: what a section's edges are ("Wave at the bottom", "Straight"). */
export function edgeWords(e) {
  const name = (k) => (EDGE_SHAPES.find((x) => x[0] === k) || [k, k])[1].replace(/ \(.*\)$/, '');
  const t = e && e.top !== 'none', b = e && e.bottom !== 'none';
  if (!t && !b) return 'Straight';
  if (t && b) return e.top === e.bottom ? name(e.top) + ' at the top and bottom' : name(e.top) + ' at the top, ' + name(e.bottom).toLowerCase() + ' at the bottom';
  return t ? name(e.top) + ' at the top' : name(e.bottom) + ' at the bottom';
}
