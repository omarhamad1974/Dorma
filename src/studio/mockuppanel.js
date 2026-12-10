/* ================= LIBRARY › PRODUCT MOCKUPS: DRAWING AND STUDIO =================
   The team's own photos of blank products (mug, t-shirt, roll-up stand…) with the print area marked once by four
   corners. Any design (this site's logo or a Library picture) is drawn onto every photo in this browser and saved as
   a NEW Library item, ready for Post pictures, Video maker and Ads only carousels. The photos are never changed.
   Settings and geometry: mockup.js (no DOM, tested). */
import { h, mediaItem, plain, categoryLabel } from './core';
import { Store } from './store';
import { card, toast, touch, assetsApi, fieldsFor, categorySelect, libBrowser, uploadImagesToLibrary, openPanel, IC, advBox } from './admin';
import { ensureCategory } from './data';
import { drawableFor, loadLogos } from './makerart';
import { askConfirm } from './confirmdlg';
import { MOCK_KINDS, MOCK_LOOKS, MOCK_FITS, MOCK_DESIGNS, MOCK_LOGOS, MOCK_FORMATS, MOCK_PLACES, mockupSettings, newPhoto, kindOf,
  logoFor, fitSize, areaRatio, designBox, quadInverse, snapTo, areaPoint, quadMesh, affineFrom, areaOutline, mockLabel, mockFileName, MOCK_GIF_KINDS, gifPlan } from './mockup';
import { MAX_UPLOAD_BYTES, fmtBytes } from './optimize';
import './mockup.css';

const uidM = () => "m-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const MS = { sel: "", picks: null, busy: false };

/** The settings object kept in the draft (made on first use so each site keeps its own). */
function mkStore(D) { const n = mockupSettings(D); if (D.mockups && typeof D.mockups === "object") Object.assign(D.mockups, n); else D.mockups = n; return D.mockups; }
const photoOf = (s, id) => s.photos.find(p => p.id === id) || null;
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
  return { img: lg.img, w, h: hh, label: siteLang(D) === "ar" ? "الشعار" : "Logo" };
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
/** Draws the product photo with the design on it. Returns { canvas, W, H, label }. */
async function renderMockup(D, s, p, { maxSide = s.maxSide, canvas = null, mesh = 14, designId = "" } = {}) {
  if (designId) s = { ...s, design: designId === "logo" ? "logo" : "picture", picture: designId === "logo" ? s.picture : designId };
  const ph = await picture(D, p.media); if (!ph) throw new Error("the product photo didn't load (a picture linked from another site may not allow it)");
  const { w: W, h: H } = fitSize(ph.w, ph.h, maxSide);
  const c = canvas || document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
  g.clearRect(0, 0, W, H); g.drawImage(ph.img, 0, 0, W, H);
  const q = p.corners.map(([u, v]) => [u * W, v * H]);
  const design = await designFor(D, s, areaLight(g, q, W, H));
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
const blobOf = (c, type, q) => new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error("the browser couldn't save the picture")), type, q));

/** Makes one mockup and adds it to the Library. Returns the new item. */
async function saveMockup(D, s, p) {
  if (!assetsApi) throw new Error("sign in to the studio online to save to the Library");
  const { canvas, label: dl } = await renderMockup(D, s, p);
  let type = s.format === "png" ? "image/png" : "image/jpeg", blob = await blobOf(canvas, type, s.quality);
  if (blob.size > MAX_UPLOAD_BYTES) { type = "image/jpeg"; blob = await blobOf(canvas, type, 0.85); }
  if (blob.size > MAX_UPLOAD_BYTES) throw new Error("the picture is " + fmtBytes(blob.size) + ", over the 25 MB limit");
  const label = mockLabel(p, dl, s, siteLang(D)), file = new File([blob], mockFileName(p.kind, dl, type), { type });
  const r = await assetsApi.upload(file, label);
  const cat = s.place === "pick" && s.category && D.categories.some(c => c.id === s.category) ? s.category : ensureCategory(D, "mockups");
  const n = { id: uidM(), label, kind: "image", assetId: r.id, url: r.url, category: cat, tags: ["mockup", p.kind], alt: label, title: "", caption: "",
    bytes: blob.size, w: canvas.width, h: canvas.height, added: new Date().toISOString(),
    mockup: { photo: p.id, from: p.media, design: s.design === "picture" ? s.picture : "logo", at: new Date().toISOString() } };
  D.media.push(n); touch();
  return n;
}

/* ---------- the editor: move the design, and the print area's corners ---------- */
const NS = "http://www.w3.org/2000/svg";
const svgEl = (t, a = {}) => { const e = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a)) e.setAttribute(k, String(v)); return e; };
const PLACE_KEYS = ["corners", "dx", "dy", "scale", "rot", "fit"];
const snap = p => JSON.stringify(PLACE_KEYS.map(k => p[k]));
const buzz = () => { try { if (navigator.vibrate) navigator.vibrate(8); } catch { /* not on this device */ } };
const ED = { mode: "design", zoom: 1 };

/** The photo with the design on it. Design mode: drag to move, pinch or wheel to resize, two fingers or Shift+wheel to turn,
    snapping to the centre. Corners mode: four corners to drag, with a magnifier. Zoom in for precise work. */
