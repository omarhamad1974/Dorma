/* ================= STUDIO › BLOCKS =================
   Building blocks → Saved blocks: reusable parts of the site.
   - Start a block from a template (photo grid with filters, cards, image and text, questions, team, logo wall, steps…),
     or save any section of a page as a block ("Save as block" on the section).
   - Edit a block here once. Every page or modal that shows it linked changes with it.
   - Place it on any page or modal: linked (edited here) or as a copy (edited on that page only).
   Pages → Sections also gets "＋ From a template" and "＋ Saved block" next to "Add section" (blockTools below).
   The model (templates, placements, expandBlocks) is in blocks.js; the site drawing is in blocksite.js. */
import { smartBox } from './smartpanel';
import { h, plain } from './core';
import { Store } from './store';
import { IC, card, toast, touch, openPanel, fieldsFor, confirmInline, masterDetail, Admin, withBackground, secTitle } from './admin';
import { SECTION_TYPES } from './data';
import { decoParts } from './decoeditor';
import { savedParts, savedPanel } from './adcarousels';
import { typePicker, registerTemplates } from './typepick';
import { shownTemplates, TEMPLATE_TYPES, BLOCK_GROUPS, groupName, addBlock, sectionFromTemplate, placement, copyOf, blockById, blockUses, deleteBlock, duplicateBlock } from './blocks';

registerTemplates(TEMPLATE_TYPES);

const P = (v) => plain(v) || "";
const blockName = (b) => P(b && b.name) || "Untitled block";
/** Section types that can't be a block (a carousel has its own tab; a block can't hold another block). */
const NOT_BLOCKS = new Set(["heroCarousel", "block"]);
export const canBeBlock = (s) => !!s && !NOT_BLOCKS.has(s.type) && !!SECTION_TYPES[s.type];

/** "＋ From a template" picker: tiles with a drawing of each template, grouped. */
export function templatePicker({ label = "＋ From a template…", onPick, only = null }) {
  const s = h("select", { "aria-label": "Add from a template" }, h("option", { value: "", text: label }));
  BLOCK_GROUPS.filter((g) => g[0] !== "mine").forEach(([g, gl]) => {
    const list = shownTemplates().filter((t) => t.group === g && (!only || only(t))); if (!list.length) return;
    s.append(h("optgroup", { label: gl }, ...list.map((t) => h("option", { value: t.id, text: t.label }))));
  });
  s.addEventListener("change", () => { const v = s.value; s.value = ""; s._tpSync && s._tpSync(); if (v) onPick(v); });
  return typePicker(s, { kind: "template", action: true });
}
/** One line about where a block is used. */
const usesText = (D, b) => { const u = blockUses(D, b.id); return u.length ? "On " + u.length + (u.length === 1 ? " place" : " places") : "Not placed yet"; };

