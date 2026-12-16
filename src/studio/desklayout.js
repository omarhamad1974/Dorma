/* ================= DESKTOP AND TABLET LAYOUT (site) =================
   Applies a section's `desk` settings (desklayoutmodel.js) to the section the renderer built, whatever its type:
   - split: the heading, eyebrow, intro and filters move into a sticky column, the cards or list into the column beside it;
   - bento: the cards sit in a grid with one big tile;
   - tablet: columns of the cards and picture-beside for chapters and About (all in desklayout.css, from the data attributes set here).
   Nothing is changed for a section with no desk settings. The words and their entrance animations are untouched: elements are moved, not rebuilt. */
import { normalizeDesk, deskIsPlain, resolveSide, COLLECTION, BENTO } from './desklayoutmodel';
import './desklayout.css';

export function applyDeskLayout(sec, el, sections) {
  if (!el || !sec || deskIsPlain(sec.desk)) return;
  const d = normalizeDesk(sec.desk);
  if (d.bento && BENTO[sec.type]) { const g = el.querySelector(BENTO[sec.type]); if (g) { g.setAttribute("data-dl-coll", ""); el.setAttribute("data-dl-bento", ""); } }
  if (d.tabletCols) { const c = el.querySelector(BENTO[sec.type] || COLLECTION[sec.type] || ":not(*)"); if (c) { c.setAttribute("data-dl-coll", ""); el.setAttribute("data-dl-tc", d.tabletCols); } }
  if (d.tabletPic) el.setAttribute("data-dl-tp", d.tabletPic);
  const side = resolveSide(sec, sections), sel = COLLECTION[sec.type];
  if (!side || !sel) return;
  const coll = el.querySelector(sel); if (!coll) return;
  const host = coll.parentElement; if (!host || !el.contains(host)) return;
  const kids = [...host.children], at = kids.indexOf(coll);
  if (at < 1) return;                                            // nothing above the cards: there is no heading column to make
  const head = document.createElement("div"), main = document.createElement("div");
  head.className = "dl-head"; main.className = "dl-main";
  kids.slice(0, at).forEach(n => head.append(n));
  kids.slice(at).forEach(n => main.append(n));
  host.append(head, main);
  host.classList.add("dl-split", "dl-side-" + side); host.style.setProperty("--dl-head", d.ratio + "fr"); host.style.setProperty("--dl-main", (100 - +d.ratio) + "fr");
  el.setAttribute("data-dl-split", side);
}
