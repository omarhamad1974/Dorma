/* ================= PRODUCT MOCKUPS: SETTINGS, PHOTOS AND GEOMETRY =================
   Library › Product mockups: the team's OWN photos of blank products (a mug, a t-shirt, a roll-up stand…). On each
   photo the editor marks the print area once with four corners (and a bend for round things like mugs); after that
   any design (this site's logo or a Library picture) is put on every photo in the browser, with the photo's folds
   and shadows showing through, and each result is saved as a NEW Library item. Post pictures, Video maker and
   Ads only carousels then use it like any other picture. Nothing is sent to an outside service.
   Settings and the product photos live in cfg.mockups (each site has its own, like its own logo and Library).
   This file has no DOM code (settings, geometry, names), so it is tested on its own (tests/mockup.test.ts).
   The studio screens and drawing live in mockuppanel.js. */

/** Kinds of product, used for the names of the saved pictures and the photo search. */
export const MOCK_KINDS = [
  ["mug", { en: "Mug", ar: "كوب" }, "blank white mug mockup"],
  ["tshirt", { en: "T-shirt", ar: "تي شيرت" }, "blank white t-shirt mockup"],
  ["notebook", { en: "Notebook", ar: "دفتر" }, "blank notebook mockup"],
  ["rollup", { en: "Roll-up stand", ar: "رول أب" }, "blank roll up banner stand"],
  ["cards", { en: "Business cards", ar: "بطاقات عمل" }, "blank business card mockup"],
  ["flyer", { en: "Flyer", ar: "نشرة" }, "blank flyer paper mockup"],
  ["brochure", { en: "Brochure", ar: "بروشور" }, "blank brochure mockup"],
  ["bag", { en: "Bag", ar: "حقيبة" }, "blank tote bag mockup"],
  ["sign", { en: "Shop sign", ar: "لافتة محل" }, "blank shop sign storefront"],
  ["billboard", { en: "Billboard", ar: "لوحة إعلانية" }, "blank billboard mockup"],
  ["box", { en: "Box", ar: "علبة" }, "blank box packaging mockup"],
  ["other", { en: "Product", ar: "منتج" }, "blank product mockup"]
];
export const kindOf = k => MOCK_KINDS.find(x => x[0] === k) || MOCK_KINDS[MOCK_KINDS.length - 1];

/** How the design sits on the photo. "print" multiplies (white stays the product, folds and shadows show);
    "solid" covers the photo, with "shade" putting some of the photo's light back on top. */
export const MOCK_LOOKS = [["print", "Printed on (the photo's folds and shadows show through)"], ["solid", "Solid (covers the photo, for dark products)"]];
export const MOCK_FITS = [["fit", "Whole design inside the area"], ["fill", "Fill the area (crop the edges)"]];
export const MOCK_DESIGNS = [["logo", "This site's logo"], ["picture", "A picture from the Library"]];
export const MOCK_LOGOS = [["auto", "Automatic: colour logo on light photos, white on dark"], ["colour", "Colour logo"], ["white", "White logo"]];
export const MOCK_FORMATS = [["jpeg", "JPEG (smaller)"], ["png", "PNG (sharpest)"]];
export const MOCK_PLACES = [["mockups", "A “Mockups” category"], ["pick", "A category I pick"]];