function placementEditor(D, s, p, onChange) {
  const cv = h("canvas", { class: "mu-ed-cv", "aria-hidden": "true" }), msg = h("p", { class: "hint", role: "status" });
  const svg = svgEl("svg", { class: "mu-ed-svg", viewBox: "0 0 1000 1000", preserveAspectRatio: "none" });
  const poly = svgEl("polygon", { class: "mu-ed-area" }), gV = svgEl("polyline", { class: "mu-ed-guide" }), gH = svgEl("polyline", { class: "mu-ed-guide" });
  svg.append(poly, gV, gH);
  const names = ["Top left", "Top right", "Bottom right", "Bottom left"];
  const knobs = p.corners.map((_, i) => h("button", { type: "button", class: "mu-ed-knob", "aria-label": names[i] + " corner of the print area (drag it, or use the arrow keys)" }));
  const mag = h("canvas", { class: "mu-mag", width: 160, height: 160, hidden: true, "aria-hidden": "true" });
  const box = h("div", { class: "mu-ed", tabindex: "0", "aria-label": "The design on the photo. Drag to move, pinch or mouse wheel to resize, two fingers or Shift and wheel to turn. Arrow keys move it, + and − resize, [ and ] turn." }, cv, svg, ...knobs, mag);
  const scroller = h("div", { class: "mu-ed-scroll" }, box);
  const ctl = h("div", { class: "mu-ctl" }), zoomOut = h("output", { class: "mono" });

  /* undo */
  const undo = [];
  const remember = () => { const k = snap(p); if (undo[undo.length - 1] !== k) { undo.push(k); if (undo.length > 40) undo.shift(); } };
  const doUndo = () => { if (undo.length && undo[undo.length - 1] === snap(p)) undo.pop(); const k = undo.pop(); if (!k) { toast("Nothing to undo."); return; }
    JSON.parse(k).forEach((v, i) => { p[PLACE_KEYS[i]] = v; }); changed(true); };

  /* drawing */
  let tok = 0, raf = 0, busy = false, again = false;
  const area = () => p.corners.map(([u, v]) => [u * 1000, v * 1000]);
  const outline = () => {
    const pts = areaOutline(area(), p.bend, p.wrap, 16);
    poly.setAttribute("points", pts.map(([x, y]) => x.toFixed(1) + "," + y.toFixed(1)).join(" "));
    p.corners.forEach(([u, v], i) => { knobs[i].style.left = (u * 100).toFixed(2) + "%"; knobs[i].style.top = (v * 100).toFixed(2) + "%"; });
    const line = (f) => { const a = []; for (let i = 0; i <= 12; i++) a.push(f(i / 12)); return a.map(([x, y]) => x.toFixed(1) + "," + y.toFixed(1)).join(" "); };
    gV.setAttribute("points", line(t => areaPoint(area(), 0.5 + p.dx, t, p.bend, p.wrap)));
    gH.setAttribute("points", line(t => areaPoint(area(), t, 0.5 + p.dy, p.bend, p.wrap)));
  };
  const draw = async () => {
    if (busy) { again = true; return; } busy = true; const my = ++tok;
    try { const r = await renderMockup(D, s, p, { maxSide: Math.min(2400, Math.round(1000 * Math.max(1, ED.zoom))), canvas: document.createElement("canvas"), mesh: 10 });
      if (my === tok) { cv.width = r.W; cv.height = r.H; cv.getContext("2d").drawImage(r.canvas, 0, 0); box.style.aspectRatio = r.W + " / " + r.H; if (!msg.dataset.keep) msg.textContent = ""; } }
    catch (e) { msg.textContent = "Couldn't draw it: " + (e && e.message || "try again"); }
    busy = false; if (again) { again = false; later(); }
  };
  const later = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); };
  let saveT = 0;
  const changed = (now = false) => { outline(); later(); drawCtl(); clearTimeout(saveT); saveT = setTimeout(() => { touch(); onChange(); }, now ? 0 : 350); };

  /* mode and zoom */
  const setMode = m => { ED.mode = m; box.classList.toggle("mode-corners", m === "corners"); box.classList.toggle("mode-design", m === "design"); drawCtl(); };
  const setZoom = z => { const old = ED.zoom, sc = scroller, cx = (sc.scrollLeft + sc.clientWidth / 2) / Math.max(1, sc.scrollWidth), cy = (sc.scrollTop + sc.clientHeight / 2) / Math.max(1, sc.scrollHeight);
    ED.zoom = Math.max(1, Math.min(4, Math.round(z * 4) / 4)); box.style.width = (ED.zoom * 100) + "%"; zoomOut.textContent = Math.round(ED.zoom * 100) + "%";
    requestAnimationFrame(() => { sc.scrollLeft = cx * sc.scrollWidth - sc.clientWidth / 2; sc.scrollTop = cy * sc.scrollHeight - sc.clientHeight / 2; });
    if (ED.zoom > old) later(); };

  /* where a pointer is: as parts of the photo (0–1), and inside the print area (u, v) */
  const rel = e => { const b = box.getBoundingClientRect(); return [(e.clientX - b.left) / Math.max(1, b.width), (e.clientY - b.top) / Math.max(1, b.height)]; };
  const uvOf = e => { const [x, y] = rel(e); return quadInverse(p.corners, x, y); };

  /* design gestures */
  const pts = new Map(); let g0 = null, snapped = { x: false, y: false, r: false };
  const startGesture = () => {
    const list = [...pts.values()];
    g0 = { dx: p.dx, dy: p.dy, scale: p.scale, rot: p.rot, list: list.map(e => ({ ...e })), uv: list.length === 1 ? quadInverse(p.corners, list[0].x, list[0].y) : null };
  };
  const applySnap = () => {
    const [x, sx] = snapTo(p.dx, [0], 0.02), [y, sy] = snapTo(p.dy, [0], 0.02), [r, sr] = snapTo(p.rot, [-180, -90, 0, 90, 180], 3);
    const now = { x: sx !== null, y: sy !== null, r: sr !== null };
    if ((now.x && !snapped.x) || (now.y && !snapped.y) || (now.r && !snapped.r)) buzz();
    snapped = now; p.dx = x; p.dy = y; p.rot = r;
    gV.classList.toggle("on", now.x); gH.classList.toggle("on", now.y);
  };
  box.addEventListener("pointerdown", e => {
    if (ED.mode !== "design" || e.target.closest(".mu-ed-knob")) return;
    e.preventDefault(); box.focus({ preventScroll: true }); box.setPointerCapture(e.pointerId);
    const [x, y] = rel(e); pts.set(e.pointerId, { x, y }); if (pts.size === 1) remember(); startGesture(); box.classList.add("dragging");
  });
  box.addEventListener("pointermove", e => {
    if (ED.mode !== "design" || !pts.has(e.pointerId) || !g0) return;
    const [x, y] = rel(e); pts.set(e.pointerId, { x, y });
    const list = [...pts.values()];
    if (list.length === 1 && g0.uv) {
      const uv = quadInverse(p.corners, x, y); if (!uv) return;
      p.dx = Math.max(-1, Math.min(1, +(g0.dx + uv[0] - g0.uv[0]).toFixed(4))); p.dy = Math.max(-1, Math.min(1, +(g0.dy + uv[1] - g0.uv[1]).toFixed(4)));
    } else if (list.length >= 2 && g0.list.length >= 2) {
      const [a0, b0] = g0.list, [a1, b1] = list, bw = box.clientWidth, bh = box.clientHeight;
      const d0 = Math.hypot((b0.x - a0.x) * bw, (b0.y - a0.y) * bh), d1 = Math.hypot((b1.x - a1.x) * bw, (b1.y - a1.y) * bh);
      const t0 = Math.atan2((b0.y - a0.y) * bh, (b0.x - a0.x) * bw), t1 = Math.atan2((b1.y - a1.y) * bh, (b1.x - a1.x) * bw);
      if (d0 > 4) p.scale = Math.max(10, Math.min(300, Math.round(g0.scale * d1 / d0)));
      let r = g0.rot + (t1 - t0) * 180 / Math.PI; r = ((r + 540) % 360) - 180; p.rot = Math.round(r * 10) / 10;
    }
    applySnap(); changed();
  });
  const endPt = e => { if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId); if (pts.size) startGesture(); else { g0 = null; box.classList.remove("dragging"); gV.classList.remove("on"); gH.classList.remove("on"); changed(true); } };
  box.addEventListener("pointerup", endPt); box.addEventListener("pointercancel", endPt);
  box.addEventListener("wheel", e => {
    if (e.ctrlKey || e.metaKey) { e.preventDefault(); setZoom(ED.zoom * (e.deltaY < 0 ? 1.25 : 0.8)); return; }
    if (ED.mode !== "design") return;
    e.preventDefault(); remember();
    if (e.shiftKey) p.rot = Math.max(-180, Math.min(180, Math.round(p.rot + (e.deltaY || e.deltaX) * 0.1)));
    else p.scale = Math.max(10, Math.min(300, Math.round(p.scale * Math.exp(-e.deltaY * 0.0015))));
    applySnap(); changed();
  }, { passive: false });
  box.addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); doUndo(); return; }
    if (ED.mode !== "design" || e.target !== box) return;
    const st = e.shiftKey ? 0.05 : 0.005, mv = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[e.key];
    if (mv) { e.preventDefault(); remember(); p.dx = +(p.dx + mv[0]).toFixed(4); p.dy = +(p.dy + mv[1]).toFixed(4); changed(); return; }
    if (e.key === "+" || e.key === "=") { e.preventDefault(); remember(); p.scale = Math.min(300, p.scale + (e.shiftKey ? 10 : 2)); changed(); }
    else if (e.key === "-" || e.key === "_") { e.preventDefault(); remember(); p.scale = Math.max(10, p.scale - (e.shiftKey ? 10 : 2)); changed(); }
    else if (e.key === "[" || e.key === "]") { e.preventDefault(); remember(); p.rot = Math.max(-180, Math.min(180, p.rot + (e.key === "]" ? 1 : -1) * (e.shiftKey ? 15 : 1))); changed(); }
  });

  /* corners, with the magnifier */
  let drag = -1;
  const showMag = i => {
    const [u, v] = p.corners[i], W = cv.width, H = cv.height; if (!W) return;
    const g = mag.getContext("2d"), scale = box.clientWidth / W, src = 160 / (3 * scale);
    g.fillStyle = "#888"; g.fillRect(0, 0, 160, 160);
    try { g.drawImage(cv, u * W - src / 2, v * H - src / 2, src, src, 0, 0, 160, 160); } catch { /* not drawn yet */ }
    g.strokeStyle = "#1e63d6"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(80, 0); g.lineTo(80, 160); g.moveTo(0, 80); g.lineTo(160, 80); g.stroke();
    mag.hidden = false; mag.style.left = (u * 100) + "%"; mag.style.top = (v * 100) + "%"; mag.classList.toggle("below", v < 0.3); mag.classList.toggle("right", u < 0.25);
  };
  knobs.forEach((k, i) => {
    k.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); drag = i; remember(); k.setPointerCapture(e.pointerId); k.classList.add("on"); showMag(i); });
    k.addEventListener("pointermove", e => { if (drag !== i) return; const [u, v] = rel(e);
      p.corners[i] = [Math.max(-0.2, Math.min(1.2, +u.toFixed(4))), Math.max(-0.2, Math.min(1.2, +v.toFixed(4)))]; outline(); showMag(i); later(); });
    const end = () => { if (drag !== i) return; drag = -1; k.classList.remove("on"); mag.hidden = true; changed(true); };
    k.addEventListener("pointerup", end); k.addEventListener("pointercancel", end);
    k.addEventListener("keydown", e => { const st = e.shiftKey ? 0.02 : 0.004, d = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[e.key];
      if (!d) return; e.preventDefault(); remember(); p.corners[i] = [+(p.corners[i][0] + d[0]).toFixed(4), +(p.corners[i][1] + d[1]).toFixed(4)]; changed(); });
  });

  /* the controls */
  const btn = (text, title, fn, cls = "") => h("button", { type: "button", class: "btn sm " + cls, text, title, onclick: () => { fn(); } });
  const act = fn => () => { remember(); fn(); changed(true); };
  const slider = (key, label, min, max, step, fmt) => {
    const out = h("output", { class: "mono", text: fmt(p[key]) }), r = h("input", { type: "range", min, max, step, value: p[key], "aria-label": label });
    r.addEventListener("pointerdown", remember); r.addEventListener("keydown", remember);
    r.addEventListener("input", () => { p[key] = +r.value; out.textContent = fmt(p[key]); outline(); later(); clearTimeout(saveT); saveT = setTimeout(() => { touch(); onChange(); }, 350); });
    return h("label", { class: "mu-sl" }, h("span", { text: label }), r, out);
  };
  function drawCtl() {
    if (ctl.contains(document.activeElement) && document.activeElement.type === "range") return; // don't rebuild under a moving slider
    ctl.textContent = "";
    const modeBar = h("div", { class: "mu-seg", role: "group", "aria-label": "What to adjust" },
      ...[["design", "Move the design"], ["corners", "Print area corners"]].map(([m, l]) => h("button", { type: "button", class: "chip" + (ED.mode === m ? " on" : ""), "aria-pressed": String(ED.mode === m), text: l, onclick: () => setMode(m) })));
    const zoomBar = h("div", { class: "mu-zoom", role: "group", "aria-label": "Zoom" },
      btn("−", "Zoom out (Ctrl + mouse wheel)", () => setZoom(ED.zoom - 0.5)), zoomOut, btn("+", "Zoom in (Ctrl + mouse wheel)", () => setZoom(ED.zoom + 0.5)), btn("Whole photo", "Back to the whole photo", () => setZoom(1)));
    zoomOut.textContent = Math.round(ED.zoom * 100) + "%";
    const undoB = btn("Undo", "Undo the last change (Ctrl+Z)", doUndo);
    ctl.append(h("div", { class: "mk-row" }, modeBar, zoomBar, undoB));
    if (ED.mode === "design") {
      ctl.append(h("div", { class: "mk-row" },
        btn("Fit", "The whole design inside the print area", act(() => { p.fit = "fit"; p.scale = 90; p.dx = 0; p.dy = 0; p.rot = 0; }), p.fit === "fit" ? "on" : ""),
        btn("Fill", "The design covers the whole print area", act(() => { p.fit = "fill"; p.scale = 100; p.dx = 0; p.dy = 0; p.rot = 0; }), p.fit === "fill" ? "on" : ""),
        btn("Centre", "Back to the middle", act(() => { p.dx = 0; p.dy = 0; })),
        btn("Straight", "No turn", act(() => { p.rot = 0; })),
        h("span", { class: "mu-nudge", role: "group", "aria-label": "Nudge" },
          btn("←", "Move left", act(() => { p.dx = +(p.dx - 0.01).toFixed(4); })), btn("↑", "Move up", act(() => { p.dy = +(p.dy - 0.01).toFixed(4); })),
          btn("↓", "Move down", act(() => { p.dy = +(p.dy + 0.01).toFixed(4); })), btn("→", "Move right", act(() => { p.dx = +(p.dx + 0.01).toFixed(4); })))),
        h("div", { class: "mu-sls" }, slider("scale", "Size", 10, 300, 1, v => Math.round(v) + "%"), slider("rot", "Turn", -180, 180, 1, v => Math.round(v) + "°")),
        h("p", { class: "hint", text: "Drag the design to move it; it snaps to the middle. Phone: pinch to resize, turn with two fingers. Computer: mouse wheel resizes, Shift + wheel turns, arrow keys nudge." }));
    } else {
      ctl.append(h("p", { class: "hint", text: "Drag the four round corners onto the edges of the print area; a magnifier shows the exact spot. Zoom in for small products. Arrow keys move a chosen corner." }));
    }
  }

  setMode(ED.mode); setZoom(ED.zoom); outline(); draw();
  return { el: h("div", { class: "mu-edwrap" }, ctl, scroller, msg), redraw: () => { outline(); later(); } };
}


