/* ================= STUDIO › DESIGN › SITE AT A GLANCE =================
   One card with a dropdown for every whole-site choice (glance.js), grouped, each with "More" to its Design tab and,
   where pages or sections use their own, the "N places use their own … · Show" list (ovHint from admin.js). */
import './glance.css';
import { h } from './core';
import { Store } from './store';
import { card, openPanel, touch } from './admin';
import { glanceRows, setGlance, GLANCE_GROUPS } from './glance';

const TAB_WORDS = { theme: 'Colours', text: 'Text', layout: 'Spacing and layout', buttons: 'Buttons and flows', motion: 'Motion', pictures: 'Pictures', site: 'Site basics' };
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
        const ov = r.ov ? ovHint(r.ov, { what: 'their own' }) : null;
        grp.append(h('div', { class: 'gl-row' },
          h('label', { for: id, text: r.label }),
          h('div', { class: 'gl-ctl' }, sel, h('button', { type: 'button', class: 'linkish', text: 'More in ' + (TAB_WORDS[r.tab] || 'Design'), onclick: () => openPanel(r.tab) })),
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
