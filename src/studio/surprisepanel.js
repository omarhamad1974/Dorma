/* ================= SURPRISE ME · THE WINDOW =================
   The studio's "Surprise me": the editor picks what to make (a section of some kind, a saved block, a carousel, a flow
   or a whole page), where its words and pictures come from (a category, a page, or sample words) and where it goes.
   Each press shows three fresh mixes side by side in small live previews (designpicker.js, no "Now" card); "3 more
   surprises" mixes again, "Use this design" adds the one picked to the draft. No AI and nothing to pay: the mixing is
   rule based (surprise.js). Opened from ＋ New… (Surprise me) and from the top of the Pages tab. */
import { h, plain, uid } from './core';
import { Store } from './store';
import { toast, touch, openPanel, Admin } from './admin';
import { SECTION_TYPES } from './data';
import { askConfirm } from './confirmdlg';
import { openDesignPicker } from './designpicker';
import { shownCategories, levelMark, isServiceCat } from './libcats';
import { KINDS, SECTION_KINDS, surprises, surpriseScene, useSurprise, gather, kindsFor } from './surprise';

const LAST = 'dorma.surprise.last';
const remember = (o) => { try { localStorage.setItem(LAST, JSON.stringify(o)); } catch { /* storage blocked */ } };
const recall = () => { try { return JSON.parse(localStorage.getItem(LAST) || '{}') || {}; } catch { return {}; } };

/**
 * Opens the Surprise me window.
 * @param {{ kind?: string, type?: string, from?: string, pageId?: string }} [preset] e.g. { kind: 'carousel' } from ＋ New…
 */
export function openSurprise(preset = {}) {
  const D = Store.draft; if (!D) return;
  const last = { ...recall(), ...preset };
  const sel = (label, opts, val) => {
    const s = h('select', { 'aria-label': label });
    opts.forEach((o) => {
      if (o && o.group) { const g = h('optgroup', { label: o.group }); o.list.forEach(([v, t]) => g.append(h('option', { value: v, text: t, selected: v === val || null }))); s.append(g); }
      else s.append(h('option', { value: o[0], text: o[1], selected: o[0] === val || null }));
    });
    return { s, f: h('label', { class: 'mk-f' }, h('span', { text: label }), s) };
  };
  const pages = (D.pages || []).filter((p) => p && p.id && p.id !== 'design-preview');
  const pageName = (p) => plain(p.title) || p.id;
  const cats = shownCategories(D, '', { all: false });
  const fromOpts = [['', 'Sample words to replace (nothing from the site)'],
    cats.length ? { group: 'A category: its name, services or folders under it, and its pictures', list: cats.map((c) => ['cat:' + c.id, levelMark(D, c) + (plain(c.label) || c.id) + (isServiceCat(D, c.id) ? '' : ' (folder)')]) } : null,
    pages.length ? { group: 'A page: its own words and pictures', list: pages.map((p) => ['page:' + p.id, pageName(p)]) } : null].filter(Boolean);
  const curPage = (Admin.sel && Admin.sel.pages && pages.some((p) => p.id === Admin.sel.pages)) ? Admin.sel.pages : last.pageId && pages.some((p) => p.id === last.pageId) ? last.pageId : (pages[0] || {}).id;
  const what = sel('What to make', KINDS, last.kind || 'section');
  const type = sel('Which kind of section', SECTION_KINDS, last.type || '');
  const from = sel('Words and pictures from', fromOpts, last.from || (curPage && D.pages.find((p) => p.id === curPage && p.category) ? 'cat:' + D.pages.find((p) => p.id === curPage).category : ''));
  const page = sel('On which page', pages.map((p) => [p.id, pageName(p)]), curPage);
  const note = h('p', { class: 'hint mk-note' });
  const ask = () => {
    const f = from.s.value;
    return { kind: what.s.value, type: type.s.value, from: f.startsWith('cat:') ? { category: f.slice(4) } : f.startsWith('page:') ? { page: f.slice(5) } : {} };
  };
  const sync = () => {
    const w = what.s.value, A0 = ask(), ok = new Set(kindsFor(gather(D, A0.from)));
    type.f.hidden = w !== 'section' && w !== 'block';
    page.f.hidden = !(w === 'section' || w === 'carousel' || w === 'flow');
    [...type.s.options].forEach((o) => { o.disabled = !!o.value && !ok.has(o.value); });
    if (type.s.selectedOptions[0] && type.s.selectedOptions[0].disabled) type.s.value = '';
    note.textContent = {
      section: 'Three new sections, each in its own mix of layout, motion and effects, unlike the ones the site has. The one you use goes at the end of the page.',
      block: 'Three new sections to keep as saved blocks, ready to place on any page.',
      carousel: 'Three new carousels, one slide per service or item' + (A0.from.category && isServiceCat(D, A0.from.category) ? ' (they keep following your services tree)' : '') + '. The one you use goes at the top of the page.',
      flow: 'Three new flows (row, circle, timeline or step path) made from the items. The one you use goes in a flow strip at the end of the page.',
      page: 'Three whole new pages: an opening, the middle and an ending, in one mood. The one you use is added to Pages (not in the menu yet).',
    }[w] + ' Nothing changes until you pick one.';
  };
  [what.s, from.s].forEach((s) => s.addEventListener('change', sync)); sync();
  askConfirm({ title: 'Surprise me', titleAr: 'فاجئني', msg: 'Pick what to make and where its words and pictures come from. Each press mixes the designs, motion and effects the studio has into new looks: free, no AI.',
    yesLabel: 'Surprise me', noLabel: 'Cancel', extra: h('div', { class: 'mk-dlg' }, what.f, type.f, from.f, page.f, note),
    yes: () => {
      const A0 = ask(), where = { pageId: page.s.value };
      remember({ kind: A0.kind, type: A0.type, from: from.s.value, pageId: where.pageId });
      requestAnimationFrame(() => show(A0, where, from.s.selectedOptions[0] ? from.s.selectedOptions[0].text.trim() : ''));
    } });
}

/** The picker with three surprises; "3 more surprises" mixes again, leaving out the ones already shown. */
function show(A0, where, fromName) {
  const seen = new Set();
  const make = () => { const list = surprises(Store.draft, A0, { n: 3, types: SECTION_TYPES, uid, seen }); list.forEach((s) => seen.add(s.sig)); return list; };
  let list = make();
  const items = () => list.map((s) => ({ label: s.label, sub: s.sub }));
  const what = (KINDS.find((k) => k[0] === A0.kind) || ['', 'Something new'])[1];
  const pick = openDesignPicker({
    head: 'Surprise me', title: what + (fromName && !/^Sample/.test(fromName) ? ' · from ' + fromName.replace(/^[\s›]+/, '').replace(/ \(folder\)$/, '') : ''), noNow: true, moreLabel: '3 more surprises',
    note: 'New mixes of what the studio has, unlike what the site uses. Tap Play again to see the motion.',
    list: items(), empty: 'Nothing to mix for this yet. Try another kind, or words from a category with services or pictures.',
    scene: (i) => surpriseScene(Store.draft, list[Math.max(0, i)] || list[0]),
    onMore: () => { list = make(); pick.update({ list: items() }); },
    onUse: (i) => {
      const r = useSurprise(Store.draft, list[i], where, uid);
      if (!r.ok) { toast(r.msg); return; }
      touch(); toast(r.msg);
      Admin.sel = Admin.sel || {}; Admin.sel[r.panel] = r.sel; if (r.section) Admin.openSec = r.section; openPanel(r.panel);
    },
  });
}
