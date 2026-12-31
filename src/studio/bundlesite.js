/* ================= SITE: SETS / BUNDLES (section "bundles", bundles.js) =================
   Cards for curated sets: picture, name, a few words, what is included, the editor's own price line when there is one,
   and a button that sends the set's name and reference with the enquiry (the brief form on this page, or the action's
   WhatsApp message or email; asksite.js). Numbers in the price line keep their order in Arabic. */
import './bundles.css';
import { h, ui, esc, plain, eyebrowEl, emphasize, richText, mediaBox, ARROW_SVG } from './core';
import { waIcon } from './waicon';
import { askTarget, askAbout } from './asksite';
import { shownBundles, includedOf, bundleKeys, bundleNote, bundleAction, bundleColumns, bundleRatio } from './bundles';

const P = (v) => plain(v == null ? '' : v);

export function bundlesSection(cfg, sec) {
  const sets = shownBundles(sec), keys = bundleKeys(sec);
  const head = h('div', { class: 'txt bd-head', 'data-rv': '' }), eb = eyebrowEl('', sec.eyebrow); if (eb) head.append(eb);
  if (P(sec.title)) head.append(h('h2', { class: 'h2', html: emphasize(esc(P(sec.title))) }));
  if (P(sec.text)) head.append(richText('p', { class: 'lede' }, P(sec.text)));
  const wrap = h('div', { class: 'wrap bd-wrap' }, head);
  if (sets.length) {
    const grid = h('div', { class: 'bd-grid bd-c' + bundleColumns(sec), role: 'list', 'data-rv': '' });
    sets.forEach((it, i) => {
      const inc = includedOf(it), act = bundleAction(sec, it), here = sec.briefHere !== false && act !== it.action, go = askTarget(act, here);
      const key = keys[i];
      grid.append(h('article', { class: 'bd-card', role: 'listitem', 'data-bundle': key },
        it.media ? h('div', { class: 'bd-pic' }, mediaBox(cfg, it.media, { ratio: bundleRatio(sec), res: 700 })) : null,
        h('div', { class: 'bd-body' },
          h('h3', { class: 'h3', text: P(it.title) }),
          P(it.text) ? richText('p', { class: 'lede' }, P(it.text)) : null,
          inc.length ? h('div', { class: 'bd-inc' }, P(sec.includedLabel) ? h('b', { text: P(sec.includedLabel) }) : null, h('ul', {}, ...inc.map((x) => h('li', { text: P(x) })))) : null,
          P(it.priceText) ? h('p', { class: 'bd-price' }, h('bdi', { text: P(it.priceText) })) : null,
          go ? h('button', { type: 'button', class: 'more', html: (go === 'action' ? waIcon(cfg, act) : '') + esc(P(it.buttonText) || P(sec.buttonText) || ui('Ask about this')) + ARROW_SVG,
            onclick: () => askAbout(cfg, { action: act, briefHere: here, note: bundleNote(sec, it, key), services: it.services }) }) : null)));
    });
    wrap.append(grid);
  }
  return h('section', { class: 'sec bundles-sec' }, wrap);
}
