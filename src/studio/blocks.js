/* ================= REUSABLE BLOCKS · MODEL =================
   Pure helpers (no DOM; tested in tests/blocks.test.ts).

   A block is a saved section: { id:"b-xxxxxx", name, group, note, section:{ type, ...its settings }, savedAt }.
   Blocks live in cfg.blocks and are made from a template (TEMPLATES below: photo grid, cards, image and text, questions…),
   or saved from any section on a page ("Save as block").

   A block goes on a page or a modal in one of two ways:
   - Linked: the page holds { id, type:"block", blockId, anchor?, hidden? }. The site shows the saved block, so editing it
     under Blocks, flows and modals → Blocks changes every page that uses it. The placement keeps its own label and Shown / Hidden.
   - Copy: the block's section is copied onto the page and edited there, on its own.
   expandBlocks() swaps every linked placement for the saved section before the site draws a page. */
/* The section defaults (data.js SECTION_BLANK), handed over by data.js so this file imports nothing
   (proposals.js and seo.js use it too, and data.js imports proposals.js). */
let SECTION_BLANK = {};
export function setSectionBlanks(b) { SECTION_BLANK = b || {}; }

const A = (type = "none", target = "") => ({ type, target });
const rid = (p) => p + "-" + Math.random().toString(36).slice(2, 8);
const clone = (o) => JSON.parse(JSON.stringify(o));
const P = (v) => (v && typeof v === "object" ? v.en || v.ar || "" : String(v ?? ""));

/** Groups shown in the template gallery and the Blocks list. */
export const BLOCK_GROUPS = [
  ["photos", "Photos"], ["services", "Services"], ["news", "News"], ["video", "Video"], ["cards", "Cards and lists"], ["text", "Text and pictures"], ["questions", "Questions"],
  ["people", "People and clients"], ["numbers", "Numbers and steps"], ["action", "Calls to action"], ["mine", "Saved from pages"]
];
export const groupName = (id) => (BLOCK_GROUPS.find((g) => g[0] === id) || [id, "Other"])[1];

const card = (title, text, extra = {}) => ({ media: "", icon: "", kicker: "", title, text, tag: "", button: { label: "", action: A() }, whole: false, ...extra });
const q = (title, text) => ({ title, text });
const T2 = (en, ar) => ({ en, ar });
/* The services list (Agency and Print & Production), as agreed in the services restructure of 3 Dec 2026.
   Each service opens its page; each group's More opens the group's modal. Change any of it in the studio. */
const svc = (en, ar, page, sub = false) => ({ title: T2(en, ar), text: "", action: A("page", page), icon: "", media: "", sub });
export const DORMA_SERVICES = () => [
  { title: T2("Dorma Agency", "دورما للدعاية"), text: "", icon: "", media: "", button: { label: T2("More", "المزيد"), action: A("modal", "md-agency-services") },
    items: [svc("Creative & Design", "الإبداع والتصميم", "creative-design"), svc("Digital Marketing", "التسويق الرقمي", "digital-marketing"), svc("Events Management", "إدارة الفعاليات", "event-logistics")] },
  { title: T2("Print & Production", "الطباعة والتصنيع"), text: "", icon: "", media: "", button: { label: T2("More", "المزيد"), action: A("modal", "md-nbqje7") },
    items: [svc("Printing & Finishing", "الطباعة والتشطيبات", "printing-finishing"), svc("Production", "الإنتاج", "production-services"),
      svc("Signage & Display Units", "اللافتات ووحدات العرض", "signage-displays", true), svc("Booth Design & Production", "تصميم وتنفيذ أجنحة المعارض", "booth-production", true),
      svc("Giveaways", "الهدايا والمنتجات الدعائية", "giveaways", true)] }
];

/* Every template starts from the section's own defaults (SECTION_BLANK) and adds sample words to replace.
   No invented clients, numbers or results: samples say what goes where. */
