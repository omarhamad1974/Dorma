/* ================= VIDEO AND SERVICES SECTIONS · SITE =================
   - picSplit: how much of an image-and-text row the picture takes (1/3, 2/5, 1/2, 3/5, 2/3), for Chapters, Division,
     About and Image and text. On phones the two always stack (styles in mediasections.css).
   - Video (YouTube): a cover picture with a play button. YouTube's player (youtube-nocookie.com) loads only when the
     visitor presses play, so the page stays fast and nothing is sent to YouTube before that. Size, shape, align, caption.
   - Services: groups (e.g. Agency, Print & Production), each with its services. Three layouts: columns, cards, tiles.
     A service can be a sub-service of the one above it. Saved as a block, it shows the same list anywhere.
   Settings: data.js SECTION_TYPES (video, services); templates: blocks.js; studio previews: typepick.js. */
import { combEl } from './honeycombsite';
import { folderList } from './honeycomb';
import './mediasections.css';
import { gsap } from 'gsap';
import { h, ui, richText, ease, mediaNode, mediaItem, mediaBox, captionFor, eyebrowEl, emphasize, buttonEl, runAction, iconSvg, ARROW_SVG, plain, pad, esc } from './core';
import { waIcon } from './waicon';
import { youtubeId, youtubeStart, isShort, embedUrl, thumbUrl, sizeKey } from './video';

const SPLITS = ['33', '40', '50', '60', '67'];
/** " ps-33" etc. for the picture share of a row, or "" for the section's usual look. */
export const picSplit = (v) => (SPLITS.includes(String(v ?? '')) ? ' ps-' + String(v) : '');

const ALIGNS = new Set(['start', 'center', 'end']);
const RATIOS = new Set(['16/9', '4/3', '1/1', '9/16', '21/9']);
const FRACTION = { small: .34, medium: .5, narrow: .66, page: 1, full: 1 };
const isAct = (a) => !!(a && a.type && a.type !== 'none');

function head(sec, cls) {
  const box = h('div', { class: cls, 'data-rv': '' }), eb = eyebrowEl('', sec.eyebrow); if (eb) box.append(eb);
  if (sec.title) box.append(h('h2', { class: 'h2', text: sec.title }));
  if (sec.text) box.append(richText("p",{class: 'lede'},sec.text,{emph:true}));
  return box.children.length ? box : null;
}

/* ---------- Video (YouTube) ---------- */
const PLAY_SVG = '<svg viewBox="0 0 68 48" aria-hidden="true"><path class="vp-bg" d="M66.5 7.7a8.5 8.5 0 0 0-6-6C55.2.3 34 .3 34 .3s-21.2 0-26.5 1.4a8.5 8.5 0 0 0-6 6C.1 13 .1 24 .1 24s0 11 1.4 16.3a8.5 8.5 0 0 0 6 6C12.8 47.7 34 47.7 34 47.7s21.2 0 26.5-1.4a8.5 8.5 0 0 0 6-6C67.9 35 67.9 24 67.9 24s0-11-1.4-16.3Z"/><path d="M27 34.5V13.5L45 24Z" fill="#fff"/></svg>';

/** The picture before a video plays: the studio's, else YouTube's own still (lazy, so it costs nothing below the fold). Also used by videoshow.js. */
export function videoCover(cfg, sec, id, ar) {
  let cover = null;
  if (sec.cover && mediaItem(cfg, sec.cover)) { cover = mediaNode(cfg, sec.cover, { w: 1600, hh: Math.round(1600 / ar) }); }
  if (!cover) { cover = h('img', { src: thumbUrl(id, ar >= 1 ? 'max' : 'hq'), alt: '', loading: 'lazy', decoding: 'async' });
    cover.addEventListener('error', () => { if (!cover.src.includes('hqdefault')) cover.src = thumbUrl(id, 'hq'); }, { once: true });
    // maxresdefault is not made for every video: YouTube then sends a tiny 120px grey picture instead of an error.
    cover.addEventListener('load', () => { if (cover.naturalWidth && cover.naturalWidth <= 120 && !cover.src.includes('hqdefault')) cover.src = thumbUrl(id, 'hq'); }); }
  cover.classList.add('vid-cover'); return cover;
}

/**
 * opts.preview: the studio's draft preview. A video without a usable link shows a note there and nothing to visitors.
 */
