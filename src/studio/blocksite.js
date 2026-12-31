/* ================= REUSABLE BLOCK SECTIONS · SITE =================
   How the block section types look on the site: Photo grid (filters, click to enlarge), Cards, Image and text,
   Questions and answers, Team, Logo wall and Steps. Their settings are in data.js (SECTION_TYPES); templates and
   linked saved sections are in blocks.js. Everything here works the same on a page, in a modal and in a saved section. */
import { styleKind } from './secstyle';
import './blocks.css';
import { gsap } from 'gsap';
import { galleryPhotos, photoKey, faqJsonLd } from './blocks';
import { $, $$, h, esc, ui, richText, reduce, ease, mediaBox, mediaNode, mediaItem, mediaUrl, overlayEl, captionEl, captionFor, captionShown, eyebrowEl, emphasize, buttonEl, flowBlock, runAction, iconSvg, categoryLabel, plain, pad, ARROW_SVG } from './core';
import { waIcon } from './waicon';
import { viewerWanted, openViewer } from './viewer';
import { arrangeOf } from './cardarrange';
import './cardarrange.css';
import { filterCategories, inCategory } from './libcats';

const ratioCss = (r) => (/^\d+\/\d+$/.test(String(r || "")) ? String(r) : "4/3");
const ratioNum = (r) => { const [a, b] = ratioCss(r).split("/"); return +a / +b || 4 / 3; };
const clampN = (v, lo, hi, d) => { const n = +v; return Number.isFinite(n) && v !== "" && v != null ? Math.max(lo, Math.min(hi, n)) : d; };
const words = (v) => String(v || "").trim();