export const TEMPLATES = [
  { id: "gallery-filter", group: "photos", type: "gallery", label: "Photo grid with filters", hint: "Fills itself from Library categories, with a filter button per category. Click a photo to enlarge it.",
    make: () => ({ title: "Our work", source: "library", filterBy: "category", layout: "grid", cols: 4, ratio: "1/1", lightbox: true }) },
  { id: "gallery-masonry", group: "photos", type: "gallery", label: "Masonry photo wall", hint: "Natural photo heights, three columns, captions under each photo. You pick the photos.",
    make: () => ({ title: "Gallery", source: "pick", filterBy: "tag", layout: "masonry", cols: 3, captions: "below", lightbox: true }) },
  { id: "gallery-mosaic", group: "photos", type: "gallery", label: "Mosaic (one big photo)", hint: "The first photo is large, the rest fill around it. Good for a featured project.",
    make: () => ({ title: "Featured project", source: "pick", filterBy: "none", layout: "mosaic", cols: 4, ratio: "1/1", lightbox: true }) },
  { id: "cards-3", group: "cards", type: "cards", label: "Three cards", hint: "Picture, heading, text and a button on each card.",
    make: () => ({ title: "What we offer", cols: 3, style: "boxed", items: [card("First card", "One or two lines about it."), card("Second card", "One or two lines about it."), card("Third card", "One or two lines about it.")] }) },
  { id: "cards-4-icons", group: "cards", type: "cards", label: "Four cards with icons", hint: "Small icon on top instead of a picture. Good for services or values.",
    make: () => ({ title: "Why work with us", cols: 4, style: "outline", align: "center", items: [1, 2, 3, 4].map((n) => card("Point " + n, "A short line.")) }) },
  { id: "cards-overlay", group: "cards", type: "cards", label: "Picture cards (text over the picture)", hint: "Big pictures with the heading on top. Each card can open a page or modal.",
    make: () => ({ title: "Explore", cols: 3, style: "overlay", ratio: "4/5", items: [card("First", "", { whole: true }), card("Second", "", { whole: true }), card("Third", "", { whole: true })] }) },
  { id: "cards-filter", group: "cards", type: "cards", label: "Cards with filter buttons", hint: "Give each card a tag; buttons above filter the cards.",
    make: () => ({ title: "Projects", cols: 3, style: "plain", filters: true, items: [card("Project one", "", { tag: "Print" }), card("Project two", "", { tag: "Events" }), card("Project three", "", { tag: "Print" })] }) },
  { id: "features", group: "cards", type: "features", label: "Feature list (icons and short lines)", hint: "A tidy grid of short items with icons.",
    make: () => ({ title: "What's included", cols: 3, items: [1, 2, 3].map((n) => ({ title: "Item " + n, text: "", icon: "" })) }) },
  { id: "image-left", group: "text", type: "imageText", label: "Picture left, text right", hint: "Heading, text, bullet points and a button beside a picture.",
    make: () => ({ side: "left", bullets: ["First point", "Second point"], button: { label: "Learn more", action: A() } }) },
  { id: "image-right", group: "text", type: "imageText", label: "Text left, picture right", hint: "The same, mirrored. Alternate the two down a page.",
    make: () => ({ side: "right", button: { label: "Get in touch", action: A("modal", "md-quote") } }) },
  { id: "image-third", group: "text", type: "imageText", label: "Small picture (1/3) beside the text", hint: "The picture takes a third of the row, the text two thirds.",
    make: () => ({ side: "left", split: "33", ratio: "1/1" }) },
  { id: "image-big", group: "text", type: "imageText", label: "Large picture with a short text", hint: "Picture takes most of the width.",
    make: () => ({ side: "left", split: "60", ratio: "16/9" }) },
  { id: "article", group: "text", type: "article", label: "Text article", hint: "Paragraphs with headings, links and pictures.", make: () => ({}) },
  { id: "photo", group: "photos", type: "photo", label: "Image, page width", hint: "One picture on its own. Choose its size (small, medium, large, page or full), shape and filter.", make: () => ({}) },
  { id: "photo-medium", group: "photos", type: "photo", label: "Image, medium (half the page)", hint: "One picture, half the page wide, centred. Full width on phones.", make: () => ({ width: "medium", ratio: "4/3", mask: "rounded" }) },
  { id: "photo-small", group: "photos", type: "photo", label: "Image, small (a third)", hint: "A small picture, a third of the page, e.g. a badge or a product shot.", make: () => ({ width: "small", ratio: "1/1", mask: "rounded", fit: "contain" }) },
  { id: "photo-full", group: "photos", type: "photo", label: "Image, full width (edge to edge)", hint: "One wide picture from edge to edge of the screen.", make: () => ({ width: "full", ratio: "21/9" }) },
  { id: "video", group: "video", type: "video", label: "YouTube video", hint: "Paste a YouTube link. Shows a cover and a play button; YouTube loads only when pressed.", make: () => ({ width: "narrow" }) },
  { id: "video-head", group: "video", type: "video", label: "YouTube video with a heading", hint: "Heading and a short line above the video, page width.", make: () => ({ eyebrow: T2("Video", "فيديو"), title: T2("See how we work", "شاهد كيف نعمل"), width: "page" }) },
  { id: "video-short", group: "video", type: "video", label: "YouTube Short (tall)", hint: "A tall 9:16 video, small and centred. Full width on phones.", make: () => ({ width: "small", ratio: "9/16" }) },
  { id: "services-columns", group: "services", type: "services", label: "Services: two columns (Agency, Print & Production)", hint: "Both groups side by side, each service a row that opens its page. Filled with Dorma's services.",
    make: () => ({ layout: "columns", groups: DORMA_SERVICES() }) },
  { id: "services-cards", group: "services", type: "services", label: "Services as cards", hint: "A heading per group and a card per service; sub-services as small links on their card.",
    make: () => ({ layout: "cards", groups: DORMA_SERVICES() }) },
  { id: "services-tiles", group: "services", type: "services", label: "Services: one big tile per group", hint: "A tall picture tile per group with its services listed; the tile opens the group's More.",
    make: () => ({ layout: "tiles", showPics: true, showText: false, groups: DORMA_SERVICES() }) },
  { id: "news-slider", group: "news", type: "blog", label: "News slider (for the Home page)", hint: "One story at a time with a big picture and an effect between stories. Moves on by itself, swipes on phones.",
    make: () => ({ title: T2("Latest news", "آخر الأخبار"), style: "slider", limit: 5, filters: false, effect: "fade" }) },
  { id: "news-slider-featured", group: "news", type: "blog", label: "Featured stories slider", hint: "Only the posts you mark Featured, with a wipe between them.",
    make: () => ({ title: T2("Featured", "مميز"), style: "slider", pick: "featured", limit: 6, filters: false, effect: "wipe", height: "s" }) },
  { id: "news-page", group: "news", type: "blog", label: "News page layout", hint: "The featured story with the latest beside it, then a row per category, then the earlier posts.",
    make: () => ({ title: T2("News & Insights", "الأخبار والمقالات"), style: "magazine", limit: 0, filters: true }) },
  { id: "news-cards", group: "news", type: "blog", label: "Latest three posts as cards", hint: "Three cards, newest first. Good under a service or on the About page.",
    make: () => ({ title: T2("Latest posts", "أحدث المقالات"), style: "grid", limit: 3, filters: false }) },
  { id: "faq", group: "questions", type: "faq", label: "Questions and answers", hint: "Click a question to open its answer. Search engines can show them as rich results.",
    make: () => ({ items: [q("What do you offer?", "Write the answer here."), q("How long does it take?", "Write the answer here."), q("How do I ask for a quote?", "Write the answer here.")] }) },
  { id: "faq-2col", group: "questions", type: "faq", label: "Questions in two columns, with search", hint: "For a longer list.",
    make: () => ({ cols: 2, search: true, open: "none", items: [1, 2, 3, 4, 5, 6].map((n) => q("Question " + n + "?", "Write the answer here.")) }) },
  { id: "accordion", group: "questions", type: "accordion", label: "Accordion with pictures", hint: "Rows that open to text, a picture and a More button.",
    make: () => ({ eyebrow: "Details", items: [1, 2, 3].map((n) => ({ title: "Row " + n, tags: [], text: "", media: "", more: { label: "", action: A() } })) }) },
  { id: "team", group: "people", type: "team", label: "Team", hint: "Photo, name, role and an optional link per person.",
    make: () => ({ items: [1, 2, 3, 4].map((n) => ({ media: "", name: "Name " + n, role: "Role", text: "", link: { label: "", action: A() } })) }) },
  { id: "logo-wall", group: "people", type: "logoWall", label: "Logo wall", hint: "Client or partner logos from the Library, grey until hovered.",
    make: () => ({ title: "Trusted by", items: [] }) },
  { id: "logo-marquee", group: "people", type: "logoWall", label: "Scrolling logos", hint: "Logos slide past in a loop.",
    make: () => ({ style: "marquee", items: [] }) },
  { id: "quotes", group: "people", type: "quotes", label: "Testimonials", hint: "Quotes with a name and company.",
    make: () => ({ items: [{ quote: "Write what the client said.", name: "Name", role: "Company" }] }) },
  { id: "steps", group: "numbers", type: "steps", label: "Steps (how it works)", hint: "Numbered steps along a line.",
    make: () => ({ items: [q("Brief", "Tell us what you need."), q("Design", "We share ideas and samples."), q("Produce", "We print and build it."), q("Deliver", "On site, on time.")] }) },
  { id: "steps-cards", group: "numbers", type: "steps", label: "Steps as cards", hint: "Each step in its own box.",
    make: () => ({ style: "cards", cols: 3, items: [q("First", ""), q("Second", ""), q("Third", "")] }) },
  { id: "stats", group: "numbers", type: "stats", label: "Numbers band", hint: "Big counting numbers with labels. Use real figures only.",
    make: () => ({ items: [{ label: "Label", value: 10, suffix: "+", decimals: 0, meter: 50 }] }) },
  { id: "cta", group: "action", type: "cta", label: "Heading and button", hint: "A short invitation with one big button.", make: () => ({}) },
  { id: "logo", group: "action", type: "logo", label: "Logo (size and position)", hint: "The logo at any size, aligned left, centre or right, with an entrance.", make: () => ({}) },
  { id: "contact", group: "action", type: "contact", label: "Contact form", hint: "Messages go to Studio → Inbox.", make: () => ({}) }
];
export const templateById = (id) => TEMPLATES.find((t) => t.id === id) || null;
/** Template id → section type, for the picker drawings (typepick.js). */
export const TEMPLATE_TYPES = Object.fromEntries(TEMPLATES.map((t) => [t.id, t.type]));

