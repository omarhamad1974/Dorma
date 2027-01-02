/* ================= STUDIO WAYFINDING =================
   Helps the editor know where they are, above all on a phone:
   - a "you are here" trail at the top (Quick mode › Pages and content › Pages › Services › Section › Item); every step is tappable
   - on phones, a bottom bar in thumb reach: Up one level (or Done), the save and publish status, and five tabs
     (Outline, Content, Design, Library, More) with the current area lit
   - one editor at a time on phones: opening an item hides everything around it until Done
   - a Quick mode screen: one big search over the whole studio, Tap to edit, big tiles for daily jobs (quickmodel.js),
     pinned and recent places, and every area under All settings
   - "What changed": the list of edits not live yet, each one tappable, with Publish
   - "Edit this" from the live preview: tap text, a picture or a button to open its editor
   Recent and pinned places and the phone settings are kept in this browser only. Pure logic is in navmodel.js. */
import { openAround } from './reveal';
import { tabHeads } from './tabcombos';
import { changeList, searchIndex, searchFind, pushRecent, togglePin, isPinned, stillThere, goKey, CHANGE_WORD } from './navmodel';
import { placeNow } from './carouselfields';
import { TILES, MAX_TILES, tilesFor, toggleTile, moveTile, tileCount } from './quickmodel';
import { searchHowto, groupHowto } from './howto';
import './howto.css';
import { WORKSPACES, workspaceOf, workspaceTiles, workspacePanels } from './workspaces';
import { tabSay } from './tabinfo';
import './phonenav.css';
import './phonefit.css'; // last, so it wins over each panel's own widths

function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v; else if (k === 'text') el.textContent = String(v); else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)));
  return el;
}
const read = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked */ } };
const RECENT_KEY = 'dorma.recent', PIN_KEY = 'dorma.pins', PHONE_KEY = 'dorma.phoneNav', TILES_KEY = 'dorma.quickTiles';
export const PHONE_DEFAULT = { focus: true, start: true, all: false };
export const phoneSettings = () => ({ ...PHONE_DEFAULT, ...(read(PHONE_KEY, {}) || {}) });

const I = {
  home: '<svg viewBox="0 0 24 24"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/></svg>',
  outline: '<svg viewBox="0 0 24 24"><path d="M4 5h6M4 12h6M4 19h6M14 5h6M14 12h6M14 19h6"/></svg>',
  content: '<svg viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/></svg>',
  design: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="8.5" cy="10" r="1.3"/><circle cx="12" cy="7.5" r="1.3"/><circle cx="15.5" cy="10" r="1.3"/><path d="M12 21c-1.5 0-2-1-2-2s1-1.5 1-2.5S10 15 9 15"/></svg>',
  library: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 16 5-5 4 4 3-3 6 6"/></svg>',
  more: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>',
  up: '<svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>',
  done: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 17l-5.2 2.7 1-5.9-4.3-4.1 5.9-.8z"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  x: '<svg viewBox="0 0 16 16"><path d="M3 3l10 10M13 3 3 13"/></svg>',
  dish: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/></svg>',
  pick: '<svg viewBox="0 0 24 24"><path d="M4 4l7 17 2.5-7.5L21 11z"/></svg>',
  publish: '<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  chev: '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
  mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  upload: '<svg viewBox="0 0 24 24"><path d="M12 16V4M6 9l6-6 6 6M5 20h14"/></svg>',
  inbox: '<svg viewBox="0 0 24 24"><path d="M3 13l2.6-7.2A2 2 0 0 1 7.5 4.5h9a2 2 0 0 1 1.9 1.3L21 13v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 13h5l1.5 2.5h5L16 13h5"/></svg>',
  clients: '<svg viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 12h18"/></svg>',
  present: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 21h8M12 16v5"/></svg>',
  price: '<svg viewBox="0 0 24 24"><path d="M20 12l-8 8-9-9V3h8z"/><circle cx="7.5" cy="7.5" r="1.5"/></svg>',
  social: '<svg viewBox="0 0 24 24"><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.2 10.9 15.8 7.1M8.2 13.1l7.6 3.8"/></svg>',
  slides: '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="12" height="14" rx="1.5"/><path d="M3 7v10M21 7v10"/></svg>',
  shop: '<svg viewBox="0 0 24 24"><path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
  news: '<svg viewBox="0 0 24 24"><path d="M5 4h14v16H5z"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>',
  lang: '<svg viewBox="0 0 24 24"><path d="M4 5h8M8 3v2M6 5c0 4 3 7 6 8M10 5c0 4-3 7-6 8"/><path d="M13 21l4-9 4 9M14.5 18h5"/></svg>',
  care: '<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.3-9.4C1.4 8.1 3.6 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.8 1.2-1.7 2.8-2.8 4.8-2.8 3.6 0 5.8 3.6 4.5 7.1C19.5 16.4 12 21 12 21z"/></svg>',
  tune: '<svg viewBox="0 0 24 24"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>'
};
/* The five places in the bottom bar. Anything else is under More. */
const TABS = [['outline', 'Site map', I.outline], ['content', 'Pages', I.content], ['design', 'Design', I.design], ['media', 'Library', I.library], ['more', 'More', I.more]];
const MAIN_GROUPS = new Set(['outline', 'content', 'design', 'media']);
const phoneMq = () => matchMedia('(max-width:900px)');

/**
 * @param root  the studio element (.adm)
 * @param api   { panels, groups, admin, store, openPanel, publish, fresh, viewSite, previewDraft, newMenu, preview, toggleMode, modeLabel, signOut, toast, badges }
 */
