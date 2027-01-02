/* ================= LIBRARY › CATEGORIES EDITOR =================
   Add, rename (English and Arabic), reorder, hide and remove Library categories in the studio, with no GitHub step.
   The rules (ids never change, removals move everything first and can be undone) live in libcats.js. */
import { openAround } from './reveal';
import { phone } from './shortphone';
import { h, plain, categoryLabel } from './core';
import { Store } from './store';
import { F, IC, toast, touch, confirmInline, LIB, PICK, NEWCAT, openPanel, Admin } from './admin';
import { uid } from './core';
import { isSystem } from './dormax'; // Dorma X has no pages or pop-ups: what is about them isn't asked there
import { makeFromCategory, MAKE_WHAT, OPENS, SERVICE_OPENS, LEVELS, CARD_PICS, serviceChoices } from './servicesfill';
import { OPT } from './data';
import { iconSvg, sanitizeSvg } from './core';
import './servicespanel.css';
import { askConfirm } from './confirmdlg';
import { catUse, addCategory, setCategoryHidden, removeCategory, setCategoryParent, setCategoryKind, canSetParent, childCategories, shownCategories, catDepth, isServiceCat, orderSiblings, levelMark, catChain, catFamily } from './libcats';
import { armedSortable } from './dragarm.js';
import { offCount } from './serviceoff';
import { lineCount } from './sentencebank';
import { voiceOf } from './servicesource';
import { giveServiceIcons, planServiceIcons, packIcon } from './iconpack';
import { refEditor } from './svcrefsui';
import { POP_CTA_CHOICES } from './popcta';
import { SVC_BUTTONS, svcButton, tidySvcButton } from './svcbuttons';
import { tidyGuide } from "./svcguide";
import { POP_KINDS, popBlank, popKindNote, tidyPop } from "./tablemodel";
import { treeHelp } from "./servicesfill";
import { hasRef } from './svcrefs';
import { systemPart, usersLine } from './fromsystempanel';
import { foldableIds, hiddenByFold, belowCount, foldToLevel, serviceOutline, outlineCounts, outlineText, outlineMatch, levelName } from './servicefold';

let lastRemoval = null; // { label, undo } for the Undo button
let lastIcons = null; // { n, undo } after "Give each service an icon"

const n = (k, one, many) => k ? k + " " + (k === 1 ? one : many) : "";
const useText = u => [n(u.media, "item", "items"), n(u.posts, "post", "posts"), n(u.products, "product", "products"), n(u.pages, "page", "pages"),
  n(u.subs, "sub-category", "sub-categories"), n(u.other, "other setting", "other settings")].filter(Boolean).join(" · ") || "Empty";

/** The editor. onChange redraws whatever shows categories (the Library strip, filters and grid). */
const OPEN_DET = new Set(); // categories whose details box is open (kept while the list redraws)
/* folded companies, service groups and main folders: the editor's own view, kept in this browser per site */
const foldKey = () => "dorma.catFold." + (Store.siteId || "dorma");
const readJ = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } };
const writeJ = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked */ } };
const localStorageEmpty = (k) => { try { return localStorage.getItem(k) == null; } catch { return false; } };
let FOLD = null, FOLD_SITE = null;
const folded = () => { if (!FOLD || FOLD_SITE !== foldKey()) { FOLD_SITE = foldKey(); FOLD = new Set(readJ(FOLD_SITE, [])); } return FOLD; };
/* The rows open for editing on a phone, where a closed row is one line: icon, name, Edit (shortphone.css) */
const OPEN_ROWS = new Set();
/* The parts of an open service: all open on a computer, on a phone only its look, until one is tapped */
const PARTS_SET = new Map();
function part(id, key, title, ...kids) {
  const k = id + "|" + key, d = h("details", { class: "cat-ed-part" }, h("summary", { text: title }), ...kids);
  d.open = PARTS_SET.has(k) ? PARTS_SET.get(k) : !phone() || key === "look";
  d.addEventListener("toggle", () => PARTS_SET.set(k, d.open));
  return d;
}
const textOf = (c) => [c.text, c.desc].some((t) => (t && typeof t === "object" ? [t.en, t.ar] : [t]).some((x) => String(x || "").trim())) || hasRef(c);
/* Its voice for videos: a sentence and a recording in each language (servicesource.js). Drawn when it is opened. */
function voicePart(c, onChange) {
  const words = () => { const v = voiceOf(c), l = ["en", "ar"].filter((k) => v.file[k]); return "Voice for videos" + (l.length ? " · " + l.map((k) => k.toUpperCase()).join(", ") : ""); };
  const d = part(c.id, "voice", words()), fill = () => { if (!d.open || d.childNodes.length > 1) return;
    import("./voicepanel").then(({ serviceVoiceBox }) => { if (d.childNodes.length < 2) d.append(serviceVoiceBox(c, { onChange: () => { d.firstChild.textContent = words(); onChange(); } })); }); };
  if (!PARTS_SET.has(c.id + "|voice")) d.open = false;
  d.addEventListener("toggle", fill); fill(); return d;
}
const saveFold = () => writeJ(foldKey(), [...folded()]);
/* "Two-tone icons for your services": every service with its icon now and the two-tone one that fits its name (iconpack.js,
   style "duo"). Nothing changes until Use the ticked ones is pressed; Undo then sits at the top of the list. */
