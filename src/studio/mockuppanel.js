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
  logoFor, fitSize, areaRatio, placeDesign, quadMesh, affineFrom, areaOutline, mockLabel, mockFileName } from './mockup';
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
async function renderMockup(D, s, p, { maxSide = s.maxSide, canvas = null, mesh = 14 } = {}) {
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
  const tg = tex.getContext("2d"), pl = placeDesign(design.w, design.h, TW, TH, p.fit, p.scale / 100);
  tg.drawImage(design.img, pl.x, pl.y, pl.w, pl.h);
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
  return { canvas: c, W, H, label: design.label };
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

/* ---------- the corner editor ---------- */
const NS = "http://www.w3.org/2000/svg";
const svgEl = (t, a = {}) => { const e = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a)) e.setAttribute(k, String(v)); return e; };
/** The photo with the design on it, the print area's outline and four corners to drag (mouse, finger or arrow keys). */
function cornerEditor(D, s, p, onChange) {
  const cv = h("canvas", { class: "mu-ed-cv", "aria-hidden": "true" }), msg = h("p", { class: "hint", role: "status" });
  const svg = svgEl("svg", { class: "mu-ed-svg", viewBox: "0 0 1000 1000", preserveAspectRatio: "none" });
  const poly = svgEl("polygon", { class: "mu-ed-area" }); svg.append(poly);
  const names = ["Top left", "Top right", "Bottom right", "Bottom left"];
  const knobs = p.corners.map((_, i) => h("button", { type: "button", class: "mu-ed-knob", "aria-label": names[i] + " corner of the print area (drag it, or use the arrow keys)" }));
  const box = h("div", { class: "mu-ed" }, cv, svg, ...knobs);
  let tok = 0, t = 0;
  const outline = () => {
    const pts = areaOutline(p.corners.map(([u, v]) => [u * 1000, v * 1000]), p.bend, p.wrap, 16);
    poly.setAttribute("points", pts.map(([x, y]) => x.toFixed(1) + "," + y.toFixed(1)).join(" "));
    p.corners.forEach(([u, v], i) => { knobs[i].style.left = (u * 100).toFixed(2) + "%"; knobs[i].style.top = (v * 100).toFixed(2) + "%"; });
  };
  const draw = async () => { const my = ++tok; msg.textContent = "Drawing…";
    try { const r = await renderMockup(D, s, p, { maxSide: 1000, canvas: document.createElement("canvas"), mesh: 10 }); if (my !== tok) return;
      cv.width = r.W; cv.height = r.H; cv.getContext("2d").drawImage(r.canvas, 0, 0); box.style.aspectRatio = r.W + " / " + r.H;
      msg.textContent = "Drag the four round corners onto the edges of the print area. The design follows."; }
    catch (e) { if (my === tok) msg.textContent = "Couldn't draw it: " + (e && e.message || "try again"); } };
  const later = () => { clearTimeout(t); t = setTimeout(draw, 120); };
  const changed = () => { outline(); later(); touch(); onChange(); };
  /* dragging */
  let drag = -1;
  const at = e => { const b = box.getBoundingClientRect(); return [(e.clientX - b.left) / Math.max(1, b.width), (e.clientY - b.top) / Math.max(1, b.height)]; };
  knobs.forEach((k, i) => {
    k.addEventListener("pointerdown", e => { e.preventDefault(); drag = i; k.setPointerCapture(e.pointerId); k.classList.add("on"); });
    k.addEventListener("pointermove", e => { if (drag !== i) return; const [u, v] = at(e); p.corners[i] = [Math.max(-0.2, Math.min(1.2, +u.toFixed(4))), Math.max(-0.2, Math.min(1.2, +v.toFixed(4)))]; outline(); later(); });
    const end = () => { if (drag !== i) return; drag = -1; k.classList.remove("on"); touch(); onChange(); };
    k.addEventListener("pointerup", end); k.addEventListener("pointercancel", end);
    k.addEventListener("keydown", e => { const st = e.shiftKey ? 0.02 : 0.004, d = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[e.key];
      if (!d) return; e.preventDefault(); p.corners[i] = [+(p.corners[i][0] + d[0]).toFixed(4), +(p.corners[i][1] + d[1]).toFixed(4)]; changed(); });
  });
  outline(); draw();
  return { el: h("div", {}, box, msg), redraw: () => { outline(); later(); } };
}

