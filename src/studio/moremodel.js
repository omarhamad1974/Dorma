/* Pure helpers for the Moving strip and Tile grid sections (moresections.js); no DOM, tested in tests/moresections.test.ts. */
const P = (v) => (v && typeof v === 'object' ? v.en || v.ar || '' : String(v ?? ''));
const visible = (list) => (Array.isArray(list) ? list : []).filter((x) => x && typeof x === 'object' && !x.hidden);

/** The strip's entries: the ones typed in, or the Library pictures smartfill picked (source "library"). */
export function stripItems(sec) {
  if (sec && (sec.source === 'library' || (Array.isArray(sec.smartIds) && sec.smartIds.length && !visible(sec.items).some((it) => it.media || P(it.text).trim() || it.icon)))) return (Array.isArray(sec.smartIds) ? sec.smartIds : []).map((id) => ({ media: id, text: '', icon: '', action: { type: 'none', target: '' } }));
  return visible(sec && sec.items).filter((it) => it.media || P(it.text).trim() || it.icon);
}

/** Tile sizes: s small 1x1, w wide 2x1, t tall 1x2, l large 2x2, f full row. */
export const TILE_SIZES = ['s', 'w', 't', 'l', 'f'];
const PATTERN = ['l', 's', 's', 't', 'w', 's', 's', 'w', 's', 'l', 't', 's'];
/** Each tile's size: its own, or from the pattern when it is "Automatic". */
export const tileSizes = (items) => items.map((it, i) => (TILE_SIZES.includes(it && it.size) ? it.size : PATTERN[i % PATTERN.length]));
