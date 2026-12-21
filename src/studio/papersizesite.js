/* ================= SITE: PAPER SIZES GUIDE (section "paperSizes", papersizes.js) =================
   A to-scale drawing of the sizes (nested from one corner, or side by side). Tapping a size, in the drawing or in the
   chip row, shows its measurements (centimetres first), the sizes it is half of / double of, what it is good for and
   a button that hands the size to the project brief form (on this page, or the page the button opens). */
import './papersizes.css';
import { gsap } from 'gsap';
import { h, ui, esc, plain, eyebrowEl, emphasize, richText, ARROW_SVG, reduce, runAction, LANG } from './core';
import { shownSizes, unitsFor, sizeText, relations, layoutSizes, startIndex, briefNote } from './papersizes';
import { PICK_EVENT, PICK_KEY } from './brief';

const P = (v) => plain(v == null ? '' : v);
const NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs = {}) => { const el = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => v != null && el.setAttribute(k, String(v))); return el; };
const UNIT_WORD = { cm: 'cm', mm: 'mm', in: 'in' };
const W = 600, H = 420;

export function paperSizesSection(cfg, sec) {
  const list = shownSizes(sec);
  const { main, also } = unitsFor(sec);
  const rtl = LANG.cur === 'ar';
  const st = { open: startIndex(sec, list), orient: sec.orient === 'landscape' ? 'landscape' : 'portrait' };
  const view = sec.view === 'row' ? 'row' : 'nested';
  const stage = h('div', { class: 'ps-stage', 'data-view': view });
  const chips = h('div', { class: 'ps-chips', role: 'group', 'aria-label': P(sec.title) || ui('Paper sizes') });
  const panel = h('div', { class: 'ps-panel', 'aria-live': 'polite' });
  const unitWord = (u) => ui(UNIT_WORD[u] || u);

  const pick = (i) => { st.open = i; drawStage(); drawChips(); drawPanel(true); };
  const drawStage = () => {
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
    list.forEach((s, i) => chips.append(h('button', { type: 'button', class: 'bf-chip sm' + (st.open === i ? ' on' : ''), 'aria-pressed': String(st.open === i), onclick: () => pick(i) }, P(s.name))));
    if (sec.orientSwitch !== false) {
      const sw = h('span', { class: 'ps-orient', role: 'group', 'aria-label': ui('Portrait') + ' / ' + ui('Landscape') });
      [['portrait', ui('Portrait')], ['landscape', ui('Landscape')]].forEach(([v, l]) => sw.append(h('button', { type: 'button', class: 'bf-chip sm' + (st.orient === v ? ' on' : ''), 'aria-pressed': String(st.orient === v),
        onclick: () => { st.orient = v; drawStage(); drawChips(); drawPanel(false); } }, h('i', { class: 'ps-o ps-o-' + v, 'aria-hidden': 'true' }), l)));
      chips.append(sw);
    }
  };
  const target = () => {
    if (sec.briefHere !== false && document.querySelector('.brief-sec')) return 'here';
    return sec.action && sec.action.type && sec.action.type !== 'none' ? 'action' : '';
  };
  const drawPanel = (anim) => {
    panel.textContent = ''; const s = list[st.open]; if (!s) return;
    const rel = relations(s, list);
    const relLine = [rel.halfOf ? ui('Half of') + ' ' + rel.halfOf : '', rel.doubleOf ? ui('Double') + ' ' + rel.doubleOf : ''].filter(Boolean).join(' · ');
    const uses = (s.uses || []).map(P).filter(Boolean);
    const go = target();
    panel.append(
      h('div', { class: 'ps-name', text: P(s.name) }),
      h('div', { class: 'ps-info' },
        h('p', { class: 'ps-main' }, h('b', { text: sizeText(s, main, st.orient) }), ' ', h('span', { text: unitWord(main) })),
        also.length ? h('p', { class: 'ps-also', text: also.map((u) => sizeText(s, u, st.orient) + ' ' + unitWord(u)).join(' · ') }) : null,
        relLine && sec.relations !== false ? h('p', { class: 'ps-rel', text: relLine }) : null,
        P(s.text) ? richText('p', { class: 'lede' }, P(s.text)) : null,
        uses.length ? h('p', { class: 'ps-good' }, h('b', { text: (P(sec.goodLabel) || ui('Good for')) + ': ' }), uses.join(', ')) : null,
        go ? h('button', { type: 'button', class: 'more', html: esc(P(sec.buttonText) || ui('Ask about this size')) + ARROW_SVG, onclick: () => {
          const note = briefNote(s, main, st.orient, { size: ui('Paper size'), unit: unitWord(main), orient: st.orient === 'landscape' ? ui('Landscape') : ui('Portrait') });
          const pickData = { services: Array.isArray(sec.services) ? sec.services.slice() : [], notes: note };
          if (go === 'here') { dispatchEvent(new CustomEvent(PICK_EVENT, { detail: pickData })); const f = document.querySelector('.brief-sec'); if (f) f.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); return; }
          try { sessionStorage.setItem(PICK_KEY, JSON.stringify(pickData)); } catch { /* the form opens empty */ }
          runAction(cfg, sec.action);
        } }) : null));
    if (anim && !reduce) gsap.fromTo(panel.children, { y: 10, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.4, stagger: 0.05, ease: 'power3.out' });
  };

  drawStage(); drawChips(); drawPanel(false);
  const head = h('div', { class: 'txt ps-head', 'data-rv': '' }), eb = eyebrowEl('', sec.eyebrow); if (eb) head.append(eb);
  if (P(sec.title)) head.append(h('h2', { class: 'h2', html: emphasize(esc(P(sec.title))) }));
  if (P(sec.text)) head.append(richText('p', { class: 'lede' }, P(sec.text)));
  const body = h('div', { class: 'ps-body' }, stage, h('div', { class: 'ps-side' }, chips, panel));
  const w = h('div', { class: 'wrap ps-wrap' }, head, list.length ? body : h('p', { class: 'lede', text: ui('Ideas are on the way.') }));
  if (P(sec.note)) w.append(h('p', { class: 'ps-note', text: P(sec.note) }));
  return h('section', { class: 'sec papersizes-sec' }, w);
}