/* ---------- the studio panel ---------- */
function panelMockups(body) {
  const D = Store.draft, s = mkStore(D);
  body.append(h("p", { class: "adm-intro", text: "Put your logo or any Library picture on photos of your own products: a mug, a t-shirt, a notebook, a roll-up stand, cards, a bag, a sign. Add a photo of the blank product once and mark its print area with four corners; after that every design drops onto it in seconds. The results are saved to the Library, ready for Post pictures, Video maker and Ads only carousels." }));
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
    const addPhoto = m => { const p = newPhoto(m.id, plain(m.label)); s.photos.push(p); MS.sel = p.id; touch(); drawPhotos(); drawEdit(); drawMake();
      toast("Added. Now drag the four corners onto the print area."); };
    const kinds = MOCK_KINDS.filter(k => k[0] !== "other").map(k => k[1].en.toLowerCase()).join(", ");
    photosBox.append(card(h("span", { class: "grow" }, "2. Your product photos"),
      h("p", { class: "adm-intro", style: "margin:0", text: s.photos.length ? "Pick a photo to set its print area. Photos of plain, blank products work best: white or light for a printed look." : "No product photos yet. Take a photo of a blank product (" + kinds + "), or find a free one, then add it here." }),
      s.photos.length ? list : null,
      h("div", { class: "mk-row" },
        h("button", { class: "btn sm", type: "button", html: IC.plus + "From the Library", onclick: () => { libOpen.hidden = !libOpen.hidden; if (!libOpen.hidden) libOpen.replaceChildren(libBrowser({ kinds: ["image"], onPick: m => { libOpen.hidden = true; addPhoto(m); }, onClose: () => { libOpen.hidden = true; } })); } }),
        up, h("button", { class: "btn sm", type: "button", html: IC.up + "Upload a photo", onclick: () => up.click() }),
        h("button", { class: "btn sm", type: "button", text: "Find free photos", title: "Library › Find photos. Search for e.g. “" + kindOf("mug")[2] + "”.", onclick: () => { openPanel("stock"); toast("Search for e.g. “" + kindOf("mug")[2] + "”, add it, then come back to Product mockups."); } })),
      libOpen));
  };

  /* 3. one photo: corners and look */
  const drawEdit = () => {
    editBox.textContent = "";
    const p = photoOf(s, MS.sel); if (!p) return;
    const ed = cornerEditor(D, s, p, () => { refreshThumbs(); });
    const fields = fieldsFor(p, [
      ["name", "text", "Name (for the saved pictures)", { placeholder: kindOf(p.kind)[1].en }],
      ["kind", "select", "Product", { options: MOCK_KINDS.map(k => [k[0], k[1].en]), preview: false }],
      ["fit", "select", "Design", { options: MOCK_FITS, preview: false }],
      ...(p.fit === "fit" ? [["scale", "range", "Design size (% of the area)", { min: 10, max: 100, step: 1 }]] : []),
      ["bend", "range", "Bend of the top and bottom edges (mugs, cups, bottles)", { min: -1, max: 1, step: 0.01 }],
      ["wrap", "range", "Wrap round (narrower at the sides, for round things)", { min: 0, max: 1, step: 0.01 }],
      ["look", "select", "Look", { options: MOCK_LOOKS, preview: false }],
      ...(p.look === "solid" ? [["shade", "range", "Photo's light and folds on top", { min: 0, max: 1, step: 0.05 }]] : []),
      ["opacity", "range", "How strong the print is", { min: 0.1, max: 1, step: 0.05 }],
      ["hidden", "toggle", "Leave this photo out when making mockups"]
    ], (v, k) => { if (k === "fit" || k === "look") drawEdit(); else ed.redraw(); refreshThumbs(); });
    editBox.append(card(h("span", { class: "grow" }, "Print area: " + (plain(p.name && p.name.en) || kindOf(p.kind)[1].en)),
      h("div", { class: "mu-ed-cols" }, ed.el, fields),
      h("div", { class: "mk-row" },
        h("button", { class: "btn sm", type: "button", text: "Reset the corners", onclick: () => { p.corners = [[0.3, 0.3], [0.7, 0.3], [0.7, 0.7], [0.3, 0.7]]; touch(); drawEdit(); } }),
        h("button", { class: "btn danger sm", type: "button", text: "Remove this photo", onclick: () => askConfirm({ msg: "Remove this product photo from Product mockups? The photo stays in the Library, and mockups you already saved stay too.", yesLabel: "Remove",
          yes: () => { s.photos = s.photos.filter(x => x.id !== p.id); MS.sel = ""; touch(); drawPhotos(); drawEdit(); drawMake(); } }) }))));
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
    makeBox.append(card(h("span", { class: "grow" }, "3. Make the pictures"), grid, h("div", { class: "mk-row" }, go, assetsApi ? null : h("span", { class: "hint", text: "Sign in online to save to the Library." })), msg, more));
  };

  let rt = 0;
  const refreshThumbs = () => { clearTimeout(rt); rt = setTimeout(() => { drawPhotos(); drawMake(); }, 400); };
  const refresh = () => { drawPhotos(); drawEdit(); drawMake(); };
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