/** Eyebrow, heading and short paragraph at the top of a block section. */
function headOf(sec, cls = "") {
  const box = h("div", { class: "bk-head" + (cls ? " " + cls : ""), "data-rv": "" }), eb = eyebrowEl("", sec.eyebrow);
  if (eb) box.append(eb);
  if (sec.title) box.append(h("h2", { class: "h2", text: sec.title }));
  if (sec.text && sec.type !== "imageText") box.append(richText("p",{class: "lede"},sec.text,{emph:true}));
  return box.children.length ? box : null;
}
/** A row of filter buttons. onPick(value or "") filters; the first button shows everything. */
function filterBar(values, allLabel, onPick) {
  const bar = h("div", { class: "bk-filters", role: "group", "aria-label": ui("Filter") });
  const btns = [["", allLabel || ui("All")], ...values.map((v) => [v[0], v[1]])].map(([v, l], i) => {
    const b = h("button", { type: "button", class: "bk-f" + (i ? "" : " on"), "aria-pressed": i ? "false" : "true", text: l });
    b.addEventListener("click", () => { btns.forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", String(x === b)); }); onPick(v); });
    return b; });
  bar.append(...btns); return bar;
}
/** Hides the items that don't match, with a short fade. */
function applyFilter(items, show, after) {
  const on = items.filter(show);
  if (reduce) { items.forEach((c) => { c.hidden = !on.includes(c); }); after && after(on); return; }
  gsap.to(items, { autoAlpha: 0, y: 8, duration: .2, ease: "power2.in", onComplete() { items.forEach((c) => { c.hidden = !on.includes(c); }); after && after(on);
    gsap.fromTo(on, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: .5, ease: "power3.out", stagger: .03, clearProps: "transform" }); } });
}

/* ---------- Photo grid ---------- */
function gallerySection(cfg, sec) {
  const photos = galleryPhotos(cfg, sec), by = sec.filterBy || "none", layout = ["grid", "masonry", "mosaic"].includes(sec.layout) ? sec.layout : "grid";
  const w = h("div", { class: "wrap" }), head = headOf(sec); if (head) w.append(head);
  const count = sec.count ? h("p", { class: "mono bk-count" }) : null; const setCount = (n) => { if (count) count.innerHTML = `<b>${n}</b> ${esc(ui("photos"))}`; };
  const grid = h("div", { class: "bk-gal g-" + layout + " cap-" + (sec.captions || "hover") });
  grid.style.setProperty("--cols", String(clampN(sec.cols, 1, 6, 4))); grid.style.setProperty("--pcols", String(clampN(sec.phoneCols, 1, 2, 2)));
  grid.style.setProperty("--gap", clampN(sec.gap, 0, 60, 12) + "px"); grid.style.setProperty("--ratio", ratioCss(sec.ratio));
  if (!photos.length) { w.append(h("p", { class: "lede bk-empty", text: ui("Photos are on the way.") })); return h("section", { class: "sec bk-sec gal-sec" }, w); }
  const items = photos.map((p, i) => {
    const cap = captionShown(cfg, p.media) ? words(plain(p.caption)) : ""; // Library → Caption on the site, or Global style → Captions
    let ph;
    if (layout === "masonry") { ph = h("div", { class: "ph nat" }); const n = mediaNode(cfg, p.media, { w: 900, hh: 700 }); if (n) { ph.append(n); const ov = overlayEl(cfg, p.media); if (ov) ph.append(ov); } }
    else ph = mediaBox(cfg, p.media, { ratio: layout === "mosaic" && i === 0 ? 1 : ratioNum(sec.ratio), res: layout === "mosaic" && i === 0 ? 1400 : 800 });
    const fig = h(sec.lightbox !== false ? "button" : "figure", { class: "bk-ph" + (layout === "mosaic" && i === 0 ? " big" : ""), "data-rv": "", type: sec.lightbox !== false ? "button" : null, "aria-label": sec.lightbox !== false ? (cap || plain(p.caption) || ui("Photo")) + " · " + ui("Enlarge") : null },
      ph, cap && sec.captions !== "none" ? h("span", { class: "bk-cap", text: cap }) : null);
    fig._key = by === "none" ? "" : photoKey(p, by); fig._i = i;
    if (sec.lightbox !== false) fig.addEventListener("click", () => openLightbox(cfg, photos, items.filter((x) => !x.hidden).map((x) => x._i), i));
    return fig; });
  grid.append(...items); setCount(items.length);
  if (by !== "none") {
    /* by category: the ticked categories, or the sub-categories of the one it fills from; each takes the pictures under it */
    const byCat = by === "category" && sec.source === "library";
    const keys = byCat ? filterCategories(cfg, items.map((x) => x._key), { picked: Array.isArray(sec.categories) ? sec.categories : [], main: !!sec.filterMain })
      : [...new Set(items.map((x) => x._key).filter(Boolean))];
    const hit = (x, v) => !v || x._key === v || (byCat && inCategory(cfg, x._key, v));
    if (keys.length > 1) w.append(filterBar(keys.map((k) => [k, by === "category" ? categoryLabel(cfg, k) || k : k]), sec.allLabel, (v) => applyFilter(items, (x) => hit(x, v), (on) => setCount(on.length))));
  }
  if (count) w.append(count);
  w.append(grid);
  return h("section", { class: "sec bk-sec gal-sec" }, w);
}
/* Click to enlarge: one photo at a time over the page, with next / previous, arrow keys, swipe and Escape. */
function openLightbox(cfg, photos, order, start) {
  /* Design → Pictures → Enlarged photos: the full-screen viewer with pinch and zoom (viewer.js) when every photo is a picture */
  const list = order.map((i) => { const p = photos[i], m = mediaItem(cfg, p.media); return m && m.kind === "image" && mediaUrl(m) ? { src: mediaUrl(m), w: m.w, h: m.h, alt: plain(m.alt) || plain(p.caption) || "", caption: captionShown(cfg, p.media) ? words(plain(p.caption)) : "" } : { type: "other" }; });
  if (viewerWanted(cfg, list)) { openViewer(cfg, list, Math.max(0, order.indexOf(start))).then((ok) => { if (!ok) simpleLightbox(cfg, photos, order, start); }); return; }
  simpleLightbox(cfg, photos, order, start);
}
function simpleLightbox(cfg, photos, order, start) {
  let k = Math.max(0, order.indexOf(start)); const prevFocus = document.activeElement;
  const stage = h("div", { class: "lb-stage" }), cap = h("p", { class: "lb-cap mono" });
  const close = () => { removeEventListener("keydown", onKey); if (reduce) box.remove(); else gsap.to(box, { autoAlpha: 0, duration: .25, onComplete: () => box.remove() }); document.documentElement.classList.remove("lb-open"); prevFocus && prevFocus.focus && prevFocus.focus({ preventScroll: true }); };
  const show = (d = 0) => { k = (k + d + order.length) % order.length; const p = photos[order[k]]; stage.textContent = "";
    const m = mediaItem(cfg, p.media), n = m && m.kind === "image" ? h("img", { src: mediaUrl(m), alt: plain(m.alt) || plain(p.caption) || "" }) : mediaNode(cfg, p.media, { w: 1800, hh: 1200 });
    if (n) stage.append(n);
    cap.textContent = [captionShown(cfg, p.media) ? words(plain(p.caption)) : "", order.length > 1 ? pad(k + 1) + " / " + pad(order.length) : ""].filter(Boolean).join("  ·  ");
    if (!reduce && n) gsap.fromTo(n, { autoAlpha: 0, x: d * 30 }, { autoAlpha: 1, x: 0, duration: .45, ease: "power3.out" }); };
  const btn = (cls, label, svg, fn) => h("button", { type: "button", class: "lb-b " + cls, "aria-label": ui(label), html: svg, onclick: fn });
  const many = order.length > 1;
  const box = h("div", { class: "lb-box", role: "dialog", "aria-modal": "true", "aria-label": ui("Photo") },
    h("div", { class: "lb-scrim", onclick: close }), stage, cap,
    btn("lb-x", "Close", '<svg viewBox="0 0 16 16"><path d="M3 3l10 10M13 3 3 13"/></svg>', close),
    many ? btn("lb-prev", "Previous", '<svg viewBox="0 0 16 16"><path d="M10 3 5 8l5 5"/></svg>', () => show(-1)) : null,
    many ? btn("lb-next", "Next", '<svg viewBox="0 0 16 16"><path d="m6 3 5 5-5 5"/></svg>', () => show(1)) : null);
  const rtl = document.documentElement.dir === "rtl";
  const onKey = (e) => { if (e.key === "Escape") close(); else if (many && e.key === "ArrowRight") show(rtl ? -1 : 1); else if (many && e.key === "ArrowLeft") show(rtl ? 1 : -1);
    else if (e.key === "Tab") { const f = $$("button", box); const i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); } };
  let x0 = null; stage.addEventListener("pointerdown", (e) => { x0 = e.clientX; }); stage.addEventListener("pointerup", (e) => { if (x0 == null || !many) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 40) show(dx < 0 ? 1 : -1); });
  addEventListener("keydown", onKey); document.body.append(box); document.documentElement.classList.add("lb-open"); show(0);
  if (!reduce) gsap.fromTo(box, { autoAlpha: 0 }, { autoAlpha: 1, duration: .3 });
  setTimeout(() => { const x = $(".lb-x", box); x && x.focus({ preventScroll: true }); }, 30);
}