/* ---------- the Blocks tab ---------- */
export function panelBlocks(body) {
  const D = Store.draft; D.blocks = Array.isArray(D.blocks) ? D.blocks : [];
  body.append(h("p", { class: "adm-intro", text: "A block is a part of a page you make once and use anywhere: a photo grid, a row of cards, a picture with text, questions and answers, a team, a logo wall and more. Start from a template, change the words and pictures, then place it on any page or pop-up. Placed linked, it changes everywhere when you edit it here. Placed as a copy, each page keeps its own." }));
  const start = card(h("span", { class: "grow" }, "Start a new block from a template"),
    h("p", { class: "adm-intro", style: "margin:0", text: "Each template comes with sample words to replace, and a sensible look you can change. Tip: on a page, any section can also be saved as a block (open the section → Save as block)." }),
    h("div", { class: "blk-start" }, templatePicker({ label: "＋ New block from a template…", onPick: (tid) => { const b = addBlock(D, { template: tid }); if (!b) return; Admin.sel.blockLib = b.id; touch(); openPanel("blockLib"); toast("New block made. Change its words and pictures, then place it on a page."); } })));
  body.append(start);
  if (!D.blocks.length) { body.append(h("p", { class: "adm-intro", text: "No blocks yet. Pick a template above to make the first one." })); return; }
  masterDetail(body, { items: () => D.blocks, selKey: "blockLib", label: (b) => blockName(b), kind: (b) => groupName(b.group) + " · " + ((SECTION_TYPES[b.section && b.section.type] || {}).label || "") + " · " + usesText(D, b),
    detail: (b, redrawList) => blockDetail(D, b, redrawList) });
}
function blockDetail(D, b, redrawList) {
  const s = b.section, T = SECTION_TYPES[s.type];
  if (!T) return [h("p", { class: "adm-intro", text: "This block's type isn't known to this studio version." })];
  const uses = h("div", { class: "blk-uses" });
  const drawUses = () => { uses.textContent = ""; const u = blockUses(D, b.id);
    if (!u.length) uses.append(h("p", { class: "hint", style: "margin:0", text: "Not on any page or pop-up yet. Place it below." }));
    u.forEach((x) => uses.append(h("div", { class: "blk-use" }, h("span", { class: "k", text: x.kind === "page" ? "Page" : "Pop-up" }), h("b", { text: x.title }), x.hidden ? h("span", { class: "warn", text: " · hidden there" }) : null,
      h("button", { class: "btn sm", type: "button", text: "Open", onclick: () => { Admin.sel[x.kind === "page" ? "pages" : "modals"] = x.id; Admin.openSec = x.section; openPanel(x.kind === "page" ? "pages" : "modals"); } })))); };
  drawUses();
  /* place it on a page or a modal */
  const where = h("select", { "aria-label": "Page or pop-up" });
  D.pages.forEach((p) => where.append(h("option", { value: "page:" + p.id, text: "Page · " + (P(p.title) || p.id) })));
  D.modals.forEach((m) => where.append(h("option", { value: "modal:" + m.id, text: "Pop-up · " + (m.name || P(m.title) || m.id) })));
  const placeIt = (linked) => { const [k, id] = where.value.split(":"); const host = k === "page" ? D.pages.find((p) => p.id === id) : D.modals.find((m) => m.id === id); if (!host) return;
    host.sections = Array.isArray(host.sections) ? host.sections : []; host.sections.push(linked ? placement(b.id) : copyOf(b)); touch(); drawUses(); redrawList();
    toast(linked ? "Placed at the end of " + (P(host.title) || host.name || id) + ", linked. Drag it into place under Pages." : "A copy was added at the end of " + (P(host.title) || host.name || id) + "."); };
  const place = h("div", { class: "blk-place" }, where,
    h("button", { class: "btn sm primary", type: "button", html: IC.link + "Place linked", title: "The page shows this block; edits here change it there too", onclick: () => placeIt(true) }),
    h("button", { class: "btn sm", type: "button", html: IC.copy + "Place a copy", title: "The page gets its own copy to edit on its own", onclick: () => placeIt(false) }));
  const groups = BLOCK_GROUPS.map(([v, l]) => [v, l]);
  return [
    card(h("span", { class: "grow" }, "Block"), fieldsFor(b, [["name", "text", "Name in the studio", { rename: true }], ["group", "select", "Group", { options: groups, preview: false }], ["note", "text", "Note for the team (optional)", { wide: true }]], () => redrawList())),
    card("Preview", h("div", { class: "blk-place" }, h("p", { class: "hint", style: "margin:0;flex:1 1 260px", text: "Live preview shows this block on its own, exactly as visitors will see it, and updates while you edit. Switch it to phone width to check phones." }),
      h("button", { class: "btn sm primary", type: "button", html: IC.pv + "Show in Live preview", onclick: () => Admin.openLive && Admin.openLive() }))),
    card("Used on", uses, h("p", { class: "hint", style: "margin:6px 0 0", text: "Place it on another page or a pop-up:" }), place),
    card(h("span", { class: "grow" }, "Content and look · " + T.label),
      h("div", { class: "sec-body" }, ...withBackground(s, (ex) => [fieldsFor(s, T.fields.filter((f) => f[1] !== "timing")), ex({ smart: smartBox(s, { open: true }), deco: decoParts(s, { G: D.motion.deco }), timing: T.fields.filter((f) => f[1] === "timing") })]))),
    h("div", { class: "blk-danger" },
      h("button", { class: "btn sm", type: "button", html: IC.copy + "Duplicate block", onclick: () => { const c = duplicateBlock(D, b.id); if (!c) return; Admin.sel.blockLib = c.id; touch(); openPanel("blockLib"); toast("Block duplicated. The copy isn't placed anywhere yet."); } }),
      h("button", { class: "btn danger sm", type: "button", text: "Delete block", onclick: (e) => confirmInline(e.currentTarget, "Delete this block? Pages that show it keep a copy of it, so nothing disappears.", () => { const n = deleteBlock(D, b.id); touch(); openPanel("blockLib"); toast(n ? "Block deleted. " + n + (n === 1 ? " place keeps" : " places keep") + " a copy." : "Block deleted."); }) }))
  ];
}

