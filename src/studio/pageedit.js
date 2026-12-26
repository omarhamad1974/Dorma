/* ================= STUDIO › EDIT ON PAGE =================
   Live preview → "Edit on page": tap any text or picture in the preview and a side panel opens with exactly that box
   (English and Arabic side by side when the site has both), already filled in. Typing updates the preview a moment later.
   - Tap something else and the panel switches to it; the preview keeps listening until the panel is closed.
   - "All words and pictures in this section" lists every other box of that section, for when the tap was near but not on it.
   - Edge shapes: a page section's own top and bottom edge (wave, curve, slant…), as in its Background and edges fold.
   - Section tools: move up or down, add a section or block below (the quick-add gallery), hide, open the full editor.
   - Linked saved blocks are edited in the block itself (every place that shows it changes), and the panel says so.
   - Add, duplicate, hide and delete at every level of what was tapped: the part itself (a heading, a button, a picture),
     the card or row it sits in, or the whole section. The same actions show on a small bar on the part in the preview,
     and "+ Add section here" lines sit between the sections there. Every change can be undone (the toast's Undo).
     Only people whose role can change the structure of that page, modal, block or flow get these (roles.js).
   - "Show 3 other designs": three other looks for the tapped section, flow or modal, picked at random from the ready-made
     templates and saved blocks (or other flows and modals), filled with its own words and pictures (restyle.js). A section's
     designs show stacked under it in the preview, each with "Use this design"; a flow's or modal's are swapped in one at a
     time. The picker (designpicker.js) opens by itself with Now and the 3 designs side by side as small live previews;
     Site map (Outline) opens the same picker for a section row (designsFor). Nothing changes until one is used, and that
     can be undone. On/off: Design → Studio options.
   Where the boxes are is found by pagetools.js (editSlots, matchText, matchMedia, locatePick). On a phone the panel is a
   sheet over the lower part of the preview: small, half or tall (pesheet.js). */
import { h, plain } from './core';
import { Store } from './store';
import { SECTION_TYPES, OPT } from './data';
import { isStylePage } from './styleguide';
import { panelLevel, wordsOnly } from './roles';
import { F, fieldsFor, Admin, IC, toast, touch, openPanel, secTitle, edgeFields } from './admin';
import { edgesFor, edgeWords } from './edges';
import { editSlots, matchText, matchMedia as matchPicture, locatePick, moveWithin, insertAt } from './pagetools';
import { openQuickAdd, shortName } from './quickadd';
import { partLevels, startLevel, levelActs, levelIndex, itemDepth, removeLevel, duplicateLevel, addItemAfter, toggleHidden, gapIndex } from './previewparts';
import { hostList } from './pagetools';
import { designSettings, sectionDesigns, flowDesigns, modalDesigns, restyleFlow, restyleModal, canMix } from './restyle';
import { restyleAt, atLevel, LOOK_LEVELS, lookLevel } from './lookslevel';
import { replaceInPlace } from './history';
import { askConfirm } from './confirmdlg';
import { SVC_BUTTONS, svcButton, tidySvcButton, svcFromPick } from './svcbuttons';
import { POP_CTA_CHOICES } from './popcta';
import { iconSource, colourAllServices } from './iconsource';
import { lookBadge, openLook } from './sitestylepanel';
import { sourcesBox } from './sourcepanel';
import { openDesignPicker } from './designpicker';
import { designScene } from './designscene';
import { magicWords, partDesigns, applyPartLook, carouselIn, flowIn, pickOne, levelName } from './magicword';
import { magicDesigns, magicPage, NEWER } from './magicstyles';
import { styleMake, blank as styleBlank } from './stylespanel';
import { voiceSettings } from './voicemodel';
import { backgroundBox } from './quickbgpanel';
import { canSectionBg, canItemBg } from './quickbg';
import { mountSheet } from './pesheet';

const X = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3 3 13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
const UP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const DOWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const P = (v) => plain(v) || '';
/** The category of a page or pop-up: a Da Vinci design added there takes its words from it. */
const catAt = (host, id) => { const D = Store.draft, x = ((host === 'modal' ? D.modals : D.pages) || []).find((y) => y && y.id === id); return (x && x.category) || ((D.categories || []).find((c) => c && host !== 'modal' && c.page && c.page === id) || {}).id || ''; };
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const AREA = { page: 'pages', modal: 'modals', block: 'blockLib' };
const DROP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3s6 6.4 6 11a6 6 0 0 1-12 0c0-4.6 6-11 6-11z" fill="currentColor"/></svg>';
const SPARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" fill="currentColor"/></svg>';
const typeName = (t) => ((SECTION_TYPES[t] || {}).label || t).replace(/\s*\(.*\)$/, '');
/** The help behind the "i" next to Show 3 other designs. */
const DES_HELP = 'Close to mine, Surprise or Wild says how far the looks go: Surprise and Wild add livelier motion, headings, edges and backgrounds (colours and fonts never change). Shows this part in three other looks, picked at random from the ready-made templates and your saved blocks (for a flow or pop-up: the looks of your other flows or pop-ups, and a few ready ones). They are filled with this part\'s own words in English and Arabic, its pictures, links and timing. A section\'s designs show under it in the preview; a flow\'s or pop-up\'s show in its place, one at a time. Nothing changes until you press Use this design, and Undo puts it back. Press 3 more for new ones. Switch it off, or keep to the same kind of section, in Design → Studio options.';

/**
 * @param {HTMLElement} root the studio (.adm)
 * @param {{ lp: () => any, goPick: (d: object) => void, flowFields: (item: object) => any[] }} api
 * @returns {{ open(d: object): boolean, close(silent?: boolean): void, isOpen(): boolean }}
 */