/* ---------- animated GIF ---------- */
/** The designs a GIF shows: "logo" or Library ids. */
function gifDesigns(s) {
  const cur = s.design === "picture" && s.picture ? s.picture : "logo";
  return s.gif.kind === "cycle" && s.gif.designs.length ? s.gif.designs : [cur];
}
/** Makes an animated GIF of one product photo. Returns { blob, W, H, label }. The encoder (gifenc, free) loads only when used. */
async function makeGif(D, s, p, { onProgress = () => {} } = {}) {
  const g = s.gif, ids = gifDesigns(s);
  const bases = [];
  for (const id of ids) bases.push(await renderMockup(D, s, p, { maxSide: g.size, designId: id }));
  const { W, H, outline } = bases[0];
  const cx = outline.reduce((a, q) => a + q[0], 0) / outline.length, cy = outline.reduce((a, q) => a + q[1], 0) / outline.length;
  const { GIFEncoder, quantize, applyPalette } = await import("gifenc");
  const enc = GIFEncoder(), fc = document.createElement("canvas"); fc.width = W; fc.height = H;
  const fg = fc.getContext("2d", { willReadFrequently: true }), plan = gifPlan(g, ids.length);
  for (let i = 0; i < plan.length; i++) {
    const f = plan[i], b = bases[f.design] || bases[0];
    fg.setTransform(1, 0, 0, 1, 0, 0); fg.globalCompositeOperation = "source-over"; fg.globalAlpha = 1; fg.clearRect(0, 0, W, H);
    fg.translate(cx, cy); fg.scale(f.zoom, f.zoom); fg.translate(-cx, -cy);
    fg.drawImage(b.canvas, 0, 0);
    if (f.shine > -1) {
      fg.save(); fg.beginPath(); b.outline.forEach(([x, y], k) => k ? fg.lineTo(x, y) : fg.moveTo(x, y)); fg.closePath(); fg.clip();
      const x0 = f.shine * W, band = W * 0.18, gr = fg.createLinearGradient(x0 - band, 0, x0 + band, H * 0.35);
      gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.5, "rgba(255,255,255,.55)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      fg.globalCompositeOperation = "screen"; fg.fillStyle = gr; fg.fillRect(0, 0, W, H); fg.restore();
    }
    const data = fg.getImageData(0, 0, W, H).data, pal = quantize(data, 256), idx = applyPalette(data, pal);
    enc.writeFrame(idx, W, H, { palette: pal, delay: f.delay });
    onProgress(i + 1, plan.length);
    if (i % 4 === 3) await new Promise(r => setTimeout(r, 0)); // let the page breathe
  }
  enc.finish();
  return { blob: new Blob([enc.bytes()], { type: "image/gif" }), W, H, label: bases[0].label };
}
/** Saves a made GIF to the Library. */
async function saveGif(D, s, p, r) {
  if (!assetsApi) throw new Error("sign in to the studio online to save to the Library");
  if (r.blob.size > MAX_UPLOAD_BYTES) throw new Error("the GIF is " + fmtBytes(r.blob.size) + ", over the 25 MB limit (make it smaller or shorter)");
  const label = mockLabel(p, r.label, s, siteLang(D)) + " · GIF", file = new File([r.blob], mockFileName(p.kind, r.label + "-gif", "image/gif").replace(/\.jpg$/, ".gif"), { type: "image/gif" });
  const up = await assetsApi.upload(file, label);
  const cat = s.place === "pick" && s.category && D.categories.some(c => c.id === s.category) ? s.category : ensureCategory(D, "mockups");
  const n = { id: uidM(), label, kind: "image", assetId: up.id, url: up.url, category: cat, tags: ["mockup", "gif", p.kind], alt: label, title: "", caption: "",
    bytes: r.blob.size, w: r.W, h: r.H, added: new Date().toISOString(), mockup: { photo: p.id, from: p.media, gif: s.gif.kind, at: new Date().toISOString() } };
  D.media.push(n); touch(); return n;
}
const GS = { photo: "", result: null, url: "" };
/** The "Animated GIF" part of Make the pictures. */
function gifCard(D, s, readyOf) {
  const g = s.gif, wrap = h("div", { class: "mu-gif" });
  let ready = readyOf();
  const draw = () => {
    wrap.textContent = ""; ready = readyOf();
    if (!ready.some(p => p.id === GS.photo)) GS.photo = (ready[0] || {}).id || "";
    const photoSel = h("select", { "aria-label": "Product photo" }, ...ready.map(p => h("option", { value: p.id, text: plain(p.name && p.name.en) || kindOf(p.kind)[1].en, selected: p.id === GS.photo })));
    photoSel.addEventListener("change", () => { GS.photo = photoSel.value; });
    const fields = fieldsFor(g, [["kind", "select", "Movement", { options: MOCK_GIF_KINDS, preview: false }],
      ...(g.kind === "cycle" ? [["hold", "range", "Seconds on each design", { min: 0.3, max: 4, step: 0.1 }]] : [["seconds", "range", "Length (seconds)", { min: 1, max: 8, step: 0.5 }]]),
      ...(g.kind === "zoom" ? [["zoom", "range", "How far it zooms in", { min: 1.02, max: 1.6, step: 0.01 }]] : []),
      ["size", "range", "Size, longer side (px)", { min: 240, max: 1080, step: 20 }],
      ["fps", "range", "Smoothness (frames a second; more = bigger file)", { min: 5, max: 20, step: 1, adv: true }]], (v, k) => { touch(); if (k === "kind") draw(); });
    const designs = h("div");
    if (g.kind === "cycle") {
      const open = h("div", { hidden: true });
      const chips = g.designs.map((id, i) => { const m = id === "logo" ? null : mediaItem(D, id);
        return h("span", { class: "mu-chip" }, h("span", { text: id === "logo" ? "Logo" : plain(m && m.label) || "Missing picture" }),
          h("button", { type: "button", class: "mu-chip-x", "aria-label": "Take out", text: "×", onclick: () => { g.designs.splice(i, 1); touch(); draw(); } })); });
      designs.append(h("div", { class: "field wide" }, h("label", { text: "Designs, in order" }),
        h("div", { class: "mk-row" }, ...chips,
          g.designs.includes("logo") ? null : h("button", { type: "button", class: "btn sm", html: IC.plus + "The logo", onclick: () => { g.designs.push("logo"); touch(); draw(); } }),
          h("button", { type: "button", class: "btn sm", html: IC.plus + "A picture", onclick: () => { open.hidden = !open.hidden; if (!open.hidden) open.replaceChildren(libBrowser({ kinds: ["image"], onPick: m => { if (!g.designs.includes(m.id)) g.designs.push(m.id); touch(); draw(); }, onClose: () => { open.hidden = true; } })); } })),
        g.designs.length ? null : h("span", { class: "hint", text: "Add two or more designs; until then it uses the one in “1. Your design”." }), open));
    }
    const out = h("div", { class: "mu-gif-out" }), msg = h("p", { class: "hint", role: "status" });
    const showResult = () => { out.textContent = ""; const r = GS.result; if (!r || r.photo !== GS.photo) return;
      out.append(h("img", { src: GS.url, alt: "The animated GIF", class: "mu-gif-img" }),
        h("div", { class: "mk-row" },
          h("span", { class: "hint", text: fmtBytes(r.blob.size) + " · " + r.W + " × " + r.H }),
          h("button", { type: "button", class: "btn primary sm", text: "Save the GIF to the Library", onclick: async e => { const b = e.currentTarget; b.disabled = true;
            try { const p = ready.find(x => x.id === r.photo); const n = await saveGif(D, s, p, r); msg.textContent = "Saved as " + plain(n.label) + "."; toast("GIF saved to the Library."); }
            catch (er) { msg.textContent = "Couldn't save: " + (er && er.message || "try again"); } finally { b.disabled = false; } } }),
          h("button", { type: "button", class: "btn sm", text: "Download", onclick: () => { const a = h("a", { href: GS.url, download: mockFileName(r.kind, r.label + "-gif", "image/gif").replace(/\.jpg$/, ".gif") }); document.body.append(a); a.click(); a.remove(); } }))); };
    const go = h("button", { type: "button", class: "btn sm", text: "Make the GIF" });
    go.addEventListener("click", async () => {
      const p = ready.find(x => x.id === GS.photo); if (!p) return;
      go.disabled = true; msg.textContent = "Drawing…";
      try { const r = await makeGif(D, s, p, { onProgress: (i, n) => { msg.textContent = "Making frame " + i + " of " + n + "…"; } });
        if (GS.url) URL.revokeObjectURL(GS.url);
        GS.result = { ...r, photo: p.id, kind: p.kind }; GS.url = URL.createObjectURL(r.blob); msg.textContent = "Here it is. Save it, or change the settings and make it again."; showResult(); }
      catch (e) { msg.textContent = "Couldn't make it: " + (e && e.message || "try again"); }
      finally { go.disabled = false; } });
    wrap.append(h("h3", { class: "mu-h3", text: "Animated GIF" }),
      h("p", { class: "hint", text: "A short moving picture of one product for posts and messages: a slow zoom, a shine across the print, or your designs one after another." }),
      h("div", { class: "fields" }, h("div", { class: "field" }, h("label", { text: "Product photo" }), photoSel), ...fields.children), designs,
      h("div", { class: "mk-row" }, go), msg, out);
    showResult();
  };
  draw(); wrap.redraw = draw; return wrap;
}

