/* ================= HIDE THE BUTTONS =================
   Pages → section → Icon, text, logo and button → "Hide the buttons", and the same switch on every card, row,
   chapter, item or person that has a button of its own, and on each carousel slide.
   - A section's switch hides its own buttons (e.g. "Request a quote"), its call-to-action button block and the
     buttons on its cards and items. On a hero carousel it also hides the flow buttons under every slide's text.
   - An item's switch hides that item's buttons only; a slide's switch hides the flow buttons under that slide's text.
   The words and actions stay saved, so switching it off brings the buttons back.
   Pure (no DOM, no imports): the field lists come in as an argument, so tests/hidebuttons.test.ts can check it.
   Used by extras.js hideParts (site), langcheck.js, health.js (links and connections) and previewparts.js (Edit on page). */

const isList = (f) => Array.isArray(f) && f[1] === 'list' && f[3] && Array.isArray(f[3].fields);
/** Keys of the button fields directly in a field list (not inside its lists). */
export const buttonKeys = (fields) => (fields || []).filter((f) => Array.isArray(f) && f[1] === 'button').map((f) => f[0]);
/** True when the field list has a switch of its own for its buttons. */
export const hasButtonSwitch = (fields) => (fields || []).some((f) => Array.isArray(f) && f[0] === 'hideButtons');

/**
 * Adds a "Hide the button(s)" switch to every list item that has a button field (cards, rows, chapters, people…),
 * once, right after the item's other hide switches. Run once on SECTION_TYPES (data.js).
 */
export function addButtonSwitches(types) {
  const visit = (fields) => (fields || []).forEach((f) => {
    if (!isList(f)) return;
    const inner = f[3].fields;
    const n = buttonKeys(inner).length;
    if (n && !hasButtonSwitch(inner)) {
      const sw = ['hideButtons', 'toggle', n > 1 ? 'Hide the buttons' : 'Hide the button', { hint: 'The button stays saved: switch this off to bring it back.' }];
      let at = -1; inner.forEach((g, i) => { if (Array.isArray(g) && /^hide/.test(String(g[0]))) at = i; });
      if (at >= 0) inner.splice(at + 1, 0, sw); else inner.push(sw);
    }
    visit(inner);
  });
  Object.values(types || {}).forEach((T) => T && visit(T.fields));
  return types;
}

/** A copy of obj with the buttons hidden where a switch says so (obj itself when nothing changes). */
function strip(obj, fields, all) {
  if (!obj || typeof obj !== 'object') return obj;
  const own = all || !!obj.hideButtons;
  let out = obj;
  const set = (k, v) => { if (out === obj) out = { ...obj }; out[k] = v; };
  (fields || []).forEach((f) => {
    if (!Array.isArray(f)) return;
    const [k, kind, , o] = f;
    if (kind === 'button') { const b = obj[k]; if (own && b && typeof b === 'object' && b.label) set(k, { ...b, label: '' }); }
    else if (kind === 'list' && o && Array.isArray(o.fields) && Array.isArray(obj[k])) {
      let changed = false;
      const arr = obj[k].map((it) => { const c = strip(it, o.fields, own); if (c !== it) changed = true; return c; });
      if (changed) set(k, arr);
    }
  });
  return out;
}

/**
 * The section as visitors get it, with hidden buttons taken out (the saved settings are not changed).
 * types: SECTION_TYPES. A carousel slide whose buttons are hidden gets noFlow:true (site.js leaves its flow out).
 */
export function hideButtons(sec, types) {
  if (!sec || typeof sec !== 'object') return sec;
  const T = types && types[sec.type];
  let s = strip(sec, T ? T.fields : [], false);
  if (sec.hideButtons && sec.ctaBlock && typeof sec.ctaBlock === 'object' && sec.ctaBlock.show) {
    if (s === sec) s = { ...sec };
    s.ctaBlock = { ...sec.ctaBlock, show: false };
  }
  if (Array.isArray(sec.slides) && (sec.hideButtons || sec.slides.some((x) => x && x.hideButtons))) {
    if (s === sec) s = { ...sec };
    s.slides = (s.slides || sec.slides).map((x) => (x && typeof x === 'object' && (sec.hideButtons || x.hideButtons) ? { ...x, noFlow: true } : x));
  }
  return s;
}

/**
 * True when a place in the settings is a button that "Hide the buttons" hides: an action or label of a button
 * (an object with a label) or of the call-to-action block, with the switch on its holder or any object around it,
 * or a carousel slide's flow when the slide or its carousel hides its buttons.
 * path: [{ k, v }…] from the top of the settings (as health.js walk gives it).
 */
export function buttonHiddenAt(path) {
  if (!Array.isArray(path) || path.length < 2) return false;
  const objs = path.map((x) => x && x.v);
  const last = path[path.length - 1];
  // a slide's own flow
  if (last && last.k === 'flowId' && path.length >= 3) {
    const slide = objs[path.length - 2], list = path[path.length - 3];
    if (list && list.k === 'slides' && slide && typeof slide === 'object') return !!slide.hideButtons || !!(objs[path.length - 4] && objs[path.length - 4].hideButtons);
  }
  // find the button: the nearest object holding a label with an action, or the ctaBlock
  let bi = -1;
  for (let i = path.length - 1; i >= 1; i--) {
    const v = objs[i];
    if (path[i].k === 'ctaBlock') { bi = i; break; }
    if (v && typeof v === 'object' && !Array.isArray(v) && 'label' in v && 'action' in v && !('title' in v) && !('media' in v)) { bi = i; break; }
  }
  if (bi < 1) return false;
  for (let i = bi - 1; i >= 0; i--) { const v = objs[i]; if (v && typeof v === 'object' && !Array.isArray(v) && v.hideButtons) return true; }
  return false;
}

/** True when a slide's flow is hidden (the slide or its carousel hides its buttons). */
export const slideFlowHidden = (sec, slide) => !!(slide && (slide.hideButtons || slide.noFlow)) || !!(sec && sec.hideButtons);
