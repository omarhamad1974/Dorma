/* ================= SITE: SEARCH BOX (section "siteSearch", sitesearch.js) =================
   A search field over the site's articles, services, pages (and products when switched on). Results are real links, so
   they work without a script once opened and can be opened in a new tab. The typo-tolerant helpers load only when a
   visitor starts typing. Results reuse the look of "You may also like" (related.css). */
import './brief.css';
import './related.css';
import './sitesearch.css';
import { h, ui, esc, plain, eyebrowEl, emphasize, richText, mediaBox, iconSvg, hexOk } from './core';
import { openProduct } from './shopsite';
import { searchItems, searchResults, startItems, kindCounts, filterKind, queryReady } from './sitesearch';

const P = (v) => plain(v == null ? '' : v);
const KIND_WORD = { services: 'Service', pages: 'Page', news: 'News', products: 'Product' };
const GLASS = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>';

export function siteSearchSection(cfg, sec, page, { posts = null, preview = false } = {}) {
  const items = searchItems(cfg, sec, { posts, preview }), limit = Math.max(3, Math.min(24, +sec.limit || 9));
  const head = h('div', { class: 'txt ss-head', 'data-rv': '' }), eb = eyebrowEl('', sec.eyebrow); if (eb) head.append(eb);
  if (P(sec.title)) head.append(h('h2', { class: 'h2', html: emphasize(esc(P(sec.title))) }));
  if (P(sec.text)) head.append(richText('p', { class: 'lede' }, P(sec.text)));
  const label = P(sec.placeholder) || ui('Search');
  const input = h('input', { type: 'search', class: 'ss-input', placeholder: label, 'aria-label': label, autocomplete: 'off', enterkeyhint: 'search', spellcheck: 'false' });
  const bar = h('div', { class: 'ss-bar', role: 'search' }); bar.innerHTML = GLASS; bar.append(input);
  const chips = h('div', { class: 'mt-chips', role: 'group' });
  const grid = h('div', { class: 'rl-grid', role: 'list' });
  const out = h('div', { class: 'ss-out', 'aria-live': 'polite' }, chips, grid);

  const card = (it) => {
    const kind = ui(KIND_WORD[it.kind] || '');
    const pic = it.media ? mediaBox(cfg, it.media, { ratio: 4 / 3, res: 600 }) : it.icon ? h('span', { class: 'rl-ic', style: hexOk(it.color) ? '--ic:' + it.color : null, html: iconSvg(cfg, it.icon) || '' }) : null;
    const body = h('span', { class: 'rl-body' }, kind ? h('small', { class: 'rl-kind', text: kind }) : null, h('b', { class: 'rl-t', text: P(it.title) }), P(it.text) ? h('span', { class: 'rl-x', text: P(it.text) }) : null);
    const attrs = { class: 'rl-card', role: 'listitem', 'data-kind': it.kind };
    return it.product ? h('button', { ...attrs, type: 'button', onclick: () => openProduct(cfg, it.product) }, pic, body) : h('a', { ...attrs, href: it.href }, pic, body);
  };

  const st = { kind: '', found: [], asked: false };
  const draw = () => {
    chips.textContent = ''; grid.textContent = '';
    const typed = queryReady(input.value);
    const list = typed ? filterKind(st.found, st.kind) : startItems(items, sec);
    const counts = typed ? kindCounts(st.found) : [];
    if (counts.length > 1) {
      const chip = (kind, text, n, on) => h('button', { type: 'button', class: 'bf-chip sm' + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: () => { st.kind = kind; draw(); } }, text, h('small', { class: 'mt-n', text: String(n) }));
      chips.append(chip('', P(sec.allLabel) || ui('All'), st.found.length, st.kind === ''), ...counts.map((c) => chip(c.kind, ui(KIND_WORD[c.kind] || ''), c.count, st.kind === c.kind)));
    }
    list.forEach((it) => grid.append(card(it)));
    if (typed && st.asked && !st.found.length) grid.append(h('p', { class: 'lede ss-none', text: P(sec.noneText) || ui('Nothing found. Try another word.') }));
  };

  let tools = null, token = 0, timer = 0;
  const load = () => tools || (tools = import('./searchtext').catch(() => ({})));
  const run = async () => {
    const q = input.value, mine = ++token;
    if (!queryReady(q)) { st.found = []; st.kind = ''; st.asked = false; draw(); return; }
    const t = await load(); if (mine !== token) return;
    st.found = searchResults(items, q, { fold: t.foldText, fuzzy: t.fuzzyFind, limit }); st.kind = ''; st.asked = true; draw();
  };
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 160); });
  draw();
  return h('section', { class: 'sec ss-sec' }, h('div', { class: 'wrap ss-wrap' }, head, bar, out));
}
