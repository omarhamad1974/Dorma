/* Makes the 14 3D objects of the agency's services (public/library/3d-models/*.glb): pencil, camera, phone, laptop,
   clapperboard, megaphone, magnifier, speech bubble, ring light, video editor, post calendar, post cards, microphone and light bulb. Dorma's own shapes, drawn here from numbers: nothing to license.
   Also the acrylic wall plaque (acrylic-wall-plaque.glb), a product with room for any company's logo.
   Run:  node scripts/agency-models.mjs          (add names, such as plaque, to make only those; needs Playwright's Chromium once, for the pictures on the screens)
   Then: node scripts/agency-models-stills.mjs   (the .webp picture beside each model, drawn by the site's own 3D code)
   Units are about 10 cm. Front = +z, up = +y. A material called ARTWORK_… can carry another picture (turn3d.js modelParts). */
import fs from 'fs';
import { createRequire } from 'module';
const OUT = new URL('../public/library/3d-models/', import.meta.url).pathname;

/* ---------- colours: the print's blue, magenta and yellow, with ink and paper ---------- */
const MAT = {
  blue: ['#0072bc', .35], pink: ['#ed0677', .35], sun: ['#ffcb08', .38], ink: ['#1d2027', .5], soft: ['#2c313b', .6], paper: ['#f6f3ec', .55], white: ['#ffffff', .45],
  metal: ['#c9ced6', .15], steel: ['#8d949f', .2], wood: ['#ecc795', .8], glass: ['#123a63', .02], clear: ['#cfe9fb', .02, .22], keys: ['#3a404c', .7], tint: ['#dde2ea', .6], lamp: ['#fff3cf', .3, 0, .3], idea: ['#ffcb08', .2, 0, .12], plate: ['#e4f2f8', .08, .13], rim: ['#9fd0e4', .08, .5],
};

/* ---------- small vector help ---------- */
const sub = (a, b) => a.map((x, i) => x - b[i]), norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const D = Math.PI / 180;
const rot = (p, [rx = 0, ry = 0, rz = 0]) => { let [x, y, z] = p; const X = rx * D, Y = ry * D, Z = rz * D;
  [y, z] = [y * Math.cos(X) - z * Math.sin(X), y * Math.sin(X) + z * Math.cos(X)]; [x, z] = [x * Math.cos(Y) + z * Math.sin(Y), -x * Math.sin(Y) + z * Math.cos(Y)];
  [x, y] = [x * Math.cos(Z) - y * Math.sin(Z), x * Math.sin(Z) + y * Math.cos(Z)]; return [x, y, z]; };

/* ---------- shapes: lists of { p, n, uv } corners, three to a triangle ---------- */
/** Turns or moves a shape: first turned (degrees, x then y then z), then moved. */
const put = (tris, at = [0, 0, 0], r = [0, 0, 0], k = 1) => tris.map((v) => ({ p: rot(v.p.map((x) => x * k), r).map((x, i) => x + at[i]), n: rot(v.n, r), uv: v.uv }));
const quad = (out, a, b, c, d) => out.push(a, b, c, a, c, d);

