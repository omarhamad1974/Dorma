/* ================= LIBRARY › CATEGORIES EDITOR =================
   Add, rename (English and Arabic), reorder, hide and remove Library categories in the studio, with no GitHub step.
   The rules (ids never change, removals move everything first and can be undone) live in libcats.js. */
import { h, plain, categoryLabel } from './core';
import { Store } from './store';
import { F, IC, toast, touch, confirmInline, LIB, PICK, NEWCAT, openPanel, Admin } from './admin';
import { uid } from './core';
import { pageFromCategory, modalFromCategory, carouselFromCategory } from './servicesfill';
import { askConfirm } from './confirmdlg';
import { catUse, addCategory, setCategoryHidden, removeCategory, setCategoryParent, setCategoryKind, canSetParent, childCategories, shownCategories, catDepth, isServiceCat, orderSiblings, levelMark, catChain } from './libcats';
import { armedSortable } from './dragarm.js';
import { offCount } from './serviceoff';
import { lineCount } from './sentencebank';

let lastRemoval = null; // { label, undo } for the Undo button

const n = (k, one, many) => k ? k + " " + (k === 1 ? one : many) : "";
const useText = u => [n(u.media, "item", "items"), n(u.posts, "post", "posts"), n(u.products, "product", "products"), n(u.pages, "page", "pages"),
  n(u.subs, "sub-category", "sub-categories"), n(u.other, "other setting", "other settings")].filter(Boolean).join(" · ") || "Empty";

