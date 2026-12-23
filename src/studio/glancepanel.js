/* ================= STUDIO › DESIGN › SITE AT A GLANCE =================
   One card with a dropdown for every whole-site choice (glance.js), grouped, each with "More" to its Design tab and,
   where pages or sections use their own, the "N places use their own … · Show" list (ovHint from admin.js). */
import './glance.css';
import { h } from './core';
import { Store } from './store';
import { card, openPanel, touch } from './admin';
import { typePicker } from './typepick';
import { FAMILIES } from './trymodel';
import { copyWith, openTry } from './trypanel';
import { PALETTES } from './palettes';
import { glanceRows, setGlance, GLANCE_GROUPS } from './glance';

const TAB_WORDS = { theme: 'Colours', text: 'Text', layout: 'Sections', cards: 'Cards', buttons: 'Buttons', motion: 'Motion', pictures: 'Pictures', site: 'Site basics' };
/* rows whose choices show in the floating preview before they are picked: row id → drawing (typepick.js kind) */
const TRY = { cardLook: 'cardLook', cardRound: 'cardRound', cardDesc: 'cardDesc', btnLook: 'btnLook', edges: 'edgeShape', palette: 'palettes' };
/** A palette drawn as its page, panel and pop colour, about as much of each as on the site. */
function paletteStrip(id) {
  const d = (PALETTES.find((p) => p.id === id) || {}).dark; if (!d) return '';
  return '<span class="tp-sc tk-swatch"><span class="w" style="background:' + d.page + '"></span><span style="background:' + d.section + '"></span><span class="p" style="background:' + d.pop + '"></span></span>';
}
let seq = 0;

/** @param {(kind: string, opts: object) => Node|null} ovHint "N places use their own" list from admin.js */
export function glanceCard(ovHint) {
  const wrap = h('div', { class: 'gl-wrap' });
  const draw = () => {
    wrap.textContent = '';
    const D = Store.draft, rows = glanceRows(D);
    GLANCE_GROUPS.forEach((g) => {
      const grp = h('div', { class: 'gl-group' }, h('p', { class: 'deco-h', style: 'margin:0', text: g }));
      rows.filter((r) => r.group === g).forEach((r) => {
        const id = 'gl' + (++seq);
        const sel = h('select', { id }, ...r.options.map(([v, t]) => h('option', { value: v, text: t, selected: v === r.value })));
        sel.addEventListener('change', () => { if (setGlance(D, r.id, sel.value)) touch(r.theme ? { theme: true } : {}); draw(); });
        const kind = TRY[r.id], ctl = !kind ? sel : typePicker(sel, { kind, draw: kind === 'palettes' ? paletteStrip : null,
          live: { family: kind === 'palettes' ? 'look' : FAMILIES[kind], where: () => ({ level: 'site' }), copy: (v) => copyWith((c) => setGlance(c, r.id, v)), start: openTry } });
        const ov = r.ov ? ovHint(r.ov, { what: 'their own' }) : null;
        grp.append(h('div', { class: 'gl-row' },
          h('label', { for: id, text: r.label }),
          h('div', { class: 'gl-ctl' }, ctl, h('button', { type: 'button', class: 'linkish', text: 'More in ' + (TAB_WORDS[r.tab] || 'Design'), onclick: () => openPanel(r.tab) })),
          ov));
      });
      wrap.append(grp);
    });
  };
  draw();
  return card('Site at a glance',
    h('p', { class: 'adm-intro', style: 'margin:0', text: 'Every choice that changes the whole site, in one place. Each one is the same setting as in its own Design tab, where you find the finer details. Pages, pop-ups and sections that use their own keep it; the list under a choice shows where.' }),
    wrap);
}