/** One product photo, as first added: the corners start as a box in the middle. */
export const PHOTO_DEFAULTS = {
  kind: "other",
  corners: [[0.3, 0.3], [0.7, 0.3], [0.7, 0.7], [0.3, 0.7]],  // tl, tr, br, bl, as parts (0–1) of the photo's width and height
  bend: 0,          // -1 … 1: how much the top and bottom edges curve (a mug seen from above: positive)
  wrap: 0,          // 0 … 1: squeezes the design towards the sides as on a cylinder
  look: "print",
  shade: 0.35,      // solid: how much of the photo's light goes back on top
  opacity: 0.95,
  fit: "fit",
  scale: 80,        // design size, %: of the area's inside (fit) or of the cover size (fill)
  dx: 0, dy: 0,     // design moved from the centre, as parts of the area's width and height (-1 … 1)
  rot: 0,           // design turned, degrees (-180 … 180)
  hidden: false
};
/** Animated GIF of a mockup: a slow zoom, a shine across the print, or a different design every step. */
export const MOCK_GIF_KINDS = [["zoom", "Slow zoom in"], ["shine", "Shine across the print"], ["cycle", "A different design every step"]];
export const GIF_DEFAULTS = { kind: "zoom", seconds: 3, fps: 12, size: 600, zoom: 1.15, designs: [], hold: 1.2 };
export const MOCK_DEFAULTS = {
  design: "logo", picture: "", logo: "auto",
  photos: [],       // { id, media, name {en,ar}, ...PHOTO_DEFAULTS }
  maxSide: 2400,    // the saved picture's longer side, px
  format: "jpeg", quality: 0.9,
  place: "mockups", category: "",
  suffix: { en: "mockup", ar: "نموذج" },
  gif: GIF_DEFAULTS
};

