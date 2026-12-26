/* ================= STUDIO › SECTION TOOLS =================
   Pages → Sections and modals:
   - Copy look / Paste look: a section's own colours, sizes, animation, picture effects, background effect, heading
     style, icon placement and timing onto another section (any page, any tab of this browser). Pages: Copy page look.
   - Select several: tick sections, then hide, show, duplicate, gather at the top or bottom, move to another page or
     modal, paste a look, save as blocks or remove them, in one go.
   - Earlier versions: put one section back as it was earlier in this visit, or as it is on the published site.
   - Undo and Redo for every change in the studio (history.js), in the toolbar under the tabs and with Ctrl+Z / Ctrl+Shift+Z.
   The model is in pagetools.js; nothing here is saved except the look clipboard (localStorage "dorma.lookClip"). */
import { h, plain } from './core';
import { Store } from './store';
import { Admin, IC, toast, touch, confirmInline, secTitle } from './admin';
import { copyLook, pasteLook, lookSummary, bulkHide, bulkDuplicate, bulkRemove, bulkMove, bulkGather, moveTargets, sectionVersions, restoreSection } from './pagetools';
import { addBlock } from './blocks';
import { canon } from './navmodel';
import { canBeBlock } from './blockpanel';
import { openLook, resetSections } from './sitestylepanel';
import { lookStatus } from './sitestyle';

const CLIP_KEY = 'dorma.lookClip';
export function readClip(kind = 'section') {
  try { const c = JSON.parse(localStorage.getItem(CLIP_KEY + (kind === 'page' ? '.page' : '')) || 'null'); return c && c.look ? c : null; } catch { return null; }
}
function writeClip(c) { try { localStorage.setItem(CLIP_KEY + (c.kind === 'page' ? '.page' : ''), JSON.stringify(c)); return true; } catch { return false; } }

/** Extra items for a section's menu: look and earlier versions. */
export function sectionMenuItems(s, list, redraw) {
  const clip = readClip(), linked = s.type === 'block';
  const items = [
    'line',
    { label: 'Copy look', disabled: linked, hint: linked ? 'A linked saved section takes its look from its own settings (Saved sections)' : 'Colours, sizes, animation, effects, heading style and timing', run: () => {
      writeClip(copyLook(s, { from: secTitle(s) })); toast('Look copied from “' + secTitle(s) + '”: ' + lookSummary(readClip()) + '. Open another section’s menu → Paste look.'); } },
    { label: clip ? 'Paste look from “' + short(clip.from) + '”' : 'Paste look', disabled: !clip || linked, hint: clip ? 'Gives this section: ' + lookSummary(clip) : 'Copy a look first', run: () => {
      if (pasteLook(s, readClip())) { touch(); redraw(); toast('Look pasted. Undo puts it back.'); } else toast('This section already has that look.'); } },
    { label: 'Paste look on every section here', disabled: !clip, hint: 'Every section on this page or pop-up (not linked saved sections or carousels)', run: () => {
      const c = readClip(); let n = 0; list.forEach((x) => { if (x.type !== 'block' && x.type !== 'heroCarousel' && pasteLook(x, c)) n++; });
      touch(); redraw(); toast(n ? 'Look pasted on ' + n + (n === 1 ? ' section' : ' sections') + '. Undo puts it back.' : 'They all have that look already.'); } },
    { label: lookStatus(Store.draft, { kind: 'section', sec: s }).custom ? 'Custom look: make it the site default or reset…' : 'Look: follows the site style…', disabled: linked, hint: linked ? 'A linked saved section takes its look from its own settings (Saved sections)' : 'See its own look settings, make them the site default, or reset it to the site style', run: () => openLook({ kind: 'section', sec: s }, { onChange: redraw }) },
    'line',
    { label: 'Earlier versions…', hint: 'Put this section back as it was earlier, or as it is on the published site', run: () => openVersions(s, redraw) },
  ];
  return items;
}
const short = (t) => { t = plain(t) || 'a section'; return t.length > 22 ? t.slice(0, 20) + '…' : t; };

