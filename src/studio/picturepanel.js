/* ================= PICTURE EDITOR: DRAWING AND STUDIO =================
   Library › an image › "Edit this picture": crop, turn and flip, enhance, live preview, then
   "Save as a copy" (the original stays) or "Replace this picture" (asks first).
   Everything is drawn on a canvas in the browser; nothing is sent to an outside service.
   The rules (crop box maths, pixel work, names) are in pictureedit.js and are tested on their own. */
import { h, mediaUrl, plain, categoryLabel } from './core';
import { Store } from './store';
import { card, toast, touch, assetsApi, fieldsFor, prettyName } from './admin';
import { drawableFor } from './makerart';
import { askConfirm } from './confirmdlg';
import { MAX_UPLOAD_BYTES, fmtBytes } from './optimize';
import { EDIT_RATIOS, EDIT_ADJ, EDIT_FORMATS, editSettings, blankEdit, editState, turnEdit, flipEdit, fitCrop, moveBox, resizeBox,
  turnedSize, editedSize, workSize, applyAdjust, sharpen, autoEnhance, editType, editFileName, editLabel, geometryChanged, adjustChanged, isChanged,
  canEditPicture, canReplacePicture } from './pictureedit';
import './picture.css';

const uidM = () => "m-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/** The save settings kept in the draft (made on first use so each site has its own). */
function peStore(D) { const n = editSettings(D); if (D.pictureEdit && typeof D.pictureEdit === "object") Object.assign(D.pictureEdit, n); else D.pictureEdit = n; return D.pictureEdit; }

/* ---------- drawing ---------- */
const PIC = new Map();
/** The picture as something drawable, with its full size. Scenes are drawn at 1600 wide at most. */
async function pictureOf(D, m) {
  const key = m.id + "|" + (m.assetId || m.path || m.ext || m.scene || "") + "|" + (m.url || "");
  if (PIC.has(key)) return PIC.get(key);
  const p = (async () => {
    const img = await drawableFor(D, m.id, 1600, 900);
    if (!img) return null;
    return { img, w: img.naturalWidth || img.videoWidth || img.width || 1, h: img.naturalHeight || img.videoHeight || img.height || 1 };
  })();
  PIC.set(key, p); const r = await p; if (!r) PIC.delete(key); return r;
}
/** The picture turned and flipped, whole (no crop yet), at w×h of the ORIGINAL shape. Flips are what you see on screen. */
function turnedCanvas(img, w, hh, st) {
  const t = turnedSize(w, hh, st.rot), c = document.createElement("canvas"); c.width = t.w; c.height = t.h;
  const g = c.getContext("2d");
  g.translate(t.w / 2, t.h / 2); g.scale(st.flipH ? -1 : 1, st.flipV ? -1 : 1); g.rotate(st.rot * Math.PI / 180);
  g.drawImage(img, -w / 2, -hh / 2, w, hh);
  return c;
}
/** Brightness, contrast, colour, warmth (and sharpness) applied to a canvas in place. Throws if the picture can't be read. */
function enhanceCanvas(c, adj) {
  if (!adjustChanged({ adj })) return;
  const g = c.getContext("2d"), id = g.getImageData(0, 0, c.width, c.height);
  applyAdjust(id.data, adj); if (adj.sharpness) sharpen(id.data, c.width, c.height, adj.sharpness);
  g.putImageData(id, 0, 0);
}
/** The finished picture: turned, cropped, enhanced. maxSide caps the size. */
async function renderFinal(D, m, st, { maxSide = 4000 } = {}) {
  const pic = await pictureOf(D, m); if (!pic) throw new Error("the picture didn't load (a picture linked from another site may not allow it)");
  const sz = workSize(pic.w, pic.h, maxSide), tc = turnedCanvas(pic.img, sz.w, sz.h, st), cr = st.crop;
  const sx = Math.round(cr.x * tc.width), sy = Math.round(cr.y * tc.height);
  const sw = Math.max(1, Math.min(tc.width - sx, Math.round(cr.w * tc.width))), sh = Math.max(1, Math.min(tc.height - sy, Math.round(cr.h * tc.height)));
  const out = document.createElement("canvas"); out.width = sw; out.height = sh;
  out.getContext("2d").drawImage(tc, sx, sy, sw, sh, 0, 0, sw, sh);
  enhanceCanvas(out, st.adj);
  return out;
}
const blobOf = (c, type, q) => new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error("the browser couldn't save the picture")), type, q));
const srcType = m => { const u = (mediaUrl(m) || "").split("?")[0].toLowerCase(); return /\.png$/.test(u) ? "image/png" : /\.webp$/.test(u) ? "image/webp" : "image/jpeg"; };

