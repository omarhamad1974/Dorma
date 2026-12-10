/* ================= STUDIO WAYFINDING =================
   Helps the editor know where they are, above all on a phone:
   - a "you are here" trail at the top (Start › Pages and content › Pages › Services › Section › Item); every step is tappable
   - on phones, a bottom bar in thumb reach: Up one level (or Done), the save and publish status, and five tabs
     (Outline, Content, Design, Library, More) with the current area lit
   - one editor at a time on phones: opening an item hides everything around it until Done
   - a Start screen with one big search over the whole studio, pinned places and recent places
   - "What changed": the list of edits not live yet, each one tappable, with Publish
   - "Edit this" from the live preview: tap text, a picture or a button to open its editor
   Recent and pinned places and the phone settings are kept in this browser only. Pure logic is in navmodel.js. */
import { changeList, searchIndex, searchFind, pushRecent, togglePin, isPinned, stillThere, goKey, CHANGE_WORD } from './navmodel';
import './phonenav.css';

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
const RECENT_KEY = 'dorma.recent', PIN_KEY = 'dorma.pins', PHONE_KEY = 'dorma.phoneNav';
export const PHONE_DEFAULT = { focus: true, start: true };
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
  pick: '<svg viewBox="0 0 24 24"><path d="M4 4l7 17 2.5-7.5L21 11z"/></svg>',
  publish: '<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  chev: '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>'
};
/* The five places in the bottom bar. Anything else is under More. */
const TABS = [['outline', 'Site map', I.outline], ['content', 'Pages', I.content], ['design', 'Design', I.design], ['media', 'Library', I.library], ['more', 'More', I.more]];
const MAIN_GROUPS = new Set(['outline', 'content', 'design', 'media']);
const phoneMq = () => matchMedia('(max-width:900px)');

