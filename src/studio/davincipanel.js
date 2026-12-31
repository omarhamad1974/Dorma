/* ================= DESIGN › DA VINCI =================
   The one place that makes something new: sections, carousels, flows, whole pages and page styles, three at a time, at
   three levels (Close to mine, Fresh, Wild). Keeps the ones you like. Took over the old Surprise me window (26 Dec 2026).
   Free by default: the studio's own rules (davincirules.js, davincistyle.js, davincimix.js), and the free AI only when you write
   an idea, add a picture or give a link to a site (davinciask.js → ai-write actions "davinci" and "designRef"). "Use Claude (paid)" is off by default and stays
   locked until the site has its own Claude key.
   The three show side by side in small live previews (designpicker.js): computer and phone, English and Arabic, with your
   own words and pictures. Kept designs live in cfg.davinci and show in ＋ Add section (Made by Da Vinci), a page's Page
   theme, Plan a page with me and the magic word. */
import './davincipanel.css';
import { h, plain, uid } from './core';
import { Store, callFunction, loadSocial } from './store';
import { Admin, card, toast, touch, openPanel } from './admin';
import { askConfirm } from './confirmdlg';
import { openDesignPicker } from './designpicker';
import { shownCategories, levelMark, isServiceCat } from './libcats';
import { checkAi, aiEnabled } from './ai';
import { STATUS_TEXT, aiOrder, viaNote } from './aitext';
import { askAi, stopper } from './aicall';
import { SECTION_TYPES } from './data';
import { surpriseScene, useSurprise } from './surprise';
import { cleanLean } from './surprisewow';
import { insertAt } from './pagetools';
import { JOBS, jobLabel, myDesigns, specDrawing, specSig, pour } from './davinci';
import { myStyles, keepStyle, styleDrawing, styleSig, wearStyle } from './davincistyle';
import { matter, jobsFor, stylePageOf, previewCopy, PREVIEW_PAGE } from './davincigallery';
import { askBody, leanBody, takeDesigns, wantsAi, linkOk } from './davinciask';
import { MAKES, makeOf, isMix, DV_LEVELS, dvLevel } from './davincimix';
import { isTest, testPage } from './testpage';
import { openTest } from './testpagebar';
import { websiteCard } from './sitemakerpanel';
import { kindOf, partsOf, dislikes } from './taste';
import { rating, dislikesCard } from './tasteui';
import { myMixes, myPages, myPopups, myHomes, pourMix, renameLiked, removeLiked } from './davincikeep';
import { previewHtml } from './typepick';
import { videoFromLook, videoLook, lookSay } from './videolooks';
import { ownVideoLooks } from './videoown';
import { videoStage } from './videostage';
import { addVt, openVt } from './vtpanel';
import { keepLiked } from './davincikeep';

const LAST = 'dorma.davinci.last';
const recall = () => { try { return JSON.parse(localStorage.getItem(LAST) || '{}') || {}; } catch { return {}; } };
/** What is on the card, until the studio is reloaded (the picture and the idea are not stored). */
const S = { kind: 'section', job: 'open', level: 'fresh', from: null, page: '', idea: '', image: null, imageName: '', url: '', msg: '', ...recall() };
S.kind = makeOf(S.kind); S.level = dvLevel(S.level);
const remember = () => { try { localStorage.setItem(LAST, JSON.stringify({ kind: S.kind, job: S.job, level: S.level, from: S.from, page: S.page })); } catch { /* storage blocked */ } };
/** Designs already shown in this visit, so "Three more" brings new ones. */
const SEEN = new Set();
let busy = null, PICK = null, start = false;
/** The last direction read by the AI, so “Three more” does not ask again: { key, lean, note }. */
let LEAN = null;
const leanKey = () => JSON.stringify([S.idea.trim(), S.url.trim(), S.image ? S.image.data.length + S.imageName : '']);