function duoIconsBox(D, svcs, plan, apply, close) {
  const off = new Set(), byId = new Map(svcs.map((c) => [c.id, c]));
  const use = h("button", { class: "btn sm primary", type: "button", onclick: () => apply(plan.map((x) => x.id).filter((id) => !off.has(id))) });
  const say = () => { const n = plan.length - off.size; use.textContent = "Use the " + n + " ticked"; use.disabled = !n; };
  const list = h("div", { class: "duo-list" }, ...plan.map(({ id, icon }) => { const c = byId.get(id), p = packIcon(icon);
    const tick = h("input", { type: "checkbox", checked: true }); tick.addEventListener("change", () => { if (tick.checked) off.delete(id); else off.add(id); say(); });
    return h("label", { class: "duo-row", title: p.label }, tick, h("span", { class: "svc-sw", "aria-hidden": "true", html: c.icon ? iconSvg(D, c.icon) : "" }), h("span", { class: "duo-to", "aria-hidden": "true", text: "→" }),
      h("span", { class: "svc-sw duo-new", style: c.color ? "color:" + c.color : null, "aria-hidden": "true", html: sanitizeSvg(p.svg) }), h("span", { class: "duo-name", text: plain(c.label) })); }));
  say();
  return h("div", { class: "duo-box", role: "group", "aria-label": "Two-tone icons for your services" },
    h("p", { class: "hint", style: "margin:0", text: "Compare the icon now (left) with the matching two-tone one (right). Untick any you want to keep as they are. The change is in your draft until you Publish." }),
    list, h("div", { class: "pick-row" }, use, h("button", { class: "btn sm", type: "button", text: "Close", onclick: close })));
}
let duoOpen = false;
function categoryEditor(onChange = () => {}, { full = false, only = '' } = {}) {
  const D = Store.draft, box = h("div", { class: "cat-ed" }), list = h("div", { class: "cat-ed-list", role: "list" }), top = h("div", { class: "cat-ed-top" });
  const changed = () => { touch(); draw(); onChange(); };
  const draw = () => {
    top.textContent = ""; list.textContent = "";
    if (lastRemoval) top.append(h("button", { class: "btn sm", type: "button", text: "Undo remove " + lastRemoval.label, onclick: () => {
      lastRemoval.undo(); const l = lastRemoval.label; lastRemoval = null; changed(); toast("Put back " + l + ", with everything that was in it."); } }));
    const allRows = shownCategories(D, "", { all: true }); // the tree: each category right under its parent
    /* services: one press gives every service without an icon the built-in icon whose words fit its name (iconpack.js) */
    if (only === "service") {
      const svcs = allRows.filter((c) => isServiceCat(D, c.id)), n = planServiceIcons(svcs).length;
      if (n) top.append(h("button", { class: "btn sm", type: "button", html: IC.plus + "<span>Give " + n + (n === 1 ? " service" : " services") + " without an icon a suitable one</span>",
        title: "Picks a built-in icon from each name (English or Arabic). Change any of them after, under Icon, colour…", onclick: () => { lastIcons = giveServiceIcons(D, svcs); changed(); toast("Gave " + lastIcons.n + " services an icon. Undo is at the top."); } }));
      const duo = planServiceIcons(svcs, { all: true, style: "duo" });
      if (duo.length) top.append(h("button", { class: "btn sm", type: "button", "aria-expanded": String(duoOpen), text: "Two-tone icons for your services…", title: "See a matching two-tone icon next to each service's icon, then choose", onclick: () => { duoOpen = !duoOpen; draw(); } }));
      if (lastIcons) top.append(h("button", { class: "btn sm", type: "button", text: "Undo the " + lastIcons.n + " new icons", onclick: () => { lastIcons.undo(); lastIcons = null; changed(); toast("Put the icons back as they were."); } }));
      if (duo.length && duoOpen) top.append(duoIconsBox(D, svcs, duo, (ids) => { lastIcons = giveServiceIcons(D, svcs, { all: true, style: "duo", only: ids }); duoOpen = false; changed(); toast("Gave " + lastIcons.n + " services a two-tone icon. Undo is at the top."); }, () => { duoOpen = false; draw(); }));
    }
    /* Pages and content → Services and categories shows two lists: Services (the tree) and Library folders (everything else) */
    const rows = only ? allRows.filter((c) => (only === "service") === isServiceCat(D, c.id)) : allRows;
    /* fold and unfold: a company, service group or main folder hides everything under it */
    /* first visit on a phone: companies and service groups show, the services inside them are folded */
    if (phone() && localStorageEmpty(foldKey())) { const all = foldToLevel(D, allRows, 1), F0 = folded(); all.forEach((id) => F0.add(id)); saveFold(); }
    const FD = folded(), canFold = new Set(foldableIds(D, rows)), gone = hiddenByFold(D, rows, FD);
    if (canFold.size) {
      const setFold = (ids, msg) => { rows.forEach((c) => FD.delete(c.id)); ids.forEach((id) => FD.add(id)); saveFold(); draw(); if (msg) toast(msg); };
      const fb = h("span", { class: "cat-fold-all", role: "group", "aria-label": "Fold or unfold the list" },
        h("button", { class: "btn sm", type: "button", text: "Fold all", title: "Show only the main ones. Press the arrow on a row to open it.", onclick: () => setFold(foldToLevel(D, rows, 0)) }),
        only === "service" && [...canFold].some((id) => catDepth(D, id) > 0) ? h("button", { class: "btn sm", type: "button", text: "Show groups only", title: "Companies and service groups show; the services inside each group are folded.", onclick: () => setFold(foldToLevel(D, rows, 1)) }) : null,
        h("button", { class: "btn sm", type: "button", text: "Unfold all", onclick: () => setFold([]) }));
      top.append(fb);
    }
    rows.forEach((c) => {
      const u = catUse(D, c.id), depth = catDepth(D, c.id), sis = rows.filter(x => (x.parent || "") === (c.parent || "") && catDepth(D, x.id) === depth), si = sis.indexOf(c);
      const moveBy = d => { const o = sis.map(x => x.id), j = si + d; if (j < 0 || j >= o.length) return; o.splice(si, 1); o.splice(j, 0, c.id); if (orderSiblings(D, o)) changed(); };
      const name = F(c, "label", "text", "Name", { noAi: true }, () => { nameHead(); onChange(); }); name.classList.add("cat-ed-name");
      const row = h("div", { class: "cat-ed-row" + (c.hidden ? " is-hidden" : "") + (depth ? " is-sub lv" + depth : "") + (isServiceCat(D, c.id) ? " is-service" : ""), role: "listitem", "data-id": c.id });
      if (gone.has(c.id)) row.hidden = true;
      /* phones: the row as one line; Edit opens it and closes the one that was open */
      const headT = h("span", { class: "ch-t" }), headE = h("span", { class: "ch-e", "aria-hidden": "true" });
      const head = h("button", { type: "button", class: "cat-ed-head", onclick: () => { const was = OPEN_ROWS.has(c.id); OPEN_ROWS.clear(); if (!was) OPEN_ROWS.add(c.id); list.querySelectorAll(".cat-ed-row").forEach((r) => r._shut()); if (!was) row.scrollIntoView({ block: "start" }); } },
        c.icon ? h("span", { class: "svc-sw sm", "aria-hidden": "true", html: iconSvg(D, c.icon), style: c.color ? "color:" + c.color : null }) : null, headT, headE);
      const nameHead = () => { const ar = c.label && typeof c.label === "object" ? c.label.ar : ""; headT.textContent = ""; headT.append(h("b", { text: plain(c.label) || c.id }), ar ? h("small", { lang: "ar", dir: "rtl", text: ar }) : "", c.off ? h("small", { class: "ch-off", text: "Hidden for now" }) : c.hidden ? h("small", { text: "Not in pickers" }) : ""); };
      row._shut = () => { const open = OPEN_ROWS.has(c.id); row.classList.toggle("is-shut", !open); head.setAttribute("aria-expanded", String(open)); headE.textContent = open ? "Close" : "Edit"; };
      row._unshut = () => { OPEN_ROWS.add(c.id); row._shut(); };
      nameHead(); row._shut();
      const isFolded = canFold.has(c.id) && FD.has(c.id), below = canFold.has(c.id) ? belowCount(D, c.id) : 0;
      const fold = !canFold.has(c.id) ? h("span", { class: "cat-fold-sp", "aria-hidden": "true" }) : h("button", { class: "cat-fold" + (isFolded ? " is-folded" : ""), type: "button", "aria-expanded": String(!isFolded),
        title: (isFolded ? "Unfold: show the " : "Fold: hide the ") + below + " under " + plain(c.label), "aria-label": (isFolded ? "Unfold " : "Fold ") + plain(c.label),
        html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 10l4 4 4-4"/></svg>' + (isFolded ? "<span>" + below + "</span>" : ""),
        onclick: () => { if (FD.has(c.id)) FD.delete(c.id); else FD.add(c.id); saveFold(); draw(); } });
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
      const shared = isSystem(Store.siteId), off = !svc || shared ? null : h("button", { class: "btn sm" + (c.off || offUp ? " is-off" : ""), type: "button", "aria-pressed": String(!!c.off), disabled: offUp,
        title: offUp ? "A service above it is hidden for now, so this one is too." : c.off ? "Hidden from the site for now, with every service under it: its page, its pop-up and every link, card or button to them. Press to put it back." : "Take it off the site for now, with every service under it: its page, its pop-up and every link, card or button to them disappear until you put it back.",
        text: c.off || offUp ? "Hidden for now" : "On the site",
        onclick: () => { if (c.off) delete c.off; else c.off = true; changed();
          if (c.off) { const k = offCount(D, c.id); toast(plain(c.label) + " is hidden for now: " + k.services + (k.services === 1 ? " service, " : " services, ") + k.pages + (k.pages === 1 ? " page and " : " pages and ") + k.modals + (k.modals === 1 ? " pop-up" : " pop-ups") + " leave the site after Publish."); }
          else toast(plain(c.label) + " is back on the site after Publish."); } });
      const fixed = c.id === "unclassified"; // the default home of uploads: rename it, but it can't be removed
      const rm = fixed ? h("span", { class: "cat-ed-fixed", title: "New pictures and videos go here when no other category is chosen, so it can't be removed. You can rename it.", text: "Default for uploads" })
        : h("button", { class: "btn sm danger", type: "button", text: "Remove", onclick: e => removeFlow(e.currentTarget, row, c, u) });
      row.append(h("span", { class: "handle", html: IC.grip, title: "Drag to reorder", "aria-hidden": "true" }), fold, head, name,
        h("span", { class: "cat-ed-meta" }, h("code", { title: "Its id and GitHub folder (public/library/" + c.id + "). It never changes, so pictures already on the site keep working.", text: c.id }), h("span", { text: useText(u) })),
        h("span", { class: "cat-ed-btns" }, full && !isSystem(Store.siteId) ? h("button", { class: "btn sm", type: "button", text: "Make video", onclick: () => import("./quickvideo").then((q) => q.videoFromService(c.id)) }) : null, full && !isSystem(Store.siteId) && (Store.draft.categories || []).some((k) => k.parent === c.id && !k.off) ? h("button", { class: "btn sm", type: "button", text: "Video: sub-services only", onclick: () => import("./quickvideo").then((q) => q.videoFromService(c.id, false)) }) : null, up, dn, off, hide, rm));
      /* Pages and content → Services and categories: which main category it sits under, and the page about it (pages without a category of
         their own follow the category that names them, so their Auto pictures come from it) */
      if (full) {
        /* where it sits: any category it fits under (services have four levels, other categories two); its branch moves with it */
        const par = h("select", { "aria-label": "Where " + plain(c.label) + " sits" }, h("option", { value: "", text: "Main category" }));
        /* every place in the same list shows; one that would go too deep is greyed out and says why */
        const below = belowCount(D, c.id), same = (x) => !only || (only === "service") === isServiceCat(D, x.id);
        allRows.filter(x => x.id !== c.id && !catFamily(D, c.id).has(x.id)).forEach(x => { const ok = x.id === c.parent || canSetParent(D, c.id, x.id); if (!ok && (!same(x) || catDepth(D, x.id) > depth)) return;
          par.append(h("option", { value: x.id, disabled: !ok || null, selected: c.parent === x.id, text: "\u00a0\u00a0".repeat(catDepth(D, x.id)) + "Under " + plain(x.label) + (ok ? "" : below ? " (too deep: move the " + below + " under it first)" : " (too deep)") })); });
        const kids = childCategories(D, c.id).length;
        par.title = kids ? "Its sub-categories move with it." : "";
        par.addEventListener("change", () => { if (setCategoryParent(D, c.id, par.value)) changed(); else { par.value = c.parent || ""; toast("That would make it too deep: services have four levels, other categories two."); } });
        /* a main category starts the services tree (four levels) or is a Library folder (two levels) */
        const kind = depth ? null : h("input", { type: "checkbox", checked: c.kind === "service" || null, "aria-label": "This is a service: " + plain(c.label) });
        if (kind) kind.addEventListener("change", () => { if (setCategoryKind(D, c.id, kind.checked ? "service" : "")) { changed(); toast(kind.checked ? plain(c.label) + " is a service now, with everything under it. It moved to Services." : plain(c.label) + " is a Library folder now. It moved to Library folders."); }
          else { kind.checked = c.kind === "service"; toast("It has more than two levels, so it stays a service. Move the lowest level up first."); } });
        const pg = h("select", { "aria-label": "Service page of " + plain(c.label) }, h("option", { value: "", text: "No page about it" }));
        (D.pages || []).forEach(p => pg.append(h("option", { value: p.id, text: "Page: " + (plain(p.title) || p.id), selected: c.page === p.id })));
        pg.addEventListener("change", () => { if (pg.value) c.page = pg.value; else delete c.page; touch(); onChange(); });
        row.append(h("span", { class: "cat-ed-more" }, kind ? h("label", { class: "toggle cat-ed-svc", title: "Services make the services tree (company › service group › service) and can make pages, pop-ups and carousels. Library folders (backgrounds, client logos, office photos…) only sort files and never show as services." }, kind, h("span", { text: "This is a service" })) : null,
          h("label", { text: "Sits" }), par, ...(shared ? [] : [h("label", { text: "Its page" }), pg])));
      }
      /* services: the one record of a service (icon, colour, short line, cover, sentences) and "Make from this"; Library folders: their texts and voice */
      if (full || only === "other") {
        const nLines = lineCount(c);
        const det = h("details", { class: "cat-ed-det" }, h("summary", {}, svc && (c.icon || c.color) ? h("span", { class: "svc-sw sm", "aria-hidden": "true", html: c.icon ? iconSvg(D, c.icon) : "", style: c.color ? "color:" + c.color : "" }) : null,
          (svc ? "Icon, colour, short line, cover, sentences" : "Texts, reference, voice" + (textOf(c) ? " ✓" : "")) + (nLines ? " · " + nLines + (nLines === 1 ? " sentence" : " sentences") : "")));
        det.open = (svc && phone()) || OPEN_DET.has(c.id); det.addEventListener("toggle", () => { if (svc && phone()) return; // on a phone Edit on the row opens it
          if (det.open) OPEN_DET.add(c.id); else OPEN_DET.delete(c.id); });
        /* the sentence bank: short sentences for carousels and videos (sentencebank.js) */
        const bank = F(c, "lines", "list", "Sentence bank: short sentences for carousels and videos", { itemName: "sentence", title: "text", hideable: true,
          hint: "A few short sentences about it, in English and Arabic. Carousels that follow the services tree and video templates take a different one per slide; any carousel slide can pick one. A service with none borrows its group's.",
          fields: [["text", "area", "Sentence", { wide: true }]], blank: () => ({ id: uid("ln"), text: "" }) }, () => onChange());
        if (svc) {
          const look = h("div", { class: "fields" },
            F(c, "icon", "icon", "Icon (shows everywhere this service does)", { wide: true }, () => { if (!c.icon) delete c.icon; onChange(); }),
            F(c, "color", "color", "Colour", { optional: true, placeholder: "Site icon colour", globalLabel: "Use site icon colour" }, () => { if (!c.color) delete c.color; onChange(); }));
          const line = F(c, "text", "area", "Short description (its card, pop-up and page banner)", { wide: true }, () => onChange());
          const hideDesc = F(c, "hideDesc", "toggle", "Hide its short description on cards", { hint: "The description stays saved; its card, pop-up and page keep their own wording." }, () => { if (!c.hideDesc) delete c.hideDesc; onChange(); });
          const opens = F(c, "opens", "select", "When someone taps this service", { options: SERVICE_OPENS, hint: "Its page opens the page straight away. A pop-up first shows its pictures and a button to its page. As the section says follows each Services section's \"Each service opens\". \"Right here\" and \"Nothing\" sections keep their own choice.", aka: ["opens page or pop-up", "open directly", "skip pop-up", "popup or page"] }, () => { if (!c.opens) delete c.opens; onChange(); });
          /* the optional call to action at the bottom of its automatic pop-up (popcta.js) */
          const own = c.popCtaOwn && typeof c.popCtaOwn === "object" ? c.popCtaOwn : { title: { en: "", ar: "" }, text: { en: "", ar: "" }, button: { label: "", action: { type: "none", target: "" } } };
          const ownSave = () => { const t = (v) => !!v && (typeof v === "string" ? v.trim() : ((v.en || "").trim() || (v.ar || "").trim())); if (t(own.title) || t(own.text) || (own.button && t(own.button.label))) c.popCtaOwn = own; else delete c.popCtaOwn; onChange(); };
          const popCta = h("div", { class: "fields" },
            F(c, "popCta", "select", "Call to action at the bottom of its pop-up", { options: POP_CTA_CHOICES, wide: true, hint: "Applies to it and to everything under it, unless one of them chooses differently. Following means the category above it, then the site setting (Pages and content → Pop-ups → Service pop-ups)." }, () => { if (!c.popCta) delete c.popCta; onChange(); }),
            F(own, "title", "text", "Its own heading (empty uses the site's)", { wide: true }, ownSave),
            F(own, "text", "area", "Its own short line (empty uses the site's)", { wide: true }, ownSave),
            F(own, "button", "button", "Its own button (empty uses the site's)", { wide: true }, ownSave));
          /* a card to a helpful page in its pop-up and those of everything under it (svcguide.js) */
          const gd = c.guide && typeof c.guide === "object" ? c.guide : { title: { en: "", ar: "" }, text: { en: "", ar: "" }, icon: "", action: { type: "none", target: "" } };
          const gdSave = () => { c.guide = gd; tidyGuide(c); onChange(); };
          const guide = h("div", { class: "fields" },
            F(gd, "title", "text", "Helpful guide in its pop-up: title (e.g. Which size and paper?)", { wide: true, hint: "One card that opens a page, such as the paper guide. It also shows in the pop-ups of everything under this one, unless one has its own guide." }, gdSave),
            F(gd, "text", "area", "Helpful guide: a short line", { wide: true }, gdSave), F(gd, "icon", "icon", "Helpful guide: icon", { wide: true }, gdSave), F(gd, "action", "action", "Helpful guide: opens", {}, gdSave),
            F(c, "guideOff", "toggle", "No helpful guide here (nor under it)", {}, () => { tidyGuide(c); onChange(); }));
          const short = F(c, "short", "text", "Short name for tight spaces (optional, e.g. SEO)", { wide: true, hint: "Shows on cards of Services sections with \"Use short names\" on." }, () => { onChange(); });
          const desc = F(c, "desc", "area", "Longer description (its pop-up, \"Opens right here\" panel and pages made from it)", { wide: true }, () => onChange());
          const refDet = h("details", { class: "cat-ed-part cat-ed-ref" }, h("summary", { text: "Writing reference for the AI" + (hasRef(c) ? " ✓" : "") }));
          refDet.addEventListener("toggle", () => { if (refDet.open && refDet.childNodes.length < 2) refDet.append(refEditor(c), h("button", { type: "button", class: "btn sm", text: "All service references", onclick: () => openPanel("svcRefs") })); });
          const cover = F(c, "cover", "media", "Cover picture (empty: its newest picture)", { wide: true, allowNone: true, noAuto: true }, () => { if (!c.cover) delete c.cover; onChange(); });
          const mod = F(c, "model", "media", "3D model (for the 3D service menu; empty: one that fits its name)", { wide: true, allowNone: true, noAuto: true, kinds: ["model"], noun: "3D models" }, () => { if (!c.model) delete c.model; onChange(); });
          const make = h("button", { class: "btn sm primary", type: "button", html: IC.plus + "<span>Make from this</span>",
            title: "Make a page, a pop-up, a carousel or a section from " + plain(c.label) + ". It follows the tree, so new services show by themselves.", onclick: () => makeDialog(D, c) });
          /* how it shows inside its parent's cards (servicesfill cardLook, mediasections dress) */
          const card = h("div", { class: "fields" },
            F(c, "cardPic", "select", "How it shows in its parent: its picture", { options: CARD_PICS, hint: "On its card in a Services section that follows the tree: a background picture behind its name, a picture before or after it, or none. Each section can switch these off (Advanced)." }, () => { if (!c.cardPic) delete c.cardPic; onChange(); }),
            F(c, "cardMedia", "media", "Picture for its card (empty: its cover)", { wide: true, allowNone: true, noAuto: true }, () => { if (!c.cardMedia) delete c.cardMedia; onChange(); }),
            F(c, "cardShade", "number", "Darken its background picture (0 = none, 0.9 = almost black)", { min: 0, max: .9, step: .05, optional: true, placeholder: "Section's" }, () => { if (c.cardShade === "" || c.cardShade == null) delete c.cardShade; onChange(); }));
          /* its own buttons: "More" on its group of cards, and the button to its page (svcbuttons.js) */
          const btns = h("div", { class: "fields" }, ...Object.keys(SVC_BUTTONS).flatMap((which) => {
            const S = SVC_BUTTONS[which], now = svcButton(c, which), o = { off: now.hidden, label: now.own ? { ...(c[S.key].label || {}) } : { en: "", ar: "" } };
            const save = () => { c[S.key] = { off: !!o.off, label: { ...o.label } }; tidySvcButton(c, which); onChange(); };
            return [F(o, "off", "toggle", "Hide its " + S.name, {}, save), F(o, "label", "text", "Words of its " + S.name + " (empty: " + S.def.en + ")", { wide: true, noAi: true }, save)];
          }));
          /* its own kind of pop-up: compare, pick one, your name on it, steps (tablemodel.js) */
          const pk = Object.assign(popBlank(), c.pop && typeof c.pop === "object" ? c.pop : {}), pkBox = h("div", { class: "fields" });
          const pkSave = () => { c.pop = pk; tidyPop(c); say(); onChange(); }, pkNote = h("p", { class: "hint", style: "margin:0", role: "status" });
          const say = () => { pkNote.textContent = popKindNote(D, c, treeHelp(D, new Set())); };
          const PKF = { compare: [["before", "media", "Before picture", { wide: true, noAuto: true }], ["after", "media", "After picture", { wide: true, noAuto: true }], ["beforeLabel", "text", "Words on the before side (empty: Before)"], ["afterLabel", "text", "Words on the after side (empty: After)"]],
            pick: [["items", "list", "Choices (none = the services under it)", { itemName: "choice", title: "title", hideable: true, fields: [["title", "text", "Name"], ["text", "area", "A line about it", { wide: true }], ["media", "media", "Picture", { wide: true, noAuto: true }]], blank: () => ({ id: uid("pk"), title: "New choice", text: "", media: "" }) }]],
            name: [["media", "media", "Picture to write on (empty: its cover)", { wide: true, noAuto: true, allowNone: true }], ["plate", "text", "Words shown before anyone types (empty: Your name)"], ["ask", "text", "Line over the box (empty: Type a name to see it here)"]],
            steps: [["items", "list", "Steps", { itemName: "step", title: "title", hideable: true, fields: [["title", "text", "Step"], ["text", "area", "A line about it", { wide: true }], ["media", "media", "Picture", { wide: true, noAuto: true, allowNone: true }]], blank: () => ({ id: uid("pk"), title: "New step", text: "", media: "" }) }]] };
          const pkDraw = () => { pkBox.textContent = ""; pkBox.append(F(c, "popKind", "select", "What its pop-up lets people do", { options: POP_KINDS, preview: false, wide: true, hint: "The automatic pop-up of this service starts with it. Its pictures, buttons and texts stay below." }, () => { tidyPop(c); pkDraw(); onChange(); }), pkNote,
            ...(PKF[c.popKind] || []).map(([k, kind, label, o]) => F(pk, k, kind, label, o || {}, pkSave))); say(); };
          pkDraw();
          const popPage = h("details", { class: "cat-ed-part cat-ed-ref" }, h("summary", { text: "Its pop-up and page" + (c.opens || c.popCta || c.moreBtn || c.pageBtn || c.guide || c.guideOff || c.popKind ? " ✓" : "") }), opens, pkBox, popCta, guide, btns);
          det.append(part(c.id, "look", "Icon and colour", look), part(c.id, "words", "Short name and descriptions", short, line, hideDesc, desc), part(c.id, "pics", "Cover, 3D model and card picture", cover, mod, card), shared ? "" : popPage, refDet, voicePart(c, onChange), part(c.id, "bank", "Sentences for carousels and videos" + (nLines ? " · " + nLines : ""), bank), shared ? "" : h("div", { class: "cat-ed-make" }, make, h("span", { class: "hint", text: c.page ? "It has a page already; a new page doesn't replace it." : "A new page becomes its page." })));
        } else { /* a folder about one thing (an event, the office) holds the same things as a service, without a tree */
          const ref = h("details", { class: "cat-ed-part cat-ed-ref" }, h("summary", { text: "Writing reference for the AI" + (hasRef(c) ? " ✓" : "") }));
          ref.addEventListener("toggle", () => { if (ref.open && ref.childNodes.length < 2) ref.append(refEditor(c)); });
          const from = (video) => import("./carousellibpanel").then((m) => m.newFrom(c.id, video));
          det.append(h("p", { class: "hint", text: "For a folder about one thing, such as an event: its name, a short text, its photos and a voice are all a carousel or a video needs. Leave it empty for folders that only sort files." }),
            part(c.id, "words", "Descriptions", F(c, "text", "area", "Short description (the first slide says it)", { wide: true }, () => onChange()), F(c, "desc", "area", "Longer description (a sentence on each next slide)", { wide: true }, () => onChange())),
            part(c.id, "pics", "Cover picture", F(c, "cover", "media", "Cover picture (empty: its newest picture)", { wide: true, allowNone: true, noAuto: true }, () => { if (!c.cover) delete c.cover; onChange(); })),
            ref, voicePart(c, onChange), part(c.id, "bank", "Sentences for carousels and videos" + (nLines ? " · " + nLines : ""), bank),
            h("div", { class: "cat-ed-make" }, h("button", { class: "btn sm primary", type: "button", text: "Make a carousel", onclick: () => from(false) }), h("button", { class: "btn sm", type: "button", text: "Make a video", onclick: () => from(true) })));
        }
        if (c.sys) det.prepend(systemPart(c, () => { changed(); }));
        row.append(det);
      }
      list.append(row);
    });
    const ph = only === "service" ? "New company (a main service, e.g. Agency services)" : only === "other" ? "New Library folder (e.g. Client logos)" : "New category name";
    const nm = h("input", { type: "text", placeholder: ph, "aria-label": ph });
    const add = () => { const id = addCategory(D, nm.value); if (!id) { toast(nm.value.trim() ? "There's already a category with that name." : "Type a name first."); nm.focus(); return; }
      if (only === "service") setCategoryKind(D, id, "service");
      NEWCAT.id = id; changed(); toast("Added " + categoryLabel(D, id) + (only === "service" ? ". Put service groups under it with Sits." : ". It's ready for uploads, links and moves now.")); };
    nm.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); add(); } });
    list.append(h("div", { class: "cat-ed-add" }, nm, h("button", { class: "btn sm primary", type: "button", html: IC.plus + "Add category", onclick: add })));
  };
  /* Remove: an empty category goes after a confirm; one in use first moves its items, posts and settings to another. */
  const removeFlow = (btn, row, c, u) => {
    const used = usersLine(c.id);
    const done = (r, to) => { lastRemoval = { label: plain(c.label), undo: r.undo };
      if (NEWCAT.id === c.id) NEWCAT.id = to || ""; if (LIB.cat === c.id) LIB.cat = ""; if (PICK.cat === c.id) PICK.cat = to || "";
      changed(); toast(to ? "Moved " + r.moved + " to " + categoryLabel(D, to) + " and removed " + plain(c.label) + ". Undo is at the top." : "Removed " + plain(c.label) + ". Undo is at the top."); };
    if (!u.total) { confirmInline(row, "Remove the empty category " + plain(c.label) + "?" + used, () => done(removeCategory(D, c.id), "")); return; }
    const others = shownCategories(D, "", { all: true }).filter(x => x !== c).sort((a, b) => (a.id === "unclassified" ? -1 : 0) - (b.id === "unclassified" ? -1 : 0) || (a.hidden ? 1 : 0) - (b.hidden ? 1 : 0)); // Unclassified first, then shown ones
    if (!others.length) { toast("Add another category first, so its items have somewhere to go."); return; }
    const to = h("select", { "aria-label": "Move them to" }); others.forEach(x => to.append(h("option", { value: x.id, text: levelMark(D, x) + plain(x.label) + (x.hidden ? " (hidden)" : "") })));
    askConfirm({ msg: "Remove the category " + plain(c.label) + "?" + used + "\nIt is still used. Move its " + useText(u).replace(/ · /g, ", ") + " to:", extra: to, yesLabel: "Move and remove",
      yes: () => { const r = removeCategory(D, c.id, to.value); if (!r.ok) { toast("Pick where they go."); return false; } done(r, to.value); } });
  };
  draw();
  /* the tree at a glance asks for a row: unfold what is above it, open it and bring it into view */
  box._reveal = (id) => {
    const FD = folded(); catChain(D, id).slice(1).forEach((x) => FD.delete(x.id)); saveFold(); OPEN_DET.add(id); OPEN_ROWS.clear(); OPEN_ROWS.add(id); PARTS_SET.set(id + "|words", true); draw();
    const r = list.querySelector('.cat-ed-row[data-id="' + CSS.escape(id) + '"]'); if (!r) return;
    openAround(r); const d = r.querySelector(".cat-ed-det"); if (d) d.open = true;
    r.scrollIntoView({ behavior: "smooth", block: phone() ? "start" : "center" }); r.classList.add("cat-flash"); setTimeout(() => r.classList.remove("cat-flash"), 1800);
  };
  /* Writing help → Missing texts → Services: "Go there" opens a service's row here */
  if (only === 'service') Admin.revealService = box._reveal;
  if (only === 'other') Admin.revealFolder = box._reveal;
  armedSortable(list, { handle: ".handle", draggable: ".cat-ed-row", animation: 180, ghostClass: "sortable-ghost",
    /* dragging reorders a category among its sisters (same parent); to put it under another one, use Sits */
    onEnd(e) { if (e.oldDraggableIndex === e.newDraggableIndex) return; const id = e.item && e.item.dataset.id, c = D.categories.find(x => x && x.id === id);
      if (!c) { draw(); return; }
      const order = [...list.querySelectorAll(".cat-ed-row")].map(r => r.dataset.id).filter(x => { const k = D.categories.find(y => y && y.id === x); return k && (k.parent || "") === (c.parent || ""); });
      if (orderSiblings(D, order)) changed(); else draw(); } });
  if (!full) box.append(h("p", { class: "hint", text: "Where each category sits (services have up to four levels: company › service group › service › type), its kind and its page are set under Pages and content → Services and categories." }));
  if (!only) box.append(h("p", { class: "adm-intro", text: "Rename, reorder, hide or remove categories here, with Arabic when the site has it. Renaming changes only the name people see: the grey id stays the same, so every picture already on the site keeps working. Hidden categories leave the studio's lists and pickers but their items stay on the site. Removing one moves what's in it to another category first, and Undo puts it back until you reload the studio. A new category works straight away for uploads, links and moves; a GitHub folder is only needed if you add files on GitHub." }));
  box.append(top, list);
  return box;
}

