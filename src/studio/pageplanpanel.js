/* ================= STUDIO › PLAN A PAGE WITH ME =================
   A short window, one question at a time: what the page is, which service or category, what visitors should do,
   what you have ready, how long and which look. Then the suggested sections (tick, move, swap the design) and
   "Make the page". Rules in pageplan.js; sections come from the ready templates (blocks.js). Undo takes it back. */
import { h, plain } from './core';
import { Store } from './store';
import { Admin, toast, touch, openPanel, categorySelect, previewDraft } from './admin';
import { sectionFromTemplate, templateById } from './blocks';
import { PAGE_THEMES, applyPageTheme } from './pagethemes';
import { myStyles, wearStyle } from './davincistyle';
import { PAGE_KINDS, PAGE_GOALS, PAGE_LENGTHS, HAVE_KEYS, haveFor, haveTicks, suggestSections, moveRow, swapDesign, buildPlannedPage } from './pageplan';
import { askName } from './askname';
import { titleWith } from './names';
import { followPage } from './followservice';
import './pageplan.css';

const STEPS = ['What is this page?', 'Which service or category?', 'What should visitors do?', 'What do you have ready?', 'How long, and which look?', 'Suggested sections'];
const tname = (tid) => { const t = templateById(tid); return t ? t.label : tid; };

