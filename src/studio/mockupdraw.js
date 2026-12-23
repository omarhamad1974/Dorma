/* ================= PRODUCT MOCKUPS: DRAWING =================
   Puts a design on a product photo in the browser, following the photo's print area (mockup.js). Used by the studio
   (mockuppanel.js, logosetup.js) and, loaded only when needed, by the site's logo preview (logopreviewsite.js). No studio
   imports here. */
import { mediaItem, plain } from './core';
import { drawableFor, loadLogos } from './makerart';
import { inkFor, knockWhite } from './logopreview';
import { logoFor, fitSize, areaRatio, designBox, quadMesh, affineFrom, areaOutline } from './mockup';

const siteLang = D => D.site && D.site.languages === "ar" ? "ar" : "en";

/* ---------- loading ---------- */
const IMG = new Map();
/** A Library picture as something drawable with its full size (kept for the session). */
async function picture(D, id) {
  if (!id) return null;
  const m = mediaItem(D, id); if (!m) return null;
  const key = id + "|" + (m.assetId || m.url || m.path || "");
  if (!IMG.has(key)) IMG.set(key, (async () => { const img = await drawableFor(D, id, 4000, 4000); if (!img) return null;
    return { img, w: img.naturalWidth || img.videoWidth || img.width || 1, h: img.naturalHeight || img.videoHeight || img.height || 1 }; })());
  const r = await IMG.get(key); if (!r) IMG.delete(key); return r;
}
const LOGOS = new Map();
function logosFor(D, choice) {
  const key = choice + "|" + JSON.stringify((D.site && D.site.logos) || {}).length;
  if (!LOGOS.has(key)) LOGOS.set(key, loadLogos(D, choice === "auto" || choice === "white" || choice === "colour" ? "auto" : choice));
  return LOGOS.get(key);
}
/** The design to put on the products: { img, w, h, label } (the logo is chosen for how light the print area is). */
async function designFor(D, s, light) {
  if (s.design === "picture") {
    const p = await picture(D, s.picture); if (!p) throw new Error(s.picture ? "the design picture didn't load" : "pick the design picture first");
    const m = mediaItem(D, s.picture); return { ...p, label: plain(m && m.label) || "Design" };
  }
  const L = await logosFor(D, s.logo), which = logoFor(s.logo, light);
  const lg = L.fixed || (which === "white" ? L.white || L.colour : L.colour || L.white);
  if (!lg) throw new Error("this site has no logo yet (Design › Logo)");
  const w = 1600, hh = Math.round(w / (lg.ratio || 3));
  return { img: lg.img, w, h: hh, label: siteLang(D) === "ar" ? "الشعار" : "Logo", ink: which === "white" && lg === L.white ? "white" : "" };
}