/* ---------- "Create from services": one dialog, one question ----------
   Opened from the top bar, the ＋ New menu, the Pages tab and the Services list (no entry picked yet), and from
   "Make from this" on a service's row (that entry picked). Pick any part of the services tree, then what to make. */
const arOf = (l) => plain(typeof l === "object" && l ? (l.ar || l.en) : l);
function makeDialog(D, c0) {
  const choices = serviceChoices(D);
  if (!choices.length) { toast("Your services tree is empty. Add services in Pages and content → Services and categories first."); openPanel("categories"); return; }
  let c = (c0 && choices.find((x) => x.c.id === c0.id) || choices[0]).c;
  const kidsOf = () => childCategories(D, c.id).length;
  const sel = (label, opts, val) => { const s = h("select", { "aria-label": label }); opts.forEach(([v, t]) => s.append(h("option", { value: v, text: t, selected: v === val || null }))); return { s, f: h("label", { class: "mk-f" }, h("span", { text: label }), s) }; };
  /* the tree: a company, a service group or one service, indented by level */
  const name = "mk-pick-" + Math.random().toString(36).slice(2, 7);
  const find = h("input", { type: "search", class: "mk-find", placeholder: "Find a service", "aria-label": "Find a service", dir: "auto" });
  const tree = h("div", { class: "mk-tree", role: "radiogroup", "aria-label": "Which part of your services" });
  const picked = h("p", { class: "mk-picked", dir: "auto" });
  const rows = choices.map((x) => {
    const r = h("input", { type: "radio", name, value: x.c.id, checked: x.c.id === c.id || null });
    const dot = x.c.icon ? h("span", { class: "mk-ic", style: x.c.color ? "color:" + x.c.color : null, html: iconSvg(D, x.c.icon) || "" }) : h("span", { class: "mk-dot", style: x.c.color ? "background:" + x.c.color : null });
    const lab = h("label", { class: "mk-row lvl" + x.depth + (x.off ? " off" : ""), title: plain(x.c.label) + (x.off ? " (hidden for now)" : "") },
      r, dot, h("span", { class: "mk-name" }, h("b", { text: plain(x.c.label) || x.c.id }), arOf(x.c.label) !== plain(x.c.label) ? h("small", { lang: "ar", dir: "rtl", text: arOf(x.c.label) }) : null),
      h("small", { class: "mk-sub", text: [levelName(x.depth), x.kids ? x.kids + " under it" : "", x.off ? "hidden for now" : ""].filter(Boolean).join(" · ") }));
    r.addEventListener("change", () => { if (r.checked) { c = x.c; sync(); } });
    lab._text = (plain(x.c.label) + " " + arOf(x.c.label)).toLowerCase();
    tree.append(lab); return lab; });
  find.addEventListener("input", () => { const q = find.value.trim().toLowerCase(); rows.forEach((l) => { l.hidden = !!q && !l._text.includes(q); }); });
  const what = sel("What to make", MAKE_WHAT, "page");
  const opens = sel("Where its services open", OPENS, "page");
  const levels = sel("Levels to show", LEVELS, "");
  const subBox = h("input", { type: "checkbox" });
  const subF = h("label", { class: "toggle mk-f", title: "Every service under it without a page gets one, following the tree. Cards that show fewer levels then open these pages." }, subBox, h("span", { text: "Also make a page for each service under it that has none" }));
  const design = sel("Design of its services", OPT.servicesLayouts, "cards");
  const pages = (D.pages || []).filter((p) => p && p.id);
  const page = sel("On which page", pages.map((p) => [p.id, plain(p.title) || p.id]), (pages[0] || {}).id);
  const note = h("p", { class: "hint mk-note" });
  let lastDepth = -1;
  const sync = () => { const w = what.s.value, kids = kidsOf();
    picked.textContent = "Making from: " + catChain(D, c.id).reverse().map((x) => plain(x.label) || x.id).join(" › ");
    opens.f.querySelector("span").textContent = kids ? "Where its services open" : "Where it opens";
    if (catDepth(D, c.id) !== lastDepth && !design.s.dataset.touched) design.s.value = catDepth(D, c.id) === 0 ? "columns" : "cards";
    lastDepth = catDepth(D, c.id);
    if (!page.s.dataset.touched && c.page && pages.some((p) => p.id === c.page)) page.s.value = c.page;
    design.f.hidden = w === "carousel" || w === "tabs" || (!kids && w !== "section");
    opens.f.hidden = !kids && (w === "page" || w === "popup" || w === "glance");
    page.f.hidden = w !== "section" && w !== "carousel" && w !== "tabs";
    levels.f.hidden = !kids; subF.hidden = !kids;
    if (w === "carousel") { page.s.querySelector("option[value='']")?.remove(); page.s.prepend(h("option", { value: "", text: c.page ? "Its page" : "A new page about it" })); if (!page.s.dataset.touched) page.s.value = ""; }
    else { page.s.querySelector("option[value='']")?.remove(); if (!page.s.value && pages[0]) page.s.value = pages[0].id; }
    const o = opens.s.querySelector("option[value='here']"); if (o) o.disabled = w === "carousel"; if (w === "carousel" && opens.s.value === "here") opens.s.value = "popup";
    note.textContent = { page: "A new page: a banner, " + (kids ? "its services in the design you pick, " : "") + "and a gallery of its work.", glance: "A new page at a glance: a banner with its short line, its detailed description with its icon, " + (kids ? "its services, " : "") + "a before and after to fill, related items, a gallery of its work and a WhatsApp band naming it.", popup: "A new pop-up with its name, " + (kids ? "its services, " : "") + "and its pictures. Open it from any button: Open pop-up.",
      carousel: "A carousel with one slide per service under it, at the top of the page.", tabs: "A Services section in the Tabs design: one tab per group, its services inside, added at the end of the page you pick.",
      section: "A Services section about it, added at the end of the page you pick." }[w] + " It follows the tree: a service added later shows by itself."; };
  page.s.addEventListener("change", () => { page.s.dataset.touched = "1"; });
  design.s.addEventListener("change", () => { design.s.dataset.touched = "1"; });
  what.s.addEventListener("change", sync); sync();
  askConfirm({ title: "Create from services", titleAr: "إنشاء من الخدمات", msg: "Pick a company, a service group or one service, then what to make from it.", yesLabel: "Make it", noLabel: "Cancel",
    extra: h("div", { class: "mk-dlg" }, h("div", { class: "mk-f" }, h("span", { text: "Which part of your services" }), choices.length > 8 ? find : null, tree), picked, what.f, opens.f, levels.f, design.f, page.f, subF, note),
    yes: () => {
      const r = makeFromCategory(D, c, { what: what.s.value, opens: opens.s.value, layout: design.f.hidden ? "" : design.s.value, pageId: page.s.value, levels: levels.f.hidden ? "" : levels.s.value, subPages: !subF.hidden && subBox.checked }, uid);
      if (!r.ok) { toast(r.msg || "Pick what to make."); return false; }
      touch(); toast(r.msg); Admin.sel = Admin.sel || {}; Admin.sel[r.panel] = r.sel; if (r.section) Admin.openSec = r.section; openPanel(r.panel);
    } });
  requestAnimationFrame(() => tree.querySelector("input:checked")?.scrollIntoView({ block: "nearest" }));
}
/** "Create from services" with nothing picked yet (top bar, ＋ New, Pages tab, Services list). */
function createFromServices() { makeDialog(Store.draft, null); }
/** Does this site have a services tree to make from? */
function hasServices(D) { return serviceChoices(D || Store.draft).length > 0; }

