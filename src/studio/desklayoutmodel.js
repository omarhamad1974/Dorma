/* ================= DESKTOP AND TABLET LAYOUT: the plain rules (no DOM, so tests can import it) =================
   Pages → a section → More options → Desktop and tablet layout. Stored on the section as `desk`:
     split      ""      the heading sits over the content (as before)
                "start" the heading column is on the start side, content beside it (the end side in Arabic)
                "end"   the heading column is on the end side
                "alt"   starts on one side and switches sides on every "alt" section of the page
     ratio      "35" (default), "30" or "40": the share of the row the heading column takes
     bento      one big tile and smaller ones around it (cards, features, team, news, service cards)
     tabletCols ""      automatic, or "1" "2" "3": columns of the cards on tablets (768–1099px)
     tabletPic  ""      automatic (picture and text stack), or "beside": chapters and About keep picture and text side by side on tablets
   The split and the bento only apply from 1100px wide; phones are never changed. */

export const DESK_MIN = 1100;                       // px: the split and the bento start here
export const TABLET = [768, DESK_MIN - 1];          // px: the tablet rules apply in this range
export const RATIOS = ["30", "35", "40"];
export const SPLITS = ["start", "end", "alt"];

/** What each section type puts its cards or list in (selector inside the section) and which of those can be a bento. */
export const COLLECTION = {
  grid: ".grid-cards", features: ".ft-grid", services: ".sv", cards: ".bk-cards", team: ".bk-team", steps: ".bk-steps",
  blog: ".grid-cards", quotes: ".qt-grid"
};
export const BENTO = {
  grid: ".grid-cards", features: ".ft-grid", services: ".sv-cgrid", cards: ".bk-cards", team: ".bk-team", blog: ".grid-cards"
};
export const supportsSplit = type => Object.prototype.hasOwnProperty.call(COLLECTION, type);
export const supportsBento = type => Object.prototype.hasOwnProperty.call(BENTO, type);

/** A clean copy of a section's `desk` settings: unknown or empty values become the defaults. */
export function normalizeDesk(d) {
  const o = d && typeof d === "object" ? d : {};
  return {
    split: SPLITS.includes(o.split) ? o.split : "",
    ratio: RATIOS.includes(String(o.ratio)) ? String(o.ratio) : "35",
    bento: o.bento === true,
    tabletCols: ["1", "2", "3"].includes(String(o.tabletCols)) ? String(o.tabletCols) : "",
    tabletPic: o.tabletPic === "beside" ? "beside" : ""
  };
}

/** True when the settings change nothing (so the section is left exactly as it was). */
export const deskIsPlain = d => { const n = normalizeDesk(d); return !n.split && !n.bento && !n.tabletCols && !n.tabletPic; };

/** Which side the heading column takes for one section: "start", "end" or "" (no split).
    "alt" counts the visible "alt" sections of the same page in order: the first is on the start side, the next on the end side… */
export function resolveSide(sec, sections) {
  const d = normalizeDesk(sec && sec.desk);
  if (d.split !== "alt") return d.split;
  const alts = (Array.isArray(sections) ? sections : []).filter(s => s && !s.hidden && normalizeDesk(s.desk).split === "alt");
  const i = alts.findIndex(s => s.id === sec.id);
  return i > 0 && i % 2 === 1 ? "end" : "start";
}
