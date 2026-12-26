/* ================= DESIGN › DA VINCI =================
   Makes section designs and page styles the studio did not have, three at a time, and keeps the ones you like.
   Free by default: the studio's own rules (davincirules.js, davincistyle.js), and the free AI only when you write an idea
   or add a picture you like (davinciask.js → ai-write action "davinci"). "Use Claude (paid)" is off by default and stays
   locked until the site has its own Claude key.
   The three show side by side in small live previews (designpicker.js): computer and phone, English and Arabic, with your
   own words and pictures. Kept designs live in cfg.davinci and show in ＋ Add section (Made by Da Vinci), a page's Page
   theme, Plan a page with me and the magic word. */
import './davincipanel.css';
import { h, plain, uid } from './core';
import { Store, callFunction } from './store';
import { Admin, card, toast, touch, openPanel } from './admin';
import { askConfirm } from './confirmdlg';
import { openDesignPicker } from './designpicker';
import { shownCategories, levelMark, isServiceCat } from './libcats';
import { checkAi, aiEnabled } from './ai';
import { STATUS_TEXT, aiOrder, viaNote } from './aitext';
import { askAi, stopper } from './aicall';
import { shotData } from './surprisepanel';
import { insertAt } from './pagetools';
import { JOBS, jobLabel, keepDesign, renameKept, removeKept, myDesigns, specDrawing, specSig, pour } from './davinci';
import { myStyles, keepStyle, styleDrawing, styleSig, wearStyle } from './davincistyle';
import { matter, jobsFor, stylePageOf, previewCopy, PREVIEW_PAGE } from './davincigallery';
import { askBody, takeDesigns } from './davinciask';

const LAST = 'dorma.davinci.last';
const recall = () => { try { return JSON.parse(localStorage.getItem(LAST) || '{}') || {}; } catch { return {}; } };
/** What is on the card, until the studio is reloaded (the picture and the idea are not stored). */
const S = { kind: 'section', job: 'open', from: null, page: '', idea: '', image: null, imageName: '', msg: '', ...recall() };
const remember = () => { try { localStorage.setItem(LAST, JSON.stringify({ kind: S.kind, job: S.job, from: S.from, page: S.page })); } catch { /* storage blocked */ } };
/** Designs already shown in this visit, so "Three more" brings new ones. */
const SEEN = new Set();
let busy = null, PICK = null, start = false;

const pagesOf = (D) => (D.pages || []).filter((p) => p && p.id && !p.spot && p.id !== PREVIEW_PAGE);
const nameOf = (p) => plain(p.title) || p.id;
const catOf = (D, p) => (p && p.category) || ((D.categories || []).find((c) => c && p && c.page === p.id) || {}).id || '';
const fromOf = (v) => (String(v).startsWith('cat:') ? { category: v.slice(4) } : String(v).startsWith('page:') ? { page: v.slice(5) } : {});
const BY = { rules: 'Studio rules', ai: 'Free AI', claude: 'Claude' };
const select = (label, opts, val, on) => {
  const s = h('select', { 'aria-label': label }); const one = ([v, t]) => h('option', { value: v, text: t, selected: v === val || null });
  opts.forEach((o) => s.append(o.group ? h('optgroup', { label: o.group }, ...o.list.map(one)) : one(o)));
  s.addEventListener('change', () => on(s.value)); return h('label', { class: 'mk-f' }, h('span', { text: label }), s);
};

/** Opens Design → Da Vinci. { kind: 'section' | 'style', go: true } also makes three at once (the voice word). */
export function openDaVinci(o = {}) {
  if (!Store.draft) return { ok: false, say: 'The studio is still loading.' };
  if (o.kind) S.kind = o.kind === 'style' ? 'style' : 'section';
  const cur = Admin.sel && Admin.sel.pages; if (cur && pagesOf(Store.draft).some((p) => p.id === cur)) S.page = cur;
  S.idea = ''; S.image = null; S.imageName = ''; start = !!o.go;
  openPanel('davinci');
  return { ok: true, say: S.kind === 'style' ? 'Here are three new page styles.' : 'Here are three new sections. Use one, or add it to your templates.' };
}

export function panelDaVinci(root) {
  const box = h('div', { class: 'dvn' }); root.append(box);
  const draw = () => { box.replaceChildren(makerCard(draw), keptCard('section', draw), keptCard('style', draw)); };
  draw();
  if (start) { start = false; requestAnimationFrame(() => make(draw)); }
}