/** A round body: profile = [radius, height] from bottom to top. Corners sharper than 40° stay sharp. */
function lathe(profile, seg = 48) {
  const out = [], segs = profile.slice(1).map((q, i) => { const [r0, y0] = profile[i], [r1, y1] = q; return norm([y1 - y0, r0 - r1]); });
  const nAt = (i, s) => { const a = segs[i - 1], b = segs[i], own = segs[s]; if (!a || !b) return own; return a[0] * b[0] + a[1] * b[1] > .766 ? norm([a[0] + b[0], a[1] + b[1]]) : own; };
  for (let s = 0; s < segs.length; s++) { const A = profile[s], B = profile[s + 1], na = nAt(s, s), nb = nAt(s + 1, s);
    for (let k = 0; k < seg; k++) { const c = (q, n, t) => ({ p: [q[0] * Math.sin(t), q[1], q[0] * Math.cos(t)], n: [n[0] * Math.sin(t), n[1], n[0] * Math.cos(t)], uv: [0, 0] }), t0 = (k / seg) * 2 * Math.PI, t1 = ((k + 1) / seg) * 2 * Math.PI;
      quad(out, c(A, na, t0), c(A, na, t1), c(B, nb, t1), c(B, nb, t0)); } }
  return out;
}
const ball = (r, sy = 1, seg = 32) => lathe(Array.from({ length: 17 }, (_, i) => { const a = -Math.PI / 2 + (i / 16) * Math.PI; return [Math.max(0, r * Math.cos(a)), r * sy * Math.sin(a)]; }), seg);
/** A disc or short cylinder with a soft edge, standing on y = 0. */
const puck = (r, height, b = .02, seg = 48) => lathe([[0, 0], [r - b, 0], ...arc(r - b, b, b, -90, 0), ...arc(r - b, height - b, b, 0, 90), [0, height]], seg);
function arc(cx, cy, r, a0, a1, n = 5) { return Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + ((a1 - a0) * i) / n) * D; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }); }
/** A pipe along a path. */
function pipe(path, r, seg = 14, round = true) {
  const out = [], T = path.map((p, i) => norm(sub(path[Math.min(path.length - 1, i + 1)], path[Math.max(0, i - 1)]))); let up = Math.abs(T[0][1]) > .9 ? [1, 0, 0] : [0, 1, 0];
  const rings = path.map((p, i) => { const x = norm(cross(up, T[i])), y = norm(cross(T[i], x)); up = y; return Array.from({ length: seg + 1 }, (_, k) => { const a = (k / seg) * 2 * Math.PI, n = x.map((q, j) => q * Math.cos(a) + y[j] * Math.sin(a)); return { p: p.map((q, j) => q + n[j] * r), n, uv: [0, 0] }; }); });
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < seg; k++) quad(out, rings[i][k], rings[i][k + 1], rings[i + 1][k + 1], rings[i + 1][k]);
  if (round) [path[0], path[path.length - 1]].forEach((p) => out.push(...put(ball(r, 1, 16), p)));
  return out;
}
/** Cuts a flat outline (counter-clockwise) into triangles. */
function ears(P) {
  const ix = P.map((_, i) => i), out = [], area = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let guard = 0; ix.length > 3 && guard < 9999; guard++) { let cut = false;
    for (let i = 0; i < ix.length; i++) { const a = ix[(i + ix.length - 1) % ix.length], b = ix[i], c = ix[(i + 1) % ix.length]; if (area(P[a], P[b], P[c]) <= 1e-12) continue;
      if (ix.some((q) => q !== a && q !== b && q !== c && area(P[a], P[b], P[q]) >= 0 && area(P[b], P[c], P[q]) >= 0 && area(P[c], P[a], P[q]) >= 0)) continue;
      out.push([a, b, c]); ix.splice(i, 1); cut = true; break; }
    if (!cut) ix.splice(0, 1); }
  if (ix.length === 3) out.push([...ix]); return out;
}
/** A flat outline made thick (d), with rounded edges (b). The middle is z = 0. shrink: the edges close in on the middle (for outlines with a sharp tip). */
function slab(P, d, b = .03, steps = 4, shrink = false) {
  const n = P.length, en = P.map((p, i) => { const q = P[(i + 1) % n]; return norm([q[1] - p[1], p[0] - q[0]]); }), out = [];
  const vn = P.map((_, i) => norm([en[i][0] + en[(i + n - 1) % n][0], en[i][1] + en[(i + n - 1) % n][1]])), miter = P.map((_, i) => 1 / Math.max(.5, vn[i][0] * en[i][0] + vn[i][1] * en[i][1]));
  const sharp = P.map((_, i) => { const a = en[i], c = en[(i + n - 1) % n]; return a[0] * c[0] + a[1] * c[1] < .8; });
  const levels = []; for (let i = 0; i <= steps; i++) { const a = -90 + (90 * i) / steps; levels.push([b * (1 - Math.cos(a * D)), -d / 2 + b + b * Math.sin(a * D), Math.cos(a * D), Math.sin(a * D)]); }
  for (let i = 0; i <= steps; i++) { const a = (90 * i) / steps; levels.push([b * (1 - Math.cos(a * D)), d / 2 - b + b * Math.sin(a * D), Math.cos(a * D), Math.sin(a * D)]); }
  const big = Math.max(...P.map((p) => Math.hypot(...p))), inset = (i, o) => (shrink ? P[i].map((x) => x * (1 - o / big)) : P[i].map((x, j) => x - vn[i][j] * miter[i] * o));
  const at = (i, L, e) => { const N = sharp[i] ? en[e] : vn[i]; return { p: [...inset(i, L[0]), L[1]], n: norm([N[0] * L[2], N[1] * L[2], L[3]]), uv: [0, 0] }; };
  for (let l = 0; l < levels.length - 1; l++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; quad(out, at(i, levels[l], i), at(j, levels[l], i), at(j, levels[l + 1], i), at(i, levels[l + 1], i)); }
  const cap = P.map((_, i) => inset(i, b));
  ears(cap).forEach(([a, c, e]) => { [a, c, e].forEach((k) => out.push({ p: [...cap[k], d / 2], n: [0, 0, 1], uv: [0, 0] })); [a, e, c].forEach((k) => out.push({ p: [...cap[k], -d / 2], n: [0, 0, -1], uv: [0, 0] })); });
  return out;
}
const roundRect = (w, h, r, n = 7) => [...arc(w / 2 - r, -h / 2 + r, r, -90, 0, n), ...arc(w / 2 - r, h / 2 - r, r, 0, 90, n), ...arc(-w / 2 + r, h / 2 - r, r, 90, 180, n), ...arc(-w / 2 + r, -h / 2 + r, r, 180, 270, n)];
const block = (w, h, d, r = .08, b = .03) => slab(roundRect(w, h, r), d, b);
/** A flat face for a picture, front side only; the picture fills it, its first row at the top. */
function face(P) { const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return ears(P).flat().map((k) => ({ p: [P[k][0], P[k][1], 0], n: [0, 0, 1], uv: [(P[k][0] - x0) / (x1 - x0), (y1 - P[k][1]) / (y1 - y0)] })); }