/* ---------- Cards ---------- */
function cardsSection(cfg, sec) {
  const w = h("div", { class: "wrap" }), head = headOf(sec); if (head) w.append(head);
  const style = ["plain", "boxed", "overlay", "outline"].includes(styleKind(sec)) ? styleKind(sec) : "boxed";
  const grid = h("div", { class: "bk-cards cs-" + style + " ar-" + arrangeOf(sec.arrange) + " al-" + (sec.align === "center" ? "center" : "start") }); grid.style.setProperty("--cols", String(clampN(sec.cols, 1, 4, 3)));
  const items = (sec.items || []).filter((c) => c && !c.hidden).map((c) => {
    const act = c.button && c.button.action && c.button.action.type && c.button.action.type !== "none";
    const pic = c.media ? mediaBox(cfg, c.media, { ratio: ratioNum(sec.ratio), res: 800 }) : null; if (pic) pic.style.aspectRatio = ratioCss(sec.ratio);
    const ic = !c.media && c.icon ? iconSvg(cfg, c.icon) : "";
    const body = h("div", { class: "bk-cb" }, c.kicker ? h("p", { class: "mono bk-kick", text: c.kicker }) : null, h("h3", { class: "h3", text: c.title || "" }), c.text ? richText("p",{},c.text) : null,
      !c.whole ? buttonEl(cfg, c.button, "arrow-link") : act && c.button.label ? h("span", { class: "arrow-link", html: waIcon(cfg, c.button.action) + esc(c.button.label) + ARROW_SVG }) : null);
    const el = h(c.whole && act ? "button" : "article", { class: "bk-card card" + (pic ? " has-pic" : "") + (ic ? " has-ic" : ""), type: c.whole && act ? "button" : null, "data-rv": "" }, pic, ic ? h("span", { class: "bk-ic", html: ic }) : null, body);
    if (c.whole && act) el.addEventListener("click", () => runAction(cfg, c.button.action));
    el._key = words(c.tag); return el; });
  if (sec.filters) { const keys = [...new Set(items.map((x) => x._key).filter(Boolean))]; if (keys.length > 1) w.append(filterBar(keys.map((k) => [k, k]), "", (v) => applyFilter(items, (x) => !v || x._key === v))); }
  grid.append(...items); w.append(grid);
  const s = h("section", { class: "sec bk-sec cards-sec" }, w);
  s._seq = { timing: sec.timing, parts: [["flow", { el: grid, play: (_, at) => gsap.fromTo(grid.children, { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .8, ease: ease(cfg), delay: at, stagger: .08 }) }, .15]] };
  return s;
}

