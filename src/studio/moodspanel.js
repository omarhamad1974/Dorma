/* Design → Whole look → Styles (ready-made looks): one press changes colours, fonts, shapes and motion together (moods.js), with Undo.
   Each tile shows the mood's colours in a small sample written in its own title font, and what it changes in words. */
import { oneRow } from './shortphone';
import { h, applyTheme, loadFonts } from './core';
import { Store } from './store';
import { touch, toast, openPanel } from './admin';
import { MOODS, applyMood, restoreMood, moodLines, moodInUse } from './moods';
import { PALETTE, colourWords } from './palettes';
import { copyWith, tryTile } from './trypanel';

let UNDO = null; // { snap, name }
const redraw = () => { const y = scrollY; openPanel('style'); requestAnimationFrame(() => scrollTo(0, y)); };

function sample(m) {
  const p = PALETTE[m.palette]; if (!p) return null; const d = p.dark;
  const r = m.radius ? Math.min(m.radius * 2, 100) + 'px' : '0';
  const btn = { solid: `background:${d.pop};color:${d.page};border:1px solid ${d.pop}`, outline: `border:1.5px solid ${d.pop};color:${d.text}`, glass: `background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.2);color:${d.text}`,
    lifted: `background:${d.panel};color:${d.text};box-shadow:0 8px 16px -8px #000`, print: `background:${d.pop};color:${d.page};box-shadow:3px 3px 0 ${d.text}` }[m.deco.btnLook] || `border:1px solid ${d.pop};color:${d.text}`;
  return h('div', { class: 'md-sample', style: `background:${d.page};color:${d.text}`, role: 'img', 'aria-label': m.name + ' sample: ' + colourWords(d.page) + ' page, ' + colourWords(d.pop) + ' pop colour' },
    h('b', { class: 'md-name', style: `font-family:"${m.fonts.display}",sans-serif;color:${d.title}`, text: 'Aa' }),
    h('span', { style: `font-family:"${m.fonts.body}",sans-serif;border-radius:${m.deco.btnLook === 'print' ? 0 : r};${btn}`, text: 'Button' }),
    h('span', { style: `font-family:"${m.fonts.arabic}",sans-serif;color:${d.text}`, text: 'عربي' }),
    h('i', { style: `margin-inline-start:auto;width:14px;height:14px;border-radius:50%;background:${d.pop}`, 'aria-hidden': 'true' }));
}

function use(m) {
  const D = Store.draft, snap = applyMood(D, m); if (!snap) return;
  UNDO = { snap, name: m.name };
  applyTheme(D); touch({ theme: true });
  toast('"' + m.name + '" is on the draft: colours, fonts, shapes and motion. Undo is at the top of Styles.'); redraw();
}
function undo() {
  if (!UNDO) return; restoreMood(Store.draft, UNDO.snap); UNDO = null;
  applyTheme(Store.draft); touch({ theme: true }); toast('Your look is back.'); redraw();
}

/** The ready-made looks (moods) with their Undo bar, shown first in Design → Whole look → Styles. */
export function moodsParts() {
  const D = Store.draft, now = moodInUse(D);
  loadFonts(MOODS.flatMap(m => [m.fonts.display, m.fonts.body, m.fonts.arabic]));
  const grid = h('div', { class: 'md-grid' }, ...MOODS.map(m => {
    const on = now === m.id;
    const el = h('article', { class: 'md-tile' + (on ? ' on' : '') });
    const go = tryTile(el, { id: m.id, label: m.name, family: 'look', now: on, copy: () => copyWith(c => applyMood(c, m)), use: () => use(m) });
    el.append(...[
      h('div', { class: 'pq-top' }, h('strong', { text: m.name }), on ? h('span', { class: 'pq-b on', text: 'In use' }) : null),
      sample(m),
      h('p', { class: 'pq-note', text: m.words }),
      h('dl', { class: 'md-lines' }, ...moodLines(m).flatMap(([k, v]) => [h('dt', { text: k }), h('dd', { text: v })])),
      h('div', { class: 'pq-actions' }, h('button', { class: 'btn sm' + (on ? '' : ' primary'), type: 'button', text: on ? 'In use' : 'Use this style', onclick: () => use(m) }),
        h('button', { class: 'btn sm', type: 'button', text: 'Try it', title: 'See it on your site first. Nothing changes until you press Use this.', onclick: go }))].filter(Boolean));
    return el;
  }));
  const undoBar = UNDO ? h('div', { class: 'pq-undo', role: 'status' }, h('span', { text: '"' + UNDO.name + '" is in place.' }),
    h('button', { class: 'btn sm primary', type: 'button', text: 'Undo: bring my look back', onclick: undo })) : null;
  return [undoBar, oneRow(grid, 'moods')];
}
