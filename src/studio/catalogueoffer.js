/* ================= STUDIO › PRESENTATIONS › CATALOGUE =================
   A presentation of kind "catalogue": the client opens the link, filters the catalogue's products, ticks the ones
   they want with quantities and sends the selection. It arrives in Clients and messages → Wish lists, marked with this
   presentation, the catalogue and the team member chosen here.
   The presentation keeps a copy of the catalogue (shop.js catalogueSnapshot) so it works before Publish and the
   client keeps seeing what was sent; "Update the client's copy" takes a new one. Model: shop.js, proposals.js. */
import { h, plain } from './core';
import { Store, Proposals, saveProposal, teamPeople, Team } from './store';
import { card, toast, openPanel, Admin } from './admin';
import { catalogueById, catalogueName, catalogueSnapshot, snapshotStale, catalogueProducts } from './shop';
import { proposalDefaults, normalizeProposal, newCode, applyKit } from './proposals';

const today = () => new Date().toISOString().slice(0, 10);
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
const when = t => { const d = Date.parse(t || ""); return isNaN(d) ? "" : new Date(d).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }); };

/** Takes a fresh copy of the catalogue into the presentation. false when the catalogue is gone. */
export function takeCopy(d, cat = catalogueById(Store.draft, d.catalogue.id)) {
  if (!cat) return false;
  d.catalogue.id = cat.id; d.catalogue.snap = catalogueSnapshot(Store.draft, cat);
  return true;
}

/** Presentations made from this catalogue (newest first). */
export const presentationsOf = catId => (Proposals.rows || []).filter(r => r.data && r.data.kind === "catalogue" && r.data.catalogue && r.data.catalogue.id === catId);

/** A new catalogue presentation for a client (a row from Clients) or a typed name; saved, switched off. */
export async function makeCataloguePresentation(cat, { client = null, name = "" } = {}) {
  const d = normalizeProposal(applyKit(proposalDefaults(today()), Store.draft.proposalKit), today());
  d.kind = "catalogue"; d.welcome = { en: "", ar: "" }; d.briefTemplate = "";
  if (client) { d.client.name = { en: client.name || "", ar: (client.data && client.data.name && client.data.name.ar) || "" };
    const lg = client.data && client.data.logo; if (lg && (lg.id || lg.src)) { d.client.logo = lg.id; d.client.logoSrc = lg.src; d.client.logoBg = lg.bg; } }
  else if (name) d.client.name = { en: name, ar: "" };
  takeCopy(d, cat);
  const me = Team.people && Team.people.length === 1 ? Team.people[0] : null;
  if (me) { d.catalogue.to = me.user_id; d.catalogue.toName = me.name || me.email; }
  const rows = Proposals.rows || (Proposals.rows = []);
  const r = { id: uuid(), slug: newCode(plain(d.client.name) || "catalogue", rows.map(x => x.slug)), data: d, status: "off", expires_on: null, searchable: false,
    client_id: client ? client.id : null, access: "link", created_at: new Date().toISOString() };
  rows.unshift(r);
  if (!(await saveProposal(r))) { toast(Proposals.message || "Couldn't make the presentation."); return null; }
  return r;
}

/** The catalogue card in a presentation's editor. */
export function catalogueCard(r, d, changed) {
  const C = d.catalogue, D = Store.draft, cats = D.catalogues || [];
  const box = h("div", { class: "fields" });
  const info = h("div");
  const draw = () => {
    info.textContent = "";
    const cat = catalogueById(D, C.id), snap = C.snap;
    if (!cat && !snap) { info.append(h("p", { class: "hint", text: cats.length ? "Choose the catalogue the client picks from." : "No catalogues yet. Make one in Pages and content → Catalogues." })); return; }
    const n = snap ? snap.products.length : 0;
    info.append(h("p", { class: "hint", text: snap ? "The client sees " + n + (n === 1 ? " product" : " products") + ", copied " + when(snap.at) + "." : "No copy yet." }));
    if (cat && snapshotStale(D, cat, snap)) info.append(h("p", { class: "role-note", text: "The catalogue changed since this copy (products, prices, words or look). The client still sees the older copy until you update it." }));
    if (cat && !catalogueProducts(D, cat).length) info.append(h("p", { class: "role-note", text: "This catalogue has no products to show (hidden and sample products are left out)." }));
    if (!cat && snap) info.append(h("p", { class: "role-note", text: "Its catalogue was deleted. The client still sees the copy." }));
    info.append(h("div", { class: "pr-actions" },
      cat ? h("button", { class: "btn sm primary", type: "button", text: "Update the client's copy", onclick: () => { takeCopy(d, cat); changed(); draw(); toast("The client now sees the catalogue as it is."); } }) : null,
      cat ? h("button", { class: "btn sm", type: "button", text: "Open the catalogue", onclick: () => { Admin.sel.catalogues = cat.id; openPanel("catalogues"); } }) : null,
      h("button", { class: "btn sm", type: "button", text: "Selections received", onclick: () => { Admin.wishFilter = { proposal: r.id }; openPanel("wishlists"); } })));
  };
  const pick = h("select", { id: "pr-cat-" + r.id.slice(0, 6) }, h("option", { value: "", text: "Choose a catalogue" }),
    ...cats.map(c => h("option", { value: c.id, selected: c.id === C.id || null, text: catalogueName(c) + " (" + (c.items || []).length + ")" })));
  pick.addEventListener("change", () => { const cat = catalogueById(D, pick.value); if (cat) takeCopy(d, cat); else { C.id = ""; C.snap = null; } changed(); draw(); });
  const people = h("select", { id: "pr-cat-to-" + r.id.slice(0, 6) }, h("option", { value: "", text: "Nobody in particular (everyone with Clients sees it)" }));
  const fillPeople = list => { list.forEach(p => people.append(h("option", { value: p.user_id, selected: p.user_id === C.to || null, text: (p.name || p.email) + " · " + p.role_name })));
    if (C.to && !list.some(p => p.user_id === C.to)) people.append(h("option", { value: C.to, selected: true, text: (C.toName || "Someone") + " (no longer in the team)" })); };
  teamPeople().then(fillPeople).catch(() => fillPeople([]));
  people.addEventListener("change", () => { C.to = people.value; const p = (Team.people || []).find(x => x.user_id === C.to); C.toName = p ? (p.name || p.email) : ""; changed(); });
  const guests = h("input", { type: "checkbox", id: "pr-cat-g-" + r.id.slice(0, 6) }); guests.checked = C.guests !== false;
  guests.addEventListener("change", () => { C.guests = guests.checked; changed(); });
  box.append(
    h("div", { class: "field wide" }, h("label", { for: pick.id, text: "Catalogue" }), pick, h("span", { class: "hint", text: "Prices, photos and words come from the products (one price everywhere). Change them in Products, then update the client's copy." })),
    h("div", { class: "field wide" }, h("label", { for: people.id, text: "Selections go to" }), people, h("span", { class: "hint", text: "The selection lands in Clients and messages → Wish lists marked for them (they need access to Clients). They can filter \"For me\"." })),
    h("label", { class: "toggle field wide", for: guests.id }, guests, h("span", { text: "Anyone with the link can send a selection (with their name). Off: only the client's sign-ins (set Who can open it to sign-in only)." })));
  draw();
  return card("Catalogue", box, info,
    h("p", { class: "hint", text: "The words around the selection (\"My selection\", \"Send my selection\"…) are set once in Pages and content → Catalogues → Words for clients." }));
}