/**
 * @param root  the studio element (.adm)
 * @param api   { panels, groups, admin, store, openPanel, publish, viewSite, previewDraft, newMenu, preview, toggleMode, modeLabel, signOut, toast, badges }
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
    steps.push({ label: 'Start', kind: 'home', act: () => openStart() });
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
  const pinBtn = h('button', { class: 'wf-pin', type: 'button', html: I.star, onclick: () => { const p = place(); write(PIN_KEY, togglePin(read(PIN_KEY, []), p)); api.toast(isPinned(read(PIN_KEY, []), p.go) ? 'Pinned. Find it on the Start screen.' : 'Unpinned.'); drawCrumbs(); } });
  function drawCrumbs() {
    const steps = trail(); crumbs.textContent = '';
    const ol = h('ol', {});
    steps.forEach((s, i) => {
      const lastOne = i === steps.length - 1;
      ol.append(h('li', { class: 'k-' + s.kind },
        h('button', { type: 'button', class: lastOne ? 'cur' : '', 'aria-current': lastOne ? 'location' : null, title: s.kind === 'home' ? 'Start: search, pinned and recent places' : 'Go to ' + s.label, html: s.kind === 'home' ? I.home + '<span class="sr">Start</span>' : '', onclick: s.act }, s.kind === 'home' ? null : s.label)));
    });
    const p = place(), on = isPinned(read(PIN_KEY, []), p.go);
    pinBtn.classList.toggle('on', on); pinBtn.setAttribute('aria-pressed', String(on));
    pinBtn.title = on ? 'Unpin this place' : 'Pin this place to the Start screen'; pinBtn.setAttribute('aria-label', pinBtn.title);
    crumbs.append(ol, pinBtn);
    requestAnimationFrame(() => { ol.scrollLeft = ol.scrollWidth; });
    drawUp(steps);
    remember(p, steps);
  }
  function remember(p, steps) {
    if (steps.length < 4 && !['proposals', 'clients', 'inbox', 'health', 'backups', 'theme', 'text', 'iconLook', 'buttons', 'pictures', 'layout', 'headerMenu', 'logo', 'site', 'motion', 'style'].includes(A.panel)) return; // tabs with a list are remembered once something is chosen
    const k = goKey(p.go); if (k === lastPlace) return; lastPlace = k;
    write(RECENT_KEY, pushRecent(read(RECENT_KEY, []), p));
  }

  /* ---------- bottom: Up / Done, status, tabs (phones) ---------- */
  const upBtn = h('button', { class: 'wf-up', type: 'button' });
  const status = h('button', { class: 'wf-status', type: 'button', 'aria-haspopup': 'dialog', onclick: () => openChanges() });
  const tabs = h('div', { class: 'wf-tabs', role: 'tablist', 'aria-label': 'Studio areas' });
  TABS.forEach(([g, l, ic]) => tabs.append(h('button', { type: 'button', role: 'tab', 'data-wf': g, 'data-g': g === 'more' ? null : g, html: ic + '<span>' + l + '</span>', onclick: () => g === 'more' ? openMore() : goGroup(g) })));
  const dock = h('div', { class: 'wf-dock' }, h('div', { class: 'wf-strip' }, upBtn, status), tabs);
  root.append(dock);

  function drawUp(steps) {
    const f = focusCard && focusCard.isConnected;
    if (f) { upBtn.innerHTML = I.done + '<span>Done</span>'; upBtn.className = 'wf-up is-done'; upBtn.title = 'Close this editor and go back up'; upBtn.onclick = () => upOne(); upBtn.hidden = false; return; }
    const parent = steps.length > 3 ? steps[steps.length - 2] : null;
    if (!parent) { upBtn.hidden = true; return; }
    upBtn.hidden = false; upBtn.className = 'wf-up';
    upBtn.innerHTML = I.up + '<span><small>Up to</small>' + esc(parent.kind === 'home' ? 'Start' : parent.label) + '</span>';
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
    let cls = 'ok', text = 'Live is up to date';
    if (st === 'saving' || st === 'pending') { cls = 'saving'; text = st === 'saving' ? 'Saving…' : 'Unsaved changes'; }
    else if (st === 'error') { cls = 'err'; text = api.store.Store.statusMsg || "Couldn't save"; }
    else if (diff) { cls = 'diff'; text = n ? n + (n === 1 ? ' change' : ' changes') + ' not live' : 'Not live yet'; }
    const send = diff && api.cantPublish && api.cantPublish().length > 0;
    status.className = 'wf-status ' + cls; status.innerHTML = '<i></i><span>' + esc(text) + '</span>' + (diff && st !== 'error' ? '<b>' + (send ? 'Send' : 'Publish') + '</b>' : '');
    status.title = diff ? 'See what changed and publish' : 'Everything is live';
  }
  function countChanges() { clearTimeout(countTimer); countTimer = setTimeout(() => { const S = api.store.Store; changes = api.store.draftDiffers() ? changeList(S.draft, S.live) : []; drawStatus(); }, 500); }

  function drawTabs() {
    const g = groupOf(A.panel)[0], cur = MAIN_GROUPS.has(g) ? g : 'more';
    tabs.querySelectorAll('button').forEach(b => { const on = b.dataset.wf === cur; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
    const more = tabs.querySelector('[data-wf=more]'), n = (api.badges && api.badges().unread) || 0;
    let dot = more.querySelector('.adm-badge'); if (dot) dot.remove();
    if (n > 0) more.append(h('span', { class: 'adm-badge', text: n > 99 ? '99+' : String(n), 'aria-label': n + ' unread' }));
  }
  function goGroup(g) { const G = api.groups.find(x => x[0] === g); if (!G) return; closeSheet(); setFocus(null); api.openPanel(api.lastSub(g) || G[3][0]); }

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
    closeSheet(); setFocus(null); lastEl = null;
    if (g.sel) A.sel[g.panel] = g.sel;
    if (g.section) A.openSec = g.section;
    api.openPanel(g.panel);
    setTimeout(() => {
      const b = body(); if (!b) return;
      let card = g.section ? b.querySelector('.sub-item[data-sec="' + CSS.escape(g.section) + '"]') : null;
      if (!card && g.open) card = [...b.querySelectorAll('.sub-item')].find(s => subTitle(s) === g.open) || null;
      if (card) { if (card.classList.contains('closed') && card._open) card._open(); lastEl = card; if (phoneFocus()) setFocus(card); else { card.scrollIntoView({ behavior: 'smooth', block: 'start' }); drawCrumbs(); } }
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
      if (s) g = s.type === 'heroCarousel' ? { panel: 'carousels', sel: s.id } : { panel: 'pages', sel: p.id, section: s.id };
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

  /* ---------- sheets: Start, More, an area's tabs, What changed ---------- */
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
      const found = searchFind(index, q, 40);
      if (!found.length) { results.append(h('p', { class: 'wf-none', text: 'Nothing found for “' + q + '”. Try another word, or Find on a tab for settings inside it.' })); return; }
      found.forEach(e => results.append(row(e.label, e.kind + (e.where ? ' · ' + e.where : ''), () => go(e.go))));
    };
    let typing = 0; // wait for a short pause in typing, so a big site stays smooth on a phone
    input.addEventListener('input', () => { clearTimeout(typing); typing = setTimeout(run, 120); });
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { clearTimeout(typing); run(); const f = results.querySelector('.wf-row'); if (f) f.click(); } });
    const sec = (title, icon, list, empty) => h('section', { class: 'wf-sec' }, h('h3', { html: icon + '<span>' + esc(title) + '</span>' }),
      list.length ? h('div', { class: 'wf-list' }, list.map(p => row(p.label, p.where, () => go(p.go)))) : h('p', { class: 'wf-none', text: empty }));
    const quick = h('div', { class: 'wf-quick' },
      api.preview ? h('button', { class: 'btn', type: 'button', html: I.pick + 'Edit on page', title: 'Open the live preview and tap what you want to change', onclick: () => { closeSheet(); api.preview(); } }) : null,
      h('button', { class: 'btn', type: 'button', text: 'View site', onclick: () => { closeSheet(); api.viewSite(); } }),
      h('button', { class: 'btn', type: 'button', text: 'Preview draft', onclick: () => { closeSheet(); api.previewDraft(); } }));
    const areas = h('section', { class: 'wf-sec' }, h('h3', { html: I.outline + '<span>All areas</span>' }), h('div', { class: 'wf-areas' },
      api.groups.map(G => h('button', { type: 'button', 'data-g': G[0], class: 'wf-area' + (G[0] === groupOf(A.panel)[0] ? ' on' : ''), onclick: () => openGroup(G) }, h('b', { text: G[1] }), h('small', { text: G[3].map(panelLabel).join(' · ') })))));
    home.append(quick, sec('Pinned', I.star, pins, 'Tap the star at the end of the top trail to pin a place you edit often.'), sec('Recent', I.clock, recent, 'Places you open will show here.'), areas);
    openSheet('Start', [h('label', { class: 'wf-search-box', html: I.search }, input), results, home], 'is-start');
    setTimeout(() => { if (!phoneMq().matches) input.focus(); }, 60);
  }
  function openGroup(G) {
    openSheet(G[1], [h('div', { class: 'wf-list' }, G[3].map(k => row(panelLabel(k), k === A.panel ? 'You are here' : '', () => { closeSheet(); setFocus(null); api.openPanel(k); }, I.chev, k === A.panel ? h('span', { class: 'wf-here' }) : null)))]);
  }
  function openMore() {
    const S = phoneSettings();
    const others = api.groups.filter(G => !MAIN_GROUPS.has(G[0]));
    const nm = api.newMenu ? api.newMenu() : null;
    const toggle = (key, label, hint) => { const i = h('input', { type: 'checkbox', checked: S[key] ? true : null }); i.addEventListener('change', () => { write(PHONE_KEY, { ...phoneSettings(), [key]: i.checked }); if (key === 'focus' && !i.checked) setFocus(null); });
      return h('label', { class: 'wf-tog' }, i, h('span', {}, h('b', { text: label }), h('small', { text: hint }))); };
    openSheet('More', [
      h('div', { class: 'wf-list' }, others.map(G => row(G[1], G[3].map(panelLabel).join(' · '), () => openGroup(G), I.chev, G[0] === 'inbox' && api.badges && api.badges().unread ? h('span', { class: 'adm-badge', text: String(api.badges().unread) }) : null))),
      h('section', { class: 'wf-sec' }, h('h3', { html: '<span>Make something new</span>' }), nm),
      h('div', { class: 'wf-quick' },
        h('button', { class: 'btn', type: 'button', html: I.search + 'Start and search', onclick: () => openStart() }),
        h('button', { class: 'btn', type: 'button', text: 'View site', onclick: () => { closeSheet(); api.viewSite(); } }),
        h('button', { class: 'btn', type: 'button', text: 'Preview draft', onclick: () => { closeSheet(); api.previewDraft(); } }),
        h('button', { class: 'btn', type: 'button', text: api.modeLabel(), onclick: () => { api.toggleMode(); closeSheet(); } }),
        api.signOut ? h('button', { class: 'btn', type: 'button', text: 'Sign out', onclick: () => { closeSheet(); api.signOut(); } }) : null),
      h('section', { class: 'wf-sec' }, h('h3', { html: '<span>On this phone</span>' }),
        toggle('focus', 'One editor at a time', 'Opening an item shows only that item, full screen, until you tap Done.'),
        toggle('start', 'Open the Start screen first', 'When the studio opens on a phone, show search, pinned and recent places.'))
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
        h('button', { class: 'btn', type: 'button', text: 'Preview draft', onclick: () => { closeSheet(); api.previewDraft(); } }),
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
    panelChanged() { lastEl = null; if (focusCard) { clearHidden(); focusCard = null; root.classList.remove('wf-focus'); } drawCrumbs(); drawTabs(); countChanges(); },
    /** After a save, publish or any edit (the top bar redraws). */
    statusChanged() { drawStatus(); countChanges(); drawTabs(); },
    go, goPick, openStart, openChanges,
    /** The first time the studio opens on a phone: the Start screen, if wanted. */
    firstOpen() { if (opened) return; opened = true; let seen = false; try { seen = sessionStorage.getItem('dorma.startShown') === '1'; sessionStorage.setItem('dorma.startShown', '1'); } catch { /* storage blocked */ } if (!seen && phoneMq().matches && phoneSettings().start) openStart(); },
    stop() { closeSheet(); dock.remove(); crumbs.remove(); document.removeEventListener('studio:changes', onChangesAsked); }
  };
}
