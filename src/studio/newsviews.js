/* ================= NEWS: SLIDER, NEWS PAGE AND RELATED POSTS · SITE =================
   A Blog posts section has four styles (Pages → the section → Style):
     grid      cards (as before)              list      a plain list (as before)
     slider    one story at a time, big picture, with an effect between stories (made for the Home page)
     magazine  a news page: the featured story with the latest beside it, then a row per category, then earlier posts
   An article page (#post/<slug>) ends with related posts (same category first, then shared tags) and the
   previous and next story.
   Settings: data.js SECTION_TYPES.blog; templates: blocks.js (group "News"); styles: newsviews.css.
   Which posts go where: news.js (pure, tested in tests/news.test.ts). */
import './newsviews.css';
import { gsap } from 'gsap';
import { EFFECTS, sliderPosts, magazinePlan, relatedPosts, neighbours, readMinutes } from './news';
import { picLabel } from './piclabelsite';
import { h, ui, LANG, ARROW_SVG, fmtDate, categoryLabel, mediaBox, mediaNode, overlayEl, captionEl, reduce } from './core';

/* ---------- words (Arabic kept here, so this file stands on its own) ---------- */
const AR = {
  'Read the story': 'اقرأ المزيد', 'Latest': 'الأحدث', 'Featured': 'مميز', 'See all': 'عرض الكل', 'Earlier posts': 'مقالات سابقة',
  'Related posts': 'مقالات ذات صلة', 'Previous story': 'المقال السابق', 'Next story': 'المقال التالي', 'More': 'المزيد',
  'Pause': 'إيقاف مؤقت', 'Play': 'تشغيل', 'Previous story slide': 'الخبر السابق', 'Next story slide': 'الخبر التالي', 'News': 'الأخبار',
  'min read': 'دقائق قراءة', 'New posts are on the way.': 'مقالات جديدة قريبًا.', 'All posts': 'كل المقالات', 'Other news': 'أخبار أخرى'
};
const t = (s) => (LANG.cur === 'ar' ? AR[s] || ui(s) : s);
const P = (v) => (v && typeof v === 'object' ? v.en || v.ar || '' : String(v ?? ''));
const slugOf = (p) => p.slug || p.id;
const href = (p) => '#post/' + encodeURIComponent(slugOf(p));

/* ---------- small parts ---------- */
const metaLine = (cfg, p) => captionEl([fmtDate(p.date), categoryLabel(cfg, p.category)].filter(Boolean));
function storyCard(cfg, p, cls = '') {
  return h('a', { class: 'card post-card nw-card' + (cls ? ' ' + cls : ''), href: href(p), 'data-cat': p.category || '', 'data-rv': '' },
    mediaBox(cfg, p.cover, { ratio: 16 / 10, res: 800 }), metaLine(cfg, p), h('h3', { class: 'h3', text: p.title || '' }),
    p.excerpt ? h('p', { class: 'nw-ex', text: p.excerpt }) : null);
}
function rowItem(cfg, p) {
  const th = h('span', { class: 'nw-th' }); const n = mediaNode(cfg, p.cover, { w: 320, hh: 220 }); if (n) th.append(n);
  return h('a', { class: 'nw-row', href: href(p) }, th, h('span', { class: 'nw-row-t' }, metaLine(cfg, p), h('b', { text: p.title || '' })));
}
const empty = (w) => { w.append(h('p', { class: 'lede', text: t('New posts are on the way.') })); return h('section', { class: 'sec' }, w); };
function header(sec, n) {
  const head = h('div', { class: 'head-row', 'data-rv': '' }, h('h2', { class: 'h2', text: sec.title || '' }));
  if (n != null && sec.count !== false) head.append(h('span', { class: 'mono', html: `<b>${n}</b> ${ui('posts')}` }));
  return head;
}

/* ---------- slider ---------- */
/**
 * opts.onDispose(fn): called with a clean-up for timers and listeners when the page changes.
 * opts.blogHome: the page id of the News page (for "See all").
 */