/* ---------- Image and text ---------- */
function imageTextSection(cfg, sec) {
  const fl = sec.flowId ? flowBlock(cfg, sec.flowId, { display: sec.flowDisplay || "" }) : null; // a flow beside the picture
  if (fl && sec.flowOnly) sec = { ...sec, eyebrow: "", title: "", text: "", bullets: [], button: null, button2: null };
  const txt = h("div", { class: "bk-it-txt" }), eb = eyebrowEl("", sec.eyebrow); if (eb) txt.append(eb);
  if (sec.title) txt.append(h("h2", { class: "h2", text: sec.title }));
  if (sec.text) txt.append(richText("p",{class: "lede"},sec.text,{emph:true}));
  if ((sec.bullets || []).length) txt.append(h("ul", { class: "bk-bul" }, ...sec.bullets.map((b) => h("li", { text: b }))));
  const btns = [buttonEl(cfg, sec.button), buttonEl(cfg, sec.button2, "arrow-link")].filter(Boolean); if (btns.length) txt.append(h("div", { class: "bk-btns" }, ...btns));
  if (fl) txt.append(h("div", { class: "bk-it-flow" }, fl.el));
  const pic = sec.media ? mediaBox(cfg, sec.media, { ratio: ratioNum(sec.ratio), res: 1400, cls: "kb-scrub" }) : null; if (pic) pic.style.aspectRatio = ratioCss(sec.ratio);
  const fig = pic ? h("figure", { class: "bk-it-pic" }, pic, (sec.caption || []).length ? captionFor(cfg, sec.media, sec.caption) : null) : null;
  const split = ["33", "40", "50", "60", "67"].includes(String(sec.split)) ? String(sec.split) : "50";
  const row = h("div", { class: "bk-it side-" + (sec.side === "right" ? "right" : "left") + " sp-" + split + " va-" + (sec.valign === "start" ? "start" : "center") + " ph-" + (sec.phoneFirst === "text" ? "text" : "media") + (fig ? "" : " no-pic") }, fig, txt);
  const s = h("section", { class: "sec bk-sec it-sec" }, h("div", { class: "wrap" }, row));
  s._seq = { timing: sec.timing, parts: [["eyebrow", eb, 0], ["title", $(".h2", txt), .1], ["text", $(".lede", txt), .2], ["more", $(".bk-btns", txt), .35], ["media", fig, .05], ["flow", fl, .45]] };
  return s;
}

