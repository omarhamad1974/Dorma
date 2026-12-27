/* ================= CHOOSE PRINT IN 3D · A SIZE MADE TO MEASURE =================
   Two sliders with boxes to type in (width and height in cm). Used by printbuilder.js and papersizesite.js. */
import { h, ui } from './core';
import { mmWords } from './printrules';

/**
 * @param {number[]} range  [smallest, largest, step] in cm (printvisual.js RANGE)
 * @param {{ w: number, h: number }} vals  changed in place
 * @param {() => void} say  after every change
 * @param {boolean} [mm]  shown and typed in millimetres (vals stay in cm)
 */
export function sizeSliders([lo, hi, step], vals, say, mm = false) {
  const box = h('div', { class: 'pb-size' }), K = mm ? 10 : 1, unit = ui(mm ? 'mm' : 'cm'), out = (v) => String(Math.round(v * K * 100) / 100);
  /* the slider moves faster at the large end, so a small print is as easy to set as a large one */
  const to = (v) => Math.round(1000 * Math.sqrt((v - lo) / (hi - lo))), of = (x) => Math.round(Math.round((lo + (hi - lo) * (x / 1000) ** 2) / step) * step * 1000) / 1000;
  [['w', ui('Width')], ['h', ui('Height')]].forEach(([k, label]) => {
    const r = h('input', { type: 'range', min: '0', max: '1000', step: '1', 'aria-label': label }), n = h('input', { type: 'number', min: out(lo), max: out(hi), step: 'any', inputmode: 'decimal', 'aria-label': label + ' (' + unit + ')' });
    const put = () => { r.value = String(to(vals[k])); r.setAttribute('aria-valuetext', out(vals[k]) + ' ' + unit); }; put(); n.value = out(vals[k]);
    r.addEventListener('input', () => { vals[k] = Math.max(lo, of(+r.value)); n.value = out(vals[k]); say(); });
    n.addEventListener('input', () => { const v = +n.value / K; if (v >= lo - 1e-6 && v <= hi + 1e-6) { vals[k] = v; put(); say(); } }); n.addEventListener('change', () => { n.value = out(vals[k]); });
    box.append(h('label', { class: 'pb-dim' }, h('span', { text: label }), r, h('span', { class: 'pb-num' }, n, h('small', { text: unit }))));
  });
  return box;
}

/** The outline of a size to scale, over a sheet of A4 with dashed edges. sizes in cm. */
function outline({ w, h: t }) {
  const A = [21, 29.7], k = 120 / Math.max(w, t, A[1]), r = (a, b, c) => '<rect x="' + (70 - (a * k) / 2).toFixed(1) + '" y="' + (130 - b * k).toFixed(1) + '" width="' + (a * k).toFixed(1) + '" height="' + (b * k).toFixed(1) + '" class="' + c + '"/>';
  return '<svg viewBox="0 0 140 134" aria-hidden="true">' + r(w, t, 'mine') + r(A[0], A[1], 'a4') + '</svg>';
}
/**
 * "Your own size": the sliders in millimetres, the exact numbers in words, and (where no 3D object shows it) an outline beside A4.
 * @param {number[]} range  printrules.js ownRange  @param {{ w: number, h: number }} vals
 * @param {(words: string) => void} say  @param {{ flat?: boolean }} o
 */
export function ownSizeBox(range, vals, say, { flat = false } = {}) {
  const line = h('p', { class: 'pb-mine', 'aria-live': 'polite' }), art = flat ? h('div', { class: 'pb-outline' }) : null;
  const show = () => { line.textContent = ''; line.append(h('b', { text: mmWords(vals, ui('mm')) }), ' ' + ui('(width × height)')); if (art) art.innerHTML = outline(vals); };
  const box = h('div', { class: 'pb-own' }, sizeSliders(range, vals, () => { show(); say(mmWords(vals, ui('mm'))); }, true), art, art ? h('small', { class: 'pb-a4', text: ui('Dashed: a sheet of A4') }) : null, line,
    h('small', { text: ui('From') + ' ' + Math.round(range[0] * 10) + ' ' + ui('to') + ' ' + Math.round(range[1] * 10) + ' ' + ui('mm') + '. ' + ui('We send you a price for a size of your own.') }));
  show(); return box;
}