export function newsSlider(cfg, sec, posts, { onDispose = () => {}, blogHome = '', preview = false } = {}) {
  const list = sliderPosts(posts, sec), w = h('div', { class: 'wrap' });
  if (sec.title || sec.eyebrow) {
    const head = h('div', { class: 'head-row nw-head', 'data-rv': '' }, h('h2', { class: 'h2', text: sec.title || '' }));
    if (blogHome && sec.seeAll !== false) head.append(h('a', { class: 'more', href: '#' + blogHome, html: t('See all') + ARROW_SVG }));
    w.append(head);
  }
  if (!list.length) return empty(w);
  const rtl = document.documentElement.dir === 'rtl';
  const size = ['s', 'm', 'l'].includes(sec.height) ? sec.height : 'm';
  const box = h('div', { class: 'nw-slider nh-' + size + (sec.thumbs === false ? ' no-thumbs' : ''), role: 'region', 'aria-roledescription': 'carousel', 'aria-label': sec.title || t('News'), tabindex: '0' });
  const stage = h('div', { class: 'nw-stage' });
  const slides = list.map((p, i) => {
    const pic = h('div', { class: 'nw-pic' }); const n = mediaNode(cfg, p.cover, { w: 1600, hh: 900 }); if (n) pic.append(n); const ov = overlayEl(cfg, p.cover); if (ov) pic.append(ov);
    const txt = h('div', { class: 'nw-txt' },
      h('p', { class: 'nw-kick' }, ...[categoryLabel(cfg, p.category), fmtDate(p.date)].filter(Boolean).map((x) => h('span', { text: x }))),
      h('h3', { class: 'nw-title', text: p.title || '' }),
      sec.excerpt !== false && p.excerpt ? h('p', { class: 'nw-sum', text: p.excerpt }) : null,
      h('a', { class: 'more nw-go', href: href(p), html: t('Read the story') + ARROW_SVG }));
    return h('article', { class: 'nw-slide' + (i ? '' : ' on'), 'aria-roledescription': 'slide', 'aria-label': (i + 1) + ' / ' + list.length, 'aria-hidden': i ? 'true' : 'false' }, pic, h('div', { class: 'nw-shade' }), txt, picLabel(cfg, p.cover, { preview }));
  });
  stage.append(...slides);
  const bar = h('i', { class: 'nw-bar' }), track = h('span', { class: 'nw-track', 'aria-hidden': 'true' }, bar);
  const prev = h('button', { class: 'nw-arrow prev', type: 'button', 'aria-label': t('Previous story slide'), html: ARROW_SVG });
  const next = h('button', { class: 'nw-arrow next', type: 'button', 'aria-label': t('Next story slide'), html: ARROW_SVG });
  const auto = sec.autoplay !== false && !reduce && list.length > 1;
  const pause = h('button', { class: 'nw-pause', type: 'button', 'aria-label': t('Pause'), hidden: !auto, html: '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>' });
  const thumbs = h('div', { class: 'nw-thumbs', role: 'tablist' });
  const tabs = list.map((p, i) => { const b = h('button', { class: 'nw-tab' + (i ? '' : ' on'), type: 'button', role: 'tab', 'aria-selected': i ? 'false' : 'true' }, h('small', { text: fmtDate(p.date) }), h('span', { text: p.title || '' })); b.addEventListener('click', () => go(i)); thumbs.append(b); return b; });
  stage.append(track);
  box.append(stage);
  if (list.length > 1) { if (sec.arrows !== false) box.append(h('div', { class: 'nw-ctrl' }, prev, pause, next)); if (sec.thumbs !== false) box.append(thumbs); }
  w.append(box);

  const dur = Math.max(2, +sec.duration || 6), speed = Math.max(.3, Math.min(3, +sec.speed || 1.1));
  let idx = 0, busy = false, timer = null, paused = !auto, n = 0, kb = null, barTw = null;
  const effectFor = () => (sec.effect === 'mix' ? EFFECTS[n++ % EFFECTS.length] : EFFECTS.includes(sec.effect) ? sec.effect : 'fade');
  function textIn(s) {
    const parts = s.querySelectorAll('.nw-kick, .nw-title, .nw-sum, .nw-go');
    if (reduce) { gsap.set(parts, { autoAlpha: 1, y: 0 }); return; }
    gsap.fromTo(parts, { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, duration: .8, ease: 'power3.out', stagger: .12, delay: speed * .35 });
  }
  function kenBurns(s) {
    if (kb) kb.kill(); const m = s.querySelector('.nw-pic > :is(img,canvas,video)'); if (!m || reduce) return;
    kb = gsap.fromTo(m, { scale: 1.02 }, { scale: 1.12, duration: dur + speed + 2, ease: 'none' });
  }
  function runBar() {
    if (barTw) barTw.kill(); gsap.set(bar, { scaleX: 0 });
    if (!paused) barTw = gsap.to(bar, { scaleX: 1, duration: dur, ease: 'none' });
  }
  function schedule() { clearTimeout(timer); runBar(); if (paused) return; if (held || !visible) { if (barTw) barTw.pause(); return; } timer = setTimeout(() => go(idx + 1, 1), dur * 1000); }
  function go(to, dir) {
    to = (to + slides.length) % slides.length; if (to === idx || busy) return;
    dir = dir || (to > idx ? 1 : -1); const out = slides[idx], inn = slides[to], fx = effectFor(), sx = rtl ? -dir : dir;
    busy = true; tabs[idx].classList.remove('on'); tabs[idx].setAttribute('aria-selected', 'false'); tabs[to].classList.add('on'); tabs[to].setAttribute('aria-selected', 'true');
    out.setAttribute('aria-hidden', 'true'); inn.setAttribute('aria-hidden', 'false');
    inn.classList.add('on'); gsap.set(inn, { zIndex: 2, autoAlpha: 1, clearProps: 'transform,clipPath' }); gsap.set(out, { zIndex: 1 });
    gsap.set(inn.querySelectorAll('.nw-kick, .nw-title, .nw-sum, .nw-go'), { autoAlpha: 0 });
    const done = () => { out.classList.remove('on'); gsap.set(out, { clearProps: 'all' }); gsap.set(inn, { clearProps: 'zIndex,transform,clipPath' }); inn.querySelectorAll('.nw-blind').forEach((b) => b.remove()); busy = false; };
    gsap.to(out.querySelectorAll('.nw-kick, .nw-title, .nw-sum, .nw-go'), { autoAlpha: 0, y: -14, duration: Math.min(.35, speed * .3), ease: 'power2.in', stagger: .03 });
    idx = to; kenBurns(inn); textIn(inn); schedule();
    if (reduce) { gsap.fromTo(inn, { autoAlpha: 0 }, { autoAlpha: 1, duration: .4, onComplete: done }); return; }
    const tl = gsap.timeline({ onComplete: done, defaults: { ease: 'power3.inOut', duration: speed } });
    if (fx === 'slide') tl.fromTo(inn, { xPercent: 100 * sx }, { xPercent: 0 }, 0).to(out, { xPercent: -35 * sx, autoAlpha: .4 }, 0);
    else if (fx === 'zoom') tl.fromTo(inn, { scale: 1.25, autoAlpha: 0, filter: 'blur(14px)' }, { scale: 1, autoAlpha: 1, filter: 'blur(0px)', clearProps: 'filter' }, 0).to(out, { scale: .9, autoAlpha: 0 }, 0);
    else if (fx === 'wipe') { const from = sx > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)'; tl.fromTo(inn, { clipPath: from }, { clipPath: 'inset(0 0% 0 0%)' }, 0).to(out, { xPercent: -12 * sx }, 0); }
    else if (fx === 'blinds') {
      gsap.set(inn, { autoAlpha: 0 }); const pic = inn.querySelector('.nw-pic'), cols = 6, strips = [];
      for (let k = 0; k < cols; k++) { const st = h('span', { class: 'nw-blind' }); st.style.left = (k * 100 / cols) + '%'; st.style.width = (100 / cols + .2) + '%'; out.append(st); strips.push(st); }
      tl.fromTo(strips, { scaleY: 0 }, { scaleY: 1, transformOrigin: '50% 0%', stagger: { each: speed * .08, from: sx > 0 ? 'start' : 'end' }, duration: speed * .55 }, 0)
        .set(inn, { autoAlpha: 1 }).fromTo(pic, { autoAlpha: 0 }, { autoAlpha: 1, duration: speed * .4 });
    }
    else tl.fromTo(inn, { autoAlpha: 0 }, { autoAlpha: 1 }, 0).to(out, { autoAlpha: 0 }, 0);
  }
  prev.addEventListener('click', () => go(idx - 1, -1)); next.addEventListener('click', () => go(idx + 1, 1));
  const setPaused = (v) => { paused = v; pause.setAttribute('aria-label', t(v ? 'Play' : 'Pause')); pause.innerHTML = v ? '<svg viewBox="0 0 24 24"><path d="M7 5l12 7-12 7z"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>'; schedule(); };
  pause.addEventListener('click', () => setPaused(!paused));
  // stops while the mouse is over it, and while it is off screen; carries on where it was
  let held = false, visible = false;
  const stop = () => { clearTimeout(timer); if (barTw) barTw.pause(); };
  const resume = () => { if (paused || held || !visible || busy) return; clearTimeout(timer);
    if (!barTw) { schedule(); return; } barTw.resume(); timer = setTimeout(() => go(idx + 1, 1), Math.max(0, (1 - barTw.progress()) * dur * 1000)); };
  box.addEventListener('mouseenter', () => { held = true; stop(); }); box.addEventListener('mouseleave', () => { held = false; resume(); });
  box.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') go(idx + (rtl ? -1 : 1)); if (e.key === 'ArrowLeft') go(idx + (rtl ? 1 : -1)); });
  // swipe on touch screens
  let sx0 = null, sy0 = null;
  box.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { sx0 = e.clientX; sy0 = e.clientY; } });
  box.addEventListener('pointerup', (e) => { if (sx0 == null) return; const dx = e.clientX - sx0, dy = e.clientY - sy0; sx0 = null; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) { const fwd = dx < 0 ? 1 : -1; go(idx + (rtl ? -fwd : fwd), rtl ? -fwd : fwd); } });
  // starts when it comes into view
  let started = false;
  const io = new IntersectionObserver((es) => es.forEach((e) => { visible = e.isIntersecting;
    if (visible && !started) { started = true; textIn(slides[0]); kenBurns(slides[0]); if (!held) schedule(); } else if (visible) resume(); else stop(); }), { threshold: .35 });
  io.observe(box);
  gsap.set(slides[0].querySelectorAll('.nw-kick, .nw-title, .nw-sum, .nw-go'), { autoAlpha: reduce ? 1 : 0 });
  onDispose(() => { clearTimeout(timer); io.disconnect(); if (kb) kb.kill(); if (barTw) barTw.kill(); });
  return h('section', { class: 'sec nw-sec' }, w);
}