/** Draws the edit, uploads it and returns { blob, type, file, label, r, canvas }. */
async function uploadEdit(D, m, st, s) {
  if (!assetsApi) throw new Error("sign in to the studio online to save to the Library");
  const canvas = await renderFinal(D, m, st);
  let type = editType(m.kind === "scene" ? "image/jpeg" : srcType(m), s), blob = await blobOf(canvas, type, s.quality);
  if (blob.type && blob.type !== type) type = blob.type;                                         // Safari can't write WebP: it gives PNG
  if (blob.size > MAX_UPLOAD_BYTES) { type = "image/jpeg"; blob = await blobOf(canvas, type, 0.85); }
  if (blob.size > MAX_UPLOAD_BYTES) throw new Error("the picture is " + fmtBytes(blob.size) + ", over the 25 MB limit");
  const lang = D.site && D.site.languages === "ar" ? "ar" : "en";
  const label = editLabel(plain(m.label) || "Picture", s, lang);
  const file = new File([blob], editFileName(plain(m.label) || prettyName(m.id), type), { type });
  const r = await assetsApi.upload(file, label);
  return { blob, label, r, canvas };
}
/** Save as a copy: a new Library item next to the original. */
async function saveCopy(D, m, st, s) {
  const { blob, label, r, canvas } = await uploadEdit(D, m, st, s);
  const n = { id: uidM(), label, kind: "image", assetId: r.id, url: r.url, category: m.category, tags: [...(m.tags || [])],
    alt: m.alt || "", title: m.title || "", caption: m.caption || "", bytes: blob.size, w: canvas.width, h: canvas.height, added: new Date().toISOString(),
    edited: { from: m.id, at: new Date().toISOString() } };
  if (!geometryChanged(st)) { if (m.fx != null) n.fx = m.fx; if (m.fy != null) n.fy = m.fy; }       // a turned or cropped picture needs a new focus point
  D.media.push(n); touch();
  return n;
}
/** Replace: the same Library item (so every place that uses it keeps working) now points at the edited picture. */
async function replaceWith(D, m, st, s) {
  const { blob, r, canvas } = await uploadEdit(D, m, st, s);
  m.assetId = r.id; m.url = r.url; m.bytes = blob.size; m.w = canvas.width; m.h = canvas.height;
  if (geometryChanged(st)) { delete m.fx; delete m.fy; }
  m.edited = { from: m.id, at: new Date().toISOString(), replaced: true }; touch();
  return m;
}

/* ---------- the card ---------- */
const HANDLES = ["nw", "n", "ne", "e", "se", "s", "sw", "w"];

