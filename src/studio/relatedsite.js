/* ================= SITE: RELATED ITEMS + MATERIALS EXPLORER (related.js, materials.js) =================
   related:   "You may also like": hand picks, then services, pages, news and products sharing the page's category.
   materials with look '3d': a sheet of the chosen one turns in the light (printstage.js, printvisual.js sampleOf).
   materials: material cards with "good for" filter chips; one opens a panel with its own facts, the services that
              use it and a button (the editor's own words only). */
import './brief.css';
import './related.css';
import { gsap } from 'gsap';
import { h, ui, esc, plain, eyebrowEl, emphasize, richText, mediaBox, iconSvg, hexOk, ARROW_SVG, reduce, runAction } from './core';
import { waIcon } from './waicon';
import { openProduct } from './shopsite';
import { relatedItems } from './related';
import { shownMaterials, materialFilters, filterMaterials, factPairs, paperLook, materialAction } from './materials';
import { askTarget, askAbout } from './asksite';
import { briefServices } from './brief';
import { canPrint3d, printStage } from './printstage';
import { sampleOf } from './printvisual';
import { swatch as sheet } from './printicons';

/** The looks related.css draws itself; the others use the small sheets of the 3D form. */
const OLD = ['gloss', 'matte', 'offset', 'duplex', 'ivory', 'board', 'kraft', 'sticker', 'news'];

const P = (v) => plain(v == null ? '' : v);
const KIND_WORD = { services: 'Service', pages: 'Page', news: 'News', products: 'Product', pick: '' };

function head(sec, cls) {
  const w = h('div', { class: 'txt ' + cls, 'data-rv': '' }), eb = eyebrowEl('', sec.eyebrow); if (eb) w.append(eb);
  if (P(sec.title)) w.append(h('h2', { class: 'h2', html: emphasize(esc(P(sec.title))) }));
  if (P(sec.text)) w.append(richText('p', { class: 'lede' }, P(sec.text)));
  return w;
}

/* ---------- related items ---------- */
export function relatedSection(cfg, sec, page, { posts = null, preview = false } = {}) {
  const list = relatedItems(cfg, sec, { page, posts, preview });
  if (!list.length && !preview) return h('section', { class: 'sec related-sec rl-empty', hidden: true });
  const grid = h('div', { class: 'rl-grid' + (sec.wideCard ? ' rl-wide' : ''), role: 'list' });
  list.forEach((it) => {
    const kind = sec.kindLabels === false ? '' : ui(KIND_WORD[it.kind] || '');
    const pic = it.media ? mediaBox(cfg, it.media, { ratio: 4 / 3, res: 600 }) : it.icon ? h('span', { class: 'rl-ic', style: hexOk(it.color) ? '--ic:' + it.color : null, html: iconSvg(cfg, it.icon) || '' }) : null;
    const body = h('span', { class: 'rl-body' }, kind ? h('small', { class: 'rl-kind', text: kind }) : null, h('b', { class: 'rl-t', text: P(it.title) }),
      P(it.text) && sec.showText !== false ? h('span', { class: 'rl-x', text: P(it.text) }) : null);
    const attrs = { class: 'rl-card', role: 'listitem', 'data-rv': '', 'data-kind': it.kind };
    let el;
    if (it.href) el = h('a', { ...attrs, href: it.href }, pic, body);
    else if (it.product) el = h('button', { ...attrs, type: 'button', onclick: () => openProduct(cfg, it.product) }, pic, body);
    else if (it.action && it.action.type && it.action.type !== 'none') el = h('button', { ...attrs, type: 'button', onclick: () => runAction(cfg, it.action) }, pic, body);
    else el = h('div', attrs, pic, body);
    grid.append(el);
  });
  const w = h('div', { class: 'wrap rl-wrap' }, head(sec, 'rl-head'), grid);
  if (!list.length) w.append(h('p', { class: 'lede rl-none', text: 'Nothing shares this page\u2019s category yet. Give the page a category, or add hand picks.' }));
  return h('section', { class: 'sec related-sec' }, w);
}

