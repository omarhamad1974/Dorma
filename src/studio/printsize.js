/* ================= CHOOSE PRINT IN 3D · A SIZE MADE TO MEASURE =================
   Two sliders with boxes to type in (width and height in cm). Used by printbuilder.js and papersizesite.js. */
import { h, ui } from './core';

/**
 * @param {number[]} range  [smallest, largest, step] in cm (printvisual.js RANGE)
 * @param {{ w: number, h: number }} vals  changed in place
 * @param {() => void} say  after every change
 */
export function sizeSliders([lo, hi, step], vals, say) {
  const box = h('div', { class: 'pb-size' });
  /* the slider moves faster at the large end, so a small print is as easy to set as a large one */
  const to = (v) => Math.round(1000 * Math.sqrt((v - lo) / (hi - lo))), of = (x) => Math.round((lo + (hi - lo) * (x / 1000) ** 2) / step) * step;
  [['w', ui('Width')], ['h', ui('Height')]].forEach(([k, label]) => {
    const r = h('input', { type: 'range', min: '0', max: '1000', step: '1', 'aria-label': label }), n = h('input', { type: 'number', min: String(lo), max: String(hi), step: 'any', inputmode: 'decimal', 'aria-label': label + ' (' + ui('cm') + ')' });
    const put = () => { r.value = String(to(vals[k])); r.setAttribute('aria-valuetext', vals[k] + ' ' + ui('cm')); }; put(); n.value = String(vals[k]);
    r.addEventListener('input', () => { vals[k] = Math.max(lo, of(+r.value)); n.value = String(vals[k]); say(); });
    n.addEventListener('input', () => { if (+n.value >= lo && +n.value <= hi) { vals[k] = +n.value; put(); say(); } }); n.addEventListener('change', () => { n.value = String(vals[k]); });
    box.append(h('label', { class: 'pb-dim' }, h('span', { text: label }), r, h('span', { class: 'pb-num' }, n, h('small', { text: ui('cm') }))));
  });
  return box;
}
