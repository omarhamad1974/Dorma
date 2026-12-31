/* ================= LIBRARY COUNTS AND PICTURE SIZE (plain helpers) =================
   What the Library's category drop-down says next to each category: how many files it holds (with every category under
   it) and how many of its pictures and videos are marked For the website (webmark.js). Also the Small / Medium / Large
   picture size of the Library grid, remembered in this browser. Pure: no DOM. Used by catdrop.js, admin.js, smartpanel.js. */
import { isMarked } from './webmark';

/** Only pictures and videos can go on the site, so only they count towards the mark. */
const canMark = (m) => !!m && (m.kind === 'image' || m.kind === 'video');

/** { files, pics, marked } of a list of Library items. */
export function markCounts(list) {
  const pics = (list || []).filter(canMark);
  return { files: (list || []).length, pics: pics.length, marked: pics.filter(isMarked).length };
}

/** none = no picture is marked, some, all, or '' when there is nothing to mark. */
export const markState = (n) => (!n || !n.pics ? '' : !n.marked ? 'none' : n.marked < n.pics ? 'some' : 'all');

/** The same in words: "6 of 24 for the website". */
export const markWords = (n) => (!n || !n.pics ? 'no pictures' : n.marked + ' of ' + n.pics + ' for the website');

/** The filters of the Library that are on, and how to switch them off. How the list is sorted is not a filter. */
const FILTERS = { cat: '', kind: '', q: '', use: '', mark: '', div: '', hidden: false, social: false, dupes: false };
export const filtersOn = (lib) => Object.keys(FILTERS).filter((k) => (lib[k] || FILTERS[k]) !== FILTERS[k]).length;
export const clearFilters = (lib) => Object.assign(lib, FILTERS);

/** The Library grid's sizes: [id, name, narrowest card in px]. */
export const LIB_SIZES = [['s', 'Small', 104], ['m', 'Medium', 180], ['l', 'Large', 290]];
const SIZE_KEY = 'dorma.libSize';
export const cleanSize = (v) => (LIB_SIZES.some((z) => z[0] === v) ? v : 'm');
export const libSize = () => { try { return cleanSize(localStorage.getItem(SIZE_KEY)); } catch { return 'm'; } };
export const setLibSize = (v) => { try { localStorage.setItem(SIZE_KEY, cleanSize(v)); } catch { /* storage blocked */ } };
export const sizePx = (v) => Number(LIB_SIZES.find((z) => z[0] === cleanSize(v))[2]);
