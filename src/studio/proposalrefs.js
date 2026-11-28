/* ================= PROPOSAL REFERENCES AND FINANCIAL PDF (pure logic) =================
   Reference groups: named sets of pictures, videos, PDFs and video links (for example "Digital Printing References"),
   saved once in the studio (Store.draft.proposalKit.refGroups) and added to as many proposals as needed. A proposal
   keeps its own copy of each group it shows (data.refs), so editing or archiving a saved group never changes a
   proposal the client already has; the studio offers "Update from the saved group" when the two differ.
   Each group in a proposal shows its own title, or the proposal's general title ("References"); groups in a row that
   use the general title share one heading.
   The financial proposal is one optional PDF per proposal (data.financial). It is uploaded with a hard-to-guess name
   and kept out of the Library, so it is only reachable from that proposal's link.
   Nothing here touches the page. */

const T = (en = "", ar = "") => ({ en, ar });
const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
const txOf = v => isObj(v) ? { en: String(v.en ?? ""), ar: String(v.ar ?? "") } : T(typeof v === "string" ? v : "", "");
const hasTx = v => !!(v && (v.en || v.ar));
const httpsOk = u => { try { const x = new URL(String(u)); return x.protocol === "https:" ? x.href : ""; } catch { return ""; } };

/** Largest PDF the studio uploads: the storage bucket's limit per file (Supabase free plan allows up to 50 MB). */
const PDF_MAX_BYTES = 26214400;
/** Above this a PDF still uploads, but the studio suggests making it smaller (phones on mobile data). */
const PDF_BIG_BYTES = 10 * 1048576;