/** Library › an image › "Edit this picture". onSaved(item) after a copy; onReplaced(item) after a replace. */
function pictureEditCard(m, { onSaved = () => {}, onReplaced = () => {} } = {}) {
  const D = Store.draft;
  if (!canEditPicture(m)) return null;
  let st = blankEdit(), pic = null, ok = true, view = "crop", turned = null, turnedKey = "", adjusted = null, dirty = true, raf = 0, drag = null;
  const msg = h("p", { class: "hint", role: "status" });
  const cv = h("canvas", { class: "pe-cv", "aria-label": "Preview of the edited picture" });
  const box = h("div", { class: "pe-box", tabindex: "0", role: "group", "aria-label": "Crop box. Drag it, or use the arrow keys to move it." },
    ...HANDLES.map(k => h("span", { class: "pe-h pe-h-" + k, "data-h": k })));
  const stage = h("div", { class: "pe-stage" }, cv, box);
  const sizeNote = h("p", { class: "hint", style: "margin:6px 0 0;text-align:center" });
  const ctl = h("div", { class: "pe-ctl" });

  /* the preview is made from a small copy (900 px) so dragging stays smooth */
  const PREV = 900;
  const rebuild = () => {
    if (!pic) return;
    const sz = workSize(pic.w, pic.h, PREV), key = st.rot + "|" + st.flipH + "|" + st.flipV;
    if (key !== turnedKey || !turned) { turned = turnedCanvas(pic.img, sz.w, sz.h, st); turnedKey = key; dirty = true; }
    if (dirty) {
      const c = document.createElement("canvas"); c.width = turned.width; c.height = turned.height; c.getContext("2d").drawImage(turned, 0, 0);
      try { enhanceCanvas(c, st.adj); ok = true; } catch { ok = false; msg.textContent = "This picture can't be changed here (the site it comes from doesn't allow it). Crop and turn still work."; }
      adjusted = c; dirty = false;
    }
    const src = adjusted || turned, cr = st.crop;
    if (view === "result") {
      const sw = Math.max(1, Math.round(cr.w * src.width)), sh = Math.max(1, Math.round(cr.h * src.height));
      cv.width = sw; cv.height = sh; cv.getContext("2d").drawImage(src, Math.round(cr.x * src.width), Math.round(cr.y * src.height), sw, sh, 0, 0, sw, sh);
    } else { cv.width = src.width; cv.height = src.height; cv.getContext("2d").drawImage(src, 0, 0); }
    placeBox();
    const e = editedSize(pic.w, pic.h, st);
    sizeNote.textContent = "Result: " + e.w + " × " + e.h + " px" + (e.w > 4000 || e.h > 4000 || e.w * e.h > 12e6 ? " (very big photos are saved a little smaller, about 12 megapixels)" : "") + (isChanged(st) ? "" : ". Nothing changed yet.");
  };
  const later = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(rebuild); };
  const placeBox = () => {
    const cr = st.crop, on = view === "crop" && pic;
    box.hidden = !on; if (!on) return;
    box.style.left = cr.x * 100 + "%"; box.style.top = cr.y * 100 + "%"; box.style.width = cr.w * 100 + "%"; box.style.height = cr.h * 100 + "%";
    box.classList.toggle("whole", cr.w > 0.9995 && cr.h > 0.9995 && cr.x < 0.0005 && cr.y < 0.0005);
  };

  /* ---------- dragging the crop box ---------- */
  const pdown = e => {
    if (view !== "crop" || !pic) return;
    const hk = e.target.dataset && e.target.dataset.h || "move"; e.preventDefault();
    drag = { hk, x: e.clientX, y: e.clientY, box: { ...st.crop }, rect: stage.getBoundingClientRect() };
    try { box.setPointerCapture(e.pointerId); } catch { /* not needed */ }
  };
  const pmove = e => {
    if (!drag) return;
    const dx = (e.clientX - drag.x) / Math.max(1, drag.rect.width), dy = (e.clientY - drag.y) / Math.max(1, drag.rect.height), t = turnedSize(pic.w, pic.h, st.rot);
    st.crop = drag.hk === "move" ? moveBox(drag.box, dx, dy) : resizeBox(drag.box, drag.hk, dx, dy, st.ratio, t.w, t.h);
    placeBox(); updateInfo();
  };
  const pup = () => { if (drag) { drag = null; later(); drawControls(); } };
  box.addEventListener("pointerdown", pdown); box.addEventListener("pointermove", pmove); box.addEventListener("pointerup", pup); box.addEventListener("pointercancel", pup);
  box.addEventListener("keydown", e => {
    const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!k) return;
    e.preventDefault(); const step = e.shiftKey ? 0.05 : 0.01; st.crop = moveBox(st.crop, k[0] * step, k[1] * step); placeBox(); updateInfo();
  });
  const updateInfo = () => { if (pic) { const e = editedSize(pic.w, pic.h, st); sizeNote.textContent = "Result: " + e.w + " × " + e.h + " px"; } };

  /* ---------- the controls ---------- */
  const set = (next, { geometry = false } = {}) => { st = editState(next); if (geometry) { turnedKey = ""; } dirty = true; later(); drawControls(); };
  const chip = (text, on, fn, title) => h("button", { type: "button", class: "chip pe-chip" + (on ? " on" : ""), "aria-pressed": String(!!on), text, title: title || "", onclick: fn });
  /* the sliders are not site settings: they only live in this edit, so they don't mark the draft as changed */
  function slider(k, label, lo, hi) {
    const id = "pe-" + k + "-" + Math.random().toString(36).slice(2, 6), out = h("output", { text: String(st.adj[k]) });
    const i = h("input", { id, type: "range", min: lo, max: hi, step: 1, value: st.adj[k], title: "Double-click to put it back to 0" });
    i.addEventListener("input", () => { st.adj[k] = +i.value; out.textContent = i.value; dirty = true; later(); });
    i.addEventListener("dblclick", () => { st.adj[k] = 0; i.value = 0; out.textContent = "0"; dirty = true; later(); });
    return h("div", { class: "field" }, h("label", { for: id }, label + " "), out, i);
  }
  function drawControls() {
    ctl.textContent = "";
    const t = pic ? turnedSize(pic.w, pic.h, st.rot) : { w: 1, h: 1 };
    ctl.append(
      h("div", { class: "field wide" }, h("label", { text: "Turn and flip" }), h("div", { class: "pe-row" },
        h("button", { type: "button", class: "btn sm", text: "↺ Turn left", onclick: () => set(turnEdit(st, -1), { geometry: true }) }),
        h("button", { type: "button", class: "btn sm", text: "↻ Turn right", onclick: () => set(turnEdit(st, 1), { geometry: true }) }),
        h("button", { type: "button", class: "btn sm", text: "⇆ Flip sideways", onclick: () => set(flipEdit(st, "h"), { geometry: true }) }),
        h("button", { type: "button", class: "btn sm", text: "⇅ Flip upside down", onclick: () => set(flipEdit(st, "v"), { geometry: true }) }))),
      h("div", { class: "field wide" }, h("label", { text: "Crop shape" }), h("div", { class: "pe-row" },
        ...EDIT_RATIOS.map(([k, l]) => chip(l, st.ratio === k, () => { const s2 = editState(st); s2.ratio = k; s2.crop = fitCrop(s2.crop, k, t.w, t.h); view = "crop"; set(s2); }, k === "free" ? "Drag any corner or side" : "Keeps this shape while you drag")),
        h("button", { type: "button", class: "btn sm", text: "Whole picture", onclick: () => { const s2 = editState(st); s2.crop = { x: 0, y: 0, w: 1, h: 1 }; s2.ratio = "free"; set(s2); } })),
        h("span", { class: "hint", text: "Drag the box on the picture (corners and sides change its size). Arrow keys move it." })),
      h("div", { class: "field wide" }, h("label", { text: "Enhance" }),
        h("div", { class: "pe-row" },
          h("button", { type: "button", class: "btn sm primary", text: "✨ Auto enhance", title: "Reads the picture and sets contrast, brightness and a little colour for you. You can fine-tune after.", onclick: autoNow }),
          h("button", { type: "button", class: "btn sm", text: "Reset enhance", onclick: () => { const s2 = editState(st); s2.adj = blankEdit().adj; set(s2); } })),
        h("div", { class: "fields" }, ...EDIT_ADJ.map(([k, l, lo, hi]) => slider(k, l, lo, hi)))),
      h("div", { class: "field wide" }, h("div", { class: "pe-row" },
        chip("Crop box", view === "crop", () => { view = "crop"; later(); drawControls(); }, "Show the whole picture with the crop box"),
        chip("Show result", view === "result", () => { view = "result"; later(); drawControls(); }, "Show only what will be saved"),
        h("button", { type: "button", class: "btn sm", text: "Start again", onclick: () => { st = blankEdit(); turnedKey = ""; dirty = true; later(); drawControls(); } }))));
  }
  function autoNow() {
    if (!turned) return;
    try { const g = turned.getContext("2d"), id = g.getImageData(0, 0, turned.width, turned.height); const s2 = editState(st); s2.adj = autoEnhance(id.data); set(s2); msg.textContent = "Auto enhance set the sliders. Fine-tune them if you like."; }
    catch { msg.textContent = "Couldn't read this picture to enhance it (the site it comes from doesn't allow it)."; }
  }

  /* ---------- saving ---------- */
  const S = peStore(D);
  const saveSettings = h("details", { class: "adv" }, h("summary", {}, h("span", { text: "Saving options" })),
    h("div", { class: "fields" },
      ...fieldsFor(S, [["format", "select", "Save the copy as", { options: EDIT_FORMATS }], ["quality", "range", "Quality (JPEG and WebP)", { min: 0.5, max: 1, step: 0.01 }]], () => {}).children,
      h("div", { class: "field wide" }, h("label", { text: "Added to the copy's name" }), h("div", { class: "pe-suffix" },
        ...["en", "ar"].map(l => { const i = h("input", { type: "text", value: S.suffix[l] || "", "aria-label": l === "ar" ? "Arabic" : "English", dir: l === "ar" ? "rtl" : "ltr", lang: l, placeholder: l === "ar" ? "معدّلة" : "edited" });
          i.addEventListener("input", () => { S.suffix[l] = i.value; touch(); }); return i; })))));
  const copyBtn = h("button", { class: "btn primary", type: "button", text: "Save as a copy" });
  const repBtn = canReplacePicture(m) ? h("button", { class: "btn", type: "button", text: "Replace this picture", title: "Puts the edited picture in place of this one everywhere it is used (asks first)" }) : null;
  const busy = on => { copyBtn.disabled = on; if (repBtn) repBtn.disabled = on; };
  copyBtn.addEventListener("click", async () => {
    if (!isChanged(st)) { toast("Nothing is changed yet: crop, turn or enhance first."); return; }
    busy(true); msg.textContent = "Making the copy…";
    try { const n = await saveCopy(D, m, st, peStore(D)); msg.textContent = "Saved as " + plain(n.label) + " in " + (categoryLabel(D, n.category) || "the Library") + ". The original is unchanged."; toast("Saved a copy. The original is unchanged."); onSaved(n); }
    catch (e) { msg.textContent = "Couldn't save: " + (e && e.message || "try again"); }
    finally { busy(false); }
  });
  if (repBtn) repBtn.addEventListener("click", () => {
    if (!isChanged(st)) { toast("Nothing is changed yet: crop, turn or enhance first."); return; }
    askConfirm({ title: "Replace this picture?", titleAr: "استبدال الصورة؟", yesLabel: "Replace", noLabel: "Keep the original",
      msg: "Every place that uses " + (plain(m.label) || "this picture") + " will show the edited version.\nThe old file stays in storage, so the live site keeps working until you Publish. If you only want a new version, use Save as a copy instead.",
      yes: async () => {
        busy(true); msg.textContent = "Replacing…";
        try { await replaceWith(D, m, st, peStore(D)); msg.textContent = "Replaced. Publish to show it on the live site."; toast("Replaced with the edited picture."); onReplaced(m); }
        catch (e) { msg.textContent = "Couldn't replace: " + (e && e.message || "try again"); }
        finally { busy(false); }
      } });
  });

  const from = m.edited && m.edited.from && !m.edited.replaced ? D.media.find(x => x.id === m.edited.from) : null;
  const c = card(h("span", { class: "grow" }, "Edit this picture"),
    h("p", { class: "adm-intro", style: "margin:0", text: "Crop, turn, flip and enhance, free and right here. Saving makes a copy next to this picture, so the original is never lost." }),
    from ? h("p", { class: "hint", text: "This picture is already an edited copy of " + plain(from.label) + "." }) : null,
    h("div", { class: "pe-cols" }, h("div", { class: "pe-view" }, h("div", { class: "pe-stage-box" }, stage), sizeNote), ctl),
    saveSettings,
    h("div", { class: "mk-row" }, copyBtn, repBtn, assetsApi ? null : h("span", { class: "hint", text: "Sign in online to save." })), msg);
  c.classList.add("pe-card");
  drawControls();
  msg.textContent = "Loading the picture…";
  pictureOf(D, m).then(p => {
    if (!p) { msg.textContent = "The picture didn't load, so it can't be edited here (a picture linked from another site may not allow it)."; copyBtn.disabled = true; if (repBtn) repBtn.disabled = true; return; }
    pic = p; msg.textContent = ""; rebuild(); drawControls();
  }).catch(() => { msg.textContent = "The picture didn't load."; });
  return c;
}

export { pictureEditCard, renderFinal };
