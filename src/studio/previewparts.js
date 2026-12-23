/* ================= LIVE PREVIEW · ADD, DUPLICATE, HIDE AND DELETE (model) =================
   While "Edit on page" is on, a tap in the preview picks a part. This file works out what that tap can act on,
   from the smallest to the largest:
     a part      (a heading, a paragraph, a button, a picture)   → hide it or take it away
     an item     (a card, a row, a slide, a person, a flow item)  → add one after it, duplicate, hide, delete
     the section (or a placed saved block)                        → add one above or below, duplicate, hide, delete
   Nested lists give one level per list ("Column 2", then "Card 1" inside it).
   Every change goes through the studio's Undo. Pure: no DOM and no studio imports, so it can be tested. */

const P = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v.en || v.ar || '' : String(v ?? ''));
const copyJson = (v) => JSON.parse(JSON.stringify(v));
const rid = (p) => p + '-' + Math.random().toString(36).slice(2, 8);
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/** Parts of a section that have a "hide" switch already (Pages → section → Icon, text, logo and button). */
export const SECTION_HIDE = { title: 'hideTitle', eyebrow: 'hideSub', num: 'hideSub', text: 'hideText', lede: 'hideText' };
/* Buttons (a slot with a parent): the holder's hideButtons switch (hidebuttons.js). A section's switch hides all its buttons. */
/** Parts of a list item with a hide switch, when the item's own settings have that switch. */
export const ITEM_HIDE = { title: 'hideTitle', text: 'hideText', bullets: 'hideText', lede: 'hideText', caption: 'hideSub', tags: 'hideSub', role: 'hideSub', eyebrow: 'hideSub' };
const hasField = (fields, key) => (fields || []).some((f) => Array.isArray(f) && f[0] === key);

/**
 * What a tapped part itself can do (null when it can't be taken away, like a picture a section needs).
 * how: "flag" (switch its hide setting on), "button" (empty the button's words, which hides it),
 *      "media" (no picture), "clear" (empty the words).
 */
export function fieldLevel(slot, { sectionType = '' } = {}) {
  if (!slot || !slot.obj) return null;
  const inItem = (slot.owners || []).length > 0;
  const name = slot.parent ? String(slot.label || '').replace(/ · words$/, '') : slot.label;
  if (slot.parent && slot.pkey) {
    /* a button: its holder's "Hide the button(s)" switch when it has one (the words stay saved), else empty its words */
    if (inItem ? hasField(slot.fields, 'hideButtons') : sectionType !== 'heroCarousel')
      return { kind: 'field', how: 'flag', flag: 'hideButtons', label: inItem ? name || 'Button' : 'Section buttons', obj: slot.parent, key: slot.pkey };
    return { kind: 'field', how: 'button', label: name || 'Button', obj: slot.parent, key: slot.pkey };
  }
  if (slot.media) return slot.opts && slot.opts.allowNone ? { kind: 'field', how: 'media', label: name || 'Picture', obj: slot.obj, key: slot.key } : null;
  const flag = inItem ? (hasField(slot.fields, ITEM_HIDE[slot.key]) ? ITEM_HIDE[slot.key] : '') : sectionType !== 'heroCarousel' ? SECTION_HIDE[slot.key] || '' : '';
  if (flag) return { kind: 'field', how: 'flag', flag, label: name || 'Text', obj: slot.obj, key: slot.key };
  if (slot.kind === 'text' || slot.kind === 'area' || slot.kind === 'strings' || slot.kind === 'prose') return { kind: 'field', how: 'clear', label: name || 'Text', obj: slot.obj, key: slot.key, fieldKind: slot.kind };
  return null;
}

/**
 * Every level a tap can act on, smallest first.
 * loc: from pagetools.locatePick; slot: the box that matched the tap (or null).
 * Item levels: { kind: "item", list, item, label, name, opts, hideable, flow? }. Section: { kind: "section", list, sec, label }.
 */
export function partLevels(loc, slot = null) {
  const out = [];
  if (!loc) return out;
  const type = loc.edit ? loc.edit.type : '';
  if (slot) { const f = fieldLevel(slot, { sectionType: type }); if (f) out.push(f); }
  if (slot && slot.owners) [...slot.owners].reverse().forEach((o) => {
    if (!o || !Array.isArray(o.list) || !o.item) return;
    const t = P(o.opts && o.opts.title ? o.item[o.opts.title] : '').trim();
    out.push({ kind: 'item', list: o.list, item: o.item, label: t ? (t.length > 24 ? t.slice(0, 23) + '…' : t) : o.label, name: (o.opts && o.opts.itemName) || 'item', opts: o.opts || {}, hideable: !!(o.opts && o.opts.hideable) });
  });
  if (loc.kind === 'flow' && loc.item && loc.flow && Array.isArray(loc.flow.items))
    out.push({ kind: 'item', list: loc.flow.items, item: loc.item, label: 'Flow item ' + (loc.index + 1), name: 'flow item', opts: {}, hideable: false, flow: true });
  if (loc.kind === 'section' && Array.isArray(loc.list)) out.push({ kind: 'section', list: loc.list, sec: loc.sec, label: loc.linked ? 'Saved block (this place)' : 'Section' });
  return out;
}

/** The level picked first: the item tapped (a card, a row), else the part, else the section. */
export function startLevel(levels, part = '') {
  if (!levels.length) return -1;
  if (part === 'section') { const s = levels.findIndex((l) => l.kind === 'section'); return s >= 0 ? s : levels.length - 1; }
  const it = levels.findIndex((l) => l.kind === 'item'); if (it >= 0) return it;
  return 0;
}

/** Where a level is now in its list (lists change while the panel is open). */
export const levelIndex = (l) => (l && Array.isArray(l.list) ? l.list.indexOf(l.kind === 'section' ? l.sec : l.item) : -1);