/* ---------- on Pages and modals ---------- */
/** "＋ From a template" and "＋ Saved block" next to Add section. onAdd(section) puts it on the list. */
export function blockTools(list, onAdd) {
  const D = Store.draft, wrap = h("div", { class: "blk-tools" });
  wrap.append(templatePicker({ onPick: (tid) => { const s = sectionFromTemplate(tid); if (s) { onAdd(s); toast("Added from a template. Change its words and pictures; Save as block to reuse it elsewhere."); } } }));
  const blocks = (D.blocks || []).filter((b) => b && b.section);
  if (blocks.length) {
    const s = h("select", { "aria-label": "Saved block" }, h("option", { value: "", text: "＋ Saved block…" }), ...BLOCK_GROUPS.map(([g, gl]) => { const l = blocks.filter((b) => (b.group || "mine") === g); return l.length ? h("optgroup", { label: gl }, ...l.map((b) => h("option", { value: b.id, text: blockName(b) }))) : null; }).filter(Boolean),
      ...(() => { const l = blocks.filter((b) => !BLOCK_GROUPS.some((g) => g[0] === (b.group || "mine"))); return l.map((b) => h("option", { value: b.id, text: blockName(b) })); })());
    const linkB = h("button", { class: "btn sm", type: "button", html: IC.link + "Linked", title: "Shows the saved block; edit it once under Blocks and every place changes", disabled: true, onclick: () => { const b = blockById(D, s.value); if (b) { onAdd(placement(b.id)); s.value = ""; sync(); toast("Saved block placed, linked. Edit it under Building blocks → Saved blocks."); } } });
    const copyB = h("button", { class: "btn sm", type: "button", html: IC.copy + "Copy", title: "Adds a copy to edit here only", disabled: true, onclick: () => { const b = blockById(D, s.value); if (b) { onAdd(copyOf(b)); s.value = ""; sync(); toast("A copy of the block was added. Edit it here."); } } });
    const sync = () => { linkB.disabled = copyB.disabled = !s.value; };
    s.addEventListener("change", sync);
    wrap.append(h("span", { class: "blk-saved" }, s, linkB, copyB));
  }
  return wrap;
}
/** Title of a placement in the section list. */
export const placementTitle = (s) => secTitle(s);
/** The body of a linked block on a page: which block, edit it, or turn this place into its own copy. */
export function placementBody(s, list, redraw) {
  const D = Store.draft, b = blockById(D, s.blockId), car = b ? !!b.carousel : savedPanel(s.blockId) === "carouselLib";
  const word = car ? "carousel" : "block", place = car ? "Building blocks → My carousels" : "Building blocks → Saved blocks";
  const all = savedParts(D).filter((x) => !!x.carousel === car);
  const pick = h("select", { "aria-label": car ? "Carousel" : "Saved block" }, h("option", { value: "", text: car ? "Choose a carousel" : "Choose a saved block" }), ...all.map((x) => { const o = h("option", { value: x.id, text: blockName(x) }); if (x.id === s.blockId) o.selected = true; return o; }));
  pick.addEventListener("change", () => { s.blockId = pick.value; touch(); redraw(); });
  const n = b ? blockUses(D, b.id).length : 0, tab = savedPanel(s.blockId);
  return h("div", { class: "blk-ph" },
    h("p", { class: "adm-intro", style: "margin:0", text: b ? "This is a linked " + word + ". Its words, pictures and look are edited in one place, under " + place + (n > 1 ? ", and the change shows on all " + n + " places that use it." : ".") : "The " + word + " this pointed to was deleted. Pick another, or remove this section." }),
    h("div", { class: "field wide" }, h("label", { text: car ? "Carousel" : "Saved block" }), pick),
    b ? h("div", { class: "blk-place" },
      h("button", { class: "btn sm primary", type: "button", html: IC.edit + "Edit the " + word, onclick: () => { Admin.sel[tab] = b.id; openPanel(tab); } }),
      h("button", { class: "btn sm", type: "button", html: IC.copy + "Unlink: make it a copy here", title: "This page gets its own copy to edit; the saved one stays as it is", onclick: (e) => confirmInline(e.currentTarget, "Make this place its own copy? Later edits to the saved " + word + " won't show here.", () => { const i = list.indexOf(s); if (i >= 0) list[i] = copyOf(b, s); touch(); redraw(); toast("This place now has its own copy."); }, "Make a copy") })) : null,
    h("p", { class: "hint", style: "margin:0", text: "This place keeps its own Shown / Hidden switch and label (Name, link and category)." }),
    fieldsFor(s, [["anchor", "text", "Label here (optional; empty uses the " + word + "'s)"]]));
}
/** "Save as block" for a section on a page: keeps the section, or swaps it for the linked block. */
export function saveAsBlockBar(s, list, redraw) {
  if (!canBeBlock(s)) return null;
  const D = Store.draft;
  const save = (link) => { const b = addBlock(D, { section: s, name: secTitle(s) }); if (!b) return;
    if (link) { const i = list.indexOf(s); if (i >= 0) { const pl = placement(b.id); pl.id = s.id; if (s.anchor) pl.anchor = s.anchor; if (s.hidden) pl.hidden = true; list[i] = pl; } }
    touch(); redraw(); toast(link ? "Saved as the block “" + blockName(b) + "”. This place now shows it linked." : "Saved as the block “" + blockName(b) + "”. Find it under Building blocks → Saved blocks."); };
  return h("div", { class: "blk-save" }, h("span", { class: "hint", text: "Reuse this section on other pages:" }),
    h("button", { class: "btn sm", type: "button", html: IC.blocks + "Save as block", title: "Keeps this section here as it is, and saves a copy as a block", onclick: () => save(false) }),
    h("button", { class: "btn sm", type: "button", html: IC.link + "Save and link here", title: "Saves it as a block and links this place to it, so edits under Blocks show here too", onclick: () => save(true) }));
}