/* ---------- Questions and answers ---------- */
function faqSection(cfg, sec) {
  const w = h("div", { class: "wrap" }), head = headOf(sec); if (head) w.append(head);
  const items = (sec.items || []).filter((x) => x && !x.hidden && x.title);
  const list = h("div", { class: "bk-faq c" + (+sec.cols === 2 ? 2 : 1) });
  const rows = items.map((it, i) => {
    const open = sec.open === "all" || (sec.open !== "none" && i === 0), pid = "faq-" + sec.id + "-" + i;
    const btn = h("button", { class: "bk-q", type: "button", "aria-expanded": String(open), "aria-controls": pid }, h("span", { class: "h3", text: it.title }), h("span", { class: "plus", html: '<svg viewBox="0 0 12 12"><path d="M6 1v10M1 6h10"/></svg>' }));
    const panel = h("div", { class: "bk-a", id: pid, role: "region", hidden: !open }, h("div", { class: "bk-a-in" }, richText("p",{},it.text || "",{emph:true})));
    const row = h("div", { class: "bk-qa" + (open ? " open" : ""), "data-rv": "" }, btn, panel);
    const set = (on) => { row.classList.toggle("open", on); btn.setAttribute("aria-expanded", String(on));
      if (on) { panel.hidden = false; if (!reduce) gsap.fromTo(panel, { height: 0 }, { height: panel.scrollHeight, duration: .5, ease: "power3.out", clearProps: "height" }); }
      else if (reduce) panel.hidden = true; else gsap.to(panel, { height: 0, duration: .4, ease: "power3.inOut", onComplete: () => { panel.hidden = true; gsap.set(panel, { clearProps: "height" }); } }); };
    btn.addEventListener("click", () => { const on = !row.classList.contains("open"); if (on && !sec.multi) rows.forEach((r) => { if (r !== row && r.classList.contains("open")) r._set(false); }); set(on); });
    row._set = set; row._txt = (plain(it.title) + " " + plain(it.text)).toLowerCase(); return row; });
  if (sec.search && rows.length > 3) {
    const none = h("p", { class: "lede bk-empty", hidden: true, text: ui("No question matches. Try other words.") });
    const i = h("input", { type: "search", class: "bk-search", placeholder: ui("Search the questions"), "aria-label": ui("Search the questions") });
    i.addEventListener("input", () => { const q = i.value.trim().toLowerCase(); let n = 0; rows.forEach((r) => { r.hidden = !!q && !q.split(/\s+/).every((x) => r._txt.includes(x)); if (!r.hidden) n++; }); none.hidden = n > 0; });
    w.append(i, none);
  }
  list.append(...rows); w.append(list);
  return h("section", { class: "sec bk-sec faq-sec" }, w);
}
/* ---------- Team ---------- */
function teamSection(cfg, sec) {
  const w = h("div", { class: "wrap" }), head = headOf(sec); if (head) w.append(head);
  const shape = ["circle", "square", "portrait"].includes(sec.shape) ? sec.shape : "portrait";
  const grid = h("ul", { class: "bk-team sh-" + shape }); grid.style.setProperty("--cols", String(clampN(sec.cols, 1, 5, 4)));
  (sec.items || []).filter((p) => p && !p.hidden).forEach((p) => {
    const pic = mediaBox(cfg, p.media, { ratio: shape === "portrait" ? .8 : 1, res: 600 });
    grid.append(h("li", { class: "bk-person", "data-rv": "" }, pic, h("h3", { class: "h3", text: p.name || "" }), p.role ? h("p", { class: "mono bk-role", text: p.role }) : null, p.text ? richText("p",{class: "bk-pt"},p.text) : null, buttonEl(cfg, p.link, "arrow-link"))); });
  w.append(grid); return h("section", { class: "sec bk-sec team-sec" }, w);
}