/* ---------- the pictures on the screens (abstract: no names, no words of anyone) ---------- */
const svg = (w, h, inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${inner}</svg>`;
const r = (x, y, w, h, f, q = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${f}"/>`, c = (x, y, q, f) => `<circle cx="${x}" cy="${y}" r="${q}" fill="${f}"/>`;
const B = '#0072bc', K = '#ed0677', Y = '#ffcb08', I = '#14171d', W = '#ffffff', L = '#e4e7ec';
const heart = (x, y, s, f) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 8C-14-2-9-12-3-10-1-9 0-7 0-6 0-7 1-9 3-10 9-12 14-2 0 8Z" fill="${f}"/>`;
const ART = {
  phone: [460, 960, r(0, 0, 460, 960, W) + r(150, 22, 160, 34, I, 17) + c(62, 118, 32, Y) + r(110, 98, 150, 16, I, 8) + r(110, 124, 90, 12, L, 6) + r(0, 172, 460, 470, B) + c(330, 330, 190, K) + c(130, 560, 170, Y) + r(120, 292, 210, 210, W, 105) + `<path d="M200 350l90 47-90 47z" fill="${I}"/>` + r(0, 642, 460, 318, W)
    + heart(56, 700, 2.3, K) + c(130, 696, 21, 'none') + `<circle cx="130" cy="696" r="19" fill="none" stroke="${I}" stroke-width="6"/><path d="M182 678l44 18-44 20 8-20z" fill="${I}"/>` + r(34, 748, 300, 16, I, 8) + r(34, 780, 390, 12, L, 6) + r(34, 804, 340, 12, L, 6) + r(34, 850, 186, 66, L, 16) + r(240, 850, 186, 66, Y, 16)],
  laptop: [1200, 760, r(0, 0, 1200, 760, '#0d1b2e') + c(960, 330, 330, B) + c(1080, 520, 210, K) + c(790, 520, 120, Y) + r(48, 40, 120, 26, W, 13) + [640, 760, 880].map((x) => r(x, 46, 78, 13, 'rgba(255,255,255,.75)', 7)).join('') + r(1030, 34, 122, 38, Y, 19)
    + r(48, 210, 480, 56, W, 10) + r(48, 286, 380, 56, W, 10) + r(48, 376, 420, 14, 'rgba(255,255,255,.55)', 7) + r(48, 404, 350, 14, 'rgba(255,255,255,.55)', 7) + r(48, 456, 176, 54, K, 27) + [0, 1, 2].map((i) => r(48 + i * 376, 610, 352, 150, W, 18) + r(72 + i * 376, 640, 60, 60, [B, K, Y][i], 16) + r(150 + i * 376, 648, 170, 14, I, 7) + r(150 + i * 376, 676, 120, 12, L, 6)).join('')],
  camera: [600, 400, r(0, 0, 600, 400, '#bfe3f7') + c(450, 110, 52, Y) + `<path d="M0 330L170 150 290 270 400 180 600 350V400H0z" fill="${B}"/><path d="M0 400L120 290 250 370 360 300 600 400z" fill="#0b3f69"/>` + `<path d="M40 90V40H90M510 40h50v50M560 310v50h-50M90 360H40v-50" fill="none" stroke="#fff" stroke-width="8"/>` + r(240, 150, 120, 90, 'none') + `<rect x="240" y="155" width="120" height="90" fill="none" stroke="${Y}" stroke-width="6"/>` + c(70, 66, 10, K)],
  board: [900, 620, r(0, 0, 900, 620, I) + [206, 412].map((y) => r(36, y, 828, 5, '#5d6472')).join('') + r(448, 212, 5, 200, '#5d6472') + `<g font-family="Arial, sans-serif" font-weight="700" font-size="42" fill="#c9ced6"><text x="40" y="70">PROD.</text><text x="40" y="268">SCENE</text><text x="484" y="268">TAKE</text><text x="40" y="474">DATE</text></g>` + r(220, 88, 560, 58, B, 29) + `<g font-family="Arial, sans-serif" font-weight="700" font-size="118" fill="#fff"><text x="230" y="380">1</text><text x="690" y="380" fill="${Y}">1</text></g>` + r(220, 492, 380, 48, K, 24)],
  bubble: [900, 620, r(0, 0, 900, 620, B) + [250, 450, 650].map((x, i) => c(x, 310, 62, [W, W, Y][i])).join('')],
  ring: [460, 900, r(0, 0, 460, 900, K) + c(110, 190, 240, Y) + c(400, 740, 250, B) + c(230, 400, 74, '#f3c9a5') + `<path d="M90 690c0-120 50-190 140-190s140 70 140 190v210H90z" fill="${W}"/><path d="M150 400c-14-96 40-128 84-126 58 2 92 44 76 126-14-44-34-62-76-62-44 0-70 20-84 62z" fill="${I}"/>` + r(40, 46, 104, 42, W, 21) + c(66, 67, 10, K) + r(84, 61, 42, 12, I, 6) + `<circle cx="230" cy="808" r="46" fill="none" stroke="${W}" stroke-width="10"/>` + c(230, 808, 30, W)],
  editor: [1000, 600, r(0, 0, 1000, 600, '#161b25') + r(24, 24, 196, 330, '#232a38', 12) + [0, 1, 2, 3, 4, 5].map((i) => r(42 + (i % 2) * 84, 44 + Math.floor(i / 2) * 100, 74, 84, [B, Y, K, '#4a5468', K, B][i], 8)).join('') + r(240, 24, 540, 330, B, 12) + `<clipPath id="v"><rect x="240" y="24" width="540" height="330" rx="12"/></clipPath><g clip-path="url(#v)">` + c(640, 120, 190, K) + c(360, 340, 150, Y) + '</g>' + c(510, 189, 52, W) + `<path d="M494 160l50 29-50 29z" fill="${I}"/>`
    + r(800, 24, 176, 330, '#232a38', 12) + [0, 1, 2, 3, 4].map((i) => r(820, 54 + i * 58, 136, 8, '#4a5468', 4) + c(840 + ((i * 47) % 100), 58 + i * 58, 11, [Y, W, K, W, Y][i])).join('') + r(24, 374, 952, 202, '#232a38', 12)
    + [[44, 392, 210, B], [262, 392, 300, K], [570, 392, 170, B], [748, 392, 200, Y], [120, 438, 180, Y], [420, 438, 240, W], [44, 484, 420, '#2d8a6e'], [472, 484, 380, '#2d8a6e']].map(([x, y, w, f]) => r(x, y, w, 36, f, 7)).join('') + Array.from({ length: 60 }, (_, i) => r(54 + i * 13.2, 502 - (4 + ((i * 7) % 11)), 5, 2 * (4 + ((i * 7) % 11)), 'rgba(255,255,255,.7)', 2)).join('') + r(498, 380, 5, 190, W) + c(500, 384, 11, W)],
  month: [1000, 190, r(0, 0, 1000, 190, B) + r(70, 76, 330, 38, W, 19) + r(70, 76, 330, 38, 'none') + c(840, 95, 34, Y) + c(920, 95, 34, K)],
  post: [800, 800, r(0, 0, 800, 800, Y) + c(610, 210, 240, B) + c(200, 650, 290, K) + `<path d="M400 190l62 128 141 20-102 99 24 141-125-66-125 66 24-141-102-99 141-20z" fill="${W}"/>`],
  plaque: [650, 400, '<g transform="scale(.5)">' + r(0, 0, 1300, 800, W) + `<g transform="translate(650 262)"><circle cx="-62" r="118" fill="${B}"/><circle cx="62" r="118" fill="${Y}"/><path d="M0-100.4a118 118 0 0 1 0 200.8a118 118 0 0 1 0-200.8z" fill="${K}"/></g>`
    + `<g text-anchor="middle" font-family="Arial, 'DejaVu Sans', sans-serif" font-weight="700" fill="${I}"><text x="650" y="546" font-size="116" letter-spacing="5">YOUR LOGO</text><text x="650" y="690" font-size="96">شعارك</text></g></g>`], // about the size it shows at, so the letters stay smooth
};

/* ---------- the objects ---------- */
const heartShape = (s) => { const P = []; for (let i = 0; i < 48; i++) { const t = -(i / 48) * 2 * Math.PI; P.push([(16 * Math.sin(t) ** 3) * s, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * s]); } return P; };
const love = (k, d, b) => slab(heartShape(k), d, b, 4, true);
/** A speech bubble: a rounded box with a tail under it. side -1 = tail on the left. */
const bubble = (w, h, q, d, b, side = -1) => { const x = side * w * .24, t = h * .19, tail = [[x + t, -h / 2 + b * 2], [x - t, -h / 2 + b * 2], [x + side * t * 1.5, -h / 2 - t * 1.5]]; if ((tail[1][0] - tail[0][0]) * (tail[2][1] - tail[0][1]) - (tail[1][1] - tail[0][1]) * (tail[2][0] - tail[0][0]) < 0) tail.reverse(); return [...slab(roundRect(w, h, q, 9), d, b, 5), ...slab(tail, d * .62, .02, 2)]; };
const hex = (R0, q = .09) => { const V = Array.from({ length: 6 }, (_, i) => [R0 * Math.cos((60 * i + 30) * D), R0 * Math.sin((60 * i + 30) * D)]), P = []; V.forEach((v, i) => { const a = V[(i + 5) % 6], b = V[(i + 1) % 6], u = norm(sub(a, v)), w = norm(sub(b, v)); for (let k = 0; k <= 4; k++) { const t = k / 4, A = v.map((x, j) => x + u[j] * q), C = v.map((x, j) => x + w[j] * q); P.push(v.map((x, j) => (1 - t) ** 2 * A[j] + 2 * t * (1 - t) * x + t * t * C[j])); } }); return P; };

const OBJECTS = {
  pencil() {
    const R0 = .4, lean = (t) => put(t, [0, 0, 0], [0, 0, -24]);
    /* the painted body ends in scallops where the sharpened wood starts: the cone cuts the six flat sides */
    const H = hex(R0), len = 3.1, cone = (rad) => -len / 2 + (rad - R0) * 1.9, body = [];
    H.forEach((p, i) => { const q = H[(i + 1) % H.length], n = norm([q[1] - p[1], p[0] - q[0]]), m = 6; for (let k = 0; k < m; k++) { const A = p.map((x, j) => x + ((q[j] - x) * k) / m), C = p.map((x, j) => x + ((q[j] - x) * (k + 1)) / m);
      const v = (s, y) => ({ p: [s[0], y, -s[1]], n: [n[0], 0, -n[1]], uv: [0, 0] }); quad(body, v(A, cone(Math.hypot(...A))), v(C, cone(Math.hypot(...C))), v(C, len / 2), v(A, len / 2)); } });
    const wood = lathe([[.105, cone(R0) - 1.02 * (R0 - .105) / R0 * 1.02], [R0 * .999, cone(R0) + .0]], 48), y0 = wood.reduce((a, v) => Math.min(a, v.p[1]), 9);
    return { sun: lean(body), wood: lean(wood), ink: lean(lathe([[0, y0 - .36], [.02, y0 - .35], [.105, y0]], 32)),
      metal: lean(lathe([[R0 * .93, len / 2 - .02], [R0 * .99, len / 2], ...[0, 1, 2, 3].flatMap((i) => [[R0 * .99, len / 2 + .06 + i * .12], [R0 * .92, len / 2 + .09 + i * .12], [R0 * .92, len / 2 + .13 + i * .12], [R0 * .99, len / 2 + .16 + i * .12]]), [R0 * .99, len / 2 + .6], [R0 * .88, len / 2 + .61]], 48)),
      pink: lean(put(lathe([[R0 * .88, 0], [R0 * .88, .26], ...arc(R0 * .88 - .16, .26, .16, 0, 90, 6), [0, .42]], 48), [0, len / 2 + .58, 0])) };
  },
  camera() {
    const lens = (t) => put(t, [0, -.05, .42], [90, 0, 0]), top = (x, t, z = 0) => put(t, [x, .72, z]);
    return { paper: [...block(3, 1.44, .84, .26, .07), ...put(slab([[-.56, 0], [.56, 0], [.38, .36], [-.38, .36]], .78, .05), [0, .7, 0])],
      ink: [...put(block(3.015, .86, .855, .04, .02), [0, -.08, 0]), ...lens(lathe([[.74, 0], [.74, .2], [.7, .24], [.7, .62], [.66, .66], [.56, .66], [.5, .4], [0, .36]], 64)), ...put(block(1.9, 1.16, .05, .08, .02), [-.1, -.04, -.44])],
      metal: [...lens(lathe([[.82, -.02], [.82, .09], [.76, .12]], 64)), ...lens(lathe([[.705, .3], [.725, .32], [.725, .36], [.705, .38]], 64)), ...top(-1.08, puck(.2, .14, .03)), ...put(block(.5, .06, .4, .02, .015), [0, 1.08, 0]), ...put(pipe(Array.from({ length: 13 }, (_, i) => [0, .1 * Math.sin((i / 12) * 2 * Math.PI), .1 * Math.cos((i / 12) * 2 * Math.PI)]), .02, 8, false), [-1.56, .38, 0]), ...put(pipe(Array.from({ length: 13 }, (_, i) => [0, .1 * Math.sin((i / 12) * 2 * Math.PI), .1 * Math.cos((i / 12) * 2 * Math.PI)]), .02, 8, false), [1.56, .38, 0])],
      pink: [...top(-1.08, put(puck(.13, .1, .03), [0, .12, 0]))], blue: [...top(1.02, puck(.24, .16, .03)), ...lens(lathe([[.703, .5], [.708, .51], [.708, .56], [.703, .57]], 64))], sun: put(ball(.07, 1, 20), [-1.15, .48, .4]),
      glass: lens(lathe([[.5, .42], [.42, .5], [.3, .56], [.15, .595], [0, .605]], 48)), white: [...put(ball(.075, .3, 20), [-.17, .13, 1], [80, 0, 0]), ...put(block(.36, .2, .03, .05, .01), [0, .9, .395])],
      ['ARTWORK_Camera_screen|camera']: put(face(roundRect(1.5, 1, .04)), [-.1, -.04, -.47], [0, 180, 0]) };
  },
  phone() {
    const P = roundRect(1.6, 3.3, .26, 9), S = roundRect(1.48, 3.18, .21, 9);
    const cams = [[.42, 1.26], [.42, .86], [.08, 1.06]], back = (x, y, t, z = -.13) => put(t, [x, y, z], [-90, 0, 0]);
    return { blue: slab(P, .24, .06, 5), ink: [...put(slab(roundRect(1.53, 3.23, .235, 9), .02, .005, 2), [0, 0, .113]), ...cams.flatMap(([x, y]) => back(x, y, puck(.15, .07, .02), -.15))], soft: put(block(.86, .9, .06, .22, .02), [.27, 1.06, -.14]),
      metal: [...put(block(.04, .4, .08, .015, .01), [.805, .7, 0]), ...put(block(.04, .22, .08, .015, .01), [-.805, .9, 0]), ...put(block(.04, .22, .08, .015, .01), [-.805, .58, 0])], glass: cams.flatMap(([x, y]) => back(x, y, put(ball(.085, .35, 24), [0, .06, 0]), -.155)),
      pink: put(love(.023, .2, .06), [1.12, .98, .42], [0, -14, 10]), sun: put(bubble(.86, .56, .2, .18, .05, 1), [-1.06, -.62, .46], [0, 16, -6]), white: [-.2, 0, .2].flatMap((x) => put(ball(.055, 1, 16), [-1.06 + x * .95, -.62 - x * .1, .57 - x * .28])),
      ['ARTWORK_Phone_screen|phone']: put(face(S), [0, 0, .126]) };
  },
  laptop() {
    const lid = (t) => put(put(t, [0, 1.13, 0]), [0, .07, -1.02], [-14, 0, 0]), flat = (t, at) => put(t, at, [-90, 0, 0]), keys = [];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 12; i++) keys.push(...flat(slab(roundRect(.2, .2, .03, 2), .05, .012, 1), [-1.32 + i * .24, .075, -.72 + j * .25]));
    keys.push(...flat(slab(roundRect(1.3, .18, .03, 2), .05, .012, 1), [0, .075, .28]), ...[-1, 1].flatMap((s) => [0, 1].flatMap((i) => flat(slab(roundRect(.22, .18, .03, 2), .05, .012, 1), [s * (.86 + i * .32), .075, .28]))));
    return { metal: [...flat(block(3.4, 2.2, .14, .16, .045), [0, 0, 0]), ...lid(block(3.4, 2.2, .1, .16, .035))], ink: lid(put(slab(roundRect(3.3, 2.1, .12), .02, .005, 2), [0, 0, .046])), steel: [...flat(slab(roundRect(3.02, 1.42, .06), .02, .004, 1), [0, .064, -.3]), ...flat(slab(roundRect(1.1, .5, .06), .012, .004, 1), [0, .07, .74]), ...put(pipe([[-1.3, 0, 0], [1.3, 0, 0]], .07, 16), [0, .06, -1.05])], soft: keys,
      pink: lid(put(love(.018, .03, .01), [0, .02, -.055], [0, 180, 0])), ['ARTWORK_Laptop_screen|laptop']: lid(put(face(roundRect(3.1, 1.94, .05)), [0, .01, .058])) };
  },
  clapperboard() {
    const W0 = 3.2, sw = .42, stripes = (n) => Array.from({ length: n }, (_, i) => i).filter((i) => i % 2 === 0), stick = (up) => stripes(9).map((i) => { const x = -W0 / 2 + .1 + i * .345, s = up ? .16 : -.16; return [[x, -sw / 2 + .035], [x + .33, -sw / 2 + .035], [x + .33 + s, sw / 2 - .035], [x + s, sw / 2 - .035]].map(([a, b]) => [Math.max(-W0 / 2 + .04, Math.min(W0 / 2 - .04, a)), b]); });
    const paint = (up) => stick(up).map((P, i) => [['white', 'sun', 'white', 'pink', 'white'][i], [1, -1].flatMap((z) => put(slab(P, .02, .004, 1), [0, 0, z * .115]))]);
    const low = (t) => put(t, [0, .98, 0]), high = (t) => put(put(t, [W0 / 2, .22, 0]), [-W0 / 2, 1.2, 0], [0, 0, 17]), out = { ink: [...put(block(W0, 1.96, .2, .1, .035), [0, -.24, 0]), ...low(block(W0, sw, .22, .05, .025)), ...high(block(W0, sw, .22, .05, .025))], white: [], sun: [], pink: [],
      metal: [...put(block(.34, .5, .27, .05, .02), [-W0 / 2 + .18, 1, 0]), ...[1, -1].flatMap((z) => put(puck(.09, .06, .015, 28), [-W0 / 2 + .16, 1.2, z * .13], [z * 90, 0, 0]))] };
    paint(false).forEach(([m, t]) => out[m].push(...low(t))); paint(true).forEach(([m, t]) => out[m].push(...high(t)));
    out['ARTWORK_Clapper_board|board'] = put(face(roundRect(3.02, 1.8, .06)), [0, -.25, .104]); return out;
  },
  megaphone() {
    const aim = (t) => put(put(t, [0, 0, 0], [0, 0, -90]), [-.1, .1, 0], [0, -6, 14]), wave = (q, a = 34) => pipe(Array.from({ length: 21 }, (_, i) => { const t = (-a + (2 * a * i) / 20) * D; return [q * Math.sin(t), q * Math.cos(t), 0]; }), .065, 14);
    const horn = []; for (let i = 0; i <= 12; i++) { const t = i / 12; horn.push([.36 + .86 * t ** 1.9, -.4 + 1.75 * t]); }
    const inside = horn.slice().reverse().map(([q, y]) => [Math.max(.05, q - .06), y]);
    return { pink: aim(lathe(horn, 72)), paper: aim(lathe(inside, 72)), white: aim(lathe([[1.12, 1.33], [1.2, 1.27], [1.28, 1.31], [1.3, 1.36], [1.28, 1.41], [1.2, 1.42], [1.12, 1.36]], 72)),
      blue: aim(lathe([[0, -1.18], [.28, -1.18], ...arc(.28, -1.08, .1, -90, 0, 5), [.38, -.44], [.36, -.38]], 56)), metal: aim(lathe([[.385, -.56], [.405, -.54], [.405, -.44], [.385, -.42]], 56)),
      ink: [...aim(put(lathe([[0, -1.3], [.2, -1.3], [.24, -1.26], [.24, -1.17]], 40))), ...aim(put(block(.34, 1.05, .3, .12, .06), [.78, -.76, 0], [0, 0, 78])), ...aim(put(ball(.16, 1, 24), [0, .95, 0]))], steel: aim(lathe([[.09, -.2], [.1, .85]], 24)),
      sun: [...aim(wave(2.05, 24)), ...aim(wave(2.45, 28)), ...aim(wave(2.85, 31))] };
  },
  magnifier() {
    const tip = (t) => put(put(t, [0, 0, 0], [90, 0, 0]), [.1, .28, .62], [0, 0, 0]), handle = (t) => put(t, [.1, .28, .62], [0, 0, 180 + 38]), q = .92;
    const bar = (x, h0, w = .5) => put(block(w, h0, .5, .1, .05), [x, -1.5 + h0 / 2, -.1]);
    return { blue: bar(-1.1, 1.05), pink: bar(-.42, 1.65), sun: bar(.26, 2.25), paper: put(block(3.1, .16, 1.5, .07, .04), [-.1, -1.58, .1]), metal: [...tip(lathe([[q - .02, -.1], [q + .06, -.13], [q + .13, -.08], [q + .15, 0], [q + .13, .08], [q + .06, .13], [q - .02, .1], [q - .05, 0], [q - .02, -.1]], 72)), ...handle(lathe([[.1, q + .1], [.1, q + .34]], 28))],
      ink: handle(lathe([[.1, q + .3], [.17, q + .34], [.17, q + 1.25], [.13, q + 1.33], [0, q + 1.35]], 36)), white: bar(.94, .75), clear: tip(lathe([[0, .05], [.4, .045], [q - .03, .01]], 56)) };
  },
  'speech-bubble'() {
    const A = roundRect(2.72, 1.72, .5, 9);
    return { blue: bubble(3, 2, .62, .42, .12), sun: put(bubble(1.75, 1.15, .42, .36, .1, 1), [1.1, -1.05, -.62], [0, -8, 0]), pink: put(love(.03, .28, .09), [1.55, 1.02, .16], [0, -14, 12]), ink: [.5, 0, -.5].flatMap((y, i) => (i === 1 ? put(block(1.02, .13, .05, .06, .015), [1.1, -1.05, -.43], [0, -8, 0]) : [])),
      ['ARTWORK_Bubble_face|bubble']: put(face(A), [0, 0, .213]) };
  },
  /* content creation: a phone in a ring light on its stand */
  'ring-light'() {
    const C = [0, 1.25, 0], flat = (t) => put(t, C, [90, 0, 0]), tri = (y, q) => [90, 210, 330].map((a) => [q * Math.cos(a * D), y, q * Math.sin(a * D)]), feet = tri(-1.98, 1.05), P = roundRect(.96, 1.9, .16, 7);
    return { paper: flat(lathe([[1.16, -.1], [1.2, -.14], [1.6, -.14], [1.66, -.08], [1.66, .05], [1.6, .1], [1.57, .1], [1.57, .05], [1.19, .05], [1.19, .1], [1.16, .08], [1.16, -.1]], 84)), lamp: flat(lathe([[1.19, .04], [1.24, .13], [1.38, .17], [1.52, .13], [1.57, .04]], 84)),
      blue: put(slab(P, .14, .035, 4), C), ink: [...put(slab(roundRect(.91, 1.85, .14), .02, .005, 2), [0, C[1], .063]), ...put(block(.5, .16, .16, .05, .02), [0, .22, -.04]), ...pipe([[0, .2, -.06], [0, -.45, -.06]], .05, 16), ...feet.flatMap((f) => put(ball(.085, 1, 16), f))],
      metal: [...pipe([[0, -.42, -.06], [0, -1.62, -.06]], .065, 20), ...feet.flatMap((f) => pipe([[0, -1.12, -.06], f], .055, 14))], pink: [...put(puck(.13, .2, .03, 32), [0, -.72, -.06]), ...put(puck(.15, .24, .03, 32), [0, -1.24, -.06]), ...put(love(.02, .18, .05), [1.42, 2.55, .25], [0, -14, 10])],
      ['ARTWORK_Light_phone|ring']: put(face(roundRect(.87, 1.81, .12)), [0, C[1], .076]) };
  },
  /* video editing: the screen, with the film's clips coming out as blocks */
  'video-editor'() {
    const desk = (t, x, z, y = 0) => put(t, [x, -1.42 + y, z], [-90, 0, 0]), rows = { blue: [], pink: [], sun: [], white: [] };
    [[-1.4, .62, 'blue'], [-.5, 1.06, 'pink'], [.52, .86, 'sun'], [1.34, .66, 'blue']].forEach(([x, w, m]) => rows[m].push(...desk(block(w, .3, .2, .05, .03), x, 1.02, .14)));
    [[-1.1, .96, 'sun'], [.06, 1.2, 'blue'], [1.16, .88, 'pink']].forEach(([x, w, m]) => rows[m].push(...desk(block(w, .3, .2, .05, .03), x, 1.42, .14)));
    return { ink: [...put(block(3.7, 2.3, .14, .12, .035), [0, .42, 0]), ...desk(block(3.6, 1, .1, .1, .03), 0, 1.22)], metal: [...put(block(.5, .9, .12, .05, .03), [0, -.95, -.14]), ...desk(block(1.4, .8, .08, .12, .03), 0, -.05, -.01)],
      ...rows, white: [...pipe([[.26, -1.06, .8], [.26, -1.06, 1.62]], .035, 12), ...put(ball(.09, 1, 20), [.26, -1.06, .8]), ...put(slab([[-.12, -.2], [.22, 0], [-.12, .2]], .09, .025, 3), [1.72, 1.42, .47])], pink: [...rows.pink, ...put(puck(.5, .2, .07, 56), [1.75, 1.42, .22], [90, 0, 0])],
      ['ARTWORK_Editing_screen|editor']: put(face(roundRect(3.5, 2.1, .06)), [0, .42, .074]) };
  },
  /* social media management: the month's posts on a desk calendar */
  'post-calendar'() {
    const lean = (t) => put(t, [0, 0, 0], [-10, 0, 0]), out = { blue: [], pink: [], sun: [], keyline: [] }, W0 = 3.3, tile = (i, j) => [-1.2 + i * .6, .42 - j * .56], plan = { '1,0': 'pink', '3,0': 'blue', '0,1': 'sun', '2,1': 'pink', '4,1': 'blue', '1,2': 'blue', '3,2': 'sun' };
    const play = slab([[-.07, -.11], [.13, 0], [-.07, .11]], .05, .012, 2), white = [];
    for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) { const m = plan[`${i},${j}`], [x, y] = tile(i, j); (m ? out[m] : out.keyline).push(...put(block(.48, .44, m ? .16 : .05, .07, .02), [x, y - .02, m ? .2 : .14])); }
    [['1,0', 'love'], ['3,0', 'play'], ['2,1', 'play'], ['4,1', 'love'], ['1,2', 'dots']].forEach(([k, s0]) => { const [x, y] = tile(...k.split(',').map(Number)), at = [x, y - .02, .3]; white.push(...(s0 === 'love' ? put(love(.0085, .05, .012), at) : s0 === 'play' ? put(play, at) : [-.11, 0, .11].flatMap((d) => put(ball(.035, 1, 12), [x + d, y - .02, .29])))); });
    const ring = pipe(Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * 2 * Math.PI; return [0, .17 * Math.sin(a), .17 * Math.cos(a)]; }), .032, 10, false);
    return { paper: lean(block(W0, 2.7, .2, .12, .04)), tint: lean(out.keyline), blue: lean([...put(block(W0 + .05, .62, .25, .1, .03), [0, 1.06, 0]), ...out.blue]), pink: lean(out.pink), sun: lean(out.sun), white: lean(white), metal: lean([-1.2, -.72, -.24, .24, .72, 1.2].flatMap((x) => put(ring, [x, 1.36, 0]))),
      ink: put(block(W0 * .96, 2.6, .1, .1, .03), [0, -.06, -.62], [14, 0, 0]), ['ARTWORK_Calendar_top|month']: lean(put(face(roundRect(3.1, .54, .06)), [0, 1.05, .129])) };
  },
  /* social posts: one card in front, two waiting behind it, and the reactions */
  'post-cards'() {
    const card = (w = 2.1, h = 2.75) => block(w, h, .12, .16, .035), A = (t) => put(t, [0, 0, .3]);
    return { paper: A(card()), blue: put(card(), [-.62, .1, -.15], [0, 0, 11]), sun: put(card(), [.62, .06, -.5], [0, 0, -11]), pink: [...put(slab([...roundRect(1.25, .68, .3, 9)], .24, .07, 5), [1.12, 1.2, .62], [0, -8, 0]), ...A(put(love(.0095, .05, .012), [-.76, -.91, .08]))],
      white: [...put(love(.0145, .1, .03), [.86, 1.2, .79], [0, -8, 0]), ...put(block(.1, .32, .08, .04, .02), [1.34, 1.2, .74], [0, -8, 0]), ...put(block(.32, .1, .08, .04, .02), [1.34, 1.2, .74], [0, -8, 0])],
      ink: A([...put(slab(roundRect(.9, .1, .045, 4), .04, .01, 2), [.12, -.89, .07]), ...put(slab(roundRect(1.5, .07, .03, 4), .04, .01, 2), [0, -1.17, .07])]), ['ARTWORK_Post_picture|post']: A(put(face(roundRect(1.86, 1.86, .09)), [0, .32, .064])) };
  },
  /* voice-over and podcasts */
  microphone() {
    const T = (t) => put(t, [0, .55, 0], [0, 0, -14]), mesh = []; for (let i = 0; i <= 9; i++) { const y = .1 + i * .11; mesh.push([.56, y], [.56, y + .06], [.52, y + .072], [.52, y + .098]); }
    const arm = Array.from({ length: 25 }, (_, i) => { const a = (-180 + (180 * i) / 24) * D; return [.84 * Math.cos(a), -.1 + .84 * Math.sin(a), 0]; });
    return { metal: T(lathe([[.52, .08], ...mesh, [.56, 1.22], ...arc(.06, 1.22, .5, 0, 90, 10), [0, 1.72]], 48)), blue: T(lathe([[0, -1.16], [.36, -1.16], ...arc(.4, -1.02, .14, -90, 0, 6), [.56, -.08]], 64)), pink: T(lathe([[.5, -.1], [.6, -.08], [.62, 0], [.6, .09], [.5, .11]], 64)), white: T(put(puck(.1, .06, .015, 28), [0, -.5, .535], [90, 0, 0])),
      ink: [...T([...pipe(arm, .07, 16), ...[-1, 1].flatMap((x) => put(puck(.15, .32, .04, 28), [x * .55, -.1, 0], [0, 0, x * -90]))]), ...pipe([[-.2, -.4, 0], [0, -.7, 0], [0, -1.75, 0]], .075, 18), ...put(puck(.95, .17, .06, 64), [0, -1.9, 0])],
      sun: [-1, 1].flatMap((d) => [[1.15, 26], [1.5, 30]].flatMap(([q, a]) => T(put(pipe(Array.from({ length: 19 }, (_, i) => { const t = (-a + (2 * a * i) / 18) * D; return [d * q * Math.cos(t), q * Math.sin(t), 0]; }), .055, 12), [0, .78, 0])))) };
  },
  /* ideas and strategy */
  'light-bulb'() {
    const T = (t) => put(t, [0, 0, 0], [0, 0, -12]), glass = [[.42, -.86], [.45, -.62], [.55, -.4], [.7, -.17], [.85, .02], [.95, .16], ...Array.from({ length: 13 }, (_, i) => { const a = (-12 + (102 * i) / 12) * D; return [1.02 * Math.cos(a), .48 + 1.02 * Math.sin(a)]; })];
    const ray = (a, q = 1.42, l = .36) => pipe([[q * Math.cos(a * D), .48 + q * Math.sin(a * D), 0], [(q + l) * Math.cos(a * D), .48 + (q + l) * Math.sin(a * D), 0]], .07, 14), some = (L) => L.flatMap((a) => ray(a));
    return { idea: T(lathe(glass, 72)), metal: T(lathe([[.3, -1.56], ...[0, 1, 2, 3].flatMap((i) => arc(.38, -1.47 + i * .16, .075, -80, 80, 5)), [.43, -.86]], 56)), ink: T(lathe([[0, -1.74], [.16, -1.73], [.31, -1.56], [.3, -1.54]], 40)),
      blue: T(some([0, 90, 180])), pink: T(some([30, 120, 210])), sun: T(some([-30, 60, 150])) };
  },
  /* 60 x 40 cm: a white printed panel on a clear sheet, held off the wall by four metal fixings */
  plaque() {
    const sheet = slab(roundRect(6, 4, .14), .1, .016, 3), side = (v) => Math.abs(v.n[2]) < .9, plate = [], rim = [];
    for (let i = 0; i < sheet.length; i += 3) { const t = sheet.slice(i, i + 3); (t.every(side) ? rim : plate).push(...t); }
    const at = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [x * 2.68, y * 1.68]), on = (z, t) => at.flatMap(([x, y]) => put(t, [x, y, z], [90, 0, 0]));
    return { white: put(block(4.94, 3.04, .07, .06, .014), [0, 0, .083]), ['ARTWORK_Plaque_face|plaque']: put(face(roundRect(4.88, 3, .05)), [0, 0, .119]), plate, rim,
      steel: on(-.56, puck(.13, .5, .015, 40)), metal: on(.05, lathe([[0, 0], [.19, 0], [.19, .09], [.16, .12], [0, .12]], 48)), ink: on(.16, puck(.055, .014, .003, 6)) };
  },
};

