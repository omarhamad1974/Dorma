import { h } from './core';
import './sourcepick.css';

/* ================= STUDIO: PICK A SOURCE FROM A DROP-DOWN =================
   Create posts, One click, Video maker and Post maker all start from something on the site (a page, section, post, slider or flow).
   One drop-down grouped by kind (Pages, Sections, Blog posts …) replaces the long scrolling list, so the panel stays short.
   items: [{ key, group, label, hint?, disabled? }]. onPick(key) runs when the person chooses. */
function sourceSelect(items, { value = "", placeholder = "Choose…", label = "Pick from the site", onPick, empty = "Nothing matches." } = {}) {
  const sel = h("select", { class: "src-select", "aria-label": label });
  if (!items.length) { sel.append(h("option", { value: "", text: empty })); sel.disabled = true; return sel; }
  const has = items.some((i) => i.key === value);
  sel.append(h("option", { value: "", text: placeholder, selected: !has, disabled: has }));
  let grp = null, og = null;
  items.forEach((i) => {
    if (i.group && i.group !== grp) { grp = i.group; og = h("optgroup", { label: grp }); sel.append(og); }
    if (!i.group) og = null;
    const o = h("option", { value: i.key, text: i.label + (i.hint ? " · " + i.hint : ""), selected: i.key === value, disabled: !!i.disabled });
    (og || sel).append(o);
  });
  sel.addEventListener("change", () => { const k = sel.value; if (k && onPick) onPick(k); });
  return sel;
}
export { sourceSelect };