/** A fresh section from a template: its type's defaults, then the template's sample content. */
export function sectionFromTemplate(tid) {
  const t = templateById(tid); if (!t) return null;
  const base = SECTION_BLANK[t.type] ? SECTION_BLANK[t.type]() : {};
  return { id: rid("s"), type: t.type, ...base, ...clone(t.make()) };
}

/** Saves a block made from a template, or from a section (a copy: the original stays as it was). Returns the block. */
export function addBlock(cfg, { template = "", section = null, name = "", group = "" } = {}) {
  cfg.blocks = Array.isArray(cfg.blocks) ? cfg.blocks : [];
  const t = template ? templateById(template) : null;
  let sec = section ? clone(section) : t ? sectionFromTemplate(template) : null;
  if (!sec || sec.type === "block") return null;
  delete sec.hidden; sec.id = rid("s");
  const b = { id: rid("b"), name: name || (t ? t.label : P(sec.title) || P(sec.eyebrow) || "Saved section"), group: group || (t ? t.group : "mine"), note: "", section: sec, savedAt: new Date().toISOString() };
  let n = 2; const base = P(b.name); while (cfg.blocks.some((x) => P(x.name) === P(b.name))) b.name = base + " (" + n++ + ")";
  cfg.blocks.push(b); return b;
}
/** A linked placement of a block, for a page or modal's sections. */
export const placement = (blockId) => ({ id: rid("s"), type: "block", blockId });
/** A copy of a block's section, to edit on one page only (keeps the placement's id, label and Shown / Hidden). */
export function copyOf(block, from = null) {
  const s = clone(block.section); s.id = from && from.id ? from.id : rid("s");
  if (from) { if (from.anchor) s.anchor = from.anchor; if (from.hidden) s.hidden = true; if (from.previewOnly) s.previewOnly = true; }
  return s;
}
export const blockById = (cfg, id) => ((cfg && cfg.blocks) || []).find((b) => b && b.id === id) || null;

