/* Library types: the filter chips (Images, Videos, Music, Animations, Documents, Scenes) and the badge each thumbnail wears.
   Pure and DOM-free so tests can import it. */

/** Filter groups, in chip order. "" = everything. Documents covers articles and PDFs. */
export const TYPE_GROUPS = [
  ["", "All", null],
  ["image", "Images", ["image"]],
  ["video", "Videos", ["video"]],
  ["audio", "Music", ["audio"]],
  ["lottie", "Animations", ["lottie"]],
  ["doc", "Documents", ["article", "pdf"]],
  ["model", "3D models", ["model"]],
  ["scene", "Scenes", ["scene"]],
];
const OLD = { article: "doc", pdf: "doc" }; // older saved filter values

/** The filter group a saved value means (unknown values fall back to All). */
export function typeGroup(v) { const k = OLD[v] || v || ""; return TYPE_GROUPS.some(g => g[0] === k) ? k : ""; }

/** Does a library item belong to a filter group? */
export function inTypeGroup(m, group) {
  const g = TYPE_GROUPS.find(x => x[0] === typeGroup(group));
  return !!m && (!g || !g[2] || g[2].includes(m.kind));
}

/** How many items of each group: { "": all, image: n, … }. */
export function typeCounts(list) {
  const n = Object.fromEntries(TYPE_GROUPS.map(g => [g[0], 0]));
  (list || []).forEach(m => { if (!m) return; n[""]++; const g = TYPE_GROUPS.find(x => x[2] && x[2].includes(m.kind)); if (g) n[g[0]]++; });
  return n;
}

/** The chips worth showing: All, every group that has items, and the one picked now (even if empty). */
export function typeChips(list, current = "") {
  const n = typeCounts(list), cur = typeGroup(current);
  return TYPE_GROUPS.filter(g => !g[0] || n[g[0]] > 0 || g[0] === cur).map(([v, label]) => ({ v, label, n: n[v], on: v === cur }));
}

/** 75 → "1:15", 3725 → "1:02:05". Empty for unknown or zero lengths. */
export function fmtDuration(sec) {
  const s = Math.round(+sec || 0); if (!isFinite(s) || s <= 0) return "";
  const hh = Math.floor(s / 3600), mm = Math.floor(s % 3600 / 60), ss = s % 60, p = n => String(n).padStart(2, "0");
  return hh ? hh + ":" + p(mm) + ":" + p(ss) : mm + ":" + p(ss);
}

/** What a thumbnail's badge says. icon = key into the studio's badge icons. */
export function badgeFor(m) {
  if (!m) return null;
  const len = fmtDuration(m.duration);
  switch (m.kind) {
    case "image": return { kind: "image", icon: "image", text: "", title: "Picture" };
    case "video": return { kind: "video", icon: "video", text: len || (m.embed ? (m.embed.provider === "vimeo" ? "Vimeo" : "YouTube") : ""), title: "Video" + (len ? ", " + len : "") };
    case "audio": return { kind: "audio", icon: "audio", text: len, title: "Music" + (len ? ", " + len : "") };
    case "pdf": return { kind: "pdf", icon: "doc", text: "PDF", title: "PDF document" };
    case "article": return { kind: "article", icon: "doc", text: "Article", title: "Article" };
    case "lottie": return { kind: "lottie", icon: "video", text: "Lottie", title: "Lottie animation" + (len ? ", " + len : "") };
    case "model": return { kind: "model", icon: "model", text: "3D", title: "3D model" };
    case "scene": return { kind: "scene", icon: "scene", text: "Scene", title: "Generated scene (placeholder)" };
    default: return null;
  }
}

/** Does this item still need its length read from the file? */
export const needsDuration = m => !!m && (m.kind === "video" || m.kind === "audio") && !m.embed && !(+m.duration > 0);
