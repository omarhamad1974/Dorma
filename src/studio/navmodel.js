/* ================= STUDIO WAYFINDING · MODEL =================
   Pure helpers behind the phone navigation (phonenav.js): no DOM, so they can be tested.
   - changeList: what is different between the draft and the live site, in plain words, each with where to edit it.
   - searchIndex / searchFind: one search over the studio's tabs and everything in the site (pages, sections,
     modals, flows and their items, blog posts, library), with common words such as "font" or "email" leading
     to the right tab.
   - Recent and pinned places: small lists kept in this browser, newest first.
   A "go" is where to take the editor: { panel, sel?, section?, open? } (the same shape as Health check and
   Missing images use, plus `open`, the title of a card to open once the tab is drawn). */

import { SECTION_TYPES } from './data';
import { withoutTest } from './testpage';
import { foldText, fuzzyFind } from './searchtext';
import { OLD_NAMES } from './tabinfo';

const isTx = v => !!v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).length > 0 && Object.keys(v).every(k => k === "en" || k === "ar");
const blank = x => x == null || (typeof x === "string" && !x.trim());
const P = v => isTx(v) ? (blank(v.en) ? String(v.ar ?? "") : String(v.en)) : (v == null ? "" : typeof v === "object" ? "" : String(v));
const both = v => isTx(v) ? [v.en, v.ar].filter(x => !blank(x)).join(" ") : P(v);
/* Opening an editor fills in empty defaults (an empty "flow under this section", a "default" background effect…).
   Those are not changes anyone made, so they are left out when comparing. */
function canon(v) {
  if (Array.isArray(v)) return v.map(canon);
  if (!v || typeof v !== "object") return v;
  const out = {};
  for (const k of Object.keys(v).sort()) {
    const c = canon(v[k]);
    if (c == null || c === "" || c === false || (Array.isArray(c) && !c.length) || (typeof c === "object" && !Array.isArray(c) && !Object.keys(c).length)) continue;
    if (k === "bgfx" && c.type === "default" && Object.keys(c).length === 1) continue;
    if (k === "flowUnder" && !c.flowId) continue;
    if (c && typeof c === "object" && !Array.isArray(c) && Object.keys(c).length === 1 && (c.align === "start" || c.mode === "default")) continue;
    out[k] = c;
  }
  return out;
}
const same = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));
const norm = s => foldText(s || "");