/** The section a placement shows on the site (null when its block was deleted). */
export function resolvePlacement(cfg, s) {
  if (!s || s.type !== "block") return s;
  const b = blockById(cfg, s.blockId); if (!b || !b.section || b.section.type === "block") return null;
  const out = { ...b.section, id: s.id, _block: b.id };
  if (s.anchor) out.anchor = s.anchor;
  out.hidden = !!s.hidden || !!b.section.hidden;
  if (s.previewOnly) out.previewOnly = true;
  return out;
}
const expandList = (cfg, list) => (Array.isArray(list) ? list.map((s) => resolvePlacement(cfg, s)).filter(Boolean) : list);
/** The settings with every linked block swapped for its saved section, for drawing the site. The input is not changed. */
export function expandBlocks(cfg) {
  if (!cfg || cfg.__blocks || !Array.isArray(cfg.pages)) return cfg;
  const has = (l) => Array.isArray(l) && l.some((s) => s && s.type === "block");
  const pages = cfg.pages.some((p) => p && has(p.sections)), modals = (cfg.modals || []).some((m) => m && has(m.sections));
  const out = { ...cfg, __blocks: true };
  if (pages) out.pages = cfg.pages.map((p) => (p && has(p.sections) ? { ...p, sections: expandList(cfg, p.sections) } : p));
  if (modals) out.modals = cfg.modals.map((m) => (m && has(m.sections) ? { ...m, sections: expandList(cfg, m.sections) } : m));
  return out;
}