/** What can be done to a level, as [act, label, hint]. */
export function levelActs(l) {
  if (!l) return [];
  if (l.kind === 'field') return [['remove', l.how === 'flag' ? 'Hide' : 'Remove', l.how === 'flag' ? 'Hide this ' + l.label.toLowerCase() + (l.flag === 'hideButtons' ? ' (its words are kept; switch Hide the button' + (l.label === 'Section buttons' ? 's off under the section\'s Icon, text, logo and button' : ' off in its settings') + ' to bring it back)' : ' (its words are kept; switch it back under the section\'s text settings)') : 'Take this away']];
  if (l.kind === 'item') {
    const n = l.name;
    return [['addAfter', 'Add ' + n, 'Add a new ' + n + ' right after this one'], ['duplicate', 'Duplicate', 'A copy of this ' + n + ' right after it'],
      ...(l.hideable ? [['hide', l.item.hidden ? 'Show' : 'Hide', 'Hide this ' + n + ' from visitors (it stays in the settings)']] : []),
      ['remove', 'Delete', 'Delete this ' + n]];
  }
  return [['addAbove', 'Add above', 'Add a section or block above this one'], ['addBelow', 'Add below', 'Add a section or block below this one'],
    ['duplicate', 'Duplicate', 'A copy of this section right below it'], ['hide', 'Hide', 'Hide this section from visitors (show it again in the section list)'], ['remove', 'Delete', 'Delete this section']];
}

/** A new, empty item like the one given (when its list has no blank of its own). */
export function blankLike(item, name = 'item') {
  const c = copyJson(item || {});
  Object.keys(c).forEach((k) => {
    const v = c[k];
    if (k === 'id') c[k] = rid('i');
    else if (k === 'hidden') delete c[k];
    else if (typeof v === 'string' && !/^(kind|type|media|icon|layout|align|style|size|shape|action)$/.test(k)) c[k] = '';
    else if (v && typeof v === 'object' && !Array.isArray(v) && ('en' in v || 'ar' in v) && Object.keys(v).every((x) => x === 'en' || x === 'ar')) c[k] = '';
    else if (Array.isArray(v) && v.every((x) => typeof x === 'string')) c[k] = [];
  });
  const t = ['title', 'label', 'name'].find((k) => k in c); if (t) c[t] = 'New ' + name;
  return c;
}

/** Takes a level away. Returns a short line for the toast, or '' when nothing changed. */
export function removeLevel(l) {
  if (!l) return '';
  if (l.kind === 'field') {
    if (l.how === 'flag') { if (l.obj[l.flag]) return ''; l.obj[l.flag] = true; return cap(l.label) + ' hidden.'; }
    if (l.how === 'button') { const b = l.obj[l.key]; if (!b || typeof b !== 'object' || !P(b.label)) return ''; b.label = ''; return cap(l.label) + ' removed.'; }
    if (l.how === 'media') { if (!l.obj[l.key]) return ''; l.obj[l.key] = ''; return 'Picture removed.'; }
    const v = l.obj[l.key]; if (!P(v) && !(Array.isArray(v) && v.length)) return '';
    l.obj[l.key] = l.fieldKind === 'strings' ? [] : ''; return cap(l.label) + ' removed.';
  }
  const i = levelIndex(l); if (i < 0) return '';
  l.list.splice(i, 1);
  return l.kind === 'section' ? 'Section deleted.' : cap(l.name) + ' deleted.';
}

/** A copy right after the level (sections and items with an id get a new one). Returns the copy, or null. */
export function duplicateLevel(l) {
  const i = levelIndex(l); if (i < 0) return null;
  const c = copyJson(l.kind === 'section' ? l.sec : l.item);
  if (l.kind === 'section') { c.id = rid('s'); if (c.anchor) c.anchor = P(c.anchor) + '-copy'; }
  else if (c && typeof c === 'object' && 'id' in c) c.id = rid('i');
  l.list.splice(i + 1, 0, c);
  return c;
}

/** A new item right after an item level (its list's own blank when it has one). Returns the new item, or null. */
export function addItemAfter(l) {
  if (!l || l.kind !== 'item') return null;
  const i = levelIndex(l); if (i < 0) return null;
  const n = l.opts && typeof l.opts.blank === 'function' ? l.opts.blank() : blankLike(l.item, l.name);
  l.list.splice(i + 1, 0, n);
  return n;
}

/** Hides (or shows again) an item or a section. Returns the new state, or null when it can't be hidden. */
export function toggleHidden(l) {
  if (!l || l.kind === 'field') return null;
  const o = l.kind === 'section' ? l.sec : l.item; if (!o || typeof o !== 'object') return null;
  if (l.kind === 'item' && !l.hideable) return null;
  o.hidden = !o.hidden; if (!o.hidden) delete o.hidden;
  return !!o.hidden;
}

/**
 * Where a "+ Add here" line in the preview puts a new section: before the section below it,
 * else after the one above it, else at the end. Ids the list doesn't have (a part drawn by the site) are skipped.
 */
export function gapIndex(list, { before = '', after = '' } = {}) {
  if (!Array.isArray(list)) return 0;
  const b = before ? list.findIndex((s) => s && s.id === before) : -1; if (b >= 0) return b;
  const a = after ? list.findIndex((s) => s && s.id === after) : -1; if (a >= 0) return a + 1;
  return list.length;
}

/** How deep an item level is, counted from the tapped part outwards (0 = the innermost list item). The preview uses it to outline the right box. */
export function itemDepth(levels, at) {
  let n = -1;
  for (let i = 0; i <= at && i < levels.length; i++) if (levels[i].kind === 'item') n++;
  return Math.max(0, n);
}