export function mountPageEdit(root, api) {
  let panel = null, dirty = false, last = null, closing = false, act = null;
  /* "Show 3 other designs": { kind, target, list, seen, at, linked } while they show; null otherwise */
  let des = null;
  let lookLvl = (() => { try { return lookLevel(localStorage.getItem('dorma.lookLevel')); } catch (e) { return 'close'; } })(); // Other looks: Close to mine / Surprise / Wild
  const phone = () => matchMedia('(max-width:900px)').matches;
  let sheet = null, sheetSize = 'half'; // phones: the panel's height, kept while Edit on page is used
  /** Puts a freshly drawn panel on screen, in place of the one that was there. */
  function show(p) {
    if (sheet) sheet.stop();
    if (panel) panel.replaceWith(p); else { root.append(p); addEventListener('resize', place); }
    panel = p; sheet = mountSheet(p, { size: () => sheetSize, onSize: (s) => { sheetSize = s; }, onMoved: () => place() });
    place();
  }
  /** May this person change the structure (add, move, delete) in this area: edit or publish, and more than words only. */
  const canShape = (area) => { const lv = panelLevel(Store.perms, area); return (lv === 'edit' || lv === 'publish') && !wordsOnly(Store.perms, area); };
  const lpLevel = (spec) => { const lp = api.lp(); if (lp && lp.level) lp.level(spec); };
  /** A toast with Undo: one tap steps back through the studio's Undo and Edit on page carries on. */
  function undoToast(msg, stay = false) {
    document.querySelectorAll('.pe-undo').forEach((t) => t.remove());
    const t = h('div', { class: 'pe-undo', role: 'status' }, h('span', { text: msg }),
      h('button', { type: 'button', class: 'btn sm', text: 'Undo', onclick: () => { t.remove(); if (Admin.undo) Admin.undo(); const lp = api.lp(); if (!stay && lp && lp.pick) lp.pick(); } }));
    document.body.append(t);
    setTimeout(() => t.remove(), 7000);
  }
  /* Before a structure change: whatever was typed a moment ago becomes its own Undo step */
  const beforeChange = () => { if (Admin.hist) Admin.hist.commit(); };
  /** After the tapped thing is gone: a short note in the panel, with Undo. */
  function gone(msg) {
    if (!panel) return;
    lpLevel(null);
    const body = panel.querySelector('.pe-body'), parts = panel.querySelector('.pe-parts'), foot = panel.querySelector('.pe-foot');
    if (parts) parts.remove(); if (foot) foot.textContent = '';
    if (body) { body.textContent = ''; body.append(h('p', { class: 'pe-gone', text: msg }), h('p', { class: 'pe-tip', text: 'Tap any part in the preview to carry on, or use + Add section here between sections.' })); }
    if (foot) foot.append(h('button', { type: 'button', class: 'btn sm', text: 'Undo', onclick: () => { if (Admin.undo) Admin.undo(); const lp = api.lp(); if (lp && lp.pick) lp.pick(); } }));
    act = null;
  }

  function close(silent = false) {
    if (!panel || closing) return;
    closing = true; act = null; lpLevel(null); endDesigns(); { const lp = api.lp(); if (lp && lp.cover) lp.cover(0); }
    if (sheet) { sheet.stop(); sheet = null; }
    panel.remove(); panel = null; removeEventListener('resize', place);
    const lp = api.lp(); if (lp && lp.isPicking && lp.isPicking()) lp.stopPick();
    /* the studio screen behind may show the same boxes: draw it again so it has the new words */
    if (dirty && !silent && root.isConnected && ['pages', 'modals', 'blockLib', 'flows', 'carousels'].includes(Admin.panel)) {
      const y = scrollY, b = document.getElementById('admBody'), by = b ? b.scrollTop : 0;
      openPanel(Admin.panel);
      requestAnimationFrame(() => { scrollTo(0, y); const nb = document.getElementById('admBody'); if (nb) nb.scrollTop = by; });
    }
    dirty = false; closing = false;
  }
  /* Beside the preview: left of a docked or floating window on a computer, a sheet at the bottom on a phone */
  function place() {
    if (!panel) return;
    const lp = api.lp(), box = lp && lp.box ? lp.box() : null, L = lp && lp.layout ? lp.layout() : 'float';
    Object.assign(panel.style, { left: '', right: '', top: '', bottom: '', width: '', maxHeight: '' });
    panel.classList.toggle('pe-sheet', phone());
    if (lp && lp.cover) { // on a phone the sheet covers the bottom of the preview: the bar on the page keeps above it
      const fr = root.querySelector('.lp-frame'), pr = panel.getBoundingClientRect(), r = fr ? fr.getBoundingClientRect() : null;
      lp.cover(phone() && r ? Math.max(0, Math.min(r.bottom, innerHeight) - pr.top) : 0);
    }
    if (phone()) return;
    const W = Math.min(400, innerWidth - 32);
    panel.style.width = W + 'px';
    if (box && L === 'split') { panel.style.right = (innerWidth - box.left + 12) + 'px'; panel.style.top = '76px'; return; }
    if (box && box.height > 60) {
      if (box.left - W - 24 >= 0) panel.style.left = (box.left - W - 12) + 'px';
      else if (innerWidth - box.right - W - 24 >= 0) panel.style.left = (box.right + 12) + 'px';
      else panel.style.right = '16px';
      panel.style.top = Math.max(76, Math.min(box.top, innerHeight - 420)) + 'px';
      return;
    }
    panel.style.right = '16px'; panel.style.top = '76px';
  }

  /** Boxes for a field list, each labelled with where it is ("Card 2 · Title"). */
  function fieldBox(slot, { picked = false } = {}) {
    const label = slot.path.length > 1 ? slot.path.slice(-2).join(' · ') : slot.label;
    const f = F(slot.obj, slot.key, slot.kind, label, { ...slot.opts, wide: true }, () => { dirty = true; });
    const w = h('div', { class: 'pe-field' + (picked ? ' picked' : '') + (slot.hidden ? ' is-hidden' : '') }, f);
    if (slot.hidden) w.prepend(h('span', { class: 'pe-tag', text: 'Hidden on the site' }));
    return w;
  }
  function allBoxes(slots, open) {
    const det = h('details', { class: 'pe-more' }, h('summary', {}, h('b', { text: 'All words and pictures in this ' + (slots.kind || 'section') }), h('span', { text: ' · ' + slots.length })));
    let built = false;
    const build = () => {
      if (built) return; built = true;
      let group = null, wrap = null;
      slots.forEach((s) => {
        const g = s.path.slice(0, -1).join(' · ');
        if (g !== group || !wrap) { group = g; if (g) det.append(h('p', { class: 'pe-g', text: g })); wrap = h('div', { class: 'pe-list' }); det.append(wrap); }
        wrap.append(fieldBox({ ...s, path: [s.label] }));
      });
    };
    det.addEventListener('toggle', () => { if (det.open) build(); });
    if (open) { det.open = true; build(); }
    return det;
  }

  /* ---------- add, duplicate, hide and delete: the level chips and action buttons ---------- */
  /** The chips (Heading · Card 2 · Section) and the actions for the level picked. Also drives the bar in the preview. */
  function partsBar(d, loc, hit, sec, focus, bg = null) {
    const areaOf = (l) => (loc.kind === 'flow' ? 'flows' : l.kind === 'section' ? AREA[loc.host] : loc.linked ? 'blockLib' : AREA[loc.host]);
    const levels = partLevels(loc, hit).filter((l) => !(l.kind === 'section' && loc.host === 'block') && canShape(areaOf(l) || 'pages'));
    if (!levels.length) { act = null; lpLevel(null); return null; }
    let at = focus ? levels.findIndex((l) => l.item === focus) : -1;
    if (at < 0) at = startLevel(levels, d.part);
    const box = h('div', { class: 'pe-parts' });
    const chips = h('div', { class: 'pe-lv', role: 'radiogroup', 'aria-label': 'Change which part' }, h('span', { class: 'pe-lv-k', text: 'Change:' }));
    const acts = h('div', { class: 'pe-acts' });
    const linkedNote = h('p', { class: 'pe-note', hidden: true, text: 'Part of a linked saved block: this changes the block on every page that shows it.' });
    /* Background (quickbgpanel.js) comes first on a section and on a card */
    const bgAct = (l) => (bg && l && (l.kind === 'section' ? canSectionBg(loc.edit) : l.kind === 'item' && !l.flow && canItemBg(loc.edit, l.item)) ? [['bg', 'Background', 'Colour or picture behind this ' + (l.kind === 'section' ? 'section' : l.name)]] : []);
    const actsOf = (l) => [...bgAct(l), ...levelActs(l)];
    const draw = () => {
      const l = levels[at];
      chips.querySelectorAll('button').forEach((b, i) => { b.classList.toggle('on', i === at); b.setAttribute('aria-checked', String(i === at)); });
      acts.textContent = '';
      const list = actsOf(l);
      list.forEach(([a, label, hint]) => {
        const b = h('button', { type: 'button', class: 'btn sm' + (a === 'remove' ? ' danger' : a.startsWith('add') ? ' primary' : ''), title: hint, html: (a === 'bg' ? DROP : a.startsWith('add') ? IC.plus : a === 'duplicate' ? IC.copy : a === 'hide' ? IC.eyeOff : IC.x) + '<span>' + label + '</span>' });
        b.addEventListener('click', () => ask(a));
        acts.append(b);
      });
      linkedNote.hidden = !(loc.linked && l.kind !== 'section');
      lpLevel({ kind: l.kind, depth: itemDepth(levels, at), label: l.label, sec: sec ? sec.id : '', acts: list, quiet: phone() });
    };
    levels.forEach((l, i) => chips.append(h('button', { type: 'button', role: 'radio', class: 'pe-chip', text: l.label, title: l.kind === 'section' ? 'The whole section' : l.kind === 'item' ? 'This ' + l.name + ' and everything in it' : 'Only this part', onclick: () => { at = i; draw(); } })));
    /* Delete asks first, in the "delete or keep?" pop-up in the middle of the screen (hiding a part needs no question). */
    const ask = (a) => {
      const l = levels[at];
      if (a !== 'remove' || !l || (l.kind === 'field' && l.how === 'flag')) { run(a); return; }
      const what = l.kind === 'section' ? (l.label.startsWith('Saved block') ? 'this saved block from this page' : 'this section' + (sec ? ' “' + (secTitle(sec) || l.label) + '”' : ''))
        : l.kind === 'item' ? 'this ' + l.name + ' “' + l.label + '”' : 'the ' + l.label.toLowerCase();
      askConfirm({ msg: (l.kind === 'field' ? 'Remove ' : 'Delete ') + what + '?' + (l.kind === 'section' ? '\nEverything in it goes too.' : l.kind === 'item' ? '\nEverything in it goes too.' : '') + '\nYou can undo this.',
        yesLabel: l.kind === 'field' ? 'Remove' : 'Delete', yes: () => { const i = levels.indexOf(l); if (i >= 0) at = i; run(a); } });
    };
    const run = (a) => {
      const l = levels[at]; if (!l) return;
      if (a === 'bg') { bg(l); return; }
      beforeChange();
      const done = (msg) => { touch(); dirty = true; undoToast(msg); };
      const again = (focusObj) => { const nl = locatePick(Store.draft, last); if (nl) render(last, nl, focusObj); else gone('Done.'); };
      if (a === 'remove') {
        const msg = removeLevel(l); if (!msg) { toast('Already gone.'); return; }
        done(msg);
        if (l.kind === 'section' || l.flow) { gone(msg); return; }
        last = { ...last, part: 'section', text: '', mid: '', card: -1 }; again();
      } else if (a === 'duplicate') {
        const c = duplicateLevel(l); if (!c) return;
        if (l.kind === 'section') { done('Section duplicated. The copy is right below.'); Admin.focusSec && Admin.focusSec(c.id); last = { ...last, sec: c.id, part: 'section', text: '', mid: '', card: -1 }; again(); }
        else { done(cap(l.name) + ' duplicated. The copy is right after it.'); if (l.flow) { last = { ...last, item: levelIndex(l) + 1 }; again(); } else again(c); }
      } else if (a === 'addAfter') {
        const n = addItemAfter(l); if (!n) return;
        done('New ' + l.name + ' added after ' + l.label.toLowerCase() + '. Fill it in here.'); again(n);
      } else if (a === 'hide') {
        const hid = toggleHidden(l); if (hid == null) return;
        if (l.kind === 'section') { done('Section hidden. Show it again with its Shown / Hidden switch in the section list.'); gone('Section hidden from visitors.'); return; }
        done(cap(l.name) + (hid ? ' hidden from visitors.' : ' shown again.')); again(l.item);
      } else if (a === 'addAbove' || a === 'addBelow') {
        const list = l.list, below = a === 'addBelow';
        openQuickAdd({ inModal: loc.host === 'modal', where: (below ? 'Below “' : 'Above “') + shortName(l.sec, secTitle) + '”', category: catAt(loc.host, loc.hostId), onAdd: (ns, entry) => {
          beforeChange();
          const i = levelIndex(l); insertAt(list, i < 0 ? list.length : i + (below ? 1 : 0), ns); ns = Array.isArray(ns) ? ns[0] : ns;
          touch(); dirty = true; Admin.focusSec && Admin.focusSec(ns.id); undoToast('Added “' + entry.label + '” ' + (below ? 'below' : 'above') + '.');
          last = { ...last, sec: ns.id, part: 'section', text: '', mid: '', card: -1 }; again();
        } });
      }
    };
    act = (a) => { if (actsOf(levels[at]).some((x) => x[0] === a)) ask(a); };
    box.append(chips, acts, linkedNote);
    draw();
    return box;
  }

  /* ---------- "Show 3 other designs" ---------- */
  const targetOf = (loc) => (loc.kind === 'flow' ? 'f:' + loc.flow.id : loc.kind === 'modal' ? 'm:' + loc.modal.id : 's:' + loc.sec.id);
  const areaFor = (loc) => (loc.kind === 'flow' ? 'flows' : loc.kind === 'modal' ? 'modals' : loc.linked || loc.host === 'block' ? 'blockLib' : AREA[loc.host] || 'pages');
  /** Stops showing the designs: the preview goes back to the draft. */
  function endDesigns() { if (!des) return; const pk = des.pick; des = null; if (pk) pk.close(true); const lp = api.lp(); if (lp && lp.override) lp.override(null); }
  /** Three (more) designs for what is in the panel now. */
  function findDesigns(loc, solo = false, done = null) {
    const D = Store.draft, t = targetOf(loc), keep = des && des.target === t ? des : null, seen = keep ? keep.seen : new Set();
    const base = loc.kind === 'flow' ? flowDesigns(D, loc.flow, { seen }) : loc.kind === 'modal' ? modalDesigns(D, loc.modal, { seen, opens: OPT.modalOpen || [] }) : sectionDesigns(D, loc.edit, { seen, types: SECTION_TYPES });
    const list = loc.kind === 'section' ? atLevel(base, lookLvl) : base; // Other looks: how far to go (lookslevel.js)
    if (list.length && list.every((o) => seen.has(o.sig))) seen.clear(); // every design was shown: start over
    list.forEach((o) => seen.add(o.sig));
    des = { kind: loc.kind, target: t, list, seen, at: 0, stack: loc.kind === 'section' && !!loc.list, solo: !!(keep && keep.solo) || !!solo, done: keep ? keep.done : done, pick: keep ? keep.pick : null };
    if (!des.solo) showDesigns(loc);
    showPicker(loc);
  }
  /** The picker: Now and the 3 designs side by side, each in its own small preview (designpicker.js). */
  function showPicker(loc) {
    const d = des; if (!d) return;
    const live = () => (des && des.target === d.target ? des : null);
    const target = loc.kind === 'flow' ? { kind: 'flow', flow: loc.flow } : loc.kind === 'modal' ? { kind: 'modal', modal: loc.modal } : { kind: 'section', edit: loc.edit };
    const cur = loc.kind === 'section' ? loc.edit.type : '';
    const list = d.list.map((o) => ({ label: o.label, sub: (o.from === 'block' ? 'Saved block' : o.from === 'template' ? 'Template' : o.from === 'ready' ? 'Ready look' : o.from === 'variation' ? 'Its own settings, one changed' : o.from === 'modern' ? 'Modern design' : o.from === 'style' ? 'Site style' : o.from === 'motion' ? 'Moving or 3D' : o.from === 'davinci' ? 'Made by Da Vinci' : 'Saved ' + loc.kind) + (cur && o.type !== cur ? ' · changes to: ' + typeName(o.type) : '') }));
    if (d.pick) { d.pick.update({ list }); return; }
    const name = loc.kind === 'flow' ? 'Flow · ' + (loc.flow.name || loc.flow.id) : loc.kind === 'modal' ? 'Pop-up · ' + (loc.modal.name || P(loc.modal.title) || loc.modal.id) : typeName(loc.edit.type) + ' · ' + (secTitle(loc.sec) || typeName(loc.edit.type));
    d.pick = openDesignPicker({
      title: name,
      note: loc.linked ? 'A linked saved block: the design you use shows on every page with this block.' : '',
      list,
      scene: (i) => designScene(Store.draft, target, i < 0 ? null : (live() || d).list[i]),
      onUse: (i) => { const x = live(); if (x) { x.pick = null; useDesign(loc, i + 1); } },
      onMore: () => { if (live()) findDesigns(loc); },
      onClose: () => { const x = live(); if (!x) return; x.pick = null; if (x.solo) { des = null; return; } endDesigns(); if (panel) render(last, loc); },
      empty: noDesignsText(loc),
    });
  }
  function noDesignsText(loc) {
    return loc.kind === 'flow' ? 'No other looks to show for this flow.' : loc.kind === 'modal' ? 'No other looks to show for this pop-up yet. Give another pop-up its own look (Pages and content → Pop-ups → Look) and it shows up here.' : 'No other designs saved for a ' + typeName(loc.edit.type).toLowerCase() + ' section' + (canMix(loc.edit.type) ? ' that can hold all of its words and pictures' : '') + '. Save a section like this as a block (section menu → Save as block) and it shows up here.';
  }
  /** Puts the designs in the preview: stacked under the section, or the one picked swapped in (flow, modal, saved block page). */
  function showDesigns(loc) {
    const lp = api.lp(); if (!lp || !lp.override || !des) return;
    if (!des.list.length) { lp.override(null); return; }
    const d = des, cloneJ = (o) => JSON.parse(JSON.stringify(o));
    lp.override({ build: () => {
      const cfg = cloneJ(Store.draft);
      if (d.kind === 'flow') { const i = cfg.flows.findIndex((f) => f.id === loc.flow.id), o = d.list[d.at]; if (i >= 0 && o) cfg.flows[i] = restyleFlow(loc.flow, o.look); return { cfg, key: 'f' + d.at }; }
      if (d.kind === 'modal') { const i = cfg.modals.findIndex((m) => m.id === loc.modal.id), o = d.list[d.at]; if (i >= 0 && o) cfg.modals[i] = restyleModal(loc.modal, o.look); return { cfg, modal: loc.modal.id, key: 'm' + d.at }; }
      const make = (o, id) => { const x = restyleAt(loc.edit, o); x.id = id; delete x.anchor; x.hidden = false; return x; };
      if (!d.stack) { const b = (cfg.blocks || []).find((x) => x.id === loc.hostId), o = d.list[d.at]; if (b && o) b.section = make(o, b.section.id); return { cfg, key: 'b' + d.at }; }
      const list = loc.host === 'modal' ? ((cfg.modals.find((m) => m.id === loc.hostId) || {}).sections) : ((cfg.pages.find((p) => p.id === loc.hostId) || {}).sections);
      const id = loc.sec.id, i = list ? list.findIndex((x) => x.id === id) : -1;
      const opts = d.list.map((o, n) => ({ id: id + '-d' + (n + 1), n: n + 1, label: o.label }));
      if (i >= 0) list.splice(i + 1, 0, ...d.list.map((o, n) => make(o, opts[n].id)));
      return { cfg, opts, at: id, modal: loc.host === 'modal' ? loc.hostId : '', key: 'stack' };
    } });
  }
  /** Uses design n (from 1): the change goes in the draft as one Undo step. */
  function useDesign(loc, n) {
    if (!des || !des.list[n - 1]) return;
    const o = des.list[n - 1];
    beforeChange();
    if (loc.kind === 'flow') replaceInPlace(loc.flow, restyleFlow(loc.flow, o.look));
    else if (loc.kind === 'modal') replaceInPlace(loc.modal, restyleModal(loc.modal, o.look));
    else replaceInPlace(loc.edit, restyleAt(loc.edit, o));
    const solo = des.solo, after = des.done;
    if (solo) { const pk = des.pick; des = null; if (pk) pk.close(true); } else endDesigns();
    touch(); if (!solo) dirty = true;
    undoToast('Design changed to “' + o.label + '”.' + (loc.linked ? ' It shows on every page with this block.' : ''), solo);
    if (solo) { if (after) after(); return; }
    const nl = locatePick(Store.draft, last) || loc; render(last, nl);
  }
  /* ---------- the magic word (magicword.js, said through voice.js or pressed here) ----------
     Three designs for the part, one picked at random, swapped in at once as one Undo step. "Again" brings new ones. */
  const magicSeen = new Map();
  let magicLevel = '';
  const seenFor = (key) => { if (!magicSeen.has(key)) magicSeen.set(key, new Set()); return magicSeen.get(key); };
  /** The first magic word as it is shown ("Da Vinci"). */
  const magicName = () => { const ws = magicWords(voiceSettings(Store.draft)), w = ws.find((x) => /^[a-z ]+$/.test(x)) || ws[0] || 'bingo'; return w.replace(/(^| )[a-z]/g, (c) => c.toUpperCase()); };
  function magicToast(msg, { again, others }) {
    document.querySelectorAll('.pe-undo').forEach((t) => t.remove());
    const t = h('div', { class: 'pe-undo pe-magic', role: 'status' }, h('span', { text: msg }),
      h('button', { type: 'button', class: 'btn sm', text: 'Undo', onclick: () => { t.remove(); if (Admin.undo) Admin.undo(); } }),
      h('button', { type: 'button', class: 'btn sm', text: 'Another', title: 'Three new designs, one picked (or say the magic word again)', onclick: () => { t.remove(); again(); } }),
      others ? h('button', { type: 'button', class: 'btn sm', text: 'See the other 2', title: 'The two designs that were not picked, side by side', onclick: () => { t.remove(); others(); } }) : null);
    document.body.append(t);
    setTimeout(() => t.remove(), 9000);
  }
  /** Where the magic word works: the part tapped in Edit on page, else what the live preview shows. */
  function magicWhere() {
    if (panel && last) return last;
    const lp = api.lp(), t = lp && lp.target ? lp.target() : null;
    if (t && (t.page || t.modal)) return { page: t.page || '', modal: t.modal || '', sec: t.sec || '', flow: '', item: -1, part: 'section', text: '', mid: '', card: -1 };
    return null;
  }
  /** After a magic change: the preview and the open panel show it. */
  function magicDone(msg, level, others) {
    touch(); dirty = true;
    if (panel && last) { const nl = locatePick(Store.draft, last); if (nl) render(last, nl); }
    magicToast(msg, { again: () => magic(level, { again: true }), others });
    return { ok: true, say: msg };
  }
  /** "See the other 2": the picker with the designs that were not used (Use swaps one in, Keep leaves it). */
  function showOthers(loc, list) {
    endDesigns();
    des = { kind: loc.kind, target: targetOf(loc), list, seen: new Set(list.map((o) => o.sig)), at: 0, stack: false, solo: true, done: null, pick: null };
    showPicker(loc);
  }
  /**
   * The magic word. level: section, block, carousel, flow, popup, page, title, cards, buttons ('' = the part tapped).
   * Returns { ok, say } for the Voice panel.
   */
  function magic(level = '', { again = false } = {}) {
    const D = Store.draft, fail = (say) => { toast(say); return { ok: false, say }; };
    if (!D) return fail('The draft is still loading.');
    if (!designSettings(D).on) return fail('Other designs are switched off in Design → Studio options, so the magic word has nothing to pick from.');
    const d = magicWhere();
    if (!d) return fail('Open the live preview first (or tap a part with Edit on page), then say it again.');
    if (!level && again && magicLevel) level = magicLevel;
    let loc = null; try { loc = locatePick(D, d); } catch { loc = null; }
    if (!level) level = loc && loc.kind === 'flow' ? 'flow' : loc && loc.kind === 'modal' ? 'popup' : 'section';
    magicLevel = level;
    if (des) { const pk = des.pick; endDesigns(); if (pk) pk.close(true); }
    const hostKey = d.modal ? 'modal:' + d.modal : 'page:' + d.page, list = (() => { try { return hostList(D, hostKey) || []; } catch { return []; } })();
    const name = (sec) => secTitle(sec) || typeName(sec.type);

    if (level === 'page') {
      const page = !d.modal && (D.pages || []).find((p) => p.id === d.page);
      if (!page) return fail(d.modal ? 'This is a pop-up: say the word with “pop-up” to change its look.' : 'Open a page in the preview first.');
      if (!canShape('pages')) return fail('Your role can\'t change page designs.');
      const seen = seenFor('p:' + page.id), next = JSON.parse(JSON.stringify(page)), r = magicPage(D, next, { make: styleMake, blank: styleBlank, seen, types: SECTION_TYPES });
      if (!r.look) return fail('No other designs for this page.');
      beforeChange(); seen.add(r.look.id); replaceInPlace(page, next);
      return magicDone('Page redesigned: “' + r.look.label + '”' + (r.changed ? ', ' + r.changed + ' section' + (r.changed === 1 ? '' : 's') + ' in a new design' : '') + '.' + (r.loses ? ' ' + r.loses + '.' : ''), level, null);
    }
    if (level === 'popup') {
      const m = d.modal && (D.modals || []).find((x) => x.id === d.modal);
      if (!m) return fail('Open the pop-up in the preview first, then say it again.');
      if (!canShape('modals')) return fail('Your role can\'t change pop-ups.');
      const seen = seenFor('m:' + m.id), three = modalDesigns(D, m, { seen, opens: OPT.modalOpen || [] });
      const o = pickOne(three); if (!o) return fail('No other looks for this pop-up yet.');
      three.forEach((x) => seen.add(x.sig));
      beforeChange(); replaceInPlace(m, restyleModal(m, o.look));
      const ml = { kind: 'modal', modal: m }, rest = three.filter((x) => x !== o);
      return magicDone('Pop-up: ' + o.label + '.', level, rest.length ? () => showOthers(ml, rest) : null);
    }
    if (level === 'flow') {
      const f = loc && loc.kind === 'flow' ? loc.flow : flowIn(D, list, loc && loc.kind === 'section' ? loc.edit : null);
      if (!f) return fail('No flow here. Tap a flow\'s buttons in the preview, then say it again.');
      if (!canShape('flows')) return fail('Your role can\'t change flows.');
      const seen = seenFor('f:' + f.id), three = flowDesigns(D, f, { seen });
      const o = pickOne(three); if (!o) return fail('No other looks for this flow.');
      three.forEach((x) => seen.add(x.sig));
      beforeChange(); replaceInPlace(f, restyleFlow(f, o.look));
      const fl = { kind: 'flow', flow: f, item: null, index: -1 }, rest = three.filter((x) => x !== o);
      return magicDone('Flow “' + (f.name || f.id) + '”: ' + o.label + '.', level, rest.length ? () => showOthers(fl, rest) : null);
    }
    /* the rest work on a section: the one tapped or in view (the carousel: the page's first when this isn't one) */
    let sl = loc && loc.kind === 'section' ? loc : null;
    if (!sl && !d.sec && list.length && level !== 'carousel') { // nothing tapped and no section in view: the first one shown
      const first = list.find((x) => x && !x.hidden); if (first) sl = locatePick(D, { ...d, sec: first.id, part: 'section', flow: '' });
    }
    if (level === 'carousel') {
      const c = carouselIn(list, sl ? sl.sec : null);
      if (!c) return fail('There is no carousel on this ' + (d.modal ? 'pop-up' : 'page') + '.');
      sl = locatePick(D, { ...d, sec: c.id, part: 'section', flow: '' });
    }
    if (!sl) return fail('Tap a section in the preview first (Edit on page), then say it again.');
    if (!sl.edit || sl.edit.type === 'block') return fail('This saved block is missing.');
    if (!canShape(areaFor(sl))) return fail('Your role can\'t change the design here.');
    const sec = sl.edit;
    if (level === 'title' || level === 'cards' || level === 'buttons') {
      const seen = seenFor(level + ':' + sec.id), three = partDesigns(sec, level, OPT, { seen });
      const o = pickOne(three); if (!o) return fail('No other looks for this ' + level.replace(/s$/, '') + '.');
      three.forEach((x) => seen.add(x.sig));
      beforeChange(); applyPartLook(sec, o.set);
      return magicDone(levelName(level) + ' of “' + name(sec) + '”: ' + (o.label || 'as designed') + '.' + (sl.linked ? ' It shows on every page with this block.' : ''), level, null);
    }
    const seen = seenFor('s:' + sec.id), page = !d.modal && !sl.linked && sl.host === 'page' ? (D.pages || []).find((p) => p.id === sl.hostId) || null : null;
    const three = magicDesigns(D, page, sec, { make: styleMake, blank: styleBlank, seen, types: SECTION_TYPES }), was = name(sec);
    const o = pickOne(three.filter((x) => NEWER.has(x.from))) || pickOne(three); // a newer design goes in; an older one waits under See the other 2
    if (!o) return fail(noDesignsText(sl));
    three.forEach((x) => seen.add(x.sig));
    beforeChange(); replaceInPlace(sec, restyleAt(sec, o));
    const rest = three.filter((x) => x !== o);
    return magicDone('“' + was + '” is now “' + o.label + '”.' + (o.loses ? ' ' + o.loses + '.' : '') + (sl.linked ? ' It shows on every page with this block.' : ''), level, rest.length ? () => showOthers(sl, rest) : null);
  }
  /** The button, the "i", and the designs when they show. */
  function designsBox(loc) {
    const lvlRow = loc.kind === 'section' ? h('div', { class: 'pe-lvl', role: 'radiogroup', 'aria-label': 'How different' }, ...LOOK_LEVELS.map(([v, l]) => h('button', { type: 'button', class: 'pe-lvl-b' + (lookLvl === v ? ' on' : ''), role: 'radio', 'aria-checked': String(lookLvl === v), text: l,
      title: v === 'close' ? 'Ready designs with the same words and pictures' : v === 'surprise' ? 'Ready designs plus livelier motion, headings and backgrounds (Surprise me)' : 'Everything the studio can do, mixed boldly', onclick: () => { lookLvl = v; try { localStorage.setItem('dorma.lookLevel', v); } catch (e) { /* blocked */ } if (des && des.target === targetOf(loc)) findDesigns(loc); render(last, loc); } }))) : null;
    if (!designSettings(Store.draft).on || !canShape(areaFor(loc))) return null;
    if (loc.kind === 'section' && (!loc.edit || loc.edit.type === 'block')) return null;
    const box = h('div', { class: 'pe-des' });
    const help = h('p', { class: 'pe-des-help', hidden: true, text: DES_HELP });
    const info = h('button', { type: 'button', class: 'pe-i', 'aria-label': 'About Other looks', 'aria-expanded': 'false', title: 'What does this do?', text: 'i', onclick: () => { help.hidden = !help.hidden; info.setAttribute('aria-expanded', String(!help.hidden)); } });
    const open = des && des.target === targetOf(loc);
    const go = h('button', { type: 'button', class: 'btn sm' + (open ? '' : ' primary'), html: SPARK + '<span>' + (open ? '3 more looks' : 'Other looks') + '</span>',
      title: 'Other looks for this ' + (loc.kind === 'section' ? 'section' : loc.kind) + ', with the same words and pictures', onclick: () => { findDesigns(loc); render(last, loc); } });
    const row = h('div', { class: 'pe-des-row' }, go, info);
    if (open) row.append(h('button', { type: 'button', class: 'btn sm', text: 'Keep the current design', onclick: () => { endDesigns(); render(last, loc); } }));
    else { const w = magicName(); row.append(h('button', { type: 'button', class: 'btn sm pe-magic-b', text: w + '!', title: 'Makes 3 designs, picks one and swaps it in now. Undo takes it back. You can also say “' + w + '” (Voice), or “' + w + ' title”, “' + w + ' page”, “' + w + ' flow”…', onclick: () => { magic(''); } })); }
    box.append(row, lvlRow, help);
    if (!open) return box;
    if (!des.list.length) {
      box.append(h('p', { class: 'pe-note', text: noDesignsText(loc) }));
      return box;
    }
    const cur = loc.kind === 'section' ? loc.edit.type : '';
    box.append(h('p', { class: 'pe-tip', text: des.stack ? 'They show under the section in the preview, with the same words and pictures. Nothing changes until you use one.' : 'Tap Preview to see one in its place. Nothing changes until you use one.' }));
    if (loc.linked) box.append(h('p', { class: 'pe-note', text: 'A linked saved block: the design you use shows on every page with this block.' }));
    const list = h('ol', { class: 'pe-des-list' });
    des.list.forEach((o, i) => {
      const other = cur && o.type !== cur;
      const li = h('li', { class: 'pe-des-o' + (!des.stack && des.at === i ? ' on' : '') },
        h('div', { class: 'pe-des-t' }, h('b', { text: 'Design ' + (i + 1) }), h('span', { text: o.label }),
          h('small', { text: (o.from === 'block' ? 'Saved block' : o.from === 'template' ? 'Template' : o.from === 'ready' ? 'Ready look' : o.from === 'variation' ? 'Its own settings, one changed' : o.from === 'modern' ? 'Modern design' : o.from === 'style' ? 'Site style' : o.from === 'motion' ? 'Moving or 3D' : o.from === 'davinci' ? 'Made by Da Vinci' : 'Saved ' + loc.kind) + (other ? ' · changes to: ' + typeName(o.type) : '') })),
        h('div', { class: 'pe-des-b' },
          des.stack ? null : h('button', { type: 'button', class: 'btn sm', text: des.at === i ? 'Showing' : 'Preview', disabled: des.at === i || null, onclick: () => { des.at = i; showDesigns(loc); render(last, loc); } }),
          h('button', { type: 'button', class: 'btn sm primary', text: 'Use this design', onclick: () => useDesign(loc, i + 1) })));
      list.append(li);
    });
    box.append(list);
    return box;
  }

  /** A tapped icon (or a flow button with an icon): its icon and colour right here, the setting that decides them,
      and every other colour setting it covers ("Where this colour comes from"). */
  function iconBox(at) {
    const D = Store.draft, wrap = h('div', { class: 'pe-icon' });
    const draw = () => {
      wrap.textContent = '';
      const src = iconSource(D, at), siteIcon = () => D.theme.iconColor || D.theme.accent, redraw = () => { dirty = true; setTimeout(drawList, 0); };
      const list = h('ol', { class: 'pe-ic-layers' });
      const drawList = () => {
        const now = iconSource(D, at); list.textContent = ''; let seen = false;
        now.layers.forEach((l) => {
          const st = l.active ? 'Shows now' : seen ? 'Covered by the one above' : 'Not set';
          if (l.active) seen = true;
          list.append(h('li', { class: l.active ? 'on' : seen && !l.active ? 'under' : '' },
            h('i', { class: 'pe-ic-sw', style: l.value ? 'background:' + l.value : '', 'aria-hidden': 'true' }),
            h('span', { text: l.label }), h('small', { text: st })));
        });
      };
      wrap.append(h('p', { class: 'pe-k', text: 'Icon and its colour' }));
      if (src.kind === 'service') {
        const name = P(src.name) || (src.page && (P(src.page.title) || src.page.id)) || 'this service';
        wrap.append(h('p', { class: 'pe-note', text: 'This opens the service “' + name + '”. Its icon and colour are set once for the service, so they show the same everywhere it appears.' }),
          fieldsFor(src.service, [['color', 'color', 'Colour of “' + name + '”', { optional: true, placeholder: 'Site icon colour', globalLabel: 'Use the site icon colour', fallback: siteIcon }]], redraw),
          h('div', { class: 'pe-ic-acts' },
            h('button', { type: 'button', class: 'btn sm', text: 'Give every service this colour', title: 'Every service gets the colour above (empty: every service uses the site icon colour)',
              onclick: () => askConfirm({ msg: 'Give every service the colour ' + (src.service.color || 'of the site icons') + '? Each service can still be changed on its own later.', yesLabel: 'Use for all', noLabel: 'Keep',
                yes: () => { beforeChange(); const n = colourAllServices(D, src.service.color); touch(); dirty = true; undoToast(n ? n + ' services changed.' : 'Every service already has this colour.'); draw(); } }) }),
            h('button', { type: 'button', class: 'btn sm', text: 'All services', title: 'Pages and content → Services and categories', onclick: () => { close(true); openPanel('categories'); } }),
            h('button', { type: 'button', class: 'btn sm', text: 'Use its own icon here', title: 'This one place stops following the service',
              onclick: () => { beforeChange(); src.obj.ownIcon = true; touch(); dirty = true; undoToast('This place keeps its own icon now.'); draw(); } })),
          h('details', { class: 'pe-ic-pick' }, h('summary', {}, 'Change the icon of “' + name + '”'), fieldsFor(src.service, [['icon', 'icon', 'Icon', { wide: true }]], redraw)));
      } else {
        const what = src.kind === 'section' ? 'the icon by this title' : src.kind === 'flow' ? 'this flow button' : 'this item';
        wrap.append(fieldsFor(src.obj, [[src.colorKey, 'color', 'Colour of ' + what, { optional: true, placeholder: 'Follows below', globalLabel: 'Follow the settings below', fallback: siteIcon }]], redraw),
          h('details', { class: 'pe-ic-pick' }, h('summary', {}, 'Change the icon of ' + what), fieldsFor(src.obj, [[src.iconKey, 'icon', 'Icon', { wide: true }]], redraw)));
        if (src.obj.ownIcon) wrap.append(h('div', { class: 'pe-ic-acts' }, h('button', { type: 'button', class: 'btn sm', text: 'Follow its service again',
          onclick: () => { beforeChange(); delete src.obj.ownIcon; touch(); dirty = true; draw(); } })));
        if (src.kind === 'item' && at.sec) wrap.append(fieldsFor(at.sec, [['itemIconColor', 'color', 'Every item icon in this section', { optional: true, placeholder: 'Site default', globalLabel: 'Use site default', fallback: siteIcon }]], redraw));
      }
      wrap.append(fieldsFor(D.theme, [['iconColor', 'color', 'Every icon on the site', { optional: true, placeholder: 'Accent', globalLabel: 'Use the accent colour', fallback: () => D.theme.accent, theme: true }]], () => { touch({ theme: true }); redraw(); }));
      drawList();
      wrap.append(h('details', { class: 'pe-ic-from' }, h('summary', {}, 'Where this colour comes from'),
        h('p', { class: 'pe-tip', text: 'The first one that is set shows; the ones under it are covered. Light mode has its own icon colour (Design → Text and icons → Icons).' }), list));
    };
    draw();
    return wrap;
  }

  /** A tap on a card, button or pop-up that fills itself from the services tree: what it shows is saved on the service,
      so the change stays after every refresh (svcbuttons.js). loc: the section it sits in, when there is one. */
  function renderService(d, sv, loc) {
    const D = Store.draft, c = (D.categories || []).find((x) => x && x.id === sv.id);
    if (!c) return false;
    const name = P(c.label) || c.id, hasPage = !!(c.page && (D.pages || []).some((p) => p && p.id === c.page));
    const changed = () => { touch(); dirty = true; };
    const btnBox = (which) => {
      const s = SVC_BUTTONS[which], now = svcButton(c, which), o = { off: now.hidden, label: now.own ? { ...(c[s.key].label || {}) } : { en: '', ar: '' } };
      const save = () => { c[s.key] = { off: !!o.off, label: { ...o.label } }; tidySvcButton(c, which); changed(); };
      return h('div', { class: 'pe-svc-btn' + (sv.btn === which ? ' on' : '') }, h('p', { class: 'pe-k', text: s.name }),
        F(o, 'off', 'toggle', 'Hide this button for “' + name + '” (its words stay saved)', {}, save),
        F(o, 'label', 'text', 'Its words (empty: ' + s.def.en + ' / ' + s.def.ar + ')', { wide: true, noAi: true }, save));
    };
    const order = sv.btn === 'more' ? ['more', 'page'] : ['page', 'more'];
    const buttons = hasPage ? order.map(btnBox) : [h('p', { class: 'pe-note', text: '“' + name + '” has no page yet, so it shows no More or See the service button. Give it a page in Services and categories (Its page).' })];
    const what = sv.popup ? (sv.popup === c.id ? 'its automatic pop-up' : 'a card in the automatic pop-up of another service') : sv.btn ? 'a button made from it' : 'its card';
    const head = h('div', { class: 'pe-head' },
      h('div', { class: 'pe-ttl' }, h('span', { class: 'pe-k', text: 'Edit on page' }), h('b', { text: name }), h('small', { text: 'Service · ' + what })),
      h('button', { type: 'button', class: 'pe-x', title: 'Close (Esc). Stops Edit on page', 'aria-label': 'Close', html: X, onclick: () => close() }));
    const toggleWords = (k, label) => F(c, k, 'toggle', label, {}, () => { if (!c[k]) delete c[k]; changed(); });
    const body = h('div', { class: 'pe-body' },
      h('p', { class: 'pe-note', text: 'This fills itself from your services tree. Changes here are saved on the service “' + name + '”, so they stay after every refresh and show everywhere it appears.' }),
      loc && loc.edit && canShape(loc.linked || loc.host === 'block' ? 'blockLib' : AREA[loc.host]) ? backgroundBox(loc.edit, { svc: d.cardSvc === c.id ? { id: c.id, name } : null, at: d.cardSvc === c.id ? 'one' : 'cards', onChange: () => { dirty = true; } }) : null,
      h('div', { class: 'pe-svc-btns' }, ...buttons),
      h('details', { class: 'pe-more', open: !sv.btn || null }, h('summary', {}, h('b', { text: 'Its words' })),
        F(c, 'label', 'text', 'Name', { wide: true, noAi: true }, changed),
        F(c, 'text', 'area', 'Short description (its card, pop-up and page banner)', { wide: true }, changed),
        toggleWords('hideDesc', 'Hide its short description on cards'),
        F(c, 'desc', 'area', 'Longer description (its pop-up and "Opens right here")', { wide: true }, changed)),
      h('details', { class: 'pe-more', open: sv.popup ? true : null }, h('summary', {}, h('b', { text: 'Its pop-up' })),
        F(c, 'popCta', 'select', 'Call to action at the bottom of its pop-up', { options: POP_CTA_CHOICES, wide: true }, () => { if (!c.popCta) delete c.popCta; changed(); }),
        h('p', { class: 'pe-tip' }, 'The look of every pop-up is in ', h('button', { type: 'button', class: 'linkish', text: 'Pages and content → Pop-ups', onclick: () => { close(true); Admin.sel.modals = null; openPanel('modals'); } }), '.')),
      h('p', { class: 'pe-tip', text: 'Its icon, colour, card picture and the rest are in its row in Services and categories.' }));
    const foot = h('div', { class: 'pe-foot' },
      h('button', { type: 'button', class: 'btn sm', html: IC.edit + 'Open the service', title: 'Pages and content → Services and categories, at this service', onclick: () => { close(true); openPanel('categories'); setTimeout(() => { if (Admin.revealService) Admin.revealService(c.id); }, 150); } }),
      loc ? h('button', { type: 'button', class: 'btn sm', text: 'The whole section', title: 'The section these cards sit in', onclick: () => render({ ...d, svc: '', svcBtn: '', part: 'section' }, loc) }) : null);
    const p = h('aside', { class: 'pe pe-svc', role: 'dialog', 'aria-label': 'Edit on page: ' + name }, head, body, foot);
    p.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
    show(p);
    return true;
  }

  function render(d, loc, focus = null) {
    const D = Store.draft;
    let title = '', where = '', slots = [], structure = false, note = null, sec = null, kind = 'section';
    if (des && des.target !== targetOf(loc)) endDesigns();
    if (loc.kind === 'modal') {
      const m = loc.modal;
      title = m.name || P(m.title) || 'Pop-up'; where = 'Pop-up · Type ' + m.type; kind = 'modal';
      slots = editSlots(m, [['kicker', 'text', 'Small label'], ['title', 'text', 'Title', { wide: true }], ['text', 'area', 'Short paragraph', { wide: true }]]);
    } else if (loc.kind === 'flow') {
      const f = loc.flow, it = loc.item;
      title = it ? P(it.label) || 'Flow item ' + (loc.index + 1) : f.name || 'Flow';
      where = 'Flow · ' + (f.name || f.id); kind = 'flow item';
      slots = it ? editSlots(it, api.flowFields(it)) : [];
      note = h('p', { class: 'pe-note', text: 'This flow can show in more than one place; the change shows everywhere it does.' });
    } else {
      sec = loc.sec; const edit = loc.edit, T = SECTION_TYPES[edit.type] || { fields: [] };
      title = secTitle(sec) || T.label || 'Section';
      if (loc.host === 'page') { const p = D.pages.find((x) => x.id === loc.hostId); where = 'Page · ' + (p ? P(p.title) || p.id : loc.hostId) + ' · section ' + (loc.index + 1) + ' of ' + loc.list.length; }
      else if (loc.host === 'modal') { const m = D.modals.find((x) => x.id === loc.hostId); where = 'Pop-up · ' + (m ? m.name || P(m.title) || m.id : loc.hostId) + ' · section ' + (loc.index + 1) + ' of ' + loc.list.length; }
      else where = 'Saved block · ' + P(loc.block && loc.block.name);
      slots = editSlots(edit, T.fields);
      if (loc.linked) note = h('p', { class: 'pe-note', text: 'This is a linked saved block. Changes here change the block itself, on every page that shows it.' });
      const lv = panelLevel(Store.perms, AREA[loc.host] || 'pages');
      structure = loc.host !== 'block' && (lv === 'edit' || lv === 'publish') && !wordsOnly(Store.perms, AREA[loc.host] || 'pages');
    }
    slots.kind = kind;
    let hit = d.part === 'image' ? matchPicture(slots, d.mid) : d.part === 'section' ? null : matchText(slots, d.text);
    if (!hit && d.part === 'image') { const ms = slots.filter((s) => s.media); if (ms.length === 1) hit = ms[0]; }
    if (focus) hit = slots.find((s) => !s.media && s.obj === focus) || slots.find((s) => !s.media && (s.owners || []).some((o) => o.item === focus)) || hit; // a card or row just added
    /* Background: the section, all its cards or the card that was tapped. Open when the section itself or the empty part of a card was tapped. */
    let bgBox = null;
    const canBg = loc.kind === 'section' && loc.edit && loc.edit.type !== 'block' && canShape(loc.linked || loc.host === 'block' ? 'blockLib' : AREA[loc.host]);
    const drawBg = (item, at, open) => backgroundBox(loc.edit, { item, at, open, onChange: () => { dirty = true; } });
    if (canBg) {
      const own = (hit && hit.owners && hit.owners.length ? hit.owners.map((o) => o.item) : []).find((it) => canItemBg(loc.edit, it)) || (!hit && d.card >= 0 && canItemBg(loc.edit) ? loc.edit.items[d.card] : null) || null;
      bgBox = drawBg(own, own ? 'one' : 'section', d.part === 'section' && !focus);
    }
    const showBg = (l) => {
      if (!bgBox) return;
      const nb = drawBg(l.kind === 'item' ? l.item : null, l.kind === 'item' ? 'one' : 'section', true); if (!nb) return;
      bgBox.replaceWith(nb); bgBox = nb; nb.scrollIntoView({ block: 'nearest' }); const s = nb.querySelector('summary'); if (s) s.focus({ preventScroll: true });
    };
    const parts = loc.kind === 'modal' ? null : partsBar(d, loc, hit, sec, focus, bgBox ? showBg : null);
    const designs = designsBox(loc);
    /* Site style or Custom for what was tapped: the section (or pop-up), and a tapped item's own icon look */
    const again = () => { dirty = true; const nl = locatePick(Store.draft, last) || loc; render(last, nl); };
    const lookRow = (t, what) => h('div', { class: 'ls-line pe-look' }, h('span', { class: 'pe-k', text: what }), lookBadge(t, { onChange: again }),
      h('button', { type: 'button', class: 'btn sm', text: 'Make site default or reset…', onclick: () => openLook(t, { onChange: again }) }));
    const looks = [];
    if (loc.kind === 'section' && loc.edit && loc.edit.type !== 'block') looks.push(lookRow({ kind: 'section', sec: loc.edit }, loc.linked ? 'Block look' : 'Section look'));
    if (loc.kind === 'modal') looks.push(lookRow({ kind: 'modal', modal: loc.modal }, 'Pop-up look'));
    if (d.part === 'icon' && loc.kind === 'section' && hit && hit.owners && hit.owners.length) { const it = hit.owners[hit.owners.length - 1].item; if (it && typeof it === 'object') looks.push(lookRow({ kind: 'item', sec: loc.edit, item: it }, 'This item\'s look')); }

    /* Where each setting comes from: this section → its page or pop-up → the site style (settingsource.js) */
    let sources = null;
    if (loc.kind === 'section' && loc.edit && loc.edit.type !== 'block' && (loc.host === 'page' || loc.host === 'modal')) {
      const host = loc.host === 'page' ? D.pages.find((x) => x.id === loc.hostId) : D.modals.find((x) => x.id === loc.hostId);
      if (host) sources = sourcesBox({ sec: loc.edit, host: { kind: loc.host, obj: host } }, { onChange: () => { dirty = true; } });
    } else if (loc.kind === 'modal' && loc.modal) sources = sourcesBox({ host: { kind: 'modal', obj: loc.modal } }, { onChange: () => { dirty = true; } });
    /* Edge shapes of a page section (top and bottom edge); the preview redraws as they change */
    const edges = loc.kind === 'section' && loc.host === 'page' && loc.edit && loc.edit.type !== 'block' && !wordsOnly(Store.perms, 'pages')
      ? h('details', { class: 'pe-more pe-edges' }, h('summary', {}, h('b', { text: 'Edge shapes' }), h('span', { text: ' · ' + edgeWords(edgesFor(D, loc.edit)) })), edgeFields(loc.edit, () => { dirty = true; }))
      : null;
    const main = h('div', { class: 'pe-main' });
    if (d.part === 'icon' && loc.kind === 'section') {
      const own = hit && hit.owners && hit.owners.length ? hit.owners[hit.owners.length - 1].item : null;
      main.append(iconBox({ sec: loc.edit, item: own }));
    } else if (loc.kind === 'flow' && loc.item && (loc.item.kind || 'button') !== 'svg' && (loc.item.icon || iconSource(D, { flowItem: loc.item, flow: loc.flow }).kind === 'service')) {
      main.append(iconBox({ flowItem: loc.item, flow: loc.flow }));
    }
    if (hit) main.append(fieldBox(hit, { picked: d.part !== 'icon' }));
    else main.append(h('p', { class: 'pe-miss', text: d.part === 'section' ? 'You tapped the section itself. Its words and pictures are below.' : d.part === 'image' ? 'This picture is set somewhere else (the section\'s look or the Library). Its other pictures and words are below.' : 'This text comes from somewhere else (a flow, a label or a whole-site setting), or it was changed by the site. The section\'s words are below.' }));

    const head = h('div', { class: 'pe-head' },
      h('div', { class: 'pe-ttl' }, h('span', { class: 'pe-k', text: 'Edit on page' }), h('b', { text: title }), h('small', { text: where })),
      h('button', { type: 'button', class: 'pe-x', title: 'Close (Esc). Stops Edit on page', 'aria-label': 'Close', html: X, onclick: () => close() }));
    const body = h('div', { class: 'pe-body' }, d.part === 'section' || !hit ? bgBox : null, ...(d.part === 'section' || !hit ? [] : [main, bgBox]), ...looks, d.part === 'icon' ? null : designs, note, d.part === 'section' || !hit ? main : null, edges, sources, d.part === 'icon' ? designs : null, slots.length ? allBoxes(slots, !hit) : null,
      h('p', { class: 'pe-tip', text: phone() ? 'Tap something else in the preview to change it.' : 'Tap something else in the preview to change it. The preview updates as you type.' }));

    const foot = h('div', { class: 'pe-foot' });
    if (structure && loc.list) {
      const list = loc.list, idx = () => list.indexOf(sec);
      const mv = (to) => { const t = moveWithin(list, idx(), to); if (t < 0) return; touch(); dirty = true; Admin.focusSec && Admin.focusSec(sec.id); toast('Moved to position ' + (t + 1) + ' of ' + list.length + '.'); render(d, { ...loc, index: t }); };
      const i = idx();
      foot.append(
        h('button', { type: 'button', class: 'btn sm', title: 'Move this section up', 'aria-label': 'Move this section up', html: UP, disabled: i <= 0 || null, onclick: () => mv('up') }),
        h('button', { type: 'button', class: 'btn sm', title: 'Move this section down', 'aria-label': 'Move this section down', html: DOWN, disabled: i >= list.length - 1 || null, onclick: () => mv('down') }));
    }
    foot.append(h('button', { type: 'button', class: 'btn sm', html: IC.edit + 'Full editor', title: 'Every setting of this ' + kind + ' in the studio', onclick: () => { const dd = last; close(true); dirty = false; api.goPick(dd); } }));

    const p = h('aside', { class: 'pe', role: 'dialog', 'aria-label': 'Edit on page: ' + title }, head, parts, body, foot);
    p.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.target.closest('.tp-pop')) { e.stopPropagation(); close(); } });
    show(p);
    const first = main.querySelector('input,textarea');
    if (first && !phone()) setTimeout(() => { first.focus({ preventScroll: true }); if (first.select && first.value && first.value.length < 200) first.select(); }, 30);
  }

  return {
    /** A tap in the preview. true keeps Edit on page listening; false hands over to the full editor. */
    open(d) {
      const D = Store.draft; if (!D || !d) return false;
      if (sheetSize === 'small') sheetSize = 'half'; // a tap on a part opens the panel again
      if (isStylePage(d.page)) { toast('This is the sample page "How your site looks". Its words are samples; change the look under Design.'); return true; }
      const loc = locatePick(D, d);
      /* a service card or button, or an automatic service pop-up: changes are kept on the service (svcbuttons.js) */
      const sv = d.part === 'icon' || d.flow ? null : svcFromPick(d);
      if (sv) { const lv = panelLevel(Store.perms, 'categories'); if (lv === 'edit' || lv === 'publish') { last = d; if (renderService(d, sv, loc && loc.kind === 'section' ? loc : null)) return true; } }
      const area = !loc ? '' : loc.kind === 'flow' ? 'flows' : loc.kind === 'section' ? AREA[loc.host] : loc.kind === 'modal' && designSettings(D).on && canShape('modals') ? 'modals' : '';
      if (!loc || !area || panelLevel(Store.perms, area) === 'view' || panelLevel(Store.perms, area) === 'none') { close(true); api.goPick(d); return false; }
      last = d; render(d, loc);
      return true;
    },
    /** Outline: "3 other designs" on a section row. Opens the picker on its own (no side panel); onDone runs after one is used.
        @param {{ page?: string, modal?: string, sec: string }} at */
    designsFor(at, onDone) {
      const D = Store.draft; if (!D || !at) return;
      if (!designSettings(D).on) { toast('Show 3 other designs is switched off. Switch it on in Design → Studio options.'); return; }
      const d = { page: at.page || '', modal: at.modal || '', sec: at.sec, flow: at.flow || '', item: -1, part: at.flow ? 'flow' : 'section', text: '', mid: '' };
      const loc = locatePick(D, d);
      if (!loc) { toast('That part is not there any more.'); return; }
      if (!canShape(areaFor(loc))) { toast('Your role can\'t change the design here.'); return; }
      if (loc.kind === 'section' && (!loc.edit || loc.edit.type === 'block')) { toast('This saved block is missing.'); return; }
      if (panel) close(true);
      endDesigns();
      findDesigns(loc, true, onDone);
    },
    /** The magic word: three designs, one picked and swapped in now (magicword.js). Returns { ok, say }. */
    magic,
    /** "Use this design" on one of the designs stacked in the preview. */
    useOpt(n) { if (!des || !last) return; const loc = locatePick(Store.draft, last); if (loc && targetOf(loc) === des.target) useDesign(loc, n); },
    /** An action from the bar on the picked part in the preview (embedtools.js). */
    act(a) { if (act) act(a); },
    /** "+ Add section here" in the preview: the ＋ gallery for that spot, then the new section opens in the panel. */
    addAt(g) {
      const D = Store.draft; if (!D || !g) return;
      const key = g.modal ? 'modal:' + g.modal : 'page:' + (g.page || (D.site && D.site.homePage) || ''), list = hostList(D, key);
      if (!list || /^_(blk|ad)\//.test(g.page || '') && !g.modal) { toast('Sections can\'t be added here.'); return; }
      if (!canShape(g.modal ? 'modals' : 'pages')) { toast('Your role can\'t add sections here.'); return; }
      const i = gapIndex(list, g), above = list[i - 1], below = list[i];
      const where = above && below ? 'Between “' + shortName(above, secTitle) + '” and “' + shortName(below, secTitle) + '”' : below ? 'Above “' + shortName(below, secTitle) + '”' : above ? 'Below “' + shortName(above, secTitle) + '”' : 'On this ' + (g.modal ? 'modal' : 'page');
      openQuickAdd({ inModal: !!g.modal, where, category: catAt(g.modal ? 'modal' : 'page', g.modal || g.page || (D.site && D.site.homePage)), onAdd: (ns, entry) => {
        beforeChange();
        insertAt(list, gapIndex(list, g), ns); ns = Array.isArray(ns) ? ns[0] : ns;
        touch(); dirty = true; Admin.focusSec && Admin.focusSec(ns.id); undoToast('Added “' + entry.label + '”.');
        last = { page: g.page || '', modal: g.modal || '', sec: ns.id, flow: '', item: -1, part: 'section', text: '', mid: '', card: -1 };
        const nl = locatePick(Store.draft, last); if (nl) render(last, nl);
      } });
    },
    /** Who may add sections from the preview: on pages, in modals. */
    gaps: () => ({ page: canShape('pages'), modal: canShape('modals') }),
    close,
    isOpen: () => !!panel,
  };
}
