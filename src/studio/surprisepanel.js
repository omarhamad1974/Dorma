/* ================= SURPRISE ME · THE WINDOW =================
   The studio's "Surprise me": the editor picks what to make (a section of some kind, a saved block, a carousel, a flow
   or a whole page), where its words and pictures come from (a category, a page, or sample words) and where it goes.
   Each press shows three fresh mixes side by side in small live previews (designpicker.js, no "Now" card); "3 more
   surprises" mixes again, "Use this design" adds the one picked to the draft. No AI and nothing to pay: the mixing is
   rule based (surprise.js). Opened from ＋ New… (Surprise me) and from the top of the Pages tab.
   "How bold" picks Tidy, Bold, Wow or Wild (surprisewow.js, surprisewild.js). "Inspired by" leans the mixing towards a site or screenshot the
   editor liked: read once by the free AI (ai-write "designRef", one request), kept in cfg.surpriseRefs. Sections and
   carousels can also be kept as saved blocks straight from the picker, without going on a page. */
import { h, plain, uid } from './core';
import { Store, callFunction } from './store';
import { toast, touch, openPanel, Admin } from './admin';
import { SECTION_TYPES } from './data';
import { askConfirm } from './confirmdlg';
import { openDesignPicker } from './designpicker';
import { shownCategories, levelMark, isServiceCat } from './libcats';
import { KINDS, SECTION_KINDS, LEVELS, surprises, surpriseScene, useSurprise, gather, kindsFor } from './surprise';
import { CHOICES, cleanLean, levelOf } from './surprisewow';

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
  const level = sel('How bold', LEVELS, levelOf(last.level));
  const refs = () => (Store.draft.surpriseRefs || []).filter((r) => r && r.id && r.lean);
  const refOpts = () => [['', 'Nothing (mix freely)'], ...refs().map((r) => [r.id, r.name + (r.source === 'screenshot' ? ' (screenshot)' : r.url ? ' (' + hostOf(r.url) + ')' : '')]), ['+', '＋ Add a site or screenshot you like…']];
  const insp = sel('Inspired by', refOpts(), refs().some((r) => r.id === last.ref) ? last.ref : '');
  const refNote = h('p', { class: 'hint mk-note' });
  const refDel = h('button', { type: 'button', class: 'btn sm', text: 'Remove this reference', hidden: true, onclick: () => {
    const r = refs().find((x) => x.id === insp.s.value); if (!r) return;
    closeMain();
    askConfirm({ msg: 'Remove the reference "' + r.name + '"? Designs already made stay as they are.', yes: () => { Store.draft.surpriseRefs = (Store.draft.surpriseRefs || []).filter((x) => x.id !== r.id); touch(); requestAnimationFrame(() => openSurprise({ ...current(), ref: '' })); }, no: () => requestAnimationFrame(() => openSurprise(current())) });
  } });
  insp.f.append(refNote, refDel);
  const note = h('p', { class: 'hint mk-note' });
  const ask = () => {
    const f = from.s.value, ref = refs().find((r) => r.id === insp.s.value);
    return { kind: what.s.value, type: type.s.value, level: level.s.value, lean: ref ? ref.lean : null,
      from: f.startsWith('cat:') ? { category: f.slice(4) } : f.startsWith('page:') ? { page: f.slice(5) } : {} };
  };
  const current = () => ({ kind: what.s.value, type: type.s.value, from: from.s.value, pageId: page.s.value, level: level.s.value, ref: insp.s.value === '+' ? '' : insp.s.value });
  let closeMain = () => {};
  const sync = () => {
    const w = what.s.value, A0 = ask(), ok = new Set(kindsFor(gather(D, A0.from)));
    type.f.hidden = w !== 'section' && w !== 'block';
    page.f.hidden = !(w === 'section' || w === 'carousel' || w === 'flow');
    [...type.s.options].forEach((o) => { o.disabled = !!o.value && !ok.has(o.value); });
    if (type.s.selectedOptions[0] && type.s.selectedOptions[0].disabled) type.s.value = '';
    const ref = refs().find((r) => r.id === insp.s.value);
    refNote.textContent = ref ? (ref.summary || '') + ' Your colours, fonts, words and pictures stay; only the direction is borrowed.' : '';
    refDel.hidden = !ref;
    note.textContent = {
      section: 'Three new sections, each in its own mix of layout, motion and effects, unlike the ones the site has. The one you use goes at the end of the page.',
      block: 'Three new sections to keep as saved blocks, ready to place on any page.',
      carousel: 'Three new carousels, one slide per service or item' + (A0.from.category && isServiceCat(D, A0.from.category) ? ' (they keep following your services tree)' : '') + '. The one you use goes at the top of the page.',
      flow: 'Three new flows (row, circle, timeline or step path) made from the items. The one you use goes in a flow strip at the end of the page.',
      page: 'Three whole new pages: an opening, the middle and an ending, in one mood. The one you use is added to Pages (not in the menu yet).',
    }[w] + ' Nothing changes until you pick one.';
  };
  [what.s, from.s, insp.s].forEach((s) => s.addEventListener('change', sync)); sync();
  insp.s.addEventListener('change', () => { if (insp.s.value !== '+') return; const keep = current(); closeMain(); requestAnimationFrame(() => openReference(keep)); });
  closeMain = askConfirm({ title: 'Surprise me', titleAr: 'فاجئني', msg: 'Pick what to make and where its words and pictures come from. Each press mixes the designs, motion and effects the studio has into new looks: free, no AI. Your colours and fonts always stay.',
    yesLabel: 'Surprise me', noLabel: 'Cancel', extra: h('div', { class: 'mk-dlg' }, what.f, type.f, level.f, insp.f, from.f, page.f, note),
    yes: () => {
      const A0 = ask(), where = { pageId: page.s.value };
      remember(current());
      requestAnimationFrame(() => show(A0, where, from.s.selectedOptions[0] ? from.s.selectedOptions[0].text.trim() : ''));
    } });
}
const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return 'link'; } };

