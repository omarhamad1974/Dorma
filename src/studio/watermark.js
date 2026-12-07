/* ================= LOGO WATERMARK: SETTINGS AND PLACEMENT =================
   Library › an image › "Add the logo": puts this site's logo on a copy of a picture (one or many at once).
   The original is never changed: the copy is a new Library item that remembers where it came from.
   The settings live in cfg.watermark (each site has its own, like its own logo and Library) and are edited in the studio.
   This file has no DOM code (settings, where the logo goes, names), so it is tested on its own (tests/watermark.test.ts).
   The drawing and the studio screens live in watermarkpanel.js. */

/** Where the logo can go. "tile" repeats it across the whole picture (harder to crop out). */
export const WM_SPOTS = [
  ["tl", "Top left"], ["tc", "Top centre"], ["tr", "Top right"],
  ["ml", "Middle left"], ["mc", "Centre"], ["mr", "Middle right"],
  ["bl", "Bottom left"], ["bc", "Bottom centre"], ["br", "Bottom right"],
  ["tile", "Repeat across the picture"]
];
/** Which logo: automatic picks white or colour from how light the picture is under the logo. */
export const WM_LOGOS = [["auto", "Automatic: white on dark, colour on light"], ["white", "White logo"], ["colour", "Colour logo"]];
/** What the copy is saved as. */
export const WM_FORMATS = [["same", "Same type as the original"], ["jpeg", "JPEG"], ["webp", "WebP (smallest)"], ["png", "PNG (sharpest, biggest)"]];
/** Where the copy goes in the Library. */
export const WM_PLACES = [["same", "Same category as the original"], ["pick", "A category I pick"]];

export const WM_DEFAULTS = {
  logo: "auto",        // auto | white | colour | an added logo version's id (Design › Logo)
  spot: "br",
  size: 18,            // logo width, % of the picture's shorter side
  opacity: 0.85,       // 0.1 – 1
  margin: 4,           // gap to the edge, % of the shorter side
  gap: 2.2,            // tile: space between logos, × the logo's width
  angle: -24,          // tile: turn in degrees
  shadow: true,        // soft shadow so a white logo reads on light parts
  format: "same",
  quality: 0.9,
  place: "same",       // same | pick
  category: "",        // when place is "pick"
  suffix: { en: "with logo", ar: "مع الشعار" }  // added to the copy's name
};

const isObj = v => v && typeof v === "object" && !Array.isArray(v);
const clamp = (v, lo, hi, d) => { const n = +v; return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
const oneOf = (v, list, d) => list.some(x => x[0] === v) ? v : d;

/** The site's watermark settings with every gap filled (older saves have none). */
export function watermarkSettings(cfg) {
  const s = isObj(cfg && cfg.watermark) ? cfg.watermark : {}, D = WM_DEFAULTS;
  const suf = isObj(s.suffix) ? s.suffix : {};
  return {
    logo: typeof s.logo === "string" && s.logo ? s.logo : D.logo,
    spot: oneOf(s.spot, WM_SPOTS, D.spot),
    size: clamp(s.size, 4, 80, D.size),
    opacity: clamp(s.opacity, 0.1, 1, D.opacity),
    margin: clamp(s.margin, 0, 20, D.margin),
    gap: clamp(s.gap, 0.6, 6, D.gap),
    angle: clamp(s.angle, -60, 60, D.angle),
    shadow: s.shadow !== false,
    format: oneOf(s.format, WM_FORMATS, D.format),
    quality: clamp(s.quality, 0.5, 1, D.quality),
    place: oneOf(s.place, WM_PLACES, D.place),
    category: typeof s.category === "string" ? s.category : "",
    suffix: { en: typeof suf.en === "string" ? suf.en : D.suffix.en, ar: typeof suf.ar === "string" ? suf.ar : D.suffix.ar }
  };
}

/** The logo's box on a W×H picture: {x, y, w, h}. ratio = logo width / height. RTL mirrors left and right. */
export function logoBox(W, H, ratio, s, { rtl = false } = {}) {
  const m = Math.min(W, H), r = ratio > 0 ? ratio : 3;
  let w = m * s.size / 100, h = w / r;
  const maxH = m * 0.6; if (h > maxH) { h = maxH; w = h * r; }
  if (w > W) { w = W; h = w / r; }
  const pad = m * s.margin / 100;
  let col = s.spot === "tile" ? "c" : s.spot[1], row = s.spot === "tile" ? "m" : s.spot[0];
  if (rtl && col !== "c") col = col === "l" ? "r" : "l";
  const x = col === "l" ? pad : col === "r" ? W - pad - w : (W - w) / 2;
  const y = row === "t" ? pad : row === "b" ? H - pad - h : (H - h) / 2;
  return { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) };
}