/* ---------- materials and finishes explorer ---------- */
/** No picture: a drawn sheet of the paper (item.paper), or the plain tint. */
const swatch = (it) => { const k = paperLook(it); if (k && !OLD.includes(k)) return h('span', { class: 'mt-sw mt-sh', html: sheet(k), 'aria-hidden': 'true' }); return h('span', { class: 'mt-sw' + (k ? ' mt-pp mt-pp-' + k : ''), 'aria-hidden': 'true' }, k ? h('i') : null); };
export function materialsSection(cfg, sec) {
  const items = shownMaterials(sec);
  if (sec.look === '3d' && items.some(sampleOf) && canPrint3d()) return h('section', { class: 'sec materials-sec' }, materials3d(cfg, sec, items));
  return h('section', { class: 'sec materials-sec' }, materialCards(cfg, sec, items));
}
/** What a material's button does, and its words. */
function materialInfo(cfg, sec, it) {
  const facts = factPairs(it.facts);
  const svc = Array.isArray(it.services) && it.services.length ? briefServices(cfg, it.services) : [];
  const act = materialAction(sec, it), go = askTarget(act, sec.briefHere !== false && act !== it.action);
  return h('div', { class: 'mt-info' },
      h('h3', { class: 'h3', text: P(it.title) }),
      P(it.text) ? richText('p', { class: 'lede' }, P(it.text)) : null,
      facts.length ? h('dl', { class: 'mt-facts' }, ...facts.flatMap((f) => [h('dt', { text: P(f.label) }), h('dd', { text: P(f.value) })])) : null,
      (it.uses || []).length ? h('p', { class: 'mt-good' }, h('b', { text: ui('Good for') + ': ' }), (it.uses || []).map(P).filter(Boolean).join(', ')) : null,
      svc.length ? h('div', { class: 'mt-svcs' }, h('small', { text: ui('Used in') }), ...svc.map((s) => s.page ? h('a', { class: 'bf-chip sm', href: '#' + s.page }, P(s.label)) : h('span', { class: 'bf-chip sm' }, P(s.label)))) : null,
      go ? h('button', { type: 'button', class: 'more', html: (go === 'action' ? waIcon(cfg, act) : '') + esc(P(it.buttonText) || P(sec.buttonText) || ui('Ask about this')) + ARROW_SVG,
        onclick: () => askAbout(cfg, { action: act, briefHere: sec.briefHere !== false && act !== it.action, note: (P(sec.itemWord) || ui('Material')) + ': ' + P(it.title), services: it.services }) }) : null);
}
function materialCards(cfg, sec, items) {
  const filters = materialFilters(items);
  const st = { use: '', open: -1 };
  const chips = h('div', { class: 'mt-chips', role: 'group', 'aria-label': P(sec.filterLabel) || ui('Good for') });
  const grid = h('div', { class: 'mt-grid', role: 'list' });
  const panel = h('div', { class: 'mt-panel', 'aria-live': 'polite' });
  const allLabel = P(sec.allLabel) || ui('All');
  const drawChips = () => {
    chips.textContent = '';
    if (!filters.length || sec.filters === false) return;
    chips.append(h('span', { class: 'mt-chips-l', text: P(sec.filterLabel) || ui('Good for') }));
    [{ key: '', label: allLabel, count: items.length }, ...filters].forEach((f) => chips.append(h('button', { type: 'button', class: 'bf-chip sm' + (st.use === f.key ? ' on' : ''), 'aria-pressed': String(st.use === f.key),
      onclick: () => { st.use = f.key; st.open = -1; drawChips(); drawGrid(); drawPanel(); } }, P(f.label), h('small', { class: 'mt-n', text: String(f.count) }))));
  };
  const shown = () => filterMaterials(items, st.use);
  const drawGrid = () => {
    grid.textContent = '';
    shown().forEach((it) => {
      const i = items.indexOf(it);
      grid.append(h('button', { type: 'button', class: 'mt-card' + (st.open === i ? ' on' : ''), role: 'listitem', 'aria-expanded': String(st.open === i), onclick: () => { st.open = st.open === i ? -1 : i; drawGrid(); drawPanel(); } },
        it.media ? mediaBox(cfg, it.media, { ratio: 1, res: 500 }) : swatch(it),
        h('span', { class: 'mt-t', text: P(it.title) }),
        (it.uses || []).length ? h('span', { class: 'mt-uses', text: (it.uses || []).map(P).filter(Boolean).slice(0, 3).join(' · ') }) : null));
    });
    if (!reduce) gsap.fromTo(grid.children, { y: 12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.4, stagger: 0.03, ease: 'power3.out' });
  };
  const drawPanel = () => {
    panel.textContent = ''; const it = items[st.open]; if (!it) return;
    if (it.media) panel.append(h('div', { class: 'mt-pic' }, mediaBox(cfg, it.media, { ratio: 4 / 3, res: 900 })));
    else if (paperLook(it)) panel.append(h('div', { class: 'mt-pic' }, swatch(it)));
    panel.append(materialInfo(cfg, sec, it));
    if (!reduce) gsap.fromTo(panel.children, { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.45, stagger: 0.06, ease: 'power3.out' });
    if (typeof panel.scrollIntoView === 'function' && matchMedia('(max-width: 767px)').matches) panel.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
  };
  drawChips(); drawGrid();
  const w = h('div', { class: 'wrap mt-wrap' }, head(sec, 'mt-head'), chips, grid, panel);
  if (!items.length) w.append(h('p', { class: 'lede', text: ui('Ideas are on the way.') }));
  return w;
}
/** The 3D look: one sheet in the light, small sheets to pick from, and the words of the picked one. Printed or blank. */
function materials3d(cfg, sec, items) {
  const filters = sec.filters === false ? [] : materialFilters(items), stage = printStage(cfg, { tryLogo: !!sec.tryLogo, label: P(sec.title) || ui('Material') });
  let use = '', at = 0, blank = false; const chips = h('div', { class: 'mt-chips', role: 'group', 'aria-label': P(sec.filterLabel) || ui('Good for') }), picks = h('div', { class: 'mt-picks', role: 'group', 'aria-label': P(sec.itemWord) || ui('Material') }), panel = h('div', { class: 'mt-3info', 'aria-live': 'polite' }), pic = h('div', { class: 'mt-3pic', hidden: true });
  const print = h('div', { class: 'mt-print', role: 'group', 'aria-label': ui('Printed') + ' / ' + ui('Blank') }), view = h('div', { class: 'mt-view' }, stage.el, pic, print), w = h('div', { class: 'wrap mt-wrap' }, head(sec, 'mt-head'), h('div', { class: 'mt-3d' }, view, h('div', { class: 'mt-side' }, chips, picks, panel)));
  const show = () => { const it = items[at], L = sampleOf(it); stage.el.hidden = print.hidden = !L; pic.hidden = !!L || !it.media; pic.textContent = ''; if (L) stage.show({ ...L, art: blank ? 'blank' : '' }, L.finish.length ? 'finish' : 'paper', { friend: 'none', view: { turn: -28, lean: 24, near: 1.08 } }); else if (it.media) pic.append(mediaBox(cfg, it.media, { ratio: 5 / 4, res: 1000 })); };
  const drawPrint = () => { print.textContent = ''; [[false, ui('Printed')], [true, ui('Blank')]].forEach(([v, l]) => print.append(h('button', { type: 'button', class: 'bf-chip sm' + (blank === v ? ' on' : ''), 'aria-pressed': String(blank === v), onclick: () => { blank = v; drawPrint(); show(); } }, l))); };
  const drawChips = () => { chips.textContent = ''; if (filters.length < 2) return; [{ key: '', label: P(sec.allLabel) || ui('All'), count: items.length }, ...filters].forEach((f) => chips.append(h('button', { type: 'button', class: 'bf-chip sm' + (use === f.key ? ' on' : ''), 'aria-pressed': String(use === f.key),
    onclick: () => { use = f.key; const l = filterMaterials(items, use); if (!l.includes(items[at])) { at = items.indexOf(l[0]); show(); drawPanel(true); } drawChips(); drawPicks(); } }, P(f.label), h('small', { class: 'mt-n', text: String(f.count) })))); };
  const drawPicks = () => { picks.textContent = ''; filterMaterials(items, use).forEach((it) => { const i = items.indexOf(it), L = sampleOf(it);
    picks.append(h('button', { type: 'button', class: 'mt-pick' + (i === at ? ' on' : ''), 'aria-pressed': String(i === at), onclick: () => { at = i; [...picks.children].forEach((b, n) => { const on = items.indexOf(filterMaterials(items, use)[n]) === at; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }); show(); drawPanel(true); } },
      L ? h('span', { class: 'mt-chip3', html: sheet(L.finish[0] || L.paper), 'aria-hidden': 'true' }) : it.media ? h('span', { class: 'mt-chip3' }, mediaBox(cfg, it.media, { ratio: 1, res: 160 })) : h('span', { class: 'mt-chip3 mt-sw' }), h('span', { text: P(it.title) }))); }); };
  const drawPanel = (moved) => { panel.textContent = ''; const box = materialInfo(cfg, sec, items[at]); panel.append(box); if (moved && !reduce) gsap.fromTo(box.children, { y: 10, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.35, stagger: 0.04, ease: 'power3.out', clearProps: 'transform,opacity,visibility' }); };
  stage.onFail = () => { stage.stop(); w.replaceWith(materialCards(cfg, sec, items)); };
  drawChips(); drawPicks(); drawPrint(); drawPanel(false); show(); return w;
}
