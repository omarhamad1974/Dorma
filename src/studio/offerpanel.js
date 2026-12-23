/* ================= STUDIO › CLIENTS › PRESENTATIONS › PRICE OFFERS =================
   A quick way to make a price offer (quotation): pick a client, add a new one or make it general, then add items
   (pictures, description, quantity, unit price before tax). Totals, VAT (14% by default) and the "valid until" date
   are worked out as you type. Payment terms and notes can come from saved presets. The offer is a presentation, so
   it has a private link (#for/<code>), sign-in-only access if wanted, and a printable PDF in English and Arabic.
   Logic lives in offer.js; this file only draws the editors. */
import { h, mediaItem, mediaNode } from './core';
import { Store, scheduleSave, Clients, saveClient } from './store';
import { IC, card, toast, F, confirmInline, libBrowser, uploadImagesToLibrary } from './admin';
import { newClient, clientName } from './clients';
import { OFFER_WORDS, newLine, normalizeOffer, offerTotals, fmtMoney, fmtRate, validUntil, offerFromKit, nextNumber, normalizeOfferKit } from './offer';
import { longDate } from './proposals';

const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
const OK_KIT = new WeakSet();
/** The saved offer defaults (Store.draft.proposalKit.offer), normalized once so editors keep the same object. */
function offerKit() {
  const pk = Store.draft.proposalKit = Store.draft.proposalKit && typeof Store.draft.proposalKit === "object" ? Store.draft.proposalKit : {};
  if (pk.offer && OK_KIT.has(pk.offer)) return pk.offer;
  const n = pk.offer = normalizeOfferKit(pk.offer); OK_KIT.add(n); return n;
}
const L = v => (v && (v.en || v.ar)) || "";

/* ---------- New price offer: who it's for ---------- */
/**
 * The short form shown by "New price offer": an existing client or lead, a new client (name in English and Arabic),
 * or general (no client). onCreate({ client, name }) gets the chosen client row (or null) and makes the presentation.
 */
function quickOfferCard(onCreate, onCancel) {
  const st = { mode: (Clients.rows || []).length ? "existing" : "new", id: "", kind: "client", en: "", ar: "" };
  const body = h("div", {});
  const draw = () => {
    body.textContent = "";
    const modes = [["existing", "An existing client or lead"], ["new", "A new client"], ["general", "General (no client name)"]];
    const radios = h("div", { class: "pr-view of-modes", role: "radiogroup", "aria-label": "Who is it for" },
      ...modes.map(([k, l]) => h("button", { type: "button", class: "btn sm" + (st.mode === k ? " on" : ""), role: "radio", "aria-checked": String(st.mode === k), text: l, onclick: () => { st.mode = k; draw(); } })));
    body.append(radios);
    if (st.mode === "existing") {
      const rows = (Clients.rows || []);
      if (!rows.length) body.append(h("p", { class: "hint", text: "No clients or leads yet. Choose A new client." }));
      else {
        const sel = h("select", { id: "of-client", "aria-label": "Client or lead" }, h("option", { value: "", text: "Choose…" }),
          ...rows.map(x => h("option", { value: x.id, selected: x.id === st.id || null, text: clientName(x) + (x.kind === "lead" ? " (lead)" : "") })));
        sel.addEventListener("change", () => { st.id = sel.value; });
        body.append(h("div", { class: "fields" }, h("div", { class: "field wide" }, h("label", { for: "of-client", text: "Client or lead" }), sel,
          h("span", { class: "hint", text: "Their name and logo fill in, and the offer is listed on their page." }))));
      }
    }
    if (st.mode === "new") {
      const en = h("input", { type: "text", id: "of-en", value: st.en, lang: "en", autocomplete: "off" }), ar = h("input", { type: "text", id: "of-ar", value: st.ar, dir: "rtl", lang: "ar", autocomplete: "off" });
      en.addEventListener("input", () => { st.en = en.value; }); ar.addEventListener("input", () => { st.ar = ar.value; });
      const kind = h("select", { id: "of-kind" }, h("option", { value: "client", text: "Client", selected: st.kind === "client" || null }), h("option", { value: "lead", text: "Lead", selected: st.kind === "lead" || null }));
      kind.addEventListener("change", () => { st.kind = kind.value; });
      body.append(h("div", { class: "fields" },
        h("div", { class: "field" }, h("label", { for: "of-en", text: "Name (English)" }), en),
        h("div", { class: "field" }, h("label", { for: "of-ar", text: "الاسم بالعربية" }), ar),
        h("div", { class: "field" }, h("label", { for: "of-kind", text: "Save them as" }), kind)),
        h("p", { class: "hint", text: "They are added to Clients and messages → Clients and leads, where you can add their logo and contact details later." }));
      setTimeout(() => en.focus(), 0);
    }
    if (st.mode === "general") body.append(h("p", { class: "hint", text: "No client name on the offer: it shows “Price offer” with Dorma's logo. Good for a price list you send to several people." }));
    body.append(h("div", { class: "pr-actions" },
      h("button", { class: "btn sm primary", type: "button", html: IC.plus + "Create the offer", onclick: () => {
        if (st.mode === "existing") { const x = (Clients.rows || []).find(y => y.id === st.id); if (!x) { toast("Choose the client first."); return; } onCreate({ client: x }); return; }
        if (st.mode === "new") {
          if (!st.en.trim() && !st.ar.trim()) { toast("Type the client's name first."); document.getElementById("of-en")?.focus(); return; }
          const c = newClient(uuid(), st.kind); c.name = st.en.trim() || st.ar.trim(); c.data.name.ar = st.ar.trim();
          Clients.rows = [c, ...(Clients.rows || [])]; void saveClient(c); onCreate({ client: c }); return;
        }
        onCreate({ client: null });
      } }),
      h("button", { class: "btn sm", type: "button", text: "Cancel", onclick: onCancel })));
  };
  draw();
  return card(h("span", { class: "grow" }, "New price offer: who is it for?"), body);
}