/* ---------- library items ---------- */
const PDF_RE = /\.pdf(?:$|[?#])/i;
/** A library item that is a PDF: the new "pdf" kind, or an older "article" whose file or link is a .pdf. */
function isPdf(m) {
  if (!isObj(m)) return false;
  if (m.kind === "pdf") return true;
  return m.kind === "article" && [m.path, m.url, m.ext, m.link].some(u => typeof u === "string" && PDF_RE.test(u));
}
/** What a reference shows as: image, video (a file), embed (YouTube or Vimeo), pdf, or link. "" = can't be shown. */
function refKind(m) {
  if (!isObj(m)) return "";
  if (isPdf(m)) return "pdf";
  if (m.kind === "image") return "image";
  if (m.kind === "video") return m.embed ? "embed" : "video";
  if (m.kind === "article") return "link";
  return "";
}
/** Library kinds a reference group can hold. */
const REF_KINDS = ["image", "video", "pdf", "article"];

/** Pages in a PDF, read from its bytes without a PDF library: the page tree's /Count, else the page objects. 0 = unknown. */
function pdfPages(bytes) {
  let s = "";
  try {
    const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, Array.from(u8.subarray(i, i + 0x8000)));
  } catch { return 0; }
  if (!s.startsWith("%PDF")) return 0;
  let count = 0;
  for (const m of s.matchAll(/\/Type\s*\/Pages\b[^>]*?\/Count\s+(\d+)|\/Count\s+(\d+)[^>]*?\/Type\s*\/Pages\b/g)) count = Math.max(count, +(m[1] || m[2]) || 0);
  if (count) return count;
  return (s.match(/\/Type\s*\/Page(?![a-zA-Z])/g) || []).length;
}

/** "3.4 MB" / "420 KB" (Arabic: "3.4 ميغابايت"). */
function fmtSize(b, lang = "en") {
  const n = +b || 0; if (!n) return "";
  const ar = lang === "ar";
  if (n >= 1048576) return (n / 1048576).toFixed(n >= 10485760 ? 0 : 1) + (ar ? " ميغابايت" : " MB");
  return Math.max(1, Math.round(n / 1024)) + (ar ? " كيلوبايت" : " KB");
}
/** "PDF · 12 pages · 3.4 MB" in English or Arabic. */
function pdfMeta(m, lang = "en") {
  const pages = +(m && m.pages) || 0, ar = lang === "ar";
  return ["PDF", pages ? (ar ? (pages === 1 ? "صفحة واحدة" : pages === 2 ? "صفحتان" : pages + (pages <= 10 ? " صفحات" : " صفحة")) : pages + (pages === 1 ? " page" : " pages")) : "", fmtSize(m && m.bytes, lang)].filter(Boolean).join(" · ");
}

/* ---------- entries, groups ---------- */
/** One reference: a library item {media:id} or a video link {link:"https://…", title}. null when unusable. */
function normalizeEntry(e) {
  if (typeof e === "string" && e) return { media: e };
  if (!isObj(e)) return null;
  if (typeof e.media === "string" && e.media) return { media: e.media };
  const link = httpsOk(e.link);
  return link ? { link, title: txOf(e.title) } : null;
}
const entries = v => (Array.isArray(v) ? v : []).map(normalizeEntry).filter(Boolean);
const entryKey = e => e.media ? "m:" + e.media : "l:" + e.link;
/** Adds library ids to a list of entries, skipping ones already there. Returns how many were added. */
function addMedia(list, ids) {
  let n = 0; (ids || []).forEach(id => { if (id && !list.some(e => e.media === id)) { list.push({ media: id }); n++; } }); return n;
}

const newId = (p = "rg") => p + "-" + Math.random().toString(36).slice(2, 8);
/** A saved group in the studio: name (studio list), title the client sees, intro line, items, archived. */
function normalizeGroup(g) {
  const src = isObj(g) ? g : {};
  return { id: typeof src.id === "string" && src.id ? src.id : newId(), name: typeof src.name === "string" ? src.name : "",
    title: txOf(src.title), intro: txOf(src.intro), items: entries(src.items), archived: src.archived === true,
    updated: typeof src.updated === "string" ? src.updated : "" };
}
const normalizeGroups = v => (Array.isArray(v) ? v : []).filter(isObj).map(normalizeGroup);
/** A new saved group. */
function newGroup(name = "", now = new Date().toISOString()) {
  return normalizeGroup({ id: newId(), name, title: T(name, ""), intro: T(), items: [], updated: now });
}

/** One group as shown in a proposal: copied from a saved group (from) or made in the proposal. */
function normalizeBlock(b) {
  const src = isObj(b) ? b : {};
  return { id: typeof src.id === "string" && src.id ? src.id : newId("rb"), from: typeof src.from === "string" ? src.from : "",
    titleMode: src.titleMode === "general" ? "general" : "own", title: txOf(src.title), intro: txOf(src.intro), items: entries(src.items),
    took: typeof src.took === "string" ? src.took : "" };
}
const normalizeBlocks = v => (Array.isArray(v) ? v : []).filter(isObj).map(normalizeBlock);
/** A proposal's copy of a saved group. The group's title is used when it has one, else the general title. */
function blockFromGroup(g, now = new Date().toISOString()) {
  const s = normalizeGroup(g), title = s.title; // a group without a title shows the proposal's general title
  return normalizeBlock({ from: s.id, titleMode: hasTx(title) ? "own" : "general", title, intro: s.intro, items: JSON.parse(JSON.stringify(s.items)), took: now });
}
/** True when the saved group's title, intro or items differ from the proposal's copy. */
function blockDiffers(block, group) {
  if (!block || !group) return false;
  const g = normalizeGroup(group), b = normalizeBlock(block), title = g.title;
  const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  return !same(b.items.map(entryKey), g.items.map(entryKey)) || !same(b.intro, g.intro) || (b.titleMode === "own" && !same(b.title, title));
}
/** Takes the saved group's items, intro and title again, keeping the proposal's title choice. */
function refreshBlock(block, group, now = new Date().toISOString()) {
  const fresh = blockFromGroup(group, now);
  return { ...normalizeBlock(block), title: fresh.title, intro: fresh.intro, items: fresh.items, took: now };
}
/** A saved group made from a proposal's group, to reuse it in other proposals. */
function groupFromBlock(block, name, now = new Date().toISOString()) {
  const b = normalizeBlock(block);
  return normalizeGroup({ id: newId(), name: name || b.title.en || b.title.ar || "References", title: b.titleMode === "own" ? b.title : T(), intro: b.intro, items: JSON.parse(JSON.stringify(b.items)), updated: now });
}
/** Which proposals show a copy of a saved group. */
const proposalsWithGroup = (rows, gid) => (rows || []).filter(r => r && isObj(r.data) && normalizeBlocks(r.data.refs).some(b => b.from === gid));

/** The groups a proposal shows, with headings: a group's own title, or the general title once for groups in a row
    that use it. Groups with nothing to show are left out. */
function refSections(blocks, general, lib) {
  const has = e => e.link || (lib ? !!lib(e.media) : true);
  let prevGeneral = false;
  return normalizeBlocks(blocks).map(b => ({ ...b, items: b.items.filter(has) })).filter(b => b.items.length).map(b => {
    const own = b.titleMode === "own" && hasTx(b.title);
    const heading = own ? b.title : (prevGeneral ? null : txOf(general));
    prevGeneral = !own;
    return { id: b.id, heading, intro: b.intro, items: b.items };
  });
}

/* ---------- copies of library items ----------
   A proposal keeps a small copy of every library item its references use (data.lib), so a picture or PDF just added
   to the Library shows to the client straight away, before the site is published, and still shows if it is later
   removed from the Library. The published Library's own item is used when there is one. */
const COPY_KEYS = ["id", "kind", "label", "title", "caption", "alt", "path", "url", "ext", "embed", "link", "bytes", "pages", "cover", "w", "h", "overlay"];
function libCopies(media, blocks, more = []) {
  const all = new Map((media || []).filter(isObj).map(m => [m.id, m])), want = [];
  const add = id => { const m = all.get(id); if (m && !want.includes(m)) { want.push(m); if (typeof m.cover === "string" && m.cover) add(m.cover); } };
  normalizeBlocks(blocks).forEach(b => b.items.forEach(e => { if (e.media) add(e.media); }));
  more.forEach(add);
  return want.map(m => JSON.parse(JSON.stringify(Object.fromEntries(COPY_KEYS.filter(k => m[k] != null && m[k] !== "").map(k => [k, m[k]])))));
}
/** Fresh copies from the Library, keeping older copies of items no longer in the Library (so the client still sees
    them), and dropping copies the references don't use any more. */
function refreshCopies(media, blocks, old) {
  const fresh = libCopies(media, blocks), have = new Set(fresh.map(m => m.id));
  const kept = (Array.isArray(old) ? old : []).filter(m => isObj(m) && m.id && !have.has(m.id));
  const all = [...fresh, ...kept], byId = new Map(all.map(m => [m.id, m])), used = new Set();
  const use = id => { const m = byId.get(id); if (m && !used.has(id)) { used.add(id); if (typeof m.cover === "string" && m.cover) use(m.cover); } };
  normalizeBlocks(blocks).forEach(b => b.items.forEach(e => { if (e.media) use(e.media); }));
  return all.filter(m => used.has(m.id));
}
/** The site's library with a proposal's copies added for items it doesn't have. */
function withCopies(media, copies) {
  const list = Array.isArray(media) ? media : [], ids = new Set(list.map(m => m && m.id));
  return [...list, ...(Array.isArray(copies) ? copies : []).filter(m => isObj(m) && m.id && !ids.has(m.id))];
}

/* ---------- financial proposal ---------- */
function normalizeFinancial(f) {
  const src = isObj(f) ? f : {};
  return { url: httpsOk(src.url), path: typeof src.path === "string" ? src.path : "", name: typeof src.name === "string" ? src.name : "",
    bytes: +src.bytes > 0 ? +src.bytes : 0, pages: +src.pages > 0 ? Math.round(+src.pages) : 0,
    title: txOf(src.title), note: txOf(src.note), header: src.header !== false };
}
/** A hard-to-guess file name for a financial PDF, so its address can't be guessed from the client's name. */
function financialFileName(slug, rnd = Math.random) {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789"; let tail = "";
  for (let i = 0; i < 10; i++) tail += chars[Math.floor(rnd() * chars.length) % chars.length];
  return (String(slug || "client").replace(/[^a-z0-9-]/g, "").slice(0, 40) || "client") + "-financial-" + tail;
}

export { PDF_MAX_BYTES, PDF_BIG_BYTES, REF_KINDS, isPdf, refKind, pdfPages, fmtSize, pdfMeta, normalizeEntry, entries, entryKey, addMedia,
  normalizeGroup, normalizeGroups, newGroup, normalizeBlock, normalizeBlocks, blockFromGroup, blockDiffers, refreshBlock, groupFromBlock,
  proposalsWithGroup, refSections, libCopies, refreshCopies, withCopies, normalizeFinancial, financialFileName, httpsOk };