export function videoSection(cfg, sec, { preview = false } = {}) {
  const id = youtubeId(sec.url);
  const s = h('section', { class: 'sec vid-sec' });
  if (!id) {
    if (!preview) { s.hidden = true; return s; }
    s.append(h('div', { class: 'wrap' }, h('p', { class: 'vid-missing mono', text: sec.url ? 'This is not a YouTube link. Paste the address of a YouTube video in the studio.' : 'Video section: paste a YouTube link in the studio.' })));
    return s;
  }
  const width = sizeKey(sec.width, 'page');
  const ratio = RATIOS.has(sec.ratio) ? sec.ratio : (isShort(sec.url) ? '9/16' : '16/9');
  const ar = ratio.split('/').reduce((a, b) => +a / +b);
  const start = sec.start !== '' && sec.start != null && +sec.start > 0 ? +sec.start : youtubeStart(sec.url);
  const label = plain(sec.title) || plain(sec.playLabel) || ui('Play video');

  const frame = h('div', { class: 'vid-frame' + (sec.round !== false && width !== 'full' ? ' round' : '') });
  frame.style.aspectRatio = ratio; frame.style.setProperty('--ar', String(ar)); frame.style.setProperty('--vw', (FRACTION[width] * 100) + '%');
  const cover = videoCover(cfg, sec, id, ar);
  const btn = h('button', { type: 'button', class: 'vid-play', 'aria-label': ui('Play video') + (label !== ui('Play video') ? ': ' + label : '') },
    h('span', { class: 'vid-ic', html: PLAY_SVG }), sec.playLabel ? h('span', { class: 'vid-lbl', text: sec.playLabel }) : null);
  btn.addEventListener('click', () => {
    const f = h('iframe', { src: embedUrl(id, { autoplay: true, mute: !!sec.muted, loop: !!sec.loop, start, lang: cfg.__lang || '' }), title: label,
      allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share', allowfullscreen: '', referrerpolicy: 'strict-origin-when-cross-origin', loading: 'lazy' });
    frame.replaceChildren(f); frame.classList.add('playing'); f.focus?.();
  });
  frame.append(cover, h('span', { class: 'vid-shade', 'aria-hidden': 'true' }), btn);

  const box = h('div', { class: 'vid-box al-' + (ALIGNS.has(sec.align) ? sec.align : 'center') + ' vw-' + width + (sec.phoneFull !== false ? ' ph-full' : ''), 'data-rv': '' }, frame);
  const cap = (sec.caption || []).length ? captionFor(cfg, '', sec.caption) : null;
  const top = head(sec, 'vid-head al-' + (ALIGNS.has(sec.align) ? sec.align : 'center'));
  if (width === 'full') s.append(top ? h('div', { class: 'wrap' }, top) : '', h('div', { class: 'vid-bleed' }, box), cap ? h('div', { class: 'wrap' }, cap) : '');
  else s.append(h('div', { class: 'wrap' }, top || '', box, cap || ''));
  s.classList.toggle('vid-full', width === 'full');
  return s;
}

/* ---------- Services ---------- */
/** Groups' visible services, each top-level service with the sub-services written under it. Exported for tests. */
export function serviceTree(items) {
  const out = [];
  (items || []).filter((x) => x && typeof x === 'object' && !x.hidden && plain(x.title)).forEach((it) => {
    if (it.sub && out.length) out[out.length - 1].subs.push(it); else out.push({ item: it, subs: [] });
  });
  return out;
}

/* a service's own colour (its tree entry, or servicelook.js sets it.iconColor) */
const svcColor = (it) => (/^#[\da-f]{3,8}$/i.test((it && it.iconColor) || '') ? 'color:' + it.iconColor : null);
/** The Services designs (sec.layout). Exported for tests and the studio. */
export const SERVICE_LAYOUTS = ['columns', 'cards', 'tiles', 'accordion', 'tabs', 'hub', 'mosaic', 'index', 'wide', 'zigzag', 'feature', 'panels', 'numbers', 'honeycomb', 'folders'];
let svTabN = 0;
export function servicesSection(cfg, sec) {
  const layout = SERVICE_LAYOUTS.includes(sec.layout) ? sec.layout : 'columns';
  const picsFirst = ['mosaic', 'index', 'wide', 'zigzag', 'feature', 'panels', 'honeycomb', 'folders'].includes(layout); // designs built on pictures show them unless switched off
  const showText = sec.showText !== false, showIcons = sec.showIcons !== false, showPics = picsFirst ? sec.showPics !== false : !!sec.showPics;
  const groups = (sec.groups || []).filter((g) => g && typeof g === 'object' && !g.hidden);
  const w = h('div', { class: 'wrap' }), top = head(sec, 'sv-head'); if (top) w.append(top);
  const icon = (id) => (showIcons && id ? iconSvg(cfg, id) : '');
  /* "Opens right here": the card shows its panel below the cards (pictures, short line, sub-services, its page) */
  let hereBox = null;
  const openHere = (id, from) => {
    const el = hereBox && [...hereBox.children].find((x) => x.dataset.svd === id); if (!el) return;
    const near = from && from.closest('.sv > *'); if (near && near !== hereBox && near.nextElementSibling !== hereBox) near.after(hereBox); // right under the group that was pressed
    [...hereBox.children].forEach((x) => { const on = x === el; x.hidden = !on; x.classList.toggle('on', on); });
    hereBox.hidden = false;
    el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
    gsap.fromTo(el, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: .5, ease: ease(cfg) });
    const f = el.querySelector('h3'); if (f) { f.tabIndex = -1; f.focus({ preventScroll: true }); }
  };
  const fire = (a, from) => (a.type === 'here' ? openHere(a.target, from) : runAction(cfg, a));
  const go = (tag, a, cls, ...kids) => isAct(a) ? h('button', { type: 'button', class: cls, onclick: (e) => { e.stopPropagation(); fire(a, e.currentTarget); } }, ...kids) : h(tag, { class: cls }, ...kids);
  const arrow = (a) => (isAct(a) ? h('span', { class: 'sv-go', html: waIcon(cfg, a) || ARROW_SVG }) : null);
  const ic = (it, cls = 'sv-ic') => { const x = icon(it.icon); return x ? h('span', { class: cls, html: x, style: svcColor(it) }) : null; };
  const words = (it, tag = 'small') => h('span', { class: 'sv-t' }, h('b', { text: it.title || '' }), showText && it.text ? richText(tag, {}, it.text) : null);
  const chips = (subs, cls = 'sv-subs') => (subs.length ? h('div', { class: cls }, ...subs.map((x) => tagSvc(x, go('span', x.action, 'sv-chip', ic(x, 'sv-ic sv-chic'), h('span', { text: x.title || '' }))))) : null); // sub-services show their own icon too
  /* where a card's picture goes: the service's own look (its tree entry), else the section's (sec.picPlace), else the design's */
  const PLACES = ['bg', 'before', 'after', 'none'];
  const secShade = sec.picShade === '' || sec.picShade == null || !isFinite(+sec.picShade) ? .55 : Math.max(0, Math.min(.9, +sec.picShade));
  const placeOf = (it) => { const own = it && it.look && PLACES.includes(it.look.place) ? it.look : null;
    return { p: own ? own.place : PLACES.includes(sec.picPlace) ? sec.picPlace : '', media: (own && own.media) || (it && it.media) || '', shade: own && own.shade != null ? own.shade : secShade }; };
  const pic = (it, ratio, res) => (showPics && it.media ? mediaBox(cfg, it.media, { ratio, res }) : null);
  const cardPic = (it, ratio, res) => (placeOf(it).p ? null : pic(it, ratio, res)); // cards: the service's own picture place wins
  /* which service a card or button shows, for Edit on page (embed.js describePick → svcbuttons.js svcFromPick) */
  const tagSvc = (it, el, btn = '') => { if (el && el.dataset && it && it._cat) { el.dataset.svc = it._cat; if (btn) el.dataset.svcbtn = btn; } return el; };
  const dress = (it, el, ratio = 4 / 3) => {
    tagSvc(it, el);
    const { p, media, shade } = placeOf(it); if (!p || p === 'none' || !media || !el || !el.classList) return el;
    const box = mediaBox(cfg, media, { ratio, res: p === 'bg' ? 900 : 600 });
    if (p === 'bg') { el.classList.add('sv-bgp'); el.style.setProperty('--sv-shade', String(shade)); el.prepend(h('span', { class: 'sv-bgp-i', 'aria-hidden': 'true' }, box)); }
    else { const x = h('span', { class: 'sv-pp sv-pp-' + p }, box); if (p === 'before') el.prepend(x); else { const g = el.querySelector(':scope > .sv-go'); if (g) el.insertBefore(x, g); else el.append(x); } }
    return el;
  };
  const groupHead = (g) => {
    const x = icon(g.icon);
    if (!x && !plain(g.title) && !plain(g.text)) return null; // a group without a name (one level from the top, or inside a service's pop-up)
    return h('div', { class: 'sv-gh' }, x ? h('span', { class: 'sv-gic', html: x, style: svcColor(g) }) : null,
      h('div', { class: 'sv-gt' }, h('h3', { class: 'h3', text: g.title || '' }), g.text ? richText("p",{},g.text) : null));
  };
  const box = h('div', { class: 'sv sv-' + layout + ' n' + Math.min(groups.length, 4) });

  if (layout === 'tabs') { /* one tab per group; its services as cards with their sub-services as chips */
    const id = 'svt' + (++svTabN), bar = h('div', { class: 'sv-tabbar', role: 'tablist' }), panes = h('div', { class: 'sv-panes' });
    const tabs = [];
    const pick = (k, focus) => tabs.forEach((t, j) => { const on = j === k; t.b.setAttribute('aria-selected', String(on)); t.b.tabIndex = on ? 0 : -1; t.p.hidden = !on; if (on && focus) t.b.focus(); if (on && !t.seen) { t.seen = true; gsap.fromTo(t.p.querySelectorAll('.sv-card'), { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .5, stagger: .05, ease: ease(cfg) }); } });
    groups.forEach((g, k) => {
      const tree = serviceTree(g.items), more = tagSvc(g, buttonEl(cfg, g.button), 'more');
      const b = h('button', { type: 'button', role: 'tab', id: id + '-t' + k, 'aria-controls': id + '-p' + k, class: 'sv-tab' }, ic(g, 'sv-gic'), h('span', { text: g.title || '' }), h('small', { text: String(tree.length) }));
      const grid = h('div', { class: 'sv-cgrid' }, ...tree.map(({ item, subs }) => { const ph = cardPic(item, 4 / 3, 700);
        return h('div', { class: 'sv-card card' + (ph ? ' has-pic' : '') + (placeOf(item).p ? ' pl-' + placeOf(item).p : '') }, dress(item, go('div', item.action, 'sv-cardmain', ph, !ph ? ic(item) : null, words(item), arrow(item.action))), chips(subs)); }));
      const p = h('div', { class: 'sv-pane', role: 'tabpanel', id: id + '-p' + k, 'aria-labelledby': b.id }, g.text ? richText('p', { class: 'sv-pane-t' }, g.text) : null, grid, more ? h('div', { class: 'sv-more' }, more) : null);
      b.addEventListener('click', () => pick(k));
      b.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; e.preventDefault();
        const rtl = getComputedStyle(b).direction === 'rtl'; pick((k + (rtl ? -d : d) + groups.length) % groups.length, true); });
      tabs.push({ b, p, seen: k === 0 }); bar.append(b); panes.append(p);
    });
    pick(0); box.append(h('div', { 'data-rv': '' }, bar), panes);
  }

  if (layout === 'folders') { /* coloured folders on top of each other; the chosen one comes to the front with its cards */
    const id = 'svd' + (++svTabN), list = folderList(groups.map((group) => ({ group, tree: serviceTree(group.items) })), { colours: sec.folderColours }), key = 'dorma.folder.' + sec.id;
    const bar = h('div', { class: 'svf-tabs', role: 'tablist', 'aria-label': plain(sec.title) || ui('Services') }), body = h('div', { class: 'svf-body' }), root = h('div', { class: 'svf', 'data-rv': '' }, bar, body), tabs = [];
    const pick = (k, focus, keep = true) => { tabs.forEach((t, j) => { const on = j === k; t.b.setAttribute('aria-selected', String(on)); t.b.tabIndex = on ? 0 : -1; t.b.style.zIndex = on ? '' : String(9 - Math.min(8, Math.abs(j - k))); t.p.hidden = !on; });
      const f = list[k]; body.style.setProperty('--fc', f.color || null); body.style.setProperty('--fi', f.ink || null); if (!f.color) { body.style.removeProperty('--fc'); body.style.removeProperty('--fi'); }
      if (focus) tabs[k].b.focus(); if (keep) { try { sessionStorage.setItem(key, String(k)); } catch { /* storage blocked */ } gsap.fromTo(tabs[k].p.querySelectorAll('.sv-card'), { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .45, stagger: .04, ease: ease(cfg) }); } };
    list.forEach((f, k) => { const g = f.of, more = tagSvc(g, buttonEl(cfg, g.button), 'more') || (isAct(g.action) && plain(g.title) ? tagSvc(g, h('button', { type: 'button', class: 'more', html: esc(plain(g.title)) + ARROW_SVG, onclick: (e) => fire(g.action, e.currentTarget) }), 'more') : null);
      const b = h('button', { type: 'button', role: 'tab', id: id + '-t' + k, 'aria-controls': id + '-p' + k, class: 'svf-tab' }, ic({ ...g, iconColor: '' }, 'sv-gic'), h('span', { text: plain(g.title) || ui('More') })); if (f.color) { b.style.setProperty('--fc', f.color); b.style.setProperty('--fi', f.ink); }
      const grid = h('div', { class: 'sv-cgrid' }, ...f.tree.map(({ item, subs }) => { const ph = pic(item, 4 / 3, 600); return h('div', { class: 'sv-card card' + (ph ? ' has-pic' : '') }, tagSvc(item, go('div', item.action, 'sv-cardmain', ph, !ph ? ic(item) : null, words(item), arrow(item.action))), chips(subs)); }));
      const p = h('div', { class: 'svf-paper', role: 'tabpanel', id: id + '-p' + k, 'aria-labelledby': b.id }, showText && g.text ? richText('p', { class: 'sv-pane-t' }, g.text) : null, grid, more ? h('div', { class: 'sv-more' }, more) : null);
      b.addEventListener('click', () => { pick(k); if (bar.scrollWidth > bar.clientWidth) b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); });
      b.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; e.preventDefault(); const rtl = getComputedStyle(b).direction === 'rtl'; pick((k + (rtl ? -d : d) + list.length) % list.length, true); });
      tabs.push({ b, p }); bar.append(b); body.append(p); });
    let first = 0; try { first = Math.min(list.length - 1, Math.max(0, +sessionStorage.getItem(key) || 0)); } catch { /* storage blocked */ }
    if (list.length) { pick(first, false, false); box.append(root); }
  }
  if (layout === 'honeycomb') { /* hexagons around a middle one: the group (one honeycomb each), or the section's own middle (one for all) */
    const own = plain(sec.centre && sec.centre.label) ? sec.centre : null, sets = own ? [{ g: { title: own.label, action: own.action }, tree: groups.flatMap((g) => serviceTree(g.items)) }] : groups.map((g) => ({ g, tree: serviceTree(g.items) }));
    const cell = (tag, a, ...kids) => go(tag, a, '', h('span', { class: 'hxc-in' }, ...kids));
    sets.filter((s) => s.tree.length).forEach(({ g, tree }) => { const act = g.action || (g.button && g.button.action), mid = plain(g.title) ? tagSvc(g, cell('div', act, h('span', { class: 'hxc-t' }, ic({ ...g, iconColor: '' }, 'hxc-ic'), h('b', { text: g.title }), isAct(act) ? h('span', { class: 'hxc-go', html: ARROW_SVG }) : null))) : null;
      const cells = tree.map(({ item }) => { const ph = pic(item, 1.15, 700); return tagSvc(item, cell('div', item.action, ph, h('span', { class: 'hxc-t' }, !ph ? ic({ ...item, iconColor: '' }, 'hxc-ic') : null, h('b', { text: item.title || '' }), showText && item.text ? h('small', { text: plain(item.text) }) : null))); });
      box.append(h('article', { 'data-rv': '' }, combEl(cells, mid), !own && g.text && showText ? richText('p', { class: 'sv-hub-t' }, g.text) : null)); });
  }

  if (!['tabs', 'folders', 'honeycomb'].includes(layout)) groups.forEach((g, gi) => {
    const tree = serviceTree(g.items), more = tagSvc(g, buttonEl(cfg, g.button), 'more');
    if (layout === 'columns') {
      const ul = h('ul', { class: 'sv-rows' });
      tree.forEach(({ item, subs }) => [item, ...subs].forEach((it, k) => {
        ul.append(h('li', { class: k ? 'sub' : '' }, dress(it, go('div', it.action, 'sv-row', ic(it), words(it), arrow(it.action)), 1))); }));
      const gp = showPics && g.media ? h('figure', { class: 'sv-gpic' }, mediaBox(cfg, g.media, { ratio: 16 / 9, res: 900 })) : null;
      box.append(h('article', { class: 'sv-col', 'data-rv': '' }, gp, groupHead(g), ul, more ? h('div', { class: 'sv-more' }, more) : null));
    } else if (layout === 'cards') {
      const grid = h('div', { class: 'sv-cgrid' });
      tree.forEach(({ item, subs }) => { const ph = cardPic(item, 4 / 3, 700);
        grid.append(h('div', { class: 'sv-card card' + (ph ? ' has-pic' : '') + (placeOf(item).p ? ' pl-' + placeOf(item).p : '') }, dress(item, go('div', item.action, 'sv-cardmain', ph, !ph ? ic(item) : null, words(item), arrow(item.action))), chips(subs))); });
      box.append(h('div', { class: 'sv-group', 'data-rv': '' }, h('div', { class: 'sv-grow' }, groupHead(g), more), grid));
    } else if (layout === 'tiles') {
      const names = h('ul', { class: 'sv-names' }, ...tree.map(({ item }) => h('li', {}, tagSvc(item, go('span', item.action, 'sv-name', h('span', { text: item.title || '' }))))));
      const bg = showPics && g.media ? mediaBox(cfg, g.media, { ratio: 4 / 5, res: 1000 }) : null;
      const tile = h('article', { class: 'sv-tile' + (bg ? ' has-pic' : ''), 'data-rv': '' }, bg, h('div', { class: 'sv-tin' }, groupHead(g), names, more));
      if (more && isAct(g.button && g.button.action)) { tile.classList.add('clickable'); tile.addEventListener('click', (e) => { if (!e.target.closest('button')) runAction(cfg, g.button.action); }); }
      box.append(tile);
    } else if (layout === 'accordion') { /* an expandable list: a group opens to its services, each with its sub-services */
      const n = tree.reduce((k, t) => k + 1 + t.subs.length, 0);
      const d = h('details', { class: 'sv-acc-g', 'data-rv': '' },
        h('summary', { class: 'sv-acc-s' }, groupHead(g), h('span', { class: 'sv-acc-n', text: String(n) }), h('span', { class: 'sv-acc-x', 'aria-hidden': 'true' })),
        h('div', { class: 'sv-acc-b' }, ...tree.map(({ item, subs }) => h('div', { class: 'sv-acc-row' }, dress(item, go('div', item.action, 'sv-row', ic(item), words(item), arrow(item.action)), 1), chips(subs))),
          more ? h('div', { class: 'sv-more' }, more) : null));
      d.open = gi === 0 && !sec.allClosed;
      d.addEventListener('toggle', () => { if (d.open) gsap.fromTo(d.querySelectorAll('.sv-acc-row'), { x: 10, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: .4, stagger: .04, ease: ease(cfg) }); });
      box.append(d);
    } else if (layout === 'hub') { /* hub and spokes: the group in the middle, its services around it */
      const n = Math.max(tree.length, 1), R = 38;
      const spokes = tree.map((_, k) => { const a = (-90 + (360 / n) * k) * Math.PI / 180; return { x: 50 + R * Math.cos(a), y: 50 + R * Math.sin(a), ix: 50 + 18 * Math.cos(a), iy: 50 + 18 * Math.sin(a) }; });
      const svg = '<svg class="sv-hub-l" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + spokes.map((p) => '<line x1="' + p.ix.toFixed(2) + '" y1="' + p.iy.toFixed(2) + '" x2="' + p.x.toFixed(2) + '" y2="' + p.y.toFixed(2) + '" pathLength="1"/>').join('') + '<circle cx="50" cy="50" r="' + R + '" pathLength="1"/></svg>';
      const ring = h('ul', { class: 'sv-hub-r' }, ...tree.map(({ item, subs }, k) => h('li', { style: '--x:' + spokes[k].x.toFixed(2) + '%;--y:' + spokes[k].y.toFixed(2) + '%' },
        go('div', item.action, 'sv-hub-p', ic(item), h('b', { text: item.title || '' })),
        subs.length ? h('small', { class: 'sv-hub-s', text: subs.map((x) => x.title || '').join(' · ') }) : null)));
      const centre = h('div', { class: 'sv-hub-c' }, ic(g, 'sv-gic'), h('h3', { class: 'h3', text: g.title || '' }), more);
      box.append(h('article', { class: 'sv-hub' + (n > 8 ? ' many' : ''), 'data-rv': '' }, h('div', { class: 'sv-hub-map', html: svg }, centre, ring), g.text ? richText('p', { class: 'sv-hub-t' }, g.text) : null));
    } else if (layout === 'mosaic') { /* a mosaic of picture cards; hovering (or tapping on phones) shows its line and sub-services */
      const grid = h('div', { class: 'sv-mos' + (tree.length >= 4 ? ' has-big' : '') });
      tree.forEach(({ item, subs }) => { const ph = pic(item, 1, 900);
        grid.append(h('article', { class: 'sv-mos-i' + (ph ? ' has-pic' : '') }, ph, tagSvc(item, go('div', item.action, 'sv-mos-m', h('span', { class: 'sv-mos-h' }, !ph ? ic(item) : null, h('b', { text: item.title || '' }), arrow(item.action)))),
          (showText && item.text) || subs.length ? h('div', { class: 'sv-mos-o' }, showText && item.text ? richText('small', {}, item.text) : null, chips(subs)) : null)); });
      box.append(h('div', { class: 'sv-group', 'data-rv': '' }, h('div', { class: 'sv-grow' }, groupHead(g), more), grid));
    } else if (layout === 'wide') { /* wide cards: the picture beside the words, two or three across on a wide screen */
      const grid = h('div', { class: 'sv-wgrid' });
      tree.forEach(({ item, subs }) => { const ph = pic(item, 4 / 3, 800);
        grid.append(h('div', { class: 'sv-wd card' + (ph ? ' has-pic' : '') },
          tagSvc(item, go('div', item.action, 'sv-wide-m', ph, h('span', { class: 'sv-wide-b' }, ic(item), words(item), arrow(item.action)))), chips(subs))); });
      box.append(h('div', { class: 'sv-group', 'data-rv': '' }, h('div', { class: 'sv-grow' }, groupHead(g), more), grid));
    } else if (layout === 'zigzag') { /* rows that alternate: the picture on one side, the words on the other */
      const rows = h('div', { class: 'sv-zzl' });
      tree.forEach(({ item, subs }, k) => { const ph = pic(item, 4 / 3, 1100);
        rows.append(h('article', { class: 'sv-zz' + (k % 2 ? ' flip' : '') + (ph ? ' has-pic' : '') },
          ph ? h('div', { class: 'sv-zz-p' }, ph) : null,
          h('div', { class: 'sv-zz-t' }, h('span', { class: 'sv-zz-n', text: pad(k + 1), 'aria-hidden': 'true' }),
            go('div', item.action, 'sv-zz-h', ic(item), h('b', { text: item.title || '' }), arrow(item.action)),
            showText && item.text ? richText('p', { class: 'sv-zz-l' }, item.text) : null, chips(subs)))); });
      box.append(h('div', { class: 'sv-group', 'data-rv': '' }, h('div', { class: 'sv-grow' }, groupHead(g), more), rows));
    } else if (layout === 'feature') { /* one big feature card (the first service) and the others as small cards beside it */
      const grid = h('div', { class: 'sv-fgrid' + (tree.length > 2 ? ' has-big' : '') });
      tree.forEach(({ item, subs }, k) => { const big = k === 0 && tree.length > 2, ph = big ? pic(item, 1, 1200) : null;
        grid.append(h('article', { class: 'sv-feat' + (big ? ' big' : '') + (ph ? ' has-pic' : '') },
          ph ? h('span', { class: 'sv-feat-i', 'aria-hidden': 'true' }, ph) : null,
          tagSvc(item, go('div', item.action, 'sv-feat-m', h('span', { class: 'sv-feat-b' }, ic(item), words(item), arrow(item.action)))), chips(subs))); });
      box.append(h('div', { class: 'sv-group', 'data-rv': '' }, h('div', { class: 'sv-grow' }, groupHead(g), more), grid));
    } else if (layout === 'panels') { /* tall picture panels side by side; the one under the pointer opens to show its words */
      const row = h('div', { class: 'sv-pnl' }), on = (k) => [...row.children].forEach((x, j) => x.classList.toggle('on', j === k));
      tree.forEach(({ item, subs }, k) => { const ph = pic(item, 3 / 4, 1000);
        const p = h('article', { class: 'sv-pn' + (k === 0 ? ' on' : '') + (ph ? ' has-pic' : ''), tabindex: '0' },
          ph ? h('span', { class: 'sv-pn-i', 'aria-hidden': 'true' }, ph) : null,
          h('div', { class: 'sv-pn-b' }, tagSvc(item, go('div', item.action, 'sv-pn-h', ic(item), h('b', { text: item.title || '' }), arrow(item.action))),
            (showText && item.text) || subs.length ? h('div', { class: 'sv-pn-x' }, showText && item.text ? richText('p', {}, item.text) : null, chips(subs)) : null));
        p.addEventListener('pointerenter', () => on(k)); p.addEventListener('focusin', () => on(k)); p.addEventListener('click', () => on(k)); row.append(p); });
      box.append(h('div', { class: 'sv-group', 'data-rv': '' }, h('div', { class: 'sv-grow' }, groupHead(g), more), row));
    } else if (layout === 'numbers') { /* a numbered list in columns with hairlines between, no pictures */
      const ol = h('ol', { class: 'sv-numl' });
      tree.forEach(({ item, subs }, k) => ol.append(h('li', { class: 'sv-num' }, h('span', { class: 'sv-num-n', text: pad(k + 1), 'aria-hidden': 'true' }),
        h('div', { class: 'sv-num-b' }, go('div', item.action, 'sv-num-h', ic(item), h('b', { text: item.title || '' }), arrow(item.action)),
          showText && item.text ? richText('p', { class: 'sv-num-t' }, item.text) : null, chips(subs)))));
      box.append(h('div', { class: 'sv-group', 'data-rv': '' }, h('div', { class: 'sv-grow' }, groupHead(g), more), ol));
    } else { /* index: big names in a list; the picture of the one under the pointer shows beside it */
      const view = h('div', { class: 'sv-idx-v', 'aria-hidden': 'true' }), list = h('ol', { class: 'sv-idx-l' });
      const show = (k) => [...view.children].forEach((x, j) => x.classList.toggle('on', j === k));
      tree.forEach(({ item, subs }, k) => { const ph = pic(item, 4 / 5, 900); view.append(ph || h('span', { class: 'sv-idx-e' }, ic(item, 'sv-gic')));
        const li = h('li', { class: 'sv-idx-i' }, go('div', item.action, 'sv-idx-m', ic(item), h('b', { text: item.title || '' }), arrow(item.action)),
          showText && item.text ? richText('small', { class: 'sv-idx-t' }, item.text) : null, chips(subs));
        li.addEventListener('pointerenter', () => show(k)); li.addEventListener('focusin', () => show(k)); list.append(li); });
      show(0);
      box.append(h('div', { class: 'sv-group', 'data-rv': '' }, h('div', { class: 'sv-grow' }, groupHead(g), more), h('div', { class: 'sv-idx' }, list, view)));
    }
  });

  /* the panels "Opens right here" shows, one per service (hidden until its card is pressed) */
  const hereItems = []; groups.forEach((g) => (g.items || []).forEach((it) => { if (it && !it.hidden && it.action && it.action.type === 'here') hereItems.push(it); }));
  if (hereItems.length) {
    hereBox = h('div', { class: 'sv-here' }); hereBox.hidden = true;
    const all = groups.flatMap((g) => serviceTree(g.items));
    hereItems.forEach((it) => {
      const own = (all.find((t) => t.item === it) || {}).subs || [];
      const subs = own.length ? own : (it.kids || []); // the level below, when the section shows fewer levels
      const pics = (it.pics || []).filter(Boolean);
      const close = h('button', { type: 'button', class: 'sv-here-x', 'aria-label': ui('Close'), html: '&times;', onclick: () => { hereBox.hidden = true; } });
      const page = it.page ? tagSvc(it, buttonEl(cfg, { label: it.pageLabel || '→', action: { type: 'page', target: it.page } }), 'page') : null;
      hereBox.append(h('article', { class: 'sv-hd', 'data-svd': it.action.target, hidden: '' }, close,
        h('div', { class: 'sv-hd-t' }, ic(it, 'sv-gic'), h('h3', { class: 'h3', text: it.title || '' })),
        it.line || it.text ? richText('p', { class: 'sv-hd-l' }, it.line || it.text) : null,
        pics.length ? h('div', { class: 'sv-hd-p' }, ...pics.map((m) => mediaBox(cfg, m, { ratio: 1, res: 500 }))) : null,
        chips(subs), page ? h('div', { class: 'sv-more' }, page) : null));
    });
  }
  w.append(box); if (hereBox) w.append(hereBox);
  if (layout === 'hub') { /* the spokes draw themselves when the map comes into view */
    const hubs = [...box.querySelectorAll('.sv-hub')];
    if (typeof IntersectionObserver === 'undefined') hubs.forEach((x) => x.classList.add('rv-in'));
    else { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('rv-in'); io.unobserve(e.target); } }), { threshold: .25 }); hubs.forEach((x) => io.observe(x)); }
  }
  const s = h('section', { class: 'sec sv-sec' }, w);
  s._seq = { timing: sec.timing, parts: [['flow', { el: box, play: (_, at) => gsap.fromTo(box.children, { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .8, ease: ease(cfg), delay: at, stagger: .12 }) }, .15]] };
  return s;
}