/* ---------- earlier versions of one section ---------- */
const hhmm = (ms) => { try { return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); } catch { return ''; } };
/** What differs between two versions, in words ("title, cards, look"). */
function differs(a, b) {
  const keys = new Set([...Object.keys(a || {}), ...Object.keys(b || {})]), out = [];
  const name = { title: 'heading', eyebrow: 'eyebrow', lede: 'short paragraph', text: 'text', items: 'items', slides: 'slides', media: 'picture', button: 'button', style: 'look', anim: 'animation', hidden: 'shown or hidden', anchor: 'label', bgfx: 'background effect', timing: 'timing', num: 'number', logoBlock: 'logo', ctaBlock: 'buttons', flowUnder: 'flow under it', headIcon: 'icon', imgfx: 'picture effects', bullets: 'bullet points', caption: 'caption' };
  const cv = (x) => JSON.stringify(canon({ v: x }).v ?? null);
  keys.forEach((k) => {
    if (k === 'id' || cv(a && a[k]) === cv(b && b[k])) return;
    if ((a && a[k]) === undefined && b && b[k] && typeof b[k] === 'object') return; // settings an editor filled in with their defaults when opened
    out.push(name[k] || k);
  });
  return out.slice(0, 6).join(', ') + (out.length > 6 ? '…' : '');
}
export function openVersions(s, redraw) {
  const D = Store.draft, hist = Admin.hist;
  const vs = sectionVersions(D, s.id, hist ? hist.snapshots() : [], Store.live || null);
  const body = h('div', { class: 'qa-ver' });
  if (!vs.length) body.append(h('p', { class: 'qa-empty', text: 'No earlier version of this section yet. Versions are kept from the moment you opened the studio, and the published one appears once it differs from the draft.' }));
  vs.forEach((v) => body.append(h('div', { class: 'qa-ver-row' },
    h('div', { class: 'grow' }, h('b', { text: (v.at ? v.label + ', ' + hhmm(v.at) : v.label) }), h('small', { text: '“' + (plain(secTitle(v.sec)) || 'Section') + '” · different: ' + (differs(v.sec, s) || 'small details') })),
    h('button', { type: 'button', class: 'btn sm primary', text: 'Restore this version', onclick: () => { if (restoreSection(D, v.sec)) { touch(); close(); redraw(); toast('Section restored. Undo puts the newer one back.'); } else toast('This section is not on the site any more.'); } }))));
  const close = () => { scrim.remove(); document.removeEventListener('keydown', esc, true); };
  const esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  const scrim = h('div', { class: 'qa-scrim', onclick: (e) => { if (e.target === scrim) close(); } },
    h('div', { class: 'qa-box', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Earlier versions', style: 'width:min(640px,100%)' },
      h('div', { class: 'qa-head' }, h('div', { class: 'qa-ttl' }, h('h2', { text: 'Earlier versions' }), h('p', { class: 'qa-where', text: 'Section: ' + secTitle(s) + ' · Restoring changes only this section; Undo brings the newer one back.' })),
        h('button', { type: 'button', class: 'qa-x', 'aria-label': 'Close', html: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3 3 13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>', onclick: close })), body));
  (document.querySelector('.adm') || document.body).append(scrim); document.addEventListener('keydown', esc, true);
}

/* ---------- several sections at once ---------- */
/**
 * The bar shown while "Select several" is on.
 * @param {object[]} list the sections; @param {Set<string>} sel picked ids; o.host "page:<id>"; o.redraw(); o.done()
 */
export function bulkBar(list, sel, { host = '', redraw, done }) {
  const D = Store.draft, n = sel.size, picked = list.filter((s) => sel.has(s.id));
  const go = (fn, msg) => { const r = fn(); touch(); redraw(); if (msg) toast(typeof msg === 'function' ? msg(r) : msg); };
  const btn = (label, fn, o = {}) => h('button', { type: 'button', class: 'btn sm' + (o.primary ? ' primary' : '') + (o.danger ? ' danger' : ''), disabled: (!n || o.disabled) || null, title: o.title || null, html: (o.icon || '') + label, onclick: fn });
  const targets = moveTargets(D, null).filter((t) => t.key !== host);
  const mv = h('select', { 'aria-label': 'Move the picked sections to', disabled: !n || null }, h('option', { value: '', text: 'Move to…' }), ...targets.map((t) => h('option', { value: t.key, text: t.label })));
  mv.addEventListener('change', () => { const k = mv.value; if (!k) return; const t = targets.find((x) => x.key === k);
    go(() => bulkMove(D, list, sel, k), (moved) => { moved.forEach((s) => sel.delete(s.id)); return moved.length ? 'Moved ' + moved.length + ' to ' + (t ? t.label : 'the other place') + ', at the end.' : 'Nothing moved (a carousel can only go on a page).'; }); });
  const clip = readClip();
  const bar = h('div', { class: 'qa-bulk', role: 'toolbar', 'aria-label': 'Picked sections' },
    h('b', { text: n ? n + ' picked' : 'Tick sections' }),
    h('button', { type: 'button', class: 'btn sm', text: n === list.length ? 'None' : 'All', onclick: () => { if (n === list.length) sel.clear(); else list.forEach((s) => sel.add(s.id)); redraw(); } }),
    btn('Hide', () => go(() => bulkHide(list, sel, true), (k) => k + ' hidden.'), { icon: IC.eyeOff }),
    btn('Show', () => go(() => bulkHide(list, sel, false), (k) => k + ' shown.'), { icon: IC.eye }),
    btn('Duplicate', () => go(() => bulkDuplicate(list, sel), (ids) => ids.length + ' copied, each right below its original.'), { icon: IC.copy }),
    btn('To the top', () => go(() => bulkGather(list, sel, 'top'), 'Moved to the top, in their order.')),
    btn('To the bottom', () => go(() => bulkGather(list, sel, 'bottom'), 'Moved to the bottom, in their order.')),
    targets.length ? mv : null,
    clip ? btn('Paste look', () => go(() => picked.filter((s) => s.type !== 'block' && s.type !== 'heroCarousel' && pasteLook(s, clip)).length, (k) => 'Look pasted on ' + k + '.'), { title: 'From “' + clip.from + '”: ' + lookSummary(clip) }) : null,
    btn('Reset to site style', (e) => confirmInline(e.currentTarget, 'Reset ' + n + (n === 1 ? ' section' : ' sections') + ' to the site style?\nTheir own colours, sizes, icons and effects go. Words and pictures stay. Undo brings them back.', () => { if (resetSections(picked)) redraw(); }, 'Reset'), { title: 'The picked sections drop their own look and follow Design again (words and pictures stay)' }),
    btn('Save to use later', () => go(() => picked.filter(canBeBlock).map((s) => addBlock(D, { section: s, name: secTitle(s) })).filter(Boolean).length, (k) => k ? k + ' saved to use later (the sections stay here too). Find them in the ＋ gallery under My saved sections.' : 'These can’t be saved (carousels and linked saved sections).'), { icon: IC.blocks }),
    btn('Remove', (e) => confirmInline(e.currentTarget, 'Remove ' + n + (n === 1 ? ' section' : ' sections') + '? Undo brings them back.', () => go(() => bulkRemove(list, sel), (g) => { g.forEach((s) => sel.delete(s.id)); return g.length + ' removed. Undo brings them back.'; })), { danger: true }),
    h('button', { type: 'button', class: 'btn sm primary', text: 'Done', onclick: done }));
  return bar;
}

/* ---------- a page's look ---------- */
export function pageLookButtons(p, redraw) {
  const clip = readClip('page');
  return h('span', { class: 'qa-undo' },
    h('button', { type: 'button', class: 'btn sm', text: 'Copy page look', title: 'Layout, this page’s own text colours and header', onclick: () => { writeClip(copyLook(p, { kind: 'page', from: plain(p.title) || p.id })); toast('Page look copied: ' + lookSummary(readClip('page')) + '. Open another page → Paste page look.'); redraw(); } }),
    h('button', { type: 'button', class: 'btn sm', disabled: !clip || null, text: clip ? 'Paste page look from “' + short(clip.from) + '”' : 'Paste page look', onclick: () => { if (pasteLook(p, readClip('page'))) { touch({ theme: true }); redraw(); toast('Page look pasted. Undo puts it back.'); } else toast('This page already has that look.'); } }));
}

/* ---------- undo and redo ---------- */
const UNDO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14 4 9l5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 9h10a6 6 0 0 1 0 12h-3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
const REDO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 14 5-5-5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 9H10a6 6 0 0 0 0 12h3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
/** Undo and Redo buttons for the toolbar under the tabs. sync() updates them. */
export function undoTools({ undo, redo, can }) {
  const u = h('button', { type: 'button', class: 'btn sm qa-u', title: 'Undo (Ctrl+Z)', 'aria-label': 'Undo', html: UNDO, onclick: undo });
  const r = h('button', { type: 'button', class: 'btn sm qa-r', title: 'Redo (Ctrl+Shift+Z)', 'aria-label': 'Redo', html: REDO, onclick: redo });
  const box = h('span', { class: 'qa-undo', role: 'group', 'aria-label': 'Undo and redo' }, u, r);
  box._sync = () => { const c = can(); u.disabled = !c.undo; r.disabled = !c.redo; };
  box._sync();
  return box;
}
