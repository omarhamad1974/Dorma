/* ================= LOGO WATERMARK: DRAWING AND STUDIO =================
   Library › an image › "Add the logo" card, and "Add the logo" for several ticked pictures at once.
   The picture and this site's logo are drawn on a canvas in the browser (nothing is sent to an outside service),
   and the result is uploaded as a NEW Library item next to the original, which is never changed.
   Settings (cfg.watermark) and placement come from watermark.js. */
import { h, mediaItem, mediaUrl, plain, categoryLabel } from './core';
import { Store } from './store';
import { card, toast, touch, assetsApi, fieldsFor, categorySelect, prettyName } from './admin';
import { drawableFor, loadLogos } from './makerart';
import { WM_SPOTS, WM_LOGOS, WM_FORMATS, WM_PLACES, watermarkSettings, logoBox, tilePoints, pickLogo, lightness, wmType, wmFileName, wmLabel, wmCanvasSize, canWatermark } from './watermark';
import { MAX_UPLOAD_BYTES, fmtBytes } from './optimize';
import './watermark.css';

const clamp01 = x => Math.max(0, Math.min(1, x));
const uidM = () => "m-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/** The settings object kept in the draft (made on first use so each site keeps its own). */
function wmStore(D) { const n = watermarkSettings(D); if (D.watermark && typeof D.watermark === "object") Object.assign(D.watermark, n); else D.watermark = n; return D.watermark; }

/** Logo choices: automatic, white, colour and every added version from Design › Logo. */
function logoChoices(D) {
  const L = (D.site && D.site.logos) || {}, out = WM_LOGOS.slice();
  (L.versions || []).forEach(v => { if (v && v.id && v.id !== L.white && v.id !== L.colour) out.push([v.id, (v.name || "Added logo") + (v.svg ? " (SVG)" : "")]); });
  return out;
}

/* ---------- drawing ---------- */
const PIC = new Map();
/** The picture as something drawable, with its full size. Scenes are drawn at 1920×1080. */
async function pictureOf(D, m) {
  const key = m.id + "|" + (m.assetId || m.path || m.ext || m.scene || "");
  if (PIC.has(key)) return PIC.get(key);
  const p = (async () => {
    const img = await drawableFor(D, m.id, 1920, 1080);
    if (!img) return null;
    const w = img.naturalWidth || img.videoWidth || img.width || 1, hh = img.naturalHeight || img.videoHeight || img.height || 1;
    return { img, w, h: hh };
  })();
  PIC.set(key, p); const r = await p; if (!r) PIC.delete(key); return r;
}
const LOGOS = new Map();
async function logosFor(D, choice) {
  const key = choice + "|" + JSON.stringify((D.site && D.site.logos) || {}).length;
  if (!LOGOS.has(key)) LOGOS.set(key, loadLogos(D, choice === "white" || choice === "colour" || choice === "auto" ? "auto" : choice));
  return LOGOS.get(key);
}
/** Draws the picture with the logo on a canvas. maxSide caps the size (the preview uses a small one). */
async function drawWatermark(D, m, s, { maxSide = 4000, canvas = null, rtl = false } = {}) {
  const pic = await pictureOf(D, m); if (!pic) throw new Error("the picture didn't load (a picture linked from another site may not allow it)");
  const { w: W, h: H } = wmCanvasSize(pic.w, pic.h, maxSide);
  const c = canvas || document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d");
  g.clearRect(0, 0, W, H); g.drawImage(pic.img, 0, 0, W, H);
  const L = await logosFor(D, s.logo);
  const anyLogo = L.fixed || L.white || L.colour; if (!anyLogo) throw new Error("this site has no logo yet (Design › Logo)");
  const ratio = anyLogo.ratio || 3, box = logoBox(W, H, ratio, s, { rtl });
  /* which logo: read how light the picture is where the logo goes (the whole picture for "tile") */
  let light = 0;
  try { const a = s.spot === "tile" ? { x: 0, y: 0, w: W, h: H } : box; light = lightness(g.getImageData(Math.max(0, a.x), Math.max(0, a.y), Math.max(1, Math.min(W, a.w)), Math.max(1, Math.min(H, a.h))).data); }
  catch { light = 0; /* a picture from another site can't be read: use the white logo */ }
  const which = pickLogo(s.logo, light);
  const lg = L.fixed || (which === "colour" ? L.colour || L.white : L.white || L.colour);
  const k = lg.ratio || ratio, bw = box.w, bh = Math.round(bw / k);
  g.save(); g.globalAlpha = clamp01(s.opacity);
  if (s.shadow) { g.shadowColor = which === "colour" ? "rgba(255,255,255,.45)" : "rgba(0,0,0,.4)"; g.shadowBlur = Math.max(2, Math.min(W, H) * 0.012); }
  if (s.spot === "tile") {
    g.translate(W / 2, H / 2); g.rotate(s.angle * Math.PI / 180); g.translate(-W / 2, -H / 2);
    tilePoints(W, H, bw, bh, s).forEach(p => { try { g.drawImage(lg.img, p.x - bw / 2, p.y - bh / 2, bw, bh); } catch { /* not ready */ } });
  } else {
    try { g.drawImage(lg.img, box.x, box.y + (box.h - bh) / 2, bw, bh); } catch { /* not ready */ }
  }
  g.restore();
  return { canvas: c, W, H, logo: which };
}
const blobOf = (c, type, q) => new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error("the browser couldn't save the picture")), type, q));
const srcType = m => { const u = (mediaUrl(m) || "").split("?")[0].toLowerCase(); return /\.png$/.test(u) ? "image/png" : /\.webp$/.test(u) ? "image/webp" : "image/jpeg"; };