/* ---------- the studio panel ---------- */
function panelMockups(body) {
  const D = Store.draft, s = mkStore(D);
  body.append(h("p", { class: "adm-intro", text: "Put your logo or any Library picture on photos of your own products: a mug, a t-shirt, a notebook, a roll-up stand, cards, a bag, a sign. Add a photo of the blank product once and mark its print area with four corners; after that every design drops onto it in seconds. The results are saved to the Library, ready for Post pictures, Video maker and Ads only carousels." }));
  let gifEl = null;
  const designBox = h("div"), photosBox = h("div"), editBox = h("div"), makeBox = h("div");
  body.append(designBox, photosBox, editBox, makeBox);

  /* 1. the design */
  const drawDesign = () => {
    designBox.textContent = "";
    const pickWrap = h("div");
    const pickRow = () => { pickWrap.textContent = ""; if (s.design !== "picture") return;
      const cur = s.picture ? mediaItem(D, s.picture) : null, open = h("div", { hidden: true });
      pickWrap.append(h("div", { class: "field wide" }, h("label", { text: "Design picture" }),
        h("div", { class: "mu-pick" }, cur ? h("span", { class: "mu-pick-name", text: plain(cur.label) }) : h("span", { class: "hint", text: "None yet" }),
          h("button", { class: "btn sm", type: "button", text: cur ? "Change" : "Pick from the Library", onclick: () => { open.hidden = !open.hidden; if (!open.hidden) open.replaceChildren(libBrowser({ current: s.picture, kinds: ["image"], onPick: m => { s.picture = m.id; touch(); drawDesign(); refresh(); }, onClose: () => { open.hidden = true; } })); } })),
        open)); };
    designBox.append(card(h("span", { class: "grow" }, "1. Your design"),
      fieldsFor(s, [["design", "select", "Put on the products", { options: MOCK_DESIGNS, preview: false }],
        ...(s.design === "logo" ? [["logo", "select", "Which logo", { options: logoChoices(D), preview: false, hint: "Versions come from Design › Logo." }]] : [])],
      (v, k) => { if (k === "design") drawDesign(); refresh(); }), pickWrap));
    pickRow();
  };

  /* 2. the product photos */
  const drawPhotos = () => {
    photosBox.textContent = "";
    const list = h("div", { class: "mu-photos" });
    s.photos.forEach(p => {
      const m = mediaItem(D, p.media), nm = plain(p.name && p.name.en) || kindOf(p.kind)[1].en;
      const thumb = h("canvas", { class: "mu-thumb", "aria-hidden": "true" });
      const b = h("button", { type: "button", class: "mu-photo" + (MS.sel === p.id ? " on" : "") + (p.hidden ? " off" : ""), "aria-pressed": String(MS.sel === p.id), title: m ? plain(m.label) : "Missing from the Library",
        onclick: () => { MS.sel = MS.sel === p.id ? "" : p.id; drawPhotos(); drawEdit(); } }, thumb, h("span", { text: nm + (p.hidden ? " (hidden)" : "") }));
      list.append(b);
      renderMockup(D, s, p, { maxSide: 320, canvas: thumb, mesh: 6 }).catch(() => { thumb.replaceWith(h("span", { class: "mu-thumb mu-missing", text: m ? "!" : "Missing" })); });
    });
    const libOpen = h("div", { hidden: true });
    const up = h("input", { type: "file", accept: "image/*", hidden: true });
    up.addEventListener("change", async () => { const fs = [...(up.files || [])]; up.value = ""; if (!fs.length) return;
      const added = await uploadImagesToLibrary(fs); added.forEach(m => addPhoto(m)); });
    const addPhoto = m => { const p = newPhoto(m.id, plain(m.label)); s.photos.push(p); MS.sel = p.id; touch(); drawPhotos(); drawEdit(); drawMake(); if (gifEl) gifEl.redraw();
      toast("Added. Now drag the four corners onto the print area."); };
    const kinds = MOCK_KINDS.filter(k => k[0] !== "other").map(k => k[1].en.toLowerCase()).join(", ");
    photosBox.append(card(h("span", { class: "grow" }, "2. Your product photos"),
      h("p", { class: "adm-intro", style: "margin:0", text: s.photos.length ? "Pick a photo to set its print area. Photos of plain, blank products work best: white or light for a printed look." : "No product photos yet. Take a photo of a blank product (" + kinds + "), or find a free one, then add it here." }),
      s.photos.length ? list : null,
      h("div", { class: "mk-row" },
        h("button", { class: "btn sm", type: "button", html: IC.plus + "From the Library", onclick: () => { libOpen.hidden = !libOpen.hidden; if (!libOpen.hidden) libOpen.replaceChildren(libBrowser({ kinds: ["image"], onPick: m => { libOpen.hidden = true; addPhoto(m); }, onClose: () => { libOpen.hidden = true; } })); } }),
        up, h("button", { class: "btn sm", type: "button", html: IC.up + "Upload a photo", onclick: () => up.click() }),
        h("button", { class: "btn sm", type: "button", text: "Find free photos", title: "Library › Free stock photos. Search for e.g. “" + kindOf("mug")[2] + "”.", onclick: () => { openPanel("stock"); toast("Search for e.g. “" + kindOf("mug")[2] + "”, add it, then come back to Product mockups."); } })),
      libOpen));
  };

  /* 3. one photo: corners and look */
  const drawEdit = () => {
    editBox.textContent = "";
    const p = photoOf(s, MS.sel); if (!p) return;
    const ed = placementEditor(D, s, p, () => { refreshThumbs(); });
    const fields = fieldsFor(p, [
      ["name", "text", "Name (for the saved pictures)", { placeholder: kindOf(p.kind)[1].en }],
      ["kind", "select", "Product", { options: MOCK_KINDS.map(k => [k[0], k[1].en]), preview: false }],
      ["bend", "range", "Bend of the top and bottom edges (mugs, cups, bottles)", { min: -1, max: 1, step: 0.01 }],
      ["wrap", "range", "Wrap round (narrower at the sides, for round things)", { min: 0, max: 1, step: 0.01 }],
      ["look", "select", "Look", { options: MOCK_LOOKS, preview: false }],
      ...(p.look === "solid" ? [["shade", "range", "Photo's light and folds on top", { min: 0, max: 1, step: 0.05 }]] : []),
      ["opacity", "range", "How strong the print is", { min: 0.1, max: 1, step: 0.05 }],
      ["hidden", "toggle", "Leave this photo out when making mockups"]
    ], (v, k) => { if (k === "look") drawEdit(); else ed.redraw(); refreshThumbs(); });
    editBox.append(card(h("span", { class: "grow" }, "Print area: " + (plain(p.name && p.name.en) || kindOf(p.kind)[1].en)),
      h("div", { class: "mu-ed-cols" }, ed.el, fields),
      h("div", { class: "mk-row" },
        h("button", { class: "btn sm", type: "button", text: "Reset the design", title: "Design back in the middle, straight, at its first size", onclick: () => { p.dx = 0; p.dy = 0; p.rot = 0; p.scale = p.fit === "fill" ? 100 : 80; touch(); drawEdit(); refreshThumbs(); } }),
        h("button", { class: "btn sm", type: "button", text: "Reset the corners", onclick: () => askConfirm({ msg: "Put the four corners back to a box in the middle of the photo?", yesLabel: "Reset", yes: () => { p.corners = [[0.3, 0.3], [0.7, 0.3], [0.7, 0.7], [0.3, 0.7]]; touch(); drawEdit(); refreshThumbs(); } }) }),
        h("button", { class: "btn danger sm", type: "button", text: "Remove this photo", onclick: () => askConfirm({ msg: "Remove this product photo from Product mockups? The photo stays in the Library, and mockups you already saved stay too.", yesLabel: "Remove",
          yes: () => { s.photos = s.photos.filter(x => x.id !== p.id); MS.sel = ""; touch(); drawPhotos(); drawEdit(); drawMake(); if (gifEl) gifEl.redraw(); } }) }))));
  };

  /* 4. make and save */
  const drawMake = () => {
    makeBox.textContent = "";
    const ready = s.photos.filter(p => !p.hidden);
    if (!ready.length) return;
    if (!MS.picks) MS.picks = new Set(ready.map(p => p.id));
    const grid = h("div", { class: "mu-results" }), msg = h("p", { class: "hint", role: "status" });
    ready.forEach(p => {
      const cv = h("canvas", { class: "mu-res-cv", "aria-hidden": "true" }), on = MS.picks.has(p.id);
      const tick = h("input", { type: "checkbox", checked: on, "aria-label": "Save " + (plain(p.name && p.name.en) || kindOf(p.kind)[1].en) });
      tick.addEventListener("change", () => { if (tick.checked) MS.picks.add(p.id); else MS.picks.delete(p.id); });
      const dl = h("button", { class: "btn sm", type: "button", text: "Download", onclick: async () => {
        try { const r = await renderMockup(D, s, p), type = s.format === "png" ? "image/png" : "image/jpeg", b = await blobOf(r.canvas, type, s.quality);
          const a = h("a", { href: URL.createObjectURL(b), download: mockFileName(p.kind, r.label, type) }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
        catch (e) { toast("Couldn't make it: " + (e && e.message || "try again")); } } });
      grid.append(h("figure", { class: "mu-res" }, cv, h("figcaption", {}, h("label", {}, tick, " " + (plain(p.name && p.name.en) || kindOf(p.kind)[1].en)), dl)));
      renderMockup(D, s, p, { maxSide: 600, canvas: cv, mesh: 10 }).catch(e => { cv.replaceWith(h("p", { class: "hint", text: "Couldn't draw: " + (e && e.message || "") })); });
    });
    const go = h("button", { class: "btn primary", type: "button", text: "Save the ticked ones to the Library" });
    go.addEventListener("click", async () => {
      if (MS.busy) return; const list = ready.filter(p => MS.picks.has(p.id)); if (!list.length) { toast("Tick at least one."); return; }
      MS.busy = true; go.disabled = true; let ok = 0, bad = 0, last = "";
      for (const p of list) { msg.textContent = "Saving " + (ok + bad + 1) + " of " + list.length + "…";
        try { const n = await saveMockup(D, s, p); ok++; last = categoryLabel(D, n.category) || "the Library"; } catch (e) { bad++; last = last || ""; toast("Couldn't save one: " + (e && e.message || "try again")); } }
      MS.busy = false; go.disabled = false;
      msg.textContent = "Saved " + ok + (ok === 1 ? " picture" : " pictures") + (last ? " in " + last : "") + (bad ? "; " + bad + " couldn't be saved" : "") + ". Use them in Post pictures, Video maker or an ads carousel.";
      if (ok) toast("Saved " + ok + " mockup" + (ok === 1 ? "" : "s") + " to the Library.");
    });
    const more = advBox(["Size", "File type", "Where they go", "Name"], h("div", { class: "fields" },
      ...fieldsFor(s, [["maxSide", "range", "Longer side of the saved picture (px)", { min: 800, max: 4000, step: 100 }],
        ["format", "select", "Save as", { options: MOCK_FORMATS, preview: false }], ["quality", "range", "Quality (JPEG)", { min: 0.5, max: 1, step: 0.01 }],
        ["place", "select", "Put them in", { options: MOCK_PLACES, preview: false }]], (v, k) => { if (k === "place") drawMake(); }).children,
      s.place === "pick" ? h("div", { class: "field" }, h("label", { text: "Category" }), categorySelect(s.category, v => { s.category = v; touch(); }, { required: true })) : null,
      h("div", { class: "field wide" }, h("label", { text: "Added to each name" }), h("div", { class: "mu-suffix" },
        ...["en", "ar"].map(l => { const i = h("input", { type: "text", value: s.suffix[l] || "", "aria-label": l === "ar" ? "Arabic" : "English", dir: l === "ar" ? "rtl" : "ltr", lang: l });
          i.addEventListener("input", () => { s.suffix[l] = i.value; touch(); }); return i; })))));
    makeBox.append(card(h("span", { class: "grow" }, "3. Make the pictures"), grid, h("div", { class: "mk-row" }, go, assetsApi ? null : h("span", { class: "hint", text: "Sign in online to save to the Library." })), msg, more, gifEl || (gifEl = gifCard(D, s, () => s.photos.filter(p => !p.hidden)))));
  };

  let rt = 0;
  const refreshThumbs = () => { clearTimeout(rt); rt = setTimeout(() => { drawPhotos(); drawMake(); }, 400); };
  const refresh = () => { drawPhotos(); drawEdit(); drawMake(); if (gifEl) gifEl.redraw(); };
  drawDesign(); refresh();
}

/** Logo choices: automatic, colour, white and every added version from Design › Logo. */
function logoChoices(D) {
  const L = (D.site && D.site.logos) || {}, out = MOCK_LOGOS.slice();
  (L.versions || []).forEach(v => { if (v && v.id && v.id !== L.white && v.id !== L.colour) out.push([v.id, (v.name || "Added logo") + (v.svg ? " (SVG)" : "")]); });
  return out;
}

/** Library › an image › "Product mockups" card: use it as a product photo, or as the design. */
function mockupCard(m) {
  const D = Store.draft;
  if (!m || m.kind !== "image") return null;
  const s = mkStore(D), used = s.photos.find(p => p.media === m.id);
  return card(h("span", { class: "grow" }, "Product mockups"),
    h("p", { class: "adm-intro", style: "margin:0", text: m.mockup ? "This picture is a product mockup." : "Use this picture as a blank product photo to put designs on, or put it on your product photos as the design." }),
    h("div", { class: "mk-row" },
      h("button", { class: "btn sm", type: "button", text: used ? "Edit its print area" : "Use as a product photo", onclick: () => {
        let p = used; if (!p) { p = newPhoto(m.id, plain(m.label)); s.photos.push(p); touch(); }
        MS.sel = p.id; openPanel("mockups"); } }),
      h("button", { class: "btn sm", type: "button", text: "Put on my products", onclick: () => { s.design = "picture"; s.picture = m.id; touch(); MS.sel = ""; openPanel("mockups"); } })));
}

export { panelMockups, mockupCard, renderMockup };