export function openPagePlan() {
  const D = Store.draft;
  const st = { step: 0, kind: 'service', cat: '', goal: 'price', have: {}, counts: {}, length: 'medium', theme: '', rows: null };
  const recount = () => { st.counts = haveFor(D, st.cat); st.have = haveTicks(st.counts); st.rows = null; };
  recount();
  const back = document.activeElement;
  const body = h('div', { class: 'pp-body' });
  const dots = h('div', { class: 'pp-dots', 'aria-hidden': 'true' });
  const title = h('b', { id: 'pp-t' });
  const prev = h('button', { type: 'button', class: 'btn', text: 'Back' });
  const next = h('button', { type: 'button', class: 'btn primary', text: 'Next' });
  const cancel = h('button', { type: 'button', class: 'btn', text: 'Cancel' });
  const box = h('div', { class: 'cdlg pp-dlg', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'pp-t' },
    h('div', { class: 'cdlg-head' }, h('span', { class: 'cdlg-ic', 'aria-hidden': 'true', text: '✦' }), h('div', { class: 'cdlg-t' }, h('span', { class: 'pp-kicker', text: 'Plan a page with me' }), title)),
    dots, body, h('div', { class: 'cdlg-b pp-b' }, cancel, h('span', { class: 'pp-gap' }), prev, next));
  const scrim = h('div', { class: 'cdlg-scrim pp-scrim' }, box);
  const close = () => { scrim.remove(); document.removeEventListener('keydown', onKey, true); if (back && back.isConnected && back.focus) try { back.focus({ preventScroll: true }); } catch (e) { /* gone */ } };
  const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
  cancel.onclick = close;
  scrim.addEventListener('click', (e) => { if (e.target === scrim) close(); });

  const tiles = (list, val, set) => h('div', { class: 'pp-tiles', role: 'radiogroup' }, ...list.map((x) => h('button', {
    type: 'button', class: 'pp-tile' + (x.id === val ? ' on' : ''), role: 'radio', 'aria-checked': String(x.id === val),
    onclick: () => { set(x.id); draw(); } }, h('b', { text: x.label }), h('small', { text: x.say }))));

  const steps = [
    () => tiles(PAGE_KINDS, st.kind, (v) => { st.kind = v; st.rows = null; }),
    () => {
      const s = categorySelect(st.cat, (v) => { st.cat = v; recount(); draw(); }, { allLabel: 'No category (the page starts empty of pictures)' });
      s.classList.add('pp-cat');
      const c = (D.categories || []).find((x) => x.id === st.cat);
      return h('div', {}, h('p', { class: 'hint', text: 'The page follows it: pictures fill themselves from there, and services under it can show as cards.' }), s,
        c ? h('p', { class: 'pp-note', text: 'The page will be called “' + plain(c.label) + '”. You can rename it afterwards.' }) : null);
    },
    () => tiles(PAGE_GOALS, st.goal, (v) => { st.goal = v; st.rows = null; }),
    () => h('div', {}, h('p', { class: 'hint', text: st.cat ? 'Counted from your draft for this category. Untick what you would rather leave out; nothing that needs something you don’t have is added.' : 'With no category, pictures and videos are not counted. Tick what you have.' }),
      h('div', { class: 'pp-have' }, ...HAVE_KEYS.map((k) => {
        const i = h('input', { type: 'checkbox', checked: !!st.have[k.id] || null });
        i.addEventListener('change', () => { st.have[k.id] = i.checked; st.rows = null; });
        const n = st.counts[k.id] || 0;
        return h('label', { class: 'toggle pp-hv' }, i, h('span', { text: k.label }), h('small', { class: 'pp-n', text: n ? String(n) : 'none yet' }));
      }))),
    () => {
      const th = h('select', { 'aria-label': 'Look of the page' }, h('option', { value: '', text: 'The site’s own style' }), ...PAGE_THEMES.map((t) => h('option', { value: t.id, text: t.label + ' · ' + t.say, selected: t.id === st.theme || null })), ...myStyles(D).map((t) => h('option', { value: 'dv:' + t.id, text: t.name + ' · made by Da Vinci', selected: 'dv:' + t.id === st.theme || null })));
      th.addEventListener('change', () => { st.theme = th.value; });
      return h('div', {}, tiles(PAGE_LENGTHS, st.length, (v) => { st.length = v; st.rows = null; }), h('label', { class: 'mk-f pp-th' }, h('span', { text: 'Look' }), th));
    },
    () => {
      if (!st.rows) st.rows = suggestSections({ kind: st.kind, goal: st.goal, have: st.have, length: st.length });
      const list = h('ol', { class: 'pp-list' });
      st.rows.forEach((r, i) => {
        const tick = h('input', { type: 'checkbox', checked: r.on || null, disabled: !r.can || null, 'aria-label': 'Use ' + tname(r.tid) });
        tick.addEventListener('change', () => { st.rows[i] = { ...r, on: tick.checked }; draw(); });
        const sw = r.alts.length && r.can ? h('select', { class: 'pp-sw', 'aria-label': 'Design' }, h('option', { value: r.tid, text: tname(r.tid) }), ...r.alts.map((a) => h('option', { value: a, text: tname(a) }))) : null;
        if (sw) sw.addEventListener('change', () => { st.rows = swapDesign(st.rows, i, sw.value); draw(); });
        const mv = (d) => h('button', { type: 'button', class: 'pp-mv', text: d < 0 ? '↑' : '↓', title: d < 0 ? 'Move up' : 'Move down', disabled: i === 0 || i + d <= 0 || i + d >= st.rows.length || null, onclick: () => { st.rows = moveRow(st.rows, i, d); draw(); } });
        list.append(h('li', { class: 'pp-row' + (r.on ? ' on' : '') + (r.can ? '' : ' cant') },
          h('label', { class: 'pp-rl' }, tick, h('span', {}, h('b', { text: tname(r.tid) }), h('small', { text: r.can ? r.why : r.missing }))),
          h('span', { class: 'pp-tools' }, sw, mv(-1), mv(1))));
      });
      const n = st.rows.filter((r) => r.on).length;
      return h('div', {}, h('p', { class: 'hint', text: n + ' sections ticked. Change the design of any of them, move them or untick them. Sample words and pictures are filled in for you to change.' }), list);
    },
  ];

  const make = () => {
    const c0 = (D.categories || []).find((x) => x.id === st.cat);
    askName({ what: 'page', suggest: c0 ? plain(c0.label) : '', taken: D.pages.map((p) => p.title), note: 'It shows in the menu and in the web address.', yes: build });
  };
  const build = (called) => {
    const c = (D.categories || []).find((x) => x.id === st.cat);
    const label0 = c && c.label ? (typeof c.label === 'object' ? { en: plain(c.label) || c.id, ar: c.label.ar || '' } : { en: String(c.label), ar: '' }) : null;
    const label = label0 && plain(label0) === called ? label0 : titleWith(null, called);
    const page = buildPlannedPage(D, { rows: st.rows, title: label, category: st.cat, kind: st.kind }, sectionFromTemplate);
    if (st.cat) followPage(D, page, st.cat, { only: page.sections });
    const mine = myStyles(D).find((t) => 'dv:' + t.id === st.theme); if (mine) wearStyle(page, mine); else if (st.theme) applyPageTheme(page, st.theme);
    close();
    Admin.sel.pages = page.id; touch(); openPanel('pages');
    try { previewDraft({ page: page.id }); } catch (e) { /* preview is optional */ }
    toast('Page “' + plain(page.title) + '” made with ' + page.sections.length + ' sections. It is not in the menu yet. Undo (top of the studio) takes it back.');
  };

  const draw = () => {
    title.textContent = STEPS[st.step];
    dots.textContent = ''; STEPS.forEach((_, i) => dots.append(h('span', { class: i === st.step ? 'on' : i < st.step ? 'done' : '' })));
    body.textContent = ''; body.append(steps[st.step]());
    prev.disabled = st.step === 0;
    const last = st.step === STEPS.length - 1;
    next.textContent = last ? 'Make the page' : 'Next';
    next.disabled = last && !(st.rows || []).some((r) => r.on);
  };
  prev.onclick = () => { if (st.step > 0) { st.step--; draw(); } };
  next.onclick = () => { if (st.step < STEPS.length - 1) { st.step++; draw(); } else make(); };

  (document.querySelector('.adm') || document.body).append(scrim);
  document.addEventListener('keydown', onKey, true);
  draw(); next.focus({ preventScroll: true });
  return close;
}
