/* ================= SITE: PAPER SIZES GUIDE (section "paperSizes", papersizes.js) =================
   A to-scale drawing of the sizes (nested from one corner, or side by side). Tapping a size, in the drawing or in the
   chip row, shows its measurements (centimetres first), the sizes it is half of / double of, what it is good for and
   a button that hands the size to the project brief form (on this page, or the page the button opens).
   sec.look '3d': the sheet itself at its true size, with outlines of the others, beside a pen or a person (printstage.js);
   sec.own adds a size the visitor sets. Browsers that can't draw it get the flat drawing. */
import './papersizes.css';
import { gsap } from 'gsap';
import { h, ui, esc, plain, eyebrowEl, emphasize, richText, ARROW_SVG, reduce, LANG } from './core';
import { waIcon } from './waicon';
import { shownSizes, unitsFor, sizeText, relations, layoutSizes, startIndex, briefNote } from './papersizes';
import { canPrint3d, printStage } from './printstage';
import { sizeSliders } from './printsize';
import { RANGE } from './printvisual';
import { askTarget, askAbout } from './asksite';

const P = (v) => plain(v == null ? '' : v);
const NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs = {}) => { const el = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => v != null && el.setAttribute(k, String(v))); return el; };
const UNIT_WORD = { cm: 'cm', mm: 'mm', in: 'in' };
const W = 600, H = 420;

const FAR = 62; // cm: longer than this hangs on a wall beside a person, shorter lies beside a pen

