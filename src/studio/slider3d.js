/* ================= 3D SLIDER (Swiper) · SITE =================
   Section type slider3d: pictures (with a title, a line and a click each) in a touch-friendly slider with a 3D effect:
   coverflow, a stack of cards, a turning cube, flip, fly in from the side, fade, or several side by side.
   Slides come from the list in the studio, from Library categories, or from the latest news posts. A click can enlarge
   the picture in the full-screen viewer (viewer.js). Swiper loads only on pages with this section; until then (and on
   pre-rendered pages) the slides show as a plain row that can be scrolled sideways. Arabic slides run right to left.
   Settings: data.js SECTION_TYPES.slider3d; rules: motionlibs.js sliderOptions. */
import './slider3d.css';
import { h, ui, mediaBox, mediaItem, mediaUrl, eyebrowEl, emphasize, runAction, plain, reduce, captionShown, fmtDate, categoryLabel } from './core';
import { galleryPhotos } from './blocks';
import { sliderOptions } from './motionlibs';
import { picLabel } from './piclabelsite';
import { openViewer, viewerWanted } from './viewer';

let lib = null;
const load = () => lib || (lib = Promise.all([import('swiper'), import('swiper/modules'), import('swiper/css'), import('swiper/css/effect-coverflow'), import('swiper/css/effect-cube'), import('swiper/css/effect-cards'), import('swiper/css/effect-flip'), import('swiper/css/effect-creative'), import('swiper/css/effect-fade'), import('swiper/css/navigation'), import('swiper/css/pagination')])
  .then(([s, m]) => ({ Swiper: s.default, modules: [m.Navigation, m.Pagination, m.Autoplay, m.Keyboard, m.A11y, m.EffectCoverflow, m.EffectCube, m.EffectCards, m.EffectFlip, m.EffectCreative, m.EffectFade] })));
const ratioCss = (r) => (/^\d+\/\d+$/.test(String(r || '')) ? String(r).replace('/', ' / ') : '4 / 3');
const ratioNum = (r) => { const m = /^(\d+)\/(\d+)$/.exec(String(r || '')); return m ? +m[1] / +m[2] : 4 / 3; };
const isAct = (a) => !!(a && a.type && a.type !== 'none');

/** The slides to show: [{media, title, text, action, href, caption}]. */
export function sliderSlides(cfg, sec, posts = []) {
  const lim = Math.max(0, +sec.limit || 0);
  if (sec.source === 'library') return galleryPhotos(cfg, { ...sec, source: 'library', limit: lim || 12 }).filter((p) => p.m && p.m.kind === 'image').map((p) => ({ media: p.media, title: '', text: '', caption: captionShown(cfg, p.media) ? plain(p.caption) : '' }));
  if (sec.source === 'news') return (posts || []).filter((p) => p && p.cover).slice(0, lim || 8).map((p) => ({ media: p.cover, title: plain(p.title), text: [categoryLabel(cfg, p.category), fmtDate(p.date)].filter(Boolean).join(' · '), href: '#post/' + encodeURIComponent(p.slug || p.id), caption: '' }));
  return (sec.items || []).filter((x) => x && !x.hidden && x.media).map((x) => ({ media: x.media, title: plain(x.title), text: plain(x.text), action: x.action, caption: '' }));
}