/** A new offer's data on top of a new presentation's defaults (kind Offer, no brief, price table from the defaults). */
function offerData(base) {
  const K = offerKit(), d = base;
  d.kind = "offer"; d.welcome = { en: "", ar: "" }; d.briefTemplate = ""; d.pdfLink = true;
  d.price = offerFromKit(K);
  const no = nextNumber(K); if (no) { d.price.number = no; K.next += 1; scheduleSave(); }
  return d;
}

/* ---------- the price table on one presentation ---------- */
function wordIn(d, k, label, changed) {
  const tmp = { v: d.words[k] ? { ...d.words[k] } : { ...OFFER_WORDS[k] } };
  return F(tmp, "v", "text", label, { noAi: true }, v => { d.words[k] = v; changed(); });
}

/**
 * The Price offer card: settings, the items, live totals, payment terms and notes, and the buttons that put it
 * online or open the PDF. `env` gives the link helpers from the presentations panel.
 */
function priceCard(r, d, changed, env) {
  const o = d.price = normalizeOffer(d.price), K = offerKit();
  const redraw = () => env.redraw();
  if (!o.on) {
    return card("Price offer",
      h("p", { class: "adm-intro", style: "margin:0", text: "Add a table of items with pictures, quantities and prices before tax. The totals, VAT and the “valid until” date are worked out for you. It shows on the online presentation and in the PDF." }),
      h("div", { class: "pr-actions" }, h("button", { class: "btn sm primary", type: "button", html: IC.plus + "Add a price table", onclick: () => {
        const fresh = offerFromKit(K); const no = nextNumber(K); if (no) { fresh.number = no; K.next += 1; scheduleSave(); }
        d.price = { ...fresh, lines: o.lines.length ? o.lines : fresh.lines }; changed(); redraw(); } })));
  }
  /* totals: redrawn on every keystroke without rebuilding the editor */
  const totalsEl = h("dl", { class: "of-totals", "aria-live": "polite" });
  const lineTotals = new Map();
  const cur = () => L(o.currency);
  const drawTotals = () => {
    const t = offerTotals(o), c = cur() ? " " + cur() : "";
    t.lines.forEach(l => { const el = lineTotals.get(l.id); if (el) el.textContent = fmtMoney(l.total) + c; });
    totalsEl.textContent = "";
    const row = (a, b, big) => totalsEl.append(h("div", { class: big ? "big" : "" }, h("dt", { text: a }), h("dd", { text: b })));
    if (t.vatOn) { row("Total before VAT", fmtMoney(t.subtotal) + c); row("VAT " + fmtRate(t.rate) + "%", fmtMoney(t.vat) + c); row("Total including VAT", fmtMoney(t.total) + c, true); }
    else row("Total (no VAT)", fmtMoney(t.total) + c, true);
    const empty = o.lines.filter(l => !(l.unit > 0)).length;
    if (empty) totalsEl.append(h("p", { class: "pr-warn", text: empty === 1 ? "One item has no unit price yet." : empty + " items have no unit price yet." }));
  };
  const ch = () => { changed(); drawTotals(); };

  /* validity: "Valid until 31 December 2026", and optionally stop the link after it */
  const untilEl = h("span", { class: "hint" });
  const drawUntil = () => { const u = validUntil(d.date, o.validDays);
    untilEl.textContent = u ? "Valid until " + longDate(u, "en") + (o.stopLink ? ". The link stops working the day after." : ".") : o.validDays > 0 ? "Set the offer date to work out the validity." : "No validity shown.";
    if (o.stopLink) r.expires_on = u || null; };
  const onValid = () => { drawUntil(); changed(); };
  drawUntil();

  const settings = h("div", { class: "fields" },
    F(d, "date", "date", "Offer date", {}, onValid),
    (() => { const f = F(o, "validDays", "number", "Valid for (days, 0 = not shown)", { min: 0, step: 1 }, v => { o.validDays = Math.max(0, Math.round(+v || 0)); onValid(); }); f.append(untilEl); return f; })(),
    F(o, "stopLink", "toggle", "Switch the link off after the validity date", {}, v => { if (!v) r.expires_on = null; onValid(); }),
    (() => { const f = F(o, "number", "text", "Offer number (optional)", { noAi: true, lang: "en" }, changed);
      if (K.prefix) f.append(h("button", { class: "btn sm", type: "button", text: "Next number", title: "Use the next number from Offer settings", onclick: () => { o.number = nextNumber(K); K.next += 1; scheduleSave(); changed(); redraw(); } }));
      return f; })(),
    F(o, "vatOn", "toggle", "Add VAT", {}, () => { ch(); redraw(); }),
    o.vatOn ? F(o, "vat", "number", "VAT rate (%)", { min: 0, step: "0.5" }, v => { o.vat = Math.min(100, Math.max(0, +v || 0)); ch(); }) : null,
    F(o, "currency", "text", "Currency (shown after each amount)", { noAi: true }, ch),
    F(o, "title", "text", "Heading (empty = “Price offer”)", { wide: true }, changed),
    F(o, "intro", "text", "Short line under the heading (optional)", { wide: true }, changed));

  /* the items */
  const list = h("ol", { class: "of-lines" });
  const drawLines = () => {
    list.textContent = ""; lineTotals.clear();
    o.lines.forEach((l, i) => {
      const move = k => { const j = i + k; if (j < 0 || j >= o.lines.length) return; [o.lines[i], o.lines[j]] = [o.lines[j], o.lines[i]]; changed(); drawLines(); drawTotals(); };
      const thumbs = h("div", { class: "pr-thumbs of-thumbs" });
      l.media.forEach((id, k) => { const m = mediaItem(Store.draft, id);
        thumbs.append(h("div", { class: "pr-thumb" }, (m && mediaNode(Store.draft, id, { w: 200, hh: 200, thumb: true })) || h("span", { text: "Missing" }),
          h("button", { class: "pr-x-btn", type: "button", "aria-label": "Remove picture " + (k + 1), html: IC.x, onclick: () => { l.media.splice(k, 1); changed(); drawLines(); } }))); });
      const drawer = h("div", { class: "mp-drawer", hidden: true });
      const file = h("input", { type: "file", accept: "image/*", multiple: true, hidden: true });
      file.addEventListener("change", async () => { const fs = [...file.files]; file.value = ""; if (!fs.length) return;
        const added = await uploadImagesToLibrary(fs); if (added.length) { added.forEach(m => { if (!l.media.includes(m.id)) l.media.push(m.id); }); changed(); drawLines(); } });
      const tot = h("b", { class: "of-ltot" }); lineTotals.set(l.id, tot);
      list.append(h("li", { class: "pr-item of-line" },
        h("div", { class: "pr-item-head" }, h("b", { text: "Item " + (i + 1) }),
          h("span", { class: "pr-item-btns" },
            h("button", { class: "btn sm icon", type: "button", "aria-label": "Move up", title: "Move up", disabled: i === 0, text: "↑", onclick: () => move(-1) }),
            h("button", { class: "btn sm icon", type: "button", "aria-label": "Move down", title: "Move down", disabled: i === o.lines.length - 1, text: "↓", onclick: () => move(1) }),
            h("button", { class: "btn sm", type: "button", html: IC.copy + "Duplicate", onclick: () => { o.lines.splice(i + 1, 0, { ...JSON.parse(JSON.stringify(l)), id: newLine().id }); changed(); drawLines(); drawTotals(); } }),
            h("button", { class: "btn sm danger", type: "button", text: "Remove", disabled: o.lines.length === 1 && !l.desc.en && !l.desc.ar && !l.unit, onclick: e => confirmInline(e.currentTarget.parentNode, "Remove item " + (i + 1) + "?", () => { o.lines.splice(i, 1); if (!o.lines.length) o.lines.push(newLine()); changed(); drawLines(); drawTotals(); }, "Remove") }))),
        thumbs,
        h("div", { class: "pr-actions" },
          h("button", { class: "btn sm", type: "button", html: IC.plus + "Add pictures from the Library", onclick: () => {
            drawer.hidden = false; drawer.textContent = "";
            drawer.append(libBrowser({ multi: true, addLabel: "Add", onAdd: ids => { ids.forEach(id => { if (!l.media.includes(id)) l.media.push(id); }); changed(); drawLines(); }, onClose: () => { drawer.hidden = true; drawer.textContent = ""; } })); } }),
          h("button", { class: "btn sm", type: "button", html: IC.up + "Upload pictures", title: "Optimized and added to the Library", onclick: () => file.click() })),
        drawer, file,
        h("div", { class: "fields" },
          F(l, "desc", "area", "Description (first line in bold)", { wide: true, rows: 3 }, changed),
          F(l, "qty", "number", "Quantity", { min: 0, step: "any" }, v => { l.qty = Math.max(0, +v || 0); ch(); }),
          F(l, "unit", "number", "Unit price before VAT", { min: 0, step: "any" }, v => { l.unit = Math.max(0, +v || 0); ch(); }),
          h("div", { class: "field of-ltot-f" }, h("span", { class: "bi-label", text: "Line total" }), tot))));
    });
    drawTotals();
  };
  drawLines();

  /* payment terms and notes, with saved presets */
  const presetBox = (key, label, listKey, defKey) => {
    const presets = K[listKey];
    const box = h("div", { class: "of-preset" });
    const draw = () => {
      box.textContent = "";
      const sel = h("select", { "aria-label": label + " presets" }, h("option", { value: "", text: presets.length ? "Saved " + label.toLowerCase() + "…" : "No saved " + label.toLowerCase() + " yet" }),
        ...presets.map(p => h("option", { value: p.id, text: (p.name || "Untitled") + (K[defKey] === p.id ? " (default)" : "") })));
      const use = () => { const p = presets.find(x => x.id === sel.value); if (!p) { toast("Pick a saved one first."); return; }
        const apply = () => { o[key] = { ...p.body }; changed(); draw(); toast("“" + (p.name || "Untitled") + "” used. Change it for this offer as you like."); };
        if ((o[key].en || o[key].ar) && (o[key].en !== p.body.en || o[key].ar !== p.body.ar)) confirmInline(useBtn, "Replace the text with “" + (p.name || "Untitled") + "”?", apply, "Replace"); else apply(); };
      const useBtn = h("button", { class: "btn sm", type: "button", text: "Use", onclick: use });
      const saveAs = () => { if (!(o[key].en || o[key].ar)) { toast("Write the " + label.toLowerCase() + " first."); return; }
        const name = (o[key].en || o[key].ar).split("\n")[0].slice(0, 40);
        presets.push({ id: "op-" + Date.now().toString(36), name, body: { ...o[key] } }); scheduleSave(); draw(); toast("Saved. Rename or set it as the default in Offer settings."); };
      box.append(h("div", { class: "pr-tpl-row" }, sel, useBtn, h("button", { class: "btn sm", type: "button", text: "Save as a preset", onclick: saveAs })),
        F(o, key, "area", label + " (optional)", { wide: true, rows: 3 }, changed));
    };
    draw(); return box;
  };

  /* put it online, or open the PDF */
  const live = r.status === "live";
  const go = h("div", { class: "of-go" },
    h("p", { class: "bi-label", text: "Send it" }),
    h("div", { class: "pr-actions" },
      h("button", { class: "btn sm primary", type: "button", html: IC.link + (live ? "Copy the private link" : "Make it live and copy the link"), onclick: () => {
        if (!o.lines.some(l => l.unit > 0)) { toast("Add at least one item with a price first."); return; }
        if (r.status !== "live") { r.status = "live"; changed(); }
        env.copy(env.linkOf(r.slug), "Live. Private link copied: paste it in an email or WhatsApp."); redraw(); } }),
      h("a", { class: "btn sm", href: "#for/" + r.slug, target: "_blank", rel: "noopener", html: IC.eye + "Open online" }),
      ...env.pdfLangs(r).map(lg => h("a", { class: "btn sm", href: "#for/" + r.slug + "/pdf/" + lg, target: "_blank", rel: "noopener", title: "Opens the printable offer: press Save as PDF", html: IC.down + (lg === "ar" ? "PDF (Arabic)" : "PDF (English)") }))),
    h("p", { class: "hint", text: live ? "Live: anyone with the link can open it" + (r.access === "account" ? " after signing in as this client." : ". The link is hard to guess and search engines don't list it unless you allow it.") : "It's off until you make it live, so you can check it first with Open online (you see it because you're signed in)." }));

  return card(h("span", { class: "grow" }, "Price offer"),
    h("p", { class: "adm-intro", style: "margin:0", text: "Items with pictures, quantity and unit price before tax. Totals, VAT and the validity date are worked out as you type. The client sees it as a table on the online offer and in the PDF." }),
    settings,
    h("p", { class: "bi-label", text: "Items" }), list,
    h("div", { class: "pr-actions" }, h("button", { class: "btn sm primary", type: "button", html: IC.plus + "Add item", onclick: () => { o.lines.push(newLine()); changed(); drawLines(); drawTotals(); setTimeout(() => { const last = list.lastElementChild; if (last) { last.scrollIntoView({ block: "center", behavior: "smooth" }); last.querySelector("textarea")?.focus(); } }, 50); } })),
    totalsEl,
    h("p", { class: "bi-label", text: "Payment terms" }), presetBox("terms", "Payment terms", "terms", "defaultTerms"),
    h("p", { class: "bi-label", text: "Notes" }), presetBox("notes", "Notes", "notes", "defaultNotes"),
    h("details", { class: "pr-fold" }, h("summary", { text: "Words on the offer" }),
      h("div", { class: "fields" }, wordIn(d, "subtotal", "Total before VAT", changed), wordIn(d, "vat", "VAT", changed), wordIn(d, "grand", "Total including VAT", changed),
        wordIn(d, "total", "Total (no VAT)", changed), wordIn(d, "desc", "Description column", changed), wordIn(d, "qty", "Quantity column", changed), wordIn(d, "unit", "Unit price column", changed),
        wordIn(d, "lineTotal", "Total column", changed), wordIn(d, "validUntil", "Valid until", changed), wordIn(d, "terms", "Payment terms heading", changed), wordIn(d, "notes", "Notes heading", changed))),
    h("details", { class: "pr-fold" }, h("summary", { text: "Remove the price table" }),
      h("div", { class: "pr-actions" }, h("button", { class: "btn sm danger", type: "button", text: "Hide the price table", title: "The items are kept: Add a price table brings them back", onclick: () => { o.on = false; changed(); redraw(); } }))),
    go);
}

