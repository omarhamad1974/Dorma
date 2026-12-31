/* ================= STUDIO › THE SEVEN MAIN TEMPLATES =================
   At the top of ＋ New page: a picture for each. Pick one, choose the service it is about, and see it complete in three looks
   (the site's own first) with your words and pictures, before anything is made. Then it asks for the name. Rules:
   maintemplates.js. The pictures: public/templates/pages/<id>.webp. */
import { KIT_TEMPLATES } from './openings';
import { h, plain, uid } from './core';
import { Store } from './store';
import { Admin, categorySelect, openPanel, previewDraft, toast, touch } from './admin';
import { SECTION_BLANK } from './data';
import { sectionFromTemplate } from './blocks';
import { askConfirm } from './confirmdlg';
import { askName } from './askname';
import { addressFrom } from './names';
import { openDesignPicker } from './designpicker';
import { SCENE_PAGE } from './designscene';
import { MAIN_TEMPLATES, buildMain, leftToWrite, lookName, looksFor, mainById, titleFor } from './maintemplates';
import './maintemplates.css';

const H = { uid: () => uid('s'), make: (tid) => sectionFromTemplate(tid), hero: () => ({ id: uid('s'), type: 'hero', ...SECTION_BLANK.hero() }) };
const services = () => (Store.draft.categories || []).some((c) => c && c.kind === 'service');

/** The seven tiles. close() shuts the window they are in. */
export function mainTiles(close) {
  const tiles = (list) => h('div', { class: 'mt-tiles' }, ...list.map((t) => h('button', { type: 'button', class: 'mt-tile', onclick: () => { close(); openMain(t.id); } },
    h('img', { src: import.meta.env.BASE_URL + 'templates/pages/' + t.id + '.webp', alt: '', loading: 'lazy', width: 320, height: 512 }), h('b', { text: t.label }), h('small', { text: t.say }))));
  return h('div', {}, tiles(MAIN_TEMPLATES), h('details', { class: 'mt-more' }, h('summary', { text: 'Pages with a striking opening: open board, giant words, tunnel, glass' }), tiles(KIT_TEMPLATES)));
}

/** One template: its service, then the looks. done(part) = what to do with a pop-up made from somewhere else. */
export function openMain(id, done = null) {
  const t = mainById(id); if (!t) return; let cat = '';
  if (t.needs === 'no' || !services()) { look(t, '', done); return; }
  const sel = categorySelect('', (v) => { cat = v; }, { services: true, allLabel: t.needs === 'service' ? 'Choose the service…' : 'The whole company' }); sel.setAttribute('aria-label', 'Service');
  askConfirm({ title: t.label, titleAr: 'اختر الخدمة', msg: t.needs === 'service' ? 'Which service is it about? Its words and pictures fill the ' + (t.kind === 'popup' ? 'pop-up.' : 'page.') : 'Is it about one service? Its words and pictures fill the page. You can also leave it for the whole company.', yesLabel: 'Show me', noLabel: 'Cancel', extra: h('div', { class: 'mt-pick' }, sel),
    yes: () => { if (t.needs === 'service' && !cat) { toast('Choose a service first.'); return false; } setTimeout(() => look(t, cat, done), 0); return true; } });
}
function look(t, cat, done) {
  const D = Store.draft, c = (D.categories || []).find((x) => x && x.id === cat), name = t.needs === 'service' && c ? plain(c.label) : t.name, popup = t.kind === 'popup';
  let round = 0, looks = popup ? [''] : looksFor(D, 0), made = new Map();
  /* pages about the whole company take their pictures from the first company of the tree */
  const pics = !cat && (t.needs === 'any' ? ((D.categories || []).find((x) => x && x.kind === 'service' && !x.off) || {}).id || '' : '') || '';
  const make = (cfg, lk, title, address) => buildMain(cfg, t.id, { look: lk, cat, pics, title, address }, H);
  const scene = (i) => { const k = looks[i]; if (!made.has(k)) { const cfg = JSON.parse(JSON.stringify(D)); make(cfg, k, titleFor(D, t.id, cat, name), popup ? 'md-preview' : SCENE_PAGE); made.set(k, { cfg, page: popup ? D.site.homePage : SCENE_PAGE, modal: popup ? 'md-preview' : '' }); } return made.get(k); };
  const list = () => looks.map((k, i) => ({ label: popup ? t.label : lookName(k), sub: !i && !popup ? 'The look of your home page' : '' }));
  const pick = openDesignPicker({ head: t.label, title: c ? plain(c.label) : popup ? '' : 'The whole company', note: 'Your own words and pictures. Nothing is made until you choose. The look can be changed later.', noNow: true, tall: !popup, langs: true, useLabel: popup ? 'Make this pop-up' : 'Make this page', moreLabel: 'Other looks',
    list: list(), scene, onMore: popup ? undefined : () => { round++; looks = looksFor(D, round); pick.update({ list: list() }); },
    onUse: (i) => { const lk = looks[i]; askName({ what: popup ? 'pop-up' : 'page', suggest: name, taken: (popup ? D.modals.map((m) => m.name) : D.pages.map((p) => p.title)), note: popup ? '' : 'It shows in the menu, in the web address and in every list.', yes: (n) => put(lk, n) }); } });
  const put = (lk, called) => {
    if (Admin.hist) Admin.hist.commit();
    const title = titleFor(D, t.id, cat, called), base = addressFrom(title, []) || t.id, taken = popup ? D.modals.map((m) => m.id) : D.pages.map((p) => p.id);
    let address = popup ? 'md-' + base : addressFrom(title, taken) || base, n = 2; while (taken.includes(address)) address = (popup ? 'md-' : '') + base + '-' + n++;
    const part = make(D, lk, title, address); if (!part) return;
    let linked = false; if (t.id === 'service' && c && !D.pages.some((p) => p.id === c.page)) { c.page = part.id; linked = true; } // the service had no page yet: its cards open this one
    touch({ theme: true }); if (done) { done(part); return; }
    const left = leftToWrite(part); Admin.sel[popup ? 'modals' : 'pages'] = part.id; openPanel(popup ? 'modals' : 'pages');
    toast('“' + called + '” made' + (popup ? '. Open it from any button.' : linked ? '. The service’s cards open it now.' : ', not in the menu yet.') + (left ? ' ' + left + ' places in [brackets] are for you to write.' : ''));
    if (!popup) try { previewDraft({ page: part.id }); } catch { /* the preview is a bonus */ }
  };
}