export function slider3dSection(cfg, sec, { posts = [], dispose = () => {}, preview = false } = {}) {
  const slides = sliderSlides(cfg, sec, posts);
  const w = h('div', { class: 'wrap' });
  const head = h('div', { class: 's3-head', 'data-rv': '' }); const eb = eyebrowEl('', sec.eyebrow); if (eb) head.append(eb);
  if (sec.title) head.append(h('h2', { class: 'h2', text: sec.title }));
  if (sec.text) head.append(h('p', { class: 'lede', html: emphasize(sec.text) }));
  if (head.children.length) w.append(head);
  const section = h('section', { class: 'sec s3-sec' }, w);
  if (!slides.length) { w.append(h('p', { class: 'lede', text: ui('Photos are on the way.') })); return section; }
  const effect = sliderOptions(sec).effect;
  const box = h('div', { class: 'swiper s3 fx-' + effect + (sec.round === false ? '' : ' round'), role: 'region', 'aria-roledescription': 'carousel', 'aria-label': plain(sec.title) || ui('Slides') });
  box.style.setProperty('--s3-ratio', ratioCss(sec.ratio));
  const hgt = Math.max(0, Math.min(1200, +sec.height || 0)); if (hgt) box.style.setProperty('--s3-h', hgt + 'px');
  box.style.setProperty('--s3-per', String(Math.max(1, Math.min(5, +sec.perView || 3))));
  const wrapper = h('div', { class: 'swiper-wrapper' });
  const viewList = slides.map((s) => { const m = mediaItem(cfg, s.media); return m && m.kind === 'image' && mediaUrl(m) ? { src: mediaUrl(m), w: m.w, h: m.h, alt: plain(m.alt) || s.title, caption: s.caption || s.title } : { type: 'other' }; });
  const canEnlarge = sec.enlarge !== false && viewerWanted(cfg, viewList);
  slides.forEach((s, i) => {
    const pic = mediaBox(cfg, s.media, { ratio: ratioNum(sec.ratio), res: 1200 });
    const txt = sec.captions !== false && (s.title || s.text || s.caption) ? h('div', { class: 's3-txt' }, s.title ? h('h3', { class: 's3-t', text: s.title }) : s.caption ? h('p', { class: 's3-t', text: s.caption }) : null, s.text ? h('p', { class: 's3-x', text: s.text }) : null) : null;
    const go = s.href ? 'link' : isAct(s.action) ? 'act' : canEnlarge ? 'zoom' : '';
    const el = h(go === 'link' ? 'a' : go ? 'button' : 'div', { class: 's3-card', href: go === 'link' ? s.href : null, type: go && go !== 'link' ? 'button' : null, 'aria-label': go === 'zoom' ? (s.title || s.caption || ui('Photo')) + ' · ' + ui('Enlarge') : null }, pic, txt, picLabel(cfg, s.media, { preview }));
    if (go === 'act') el.addEventListener('click', () => runAction(cfg, s.action));
    if (go === 'zoom') el.addEventListener('click', () => { if (!box._moved) openViewer(cfg, viewList, i); });
    wrapper.append(h('div', { class: 'swiper-slide', 'aria-label': (i + 1) + ' / ' + slides.length }, el));
  });
  box.append(wrapper);
  const nav = sec.arrows !== false && slides.length > 1, dots = sec.dots !== false && slides.length > 1;
  const prev = nav ? h('button', { class: 's3-arrow prev', type: 'button', 'aria-label': ui('Previous slide') }) : null;
  const next = nav ? h('button', { class: 's3-arrow next', type: 'button', 'aria-label': ui('Next slide') }) : null;
  const pag = dots ? h('div', { class: 'swiper-pagination s3-dots' }) : null;
  w.append(h('div', { class: 's3-stage' }, box, prev, next)); if (pag) w.append(pag); // append(null) would print "null"
  // Start Swiper once the section is near the screen (it is not needed before).
  let sw = null, dead = false;
  const start = () => load().then(({ Swiper, modules }) => {
    if (dead || !box.isConnected) return;
    const rtl = document.documentElement.dir === 'rtl';
    if (rtl) box.dir = 'rtl';
    const o = sliderOptions(sec, { rtl, count: slides.length, reduce });
    sw = new Swiper(box, { ...o, modules, navigation: nav ? { prevEl: prev, nextEl: next } : false, pagination: dots ? { el: pag, clickable: true, dynamicBullets: false } : false,
      a11y: { enabled: true, prevSlideMessage: ui('Previous slide'), nextSlideMessage: ui('Next slide') } });
    // A drag is not a click: don't enlarge a picture the visitor just swiped past.
    sw.on('touchMove', () => { box._moved = true; }); sw.on('touchEnd', () => setTimeout(() => { box._moved = false; }, 60));
    section.classList.add('s3-on');
  }).catch((e) => console.warn('3D slider could not load', e));
  if (typeof IntersectionObserver === 'undefined') requestAnimationFrame(start);
  else { const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); start(); } }, { rootMargin: '300px 0px' }); requestAnimationFrame(() => io.observe(section)); dispose(() => io.disconnect()); }
  dispose(() => { dead = true; if (sw) { try { sw.destroy(true, true); } catch (e) { /* gone */ } } });
  return section;
}
