/* ================= STUDIO › SITE STYLE OR CUSTOM =================
   A "Site style" or "Custom" badge on every section card, page, modal and the Edit on page panel. Tapping it opens
   "Look of …": every own look setting with what Design has now, and two buttons:
   - Make the ticked ones the site default (they go into Design; this place follows Design again),
   - Reset to site style (every own look setting goes; words and pictures stay).
   - Use my site colours (only the colours go: sitecolours.js), also a button beside the badge.
   All are one Undo step and show a toast with Undo. Design → Whole look has "Reset every place to site style".
   The model is in sitestyle.js. */
import { h, plain } from './core';
import { Store } from './store';
import { OPT } from './data';
import { Admin, toast, touch, goToSlot } from './admin';
import { askConfirm } from './confirmdlg';
import { ownLook, lookStatus, makeDefault, resetLook, customPlaces, resetAll, itemsWithOwnLook, sectionsWithOwnLook } from './sitestyle';
import { toSiteColours } from './sitecolours';
import { ownStyleColours, pageStyle, styleOf, styleOfType } from './stylekit';
import { ITEM_POS } from './decoeditor';
import { widthLabel } from './sectionwidth';
import './sitestyle.css';

const X = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3 3 13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
const LISTS = () => ({ ...OPT, itemIconPos: ITEM_POS });
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const hexOk = (v) => typeof v === 'string' && /^#[\da-f]{3,8}$/i.test(v);
const P = (v) => plain(v) || '';

/** What a target is called in the studio. */
export function targetName(t) { const n = nameOf(t); return n.length > 48 ? n.slice(0, 46) + '…' : n; }
function nameOf(t) {
  if (t.kind === 'page') return P(t.page.title) || t.page.id;
  if (t.kind === 'modal') return t.modal.name || P(t.modal.title) || t.modal.id;
  if (t.kind === 'item') return P(t.item.title) || P(t.item.label) || 'this item';
  const s = t.sec; return s.name || P(s.title) || P(s.eyebrow) || 'this section';
}
const kindWord = (t) => (t.kind === 'modal' ? 'pop-up' : t.kind);

/** One value in words, with a colour swatch for colours. */
function valueEl(v, row, emptyText) {
  if (row.how === 'color') return hexOk(v) ? h('span', { class: 'ls-v' }, h('i', { class: 'ls-sw', style: 'background:' + v }), v) : h('span', { class: 'ls-v ls-none', text: emptyText });
  if (v === '' || v == null) return h('span', { class: 'ls-v ls-none', text: emptyText });
  if (row.how === 'bool') return h('span', { class: 'ls-v', text: v === true || v === 'true' ? 'Show' : 'Hide' });
  if (row.how === 'obj') return h('span', { class: 'ls-v', text: isObj(v) ? (v.type ? 'Effect: ' + v.type : v.mode && v.mode !== 'none' ? 'Own filter' : 'None') : String(v) });
  if (row.how === 'opt') { const L = LISTS()[row.opts] || [], o = L.find((x) => String(x[0]) === String(v)); return h('span', { class: 'ls-v', text: o ? o[1] : row.opts === 'secWidths' ? widthLabel(v) : v === 'keep' ? 'Site default' : String(v) }); }
  return h('span', { class: 'ls-v', text: String(v) });
}

/** A toast with Undo (one tap steps back through the studio's Undo). */
export function undoToast(msg) {
  document.querySelectorAll('.pe-undo').forEach((t) => t.remove());
  const t = h('div', { class: 'pe-undo ls-undo', role: 'status' }, h('span', { text: msg }),
    h('button', { type: 'button', class: 'btn sm', text: 'Undo', onclick: () => { t.remove(); if (Admin.undo) Admin.undo('site'); } }));
  document.body.append(t);
  setTimeout(() => t.remove(), 9000);
}
const before = () => { if (Admin.hist) Admin.hist.commit(); };

