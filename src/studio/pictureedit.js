/* ================= PICTURE EDITOR: THE RULES (no screen code) =================
   Library › an image › "Edit this picture": crop, turn and flip, and enhance (brightness, contrast, colour strength,
   warmth, sharpness, Auto enhance). Free and in the browser: nothing is sent to an outside service.
   The result is saved as a NEW Library item next to the original ("Save as a copy"), or replaces the picture
   (only after asking). This file is the pure part (the edit itself, the crop box maths, the pixel work, names),
   so it is tested on its own (tests/pictureedit.test.ts). The drawing and the studio screens are in picturepanel.js. */

/** Crop shapes. "free" = any shape, "orig" = keep the picture's own shape. */
export const EDIT_RATIOS = [
  ["free", "Free"], ["orig", "Same as picture"], ["16:9", "16:9 wide"], ["4:3", "4:3"], ["1:1", "Square"], ["4:5", "4:5 portrait"], ["9:16", "9:16 tall"]
];
/** The enhance sliders: key, plain label, lowest, highest. */
export const EDIT_ADJ = [
  ["brightness", "Brightness", -100, 100],
  ["contrast", "Contrast", -100, 100],
  ["saturation", "Colour strength", -100, 100],
  ["warmth", "Warmth (cooler ← → warmer)", -100, 100],
  ["sharpness", "Sharpness", 0, 100]
];
/** What the copy is saved as, and where its name comes from. */
export const EDIT_FORMATS = [["same", "Same type as the original"], ["jpeg", "JPEG"], ["webp", "WebP (smallest)"], ["png", "PNG (sharpest, biggest)"]];
export const EDIT_DEFAULTS = {
  format: "same", quality: 0.92,
  suffix: { en: "edited", ar: "معدّلة" }
};