/* ---------- writing a .glb ---------- */
const lin = (hx) => [1, 3, 5].map((i) => Math.round((parseInt(hx.slice(i, i + 2), 16) / 255) ** 2.2 * 1e4) / 1e4);
function glb(parts, art) {
  const chunks = [], views = [], acc = [], mats = [], prims = [], images = [], textures = []; let at = 0;
  const add = (buf, target) => { const pad = (4 - (at % 4)) % 4; if (pad) { chunks.push(Buffer.alloc(pad)); at += pad; } views.push({ buffer: 0, byteOffset: at, byteLength: buf.length, ...(target ? { target } : {}) }); chunks.push(buf); at += buf.length; return views.length - 1; };
  Object.entries(parts).filter(([, t]) => t.length).forEach(([key, tris]) => {
    const [name, pic] = key.split('|'), m = MAT[name], seen = new Map(), pos = [], nor = [], uv = [], ix = [];
    for (let i = 0; i < tris.length; i += 3) { const T = tris.slice(i, i + 3), k = T.map((v) => [...v.p, ...norm(v.n), ...v.uv].map((x) => Math.round(x * 1e4)).join()); 
      const a = cross(sub(T[1].p, T[0].p), sub(T[2].p, T[0].p)); if (Math.hypot(...a) < 1e-9) continue; const turn = a[0] * T[0].n[0] + a[1] * T[0].n[1] + a[2] * T[0].n[2] + a[0] * T[1].n[0] + a[1] * T[1].n[1] + a[2] * T[1].n[2] < 0;
      (turn ? [0, 2, 1] : [0, 1, 2]).forEach((q) => { if (!seen.has(k[q])) { seen.set(k[q], pos.length / 3); pos.push(...T[q].p); nor.push(...norm(T[q].n)); uv.push(...T[q].uv); } ix.push(seen.get(k[q])); }); }
    const n = pos.length / 3, mm = (f) => [0, 1, 2].map((c0) => { let v = pos[c0]; for (let i = c0; i < pos.length; i += 3) v = f(v, pos[i]); return Math.fround(v); });
    const wide = n > 65535, A = [{ bufferView: add(Buffer.from(new Float32Array(pos).buffer), 34962), componentType: 5126, count: n, type: 'VEC3', min: mm(Math.min), max: mm(Math.max) }, { bufferView: add(Buffer.from(new Float32Array(nor).buffer), 34962), componentType: 5126, count: n, type: 'VEC3' }, ...(pic ? [{ bufferView: add(Buffer.from(new Float32Array(uv).buffer), 34962), componentType: 5126, count: n, type: 'VEC2' }] : []),
      { bufferView: add(Buffer.from(wide ? new Uint32Array(ix).buffer : new Uint16Array(ix).buffer), 34963), componentType: wide ? 5125 : 5123, count: ix.length, type: 'SCALAR' }], b = acc.length; acc.push(...A);
    if (pic) { images.push({ bufferView: add(art[pic]), mimeType: 'image/jpeg' }); textures.push({ source: images.length - 1 }); }
    mats.push(pic ? { name, pbrMetallicRoughness: { baseColorTexture: { index: textures.length - 1 }, metallicFactor: 0, roughnessFactor: .35 } } : { name, pbrMetallicRoughness: { baseColorFactor: [...lin(m[0]), m[2] || 1], metallicFactor: 0, roughnessFactor: m[1] }, ...(m[3] ? { emissiveFactor: lin(m[0]).map((x) => x * m[3]) } : {}), ...(m[2] ? { alphaMode: 'BLEND', doubleSided: true } : {}) });
    prims.push({ attributes: { POSITION: b, NORMAL: b + 1, ...(pic ? { TEXCOORD_0: b + 2 } : {}) }, indices: b + A.length - 1, material: mats.length - 1 });
  });
  const pad = Buffer.alloc((4 - (at % 4)) % 4), bin = Buffer.concat([...chunks, pad]);
  let j = Buffer.from(JSON.stringify({ asset: { version: '2.0', generator: 'Dorma scripts/agency-models.mjs' }, scene: 0, scenes: [{ nodes: prims.map((_, i) => i) }], nodes: prims.map((_, i) => ({ mesh: i })), meshes: prims.map((p) => ({ primitives: [p] })), materials: mats, accessors: acc, bufferViews: views, buffers: [{ byteLength: bin.length }], ...(images.length ? { images, textures } : {}) }));
  j = Buffer.concat([j, Buffer.alloc((4 - (j.length % 4)) % 4, 32)]);
  const head = (n, t) => { const b = Buffer.alloc(8); b.writeUInt32LE(n, 0); b.writeUInt32LE(t, 4); return b; }, top = Buffer.alloc(12); top.writeUInt32LE(0x46546c67, 0); top.writeUInt32LE(2, 4); top.writeUInt32LE(12 + 8 + j.length + 8 + bin.length, 8);
  return Buffer.concat([top, head(j.length, 0x4e4f534a), j, head(bin.length, 0x004e4942), bin]);
}

const { chromium } = createRequire(import.meta.url)('playwright'), browser = await chromium.launch(), page = await browser.newPage(), art = {};
for (const [k, [w, h, inner]] of Object.entries(ART)) { await page.setViewportSize({ width: w, height: h }); await page.setContent(`<style>body{margin:0}svg{display:block}</style>${svg(w, h, inner)}`); art[k] = await page.screenshot({ type: 'jpeg', quality: 86 }); }
await browser.close();
const FILE = { plaque: 'acrylic-wall-plaque' }, only = process.argv.slice(2);
for (const [name, make] of Object.entries(OBJECTS)) { if (only.length && !only.includes(name)) continue; const b = glb(make(), art), f = `${FILE[name] || 'agency-' + name}.glb`; fs.writeFileSync(OUT + f, b); console.log(f, b.length); }