/* ---------- Logo wall ---------- */
function logoWallSection(cfg, sec) {
  const w = h("div", { class: "wrap" }), head = headOf(sec); if (head) w.append(head);
  const hh = clampN(sec.height, 16, 240, 48), ph = sec.phone === "" || sec.phone == null ? hh : clampN(sec.phone, 12, 240, hh);
  const logo = (it) => { const m = mediaItem(cfg, it.media); const u = m && m.kind === "image" ? mediaUrl(m) : "";
    const img = u ? h("img", { src: u, alt: it.name || plain(m.alt) || plain(m.label) || "", loading: "lazy", decoding: "async" }) : h("span", { class: "bk-lw-t", text: it.name || "" });
    const act = it.action && it.action.type && it.action.type !== "none";
    return act ? h("button", { type: "button", class: "bk-logo", onclick: () => runAction(cfg, it.action) }, img) : h("span", { class: "bk-logo" }, img); };
  const items = sec.source === "library" ? (Array.isArray(sec.smartIds) ? sec.smartIds : []).map((id) => ({ media: id, name: "" }))
    : (sec.items || []).filter((x) => x && !x.hidden && (x.media || x.name));
  const box = h("div", { class: "bk-lw st-" + (styleKind(sec) === "marquee" ? "marquee" : "grid") + " al-" + (["start", "end"].includes(sec.align) ? sec.align : "center") + (sec.gray !== false ? " gray" : ""), "data-rv": "" });
  box.style.setProperty("--lh", hh + "px"); box.style.setProperty("--lhp", ph + "px"); box.style.setProperty("--cols", String(clampN(sec.cols, 2, 6, 5)));
  if (styleKind(sec) === "marquee" && items.length) { // two equal halves, each long enough for a wide screen, so a few logos also loop without a gap
    const t = h("div", { class: "track bk-track" }), times = Math.max(1, Math.ceil(16 / items.length));
    for (let k = 0; k < times * 2; k++) items.forEach((it) => { const el = logo(it); if (k) { el.setAttribute("aria-hidden", "true"); if (el.tagName === "BUTTON") el.tabIndex = -1; } t.append(el); });
    box.append(t); t._dir = 1; }
  else items.forEach((it) => box.append(logo(it)));
  w.append(box); return h("section", { class: "sec bk-sec lw-sec" }, w);
}

/* ---------- Steps ---------- */
function stepsSection(cfg, sec) {
  const w = h("div", { class: "wrap" }), head = headOf(sec); if (head) w.append(head);
  const list = h("ol", { class: "bk-steps st-" + (styleKind(sec) === "cards" ? "cards" : "line") }); list.style.setProperty("--cols", String(clampN(sec.cols, 1, 5, 4)));
  (sec.items || []).filter((x) => x && !x.hidden).forEach((it, i) => { const ic = it.icon ? iconSvg(cfg, it.icon) : "";
    list.append(h("li", { class: "bk-step" }, h("span", { class: "bk-n", html: ic || `<b>${pad(i + 1)}</b>` }), h("h3", { class: "h3", text: it.title || "" }), it.text ? richText("p",{},it.text) : null)); });
  w.append(list);
  const s = h("section", { class: "sec bk-sec steps-sec" }, w);
  s._seq = { timing: sec.timing, parts: [["flow", { el: list, play: (_, at) => gsap.fromTo(list.children, { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .8, ease: ease(cfg), delay: at, stagger: .12 }) }, .15]] };
  return s;
}

/** Section renderers, merged into site.js SECTIONS. */
export { faqJsonLd };
export const BLOCK_SECTIONS = { gallery: gallerySection, cards: cardsSection, imageText: imageTextSection, faq: faqSection, team: teamSection, logoWall: logoWallSection, steps: stepsSection };