/** Makes the copy with the logo and adds it to the Library next to the original. Returns the new item. */
async function makeCopy(D, m, s) {
  if (!assetsApi) throw new Error("sign in to the studio online to save to the Library");
  const { canvas } = await drawWatermark(D, m, s);
  let type = wmType(m.kind === "scene" ? "image/jpeg" : srcType(m), s), blob = await blobOf(canvas, type, s.quality);
  if (blob.type && blob.type !== type) type = blob.type;                                         // Safari can't write WebP: it gives PNG
  if (blob.size > MAX_UPLOAD_BYTES) { type = "image/jpeg"; blob = await blobOf(canvas, type, 0.85); }
  if (blob.size > MAX_UPLOAD_BYTES) throw new Error("the copy is " + fmtBytes(blob.size) + ", over the 25 MB limit");
  const lang = D.site && D.site.languages === "ar" ? "ar" : "en";
  const label = wmLabel(plain(m.label) || "Picture", s, lang), file = new File([blob], wmFileName(plain(m.label) || prettyName(m.id), type), { type });
  const r = await assetsApi.upload(file, label);
  const cat = s.place === "pick" && s.category && D.categories.some(c => c.id === s.category) ? s.category : m.category;
  const n = { id: uidM(), label, kind: "image", assetId: r.id, url: r.url, category: cat, tags: [...new Set([...(m.tags || []), "logo"])],
    alt: m.alt || "", title: m.title || "", caption: m.caption || "", bytes: blob.size, w: canvas.width, h: canvas.height, added: new Date().toISOString(),
    watermark: { from: m.id, logo: s.logo, spot: s.spot, at: new Date().toISOString() } };
  if (m.fx != null) n.fx = m.fx; if (m.fy != null) n.fy = m.fy;
  D.media.push(n); touch();
  return n;
}

/* ---------- the settings ---------- */
function settingsFields(D, onChange) {
  const s = wmStore(D), wrap = h("div");
  const draw = () => {
    wrap.textContent = "";
    const spots = h("div", { class: "wm-spots", role: "group", "aria-label": "Where the logo goes" });
    WM_SPOTS.forEach(([k, l]) => spots.append(h("button", { type: "button", class: "wm-spot" + (k === "tile" ? " wm-tile" : "") + (s.spot === k ? " on" : ""), "aria-pressed": String(s.spot === k), title: l, "aria-label": l,
      text: k === "tile" ? "Repeat" : "", onclick: () => { s.spot = k; touch(); draw(); onChange(); } })));
    wrap.append(h("div", { class: "fields" },
      h("div", { class: "field" }, h("label", { text: "Where" }), spots, h("span", { class: "hint", text: (WM_SPOTS.find(x => x[0] === s.spot) || [])[1] || "" })),
      ...fieldsFor(s, [
        ["logo", "select", "Logo", { options: logoChoices(D), hint: "Versions come from Design › Logo." }],
        ["size", "range", "Logo size (% of the picture's shorter side)", { min: 4, max: 80, step: 1 }],
        ["opacity", "range", "How solid (lower = more see-through)", { min: 0.1, max: 1, step: 0.05 }],
        ...(s.spot === "tile" ? [["gap", "range", "Space between the logos", { min: 0.6, max: 6, step: 0.1 }], ["angle", "range", "Turn (degrees)", { min: -60, max: 60, step: 1 }]]
          : [["margin", "range", "Gap to the edge (%)", { min: 0, max: 20, step: 0.5 }]]),
        ["shadow", "toggle", "Soft shadow behind the logo (reads on busy pictures)"],
        ["format", "select", "Save the copy as", { options: WM_FORMATS, adv: true }],
        ["quality", "range", "Quality (JPEG and WebP)", { min: 0.5, max: 1, step: 0.01, adv: true }],
        ["place", "select", "Put the copy in", { options: WM_PLACES }]
      ], (v, k) => { if (k === "place" || k === "spot") draw(); onChange(); }).children,
      s.place === "pick" ? h("div", { class: "field" }, h("label", { text: "Category for the copies" }), categorySelect(s.category, v => { s.category = v; touch(); }, { required: true })) : null,
      h("div", { class: "field wide" }, h("label", { text: "Added to the copy's name" }), h("div", { class: "wm-suffix" },
        ...["en", "ar"].map(l => { const i = h("input", { type: "text", value: s.suffix[l] || "", "aria-label": l === "ar" ? "Arabic" : "English", dir: l === "ar" ? "rtl" : "ltr", lang: l, placeholder: l === "ar" ? "مع الشعار" : "with logo" });
          i.addEventListener("input", () => { s.suffix[l] = i.value; touch(); }); return i; })))));
  };
  draw(); return wrap;
}