/* ---------- Clients and messages → Presentations → Offer settings ---------- */
function offerKitPanel(body) {
  const K = offerKit(), touch = () => scheduleSave();
  body.append(h("p", { class: "adm-intro" }, "Defaults for new price offers, and your saved payment terms and notes. They are saved with the site settings (like the brief templates). Changing them never changes offers you already made."));
  const prev = h("span", { class: "hint" });
  const drawPrev = () => { prev.textContent = K.prefix ? "Next offer number: " + nextNumber(K) : "Type a start (for example Q-) to number offers by themselves."; };
  drawPrev();
  body.append(card("Defaults for new offers", h("div", { class: "fields" },
    F(K, "currency", "text", "Currency", { noAi: true }, touch),
    F(K, "vat", "number", "VAT rate (%)", { min: 0, step: "0.5" }, v => { K.vat = Math.min(100, Math.max(0, +v || 0)); touch(); }),
    F(K, "validDays", "number", "Valid for (days)", { min: 0, step: 1 }, v => { K.validDays = Math.max(0, Math.round(+v || 0)); touch(); }),
    (() => { const f = F(K, "prefix", "text", "Offer numbers start with (empty = no numbers)", { noAi: true, lang: "en", placeholder: "Q-" }, () => { touch(); drawPrev(); }); f.append(prev); return f; })(),
    F(K, "next", "number", "Next number", { min: 1, step: 1 }, v => { K.next = Math.max(1, Math.round(+v || 1)); touch(); drawPrev(); }))));
  const presetsCard = (title, listKey, defKey, what) => {
    const list = h("div", { class: "pr-chosen" });
    const draw = () => {
      list.textContent = "";
      K[listKey].forEach((p, i) => {
        const isDef = K[defKey] === p.id;
        const item = h("div", { class: "pr-item" },
          h("div", { class: "pr-item-head" }, h("b", { text: (p.name || "Untitled") + (isDef ? " · default" : "") }),
            h("span", { class: "pr-item-btns" },
              h("button", { class: "btn sm", type: "button", text: isDef ? "Not default" : "Make default", title: "New offers start with this text", onclick: () => { K[defKey] = isDef ? "" : p.id; touch(); draw(); } }),
              h("button", { class: "btn sm danger", type: "button", text: "Remove", onclick: e => confirmInline(e.currentTarget.parentNode, "Remove this preset? Offers that used it keep their text.", () => { K[listKey].splice(i, 1); if (isDef) K[defKey] = ""; touch(); draw(); }, "Remove") }))),
          h("div", { class: "fields" },
            F(p, "name", "text", "Name (only you see it)", { wide: true, noAi: true }, () => { touch(); item.querySelector(".pr-item-head b").textContent = (p.name || "Untitled") + (isDef ? " · default" : ""); }),
            F(p, "body", "area", what, { wide: true, rows: 4 }, touch)));
        list.append(item);
      });
      if (!K[listKey].length) list.append(h("p", { class: "pr-empty", text: "Nothing saved yet. Write " + what.toLowerCase() + " on an offer and press Save as a preset, or add one here." }));
    };
    draw();
    return card(h("span", { class: "grow" }, title),
      h("div", { class: "pr-tpl-row" }, h("button", { class: "btn sm primary", type: "button", html: IC.plus + "New preset", onclick: () => { K[listKey].push({ id: "op-" + Date.now().toString(36), name: "New preset", body: { en: "", ar: "" } }); touch(); draw(); } })),
      list);
  };
  body.append(presetsCard("Saved payment terms", "terms", "defaultTerms", "Payment terms"), presetsCard("Saved notes", "notes", "defaultNotes", "Notes"));
}

/** A short line for the presentations list: "3 items · 57,000.00 EGP incl. VAT". */
function offerSummary(d) {
  const o = normalizeOffer(d && d.price); if (!o.on || !o.lines.length) return "";
  const t = offerTotals(o), c = L(o.currency);
  return o.lines.length + (o.lines.length === 1 ? " item" : " items") + " · " + fmtMoney(t.total) + (c ? " " + c : "") + (t.vatOn ? " incl. VAT" : "");
}

export { quickOfferCard, offerData, priceCard, offerKitPanel, offerSummary, offerKit };