/* Short section type names: "Photo only (mask, opacity, filter)" → "Photo only". */
const typeName = t => { const T = SECTION_TYPES[t]; return T ? String(T.label).replace(/\s*\(.*$/, "") : ""; };
const secName = s => P(s && s.title) || P(s && s.eyebrow) || (s && s.slides && s.slides[0] && P(s.slides[0].title)) || typeName(s && s.type) || "Section";
const pageName = p => P(p && p.title) || (p && p.id) || "Page";
const modalName = m => (m && m.name) || P(m && m.title) || (m && m.id) || "Pop-up";
const flowName = f => (f && f.name) || (f && f.id) || "Flow";
const postName = p => P(p && p.title) || (p && (p.slug || p.id)) || "Post";
const mediaName = m => P(m && m.label) || (m && m.id) || "Library item";
const secGo = (p, s) => ({ panel: "pages", sel: p.id, section: s.id });

/* Settings that are one block each: which tab edits them. */
const KEY_PANEL = {
  site: ["site", "Site basics"], branches: ["branches", "Branches"], theme: ["theme", "Design"], colorMode: ["theme", "Colours"], motion: ["motion", "Motion"],
  loader: ["logo", "Loading screen"], bottomBar: ["bottomBar", "Phone bottom menu"], waButton: ["waButton", "WhatsApp button"], icons: ["icons", "Icon library"], categories: ["media", "Library categories"], styles: ["style", "Saved styles"],
  uploads: ["media", "Picture optimizing"], stock: ["stock", "Free stock photos settings"], mockups: ["mockups", "Product mockups"], ai: ["ai", "AI writer settings"], glossary: ["glossary", "Approved wording"],
  proposalKit: ["proposals", "Proposal templates"], backups: ["backups", "Backup settings"], health: ["health", "Health check settings"],
  libIgnore: ["media", "Library"], catMoved: ["media", "Library"], libLinks: ["media", "Dorma’s folders"], sysTake: ["categories", "Taken from Dorma X"]
};
const SKIP_KEYS = new Set(["version", "contentVersion"]);

/** Compares a list of things with ids: what was added, removed or changed (and moved, when only the order differs). */
function diffList(a = [], b = []) {
  const A = new Map((a || []).filter(Boolean).map(x => [x.id, x])), B = new Map((b || []).filter(Boolean).map(x => [x.id, x]));
  const added = [], removed = [], changed = [];
  A.forEach((x, id) => { if (!B.has(id)) added.push(x); else if (!same(x, B.get(id))) changed.push([x, B.get(id)]); });
  B.forEach((x, id) => { if (!A.has(id)) removed.push(x); });
  const order = (a || []).filter(x => x && B.has(x.id)).map(x => x.id).join("|") !== (b || []).filter(x => x && A.has(x.id)).map(x => x.id).join("|");
  return { added, removed, changed, moved: order };
}

/**
 * What changed in the draft since the last Publish, as a short list for people:
 * [{ kind: "added"|"removed"|"changed"|"moved", what, where, go }]. `where` is the studio area in words.
 */
function changeList(draft, live) {
  const D = withoutTest(draft) || {}, L = withoutTest(live) || {}, out = [];
  const add = (kind, what, where, go) => out.push({ kind, what, where, go });
  if (!live) { add("changed", "Everything (nothing has been published yet)", "Whole site", { panel: "pages" }); return out; }

  const pg = diffList(D.pages, L.pages);
  pg.added.forEach(p => add("added", "Page “" + pageName(p) + "”", "Pages", { panel: "pages", sel: p.id }));
  pg.removed.forEach(p => add("removed", "Page “" + pageName(p) + "”", "Pages", { panel: "pages" }));
  pg.changed.forEach(([p, old]) => {
    const sd = diffList(p.sections, old.sections);
    sd.added.forEach(s => add("added", "Section “" + secName(s) + "”", "Page " + pageName(p), secGo(p, s)));
    sd.removed.forEach(s => add("removed", "Section “" + secName(s) + "”", "Page " + pageName(p), { panel: "pages", sel: p.id }));
    sd.changed.forEach(([s, o]) => add("changed", (s.hidden !== o.hidden ? (s.hidden ? "Hid section “" : "Showed section “") : "Section “") + secName(s) + "”", "Page " + pageName(p), secGo(p, s)));
    if (sd.moved) add("moved", "Sections reordered", "Page " + pageName(p), { panel: "pages", sel: p.id });
    const { sections: a, ...restA } = p, { sections: b, ...restB } = old;
    if (!same(restA, restB)) add("changed", "Page settings (title, menu, address)", "Page " + pageName(p), { panel: "pages", sel: p.id });
  });
  if (pg.moved) add("moved", "Menu order of pages", "Pages", { panel: "outline" });

  const md = diffList(D.modals, L.modals);
  md.added.forEach(m => add("added", "Pop-up “" + modalName(m) + "”", "Pop-ups", { panel: "modals", sel: m.id }));
  md.removed.forEach(m => add("removed", "Pop-up “" + modalName(m) + "”", "Pop-ups", { panel: "modals" }));
  md.changed.forEach(([m]) => add("changed", "Pop-up “" + modalName(m) + "”", "Pop-ups", { panel: "modals", sel: m.id }));

  const fl = diffList(D.flows, L.flows);
  fl.added.forEach(f => add("added", "Flow “" + flowName(f) + "”", "Flows", { panel: "flows", sel: f.id }));
  fl.removed.forEach(f => add("removed", "Flow “" + flowName(f) + "”", "Flows", { panel: "flows" }));
  fl.changed.forEach(([f]) => add("changed", "Flow “" + flowName(f) + "”", "Flows", { panel: "flows", sel: f.id }));

  const po = diffList(D.posts, L.posts);
  po.added.forEach(p => add("added", "Blog post “" + postName(p) + "”", "Blog", { panel: "blog", sel: p.id }));
  po.removed.forEach(p => add("removed", "Blog post “" + postName(p) + "”", "Blog", { panel: "blog" }));
  po.changed.forEach(([p]) => add("changed", "Blog post “" + postName(p) + "”", "Blog", { panel: "blog", sel: p.id }));

  const me = diffList(D.media, L.media);
  const n = (k, list) => list.length === 1 ? k + " “" + mediaName(list[0]) + "”" : list.length + " " + k.toLowerCase() + "s";
  if (me.added.length) add("added", n("Library item", me.added), "Library", { panel: "media" });
  if (me.removed.length) add("removed", n("Library item", me.removed), "Library", { panel: "media" });
  if (me.changed.length) add("changed", n("Library item", me.changed.map(x => x[0])), "Library", { panel: "media" });

  const done = new Set(["pages", "modals", "flows", "posts", "media"]), seen = new Set();
  [...new Set([...Object.keys(D), ...Object.keys(L)])].forEach(k => {
    if (done.has(k) || SKIP_KEYS.has(k) || same(D[k], L[k])) return;
    const [panel, label] = KEY_PANEL[k] || ["site", k.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, c => c.toUpperCase())];
    if (seen.has(label)) return; seen.add(label);
    add("changed", label, "Settings", { panel });
  });
  return out;
}