/* ---------- Your services tree at a glance (servicefold.js) ----------
   The whole tree in a few lines: icon, name in English and Arabic, how many under it, hidden for now. Each company and
   group folds; Find (English or Arabic); names in English + Arabic, English or Arabic (right to left); Copy as text;
   Edit opens that service's row in the list below. */
const GL_OPEN = new Set(); let GL_SEEN = false; // folded state of the glance view, kept while the tab redraws
const glanceLangKey = "dorma.svcGlanceLang";
function serviceGlance(D, editor) {
  const box = h("div", { class: "svc-gl" }), tree = serviceOutline(D);
  if (!tree.length) return null;
  if (!GL_SEEN) { GL_SEEN = true; tree.forEach((x) => GL_OPEN.add(x.id)); } // companies open, groups folded at first
  const k = outlineCounts(tree);
  const sum = [n(k.companies, "company", "companies"), n(k.groups, "service group", "service groups"), n(k.services, "service", "services"), n(k.types, "type", "types"), k.off ? k.off + " hidden for now" : ""].filter(Boolean).join(" · ");
  let lang = readJ(glanceLangKey, "both");
  const langSel = h("select", { "aria-label": "Names in" }, ...[["both", "English + Arabic"], ["en", "English"], ["ar", "Arabic"]].map(([v, t]) => h("option", { value: v, text: t, selected: v === lang || null })));
  const find = h("input", { type: "search", class: "svc-gl-find", placeholder: "Find a service", "aria-label": "Find a service in the tree", dir: "auto" });
  const ul = h("div", { class: "svc-gl-tree", role: "tree", "aria-label": "Your services tree" });
  const all = []; const walkIds = (x) => { if (x.kids.length) all.push(x.id); x.kids.forEach(walkIds); }; tree.forEach(walkIds);
  const draw = () => {
    ul.textContent = ""; const q = find.value.trim();
    ul.dir = lang === "ar" ? "rtl" : "ltr"; ul.lang = lang === "ar" ? "ar" : "en"; ul.classList.toggle("is-ar", lang === "ar");
    const node = (x) => {
      if (!outlineMatch(x, q)) return null;
      const open = !!q || GL_OPEN.has(x.id), kids = x.kids.length;
      const ic = x.icon ? h("span", { class: "svc-gl-ic", style: x.color ? "color:" + x.color : null, html: iconSvg(D, x.icon) || "", "aria-hidden": "true" })
        : h("span", { class: "svc-gl-dot", style: x.color ? "background:" + x.color : null, "aria-hidden": "true" });
      const tog = kids ? h("button", { type: "button", class: "svc-gl-tog" + (open ? "" : " is-folded"), "aria-expanded": String(open), "aria-label": (open ? "Fold " : "Unfold ") + x.en,
        html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 10l4 4 4-4"/></svg>', onclick: () => { if (GL_OPEN.has(x.id)) GL_OPEN.delete(x.id); else GL_OPEN.add(x.id); draw(); } })
        : h("span", { class: "svc-gl-tog-sp", "aria-hidden": "true" });
      const en = lang !== "ar" ? h("b", { class: "svc-gl-en", text: x.en }) : null;
      const ar = lang !== "en" ? (x.ar ? h("span", { class: "svc-gl-ar", lang: "ar", dir: "rtl", text: x.ar }) : lang === "ar" ? h("b", { class: "svc-gl-en", text: x.en, title: "No Arabic name yet" }) : h("span", { class: "svc-gl-miss", text: "no Arabic yet" })) : null;
      const tags = h("span", { class: "svc-gl-tags" }, kids ? h("span", { class: "svc-gl-n", text: lang === "ar" ? kids + " تحتها" : kids + " under it" }) : null,
        x.off ? h("span", { class: "svc-gl-off", text: lang === "ar" ? "مخفية مؤقتاً" : "hidden for now" }) : null);
      const edit = editor && editor._reveal ? h("button", { type: "button", class: "btn sm svc-gl-edit", text: lang === "ar" ? "تعديل" : "Edit", "aria-label": "Edit " + x.en, onclick: () => editor._reveal(x.id) }) : null;
      const row = h("div", { class: "svc-gl-row lv" + x.depth + (x.off ? " is-off" : ""), role: "treeitem", "aria-level": String(x.depth + 1), "aria-expanded": kids ? String(open) : null, title: levelName(x.depth) },
        tog, ic, h("span", { class: "svc-gl-names" }, lang === "ar" ? ar : en, lang === "both" ? ar : null), tags, edit);
      const wrap = h("div", { class: "svc-gl-node" }, row);
      if (kids && open) { const g = h("div", { class: "svc-gl-kids", role: "group" }); x.kids.forEach((c) => { const e = node(c); if (e) g.append(e); }); wrap.append(g); }
      return wrap;
    };
    tree.forEach((x) => { const e = node(x); if (e) ul.append(e); });
    if (!ul.childNodes.length) ul.append(h("p", { class: "hint", text: "No service matches that." }));
  };
  find.addEventListener("input", draw);
  langSel.addEventListener("change", () => { lang = langSel.value; writeJ(glanceLangKey, lang); draw(); });
  const copy = h("button", { class: "btn sm", type: "button", html: IC.copy + "<span>Copy as text</span>", title: "The tree as indented lines, English / Arabic, to paste into a message or a document",
    onclick: async () => { const t = outlineText(tree); try { await navigator.clipboard.writeText(t); toast("Copied the services tree."); } catch { toast(t); } } });
  box.append(h("p", { class: "svc-gl-sum", text: sum }),
    h("div", { class: "svc-gl-tools" }, find,
      h("button", { class: "btn sm", type: "button", text: "Fold all", onclick: () => { GL_OPEN.clear(); find.value = ""; draw(); } }),
      h("button", { class: "btn sm", type: "button", text: "Unfold all", onclick: () => { all.forEach((id) => GL_OPEN.add(id)); draw(); } }),
      h("label", { class: "svc-gl-lang" }, h("span", { text: "Names in" }), langSel), copy),
    ul);
  draw();
  return box;
}

export { categoryEditor, createFromServices, hasServices, serviceGlance };