/** "Use this design" on the Test page (testpage.js), made when it is needed. */
const TRY = '@test';
const pagesOf = (D) => (D.pages || []).filter((p) => p && p.id && !p.spot && p.id !== PREVIEW_PAGE);
/** A picture shrunk for sending (at most 1000 px wide and 2800 px tall, JPEG), as base64. */
function shotData(file) {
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
const nameOf = (p) => plain(p.title) || p.id;
const catOf = (D, p) => (p && p.category) || ((D.categories || []).find((c) => c && p && c.page === p.id) || {}).id || '';
const fromOf = (v) => (String(v).startsWith('cat:') ? { category: v.slice(4) } : String(v).startsWith('page:') ? { page: v.slice(5) } : {});
const BY = { rules: 'Studio rules', ai: 'Free AI', claude: 'Claude' };
const select = (label, opts, val, on) => {
  const s = h('select', { 'aria-label': label }); const one = ([v, t]) => h('option', { value: v, text: t, selected: v === val || null });
  opts.forEach((o) => s.append(o.group ? h('optgroup', { label: o.group }, ...o.list.map(one)) : one(o)));
  s.addEventListener('change', () => on(s.value)); return h('label', { class: 'mk-f' }, h('span', { text: label }), s);
};

/** Opens Design → Da Vinci. { kind: 'section' | 'carousel' | 'flow' | 'page' | 'style', go: true } also makes three at once (the voice word). */
const MANY = { section: 'sections', carousel: 'carousels', flow: 'flows', page: 'pages', style: 'page styles', video: 'video looks' };
export function openDaVinci(o = {}) {
  if (!Store.draft) return { ok: false, say: 'The studio is still loading.' };
  if (o.kind) S.kind = makeOf(o.kind);
  const cur = Admin.sel && Admin.sel.pages; if (cur && pagesOf(Store.draft).some((p) => p.id === cur)) S.page = cur;
  S.idea = ''; S.image = null; S.imageName = ''; S.url = ''; start = !!o.go;
  openPanel('davinci'); if (o.kept) requestAnimationFrame(() => { const el = document.querySelector('.dvn-kept-page'); if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); });
  return { ok: true, say: 'Here are three new ' + MANY[S.kind] + '.' + ' Thumbs up keeps one, thumbs down puts it away for good.' };
}

export function panelDaVinci(root) {
    const draw = () => { box.replaceChildren(...[makerCard(draw), keptCard('section', draw), keptCard('style', draw), ...['video', 'page', 'popup', 'home'].map((k) => keptCard(k, draw)), dislikesCard(draw)].filter(Boolean)); };
  const box = h('div', { class: 'dvn' }); root.append(websiteCard(draw), box); draw();
  if (start) { start = false; requestAnimationFrame(() => make(draw)); }
}