const isObj = v => v && typeof v === "object" && !Array.isArray(v);
const clamp = (v, lo, hi, d) => { const n = +v; return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
const oneOf = (v, list, d) => list.some(x => x[0] === v) ? v : d;
const MIN_FRAC = 0.02;

/** The site's save settings with every gap filled (older saves have none). */
export function editSettings(cfg) {
  const s = isObj(cfg && cfg.pictureEdit) ? cfg.pictureEdit : {}, D = EDIT_DEFAULTS, suf = isObj(s.suffix) ? s.suffix : {};
  return {
    format: oneOf(s.format, EDIT_FORMATS, D.format),
    quality: clamp(s.quality, 0.5, 1, D.quality),
    suffix: { en: typeof suf.en === "string" ? suf.en : D.suffix.en, ar: typeof suf.ar === "string" ? suf.ar : D.suffix.ar }
  };
}

/** A fresh edit: nothing changed. */
export function blankEdit() {
  return { rot: 0, flipH: false, flipV: false, ratio: "free", crop: { x: 0, y: 0, w: 1, h: 1 },
    adj: { brightness: 0, contrast: 0, saturation: 0, warmth: 0, sharpness: 0 } };
}
/** An edit with every gap filled and every number in range. */
export function editState(e) {
  const b = blankEdit(); if (!isObj(e)) return b;
  const rot = ((Math.round((+e.rot || 0) / 90) * 90) % 360 + 360) % 360;
  const c = isObj(e.crop) ? e.crop : b.crop;
  let x = clamp(c.x, 0, 1 - MIN_FRAC, 0), y = clamp(c.y, 0, 1 - MIN_FRAC, 0);
  const w = clamp(c.w, MIN_FRAC, 1 - x, 1), hh = clamp(c.h, MIN_FRAC, 1 - y, 1);
  const adj = {}; EDIT_ADJ.forEach(([k, , lo, hi]) => { adj[k] = Math.round(clamp(isObj(e.adj) ? e.adj[k] : 0, lo, hi, 0)); });
  return { rot, flipH: !!e.flipH, flipV: !!e.flipV, ratio: oneOf(e.ratio, EDIT_RATIOS, "free"), crop: { x, y, w, h: hh }, adj };
}
/** Did the shape of the picture change (turn, flip or crop)? Then a saved focus point no longer fits. */
export function geometryChanged(e) {
  const s = editState(e), c = s.crop;
  return s.rot !== 0 || s.flipH || s.flipV || c.x > 0.0005 || c.y > 0.0005 || c.w < 0.9995 || c.h < 0.9995;
}
export function adjustChanged(e) { const a = editState(e).adj; return EDIT_ADJ.some(([k]) => a[k] !== 0); }
export const isChanged = e => geometryChanged(e) || adjustChanged(e);

/* ---------- turning and flipping ---------- */
/** Size of the picture after turning (a quarter turn swaps width and height). */
export function turnedSize(w, h, rot) { return rot === 90 || rot === 270 ? { w: h, h: w } : { w, h }; }
/** Turn a quarter clockwise (dir 1) or anticlockwise (dir -1). The crop is reset: it was drawn on the old shape. */
export function turnEdit(e, dir) {
  const s = editState(e); s.rot = (s.rot + (dir < 0 ? 270 : 90)) % 360;
  s.crop = { x: 0, y: 0, w: 1, h: 1 }; if (s.ratio === "orig") s.ratio = "free";
  return s;
}
export function flipEdit(e, axis) { const s = editState(e); if (axis === "v") s.flipV = !s.flipV; else s.flipH = !s.flipH; return s; }

/* ---------- the crop box ---------- */
/** Shape as width ÷ height. W, H = the turned picture's size. null = free. */
export function ratioValue(ratio, W, H) {
  if (ratio === "orig") return W / H;
  const m = /^(\d+):(\d+)$/.exec(String(ratio));
  return m ? (+m[1]) / (+m[2]) : null;
}
/** The biggest box of that shape that fits inside `crop` (same centre). Free keeps the box. All in 0–1 fractions of the picture. */
export function fitCrop(crop, ratio, W, H) {
  const r = ratioValue(ratio, W, H), c = editState({ crop }).crop; if (!r) return c;
  const cw = c.w * W, ch = c.h * H;           // in pixels
  let w = cw, h = w / r; if (h > ch) { h = ch; w = h * r; }
  const cx = (c.x + c.w / 2) * W, cy = (c.y + c.h / 2) * H;
  return clampBox({ x: (cx - w / 2) / W, y: (cy - h / 2) / H, w: w / W, h: h / H });
}
/** Keeps a box inside the picture. */
export function clampBox(b) {
  const w = clamp(b.w, MIN_FRAC, 1, 1), h = clamp(b.h, MIN_FRAC, 1, 1);
  return { x: clamp(b.x, 0, 1 - w, 0), y: clamp(b.y, 0, 1 - h, 0), w, h };
}
/** Slide the box by a fraction of the picture, staying inside it. */
export function moveBox(b, dx, dy) { return clampBox({ ...b, x: b.x + dx, y: b.y + dy }); }

/** Drag one handle ("nw" "n" "ne" "e" "se" "s" "sw" "w") by dx, dy (fractions of the picture). ratio = fixed shape or null. */
export function resizeBox(b, handle, dx, dy, ratio, W, H, minPx = 24) {
  const r = ratioValue(ratio, W, H);
  let l = b.x * W, t = b.y * H, rr = (b.x + b.w) * W, bb = (b.y + b.h) * H;
  const minW = Math.min(minPx, W), minH = Math.min(minPx, H);
  const ew = handle.includes("e"), ww = handle.includes("w"), ns = handle.includes("n"), ss = handle.includes("s");
  const corner = (ew || ww) && (ns || ss);
  if (!r) {
    if (ww) l = clamp(l + dx * W, 0, rr - minW, l);
    if (ew) rr = clamp(rr + dx * W, l + minW, W, rr);
    if (ns) t = clamp(t + dy * H, 0, bb - minH, t);
    if (ss) bb = clamp(bb + dy * H, t + minH, H, bb);
    return clampBox({ x: l / W, y: t / H, w: (rr - l) / W, h: (bb - t) / H });
  }
  const cx = (l + rr) / 2, cy = (t + bb) / 2;
  if (corner) {
    const ax = ww ? rr : l, ay = ns ? bb : t, sx = ww ? -1 : 1, sy = ns ? -1 : 1;     // the opposite corner stays put
    const nx = (ww ? l : rr) + dx * W, ny = (ns ? t : bb) + dy * H;
    let w = Math.max(Math.abs(nx - ax), Math.abs(ny - ay) * r);
    const maxW = Math.min(sx > 0 ? W - ax : ax, (sy > 0 ? H - ay : ay) * r);
    w = Math.max(Math.min(minW, maxW), Math.min(w, maxW)); const hh = w / r;
    const x0 = sx > 0 ? ax : ax - w, y0 = sy > 0 ? ay : ay - hh;
    return clampBox({ x: x0 / W, y: y0 / H, w: w / W, h: hh / H });
  }
  if (ew || ww) {                                                                     // side handles: the other side follows, around the centre
    const ax = ww ? rr : l, nx = (ww ? l : rr) + dx * W;
    let w = Math.abs(nx - ax); const maxW = Math.min(ww ? ax : W - ax, Math.min(cy, H - cy) * 2 * r);
    w = Math.max(Math.min(minW, maxW), Math.min(w, maxW)); const hh = w / r;
    const x0 = ww ? ax - w : ax;
    return clampBox({ x: x0 / W, y: (cy - hh / 2) / H, w: w / W, h: hh / H });
  }
  const ay = ns ? bb : t, ny = (ns ? t : bb) + dy * H;                                // top or bottom handle
  let hh = Math.abs(ny - ay); const maxH = Math.min(ns ? ay : H - ay, Math.min(cx, W - cx) * 2 / r);
  hh = Math.max(Math.min(minH, maxH), Math.min(hh, maxH)); const w = hh * r;
  const y0 = ns ? ay - hh : ay;
  return clampBox({ x: (cx - w / 2) / W, y: y0 / H, w: w / W, h: hh / H });
}

/** The picture's size after turning and cropping, in pixels. */
export function editedSize(w, h, e) {
  const s = editState(e), t = turnedSize(w, h, s.rot);
  return { w: Math.max(1, Math.round(t.w * s.crop.w)), h: Math.max(1, Math.round(t.h * s.crop.h)) };
}
/** The working size: big photos are shrunk first (longest side and total pixels), small ones are never enlarged. */
export function workSize(w, h, maxSide = 4000, maxPixels = 12e6) {
  w = Math.max(1, Math.round(+w || 1)); h = Math.max(1, Math.round(+h || 1));
  const k = Math.min(1, maxSide / Math.max(w, h), Math.sqrt(maxPixels / (w * h)));
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}

/* ---------- the pixel work (RGBA data: Uint8ClampedArray from a canvas, or a plain array in tests) ---------- */
const c255 = v => v < 0 ? 0 : v > 255 ? 255 : v;
/** Brightness, contrast, colour strength and warmth, in place. Sharpness is separate (sharpen). */
export function applyAdjust(data, adj) {
  const a = editState({ adj }).adj;
  if (!a.brightness && !a.contrast && !a.saturation && !a.warmth) return data;
  const add = a.brightness * 1.2, c = a.contrast * 1.3, f = (259 * (c + 255)) / (255 * (259 - c));
  const lut = new Array(256); for (let i = 0; i < 256; i++) lut[i] = c255(f * (i + add - 128) + 128);
  const sat = 1 + a.saturation / 100, wr = a.warmth * 0.3, wg = a.warmth * 0.04, wb = -a.warmth * 0.3;
  for (let i = 0; i < data.length; i += 4) {
    let r = lut[data[i]], g = lut[data[i + 1]], b = lut[data[i + 2]];
    if (a.saturation) { const y = 0.2126 * r + 0.7152 * g + 0.0722 * b; r = y + (r - y) * sat; g = y + (g - y) * sat; b = y + (b - y) * sat; }
    if (a.warmth) { r += wr; g += wg; b += wb; }
    data[i] = Math.round(c255(r)); data[i + 1] = Math.round(c255(g)); data[i + 2] = Math.round(c255(b));
  }
  return data;
}
/** Sharpen in place (an "unsharp mask": the picture plus the difference from a 3×3 blur). amount 0–100. */
export function sharpen(data, w, h, amount) {
  const k = clamp(amount, 0, 100, 0) / 100 * 1.4; if (!k || w < 3 || h < 3) return data;
  const src = data.slice ? data.slice() : Array.from(data);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = (y * w + x) * 4;
    for (let ch = 0; ch < 3; ch++) {
      let s = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += src[i + ch + (dy * w + dx) * 4];
      const blur = s / 9; data[i + ch] = Math.round(c255(src[i + ch] + k * (src[i + ch] - blur)));
    }
  }
  return data;
}
/** "Auto enhance": reads the picture and suggests the sliders (more contrast if it is flat, lighter if dark, a little colour). */
export function autoEnhance(data) {
  const hist = new Array(256).fill(0); let n = 0, sum = 0;
  for (let i = 0; i < data.length; i += 16) {
    if (data[i + 3] < 20) continue;
    const y = Math.round(0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]); hist[y]++; n++; sum += y;
  }
  const adj = { brightness: 0, contrast: 0, saturation: 12, warmth: 0, sharpness: 25 };
  if (!n) return adj;
  const at = p => { let acc = 0; for (let i = 0; i < 256; i++) { acc += hist[i]; if (acc >= n * p) return i; } return 255; };
  const lo = at(0.01), hi = at(0.99), mean = sum / n, spread = hi - lo;
  if (spread < 225) adj.contrast = Math.round(Math.min(45, (225 - spread) / 225 * 90));
  adj.brightness = Math.round(clamp((120 - mean) / 1.2 * 0.6, -35, 35, 0));
  return editState({ adj }).adj;
}