export function paperSizesSection(cfg, sec) {
  const list = shownSizes(sec);
  const { main, also } = unitsFor(sec);
  const rtl = LANG.cur === 'ar';
  const st = { open: startIndex(sec, list), orient: sec.orient === 'landscape' ? 'landscape' : 'portrait', own: false };
  let stage3 = sec.look === '3d' && list.length && canPrint3d() ? printStage(cfg, { tryLogo: !!sec.tryLogo, unit: main, label: P(sec.title) || ui('Paper sizes') }) : null;
  const mine = { w: list.some((s) => s.h > FAR) ? 300 : 21, h: list.some((s) => s.h > FAR) ? 150 : 21 };
  const way = (s) => { if (s && s.way) st.orient = s.way === 'landscape' ? 'landscape' : 'portrait'; }; way(list[st.open]);
  const view = sec.view === 'row' ? 'row' : 'nested';
  const stage = h('div', { class: 'ps-stage', 'data-view': view });
  const chips = h('div', { class: 'ps-chips', role: 'group', 'aria-label': P(sec.title) || ui('Paper sizes') });
  const panel = h('div', { class: 'ps-panel', 'aria-live': 'polite' });
  const unitWord = (u) => ui(UNIT_WORD[u] || u);

  const pick = (i) => { st.open = i; st.own = false; way(list[i]); drawStage(); drawChips(); drawPanel(true); };
  const drawStage = () => {
    if (stage3) {
      const turned = (s, o) => (o === 'landscape' ? { w: s.h, h: s.w } : { w: s.w, h: s.h }), s = st.own ? mine : turned(list[st.open], st.orient), wall = Math.max(s.w, s.h) > FAR;
      stage3.show({ kind: wall ? 'sign' : 'card', w: s.w, h: s.h, paper: 'matte', finish: [], sides: 's1', shape: '', supply: '' }, 'size', { friend: sec.scale === false ? 'none' : undefined, ghosts: sec.outlines === false ? [] : list.map((x) => turned(x, x.way || st.orient)) });
      if (!stage3.el.parentNode) stage.append(stage3.el); return;
    }
    stage.textContent = '';
    if (!list.length) return;
    const { rects } = layoutSizes(list, { view, orient: st.orient, W, H, rtl });
    // the box fits the drawing (no empty band beside a tall A0), kept to the reading side
    const x0 = Math.min(...rects.map((r) => r.x)), x1 = Math.max(...rects.map((r) => r.x + r.w)), y0 = Math.min(...rects.map((r) => r.y));
    const svg = svgEl('svg', { viewBox: (x0 - 2) + ' ' + (y0 - 2) + ' ' + (x1 - x0 + 4) + ' ' + (H - y0 + 4), preserveAspectRatio: (rtl ? 'xMaxYMax' : 'xMinYMax') + ' meet', direction: 'ltr', class: 'ps-svg', role: 'img', 'aria-label': list.map((s) => P(s.name)).join(', ') });
    rects.forEach((r) => {
      const on = r.i === st.open;
      const g = svgEl('g', { class: 'ps-r' + (on ? ' on' : ''), tabindex: '0', role: 'button', 'aria-pressed': String(on), 'aria-label': r.name + ' ' + sizeText(list[r.i], main, st.orient) + ' ' + unitWord(main) });
      g.append(svgEl('rect', { x: r.x, y: r.y, width: r.w, height: r.h, rx: 2 }));
      const fs = Math.max(9, Math.min(26, Math.min(r.w, r.h) * 0.22));
      if (r.w > 18 && r.h > 14) {
        const t = svgEl('text', { x: rtl ? r.x + 6 : r.x + r.w - 6, y: r.y + fs + 4, 'text-anchor': rtl ? 'start' : 'end', direction: 'ltr', 'font-size': fs.toFixed(1) });
        t.textContent = r.name; g.append(t);
      }
      g.addEventListener('click', () => pick(r.i));
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(r.i); } });
      svg.append(g);
    });
    stage.append(svg);
  };
  const drawChips = () => {
    chips.textContent = '';
    list.forEach((s, i) => chips.append(h('button', { type: 'button', class: 'bf-chip sm' + (!st.own && st.open === i ? ' on' : ''), 'aria-pressed': String(!st.own && st.open === i), onclick: () => pick(i) }, P(s.name))));
    if (stage3 && sec.own) chips.append(h('button', { type: 'button', class: 'bf-chip sm' + (st.own ? ' on' : ''), 'aria-pressed': String(st.own), onclick: () => { st.own = true; drawStage(); drawChips(); drawPanel(true); } }, P(sec.ownText) || ui('Your own size')));
    if (sec.orientSwitch !== false && !st.own) {
      const sw = h('span', { class: 'ps-orient', role: 'group', 'aria-label': ui('Portrait') + ' / ' + ui('Landscape') });
      [['portrait', ui('Portrait')], ['landscape', ui('Landscape')]].forEach(([v, l]) => sw.append(h('button', { type: 'button', class: 'bf-chip sm' + (st.orient === v ? ' on' : ''), 'aria-pressed': String(st.orient === v),
        onclick: () => { st.orient = v; drawStage(); drawChips(); drawPanel(false); } }, h('i', { class: 'ps-o ps-o-' + v, 'aria-hidden': 'true' }), l)));
      chips.append(sw);
    }
  };
  const drawPanel = (anim) => {
    panel.textContent = ''; const s = st.own ? { name: P(sec.ownText) || ui('Your own size'), w: mine.w, h: mine.h } : list[st.open]; if (!s) return;
    const orient = st.own ? 'portrait' : st.orient, lying = st.own ? mine.w > mine.h : orient === 'landscape', words = h('b', { text: sizeText(s, main, orient) });
    const rel = st.own ? { halfOf: '', doubleOf: '' } : relations(s, list);
    const relLine = [rel.halfOf ? ui('Half of') + ' ' + rel.halfOf : '', rel.doubleOf ? ui('Double') + ' ' + rel.doubleOf : ''].filter(Boolean).join(' · ');
    const uses = (s.uses || []).map(P).filter(Boolean);
    const go = askTarget(sec.action, sec.briefHere !== false);
    panel.append(
      h('div', { class: 'ps-name', text: P(s.name) }),
      h('div', { class: 'ps-info' },
        h('p', { class: 'ps-main' }, words, ' ', h('span', { text: unitWord(main) })),
        also.length ? h('p', { class: 'ps-also', text: also.map((u) => sizeText(s, u, orient) + ' ' + unitWord(u)).join(' · ') }) : null,
        relLine && sec.relations !== false ? h('p', { class: 'ps-rel', text: relLine }) : null,
        st.own ? sizeSliders(mine.w > 100 || list.some((x) => x.h > FAR) ? RANGE.sign : RANGE.sticker, mine, () => { Object.assign(s, mine); words.textContent = sizeText(s, main, orient); drawStage(); }) : null,
        P(s.text) ? richText('p', { class: 'lede' }, P(s.text)) : null,
        uses.length ? h('p', { class: 'ps-good' }, h('b', { text: (P(sec.goodLabel) || ui('Good for')) + ': ' }), uses.join(', ')) : null,
        go ? h('button', { type: 'button', class: 'more', html: (go === 'action' ? waIcon(cfg, sec.action) : '') + esc(P(sec.buttonText) || ui('Ask about printing this size')) + ARROW_SVG, onclick: () => {
          const note = briefNote(s, main, orient, { size: P(sec.itemWord) || ui('Print size'), unit: unitWord(main), orient: (st.own ? mine.w > mine.h : lying) ? ui('Landscape') : ui('Portrait') });
          askAbout(cfg, { action: sec.action, briefHere: sec.briefHere !== false, note, services: sec.services });
        } }) : null));
    if (anim && !reduce) gsap.fromTo(panel.children, { y: 10, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.4, stagger: 0.05, ease: 'power3.out' });
  };

  if (stage3) stage3.onFail = () => { stage3 = null; st.own = false; stage.dataset.view = view; drawStage(); drawChips(); drawPanel(false); };
  if (stage3) stage.dataset.view = '3d';
  drawStage(); drawChips(); drawPanel(false);
  const head = h('div', { class: 'txt ps-head', 'data-rv': '' }), eb = eyebrowEl('', sec.eyebrow); if (eb) head.append(eb);
  if (P(sec.title)) head.append(h('h2', { class: 'h2', html: emphasize(esc(P(sec.title))) }));
  if (P(sec.text)) head.append(richText('p', { class: 'lede' }, P(sec.text)));
  const body = h('div', { class: 'ps-body' }, stage, h('div', { class: 'ps-side' }, chips, panel));
  const w = h('div', { class: 'wrap ps-wrap' }, head, list.length ? body : h('p', { class: 'lede', text: ui('Ideas are on the way.') }));
  if (P(sec.note)) w.append(h('p', { class: 'ps-note', text: P(sec.note) }));
  return h('section', { class: 'sec papersizes-sec' }, w);
}