/* ---------- making three ---------- */
function makerCard(draw) {
  const D = Store.draft, pages = pagesOf(D), cats = shownCategories(D, '', { all: false });
  if (!pages.some((p) => p.id === S.page)) S.page = (stylePageOf(D, '') || {}).id || '';
  if (S.from === null || (S.from.startsWith('cat:') && !cats.some((c) => 'cat:' + c.id === S.from)) || (S.from.startsWith('page:') && !pages.some((p) => 'page:' + p.id === S.from))) {
    const c = catOf(D, pages.find((p) => p.id === S.page)) || (cats.find((x) => isServiceCat(D, x.id)) || {}).id || ''; S.from = c ? 'cat:' + c : '';
  }
  const set = (k, v) => { S[k] = v; remember(); draw(); }, sec = S.kind !== 'style';
  const kinds = h('div', { class: 'dvn-kinds', role: 'radiogroup', 'aria-label': 'What to make' }, ...[['section', 'A section', 'One part of a page: an opening, services, pictures, a closing.'], ['style', 'A page style', 'A whole look for a page: backgrounds, edges, cards, buttons and motion.']].map(([v, l, say]) =>
    h('button', { type: 'button', role: 'radio', class: 'dvn-kind' + (S.kind === v ? ' on' : ''), 'aria-checked': String(S.kind === v), onclick: () => set('kind', v) }, h('b', { text: l }), h('small', { text: say }))));
  const ok = sec ? jobsFor(matter(D, fromOf(S.from))) : []; if (sec && !ok.includes(S.job)) S.job = ok[0];
  const jobs = sec ? h('div', { class: 'dvn-jobs', role: 'radiogroup', 'aria-label': 'What the section is for' }, ...JOBS.map(([v, l, say]) => h('button', { type: 'button', role: 'radio', class: 'chip b' + (S.job === v ? ' on' : ''), 'aria-checked': String(S.job === v), disabled: ok.includes(v) ? null : true, title: ok.includes(v) ? say : 'These words have too few ' + (v === 'pictures' ? 'pictures' : 'items') + ' for it. Choose other words below.', text: l, onclick: () => set('job', v) }))) : null;
  const words = sec ? select('Words and pictures from', [['', 'Sample words to replace'],
    ...(cats.length ? [{ group: 'A category', list: cats.map((c) => ['cat:' + c.id, levelMark(D, c) + (plain(c.label) || c.id) + (isServiceCat(D, c.id) ? '' : ' (folder)')]) }] : []),
    ...(pages.length ? [{ group: 'A page', list: pages.map((p) => ['page:' + p.id, nameOf(p)]) }] : [])], S.from, (v) => set('from', v)) : null;
  const page = select(sec ? 'Page for “Use this design”' : 'Show it on', pages.map((p) => [p.id, nameOf(p)]), S.page, (v) => set('page', v));

  const idea = h('textarea', { rows: 2, maxlength: 400, value: S.idea, placeholder: sec ? 'e.g. tall arches that step down, lots of white, one big number' : 'e.g. calm and light, like a printed catalogue', 'aria-label': 'What do you have in mind?' });
  idea.addEventListener('input', () => { S.idea = idea.value; });
  const file = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', hidden: true, 'aria-label': 'A picture of a layout you like' });
  const take = async (f) => { if (!f || !/^image\//.test(f.type)) return; try { S.image = await shotData(f); S.imageName = f.name || 'pasted picture'; } catch { S.image = null; S.imageName = ''; toast('That picture could not be read. Try a PNG or JPEG.'); } S.idea = idea.value; draw(); };
  file.addEventListener('change', () => take(file.files && file.files[0]));
  idea.addEventListener('paste', (e) => { const it = [...((e.clipboardData && e.clipboardData.items) || [])].find((x) => /^image\//.test(x.type)); if (it) { e.preventDefault(); take(it.getAsFile()); } });
  const pic = h('div', { class: 'row dvn-pic' }, file, h('button', { type: 'button', class: 'btn sm', text: S.image ? 'Change the picture' : 'Add a picture you like…', onclick: () => file.click() }),
    S.image ? h('span', { class: 'hint', text: S.imageName }) : null, S.image ? h('button', { type: 'button', class: 'btn sm ghost', text: 'Remove', onclick: () => { S.image = null; S.imageName = ''; draw(); } }) : null);

  /* Claude: off by default, and locked until the site has a key of its own */
  const claude = h('label', { class: 'toggle dvn-claude' }, h('input', { type: 'checkbox', disabled: true }), h('span', { text: 'Use Claude (paid)' }));
  const status = h('p', { class: 'hint dvn-status', role: 'status', text: S.msg });
  const go = h('button', { type: 'button', class: 'btn primary', text: 'Make three', disabled: busy ? true : null, onclick: () => make(draw, status, go, stop) });
  const stop = h('button', { type: 'button', class: 'btn sm', text: 'Stop', hidden: !busy, onclick: () => { if (busy) busy.abort(); } });
  return card('Make something new', h('p', { class: 'adm-intro', style: 'margin:0', text: 'Da Vinci makes designs the studio does not have yet, with your own colours, words and pictures. Nothing changes until you use one.' }),
    kinds, jobs ? h('div', { class: 'dvn-part' }, h('span', { class: 'dvn-l', text: 'What is it for?' }), jobs) : null, h('div', { class: 'dvn-two' }, words, page),
    h('div', { class: 'dvn-part' }, h('label', { class: 'mk-f' }, h('span', { text: 'What do you have in mind? (optional)' }), idea), pic,
      h('p', { class: 'hint', style: 'margin:0', text: 'Leave both empty and the studio mixes by its own rules, with no AI and no limit. An idea or a picture uses one of your free daily AI requests for each three. Only the layout and feeling are taken from a picture.' })),
    h('div', { class: 'dvn-part' }, claude, h('p', { class: 'hint', style: 'margin:0', text: 'Not connected yet. Claude needs your own Anthropic API key with credit; it will then show the expected cost before each press. Until then everything here is free.' })),
    h('div', { class: 'row dvn-go' }, go, stop), status);
}

/** Three new designs: by the rules, or from the free AI when there is an idea or a picture (the rules fill what is missing). */
async function three(M, say, signal) {
  const D = Store.draft, wantsAi = !!(S.idea.trim() || S.image); let answer = null, note = '';
  if (wantsAi) {
    const st = aiEnabled() ? await checkAi() : null;
    if (!st || st.state !== 'ready') note = (!st ? 'AI writing is switched off (Writing help → AI writer).' : (STATUS_TEXT[st.state] || 'The AI is not ready.')) + ' These three follow the studio’s own rules, not your idea.';
    else {
      say('Drawing your idea… this takes up to a minute.');
      const names = [...myDesigns(D), ...myStyles(D)].map((x) => x.name);
      const r = await askAi((b, sig) => callFunction('ai-write', b, { signal: sig }), askBody(D, S, M, { names, order: aiOrder(D.ai) }), { signal, onWait: say });
      if (signal.aborted) return null;
      if (r && r.ok) { answer = r.designs; note = viaNote(r) || ''; } else note = ((r && r.message) || 'The AI could not answer.') + ' These three follow the studio’s own rules, not your idea.';
    }
  }
  const got = takeDesigns(D, S, M, answer, { seen: SEEN });
  if (answer && got.made < got.list.length) note = (got.made ? 'The AI made ' + got.made + ' good one' + (got.made === 1 ? '' : 's') + '; the studio’s rules added the rest.' : 'The AI’s drawings could not be used, so these follow the studio’s rules.') + (note ? ' ' + note : '');
  return { list: got.list, note };
}

async function make(draw, status, go, stop) {
  if (busy) return;
  const D = Store.draft; if (!D) return;
  const ctl = (busy = stopper()), say = (t) => { S.msg = t; const el = status && status.isConnected ? status : document.querySelector('.dvn-status'); if (el) el.textContent = t; };
  if (go) go.disabled = true; if (stop) stop.hidden = false;
  try {
    remember(); say('');
    const isStyle = S.kind === 'style', job = S.job, M = isStyle ? null : matter(D, fromOf(S.from)), page = isStyle ? stylePageOf(D, S.page) : null;
    if (isStyle && !page) { say('Make a page first, then a style can be shown on it.'); return; }
    let got = await three(M, say, ctl.signal); if (!got) { say('Stopped. Nothing was made.'); return; }
    if (!got.list.length) { say('No new design came out this time. Try other words or another kind.'); return; }
    say(got.note);
    const items = () => got.list.map((d) => ({ label: d.name, sub: d.say })), kept = (d) => (d.style ? keepStyle(D, d, uid) : keepDesign(D, d, uid));
    let more = false;
    if (PICK) PICK.close();
    PICK = openDesignPicker({
      head: 'Da Vinci', title: isStyle ? 'Three new page styles on ' + nameOf(page) : 'Three new sections: ' + jobLabel(job).toLowerCase(), note: got.note || 'Your own words, pictures and colours. Look at the phone and the Arabic too.',
      noNow: !isStyle, langs: true, tall: true, list: items(), moreLabel: 'Three more', useLabel: isStyle ? 'Use on this page' : 'Use this design',
      scene: (i) => (i < 0 ? { cfg: Store.draft, page: page ? page.id : '', modal: '' } : { cfg: previewCopy(Store.draft, got.list[i] || got.list[0], { M, page }), page: PREVIEW_PAGE, modal: '' }),
      onMore: async () => {
        if (more) return; more = true; toast(S.idea.trim() || S.image ? 'Drawing three more… up to a minute.' : 'Three more.');
        try { const n = await three(M, say, stopper().signal); if (n && n.list.length && PICK) { got = n; say(n.note); if (n.note) toast(n.note); PICK.update({ list: items() }); } } finally { more = false; }
      },
      alt: { label: 'Add to my templates', done: 'In your templates ✓', onUse: (i) => { const e = kept(got.list[i]); touch(); draw(); toast('Kept as “' + e.name + '”. ' + (isStyle ? 'Find it under Page theme on any page.' : 'Find it in ＋ Add section, under Made by Da Vinci.')); return true; } },
      onClose: () => { PICK = null; },
      onUse: (i) => { PICK = null; use(got.list[i], { M, page: pagesOf(D).find((p) => p.id === S.page) }); },
    });
  } finally { busy = null; if (go) go.disabled = false; if (stop) stop.hidden = true; }
}

/** Puts a design on a page: an opening at the top, any other section at the end, a style on the whole page. */
function use(d, { M, page }) {
  const D = Store.draft; if (!page) { toast('Choose a page first.'); return; }
  Admin.sel = Admin.sel || {}; Admin.sel.pages = page.id;
  if (d.style) {
    const e = keepStyle(D, d, uid); wearStyle(page, e); touch({ theme: true }); openPanel('pages');
    toast('“' + nameOf(page) + '” now wears “' + e.name + '”, and the style is in your templates. Undo takes it back.'); return;
  }
  const s = pour(D, d.spec, M, { uid, name: d.name }); page.sections = page.sections || [];
  insertAt(page.sections, d.spec.job === 'open' ? 0 : page.sections.length, s);
  touch(); Admin.openSec = s.id; openPanel('pages');
  toast('Added to “' + nameOf(page) + '”, ' + (d.spec.job === 'open' ? 'at the top' : 'at the end') + '. Drag it where you want it. Undo takes it back.');
}

/* ---------- the library ---------- */
function keptCard(kind, draw) {
  const D = Store.draft, isStyle = kind === 'style', list = isStyle ? myStyles(D) : myDesigns(D), title = isStyle ? 'Your page styles' : 'Your section designs';
  if (!list.length) return card(title, h('p', { class: 'hint', style: 'margin:0', text: isStyle ? 'Page styles you keep show here, and under Page theme on every page.' : 'Section designs you keep show here, and in ＋ Add section under Made by Da Vinci.' }));
  const tile = (e) => {
    const name = h('input', { type: 'text', value: e.name, maxlength: 60, 'aria-label': 'Name' });
    name.addEventListener('change', () => { if (renameKept(D, e.id, name.value)) { touch(); toast('Renamed.'); } else name.value = e.name; });
    return h('article', { class: 'dvn-t' }, h('span', { class: 'dvn-draw', html: isStyle ? styleDrawing(e.style, D.theme) : specDrawing(e.spec, D.theme) }), name,
      h('small', { class: 'hint', text: (isStyle ? '' : jobLabel(e.spec.job) + '. ') + (e.say || '') + ' ' + (BY[e.by] || '') + '.' }),
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn sm primary', text: 'Look and use…', onclick: () => look(e) }),
        h('button', { type: 'button', class: 'btn sm ghost', text: 'Delete', onclick: () => askConfirm({ msg: 'Delete “' + e.name + '” from your templates? Pages that already use it stay as they are.', yes: () => { removeKept(D, e.id); touch(); draw(); toast('Deleted. Undo brings it back.'); } }) })));
  };
  return card(title, h('div', { class: 'dvn-grid' }, ...list.map(tile)));
}
/** One kept design in the picker, on the page and with the words chosen above. */
function look(e) {
  const D = Store.draft, page = pagesOf(D).find((p) => p.id === S.page) || stylePageOf(D, ''); let M = null;
  SEEN.add(e.style ? styleSig(e.style) : specSig(e.spec));
  if (e.spec) { M = matter(D, fromOf(S.from || '')); if (!jobsFor(M).includes(e.spec.job)) M = matter(D, {}); }
  PICK = openDesignPicker({ head: 'Da Vinci', title: e.name + (page ? ' · for ' + nameOf(page) : ''), note: 'Shown with the words and the page chosen at the top of this tab.', noNow: !e.style, langs: true, tall: true, list: [{ label: e.name, sub: e.say || '' }], useLabel: e.style ? 'Use on this page' : 'Use this design',
    scene: (i) => (i < 0 ? { cfg: Store.draft, page: page.id, modal: '' } : { cfg: previewCopy(Store.draft, e, { M, page }), page: PREVIEW_PAGE, modal: '' }), onClose: () => { PICK = null; }, onUse: () => { PICK = null; use(e, { M, page }); } });
}