/* ---------- the copy ---------- */
const EXT = { "image/jpeg": ".jpg", "image/webp": ".webp", "image/png": ".png" };
/** The file type for the copy. "Same" keeps PNG and WebP, everything else becomes JPEG. */
export function editType(srcType, s) {
  if (s.format === "jpeg") return "image/jpeg";
  if (s.format === "webp") return "image/webp";
  if (s.format === "png") return "image/png";
  const t = String(srcType || "").toLowerCase();
  return t === "image/png" || t === "image/webp" ? t : "image/jpeg";
}
/** "printing-press.jpg" → "printing-press-edit.jpg" */
export function editFileName(name, type) {
  const base = String(name || "picture").replace(/\.[a-z0-9]{1,5}$/i, "").toLowerCase()
    .normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9؀-ۿ]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "picture";
  return base + "-edit" + (EXT[type] || ".jpg");
}
/** The copy's name in the Library: "Printing press · edited". */
export function editLabel(label, s, lang = "en") {
  const suf = (s.suffix && (s.suffix[lang] || s.suffix.en)) || "", l = String(label || "Picture").trim();
  return suf ? l + " · " + suf : l;
}
/** Library items that can be edited: uploaded, GitHub and linked pictures, and generated scenes. Not videos, music or documents. */
export const canEditPicture = m => !!m && (m.kind === "image" || m.kind === "scene") && !m.embed;
/** Replace is only offered for pictures this Library stores itself (never a GitHub file, a link or a scene). */
export const canReplacePicture = m => !!m && m.kind === "image" && !!m.assetId && !m.path && !m.ext && !m.embed;
