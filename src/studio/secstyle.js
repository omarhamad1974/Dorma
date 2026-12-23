/* ================= ONE KEY, TWO JOBS: sec.style =================
   Some section types have a "Style" list (Logo wall: grid / scrolling row, Cards, Steps, Tabs, Numbers, Clients, Blog
   posts, Call to action) saved as words in sec.style. A section's own Look (colours, sizes, spacing) is saved in the
   same key as { custom, accent, pad, … }. Switching the Look to Custom used to wipe the Style (a scrolling logo row
   turned into a grid), so the Style now moves inside the Look as style.kind. Pure: no DOM. */
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
/** The section's Style word ("marquee", "cards"…), wherever it is kept. "" = none chosen. */
export function styleKind(sec) {
  const s = sec && sec.style;
  return typeof s === 'string' ? s : isObj(s) && typeof s.kind === 'string' ? s.kind : '';
}
/** The section's own Look as an object to write to, keeping the Style word. */
export function lookStyle(sec) {
  if (!isObj(sec.style)) { const kind = styleKind(sec); sec.style = kind ? { kind } : {}; }
  return sec.style;
}
/** Sets the Style word without touching the section's own Look. */
export function setStyleKind(sec, kind) {
  if (isObj(sec.style)) { if (kind) sec.style.kind = kind; else delete sec.style.kind; }
  else if (kind) sec.style = kind; else delete sec.style;
}