/** Where a block is placed: [{ kind:"page"|"modal", id, title, section }]. */
export function blockUses(cfg, blockId) {
  const out = [];
  (cfg.pages || []).forEach((p) => (p && p.sections || []).forEach((s) => { if (s && s.type === "block" && s.blockId === blockId) out.push({ kind: "page", id: p.id, title: P(p.title) || p.id, section: s.id, hidden: !!s.hidden }); }));
  (cfg.modals || []).forEach((m) => (m && m.sections || []).forEach((s) => { if (s && s.type === "block" && s.blockId === blockId) out.push({ kind: "modal", id: m.id, title: m.name || P(m.title) || m.id, section: s.id, hidden: !!s.hidden }); }));
  return out;
}
/** Placements whose block no longer exists (for the health check). */
export function brokenPlacements(cfg) {
  const out = [];
  const look = (list, where, go) => (list || []).forEach((s) => { if (s && s.type === "block" && !blockById(cfg, s.blockId)) out.push({ where, go: { ...go, section: s.id }, section: s }); });
  (cfg.pages || []).forEach((p) => p && look(p.sections, "Page: " + (P(p.title) || p.id), { panel: "pages", sel: p.id }));
  (cfg.modals || []).forEach((m) => m && look(m.sections, "Modal: " + (m.name || P(m.title) || m.id), { panel: "modals", sel: m.id }));
  return out;
}
/** Deleting a block: each linked place becomes a copy, so no page loses content. Returns how many places were copied. */
export function deleteBlock(cfg, blockId) {
  const b = blockById(cfg, blockId); if (!b) return 0; let n = 0;
  const fix = (list) => (list || []).forEach((s, i) => { if (s && s.type === "block" && s.blockId === blockId) { list[i] = copyOf(b, s); n++; } });
  (cfg.pages || []).forEach((p) => p && fix(p.sections)); (cfg.modals || []).forEach((m) => m && fix(m.sections));
  cfg.blocks = cfg.blocks.filter((x) => x !== b);
  return n;
}
/** A duplicate of a block under a new name (not linked anywhere yet). */
export function duplicateBlock(cfg, blockId) {
  const b = blockById(cfg, blockId); if (!b) return null;
  return addBlock(cfg, { section: b.section, name: P(b.name) + " copy", group: b.group });
}