/* ---------- one search for the whole studio ---------- */
/* Words people use for things that live in a settings tab. */
const PANEL_WORDS = {
  davinci: "thumbs up thumbs down like dislike what you don't like never again da vinci davinci maker make new section designs new page style new carousel new flow whole page surprise me idea link generate create templates claude paid free دافنشي تصميم جديد قالب قوالب",
  theme: "colour color colours colors palette palettes pop hover colour blind colourblind 60 30 10 tint shade dark light mode accent background text colours", logo: "logo brand mark svg",
  site: "coming soon spotlight site title brand header footer languages arabic english home page breadcrumbs numbering", motion: "page changes page transition between pages curtain ink wipe animation motion speed slide duration transition entrance timing smooth scrolling lenis paragraphs line by line split text",
  style: "global style styles saved styles look preview site style custom look reset to site style make site default custom places", text: "text fonts font type typography title titles heading headings sizes size arabic titles list items",
  iconLook: "icons icon colour color colours icon size service icons title icons أيقونات", buttons: "buttons button glow flow buttons flow colours",
  pictures: "pictures images photos filter overlay captions caption masks reveal hover brightness grain enlarge viewer zoom pinch photoswipe lightbox", layout: "spacing layout width padding sections background effect section moving shapes blob morph line draws",
  cards: "cards card corners radius padding shadow look hover short descriptions list items linked pictures",
  headerMenu: "header button call to action header menu navigation links full-screen menu burger",  media: "library pictures images photos videos upload pdf music categories",
  missing: "missing images placeholders", stock: "find photos stock unsplash pexels", mockups: "product mockups mockup mug t-shirt tshirt notebook roll-up rollup stand business cards flyer brochure bag sign billboard put logo on product photo نموذج كوب", icons: "icons svg upload import free icon sets logos", bottomBar: "phone bottom menu bar sticky tab bar dock mobile buttons call whatsapp quick links", waButton: "whatsapp button floating round green chat bubble corner wa.me واتساب زر", flows: "flows steps strip items",
  printCosts: "print price calculator costs cost estimate estimator offset digital click plate pulls paper price per square metre large format margin vat profit quote job حساب سعر الطباعة تكلفة أوفست ديجيتال هامش الربح",
  printForms: "3d order form booklet configurator print order forms business cards brochures flyers booklets envelopes instant quote price rates quantity finishing paper size نماذج طلب الطباعة أسعار بطاقات بروشورات",
  branches: "branches branch locations location offices address addresses map google maps pin directions opening working hours find us فروع الفروع العنوان الخريطة",
  needs: "client needs solutions solution finder by need by service situations what clients want request a quote button حلول احتياجات العملاء",
  categories: "categories category services service tree sub-services sub services service icons icon colours colour color each service library folders make from this خدمات فئات أيقونات", modals: "modals popup popups window", pages: "pages sections", carousels: "every carousel slides hero slides slider timing transition slow zoom", blog: "blog posts news articles",
  import: "import markdown file", ai: "ai write writing gemini", replace: "replace everywhere find and replace change word sentence rename wording whole site all pages استبدال تغيير كلمة",
  glossary: "glossary dictionary terms wording service names closing lines sign-off avoid words tone قاموس مصطلحات", aiArchive: "ai archive", proposals: "presentations proposals offers showcase clients", portfolio: "portfolio pdf company profile brochure booklet print bleed crop marks illustrator client work بورتفوليو سابقة أعمال ملف الشركة", clients: "clients leads customers contacts logins sign-in companies",
  dish: "dish of the day plates team tasks to do board notes ideas chat assign guest upload link طبق اليوم مهام أفكار ملاحظات", social: "social posts linkedin facebook instagram captions one click quick make everything news post pictures designs video ai", socialCal: "calendar plan", socialVideo: "video reel maker", socialTemplates: "video templates reel wide portrait landscape vertical services quick make video", carouselLib: "carousel carousels hero slider slides timeline template ads only linked reuse saved carousel شرائح كاروسيل", socialCarousel: "carousel swipe slides pdf linkedin document instagram", pipeline: "sales pipeline deals board leads won lost quote follow up next step crm", campaignResults: "campaign results tagged link utm visits tracking analytics qr code statistics", contentPlan: "content plan pillars topics divisions print agency articles posts generator file md import approve review calendar chatgpt خطة المحتوى محاور موضوعات", campaigns: "campaign builder brief launch offer landing page promotion season marketing plan",
  socialSaved: "saved", socialSet: "social settings hashtags", health: "health check broken links problems", seo: "seo search google sharing static pages pre-render sitemap description share picture", backups: "backups versions restore history",
  inbox: "inbox messages enquiries contact", inboxSet: "form settings email thanks", outline: "outline tree structure", connections: "connections links buttons what opens"
};
const clip = (s, n = 400) => { s = String(s || ""); return s.length > n ? s.slice(0, n) : s; };
/** Visitor text inside an object (titles, paragraphs, labels), English and Arabic, for matching only. */
function textIn(o, depth = 0, out = []) {
  if (!o || depth > 4 || out.length > 40) return out;
  if (Array.isArray(o)) { o.forEach(x => textIn(x, depth + 1, out)); return out; }
  if (typeof o !== "object") return out;
  if (isTx(o)) { out.push(both(o)); return out; }
  for (const [k, v] of Object.entries(o)) {
    if (typeof v === "string" && /^(title|eyebrow|lede|text|label|detail|body|caption|quote|summary|sub|subtitle|kicker|name)$/.test(k) && !/^</.test(v)) out.push(v);
    else if (v && typeof v === "object") textIn(v, depth + 1, out);
  }
  return out;
}