/** The editor. onChange redraws whatever shows categories (the Library strip, filters and grid). */
const OPEN_DET = new Set(); // categories whose details box is open (kept while the list redraws)
function categoryEditor(onChange = () => {}, { full = false } = {}) {
  const D = Store.draft, box = h("div", { class: "cat-ed" }), list = h("div", { class: "cat-ed-list", role: "list" }), top = h("div", { class: "cat-ed-top" });
  const changed = () => { touch(); draw(); onChange(); };
  const draw = () => {
    top.textContent = ""; list.textContent = "";
    if (lastRemoval) top.append(h("button", { class: "btn sm", type: "button", text: "Undo remove " + lastRemoval.label, onclick: () => {
      lastRemoval.undo(); const l = lastRemoval.label; lastRemoval = null; changed(); toast("Put back " + l + ", with everything that was in it."); } }));
    const rows = shownCategories(D, "", { all: true }); // the tree: each category right under its parent
    rows.forEach((c) => {
      const u = catUse(D, c.id), depth = catDepth(D, c.id), sis = rows.filter(x => (x.parent || "") === (c.parent || "") && catDepth(D, x.id) === depth), si = sis.indexOf(c);
      const moveBy = d => { const o = sis.map(x => x.id), j = si + d; if (j < 0 || j >= o.length) return; o.splice(si, 1); o.splice(j, 0, c.id); if (orderSiblings(D, o)) changed(); };
      const name = F(c, "label", "text", "Name", { noAi: true }, () => onChange()); name.classList.add("cat-ed-name");
      const row = h("div", { class: "cat-ed-row" + (c.hidden ? " is-hidden" : "") + (depth ? " is-sub lv" + depth : "") + (isServiceCat(D, c.id) ? " is-service" : ""), role: "listitem", "data-id": c.id });
      const up = h("button", { class: "btn sm icon", type: "button", title: "Move up", "aria-label": "Move " + plain(c.label) + " up", disabled: si === 0, html: IC.up,
        onclick: () => moveBy(-1) });
      const dn = h("button", { class: "btn sm icon", type: "button", title: "Move down", "aria-label": "Move " + plain(c.label) + " down", disabled: si === sis.length - 1,
        html: IC.up, style: "transform:rotate(180deg)", onclick: () => moveBy(1) });
      const hide = h("button", { class: "btn sm", type: "button", "aria-pressed": String(!!c.hidden),
        title: c.hidden ? "Hidden from the studio's category lists and pickers. Its items still show on the site." : "Hide it from the studio's category lists and pickers. Its items stay on the site.",
        html: (c.hidden ? IC.eyeOff : IC.eye) + "<span>" + (c.hidden ? "Not in pickers" : "In pickers") + "</span>",
        onclick: () => { setCategoryHidden(D, c.id, !c.hidden); if (c.hidden && LIB.cat === c.id) LIB.cat = ""; changed(); } });
      /* services only: take it (and every service under it) off the site for now, everywhere it shows */
      const svc = isServiceCat(D, c.id), offUp = svc && !c.off && catChain(D, c.id).slice(1).some(x => x.off);
      const off = !svc ? null : h("button", { class: "btn sm" + (c.off || offUp ? " is-off" : ""), type: "button", "aria-pressed": String(!!c.off), disabled: offUp,
        title: offUp ? "A service above it is hidden for now, so this one is too." : c.off ? "Hidden from the site for now, with every service under it: its page, its pop-up and every link, card or button to them. Press to put it back." : "Take it off the site for now, with every service under it: its page, its pop-up and every link, card or button to them disappear until you put it back.",
        text: c.off || offUp ? "Hidden for now" : "On the site",
        onclick: () => { if (c.off) delete c.off; else c.off = true; changed();
          if (c.off) { const k = offCount(D, c.id); toast(plain(c.label) + " is hidden for now: " + k.services + (k.services === 1 ? " service, " : " services, ") + k.pages + (k.pages === 1 ? " page and " : " pages and ") + k.modals + (k.modals === 1 ? " pop-up" : " pop-ups") + " leave the site after Publish."); }
          else toast(plain(c.label) + " is back on the site after Publish."); } });
      const fixed = c.id === "unclassified"; // the default home of uploads: rename it, but it can't be removed
      const rm = fixed ? h("span", { class: "cat-ed-fixed", title: "New pictures and videos go here when no other category is chosen, so it can't be removed. You can rename it.", text: "Default for uploads" })
        : h("button", { class: "btn sm danger", type: "button", text: "Remove", onclick: e => removeFlow(e.currentTarget, row, c, u) });
      row.append(h("span", { class: "handle", html: IC.grip, title: "Drag to reorder", "aria-hidden": "true" }), name,
        h("span", { class: "cat-ed-meta" }, h("code", { title: "Its id and GitHub folder (public/library/" + c.id + "). It never changes, so pictures already on the site keep working.", text: c.id }), h("span", { text: useText(u) })),
        h("span", { class: "cat-ed-btns" }, up, dn, off, hide, rm));
      /* Pages and content → Categories: which main category it sits under, and the page about it (pages without a category of
         their own follow the category that names them, so their Auto pictures come from it) */
      if (full) {
        /* where it sits: any category it fits under (services have three levels, other categories two); its branch moves with it */
        const par = h("select", { "aria-label": "Where " + plain(c.label) + " sits" }, h("option", { value: "", text: "Main category" }));
        rows.filter(x => x.id !== c.id && (x.id === c.parent || canSetParent(D, c.id, x.id))).forEach(x => par.append(h("option", { value: x.id, text: "\u00a0\u00a0".repeat(catDepth(D, x.id)) + "Under " + plain(x.label), selected: c.parent === x.id })));
        const kids = childCategories(D, c.id).length;
        par.title = kids ? "Its sub-categories move with it." : "";
        par.addEventListener("change", () => { if (setCategoryParent(D, c.id, par.value)) changed(); else { par.value = c.parent || ""; toast("That would make it too deep: services have three levels, other categories two."); } });
        /* a main category starts the services tree (three levels) or is another category (two levels) */
        const kind = depth ? null : h("select", { "aria-label": "Kind of " + plain(c.label), title: "Service: part of the services tree (company › service group › service). Other: pictures and topics for the website and other uses." },
          h("option", { value: "service", text: "Service", selected: c.kind === "service" }), h("option", { value: "", text: "Other", selected: c.kind !== "service" }));
        if (kind) kind.addEventListener("change", () => { if (setCategoryKind(D, c.id, kind.value)) changed(); else { kind.value = c.kind === "service" ? "service" : ""; toast("It has three levels under it, so it stays a Service. Move the lowest level up first."); } });
        const pg = h("select", { "aria-label": "Service page of " + plain(c.label) }, h("option", { value: "", text: "No page about it" }));
        (D.pages || []).forEach(p => pg.append(h("option", { value: p.id, text: "Page: " + (plain(p.title) || p.id), selected: c.page === p.id })));
        pg.addEventListener("change", () => { if (pg.value) c.page = pg.value; else delete c.page; touch(); onChange(); });
        row.append(h("span", { class: "cat-ed-more" }, kind ? h("label", { text: "Kind" }) : null, kind, h("label", { text: "Sits" }), par, h("label", { text: "Its page" }), pg));
        /* services: the short line and cover its cards show (Services sections that follow the tree), and a page made from it */
        {
          const nLines = lineCount(c);
          const det = h("details", { class: "cat-ed-det" }, h("summary", { text: (svc ? "Short line, cover, sentences, and make a page, pop-up or carousel" : "Sentence bank") + (nLines ? " · " + nLines + (nLines === 1 ? " sentence" : " sentences") : "") }));
          det.open = OPEN_DET.has(c.id); det.addEventListener("toggle", () => { if (det.open) OPEN_DET.add(c.id); else OPEN_DET.delete(c.id); });
          /* the sentence bank: short sentences for carousels and videos (sentencebank.js) */
          const bank = F(c, "lines", "list", "Sentence bank: short sentences for carousels and videos", { itemName: "sentence", title: "text", hideable: true,
            hint: "A few short sentences about it, in English and Arabic. Carousels that follow the services tree and video templates take a different one per slide; any carousel slide can pick one. A service with none borrows its group's.",
            fields: [["text", "area", "Sentence", { wide: true }]], blank: () => ({ id: uid("ln"), text: "" }) }, () => onChange());
          const line = F(c, "text", "text", "Short line on its card (optional)", { wide: true }, () => onChange());
          const cover = F(c, "cover", "media", "Cover picture (empty: its newest picture)", { wide: true, allowNone: true, noAuto: true }, () => { if (!c.cover) delete c.cover; onChange(); });
          const make = h("button", { class: "btn sm", type: "button", html: IC.plus + "<span>Make a page from it</span>",
            title: "A new page with a banner, " + (childCategories(D, c.id).length ? "its services (they follow the tree), " : "") + "and a gallery of its work. Its pictures come from this category.",
            onclick: () => { const pgNew = pageFromCategory(D, c, uid); (D.pages = D.pages || []).push(pgNew); if (!c.page) c.page = pgNew.id; touch();
              toast("Made the page " + plain(pgNew.title) + (c.page === pgNew.id ? ", now its page" : "") + ". It's not in the menu yet."); Admin.sel = Admin.sel || {}; Admin.sel.pages = pgNew.id; openPanel("pages"); } });
          const makeMd = h("button", { class: "btn sm", type: "button", html: IC.plus + "<span>Make a pop-up from it</span>",
            title: "A new pop-up with its name, " + (childCategories(D, c.id).length ? "its services (they follow the tree), " : "") + "and its pictures. Open it from any button with Open modal.",
            onclick: () => { const md = modalFromCategory(D, c, uid); (D.modals = D.modals || []).push(md); touch();
              toast("Made the pop-up " + plain(md.title) + ". Open it from any button: action Open modal."); Admin.sel = Admin.sel || {}; Admin.sel.modals = md.id; openPanel("modals"); } });
          const makeCar = h("button", { class: "btn sm", type: "button", html: IC.plus + "<span>Make a carousel from it</span>",
            title: "A carousel with one slide per service under it (picture, name, short line, a button to it). It follows the tree. It goes at the top of its page; with no page, a new page is made for it.",
            onclick: () => { const car = carouselFromCategory(D, c, uid); let pgT = (D.pages || []).find(p => p.id === c.page), made = false;
              if (!pgT) { pgT = pageFromCategory(D, c, uid); pgT.sections = pgT.sections.filter(x => x.type !== "pageBanner"); (D.pages = D.pages || []).push(pgT); c.page = pgT.id; made = true; }
              const ban = pgT.sections.findIndex(x => x.type === "pageBanner"); if (ban === 0) pgT.sections[0].hidden = true;
              pgT.sections.unshift(car); touch();
              toast("Made a carousel of " + plain(c.label) + " at the top of " + (made ? "a new page, " : "the page ") + plain(pgT.title) + (ban === 0 ? " (its banner is hidden, not deleted)." : "."));
              Admin.sel = Admin.sel || {}; Admin.sel.carousels = car.id; openPanel("carousels"); } });
          if (svc) det.append(line, cover); det.append(bank); if (svc) det.append(h("div", { class: "cat-ed-make" }, make, makeMd, makeCar, h("span", { class: "hint", text: c.page ? "It already has a page; a new one doesn't replace it." : "The new page becomes its page." })));
          row.append(det);
        }
      }
      list.append(row);
    });
    const nm = h("input", { type: "text", placeholder: "New category name", "aria-label": "New category name" });
    const add = () => { const id = addCategory(D, nm.value); if (!id) { toast(nm.value.trim() ? "There's already a category with that name." : "Type a name first."); nm.focus(); return; }
      NEWCAT.id = id; changed(); toast("Added " + categoryLabel(D, id) + ". It's ready for uploads, links and moves now."); };
    nm.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); add(); } });
    list.append(h("div", { class: "cat-ed-add" }, nm, h("button", { class: "btn sm primary", type: "button", html: IC.plus + "Add category", onclick: add })));
  };
  /* Remove: an empty category goes after a confirm; one in use first moves its items, posts and settings to another. */
  const removeFlow = (btn, row, c, u) => {
    const done = (r, to) => { lastRemoval = { label: plain(c.label), undo: r.undo };
      if (NEWCAT.id === c.id) NEWCAT.id = to || ""; if (LIB.cat === c.id) LIB.cat = ""; if (PICK.cat === c.id) PICK.cat = to || "";
      changed(); toast(to ? "Moved " + r.moved + " to " + categoryLabel(D, to) + " and removed " + plain(c.label) + ". Undo is at the top." : "Removed " + plain(c.label) + ". Undo is at the top."); };
    if (!u.total) { confirmInline(row, "Remove the empty category " + plain(c.label) + "?", () => done(removeCategory(D, c.id), "")); return; }
    const others = shownCategories(D, "", { all: true }).filter(x => x !== c).sort((a, b) => (a.id === "unclassified" ? -1 : 0) - (b.id === "unclassified" ? -1 : 0) || (a.hidden ? 1 : 0) - (b.hidden ? 1 : 0)); // Unclassified first, then shown ones
    if (!others.length) { toast("Add another category first, so its items have somewhere to go."); return; }
    const to = h("select", { "aria-label": "Move them to" }); others.forEach(x => to.append(h("option", { value: x.id, text: levelMark(D, x) + plain(x.label) + (x.hidden ? " (hidden)" : "") })));
    askConfirm({ msg: "Remove the category " + plain(c.label) + "?\nIt is still used. Move its " + useText(u).replace(/ · /g, ", ") + " to:", extra: to, yesLabel: "Move and remove",
      yes: () => { const r = removeCategory(D, c.id, to.value); if (!r.ok) { toast("Pick where they go."); return false; } done(r, to.value); } });
  };
  draw();
  armedSortable(list, { handle: ".handle", draggable: ".cat-ed-row", animation: 180, ghostClass: "sortable-ghost",
    /* dragging reorders a category among its sisters (same parent); to put it under another one, use Sits */
    onEnd(e) { if (e.oldDraggableIndex === e.newDraggableIndex) return; const id = e.item && e.item.dataset.id, c = D.categories.find(x => x && x.id === id);
      if (!c) { draw(); return; }
      const order = [...list.querySelectorAll(".cat-ed-row")].map(r => r.dataset.id).filter(x => { const k = D.categories.find(y => y && y.id === x); return k && (k.parent || "") === (c.parent || ""); });
      if (orderSiblings(D, order)) changed(); else draw(); } });
  if (!full) box.append(h("p", { class: "hint", text: "Where each category sits (services have three levels: company › service group › service), its kind and its page are set under Pages and content → Categories." }));
  box.append(h("p", { class: "adm-intro", text: "Rename, reorder, hide or remove categories here, with Arabic when the site has it. Renaming changes only the name people see: the grey id stays the same, so every picture already on the site keeps working. Hidden categories leave the studio's lists and pickers but their items stay on the site. Removing one moves what's in it to another category first, and Undo puts it back until you reload the studio. A new category works straight away for uploads, links and moves; a GitHub folder is only needed if you add files on GitHub." }), top, list);
  return box;
}

export { categoryEditor };