/* ---------- page starters: a new page made of templates in one go ---------- */
export const PAGE_STARTERS = [
  { id: "portfolio", label: "Portfolio page (hero, photo grid with filters, call to action)", parts: ["gallery-filter", "cta"] },
  { id: "about", label: "About page (hero, image and text, numbers, team, logos)", parts: ["image-left", "stats", "team", "logo-wall"] },
  { id: "services2", label: "Services page (hero, cards, steps, questions, quote form)", parts: ["cards-3", "steps", "faq", "@quote"] },
  { id: "faqpage", label: "Questions page (hero, questions, contact form)", parts: ["faq-2col", "contact"] },
  { id: "landing", label: "Landing page (hero, image and text twice, testimonials, call to action)", parts: ["image-left", "image-right", "quotes", "cta"] },
  { id: "eventpage", label: "Event page (hero, picture and text, steps, photo mosaic, call to action)", parts: ["image-big", "steps-cards", "gallery-mosaic", "cta"] },
  { id: "contactpage", label: "Contact page (hero, picture and text, questions, contact form)", parts: ["image-right", "faq", "contact"] },
  { id: "newspage", label: "News page (hero, news page layout, call to action)", parts: ["news-page", "cta"] },
  { id: "teampage", label: "Team page (hero, team, numbers, testimonials)", parts: ["team", "stats", "quotes"] }
];
/** The sections of a page starter, after its hero. "@quote" is the quote request form. */
export function starterSections(id) {
  const st = PAGE_STARTERS.find((x) => x.id === id); if (!st) return [];
  return st.parts.map((p) => (p === "@quote" ? { id: rid("s"), type: "quote", ...SECTION_BLANK.quote() } : sectionFromTemplate(p))).filter(Boolean);
}
/* ---------- Photo grid and questions: pure parts (blocksite.js draws them) ---------- */
const words = (v) => String(P(v) || "").trim();
/** The photos a grid shows: picked ones, or every picture in the chosen Library categories (newest first). Pure. */
export function galleryPhotos(cfg, sec) {
  const lib = cfg.media || [], tagOk = (m) => !sec.onlyTag || (m && (m.tags || []).some((t) => P(t).toLowerCase() === words(sec.onlyTag).toLowerCase()));
  let list;
  if (sec.source === "library") {
    const cats = Array.isArray(sec.categories) ? sec.categories : [];
    list = lib.filter((m) => m && (m.kind === "image" || m.kind === "video") && !m.hidden && (!cats.length || cats.includes(m.category)) && tagOk(m))
      .slice().sort((a, b) => String(b.added || "").localeCompare(String(a.added || "")))
      .map((m) => ({ media: m.id, caption: P(m.alt) || P(m.label) || "", tag: "", m }));
  } else {
    list = (sec.photos || []).filter((p) => p && !p.hidden && p.media).map((p) => ({ ...p, m: lib.find((x) => x && x.id === p.media) || null })).filter((p) => tagOk(p.m) || !sec.onlyTag);
  }
  const lim = +sec.limit || 0; if (lim > 0) list = list.slice(0, lim);
  return list;
}
/** The filter value of one photo: its own filter word, else (by tag) its first Library tag, or (by category) its Library category. */
export function photoKey(p, by) {
  if (by === "tag") return words(p.tag) || (p.m && (p.m.tags || []).map(P).find(Boolean)) || "";
  return words(p.tag) || (p.m && p.m.category) || "";
}
/** FAQPage structured data for search engines (Pages → section → "Tell search engines…"). Pure. */
export function faqJsonLd(secs) {
  const qs = []; (secs || []).forEach((s) => { if (s && s.type === "faq" && !s.hidden && s.schema !== false) (s.items || []).forEach((it) => { if (it && !it.hidden && P(it.title) && P(it.text))
    qs.push({ "@type": "Question", name: P(it.title), acceptedAnswer: { "@type": "Answer", text: P(it.text).replace(/\*([^*]+)\*/g, "$1") } }); }); });
  return qs.length ? { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: qs } : null;
}

