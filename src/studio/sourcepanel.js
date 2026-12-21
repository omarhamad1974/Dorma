/* ================= STUDIO › WHERE EACH SETTING COMES FROM =================
   A folding box in Edit on page (pageedit.js) for a tapped section or pop-up: each look setting, the value in use and
   where it comes from (This section · This page · Site style · As designed). "Use the inherited value" clears the
   own value (one Undo step); "Change for the site" opens the Design tab that holds the site value.
   The model is settingsource.js. */
import { h } from './core';
import { Store } from './store';
import { OPT } from './data';
import { Admin, touch, openPanel } from './admin';
import { undoToast } from './sitestylepanel';
import { widthLabel } from './sectionwidth';
import { settingSources, groupRows, sourceCounts, useInherited, specialWords, FROM_WORDS } from './settingsource';
import './sourcepanel.css';

const hexOk = (v) => typeof v === 'string' && /^#[\da-f]{3,8}$/i.test(v);
const ONLY_KEY = 'dorma.sourcesAll';
const showAll = () => { try { return localStorage.getItem(ONLY_KEY) === '1'; } catch { return false; } };

/** A value in words, with a swatch for a colour. */
function valueWords(r, v) {
  if (v === undefined) return r.how === 'rhythm' ? 'Off' : r.how === 'look' ? 'Natural photo' : r.how === 'level' ? 'Standard' : r.how === 'backdrop' || r.how === 'theme' ? 'None' : 'As designed';
  if (r.how === 'color') return hexOk(v) ? v : 'As designed';
  const special = specialWords(r, v); if (special) return special;
  if (r.how === 'opt') {
    if (v === 'none' && !(OPT[r.opts] || []).some((o) => o[0] === 'none')) return 'Off here';
    if (r.opts === 'secWidths') return widthLabel(v);
    const o = (OPT[r.opts] || []).find((x) => String(x[0]) === String(v)); return o ? o[1] : String(v);
  }
  return String(v);
}
const valueEl = (r, v) => h('span', { class: 'src-v' }, r.how === 'color' && hexOk(v) ? h('i', { class: 'src-sw', style: 'background:' + v }) : null, valueWords(r, v));

/**
 * The box. ctx = { sec?, host: { kind: 'page'|'modal', obj } }.
 * @param {{ onChange?: () => void, open?: boolean }} o
 */
export function sourcesBox(ctx, { onChange = () => {}, open = false } = {}) {
  const box = h('details', { class: 'pe-more src-box' }), sum = h('summary', {}), body = h('div', { class: 'src-body' });
  if (open) box.open = true;
  box.append(sum, body);
  const draw = () => {
    const rows = settingSources(Store.draft, ctx), n = sourceCounts(rows), here = n.section + n.page + n.modal;
    const hostWord = ctx.host && ctx.host.kind === 'modal' ? 'pop-up' : 'page';
    sum.textContent = '';
    sum.append(h('b', { text: 'Where each setting comes from' }),
      h('span', { text: ' · ' + (here ? [n.section ? n.section + ' on this section' : '', (n.page || n.modal) ? (n.page + n.modal) + ' on this ' + hostWord : ''].filter(Boolean).join(', ') : 'all from the site style') }));
    body.textContent = '';
    const all = showAll();
    const tog = h('input', { type: 'checkbox', checked: all ? true : null });
    tog.addEventListener('change', () => { try { localStorage.setItem(ONLY_KEY, tog.checked ? '1' : '0'); } catch { /* storage blocked */ } draw(); });
    body.append(h('p', { class: 'src-say', text: ctx.sec
      ? 'A section uses its own setting first, then its ' + hostWord + '\'s, then the site style in Design. "Use the inherited value" takes this section\'s own one away.'
      : 'This ' + hostWord + ' uses its own setting first, then the site style in Design.' }),
    h('label', { class: 'src-all' }, tog, h('span', { text: 'Show every setting, also those that follow the site style' })));
    const shown = all ? rows : rows.filter((r) => r.canInherit);
    if (!shown.length) body.append(h('p', { class: 'src-none', text: 'Nothing is set here: everything follows the site style. Tick "Show every setting" to see the site values.' }));
    groupRows(shown).forEach(([group, list]) => {
      body.append(h('p', { class: 'src-g', text: group }));
      list.forEach((r) => {
        const trail = r.levels.map((l) => FROM_WORDS[l.at] + ': ' + (l.set ? valueWords(r, l.value) : '(follows)')).join(' → ');
        const acts = h('span', { class: 'src-acts' });
        if (r.canInherit) acts.append(h('button', { type: 'button', class: 'btn sm', text: 'Use the inherited value', title: 'Take away this ' + (r.from === 'section' ? 'section' : hostWord) + '\'s own ' + r.label.toLowerCase(),
          onclick: () => {
            if (Admin.hist) Admin.hist.commit();
            const at = useInherited(Store.draft, ctx, r.id); if (!at) return;
            touch(); draw(); onChange();
            undoToast(r.label + ' now comes from ' + (settingSources(Store.draft, ctx).find((x) => x.id === r.id) || { fromWord: 'the next level' }).fromWord.toLowerCase() + '.');
          } }));
        body.append(h('div', { class: 'src-row from-' + r.from, title: trail },
          h('span', { class: 'src-l', text: r.label }), valueEl(r, r.value),
          h('button', { type: 'button', class: 'src-from', text: r.fromWord, title: 'Change it for the whole site: opens ' + (r.tab === 'pages' ? 'Pages' : 'Design') + ' where it is set', onclick: () => openPanel(r.tab) }), acts));
      });
    });
  };
  draw();
  return box;
}