/* ---------- drawing ---------- */
/** How light the photo is inside the print area, 0–1 (1 if it can't be read). */
function areaLight(g, q, W, H) {
  const xs = q.map(p => p[0]), ys = q.map(p => p[1]);
  const x = Math.max(0, Math.floor(Math.min(...xs))), y = Math.max(0, Math.floor(Math.min(...ys)));
  const w = Math.min(W, Math.ceil(Math.max(...xs))) - x, hh = Math.min(H, Math.ceil(Math.max(...ys))) - y;
  if (w < 1 || hh < 1) return 1;
  try { const d = g.getImageData(x, y, w, hh).data; let sum = 0, n = 0;
    for (let i = 0; i < d.length; i += 4 * 16) { sum += (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255; n++; }
    return n ? sum / n : 1; } catch { return 1; }
}
/** A visitor's logo in one colour when its own would vanish on this product (logopreview.js inkFor). */
function inked(d, ink) {
  if (!ink) return d;
  const c = document.createElement("canvas"); c.width = d.w; c.height = d.h; const g = c.getContext("2d");
  g.drawImage(d.img, 0, 0, d.w, d.h);
  if (ink === "white") { const px = g.getImageData(0, 0, d.w, d.h); if (knockWhite(px.data)) g.putImageData(px, 0, 0); } // its white parts show the product, as in a one-colour print
  g.globalCompositeOperation = "source-in"; g.fillStyle = ink === "white" ? "#fff" : "#1d1f24"; g.fillRect(0, 0, d.w, d.h);
  return { ...d, img: c, ink };
}
/** Draws the product photo with the design on it: this site's logo or a Library picture (s.design), or `given`, a visitor's
    own logo { img, w, h, light, label }. Returns { canvas, W, H, label }. */
export async function renderMockup(D, s, p, { maxSide = s.maxSide, canvas = null, mesh = 14, designId = "", given = null } = {}) {
  if (designId) s = { ...s, design: designId === "logo" ? "logo" : "picture", picture: designId === "logo" ? s.picture : designId };
  const ph = await picture(D, p.media); if (!ph) throw new Error("the product photo didn't load (a picture linked from another site may not allow it)");
  const { w: W, h: H } = fitSize(ph.w, ph.h, maxSide);
  const c = canvas || document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
  g.clearRect(0, 0, W, H); g.drawImage(ph.img, 0, 0, W, H);
  const q = p.corners.map(([u, v]) => [u * W, v * H]);
  if (given && p.fit === "fill") p = { ...p, fit: "fit", scale: Math.min(100, p.scale) }; // a client's logo is never cropped
  const light = areaLight(g, q, W, H), design = given ? inked(given, inkFor(light, given.light)) : await designFor(D, s, light);
  if ((design.ink === "white" || (given && light < 0.45)) && p.look === "print") p = { ...p, look: "solid", shade: Math.max(0.15, p.shade * 0.6) }; // light colours can't be printed by multiplying
  /* the design, flat, at the print area's shape */
  const r = Math.max(0.05, Math.min(20, areaRatio(p.corners, W, H)));
  const TW = Math.round(Math.min(2000, Math.max(400, r >= 1 ? 1600 : 1600 * r))), TH = Math.max(20, Math.round(TW / r));
  const tex = document.createElement("canvas"); tex.width = TW; tex.height = TH;
  const tg = tex.getContext("2d"), bx = designBox(design.w, design.h, TW, TH, p);
  tg.translate(bx.cx, bx.cy); tg.rotate(bx.rot); tg.drawImage(design.img, -bx.w / 2, -bx.h / 2, bx.w, bx.h); tg.setTransform(1, 0, 0, 1, 0, 0);
  /* bent onto the photo, on its own layer */
  const layer = document.createElement("canvas"); layer.width = W; layer.height = H;
  const lg = layer.getContext("2d");
  for (const t of quadMesh(q, mesh, p.bend, p.wrap)) {
    const src = t.s.map(([u, v]) => [u * TW, v * TH]), m = affineFrom(src, t.d); if (!m) continue;
    const cx = (t.d[0][0] + t.d[1][0] + t.d[2][0]) / 3, cy = (t.d[0][1] + t.d[1][1] + t.d[2][1]) / 3;
    lg.save(); lg.beginPath();
    t.d.forEach(([x, y], i) => { const dx = x - cx, dy = y - cy, L = Math.hypot(dx, dy) || 1, ex = x + dx / L * 0.8, ey = y + dy / L * 0.8; i ? lg.lineTo(ex, ey) : lg.moveTo(ex, ey); });
    lg.closePath(); lg.clip(); lg.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]); lg.drawImage(tex, 0, 0); lg.restore();
  }
  /* onto the photo: printed (multiply) or solid with some of the photo's light back on top */
  const outline = areaOutline(q, p.bend, p.wrap);
  const clip = () => { g.beginPath(); outline.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.clip(); };
  g.save(); clip(); g.globalAlpha = p.opacity; g.globalCompositeOperation = p.look === "print" ? "multiply" : "source-over"; g.drawImage(layer, 0, 0); g.restore();
  if (p.look === "solid" && p.shade > 0) {
    const sh = document.createElement("canvas"); sh.width = W; sh.height = H; const sg = sh.getContext("2d");
    sg.drawImage(layer, 0, 0); sg.globalCompositeOperation = "source-in"; sg.drawImage(ph.img, 0, 0, W, H);  // the photo, only where the design is
    g.save(); clip(); g.globalAlpha = p.shade; g.globalCompositeOperation = "multiply"; g.drawImage(sh, 0, 0); g.restore();
  }
  return { canvas: c, W, H, label: design.label, outline };
}