export function mountWayfinding(root, api) {
  const A = api.admin, body = () => root.querySelector('#admBody');
  let lastEl = null, focusCard = null, lastPlace = '', countTimer = 0, changes = [];

  /* ---------- where am I ---------- */
  const panelLabel = k => (api.panels.find(p => p[0] === k) || [])[1] || 'Studio';
  const groupOf = k => api.groups.find(g => g[3].includes(k)) || api.groups[0];
  const subTitle = c => { const t = c.querySelector(':scope > .sub-head .t'); return t ? t.textContent.trim() : 'Item'; };
  const openSubs = el => { const out = []; let n = el && el.closest ? el.closest('.sub-item') : null; while (n && root.contains(n)) { if (!n.classList.contains('closed')) out.unshift(n); n = n.parentElement && n.parentElement.closest('.sub-item'); } return out; };
  const cardOf = el => el && el.closest ? el.closest('.card-a') : null;
  const cardName = c => { const t = c && c.querySelector(':scope > h2'); return t ? t.textContent.replace(/\s+/g, ' ').trim().split(' · ')[0] : ''; };

  /** The trail, outermost first: [{label, kind, act}] */
  function trail() {
    const b = body(), k = A.panel, G = groupOf(k), steps = [];
    steps.push({ label: 'Quick mode', kind: 'home', act: () => openStart() });
    steps.push({ label: G[1], kind: 'group', act: () => openGroup(G) });
    steps.push({ label: panelLabel(k), kind: 'panel', act: () => { setFocus(null); scrollTo({ top: 0, behavior: 'smooth' }); } });
    if (!b) return steps;
    const cur = b.querySelector('.md-head .md-cur');
    if (cur && cur.textContent.trim() && cur.textContent.trim() !== 'Choose…') steps.push({ label: cur.textContent.trim(), kind: 'item', act: () => { setFocus(null); const head = b.querySelector('.md-head'); if (head && phoneMq().matches && head.getAttribute('aria-expanded') !== 'true') head.click(); scrollTo({ top: 0, behavior: 'smooth' }); } });
    const at = focusCard && focusCard.isConnected ? focusCard : (lastEl && lastEl.isConnected && b.contains(lastEl) ? lastEl : null);
    if (at) {
      const c = cardOf(at), cn = cardName(c);
      if (c && cn && !/^preview$/i.test(cn)) steps.push({ label: cn, kind: 'card', act: () => { setFocus(null); c.scrollIntoView({ behavior: 'smooth', block: 'start' }); } });
      openSubs(at).forEach(s => steps.push({ label: subTitle(s), kind: 'sub', el: s, act: () => { if (phoneFocus()) setFocus(s); s.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }));
    }
    return steps;
  }
  /** Where the editor is, as a place that can be gone back to (recent, pinned). */
  function place() {
    const k = A.panel, steps = trail(), last = steps[steps.length - 1];
    const go = { panel: k };
    if (A.sel && A.sel[k]) go.sel = A.sel[k];
    const subs = steps.filter(s => s.kind === 'sub');
    const secEl = subs.map(s => s.el).find(e => e && e.dataset.sec);
    if (secEl) go.section = secEl.dataset.sec;
    const inner = subs[subs.length - 1];
    if (inner && !(inner.el && inner.el.dataset.sec)) go.open = inner.label;
    return { label: last.label, where: steps.slice(1, -1).map(s => s.label).join(' › '), go };
  }

  /* ---------- top: the trail ---------- */
  const crumbs = h('nav', { class: 'wf-crumbs', 'aria-label': 'You are here' });
  const pinBtn = h('button', { class: 'wf-pin', type: 'button', html: I.star, onclick: () => { const p = place(); write(PIN_KEY, togglePin(read(PIN_KEY, []), p)); api.toast(isPinned(read(PIN_KEY, []), p.go) ? 'Pinned. Find it in Quick mode.' : 'Unpinned.'); drawCrumbs(); } });
  /* phones: the tools row scrolls away, so Undo sits on the trail, always in reach */
  const undoBtn = h('button', { class: 'wf-undo', type: 'button', title: 'Undo the last change', 'aria-label': 'Undo the last change', html: '<svg viewBox="0 0 24 24"><path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/></svg>', onclick: () => A.undo && A.undo() });
  function drawCrumbs() {
    const steps = trail(); crumbs.textContent = '';
    const ol = h('ol', {});
    steps.forEach((s, i) => {
      const lastOne = i === steps.length - 1;
      ol.append(h('li', { class: 'k-' + s.kind },
        h('button', { type: 'button', class: lastOne ? 'cur' : '', 'aria-current': lastOne ? 'location' : null, title: s.kind === 'home' ? 'Quick mode: search, daily jobs, pinned and recent places' : 'Go to ' + s.label, html: s.kind === 'home' ? I.home + '<span class="sr">Quick mode</span>' : '', onclick: s.act }, s.kind === 'home' ? null : s.label)));
    });
    const p = place(), on = isPinned(read(PIN_KEY, []), p.go);
    pinBtn.classList.toggle('on', on); pinBtn.setAttribute('aria-pressed', String(on));
    pinBtn.title = on ? 'Unpin this place' : 'Pin this place to Quick mode'; pinBtn.setAttribute('aria-label', pinBtn.title);
    crumbs.append(ol, undoBtn, pinBtn);
    requestAnimationFrame(() => { ol.scrollLeft = ol.scrollWidth; });
    drawUp(steps);
    remember(p, steps);
  }
  function remember(p, steps) {
    if (steps.length < 4 && !['proposals', 'clients', 'inbox', 'health', 'backups', 'theme', 'text', 'iconLook', 'buttons', 'pictures', 'layout', 'cards', 'headerMenu', 'logo', 'site', 'motion', 'style'].includes(A.panel)) return; // tabs with a list are remembered once something is chosen
    const k = goKey(p.go); if (k === lastPlace) return; lastPlace = k;
    write(RECENT_KEY, pushRecent(read(RECENT_KEY, []), p));
  }

  /* ---------- bottom: Up / Done, status, tabs (phones) ---------- */
  const upBtn = h('button', { class: 'wf-up', type: 'button' });
  const status = h('button', { class: 'wf-status', type: 'button', 'aria-haspopup': 'dialog', onclick: () => openChanges() });
  const tabs = h('div', { class: 'wf-tabs', role: 'tablist', 'aria-label': 'Studio areas' });
  TABS.filter(([g]) => !api.system || g === 'more' || api.groups.some((G) => G[0] === g)).forEach(([g, l, ic]) => tabs.append(h('button', { type: 'button', role: 'tab', 'data-wf': g, 'data-g': g === 'more' ? null : g, html: ic + '<span>' + l + '</span>', onclick: () => g === 'more' ? openMore() : goGroup(g) })));
  const dock = h('div', { class: 'wf-dock' }, h('div', { class: 'wf-strip' }, upBtn, status), tabs);
  root.append(dock);

  function drawUp(steps) {
    const f = focusCard && focusCard.isConnected;
    if (f) { upBtn.innerHTML = I.done + '<span>Done</span>'; upBtn.className = 'wf-up is-done'; upBtn.title = 'Close this editor and go back up'; upBtn.onclick = () => upOne(); upBtn.hidden = false; return; }
    const parent = steps.length > 3 ? steps[steps.length - 2] : null;
    if (!parent) { upBtn.hidden = true; return; }
    upBtn.hidden = false; upBtn.className = 'wf-up';
    upBtn.innerHTML = I.up + '<span><small>Up to</small>' + esc(parent.kind === 'home' ? 'Quick mode' : parent.label) + '</span>';
    upBtn.title = 'Up one level'; upBtn.onclick = () => upOne();
  }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /** Up one level: close the open editor (back to the one around it), or leave the card, or go to the list. */
  function upOne() {
    const b = body(); if (!b) return;
    const at = focusCard && focusCard.isConnected ? focusCard : (lastEl && lastEl.isConnected ? lastEl : null);
    const subs = openSubs(at);
    if (subs.length) {
      const inner = subs[subs.length - 1]; inner.classList.add('closed');
      const outer = subs[subs.length - 2] || null;
      lastEl = outer || cardOf(inner) || null;
      setFocus(outer && phoneFocus() ? outer : null);
      (outer ? outer : inner).scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(() => inner.scrollIntoView({ block: 'nearest' }), 380);
    } else if (at && cardOf(at)) { lastEl = null; setFocus(null); scrollTo({ top: 0, behavior: 'smooth' }); }
    else { const head = b.querySelector('.md-head'); if (head && head.getAttribute('aria-expanded') !== 'true') head.click(); scrollTo({ top: 0, behavior: 'smooth' }); }
    drawCrumbs();
  }

  function drawStatus() {
    const st = api.store.Store.status, diff = api.store.draftDiffers();
    const n = diff ? changes.length : 0;
    let cls = 'ok', text = api.system ? 'Saved' : 'Live is up to date';
    if (st === 'saving' || st === 'pending') { cls = 'saving'; text = st === 'saving' ? 'Saving…' : 'Unsaved changes'; }
    else if (st === 'error') { cls = 'err'; text = api.store.Store.statusMsg || "Couldn't save"; }
    else if (diff) { cls = 'diff'; text = n ? n + (n === 1 ? ' change' : ' changes') + ' not live' : 'Not live yet'; }
    const send = diff && api.cantPublish && api.cantPublish().length > 0;
    status.className = 'wf-status ' + cls; status.innerHTML = '<i></i><span>' + esc(text) + '</span>' + (diff && st !== 'error' ? '<b>' + (send ? 'Send' : 'Publish') + '</b>' : '');
    status.title = diff ? 'See what changed and publish' : api.system ? 'Your changes are saved' : 'Everything is live';
  }
  function countChanges() { clearTimeout(countTimer); countTimer = setTimeout(() => { const S = api.store.Store; changes = api.store.draftDiffers() ? changeList(S.draft, S.live) : []; drawStatus(); }, 500); }

  function drawTabs() {
    const g = groupOf(A.panel)[0], cur = MAIN_GROUPS.has(g) ? g : 'more';
    tabs.querySelectorAll('button').forEach(b => { const on = b.dataset.wf === cur; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
    const more = tabs.querySelector('[data-wf=more]'), n = (api.badges && api.badges().unread) || 0;
    let dot = more.querySelector('.adm-badge'); if (dot) dot.remove();
    if (n > 0) more.append(h('span', { class: 'adm-badge', text: n > 99 ? '99+' : String(n), 'aria-label': n + ' unread' }));
  }
  /* On a phone an area opens as a plain list of its tabs (two taps at most to any tab); an area of one tab opens it. */
  function goGroup(g) { const G = api.groups.find(x => x[0] === g); if (!G) return; setFocus(null); if (G[3].length > 1 && phoneMq().matches) { openGroup(G); return; } closeSheet(); api.openPanel(api.lastSub(g) || G[3][0]); }
  /* Phones: the row of tabs gives way to one button with the tab's name; it opens the list of the area's tabs. */
  function drawTabPick() {
    const sub = root.querySelector('#admSub'); if (!sub) return;
    const old = sub.querySelector('.wf-tabpick'); if (old) old.remove();
    const G = groupOf(A.panel); if (!G || G[3].length < 2) return;
    const i = G[3].indexOf(A.panel);
    sub.prepend(h('button', { type: 'button', class: 'wf-tabpick', 'aria-haspopup': 'dialog', title: 'Other tabs in ' + G[1], onclick: () => openGroup(G) },
      h('b', { text: panelLabel(A.panel) }), h('small', { text: (i + 1) + ' of ' + G[3].length }), h('span', { class: 'wf-row-i', html: I.down })));
  }
  /* Phones: rare settings (Advanced) stay hidden until "Show all settings" is on; a line at the end of the tab says so. */
  function drawAllHint() {
    const all = phoneSettings().all; root.classList.toggle('wf-all', !!all);
    const b = body(); if (!b) return; const old = b.querySelector('.wf-allhint'); if (old) old.remove();
    if (all || !b.querySelector('details.adv:not([open]), details.adv-groups:not([open])')) return;
    b.append(h('p', { class: 'wf-allhint' }, 'A few rare settings are hidden on the phone. ',
      h('button', { type: 'button', class: 'linkish', text: 'Show all settings', onclick: () => { write(PHONE_KEY, { ...phoneSettings(), all: true }); drawAllHint(); } })));
  }

  /* ---------- one editor at a time (phones) ---------- */
  const phoneFocus = () => phoneMq().matches && phoneSettings().focus;
  function clearHidden() { root.querySelectorAll('[data-wf-hide]').forEach(e => e.removeAttribute('data-wf-hide')); }
  function setFocus(card) {
    clearHidden(); focusCard = card && card.isConnected ? card : null;
    root.classList.toggle('wf-focus', !!focusCard);
    if (focusCard) {
      lastEl = focusCard;
      const b = body(); let el = focusCard;
      while (el && el !== b && el.parentElement) { [...el.parentElement.children].forEach(s => { if (s !== el && !s.classList.contains('confirm')) s.setAttribute('data-wf-hide', ''); }); el = el.parentElement; }
      requestAnimationFrame(() => focusCard && focusCard.scrollIntoView({ block: 'start' }));
    }
    drawCrumbs();
  }

  /* ---------- going to a place ---------- */
  function go(g) {
    if (!g || !g.panel) return;
    g = placeNow(api.store.Store.draft, g); // carousels are on their page
    closeSheet(); setFocus(null); lastEl = null;
    if (g.sel) A.sel[g.panel] = g.sel;
    if (g.section) A.openSec = g.section;
    api.openPanel(g.panel);
    setTimeout(() => {
      const b = body(); if (!b) return;
      let card = g.section ? b.querySelector('.sub-item[data-sec="' + CSS.escape(g.section) + '"]') : null;
      if (!card && g.open) card = [...b.querySelectorAll('.sub-item')].find(s => subTitle(s) === g.open) || null;
      if (card) { openAround(card); if (card.classList.contains('closed') && card._open) card._open(); lastEl = card; if (phoneFocus()) setFocus(card); else { card.scrollIntoView({ behavior: 'smooth', block: 'start' }); drawCrumbs(); } }
      else drawCrumbs();
      if (g.rename) setTimeout(() => focusRename(card || b, true), 450);
    }, 90);
  }
  /** Arriving from a name label on the site: put the cursor in the "Name in the studio" (or title) box, ready to rename. */
  function focusRename(root, scroll) {
    const box = root && [...root.querySelectorAll('[data-rename]')].find(el => !el.closest('.sub-item.closed') && (!root.matches('.sub-item') || el.closest('.sub-item') === root));
    const input = box && box.querySelector('input,textarea'); if (!input) return;
    box.classList.add('rename-flash'); setTimeout(() => box.classList.remove('rename-flash'), 2400);
    if (scroll) box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    input.focus({ preventScroll: true }); try { input.select(); } catch { /* not a text box */ }
  }
  /** From the live preview's "Edit this": open the editor of what was tapped and put the cursor in the matching box. */
  function goPick(d) {
    const D = api.store.Store.draft; let g = null;
    if (d.part === 'flow' && d.flow && (D.flows || []).some(f => f.id === d.flow)) {
      const f = D.flows.find(x => x.id === d.flow), it = f.items[d.item];
      const label = it ? (typeof it.label === 'object' && it.label ? (it.label.en || it.label.ar || '') : String(it.label || '')) : '';
      g = { panel: 'flows', sel: f.id, open: label || undefined };
    } else if (d.modal && (D.modals || []).some(m => m.id === d.modal)) {
      const m = D.modals.find(x => x.id === d.modal);
      g = { panel: 'modals', sel: m.id }; if (d.sec && (m.sections || []).some(s => s.id === d.sec)) g.section = d.sec;
    } else if (d.sec) {
      const p = (D.pages || []).find(x => (x.sections || []).some(s => s.id === d.sec));
      const s = p && p.sections.find(x => x.id === d.sec);
      if (s) g = { panel: 'pages', sel: p.id, section: s.id };
    } else if (d.page) {
      const p = (D.pages || []).find(x => x.id === d.page); if (p) g = { panel: 'pages', sel: p.id };
    }
    if (!g) { api.toast('That part is set in Design (the header, menu or footer).'); go({ panel: 'site' }); return; }
    go(g);
    setTimeout(() => focusField(d), 420);
  }
  const LABELS = { title: /title|heading|name/i, text: /text|paragraph|body|lede|description|quote/i, image: /image|picture|photo|media|background/i, button: /button|action|link|cta/i };
  function focusField(d) {
    const b = body(); if (!b) return;
    const scope = (focusCard && focusCard.isConnected ? focusCard : null) || b.querySelector('.sub-item:not(.closed)') || b;
    const fields = [...scope.querySelectorAll('input[type=text],textarea')].filter(x => x.offsetParent !== null);
    const want = String(d.text || '').toLowerCase().slice(0, 40);
    let el = want ? fields.find(x => x.value && (x.value.toLowerCase().includes(want) || want.includes(x.value.toLowerCase().slice(0, 40)) && x.value.length > 2)) : null;
    if (!el && LABELS[d.part]) { const f = [...scope.querySelectorAll('.field')].find(x => { const l = x.querySelector('label'); return l && LABELS[d.part].test(l.textContent) && x.offsetParent !== null; }); el = f && (f.querySelector('input,textarea,select,button') || f); }
    if (!el) return;
    const fieldBox = el.closest('.field') || el;
    fieldBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
    fieldBox.classList.add('wf-flash'); setTimeout(() => fieldBox.classList.remove('wf-flash'), 2200);
    if (el.focus && !phoneMq().matches) el.focus({ preventScroll: true }); // on a phone the keyboard would cover it; one tap opens it
    lastEl = fieldBox; drawCrumbs();
  }

  /* ---------- sheets: Quick mode, More, an area's tabs, What changed ---------- */
  let sheet = null;
  function closeSheet() { if (sheet) { sheet.remove(); sheet = null; document.removeEventListener('keydown', onKey); } }
  const onKey = e => { if (e.key === 'Escape') closeSheet(); };
  function openSheet(title, kids, cls = '') {
    closeSheet();
    const box = h('div', { class: 'wf-sheet-box' });
    const panel = h('div', { class: 'wf-sheet ' + cls, role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
      h('div', { class: 'wf-sheet-head' }, h('h2', { text: title }), h('button', { class: 'wf-x', type: 'button', 'aria-label': 'Close', title: 'Close', html: I.x, onclick: closeSheet })), box);
    box.append(...[].concat(kids).filter(Boolean));
    sheet = h('div', { class: 'wf-scrim', onclick: e => { if (e.target === sheet) closeSheet(); } }, panel);
    root.append(sheet); document.addEventListener('keydown', onKey);
    return panel;
  }
  const row = (label, where, onclick, icon = I.chev, extra = null) => h('button', { class: 'wf-row', type: 'button', onclick }, h('span', { class: 'wf-row-t' }, h('b', { text: label }), where ? h('small', { text: where }) : null), extra, h('span', { class: 'wf-row-i', html: icon }));

  const allowedPanel = k => api.panels.some(p => p[0] === k);
  function openStart() {
    const D = api.store.Store.draft;
    const pins = stillThere(D, read(PIN_KEY, [])), recent = stillThere(D, read(RECENT_KEY, [])).slice(0, 8);
    const input = h('input', { type: 'search', class: 'wf-search', placeholder: 'Search pages, sections, flows, pictures, settings…', 'aria-label': 'Search the studio', autocomplete: 'off', enterkeyhint: 'search' });
    const results = h('div', { class: 'wf-results', role: 'list' }), home = h('div', { class: 'wf-home' });
    let index = null;
    const run = () => {
      const q = input.value.trim(); home.hidden = !!q; results.textContent = '';
      if (!q) return;
      index = index || searchIndex(D, api.panels, api.groups);
      const found = searchFind(index, q, 40), tips = searchHowto(q, allowedPanel).slice(0, 3);
      tips.forEach(x => results.append(row('How do I… ' + x.title.charAt(0).toLowerCase() + x.title.slice(1), 'How-to · ' + x.steps[0], () => openHowto(x.id), I.chev)));
      if (!found.length && tips.length) return;
      if (!found.length) { results.append(h('p', { class: 'wf-none', text: 'Nothing found for “' + q + '”. Try another word, or Find on a tab for settings inside it.' })); return; }
      found.forEach(e => results.append(row(e.label, e.kind + (e.where ? ' · ' + e.where : ''), () => go(e.go))));
    };
    let typing = 0; // wait for a short pause in typing, so a big site stays smooth on a phone
    input.addEventListener('input', () => { clearTimeout(typing); typing = setTimeout(run, 120); });
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { clearTimeout(typing); run(); const f = results.querySelector('.wf-row'); if (f) f.click(); } });
    const sec = (title, icon, list, empty) => h('section', { class: 'wf-sec' }, h('h3', { html: icon + '<span>' + esc(title) + '</span>' }),
      list.length ? h('div', { class: 'wf-list' }, list.map(p => row(p.label, p.where, () => go(p.go)))) : h('p', { class: 'wf-none', text: empty }));
    const allowed = k => api.panels.some(p => p[0] === k), badges = api.badges ? api.badges() : {};
    const tile = t => { const n = tileCount(t, badges);
      return h('button', { type: 'button', class: 'wf-tile', 'data-tile': t.id, onclick: () => { closeSheet(); setFocus(null); if (t.act && api[t.act]) api[t.act](); else go({ panel: t.panel, first: t.first }); } },
        h('span', { class: 'wf-tile-i', html: I[t.icon] || I.chev }), h('b', { text: t.label }), n ? h('span', { class: 'adm-badge', 'aria-label': n + ' new', text: n > 99 ? '99+' : String(n) }) : null); };
    const tapEdit = api.preview && !api.system ? h('button', { type: 'button', class: 'wf-tapedit', onclick: () => { closeSheet(); api.preview(); } },
      h('span', { class: 'wf-tile-i', html: I.pick }), h('span', { class: 'wf-row-t' }, h('b', { text: 'Tap to edit' }), h('small', { text: 'Open the site and tap what you want to change' })), h('span', { class: 'wf-row-i', html: I.chev })) : null;
    /* the team's board has its own button here, whatever tiles the person chose */
    const dish = allowed('dish') ? h('button', { type: 'button', class: 'wf-tapedit wf-dish', onclick: () => { closeSheet(); setFocus(null); api.openPanel('dish'); } },
      h('span', { class: 'wf-tile-i', html: I.dish }), h('span', { class: 'wf-row-t' }, h('b', { lang: 'ar', text: 'طبق اليوم' }), h('small', { text: 'Dish of the Day: the team\'s board' })),
      badges.dish > 0 ? h('span', { class: 'adm-badge', 'aria-label': badges.dish + ' new', text: badges.dish > 99 ? '99+' : String(badges.dish) }) : null, h('span', { class: 'wf-row-i', html: I.chev })) : null;
    const howtoBtn = h('button', { type: 'button', class: 'wf-tapedit wf-howto', onclick: () => openHowto() },
      h('span', { class: 'wf-tile-i', html: I.search }), h('span', { class: 'wf-row-t' }, h('b', { text: 'How do I…?' }), h('small', { text: 'Common jobs in a few steps, with a button that takes you there' })), h('span', { class: 'wf-row-i', html: I.chev }));
    /* Workspaces: My tiles, or the tiles and tabs of one kind of work (workspaces.js). The same choice as the sidebar's. */
    const ws = api.workspace ? api.workspace() : '', W = workspaceOf(ws);
    const wsRow = api.setWorkspace ? h('div', { class: 'wf-ws', role: 'group', 'aria-label': 'Workspace' },
      [['', 'My tiles'], ...WORKSPACES.map(w => [w.id, w.label])].map(([id, label]) => h('button', { type: 'button', class: id === ws ? 'on' : '', 'aria-pressed': id === ws ? 'true' : 'false', title: id ? workspaceOf(id).say : 'Your own tiles and every area', text: label,
        onclick: () => { api.setWorkspace(id); openStart(); } }))) : null;
    const wsSay = W ? h('p', { class: 'wf-ws-say', text: W.say + ' The sidebar shows only these tabs too.' }) : null;
    const tiles = h('div', { class: 'wf-tiles' }, (W ? workspaceTiles(ws, allowed) : tilesFor(read(TILES_KEY, null), allowed)).map(tile));
    const waiting = api.store.draftDiffers() ? h('button', { type: 'button', class: 'wf-waiting', onclick: () => openChanges() },
      h('i', {}), h('span', { text: changes.length ? changes.length + (changes.length === 1 ? ' change' : ' changes') + ' not live yet' : 'Changes not live yet' }), h('b', { text: 'See and publish' })) : null;
    const quick = h('div', { class: 'wf-quick' },
      W ? null : h('button', { class: 'btn', type: 'button', html: I.tune + 'Choose my tiles', onclick: () => openTiles() }),
      api.system ? null : h('button', { class: 'btn', type: 'button', text: 'View site', onclick: () => { closeSheet(); api.viewSite(); } }),
      api.system ? null : h('button', { class: 'btn', type: 'button', text: 'Full page', onclick: () => { closeSheet(); api.previewDraft(); } }));
    const areas = W ? h('section', { class: 'wf-sec' }, h('h3', { html: I.outline + '<span>' + esc(W.label) + ' tabs</span>' }),
      h('div', { class: 'wf-list' }, workspacePanels(ws, allowed).map(k => row(panelLabel(k), tabSay(k), () => { closeSheet(); setFocus(null); api.openPanel(k); }))),
      h('button', { type: 'button', class: 'btn sm', text: 'Show every area', onclick: () => { api.setWorkspace(''); openStart(); } }))
      : h('section', { class: 'wf-sec' }, h('h3', { html: I.outline + '<span>All settings</span>' }), h('div', { class: 'wf-areas' },
      api.groups.map(G => h('button', { type: 'button', 'data-g': G[0], class: 'wf-area' + (G[0] === groupOf(A.panel)[0] ? ' on' : ''), onclick: () => openGroup(G) }, h('b', { text: G[1] }), h('small', { text: G[3].map(panelLabel).join(' · ') })))));
    home.append(...[wsRow, wsSay, dish, tapEdit, howtoBtn, tiles, waiting,
      pins.length ? sec('Pinned', I.star, pins, '') : null, recent.length ? sec('Recent', I.clock, recent.slice(0, 4), '') : null,
      areas, quick].filter(Boolean));
    openSheet('Quick mode', [h('label', { class: 'wf-search-box', html: I.search }, input), results, home], 'is-start');
    setTimeout(() => { if (!phoneMq().matches) input.focus(); }, 60);
  }
  /* How do I…?: the common jobs in a few steps (howto.js). `open` unfolds one answer. */
  function openHowto(open) {
    const input = h('input', { type: 'search', class: 'wf-search', placeholder: 'Search, e.g. hero height', 'aria-label': 'Search how-to answers', autocomplete: 'off' });
    const list = h('div', { class: 'wf-howto-list' });
    const draw = () => {
      const found = searchHowto(input.value, allowedPanel); list.textContent = '';
      if (!found.length) { list.append(h('p', { class: 'wf-none', text: 'Nothing matches. Try one or two plain words, or use the search in Quick mode to find a setting.' })); return; }
      groupHowto(found).forEach(([g, items]) => {
        list.append(h('h3', { class: 'wf-howto-g', text: g }));
        items.forEach(x => {
          const d = h('details', { class: 'wf-howto-i', open: x.id === open || (input.value.trim() && found.length <= 3) ? '' : null },
            h('summary', { text: x.title }),
            h('ol', {}, ...x.steps.map(s => h('li', { text: s }))),
            h('button', { type: 'button', class: 'btn primary sm', text: 'Take me there', onclick: () => go(x.go) }));
          list.append(d);
        });
      });
    };
    let t = 0; input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(draw, 120); });
    draw();
    const back = h('button', { type: 'button', class: 'btn sm', html: I.home + 'Quick mode', onclick: () => openStart() });
    openSheet('How do I…?', [h('label', { class: 'wf-search-box', html: I.search }, input), list, h('div', { class: 'wf-quick' }, back)], 'is-howto');
    setTimeout(() => { if (!phoneMq().matches) input.focus(); }, 60);
  }
  /* Choose my tiles: tick up to MAX_TILES jobs for Quick mode and put them in order. Kept in this browser. */
  function openTiles() {
    const allowed = k => api.panels.some(p => p[0] === k);
    const list = h('div', { class: 'wf-list wf-tile-pick' });
    const draw = () => {
      const mine = tilesFor(read(TILES_KEY, null), allowed).map(t => t.id); list.textContent = '';
      const set = v => { write(TILES_KEY, v); draw(); };
      const order = [...mine, ...TILES.filter(t => allowed(t.panel) && !mine.includes(t.id)).map(t => t.id)];
      order.forEach(id => { const t = TILES.find(x => x.id === id), on = mine.includes(id), i = mine.indexOf(id);
        const box = h('input', { type: 'checkbox', checked: on ? true : null, disabled: !on && mine.length >= MAX_TILES ? true : null, 'aria-label': 'Show ' + t.label });
        box.addEventListener('change', () => set(toggleTile(mine, id)));
        list.append(h('div', { class: 'wf-pick' + (on ? ' on' : '') },
          h('label', {}, box, h('span', { class: 'wf-tile-i', html: I[t.icon] || I.chev }), h('b', { text: t.label })),
          on ? h('span', { class: 'wf-pick-move' },
            h('button', { type: 'button', class: 'btn sm', 'aria-label': 'Move ' + t.label + ' earlier', disabled: i === 0 ? true : null, text: '↑', onclick: () => set(moveTile(mine, id, -1)) }),
            h('button', { type: 'button', class: 'btn sm', 'aria-label': 'Move ' + t.label + ' later', disabled: i === mine.length - 1 ? true : null, text: '↓', onclick: () => set(moveTile(mine, id, 1)) })) : null));
      });
    };
    draw();
    openSheet('Choose my tiles', [
      h('p', { class: 'wf-note', text: 'Tick up to ' + MAX_TILES + ' jobs to show as big tiles in Quick mode, and put them in the order you like. Only this phone or computer remembers them.' }),
      list,
      h('div', { class: 'wf-quick' },
        h('button', { class: 'btn primary', type: 'button', text: 'Done', onclick: () => openStart() }),
        h('button', { class: 'btn', type: 'button', text: 'Back to the usual tiles', onclick: () => { try { localStorage.removeItem(TILES_KEY); } catch { /* storage blocked */ } draw(); } }))
    ]);
  }
  function openGroup(G) {
    const tab = k => row(panelLabel(k), (k === A.panel ? 'You are here · ' : '') + tabSay(k), () => { closeSheet(); setFocus(null); api.openPanel(k); }, I.chev, k === A.panel ? h('span', { class: 'wf-here' }) : null);
    openSheet(G[1], tabHeads(G[0], G[3], k => k).map(([head, keys]) => head ? h('section', { class: 'wf-sec' }, h('h3', {}, h('span', { text: head })), h('div', { class: 'wf-list' }, keys.map(tab))) : h('div', { class: 'wf-list' }, keys.map(tab))));
  }
  function openMore() {
    const S = phoneSettings();
    const others = api.groups.filter(G => !MAIN_GROUPS.has(G[0]));
    const nm = api.newMenu ? api.newMenu() : null;
    const toggle = (key, label, hint) => { const i = h('input', { type: 'checkbox', checked: S[key] ? true : null }); i.addEventListener('change', () => { write(PHONE_KEY, { ...phoneSettings(), [key]: i.checked }); if (key === 'focus' && !i.checked) setFocus(null); if (key === 'all') drawAllHint(); });
      return h('label', { class: 'wf-tog' }, i, h('span', {}, h('b', { text: label }), h('small', { text: hint }))); };
    openSheet('More', [
      h('div', { class: 'wf-list' }, others.map(G => row(G[1], G[3].map(panelLabel).join(' · '), () => openGroup(G), I.chev, G[0] === 'clients' && api.badges && api.badges().unread ? h('span', { class: 'adm-badge', text: String(api.badges().unread) }) : null))),
      nm ? h('section', { class: 'wf-sec' }, h('h3', { html: '<span>Make something new</span>' }), nm) : null,
      h('div', { class: 'wf-quick' },
        h('button', { class: 'btn', type: 'button', html: I.home + 'Quick mode and search', onclick: () => openStart() }),
        api.system ? null : h('button', { class: 'btn', type: 'button', text: 'View site', onclick: () => { closeSheet(); api.viewSite(); } }),
        api.system ? null : h('button', { class: 'btn', type: 'button', text: 'Full page', onclick: () => { closeSheet(); api.previewDraft(); } }),
        api.fresh ? h('button', { class: 'btn', type: 'button', text: 'Reload fresh', onclick: () => { closeSheet(); api.fresh(); } }) : null,
        root.querySelector('.vc-fab') ? h('button', { class: 'btn', type: 'button', html: I.mic + 'Voice commands', onclick: () => { closeSheet(); const f = root.querySelector('.vc-fab'); if (f) f.click(); } }) : null,
        h('button', { class: 'btn', type: 'button', text: api.modeLabel(), onclick: () => { api.toggleMode(); closeSheet(); } }),
        api.signOut ? h('button', { class: 'btn', type: 'button', text: 'Sign out', onclick: () => { closeSheet(); api.signOut(); } }) : null),
      h('section', { class: 'wf-sec' }, h('h3', { html: '<span>On this phone</span>' }),
        toggle('focus', 'One editor at a time', 'Opening an item shows only that item, full screen, until you tap Done.'),
        toggle('all', 'Show all settings', 'Show the rare settings under Advanced too. Off keeps the phone simple.'),
        toggle('start', 'Open Quick mode first', 'When the studio opens on a phone, show search, your daily jobs, pinned and recent places.'))
    ]);
  }
  function openChanges() {
    const S = api.store.Store, diff = api.store.draftDiffers();
    changes = diff ? changeList(S.draft, S.live) : []; drawStatus();
    const list = h('div', { class: 'wf-list wf-changes' });
    if (!diff) list.append(h('p', { class: 'wf-none', text: 'Nothing waiting. Visitors see the same as your draft.' }));
    else if (!changes.length) list.append(h('p', { class: 'wf-none', text: 'Only small behind-the-scenes settings differ (filled in when an editor was opened). Visitors will not notice them.' }));
    changes.forEach(c => list.append(row(c.what, CHANGE_WORD[c.kind] + ' · ' + c.where, () => go(c.go), I.chev, h('span', { class: 'wf-kind k-' + c.kind, text: CHANGE_WORD[c.kind] }))));
    const st = S.status === 'saving' || S.status === 'pending';
    openSheet('What changed', [
      h('p', { class: 'wf-note', text: diff ? 'These edits are saved in your draft. Visitors see them after you publish. Tap one to go to it.' : '' }),
      list,
      diff && api.cantPublish && api.cantPublish().length ? h('p', { class: 'wf-note', text: 'Your role can\'t publish these yet. Send them for approval: the owner is told and publishes them.' }) : null,
      diff ? h('div', { class: 'wf-pub' },
        h('button', { class: 'btn', type: 'button', text: 'Full page', onclick: () => { closeSheet(); api.previewDraft(); } }),
        api.fresh ? h('button', { class: 'btn', type: 'button', text: 'Reload fresh', onclick: () => { closeSheet(); api.fresh(); } }) : null,
        api.cantPublish && api.cantPublish().length
          ? h('button', { class: 'btn primary', type: 'button', html: I.publish + 'Send for approval', onclick: async () => { closeSheet(); await api.requestApproval(); } })
          : h('button', { class: 'btn primary', type: 'button', disabled: st ? true : null, html: I.publish + (st ? 'Saving…' : 'Publish'), onclick: async e => { e.currentTarget.disabled = true; await api.publish(); closeSheet(); countChanges(); } })) : null
    ], 'is-changes');
  }

  /* ---------- listening ---------- */
  let q = 0;
  const later = () => { cancelAnimationFrame(q); q = requestAnimationFrame(() => { if (focusCard && (!focusCard.isConnected || focusCard.classList.contains('closed'))) setFocus(null); else drawCrumbs(); }); };
  root.addEventListener('click', e => {
    const b = body(); if (!b || !b.contains(e.target)) { if (!e.target.closest('.wf-dock,.wf-scrim,.wf-crumbs')) later(); return; }
    lastEl = e.target;
    const head = e.target.closest('.sub-head');
    if (head && !e.target.closest('button,.handle')) {
      setTimeout(() => {
        const c = head.parentElement;
        if (!c.classList.contains('closed')) { lastEl = c; if (phoneFocus()) setFocus(c); else drawCrumbs(); }
        else { const outer = c.parentElement && c.parentElement.closest('.sub-item:not(.closed)'); lastEl = outer || cardOf(c); if (phoneFocus()) setFocus(outer || null); else drawCrumbs(); }
      }, 0);
      return;
    }
    later();
  });
  root.addEventListener('focusin', e => { const b = body(); if (b && b.contains(e.target)) { lastEl = e.target; later(); } });
  const onChangesAsked = () => { if (root.isConnected) openChanges(); else document.removeEventListener('studio:changes', onChangesAsked); };
  document.addEventListener('studio:changes', onChangesAsked);
  phoneMq().addEventListener('change', () => { if (!root.isConnected) return; if (!phoneMq().matches) setFocus(null); });

  /* The trail lives in the studio head; on a phone it is the only thing left of the top bar. */
  const head = root.querySelector('.adm-head'); if (head) head.prepend(crumbs);

  let opened = false;
  return {
    /** After a tab is drawn. */
    panelChanged() { lastEl = null; if (focusCard) { clearHidden(); focusCard = null; root.classList.remove('wf-focus'); } drawCrumbs(); drawTabs(); drawTabPick(); drawAllHint(); countChanges(); },
    /** After a save, publish or any edit (the top bar redraws). */
    statusChanged() { drawStatus(); countChanges(); drawTabs(); },
    go, goPick, openStart, openChanges, openHowto,
    /** The first time the studio opens on a phone: Quick mode, if wanted. */
    firstOpen() { if (opened) return; opened = true; let seen = false; try { seen = sessionStorage.getItem('dorma.startShown') === '1'; sessionStorage.setItem('dorma.startShown', '1'); } catch { /* storage blocked */ } if (!seen && phoneMq().matches && phoneSettings().start) openStart(); },
    stop() { closeSheet(); dock.remove(); crumbs.remove(); document.removeEventListener('studio:changes', onChangesAsked); }
  };
}