/* ---------- news page (magazine) ---------- */
export function newsMagazine(cfg, sec, posts, { flowFilter = null } = {}) {
  const w = h('div', { class: 'wrap nw-mag' }); w.append(header(sec, posts.length));
  if (!posts.length) return empty(w);
  const plan = magazinePlan(posts, sec), f = plan.featured;
  // 1. the featured story, with the latest beside it
  const lead = h('a', { class: 'nw-lead', href: href(f), 'data-rv': '' });
  const pic = h('span', { class: 'nw-lead-pic' }); const n = mediaNode(cfg, f.cover, { w: 1400, hh: 900 }); if (n) pic.append(n); const ov = overlayEl(cfg, f.cover); if (ov) pic.append(ov);
  const mins = readMinutes(f.body);
  lead.append(pic, h('span', { class: 'nw-shade' }), h('span', { class: 'nw-lead-txt' },
    h('span', { class: 'nw-kick' }, ...[f.featured ? t('Featured') : t('Latest'), categoryLabel(cfg, f.category), fmtDate(f.date), mins ? mins + ' ' + t('min read') : ''].filter(Boolean).map((x) => h('span', { text: x }))),
    h('span', { class: 'nw-title', text: f.title || '' }), f.excerpt ? h('span', { class: 'nw-sum', text: f.excerpt }) : null,
    h('span', { class: 'more nw-go', html: t('Read the story') + ARROW_SVG })));
  const top = h('div', { class: 'nw-top' + (plan.latest.length ? '' : ' solo') }, lead);
  if (plan.latest.length) top.append(h('aside', { class: 'nw-latest', 'data-rv': '' }, h('p', { class: 'eyebrow', text: t('Latest') }), ...plan.latest.map((p) => rowItem(cfg, p))));
  w.append(top);
  const groupsBox = h('div', { class: 'nw-groups' });
  // 2. a row per category (the category buttons above them narrow the rows)
  plan.groups.forEach((g) => {
    const name = categoryLabel(cfg, g.cat) || g.cat;
    const row = h('div', { class: 'nw-group', 'data-cat': g.cat },
      h('div', { class: 'nw-group-head', 'data-rv': '' }, h('h3', { class: 'eyebrow', text: name })),
      h('div', { class: 'grid-cards post-grid nw-grid' }, ...g.posts.map((p) => storyCard(cfg, p))));
    groupsBox.append(row);
  });
  // 3. everything else, short
  if (plan.rest.length) groupsBox.append(h('div', { class: 'nw-group nw-earlier', 'data-cat': '*' },
    h('div', { class: 'nw-group-head', 'data-rv': '' }, h('h3', { class: 'eyebrow', text: plan.groups.length ? t('Earlier posts') : t('Other news') })),
    h('div', { class: 'nw-rows' }, ...plan.rest.map((p) => rowItem(cfg, p)))));
  if (flowFilter && sec.filters !== false) { const fl = flowFilter(groupsBox); if (fl) w.append(fl); }
  w.append(groupsBox);
  return h('section', { class: 'sec nw-sec' }, w);
}

/* ---------- article page: related posts, previous and next ---------- */
export function articleExtras(cfg, post, posts, { related = 3 } = {}) {
  const out = [];
  const rel = relatedPosts(posts, post, related, cfg);
  if (rel.length) out.push(h('h3', { class: 'eyebrow more-posts', 'data-rv': '', text: t('Related posts') }), h('div', { class: 'grid-cards post-grid nw-grid' }, ...rel.map((p) => storyCard(cfg, p))));
  const { newer, older } = neighbours(posts, post);
  if (newer || older) {
    const pn = h('nav', { class: 'nw-pn', 'data-rv': '' });
    const link = (p, label, cls) => h('a', { class: 'nw-pn-a ' + cls, href: href(p) }, h('small', { text: label }), h('b', { text: p.title || '' }));
    pn.append(older ? link(older, t('Previous story'), 'old') : h('span'), newer ? link(newer, t('Next story'), 'new') : h('span'));
    out.push(pn);
  }
  return out;
}