/* ---------- "Inspired by": a site or screenshot the editor likes ---------- */
/** A screenshot shrunk for sending (at most 1000 px wide and 2800 px tall, JPEG), as base64. */
export function shotData(file) {
  return new Promise((ok, no) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      try {
        let sc = Math.min(1, 1000 / (img.naturalWidth || 1000), 2800 / (img.naturalHeight || 2800)), data = '';
        for (let k = 0; k < 4; k++) {
          const w = Math.max(1, Math.round(img.naturalWidth * sc)), hh = Math.max(1, Math.round(img.naturalHeight * sc));
          const c = document.createElement('canvas'); c.width = w; c.height = hh; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, hh); g.drawImage(img, 0, 0, w, hh);
          data = c.toDataURL('image/jpeg', 0.72).split(',')[1];
          if (data.length < 1_400_000) break;
          sc *= 0.75;
        }
        URL.revokeObjectURL(url); ok({ mime: 'image/jpeg', data });
      } catch (e) { URL.revokeObjectURL(url); no(e); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); no(new Error('not a picture')); };
    img.src = url;
  });
}
/** Asks for a link or a screenshot, has the free AI read its layout and feel, and keeps it as a reference. */
function openReference(back) {
  let shot = null, busy = false, kept = false;
  const url = h('input', { type: 'url', placeholder: 'https://… (a site whose layout you like)', 'aria-label': 'Link to the site' });
  const shotName = h('small', { class: 'hint', text: 'No screenshot yet. You can also paste one here (Ctrl+V).' });
  const file = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', 'aria-label': 'Screenshot' });
  const takeFile = async (f) => { if (!f || !/^image\//.test(f.type)) return; try { shot = await shotData(f); shotName.textContent = 'Screenshot ready: ' + (f.name || 'pasted picture'); } catch { shot = null; shotName.textContent = 'That picture could not be read. Try a PNG or JPEG.'; } };
  file.addEventListener('change', () => takeFile(file.files && file.files[0]));
  const like = h('input', { type: 'text', placeholder: 'Optional: what you like (e.g. the big pictures, the way cards move)', 'aria-label': 'What you like about it', maxlength: '300' });
  const line = h('p', { class: 'hint mk-note', 'aria-live': 'polite', text: 'A screenshot works best (a full-page one is great). One AI request from your free daily allowance. Only the layout and feel are read: no words, colours, logos or pictures are copied.' });
  const box = h('div', { class: 'mk-dlg' },
    h('label', { class: 'mk-f' }, h('span', { text: 'Link to the site' }), url),
    h('label', { class: 'mk-f' }, h('span', { text: '…or a screenshot of it' }), file, shotName),
    h('label', { class: 'mk-f' }, h('span', { text: 'What you like about it' }), like), line);
  box.addEventListener('paste', (e) => { const it = [...((e.clipboardData && e.clipboardData.items) || [])].find((x) => /^image\//.test(x.type)); if (it) { e.preventDefault(); takeFile(it.getAsFile()); } });
  let close = () => {};
  close = askConfirm({ title: 'Add a reference', titleAr: 'إضافة مرجع', msg: 'Show Surprise me a site you like. It borrows the direction (layout, motion, feel) and keeps your own colours, fonts, words and pictures.',
    yesLabel: 'Look at it', noLabel: 'Cancel', extra: box, no: () => { if (!kept) requestAnimationFrame(() => openSurprise(back)); },
    yes: () => {
      if (busy) return false;
      const u = url.value.trim();
      if (!u && !shot) { line.textContent = 'Paste a link or choose a screenshot first.'; return false; }
      if (u && !/^https?:\/\/[^\s]+\.[^\s]+/i.test(u)) { line.textContent = 'That link does not look right. It should start with https://'; return false; }
      busy = true; line.textContent = 'Looking at it… (about 10 to 30 seconds)';
      callFunction('ai-write', { action: 'designRef', url: u, image: shot, note: like.value.trim(), choices: CHOICES }).then((r) => {
        busy = false;
        if (!r || !r.ok) { line.textContent = (r && r.message) || 'The AI could not look at it. Try again in a moment.'; return; }
        const lean = cleanLean(r.lean);
        if (!Object.keys(lean).length) { line.textContent = 'The AI could not find a direction in it. Try a screenshot of the part you like.'; return; }
        const ref = { id: 'ref-' + Math.random().toString(36).slice(2, 8), name: String(r.name || 'Reference style').slice(0, 60), summary: String(r.summary || '').slice(0, 300),
          source: shot ? 'screenshot' : 'link', url: u, lean, at: new Date().toISOString() };
        (Store.draft.surpriseRefs = Store.draft.surpriseRefs || []).push(ref);
        touch(); toast('Reference kept: ' + ref.name + (r.notes && r.notes.length ? ' (' + r.notes[0] + ')' : ''));
        kept = true; close(); requestAnimationFrame(() => openSurprise({ ...back, ref: ref.id, level: lean.level || back.level }));
      });
      return false;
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
    alt: A0.kind === 'section' || A0.kind === 'carousel' ? { label: 'Save as a block', done: 'Saved as a block ✓', onUse: (i) => {
      const r = useSurprise(Store.draft, list[i], { asBlock: true }, uid);
      if (!r.ok) { toast(r.msg); return false; }
      touch(); toast('Saved under Building blocks → Saved blocks. Place it on any page when you like.'); return true;
    } } : null,
    onUse: (i) => {
      const r = useSurprise(Store.draft, list[i], where, uid);
      if (!r.ok) { toast(r.msg); return; }
      touch(); toast(r.msg);
      Admin.sel = Admin.sel || {}; Admin.sel[r.panel] = r.sel; if (r.section) Admin.openSec = r.section; openPanel(r.panel);
    },
  });
}