/** Centres of the repeated logos for "tile": a staggered grid that covers the picture even when turned. */
export function tilePoints(W, H, w, h, s) {
  const stepX = Math.max(8, w * (1 + s.gap)), stepY = Math.max(8, h * (1 + s.gap) * 1.6);
  const R = Math.hypot(W, H) / 2, cx = W / 2, cy = H / 2, out = [];
  let row = 0;
  for (let y = -R; y <= R; y += stepY, row++) {
    const off = row % 2 ? stepX / 2 : 0;
    for (let x = -R - stepX; x <= R + stepX; x += stepX) out.push({ x: cx + x + off, y: cy + y });
  }
  return out;
}

/** White or colour logo for the picture under it. light = average lightness 0–1 of that area. */
export function pickLogo(choice, light) {
  if (choice === "white" || choice === "colour") return choice;
  if (choice && choice !== "auto") return choice;
  return light > 0.62 ? "colour" : "white";
}

/** Lightness 0–1 of RGBA pixel data (every 4th pixel is enough). */
export function lightness(data) {
  let sum = 0, n = 0;
  for (let i = 0; i < data.length; i += 16) {
    if (data[i + 3] < 20) continue;
    sum += (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255; n++;
  }
  return n ? sum / n : 0;
}

/** The file type for the copy. Pictures with see-through parts stay PNG when "same". */
export function wmType(srcType, s) {
  if (s.format === "jpeg") return "image/jpeg";
  if (s.format === "webp") return "image/webp";
  if (s.format === "png") return "image/png";
  const t = String(srcType || "").toLowerCase();
  if (t === "image/png" || t === "image/webp" || t === "image/jpeg") return t;
  return "image/jpeg";
}
const EXT = { "image/jpeg": ".jpg", "image/webp": ".webp", "image/png": ".png" };
/** "printing-press.jpg" → "printing-press-logo.webp" */
export function wmFileName(name, type) {
  const base = String(name || "picture").replace(/\.[a-z0-9]{1,5}$/i, "").toLowerCase()
    .normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9؀-ۿ]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "picture";
  return base + "-logo" + (EXT[type] || ".jpg");
}
/** The copy's name in the Library: "Printing press · with logo". */
export function wmLabel(label, s, lang = "en") {
  const suf = (s.suffix && (s.suffix[lang] || s.suffix.en)) || "";
  const l = String(label || "Picture").trim();
  return suf ? l + " · " + suf : l;
}
/** The picture size to draw at: the original's, capped so huge photos stay under the upload limit. */
export function wmCanvasSize(w, h, maxSide = 4000) {
  w = Math.max(1, Math.round(+w || 1)); h = Math.max(1, Math.round(+h || 1));
  const k = Math.min(1, maxSide / Math.max(w, h));
  return { w: Math.round(w * k), h: Math.round(h * k) };
}
/** Library items that can get the logo: uploaded, GitHub and linked pictures, and generated scenes. Not videos, music or documents. */
export const canWatermark = m => !!m && (m.kind === "image" || m.kind === "scene") && !m.embed;