const SHORT = { colours: 'colours', 'text sizes and fonts': 'sizes', icons: 'icons', 'heading style': 'heading', animation: 'motion', 'background effect': 'background', 'item look': 'items', header: 'header', 'spacing and panel': 'spacing' };
const short = (w) => SHORT[w] || w;
/** The badge: "Site style" or "Custom", with what is custom in its tooltip. Tapping opens Look of …  */
export function lookBadge(t, { onChange = () => {}, label = true } = {}) {
  const b = h('button', { type: 'button', class: 'ls-badge' });
  const sync = () => {
    const st = lookStatus(Store.draft, t);
    b.classList.toggle('on', st.custom);
    b.textContent = st.custom ? 'Custom' : 'Site style';
    if (st.custom && label) { const w = st.words.map(short); b.append(h('span', { class: 'ls-what', text: ' · ' + w[0] + (w.length > 1 ? ' +' + (w.length - 1) : '') })); }
    const why = st.custom ? 'Uses its own look: ' + st.words.join(', ') + '. Tap to make it the site default or reset it.' : 'Follows the site style (Design). Tap to see its look settings.';
    b.title = why; b.setAttribute('aria-label', (st.custom ? 'Custom look. ' : 'Site style. ') + why);
  };
  b.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); openLook(t, { onChange: () => { sync(); onChange(); } }); });
  sync(); b._sync = sync;
  return b;
}

/** "Use my site colours": a section, page or pop-up drops its own colours and nothing else. One Undo. */
export function useSiteColours(t, onChange = () => {}) {
  const D = Store.draft, name = targetName(t), st = t.kind === 'page' ? styleOf(pageStyle(t.page)) : t.kind === 'section' ? styleOf(styleOfType(t.sec.type)) : null, extra = st && ownStyleColours(D.theme, st.id) ? st : null;
  const run = (style) => {
    before(); const r = toSiteColours(D, t);
    if (style) { const T = D.theme; T[style.id] = { ...(isObj(T[style.id]) ? T[style.id] : {}), site: true }; }
    if (!r.n && !style) { toast('“' + name + '” already uses your site colours.'); return; }
    touch({ theme: true }); onChange();
    undoToast('“' + name + '” uses your site colours now.' + (style ? ' So does every page in ' + style.label + '.' : '') + (r.linked ? ' Linked saved sections keep theirs: change them under Saved sections.' : ''));
  };
  if (!extra) { run(null); return; }
  const n = (D.pages || []).filter((p) => p && pageStyle(p) === extra.id).length;
  askConfirm({ msg: extra.label + ' brings colours of its own.\nUse your site colours for it too? This changes every page in this style' + (n ? ' (' + n + ')' : '') + '. Undo brings them back.', yesLabel: 'Use my site colours', noLabel: 'Keep', yes: () => run(extra) });
}
export const siteColoursButton = (t, onChange) => h('button', { type: 'button', class: 'btn sm', text: 'Use my site colours', title: 'Only the colours change. Sizes, fonts, layout, words and pictures stay.', onclick: () => useSiteColours(t, onChange) });

