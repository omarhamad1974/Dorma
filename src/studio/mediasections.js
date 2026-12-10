/* ================= VIDEO AND SERVICES SECTIONS · SITE =================
   - picSplit: how much of an image-and-text row the picture takes (1/3, 2/5, 1/2, 3/5, 2/3), for Chapters, Division,
     About and Image and text. On phones the two always stack (styles in mediasections.css).
   - Video (YouTube): a cover picture with a play button. YouTube's player (youtube-nocookie.com) loads only when the
     visitor presses play, so the page stays fast and nothing is sent to YouTube before that. Size, shape, align, caption.
   - Services: groups (e.g. Agency, Print & Production), each with its services. Three layouts: columns, cards, tiles.
     A service can be a sub-service of the one above it. Saved as a block, it shows the same list anywhere.
   Settings: data.js SECTION_TYPES (video, services); templates: blocks.js; studio previews: typepick.js. */
import './mediasections.css';
import { gsap } from 'gsap';
import { h, ui, richText, ease, mediaNode, mediaItem, mediaBox, captionFor, eyebrowEl, emphasize, buttonEl, runAction, iconSvg, ARROW_SVG, plain } from './core';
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
  // Cover: the studio's picture, else YouTube's own still (lazy, so it costs nothing below the fold).
  let cover = null;
  if (sec.cover && mediaItem(cfg, sec.cover)) { cover = mediaNode(cfg, sec.cover, { w: 1600, hh: Math.round(1600 / ar) }); }
  if (!cover) { cover = h('img', { src: thumbUrl(id, ar >= 1 ? 'max' : 'hq'), alt: '', loading: 'lazy', decoding: 'async' });
    cover.addEventListener('error', () => { if (!cover.src.includes('hqdefault')) cover.src = thumbUrl(id, 'hq'); }, { once: true });
    // maxresdefault is not made for every video: YouTube then sends a tiny 120px grey picture instead of an error.
    cover.addEventListener('load', () => { if (cover.naturalWidth && cover.naturalWidth <= 120 && !cover.src.includes('hqdefault')) cover.src = thumbUrl(id, 'hq'); }); }
  cover.classList.add('vid-cover');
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

/* a service's own colour (Pages and content → Services, servicelook.js sets it.iconColor) */
const svcColor = (it) => (/^#[\da-f]{3,8}$/i.test((it && it.iconColor) || '') ? 'color:' + it.iconColor : null);
export function servicesSection(cfg, sec) {
  const layout = ['columns', 'cards', 'tiles'].includes(sec.layout) ? sec.layout : 'columns';
  const showText = sec.showText !== false, showIcons = sec.showIcons !== false, showPics = !!sec.showPics;
  const groups = (sec.groups || []).filter((g) => g && typeof g === 'object' && !g.hidden);
  const w = h('div', { class: 'wrap' }), top = head(sec, 'sv-head'); if (top) w.append(top);
  const icon = (id) => (showIcons && id ? iconSvg(cfg, id) : '');
  const go = (tag, a, cls, ...kids) => isAct(a) ? h('button', { type: 'button', class: cls, onclick: (e) => { e.stopPropagation(); runAction(cfg, a); } }, ...kids) : h(tag, { class: cls }, ...kids);
  const arrow = (a) => (isAct(a) ? h('span', { class: 'sv-go', html: ARROW_SVG }) : null);
  const groupHead = (g) => {
    const ic = icon(g.icon);
    return h('div', { class: 'sv-gh' }, ic ? h('span', { class: 'sv-gic', html: ic, style: svcColor(g) }) : null,
      h('div', { class: 'sv-gt' }, h('h3', { class: 'h3', text: g.title || '' }), g.text ? richText("p",{},g.text) : null));
  };
  const box = h('div', { class: 'sv sv-' + layout + ' n' + Math.min(groups.length, 4) });

  groups.forEach((g) => {
    const tree = serviceTree(g.items), more = buttonEl(cfg, g.button);
    if (layout === 'columns') {
      const ul = h('ul', { class: 'sv-rows' });
      tree.forEach(({ item, subs }) => [item, ...subs].forEach((it, k) => { const ic = icon(it.icon);
        ul.append(h('li', { class: k ? 'sub' : '' }, go('div', it.action, 'sv-row', ic ? h('span', { class: 'sv-ic', html: ic, style: svcColor(it) }) : null,
          h('span', { class: 'sv-t' }, h('b', { text: it.title || '' }), showText && it.text ? richText('small',{},it.text) : null), arrow(it.action)))); }));
      const pic = showPics && g.media ? h('figure', { class: 'sv-gpic' }, mediaBox(cfg, g.media, { ratio: 16 / 9, res: 900 })) : null;
      box.append(h('article', { class: 'sv-col', 'data-rv': '' }, pic, groupHead(g), ul, more ? h('div', { class: 'sv-more' }, more) : null));
    } else if (layout === 'cards') {
      const grid = h('div', { class: 'sv-cgrid' });
      tree.forEach(({ item, subs }) => { const ic = icon(item.icon), pic = showPics && item.media ? mediaBox(cfg, item.media, { ratio: 4 / 3, res: 700 }) : null;
        const chips = subs.length ? h('div', { class: 'sv-subs' }, ...subs.map((x) => go('span', x.action, 'sv-chip', h('span', { text: x.title || '' })))) : null;
        grid.append(h('div', { class: 'sv-card card' + (pic ? ' has-pic' : '') }, go('div', item.action, 'sv-cardmain', pic, ic && !pic ? h('span', { class: 'sv-ic', html: ic, style: svcColor(item) }) : null,
          h('span', { class: 'sv-t' }, h('b', { text: item.title || '' }), showText && item.text ? richText('small',{},item.text) : null), arrow(item.action)), chips)); });
      box.append(h('div', { class: 'sv-group', 'data-rv': '' }, h('div', { class: 'sv-grow' }, groupHead(g), more), grid));
    } else {
      const names = h('ul', { class: 'sv-names' }, ...tree.map(({ item }) => h('li', {}, go('span', item.action, 'sv-name', h('span', { text: item.title || '' })))));
      const bg = showPics && g.media ? mediaBox(cfg, g.media, { ratio: 4 / 5, res: 1000 }) : null;
      const tile = h('article', { class: 'sv-tile' + (bg ? ' has-pic' : ''), 'data-rv': '' }, bg, h('div', { class: 'sv-tin' }, groupHead(g), names, more));
      if (more && isAct(g.button && g.button.action)) { tile.classList.add('clickable'); tile.addEventListener('click', (e) => { if (!e.target.closest('button')) runAction(cfg, g.button.action); }); }
      box.append(tile);
    }
  });
  w.append(box);
  const s = h('section', { class: 'sec sv-sec' }, w);
  s._seq = { timing: sec.timing, parts: [['flow', { el: box, play: (_, at) => gsap.fromTo(box.children, { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .8, ease: ease(cfg), delay: at, stagger: .12 }) }, .15]] };
  return s;
}