/* ---------- making three ---------- */
function makerCard(draw) {
  const D = Store.draft, pages = pagesOf(D), cats = shownCategories(D, '', { all: false });
  if (!(S.page === TRY && S.kind !== 'style') && !pages.some((p) => p.id === S.page)) S.page = (stylePageOf(D, '') || {}).id || '';
  if (S.from === null || (S.from.startsWith('cat:') && !cats.some((c) => 'cat:' + c.id === S.from)) || (S.from.startsWith('page:') && !pages.some((p) => 'page:' + p.id === S.from))) {
    const c = catOf(D, pages.find((p) => p.id === S.page)) || (cats.find((x) => isServiceCat(D, x.id)) || {}).id || ''; S.from = c ? 'cat:' + c : '';
  }
  const set = (k, v) => { S[k] = v; remember(); draw(); }, sec = S.kind === 'section', styl = S.kind === 'style', vid = S.kind === 'video';
  if (vid && !S.from.startsWith('cat:')) S.from = '';
  const kinds = h('div', { class: 'dvn-kinds', role: 'radiogroup', 'aria-label': 'What to make' }, ...MAKES.map(([v, l, say]) =>
    h('button', { type: 'button', role: 'radio', class: 'dvn-kind' + (S.kind === v ? ' on' : ''), 'aria-checked': String(S.kind === v), onclick: () => set('kind', v) }, h('b', { text: l }), h('small', { text: say }))));
  const ok = sec ? jobsFor(matter(D, fromOf(S.from))) : []; if (sec && !ok.includes(S.job)) S.job = ok[0];
  const jobs = sec ? h('div', { class: 'dvn-jobs', role: 'radiogroup', 'aria-label': 'What the section is for' }, ...JOBS.map(([v, l, say]) => h('button', { type: 'button', role: 'radio', class: 'chip b' + (S.job === v ? ' on' : ''), 'aria-checked': String(S.job === v), disabled: ok.includes(v) ? null : true, title: ok.includes(v) ? say : 'These words have too few ' + (v === 'pictures' ? 'pictures' : 'items') + ' for it. Choose other words below.', text: l, onclick: () => set('job', v) }))) : null;
  const levels = h('div', { class: 'dvn-jobs', role: 'radiogroup', 'aria-label': 'How far to go' }, ...DV_LEVELS.map(([v, l, say]) => h('button', { type: 'button', role: 'radio', class: 'chip b' + (S.level === v ? ' on' : ''), 'aria-checked': String(S.level === v), title: say || l, text: l, onclick: () => set('level', v) })));
  const words = !styl ? select('Words and pictures from', [['', vid ? 'All your services' : 'Sample words to replace'],
    ...(cats.length ? [{ group: 'A category', list: cats.map((c) => ['cat:' + c.id, levelMark(D, c) + (plain(c.label) || c.id) + (isServiceCat(D, c.id) ? '' : ' (folder)')]) }] : []),
    ...(pages.length && !vid ? [{ group: 'A page', list: pages.map((p) => ['page:' + p.id, nameOf(p)]) }] : [])], S.from, (v) => set('from', v)) : null;
  const page = S.kind === 'page' || vid ? null : select(styl ? 'Show it on' : 'Page for “Use this design”', [...(styl ? [] : [[TRY, 'Test page (only you see it)']]), ...pages.filter((p) => !isTest(p)).map((p) => [p.id, nameOf(p)])], S.page, (v) => set('page', v));

  const idea = h('textarea', { rows: 2, maxlength: 400, value: S.idea, placeholder: isMix(S.kind) ? 'e.g. big pictures, calm motion, round shapes' : sec ? 'e.g. tall arches that step down, lots of white, one big number' : 'e.g. calm and light, like a printed catalogue', 'aria-label': 'What do you have in mind?' });
  idea.addEventListener('input', () => { S.idea = idea.value; });
  const file = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', hidden: true, 'aria-label': 'A picture of a layout you like' });
  const take = async (f) => { if (!f || !/^image\//.test(f.type)) return; try { S.image = await shotData(f); S.imageName = f.name || 'pasted picture'; } catch { S.image = null; S.imageName = ''; toast('That picture could not be read. Try a PNG or JPEG.'); } S.idea = idea.value; draw(); };
  file.addEventListener('change', () => take(file.files && file.files[0]));
  idea.addEventListener('paste', (e) => { const it = [...((e.clipboardData && e.clipboardData.items) || [])].find((x) => /^image\//.test(x.type)); if (it) { e.preventDefault(); take(it.getAsFile()); } });
  const pic = h('div', { class: 'row dvn-pic' }, file, h('button', { type: 'button', class: 'btn sm', text: S.image ? 'Change the picture' : 'Add a picture you like…', onclick: () => file.click() }),
    S.image ? h('span', { class: 'hint', text: S.imageName }) : null, S.image ? h('button', { type: 'button', class: 'btn sm ghost', text: 'Remove', onclick: () => { S.image = null; S.imageName = ''; draw(); } }) : null);

  const link = h('input', { type: 'url', value: S.url, placeholder: 'https://…', maxlength: 500 }); link.addEventListener('input', () => { S.url = link.value; });

  /* Claude: off by default, and locked until the site has a key of its own */
  const claude = h('label', { class: 'toggle dvn-claude' }, h('input', { type: 'checkbox', disabled: true }), h('span', { text: 'Use Claude (paid)' }));
  const status = h('p', { class: 'hint dvn-status', role: 'status', text: S.msg });
  const go = h('button', { type: 'button', class: 'btn primary', text: 'Make three', disabled: busy ? true : null, onclick: () => make(draw, status, go, stop) });
  const stop = h('button', { type: 'button', class: 'btn sm', text: 'Stop', hidden: !busy, onclick: () => { if (busy) busy.abort(); } });
  return card('Make something new', h('p', { class: 'adm-intro', style: 'margin:0', text: 'Da Vinci makes three at a time, with your own colours, words and pictures. Nothing changes until you use one.' }),
    kinds, jobs ? h('div', { class: 'dvn-part' }, h('span', { class: 'dvn-l', text: 'What is it for?' }), jobs) : null, h('div', { class: 'dvn-part' }, h('span', { class: 'dvn-l', text: 'How far to go' }), levels), h('div', { class: 'dvn-two' }, words, page),
    vid ? h('p', { class: 'hint', text: 'Free, by the studio’s own rules. A look you keep also shows in Video templates, Video maker and Make a post.' }) : h('div', { class: 'dvn-part' }, h('label', { class: 'mk-f' }, h('span', { text: 'What do you have in mind? (optional)' }), idea), pic, h('label', { class: 'mk-f' }, h('span', { text: 'A link to a site you like (optional)' }), link),
      h('p', { class: 'hint', style: 'margin:0', text: 'Leave these empty and the studio mixes by its own rules, with no AI and no limit. An idea, a picture or a link uses one of your free daily AI requests. Only the layout and feeling are taken from a picture or a site: no words, logos or colours.' })),
    h('div', { class: 'dvn-part' }, claude, h('p', { class: 'hint', style: 'margin:0', text: 'Not connected yet. Claude needs your own Anthropic API key with credit; it will then show the expected cost before each press. Until then everything here is free.' })),
    h('div', { class: 'row dvn-go' }, go, stop), status);
}

/** The words, page and helpers the mixes need. */
const mixOf = (lean) => ({ from: fromOf(S.from), types: SECTION_TYPES, uid, lean });
/** Three new designs: by the rules, or from the free AI when there is an idea, a picture or a link (the rules fill what is missing). */
async function three(M, say, signal) {
  const D = Store.draft, ai = wantsAi(S), mix = isMix(S.kind), key = leanKey(); let answer = null, lean = null, note = '';
  if (ai && mix && LEAN && LEAN.key === key) { lean = LEAN.lean; note = LEAN.note; }
  else if (ai) {
    const st = aiEnabled() ? await checkAi() : null;
    if (!st || st.state !== 'ready') note = (!st ? 'AI writing is switched off (Writing help → AI writer).' : (STATUS_TEXT[st.state] || 'The AI is not ready.')) + ' These three follow the studio’s own rules, not your idea.';
    else {
      say((S.url.trim() ? 'Looking at the site…' : 'Drawing your idea…') + ' This takes up to a minute.');
      const names = [...myDesigns(D), ...myStyles(D)].map((x) => x.name);
      const r = await askAi((b, sig) => callFunction('ai-write', b, { signal: sig }), mix ? leanBody(S, D) : askBody(D, S, M, { names, order: aiOrder(D.ai) }), { signal, onWait: say });
      if (signal.aborted) return null;
      if (r && r.ok && mix) {
        lean = cleanLean(r.lean); note = String(r.summary || ''); delete lean.level;
        if (Object.keys(lean).length) LEAN = { key, lean, note }; else { lean = null; note = 'The AI could not find a direction in it, so these follow the studio’s rules. A picture of the part you like works best.'; }
      } else if (r && r.ok) { answer = r.designs; note = viaNote(r) || ''; } else note = ((r && r.message) || 'The AI could not answer.') + ' These three follow the studio’s own rules, not your idea.';
    }
  }
  const got = takeDesigns(D, S, M, answer, { seen: SEEN, mix: mixOf(lean) });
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
    if (S.url.trim() && !linkOk(S.url)) { say('That link does not look right. It should start with https://'); return; }
    const kind = S.kind, isStyle = kind === 'style', isVideo = kind === 'video', M = isStyle || isVideo ? null : matter(D, fromOf(S.from)), page = isStyle ? stylePageOf(D, S.page) : null;
    if (isStyle && !page) { say('Make a page first, then a style can be shown on it.'); return; }
    let got = await three(M, say, ctl.signal); if (!got) { say('Stopped. Nothing was made.'); return; }
    if (!got.list.length) { say('No new design came out this time. Try other words or another kind' + (dislikes(D).length ? ', or allow some of what you turned down (What you don’t like, below).' : '.')); return; }
    say(got.note);
    const items = () => got.list.map((d) => ({ label: d.name, sub: d.say }));
    let more = false;
    const again = async () => {
      if (more) return; more = true; const slow = wantsAi(S) && !(isMix(kind) && LEAN && LEAN.key === leanKey()); if (slow) toast('Drawing three more… up to a minute.');
      try { const n = await three(M, say, stopper().signal); if (n && n.list.length && PICK) { got = n; say(n.note); if (slow && n.note) toast(n.note); PICK.update({ list: items() }); } } finally { more = false; }
    };
    if (PICK) PICK.close();
    if (isVideo && !(await socialReady())) return;
    PICK = openDesignPicker({
      ...(isVideo ? videoPaint((i) => got.list[i] || got.list[0]) : {}),
      head: 'Da Vinci', title: isStyle ? 'Three new page styles on ' + nameOf(page) : 'Three new ' + MANY[kind] + (kind === 'section' ? ': ' + jobLabel(S.job).toLowerCase() : ''), note: got.note || (isVideo ? 'The first slides, with your own words and pictures. Use makes the whole video, and every part stays open to change.' : '') || 'Your own words, pictures and colours. Look at the phone and the Arabic too.',
      noNow: !isStyle, langs: true, tall: true, list: items(), moreLabel: 'Three more', useLabel: isVideo ? 'Make this video' : isStyle ? 'Use on this page' : kind === 'page' ? 'Make this page' : 'Use this design',
      levels: { list: DV_LEVELS, value: S.level, say: 'How far to go', on: (v) => { S.level = dvLevel(v); remember(); draw(); again(); } },
      scene: (i) => { const d = got.list[i] || got.list[0]; return i < 0 ? { cfg: Store.draft, page: page ? page.id : '', modal: '' } : d.mix ? surpriseScene(Store.draft, d.mix) : { cfg: previewCopy(Store.draft, d, { M, page }), page: PREVIEW_PAGE, modal: '' }; },
      onMore: again,
      rate: rating((i) => { const d = got.list[i]; return d ? { of: d, kind: kindOf(d), name: d.name, say: d.say, by: d.by, parts: partsOf(d), keep: d.video ? { video: d.video } : d.style ? { style: d.style } : d.spec ? { spec: d.spec } : { mix: d.mix } } : null; }, draw),
      onClose: () => { PICK = null; },
      onUse: (i) => { PICK = null; use(got.list[i], { M, page: pagesOf(D).find((p) => p.id === S.page) }); },
    });
  } finally { busy = null; if (go) go.disabled = false; if (stop) stop.hidden = true; }
}

/* ---------- a video ---------- */
const socialReady = async () => { try { await loadSocial(); return true; } catch { toast('The social plan could not be loaded. Try again.'); return false; } };
const videoFrom = () => fromOf(S.from || '').category || '';
/** The picker's previews for videos: portrait or wide, English or Arabic. */
const videoPaint = (of) => ({ widths: ['Wide', 'Portrait'], paint: (i, { lang, device }) => videoStage(Store.draft, videoFromLook(Store.draft, of(i).video, { category: videoFrom(), lang }), { size: device === 'phone' ? 'vertical' : 'landscape', lang }) });
/** Makes the video: the look joins the list, and the whole video opens in Video templates. */
function useVideo(d) {
  const D = Store.draft, e = (d.video.id && videoLook(D, d.video.id)) || keepLiked(D, { name: d.name, say: d.say, by: d.by, video: d.video }, uid), langs = D.site && D.site.languages;
  touch(); const p = videoFromLook(D, { ...d.video, id: e.id }, { category: videoFrom(), lang: langs === 'ar' ? 'ar' : 'en', keepId: true });
  openVt(addVt(p)); toast('Your video is ready to change. The look “' + e.name + '” is in your list.');
}

/** Puts a design on a page: an opening or a carousel at the top, anything else at the end, a style on the whole page; a page is a new page. */
function use(d, { M, page }) {
  if (d.video) { useVideo(d); return; }
  const D = Store.draft, trial = S.page === TRY; if (trial && !(d.mix && d.mix.kind === 'page') && !d.style) page = testPage(D);
  const whole = d.mix && d.mix.kind === 'page'; if (!page && !whole) { toast('Choose a page first.'); return; }
  Admin.sel = Admin.sel || {}; if (page) Admin.sel.pages = page.id;
  if (whole || (d.mix && d.mix.kind === 'flow')) {
    const r = useSurprise(D, d.mix, { pageId: page ? page.id : S.page }, uid); if (!r.ok) { toast(r.msg); return; }
    touch(); if (trial && !whole) { openTest(r.section); return; }
    Admin.sel[r.panel] = r.sel; if (r.section) Admin.openSec = r.section; openPanel(r.panel); toast(r.msg + ' Undo takes it back.'); return;
  }
  if (d.style) {
    const e = keepStyle(D, d, uid); wearStyle(page, e); touch({ theme: true }); openPanel('pages');
    toast('“' + nameOf(page) + '” now wears “' + e.name + '”, and the style is in your templates. Undo takes it back.'); return;
  }
  const top = d.mix ? d.mix.kind === 'carousel' || S.job === 'open' : d.spec.job === 'open'; let s;
  if (d.mix) { s = JSON.parse(JSON.stringify(d.mix.section)); D.flows = D.flows || []; D.flows.push(...JSON.parse(JSON.stringify(d.mix.flows || []))); } else s = pour(D, d.spec, M, { uid, name: d.name });
  page.sections = page.sections || []; insertAt(page.sections, top || trial ? 0 : page.sections.length, s);
  touch(); if (trial) { openTest(s.id); return; } Admin.openSec = s.id; openPanel('pages');
  toast('Added to “' + nameOf(page) + '”, ' + (top ? 'at the top' : 'at the end') + '. Drag it where you want it. Undo takes it back.');
}

/* ---------- the library ---------- */
function keptCard(kind, draw) {
  const D = Store.draft, isStyle = kind === 'style', list = { section: () => [...myDesigns(D), ...myMixes(D)], style: () => myStyles(D), page: () => myPages(D), popup: () => myPopups(D), home: () => myHomes(D), video: () => ownVideoLooks(D) }[kind]();
  const title = { section: 'Your section designs', style: 'Your page styles', page: 'Whole pages you liked', popup: 'Pop-up looks you liked', home: 'Website home pages you liked', video: 'Video looks you liked' }[kind];
  if (!list.length) return kind === 'section' || isStyle ? card(title, h('p', { class: 'hint', style: 'margin:0', text: 'Press the thumbs up under a design to keep it. ' + (isStyle ? 'Page styles show here, and under Page theme on every page.' : 'Sections, carousels and flows show here, and in ＋ Add section under Made by Da Vinci, filled with the words and pictures of the page’s own service.') })) : null;
  const hint = { page: 'Look and use… makes a new page like it, with the words and pictures chosen at the top of this tab.', popup: 'They join the looks Da Vinci offers for your pop-ups.', home: 'Make a whole website → Show the ones you liked.', video: 'They are in the list of video looks in Video templates, Video maker and Make a post.' }[kind];
  const pic = (e) => (isStyle ? styleDrawing(e.style, D.theme) : e.spec ? specDrawing(e.spec, D.theme) : e.mix ? previewHtml('section', e.mix.kind === 'flow' ? 'flowStrip' : (e.mix.section || e.mix.page.sections[0]).type) : '');
  const what = (e) => (e.mine ? lookSay(e) + '. ' : e.spec ? jobLabel(e.spec.job) + '. ' : e.mix ? { section: 'A section. ', carousel: 'A carousel. ', flow: 'A flow. ', page: '' }[e.mix.kind] || '' : '');
  const tile = (e) => {
    const name = h('input', { type: 'text', value: e.name, maxlength: 60, 'aria-label': 'Name' });
    name.addEventListener('change', () => { if (renameLiked(D, e.id, name.value)) { touch(); toast('Renamed.'); } else name.value = e.name; });
    return h('article', { class: 'dvn-t' }, pic(e) ? h('span', { class: 'dvn-draw' + (e.mix ? ' is-mix' : ''), html: pic(e) }) : null, name,
      h('small', { class: 'hint', text: what(e) + (e.say && !e.mine ? e.say.replace(/[.\s]*$/, '. ') : '') + (BY[e.by] || '') + '.' }),
      h('div', { class: 'row' }, e.look || e.home ? null : h('button', { type: 'button', class: 'btn sm primary', text: 'Look and use…', onclick: () => look(e) }),
        h('button', { type: 'button', class: 'btn sm ghost', text: 'Delete', onclick: () => askConfirm({ msg: 'Delete “' + e.name + '” from your templates? Pages that already use it stay as they are.', yes: () => { removeLiked(D, e.id); touch(); draw(); toast('Deleted. Undo brings it back.'); } }) })));
  };
  const c = card(title, hint ? h('p', { class: 'hint', style: 'margin:0', text: hint }) : null, h('div', { class: 'dvn-grid' }, ...list.map(tile))); c.classList.add('dvn-kept-' + kind); return c;
}
/** One kept design in the picker, on the page and with the words chosen above. */
function look(e) {
  if (e.mine) { socialReady().then((ok) => { if (!ok) return; const d = { name: e.name, say: lookSay(e), video: e };
    PICK = openDesignPicker({ head: 'Da Vinci', title: e.name, note: 'Shown with the service chosen at the top of this tab.', noNow: true, langs: true, tall: true, list: [{ label: e.name, sub: lookSay(e) }], useLabel: 'Make this video', ...videoPaint(() => d), onClose: () => { PICK = null; }, onUse: () => { PICK = null; useVideo(d); } }); }); return; }
  if (e.mix) {
    const from = fromOf(S.from || ''), m = pourMix(e, from.category ? matter(Store.draft, from) : null, { uid, types: SECTION_TYPES }), whole = m.kind === 'page', page = pagesOf(Store.draft).find((p) => p.id === S.page);
    PICK = openDesignPicker({ head: 'Da Vinci', title: e.name + (page && !whole ? ' · for ' + nameOf(page) : ''), note: from.category ? 'Shown with the words and pictures chosen at the top of this tab.' : 'Shown with the words it was liked with. Choose a category at the top of this tab to fill it from a service.', noNow: true, langs: true, tall: true, list: [{ label: e.name, sub: e.say || '' }], useLabel: whole ? 'Make this page' : 'Use this design',
      scene: () => surpriseScene(Store.draft, m), onClose: () => { PICK = null; }, onUse: () => { PICK = null; use({ mix: m }, { M: null, page }); } });
    return;
  }
  const D = Store.draft, page = pagesOf(D).find((p) => p.id === S.page) || stylePageOf(D, ''); let M = null;
  SEEN.add(e.style ? styleSig(e.style) : specSig(e.spec));
  if (e.spec) { M = matter(D, fromOf(S.from || '')); if (!jobsFor(M).includes(e.spec.job)) M = matter(D, {}); }
  PICK = openDesignPicker({ head: 'Da Vinci', title: e.name + (page ? ' · for ' + nameOf(page) : ''), note: 'Shown with the words and the page chosen at the top of this tab.', noNow: !e.style, langs: true, tall: true, list: [{ label: e.name, sub: e.say || '' }], useLabel: e.style ? 'Use on this page' : 'Use this design',
    scene: (i) => (i < 0 ? { cfg: Store.draft, page: page.id, modal: '' } : { cfg: previewCopy(Store.draft, e, { M, page }), page: PREVIEW_PAGE, modal: '' }), onClose: () => { PICK = null; }, onUse: () => { PICK = null; use(e, { M, page }); } });
}
