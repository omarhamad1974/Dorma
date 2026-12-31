/* ================= SITE: SPECIFICATIONS (section "specs", specs.js) =================
   Label and value rows (a real definition list, so screen readers read each pair) or small cards. Numbers and units
   sit in <bdi> so they keep their order in Arabic. Only finished rows are drawn (specs.js shownSpecs). */
import './specs.css';
import { h, esc, plain, eyebrowEl, emphasize, richText } from './core';
import { shownSpecs, specMode, specColumns } from './specs';

const P = (v) => plain(v == null ? '' : v);

export function specsSection(cfg, sec) {
  const rows = shownSpecs(sec), mode = specMode(sec), cols = specColumns(sec);
  const head = h('div', { class: 'txt sp-head', 'data-rv': '' }), eb = eyebrowEl('', sec.eyebrow); if (eb) head.append(eb);
  if (P(sec.title)) head.append(h('h2', { class: 'h2', html: emphasize(esc(P(sec.title))) }));
  if (P(sec.text)) head.append(richText('p', { class: 'lede' }, P(sec.text)));
  const wrap = h('div', { class: 'wrap sp-wrap' }, head);
  if (rows.length) {
    const dl = h('dl', { class: 'sp-list sp-' + mode + (mode === 'rows' ? ' sp-c' + cols : ''), 'data-rv': '' });
    rows.forEach((r) => dl.append(h('div', { class: 'sp-row' },
      h('dt', { text: P(r.label) }),
      h('dd', {}, h('bdi', { text: P(r.value) }), P(r.note) ? h('small', { class: 'sp-note', text: P(r.note) }) : null))));
    wrap.append(dl);
  }
  return h('section', { class: 'sec specs-sec' }, wrap);
}