/** "Look of …": own settings, Make the site default, Reset to site style. */
export function openLook(t, { onChange = () => {} } = {}) {
  const D = Store.draft, name = targetName(t), kw = kindWord(t);
  const close = () => { scrim.remove(); document.removeEventListener('keydown', esc, true); };
  const esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  const body = h('div', { class: 'ls-body' }), foot = h('div', { class: 'ls-foot' }), where = h('p', { class: 'qa-where' });
  const ticked = new Set();
  const draw = () => {
    body.textContent = ''; foot.textContent = '';
    const rows = ownLook(D, t), st = lookStatus(D, t);
    where.textContent = st.custom ? 'Uses its own look: ' + st.words.join(', ') + '.' : 'Follows the site style (Design) for everything.';
    ticked.clear(); rows.forEach((r) => { if (!r.same) ticked.add(r.id); });
    if (rows.length) {
      body.append(h('p', { class: 'ls-k', text: 'Its own settings · tick the ones to make the site default' }));
      const ul = h('ul', { class: 'ls-rows' });
      rows.forEach((r) => {
        const cb = h('input', { type: 'checkbox', 'aria-label': r.label }); cb.checked = ticked.has(r.id);
        cb.addEventListener('change', () => { if (cb.checked) ticked.add(r.id); else ticked.delete(r.id); syncBtn(); });
        ul.append(h('li', { class: r.same ? 'same' : '' }, h('label', { class: 'ls-row' }, cb,
          h('span', { class: 'ls-l', text: r.label }),
          h('span', { class: 'ls-vals' }, h('small', { text: 'Here' }), valueEl(r.value, r, 'None'), h('small', { text: r.same ? 'Same as the site' : 'Site now' }), r.same ? null : valueEl(r.now, r, 'Designed')))));
      });
      body.append(ul);
      if (rows.some((r) => r.how === 'color') && ((D.colorMode || {}).default || 'auto') !== 'dark')
        body.append(h('p', { class: 'ls-tip', text: 'Colours go to the dark mode. Light mode keeps its own heading, text and icon colours (Design → Colours → Light mode).' }));
    } else body.append(h('p', { class: 'ls-tip', text: t.kind === 'page' || t.kind === 'modal' ? 'This ' + kw + ' itself has no own look settings.' : 'No own look settings here: it shows exactly as Design says.' }));
    if (t.kind === 'section' && st.items) body.append(h('p', { class: 'ls-tip', text: st.items + (st.items === 1 ? ' item in it has' : ' items in it have') + ' their own icon or picture look. Reset clears them too.' }));
    if (t.kind === 'section' && st.slides) body.append(h('p', { class: 'ls-tip', text: st.slides + (st.slides === 1 ? ' slide has' : ' slides have') + ' their own look. Reset clears them too.' }));
    if ((t.kind === 'page' || t.kind === 'modal') && st.sections) {
      const list = sectionsWithOwnLook((t.page || t.modal).sections);
      body.append(h('p', { class: 'ls-k', text: 'Sections here with their own look (' + list.length + ')' }));
      const ul = h('ul', { class: 'ls-secs' });
      list.forEach((s) => ul.append(h('li', {}, h('span', { text: targetName({ kind: 'section', sec: s }) }), h('small', { text: lookStatus(D, { kind: 'section', sec: s }).words.join(', ') }),
        h('button', { type: 'button', class: 'btn sm', text: 'Look', onclick: () => openLook({ kind: 'section', sec: s }, { onChange: () => { onChange(); draw(); } }) }))));
      body.append(ul);
    }
    const mk = h('button', { type: 'button', class: 'btn primary', text: 'Make the ticked ones the site default' });
    const syncBtn = () => { mk.disabled = !ticked.size || null; mk.textContent = ticked.size ? 'Make ' + (ticked.size === 1 ? 'it' : 'these ' + ticked.size) + ' the site default' : 'Make the ticked ones the site default'; };
    mk.addEventListener('click', () => {
      before();
      const ids = [...ticked], r = makeDefault(D, t, ids);
      touch({ theme: true }); onChange(); draw();
      const others = customPlaces(D).filter((x) => x.sec !== t.sec || t.kind !== 'section').length;
      undoToast((ids.length === 1 ? 'It is' : ids.length + ' settings are') + ' now the site default' + (r.changed ? '' : ' (Design already had ' + (ids.length === 1 ? 'it' : 'them') + ')') + '. Every place that follows the site style shows ' + (ids.length === 1 ? 'it' : 'them') + (others ? '; ' + others + ' places with their own look keep theirs.' : '.'));
    });
    syncBtn();
    const rs = h('button', { type: 'button', class: 'btn danger', text: 'Reset to site style', disabled: !st.custom || null,
      onclick: () => askConfirm({ msg: 'Reset “' + name + '” to the site style?\nIts own colours, sizes, fonts, icons, heading style and effects go' + (t.kind === 'page' || t.kind === 'modal' ? ', also on every section in it' : '') + '. Words and pictures stay. Undo brings them back.', yesLabel: 'Reset', noLabel: 'Keep',
        yes: () => { before(); const n = resetLook(D, t); touch({ theme: true }); onChange(); draw(); undoToast(n ? '“' + name + '” follows the site style now.' : 'It already follows the site style.'); } }) });
    foot.append(...(rows.length ? [mk] : []), ...(t.kind === 'item' ? [] : [siteColoursButton(t, () => { onChange(); draw(); })]), rs, h('p', { class: 'ls-tip', text: 'Site default: every page and section that follows the site style changes. Places with their own look keep it. Undo puts it back.' }));
  };
  const scrim = h('div', { class: 'qa-scrim ls-scrim', onclick: (e) => { if (e.target === scrim) close(); } },
    h('div', { class: 'qa-box ls-box', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Look of ' + name },
      h('div', { class: 'qa-head' }, h('div', { class: 'qa-ttl' }, h('h2', { text: 'Look of the ' + kw + ' “' + name + '”' }), where),
        h('button', { type: 'button', class: 'qa-x', 'aria-label': 'Close', html: X, onclick: close })), body, foot));
  (document.querySelector('.adm') || document.body).append(scrim); document.addEventListener('keydown', esc, true);
  draw();
  const first = scrim.querySelector('.ls-foot .btn'); if (first) first.focus({ preventScroll: true });
}

/** Reset several sections at once (Select several). Returns how many changed. */
export function resetSections(list) {
  const D = Store.draft, own = list.filter((s) => s && s.type !== 'block' && lookStatus(D, { kind: 'section', sec: s }).custom);
  if (!own.length) { toast('They all follow the site style already.'); return 0; }
  before(); own.forEach((s) => resetLook(D, { kind: 'section', sec: s })); touch({ theme: true });
  undoToast(own.length + (own.length === 1 ? ' section follows' : ' sections follow') + ' the site style now.');
  return own.length;
}

/** Design → Whole look: every place with its own look, with Look and "Reset every place to site style". */
export function customPlacesCard(redraw) {
  const D = Store.draft, list = customPlaces(D), box = h('div', { class: 'ls-all' });
  if (!list.length) { box.append(h('p', { class: 'hint', style: 'margin:0', text: 'Every page, pop-up and section follows the site style. Nothing uses its own look.' })); return box; }
  box.append(h('p', { class: 'hint', style: 'margin:0', text: list.length + (list.length === 1 ? ' place uses' : ' places use') + ' its own look instead of the site style. Open one to make its look the site default or reset it.' }));
  const ul = h('ul', { class: 'ls-secs' });
  list.slice(0, 120).forEach((x) => ul.append(h('li', {}, h('span', { text: x.label }), h('small', { text: lookStatus(D, x).words.join(', ') }),
    h('button', { type: 'button', class: 'btn sm', text: 'Look', onclick: () => openLook(x, { onChange: redraw }) }),
    x.kind === 'section' ? h('button', { type: 'button', class: 'btn sm', text: 'Go there', onclick: () => goToSlot({ panel: x.host === 'modal' ? 'modals' : 'pages', sel: x.hostId, section: x.sec.id }) })
      : h('button', { type: 'button', class: 'btn sm', text: 'Go there', onclick: () => goToSlot({ panel: x.kind === 'modal' ? 'modals' : 'pages', sel: (x.page || x.modal).id }) }))));
  box.append(ul, h('button', { type: 'button', class: 'btn danger sm', text: 'Reset every place to site style',
    onclick: () => askConfirm({ msg: 'Reset all ' + list.length + ' places to the site style?\nTheir own colours, sizes, fonts, icons, heading styles and effects go. Words and pictures stay. Undo brings them back.', yesLabel: 'Reset all', noLabel: 'Keep',
      yes: () => { before(); const n = resetAll(D); touch({ theme: true }); redraw(); undoToast(n + (n === 1 ? ' place follows' : ' places follow') + ' the site style now.'); } }) }));
  return box;
}

export { itemsWithOwnLook };
