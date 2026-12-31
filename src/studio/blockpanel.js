/* ================= STUDIO › BLOCKS =================
   Saved sections: reusable parts of the site.
   - Start a block from a template (photo grid with filters, cards, image and text, questions, team, logo wall, steps…),
     or save any section of a page as a block ("Save to use later" on the section).
   - Edit a block here once. Every page or modal that shows it linked changes with it.
   - Place it on any page or modal: linked (edited here) or as a copy (edited on that page only).
   Pages → Sections also gets "＋ From a template" and "＋ Saved section" next to "Add section" (blockTools below).
   The model (templates, placements, expandBlocks) is in blocks.js; the site drawing is in blocksite.js. */
import { smartBox } from './smartpanel';
import { asTemplate } from './followservice';
import { serviceTop } from './followui';
import { askName } from './askname';
import { newerMark } from './newerui';
import { trySaved } from './testpagebar';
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
const blockName = (b) => P(b && b.name) || "Untitled saved section";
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

/** A new saved section from a template, once it has a real name. */
export function newSaved(tid) {
  const D = Store.draft, t = shownTemplates().find((x) => x.id === tid);
  askName({ what: "saved section", suggest: t ? String(t.label).replace(/\s*\(.*$/, "") : "", taken: (D.blocks || []).map((b) => b && b.name), yes: (name) => { const b = addBlock(D, { template: tid, name }); if (!b) return;
    Admin.sel.blockLib = b.id; touch(); openPanel("blockLib"); toast("“" + blockName(b) + "” made. Change its words and pictures, then place it on a page."); } });
}

/* ---------- the Blocks tab ---------- */
export function panelBlocks(body) {
  const D = Store.draft; D.blocks = Array.isArray(D.blocks) ? D.blocks : [];
  body.append(h("p", { class: "adm-intro", text: "A saved section is a section you make once and use on any page: a photo grid, a row of cards, a picture with text, questions and answers, a team, a logo wall and more. Start from a template, change the words and pictures, then place it on any page or pop-up. Placed linked, it changes everywhere when you edit it here. Placed as a copy, each page keeps its own." }));
  const start = card(h("span", { class: "grow" }, "Make a new saved section from a template"),
    h("p", { class: "adm-intro", style: "margin:0", text: "Each template comes with sample words to replace, and a sensible look you can change. Tip: on a page, you can also keep any section (open it → Save to use later)." }),
    h("div", { class: "blk-start" }, templatePicker({ label: "＋ New saved section from a template…", onPick: (tid) => newSaved(tid) })));
  body.append(start);
  if (!D.blocks.length) { body.append(h("p", { class: "adm-intro", text: "No saved sections yet. Pick a template above to make the first one." })); return; }
  masterDetail(body, { items: () => D.blocks, selKey: "blockLib", blank: true, label: (b) => blockName(b), kind: (b) => groupName(b.group) + " · " + ((SECTION_TYPES[b.section && b.section.type] || {}).label || "") + " · " + usesText(D, b),
    detail: (b, redrawList) => blockDetail(D, b, redrawList) });
}
function blockDetail(D, b, redrawList) {
  const s = b.section, T = SECTION_TYPES[s.type];
  if (Admin.autoLive) setTimeout(() => { if (Admin.panel === "blockLib" && Admin.sel.blockLib === b.id) Admin.autoLive(true); });
  if (!T) return [h("p", { class: "adm-intro", text: "This saved section's type isn't known to this studio version." })];
  const uses = h("div", { class: "blk-uses" });
  const drawUses = () => { uses.textContent = ""; const u = blockUses(D, b.id);
    if (!u.length) uses.append(h("p", { class: "hint", style: "margin:0", text: "Not on any page or pop-up yet. Place it below." }));
    u.forEach((x) => uses.append(h("div", { class: "blk-use" }, h("span", { class: "k", text: x.kind === "page" ? "Page" : x.kind === "saved" ? "Saved section" : "Pop-up" }), h("b", { text: x.title }), x.inside ? h("span", { text: " · in a Free layout" }) : null, x.hidden ? h("span", { class: "warn", text: " · hidden there" }) : null,
      h("button", { class: "btn sm", type: "button", text: "Open", onclick: () => { if (x.kind === "saved") { Admin.sel.blockLib = x.id; openPanel("blockLib"); return; } Admin.sel[x.kind === "page" ? "pages" : "modals"] = x.id; Admin.openSec = x.section; openPanel(x.kind === "page" ? "pages" : "modals"); } })))); };
  drawUses();
  /* place it on a page or a modal */
  const where = h("select", { "aria-label": "Page or pop-up" });
  D.pages.forEach((p) => where.append(h("option", { value: "page:" + p.id, text: "Page · " + (P(p.title) || p.id) })));
  D.modals.forEach((m) => where.append(h("option", { value: "modal:" + m.id, text: "Pop-up · " + (m.name || P(m.title) || m.id) })));
  const placeIt = (linked) => { const [k, id] = where.value.split(":"); const host = k === "page" ? D.pages.find((p) => p.id === id) : D.modals.find((m) => m.id === id); if (!host) return;
    host.sections = Array.isArray(host.sections) ? host.sections : []; host.sections.push(linked ? placement(b.id) : asTemplate(copyOf(b))); touch(); drawUses(); redrawList();
    toast(linked ? "Placed at the end of " + (P(host.title) || host.name || id) + ", linked. Drag it into place under Pages." : "A copy was added at the end of " + (P(host.title) || host.name || id) + "."); };
  const place = h("div", { class: "blk-place" }, where,
    h("button", { class: "btn sm primary", type: "button", html: IC.link + "Place linked", title: "The page shows this saved section; edits here change it there too", onclick: () => placeIt(true) }),
    h("button", { class: "btn sm", type: "button", html: IC.copy + "Place a copy", title: "The page gets its own copy to edit on its own", onclick: () => placeIt(false) }));
  const groups = BLOCK_GROUPS.map(([v, l]) => [v, l]);
  return [
    card(h("span", { class: "grow" }, "Saved section"), fieldsFor(b, [["name", "text", "Name in the studio", { rename: true }], ["group", "select", "Group", { options: groups, preview: false }], ["note", "text", "Note for the team (optional)", { wide: true }]], () => redrawList())),
    card("Preview", h("div", { class: "blk-place" }, h("p", { class: "hint", style: "margin:0;flex:1 1 260px", text: "The preview opens by itself and shows this saved section on its own, exactly as visitors will see it, while you edit. No page is needed. Switch it to phone width to check phones." }),
      h("button", { class: "btn sm primary", type: "button", html: IC.pv + "Show the preview", onclick: () => Admin.autoLive && Admin.autoLive(true, true) }),
      h("button", { class: "btn sm", type: "button", html: IC.eye + "Try it full screen", title: "Shows it on the Test page, which only you see. On your phone it fills the screen.", onclick: () => trySaved(b.id) }), newerMark({ sec: s, saved: b.id, at: b.id }, null, () => openPanel("blockLib")))),
    card("Used on", uses, h("p", { class: "hint", style: "margin:6px 0 0", text: "Place it on another page or a pop-up:" }), place),
    card(h("span", { class: "grow" }, "Content and look · " + T.label),
      h("div", { class: "sec-body" }, serviceTop(s), ...withBackground(s, (ex) => [fieldsFor(s, T.fields.filter((f) => f[1] !== "timing")), ex({ smart: smartBox(s, { open: true }), deco: decoParts(s, { G: D.motion.deco }), timing: T.fields.filter((f) => f[1] === "timing") })]))),
    h("div", { class: "blk-danger" },
      h("button", { class: "btn sm", type: "button", html: IC.copy + "Duplicate", onclick: () => { const c = duplicateBlock(D, b.id); if (!c) return; Admin.sel.blockLib = c.id; touch(); openPanel("blockLib"); toast("Duplicated. The copy isn't placed anywhere yet."); } }),
      h("button", { class: "btn danger sm", type: "button", text: "Delete", onclick: (e) => confirmInline(e.currentTarget, "Delete this saved section? Pages that show it keep a copy of it, so nothing disappears.", () => { const n = deleteBlock(D, b.id); if (n < 0) { toast("It is inside a Free layout (see Used on). Take it out of there first, then delete it here."); return; } touch(); openPanel("blockLib"); toast(n ? "Saved section deleted. " + n + (n === 1 ? " place keeps" : " places keep") + " a copy." : "Saved section deleted."); }) }))
  ];
}

/* ---------- on Pages and modals ---------- */
/** "＋ From a template" and "＋ Saved section" next to Add section. onAdd(section) puts it on the list. */
export function blockTools(list, onAdd) {
  const D = Store.draft, wrap = h("div", { class: "blk-tools" });
  wrap.append(templatePicker({ onPick: (tid) => { const s = sectionFromTemplate(tid); if (s) { onAdd(s); toast("Added from a template. Change its words and pictures; Save to use later to reuse it elsewhere."); } } }));
  const blocks = (D.blocks || []).filter((b) => b && b.section);
  if (blocks.length) {
    const s = h("select", { "aria-label": "Saved section" }, h("option", { value: "", text: "＋ Saved section…" }), ...BLOCK_GROUPS.map(([g, gl]) => { const l = blocks.filter((b) => (b.group || "mine") === g); return l.length ? h("optgroup", { label: gl }, ...l.map((b) => h("option", { value: b.id, text: blockName(b) }))) : null; }).filter(Boolean),
      ...(() => { const l = blocks.filter((b) => !BLOCK_GROUPS.some((g) => g[0] === (b.group || "mine"))); return l.map((b) => h("option", { value: b.id, text: blockName(b) })); })());
    const linkB = h("button", { class: "btn sm", type: "button", html: IC.link + "Linked", title: "Shows the saved section; edit it once under Saved sections and every place changes", disabled: true, onclick: () => { const b = blockById(D, s.value); if (b) { onAdd(placement(b.id)); s.value = ""; sync(); toast("Saved section placed, linked. Edit it under Saved sections."); } } });
    const copyB = h("button", { class: "btn sm", type: "button", html: IC.copy + "Copy", title: "Adds a copy to edit here only", disabled: true, onclick: () => { const b = blockById(D, s.value); if (b) { onAdd(asTemplate(copyOf(b))); s.value = ""; sync(); toast("A copy was added. Edit it here."); } } });
    const sync = () => { linkB.disabled = copyB.disabled = !s.value; };
    s.addEventListener("change", sync);
    wrap.append(h("span", { class: "blk-saved" }, s, linkB, copyB));
  }
  return wrap;
}
/** Title of a placement in the section list. */
export const placementTitle = (s) => secTitle(s);
/** The body of a linked saved section on a page: which block, edit it, or turn this place into its own copy. */
export function placementBody(s, list, redraw) {
  const D = Store.draft, b = blockById(D, s.blockId), car = b ? !!b.carousel : savedPanel(s.blockId) === "carouselLib";
  const word = car ? "carousel" : "saved section", place = car ? "My carousels" : "Saved sections";
  const all = savedParts(D).filter((x) => !!x.carousel === car);
  const pick = h("select", { "aria-label": car ? "Carousel" : "Saved section" }, h("option", { value: "", text: car ? "Choose a carousel" : "Choose a saved section" }), ...all.map((x) => { const o = h("option", { value: x.id, text: blockName(x) }); if (x.id === s.blockId) o.selected = true; return o; }));
  pick.addEventListener("change", () => { s.blockId = pick.value; touch(); redraw(); });
  const n = b ? blockUses(D, b.id).length : 0, tab = savedPanel(s.blockId);
  return h("div", { class: "blk-ph" },
    h("p", { class: "adm-intro", style: "margin:0", text: b ? "This is a linked " + word + ". Its words, pictures and look are edited in one place, under " + place + (n > 1 ? ", and the change shows on all " + n + " places that use it." : ".") : "The " + word + " this pointed to was deleted. Pick another, or remove this section." }),
    h("div", { class: "field wide" }, h("label", { text: car ? "Carousel" : "Saved section" }), pick),
    b ? h("div", { class: "blk-place" },
      h("button", { class: "btn sm primary", type: "button", html: IC.edit + "Edit the " + word, onclick: () => { Admin.sel[tab] = b.id; openPanel(tab); } }),
      h("button", { class: "btn sm", type: "button", html: IC.copy + "Unlink: make it a copy here", title: "This page gets its own copy to edit; the saved one stays as it is", onclick: (e) => confirmInline(e.currentTarget, "Make this place its own copy? Later edits to the " + word + " won't show here.", () => { const i = list.indexOf(s); if (i >= 0) list[i] = copyOf(b, s); touch(); redraw(); toast("This place now has its own copy."); }, "Make a copy") })) : null,
    h("p", { class: "hint", style: "margin:0", text: "This place keeps its own Shown / Hidden switch and label (Name, link and category)." }),
    fieldsFor(s, [["anchor", "text", "Label here (optional; empty uses the " + word + "'s)"]]));
}
/** "Save to use later" for a section on a page: keeps the section, or swaps it for the linked saved section. */
export function saveAsBlockBar(s, list, redraw) {
  if (!canBeBlock(s)) return null;
  const D = Store.draft;
  const save = (link) => askName({ what: "saved section", suggest: P(s.name) || P(secTitle(s)), taken: (D.blocks || []).map((b) => b && b.name), yesLabel: "Save it", yes: (name) => { const b = addBlock(D, { section: s, name }); if (!b) return;
    if (link) { const i = list.indexOf(s); if (i >= 0) { const pl = placement(b.id); pl.id = s.id; if (s.anchor) pl.anchor = s.anchor; if (s.hidden) pl.hidden = true; list[i] = pl; } }
    touch(); redraw(); toast(link ? "Saved as “" + blockName(b) + "”. This place now shows it linked." : "Saved as “" + blockName(b) + "”. Find it under Saved sections."); } });
  return h("div", { class: "blk-save" }, h("span", { class: "hint", text: "Reuse this section on other pages:" }),
    h("button", { class: "btn sm", type: "button", html: IC.blocks + "Save to use later", title: "Keeps this section here as it is, and saves a copy to use on other pages", onclick: () => save(false) }),
    h("button", { class: "btn sm", type: "button", html: IC.link + "Save and link here", title: "Saves it and links this place to it, so edits under Saved sections show here too", onclick: () => save(true) }));
}