/**
 * Everything the studio can take you to, for search. Each entry: { label, where, kind, go, words }.
 * @param panels  [[key,label]] (PANELS in admin.js) and groups [[key,label,icon,[keys]]] for the tab names.
 */
function searchIndex(D, panels = [], groups = []) {
  const out = [], push = (label, where, kind, go, words = "") => out.push({ label, where, kind, go, words: norm(label + " " + words) });
  const groupLabel = k => { const g = groups.find(x => x[3].includes(k)); return g ? g[1] : ""; };
  panels.forEach(([k, l]) => push(l, groupLabel(k), "Tab", { panel: k }, [PANEL_WORDS[k], OLD_NAMES[k]].filter(Boolean).join(" ")));
  (D && D.pages || []).forEach(p => {
    push(pageName(p), "Page · #" + p.id, "Page", { panel: "pages", sel: p.id }, p.id);
    (p.sections || []).forEach(s => push(secName(s), "Page " + pageName(p), typeName(s.type) ? "Section · " + typeName(s.type) : "Section", secGo(p, s), clip(textIn(s).join(" ")) + " " + (P(s.anchor) || "")));
  });
  (D && D.modals || []).forEach(m => {
    push(modalName(m), "Pop-up", "Pop-up", { panel: "modals", sel: m.id }, clip(textIn({ title: m.title, text: m.text, kicker: m.kicker }).join(" ")));
    (m.sections || []).forEach(s => push(secName(s), "Pop-up " + modalName(m), "Section", { panel: "modals", sel: m.id, section: s.id }, clip(textIn(s).join(" "))));
  });
  (D && D.flows || []).forEach(f => {
    push(flowName(f), "Flow", "Flow", { panel: "flows", sel: f.id });
    (f.items || []).forEach(it => { const l = P(it.label); if (l) push(l, "Flow " + flowName(f), "Flow item", { panel: "flows", sel: f.id, open: l }, P(it.detail)); });
  });
  (D && D.posts || []).forEach(p => push(postName(p), "Blog", "Blog post", { panel: "blog", sel: p.id }, clip(both(p.excerpt))));
  (D && D.media || []).filter(m => m && m.kind !== "scene").forEach(m => push(mediaName(m), "Library", m.kind === "pdf" ? "PDF" : m.kind === "video" ? "Video" : "Picture", { panel: "media", sel: m.id }, [m.category, m.path, both(m.caption)].filter(Boolean).join(" ")));
  return out;
}

