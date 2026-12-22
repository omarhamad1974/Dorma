/* ================= WHERE EACH SLIDE'S PICTURE COMES FROM =================
   A temporary helper for the editor (Pages and content → Hero slides → Every carousel → Show each picture's category):
   carousels show a small label with the picture's Library category, its name and whether it is marked For the website, so it is clear which folder it came from.
   It is remembered in this browser only (localStorage), never saved with the site and never published. It shows only
   in the draft previews and to signed-in editors on the live site: visitors never see it.
   Pure rules (tested in tests/piclabels.test.ts); drawn by piclabelsite.js. */
import { catChain, labelOf } from './libcats';
import { isMarked } from './webmark';

const KEY = 'dorma.picLabels';
export const picLabelsOn = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
export function setPicLabels(on) { try { if (on) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch { /* storage blocked */ } }
/** storage event: was it this switch? (key is null when all storage was cleared) */
export const isPicLabelKey = (key) => key === KEY || key === null;

/** {category, name, marked} of a Library item: "Printing › Boxes", its own name and its For the website mark. Null when the picture isn't in the Library. */
export function pictureSource(cfg, mid) {
  const m = mid && ((cfg && cfg.media) || []).find((x) => x && x.id === mid); if (!m) return null;
  const chain = catChain(cfg, m.category);
  const category = chain.length ? chain.reverse().map((c) => labelOf(c) || c.id).join(' › ') : m.category || 'No category';
  return { category, name: labelOf(m), marked: isMarked(m) };
}