const isObj = v => v && typeof v === "object" && !Array.isArray(v);
const clamp = (v, lo, hi, d) => { const n = +v; return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
const oneOf = (v, list, d) => list.some(x => x[0] === v) ? v : d;

/** One product photo with every gap filled. Null without a Library picture. */
export function normalizePhoto(p) {
  if (!isObj(p) || typeof p.media !== "string" || !p.media) return null;
  const D = PHOTO_DEFAULTS, nm = isObj(p.name) ? p.name : {};
  const cs = Array.isArray(p.corners) && p.corners.length === 4 && p.corners.every(c => Array.isArray(c) && c.length === 2 && c.every(n => Number.isFinite(+n)))
    ? p.corners.map(c => [clamp(c[0], -0.5, 1.5, 0), clamp(c[1], -0.5, 1.5, 0)]) : D.corners.map(c => c.slice());
  return {
    id: typeof p.id === "string" && p.id ? p.id : "mp-" + Math.random().toString(36).slice(2, 9),
    media: p.media,
    name: { en: typeof nm.en === "string" ? nm.en : "", ar: typeof nm.ar === "string" ? nm.ar : "" },
    kind: oneOf(p.kind, MOCK_KINDS, D.kind),
    corners: cs,
    bend: clamp(p.bend, -1, 1, D.bend), wrap: clamp(p.wrap, 0, 1, D.wrap),
    look: oneOf(p.look, MOCK_LOOKS, D.look), shade: clamp(p.shade, 0, 1, D.shade), opacity: clamp(p.opacity, 0.1, 1, D.opacity),
    fit: oneOf(p.fit, MOCK_FITS, D.fit),
    scale: p.fit === "fill" && p.v !== 2 ? 100 : clamp(p.scale, 10, 300, D.scale),   // before v2, "fill" ignored the size
    dx: clamp(p.dx, -1, 1, 0), dy: clamp(p.dy, -1, 1, 0), rot: clamp(p.rot, -180, 180, 0),
    hidden: p.hidden === true, v: 2,
    ...(p.ready === true ? { ready: true } : {})   // approved for the Shop's logo preview (logopreview.js)
  };
}
/** The site's mockup settings with every gap filled (older saves have none). */
export function mockupSettings(cfg) {
  const s = isObj(cfg && cfg.mockups) ? cfg.mockups : {}, D = MOCK_DEFAULTS, suf = isObj(s.suffix) ? s.suffix : {};
  const seen = new Set(), photos = [];
  (Array.isArray(s.photos) ? s.photos : []).forEach(p => { const n = normalizePhoto(p); if (n && !seen.has(n.id)) { seen.add(n.id); photos.push(n); } });
  return {
    design: oneOf(s.design, MOCK_DESIGNS, D.design),
    picture: typeof s.picture === "string" ? s.picture : "",
    logo: typeof s.logo === "string" && s.logo ? s.logo : D.logo,
    photos,
    maxSide: clamp(s.maxSide, 800, 4000, D.maxSide),
    format: oneOf(s.format, MOCK_FORMATS, D.format),
    quality: clamp(s.quality, 0.5, 1, D.quality),
    place: oneOf(s.place, MOCK_PLACES, D.place),
    category: typeof s.category === "string" ? s.category : "",
    suffix: { en: typeof suf.en === "string" ? suf.en : D.suffix.en, ar: typeof suf.ar === "string" ? suf.ar : D.suffix.ar },
    gif: gifSettings(s.gif)
  };
}
/** The GIF settings with every gap filled. */
export function gifSettings(g) {
  const o = isObj(g) ? g : {}, D = GIF_DEFAULTS;
  return { kind: oneOf(o.kind, MOCK_GIF_KINDS, D.kind), seconds: clamp(o.seconds, 1, 8, D.seconds), fps: Math.round(clamp(o.fps, 5, 20, D.fps)),
    size: Math.round(clamp(o.size, 240, 1080, D.size)), zoom: clamp(o.zoom, 1, 1.6, D.zoom), hold: clamp(o.hold, 0.3, 4, D.hold),
    designs: Array.isArray(o.designs) ? o.designs.filter(x => typeof x === "string" && x).slice(0, 12) : [] };
}
/** The frames of a GIF: for each, the time (0–1), the zoom, the shine's place (-1 = none) and which design.
    "cycle" shows each design for g.hold seconds; the others last g.seconds. */
export function gifPlan(g, nDesigns = 1) {
  const cyc = g.kind === "cycle", n = Math.max(1, nDesigns);
  const secs = cyc ? g.hold * n : g.seconds, count = Math.max(2, Math.min(200, Math.round(secs * g.fps)));
  const out = [];
  for (let i = 0; i < count; i++) {
    const t = i / count, ease = 0.5 - 0.5 * Math.cos(Math.PI * 2 * t);   // there and back, so the loop has no jump
    out.push({ t, zoom: g.kind === "zoom" ? 1 + (g.zoom - 1) * ease : 1, shine: g.kind === "shine" ? -0.3 + 1.6 * t : -1,
      design: cyc ? Math.min(n - 1, Math.floor(t * n)) : 0, delay: Math.round(1000 / g.fps) });
  }
  return out;
}
/** A new product photo for a Library picture, with a first guess of the kind from its name. */
export function newPhoto(mediaId, label = "") {
  const t = (label || "").toLowerCase();
  const guess = [["mug", /mug|cup|كوب/], ["tshirt", /shirt|tee|قميص|تي/], ["notebook", /note ?book|journal|دفتر/], ["rollup", /roll|pull|banner|stand/],
    ["cards", /card|بطاق/], ["brochure", /brochure|بروشور/], ["flyer", /flyer|leaflet|poster|نشر/], ["bag", /bag|tote|حقيب/], ["sign", /sign|shop|store|لافت/],
    ["billboard", /billboard|hoarding|لوحة/], ["box", /box|pack|علب/]].find(([, re]) => re.test(t));
  const kind = guess ? guess[0] : "other";
  return normalizePhoto({ id: "mp-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), media: mediaId,
    name: { en: label || "", ar: "" }, kind, bend: kind === "mug" ? 0.25 : 0, wrap: kind === "mug" ? 0.6 : 0,
    fit: ["notebook", "rollup", "cards", "flyer", "brochure", "billboard"].includes(kind) ? "fill" : "fit" });
}

/** How light a colour is, 0 (black) to 1 (white). */
export function lightOf(hex) {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || ""); if (!m) return 1;
  const [r, g, b] = [m[1], m[2], m[3]].map(x => parseInt(x, 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** Which logo for a print area this light (0–1). */
export function logoFor(choice, light) {
  if (choice !== "auto") return choice;
  return light > 0.55 ? "colour" : "white";
}
/** The canvas size for a photo w×h with its longer side at most maxSide. */
export function fitSize(w, h, maxSide) {
  const k = Math.min(1, maxSide / Math.max(1, w, h)); return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}
/** The print area's width ÷ height, from its corners on a photo of w×h. */
export function areaRatio(corners, w, h) {
  const P = corners.map(c => [c[0] * w, c[1] * h]), d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const ww = (d(P[0], P[1]) + d(P[3], P[2])) / 2, hh = (d(P[0], P[3]) + d(P[1], P[2])) / 2;
  return hh > 0 ? ww / hh : 1;
}

/** Where a design of size dw×dh goes inside an area aw×ah. "fill" covers (crops), "fit" fits inside at scale (0–1). */
export function placeDesign(dw, dh, aw, ah, fit, scale = 1) {
  if (!(dw > 0 && dh > 0 && aw > 0 && ah > 0)) return { x: 0, y: 0, w: aw || 0, h: ah || 0 };
  const k = fit === "fill" ? Math.max(aw / dw, ah / dh) : Math.min(aw / dw, ah / dh) * Math.max(0.05, Math.min(1, scale));
  const w = dw * k, h = dh * k;
  return { x: (aw - w) / 2, y: (ah - h) / 2, w, h };
}

/** The design inside the flat print area tw×th: centre, size and turn (radians), from the photo's fit, size, move and turn. */
export function designBox(dw, dh, tw, th, p) {
  const base = placeDesign(dw, dh, tw, th, p.fit, 1), k = (p.scale || 100) / 100;
  return { cx: tw / 2 + (p.dx || 0) * tw, cy: th / 2 + (p.dy || 0) * th, w: base.w * k, h: base.h * k, rot: (p.rot || 0) * Math.PI / 180 };
}
/** The (u, v) of a photo point inside the four corners (the reverse of quadPoint). Null if the shape is folded. */
export function quadInverse(q, x, y) {
  const H = homography(q); if (!H) return null;
  const [a, b, c, d, e, f, g, h] = H;
  // inverse of [[a b c][d e f][g h 1]]
  const A = e - f * h, B = c * h - b, C = b * f - c * e, D = f * g - d, E = a - c * g, F = c * d - a * f, G = d * h - e * g, Hh = b * g - a * h, I = a * e - b * d;
  const w = G * x + Hh * y + I; if (Math.abs(w) < 1e-12) return null;
  return [(A * x + B * y + C) / w, (D * x + E * y + F) / w];
}
/** Pulls a value onto a target when close (for the snap guides). Returns [value, snapped target or null]. */
export function snapTo(v, targets, tol) {
  for (const t of targets) if (Math.abs(v - t) <= tol) return [t, t];
  return [v, null];
}

/** A point inside a four-corner shape [tl, tr, br, bl] at (u, v), both 0–1, with perspective (a projective map). */
export function quadPoint(q, u, v) {
  const H = homography(q);
  if (!H) { // fall back to a straight blend when the shape is folded
    const top = lerp2(q[0], q[1], u), bot = lerp2(q[3], q[2], u); return lerp2(top, bot, v);
  }
  const d = H[6] * u + H[7] * v + 1;
  return [(H[0] * u + H[1] * v + H[2]) / d, (H[3] * u + H[4] * v + H[5]) / d];
}
const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** The projective map from the unit square to the four corners (tl, tr, br, bl). Null if they are in a line. */
export function homography(q) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  let g = 0, h = 0;
  if (Math.abs(dx3) > 1e-9 || Math.abs(dy3) > 1e-9) {
    const den = dx1 * dy2 - dx2 * dy1; if (Math.abs(den) < 1e-12) return null;
    g = (dx3 * dy2 - dx2 * dy3) / den; h = (dx1 * dy3 - dx3 * dy1) / den;
  }
  return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h];
}
/** A point of the print area at (u, v), 0–1: perspective from the corners, then the cylinder squeeze ("wrap",
    the design narrows towards the sides) and the bend (top and bottom edges curve, as a mug seen from a little above). */
export function areaPoint(q, u, v, bend = 0, wrap = 0) {
  let uu = u;
  if (wrap > 0) { const A = 2.6, cyl = 0.5 + 0.5 * Math.sin((u - 0.5) * A) / Math.sin(A / 2); uu = u + (cyl - u) * wrap; }
  const p = quadPoint(q, uu, v);
  if (!bend) return p;
  const t = quadPoint(q, uu, 0), b = quadPoint(q, uu, 1), k = bend * 0.18 * (1 - (2 * uu - 1) ** 2);
  return [p[0] + (b[0] - t[0]) * k, p[1] + (b[1] - t[1]) * k];
}
/** Cuts the print area into n×n small cells, each drawn as two flat triangles: s = the design's corners (0–1), d = on the photo. */
export function quadMesh(q, n = 12, bend = 0, wrap = 0) {
  const pts = [];
  for (let j = 0; j <= n; j++) { const row = []; for (let i = 0; i <= n; i++) row.push(areaPoint(q, i / n, j / n, bend, wrap)); pts.push(row); }
  const tris = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u0 = i / n, u1 = (i + 1) / n, v0 = j / n, v1 = (j + 1) / n;
    tris.push({ s: [[u0, v0], [u1, v0], [u1, v1]], d: [pts[j][i], pts[j][i + 1], pts[j + 1][i + 1]] });
    tris.push({ s: [[u0, v0], [u1, v1], [u0, v1]], d: [pts[j][i], pts[j + 1][i + 1], pts[j + 1][i]] });
  }
  return tris;
}
/** The outline of the print area (for clipping and the studio's corner editor), as points. */
export function areaOutline(q, bend = 0, wrap = 0, n = 24) {
  const out = [];
  for (let i = 0; i <= n; i++) out.push(areaPoint(q, i / n, 0, bend, wrap));
  for (let i = 0; i <= n; i++) out.push(areaPoint(q, 1, i / n, bend, wrap));
  for (let i = n; i >= 0; i--) out.push(areaPoint(q, i / n, 1, bend, wrap));
  for (let i = n; i >= 0; i--) out.push(areaPoint(q, 0, i / n, bend, wrap));
  return out;
}
/** The flat map (a, b, c, d, e, f for setTransform) that takes three source points onto three target points. */
export function affineFrom(s, d) {
  const [[x0, y0], [x1, y1], [x2, y2]] = s, [[u0, v0], [u1, v1], [u2, v2]] = d;
  const den = x0 * (y1 - y2) + x1 * (y2 - y0) + x2 * (y0 - y1); if (Math.abs(den) < 1e-12) return null;
  const a = (u0 * (y1 - y2) + u1 * (y2 - y0) + u2 * (y0 - y1)) / den;
  const c = (u0 * (x2 - x1) + u1 * (x0 - x2) + u2 * (x1 - x0)) / den;
  const e = (u0 * (x1 * y2 - x2 * y1) + u1 * (x2 * y0 - x0 * y2) + u2 * (x0 * y1 - x1 * y0)) / den;
  const b = (v0 * (y1 - y2) + v1 * (y2 - y0) + v2 * (y0 - y1)) / den;
  const dd = (v0 * (x2 - x1) + v1 * (x0 - x2) + v2 * (x1 - x0)) / den;
  const f = (v0 * (x1 * y2 - x2 * y1) + v1 * (x2 * y0 - x0 * y2) + v2 * (x0 * y1 - x1 * y0)) / den;
  return [a, b, c, dd, e, f];
}
/** The Library name of a mockup: "Mug mockup · Logo" (in the site's language). The photo's own name wins over the kind. */
export function mockLabel(photo, designLabel, s, lang = "en") {
  const L = lang === "ar" ? "ar" : "en", own = photo && photo.name && (photo.name[L] || "").trim();
  const name = own || kindOf(photo && photo.kind)[1][L], suf = ((s && s.suffix && s.suffix[L]) || "").trim();
  return [name + (suf ? " " + suf : ""), (designLabel || "").trim()].filter(Boolean).join(" · ");
}
/** A safe file name: mockup-mug-logo.jpg */
export function mockFileName(kind, designLabel, type) {
  const base = ("mockup-" + (kind || "product") + "-" + (designLabel || "design")).toLowerCase()
    .normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70) || "mockup";
  return base + (type === "image/png" ? ".png" : ".jpg");
}