/** Best matches first: the name itself beats words inside, the start of a word beats the middle. */
function searchFind(index, q, limit = 30) {
  const words = norm(q).split(" ").filter(Boolean); if (!words.length) return [];
  const scored = [];
  index.forEach(e => {
    const name = norm(e.label); let score = 0;
    for (const w of words) {
      if (name === w) score += 12; else if (name.startsWith(w)) score += 8; else if ((" " + name).includes(" " + w)) score += 6; else if (name.includes(w)) score += 4;
      else if ((" " + e.words).includes(" " + w)) score += 2; else if (e.words.includes(w)) score += 1; else return;
    }
    if (e.kind === "Tab") score += 1;
    scored.push([score, e]);
  });
  const exact = scored.sort((a, b) => b[0] - a[0]).slice(0, limit).map(x => x[1]);
  /* Few or no exact hits: add close spellings after them ("logoo", "colr", a half-typed Arabic word). */
  if (exact.length >= Math.min(limit, FUZZY_BELOW)) return exact;
  const have = new Set(exact);
  const more = fuzzyFind(index, q, FUZZY_KEYS, { limit: limit + exact.length }).filter(e => !have.has(e));
  return exact.concat(more).slice(0, limit);
}
/* Fuzzy pass: the name counts three times as much as the words inside. */
const FUZZY_BELOW = 6;
const FUZZY_KEYS = [{ name: "label", weight: 3 }, { name: "words", weight: 1 }];

/* ---------- recent and pinned places ---------- */
const goKey = g => g ? [g.panel, g.sel || "", g.section || "", g.open || ""].join("|") : "";
/** Adds a place to the top of the recent list (no duplicates), keeping the newest `max`. */
function pushRecent(list, place, max = 12) {
  if (!place || !place.go || !place.go.panel) return list || [];
  const k = goKey(place.go);
  return [{ ...place, at: place.at || Date.now() }, ...(list || []).filter(x => x && goKey(x.go) !== k)].slice(0, max);
}
const isPinned = (list, go) => (list || []).some(x => x && goKey(x.go) === goKey(go));
/** Pins a place, or unpins it if it is already pinned. At most `max` pins. */
function togglePin(list, place, max = 20) {
  const k = goKey(place && place.go);
  if (isPinned(list, place.go)) return (list || []).filter(x => goKey(x.go) !== k);
  return [...(list || []), { label: place.label, where: place.where || "", go: place.go }].slice(-max);
}
/** Drops places that point at things no longer in the draft (a removed page, flow or section). */
function stillThere(D, list) {
  const has = (arr, id) => (arr || []).some(x => x && x.id === id);
  return (list || []).filter(x => {
    const g = x && x.go; if (!g || !g.panel) return false;
    if (g.panel === "pages" && g.sel && !has(D.pages, g.sel)) return false;
    if (g.panel === "pages" && g.section) { const p = (D.pages || []).find(y => y.id === g.sel); if (!p || !has(p.sections, g.section)) return false; }
    if (g.panel === "modals" && g.sel && !has(D.modals, g.sel)) return false;
    if (g.panel === "flows" && g.sel && !has(D.flows, g.sel)) return false;
    if (g.panel === "blog" && g.sel && !has(D.posts, g.sel)) return false;
    if (g.panel === "carousels" && g.sel && !(D.pages || []).some(p => has(p.sections, g.sel))) return false;
    return true;
  });
}
const CHANGE_WORD = { added: "Added", removed: "Removed", changed: "Changed", moved: "Reordered" };

export { canon, changeList, diffList, searchIndex, searchFind, pushRecent, togglePin, isPinned, stillThere, goKey, CHANGE_WORD, KEY_PANEL };