/** Library › an image › "Add the logo" card: settings, live preview and Save a copy. */
function watermarkCard(m, { onSaved = () => {} } = {}) {
  const D = Store.draft;
  if (!canWatermark(m)) return null;
  const pv = h("canvas", { class: "wm-pv", "aria-label": "Preview of the picture with the logo" }), msg = h("p", { class: "hint", role: "status" });
  let tok = 0;
  const preview = async () => { const my = ++tok; msg.textContent = "Drawing the preview…";
    try { const r = await drawWatermark(D, m, wmStore(D), { maxSide: 900, canvas: document.createElement("canvas") }); if (my !== tok) return;
      pv.width = r.W; pv.height = r.H; pv.getContext("2d").drawImage(r.canvas, 0, 0);
      msg.textContent = "Preview. The original stays as it is: saving makes a copy" + (r.logo === "colour" ? " (colour logo here, the picture is light)." : "."); }
    catch (e) { if (my === tok) msg.textContent = "Couldn't draw it: " + (e && e.message || "try again"); } };
  let t = 0; const later = () => { clearTimeout(t); t = setTimeout(preview, 180); };
  const go = h("button", { class: "btn primary", type: "button", text: "Save a copy with the logo" });
  go.addEventListener("click", async () => { go.disabled = true; msg.textContent = "Making the copy…";
    try { const n = await makeCopy(D, m, wmStore(D)); msg.textContent = "Saved as " + plain(n.label) + " in " + (categoryLabel(D, n.category) || "the Library") + "."; toast("Saved a copy with the logo. The original is unchanged."); onSaved(n); }
    catch (e) { msg.textContent = "Couldn't save: " + (e && e.message || "try again"); }
    finally { go.disabled = false; } });
  const from = m.watermark && m.watermark.from ? mediaItem(D, m.watermark.from) : null;
  const c = card(h("span", { class: "grow" }, "Add the logo (watermark)"),
    h("p", { class: "adm-intro", style: "margin:0", text: "Puts this site's logo on a copy of the picture, for sharing outside the site. The settings are kept for next time and for several pictures at once (Select several → Add the logo)." }),
    from ? h("p", { class: "hint", text: "This picture is already a copy with the logo, made from " + plain(from.label) + "." }) : null,
    h("div", { class: "wm-cols" }, h("div", { class: "wm-pv-box" }, pv), settingsFields(D, later)),
    h("div", { class: "mk-row" }, go, assetsApi ? null : h("span", { class: "hint", text: "Sign in online to save copies." })), msg);
  c.classList.add("wm-card");
  preview();
  return c;
}

/** Bulk: adds the logo to several pictures with the saved settings. */
async function watermarkMany(ids, { onDone = () => {} } = {}) {
  const D = Store.draft, s = wmStore(D);
  const items = ids.map(id => mediaItem(D, id)).filter(canWatermark);
  if (!items.length) { toast("Tick pictures first (videos, music and documents can't get the logo)."); return 0; }
  let ok = 0, bad = 0;
  for (const m of items) {
    toast("Adding the logo " + (ok + bad + 1) + " of " + items.length + "…");
    try { await makeCopy(D, m, s); ok++; } catch { bad++; }
  }
  toast("Made " + ok + (ok === 1 ? " copy" : " copies") + " with the logo" + (bad ? "; " + bad + " couldn't be made (a linked picture may not allow it)" : "") + ". The originals are unchanged.");
  onDone(ok); return ok;
}

export { watermarkCard, watermarkMany, drawWatermark };
