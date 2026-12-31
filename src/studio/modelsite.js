/* ================= SITE: SECTIONS WITH 3D MODELS (modelsections.js) =================
   modelHero, modelGallery, modelTour, modelMenu. Each has one stage (modelstage.js); every name, text and button is
   ordinary page content beside it, so it can be read, found and used without the 3D. */
import './modelsections.css';
import { gsap } from 'gsap';
import { h, ui, plain, txt, eyebrowEl, emphasize, richText, buttonEl, runAction, iconSvg, modelThumb, reduce, ARROW_SVG, esc } from './core';
import { waIcon } from './waicon';
import { quoteButton } from './needs';
import { galleryModels, menuItems, modelOf, pointAt, ribbonColours, stageSettings, tourPoints } from './modelsections';
import { modelStage } from './modelstage';
import { logoBar } from './logopreviewsite';

const P = (v) => plain(v == null ? '' : txt(v)); // txt: a ready model that isn't in the Library still brings its names in both languages
const isAct = (a) => !!a && !!a.type && a.type !== 'none';
const head = (sec, T = 'h2') => { const b = h('div', { class: 'md3-head', 'data-rv': '' }, eyebrowEl('', P(sec.eyebrow)), P(sec.title) ? h(T, { class: 'h2', html: emphasize(P(sec.title)) }) : null, P(sec.text) ? richText('p', { class: 'lede' }, P(sec.text)) : null); return b.childElementCount ? b : null; };
/** The logo button, and Request a quote for what is on the stage: quote() = { services, name }. */
function tryBar(cfg, sec, quote) {
  if (!sec.tryLogo) return null;
  const bar = logoBar(cfg, { compact: true, words: { title: P(sec.tryTitle) || ui('See your logo on it') } }), box = h('div', { class: 'md3-try' }, bar);
  if (sec.quote !== false && !sec.hideButtons && quoteButton(cfg, [])) box.append(h('button', { type: 'button', class: 'more md3-quote', html: esc(P(quoteButton(cfg, []).label)) + ARROW_SVG, onclick: () => { const q = quote(), b = quoteButton(cfg, q.services || [], q.name || ''); if (b) runAction(cfg, b.action); } }));
  return box;
}

/* ---------- opening ---------- */
function modelHero(cfg, sec, { dispose, first }) {
  const m = modelOf(cfg, sec.model), S = stageSettings(sec), behind = sec.layout === 'behind', decor = sec.decor || 'ribbons', T = first ? 'h1' : 'h2';
  const stage = m ? modelStage(cfg, { ...S, tryLogo: !!sec.tryLogo, lean: true, enter: true, dispose, label: P(m.title) || P(m.label), fill: behind ? 1.08 : 1.12 }) : null; if (stage) stage.show({ m, skins: sec.skins });
  const back = h('div', { class: 'md3-back md3-' + decor, 'aria-hidden': 'true' }, decor === 'ribbons' ? ribbonColours(sec).map((c) => h('i', { style: 'background:' + c })) : decor === 'rings' ? [h('i'), h('i'), h('i')] : null);
  const title = P(sec.title) ? h(T, { class: behind ? 'md3-giant' : 'display', html: behind ? '<span>' + emphasize(P(sec.title)) + '</span>' : emphasize(P(sec.title)) }) : null;
  const acts = sec.hideButtons ? null : h('div', { class: 'md3-acts' }, buttonEl(cfg, sec.button), buttonEl(cfg, sec.button2, 'arrow-link'));
  const words = [eyebrowEl('', P(sec.eyebrow)), behind ? null : title, P(sec.text) ? richText('p', { class: 'lede' }, P(sec.text)) : null, acts && acts.childElementCount ? acts : null, m ? tryBar(cfg, sec, () => ({ services: [], name: P(m.title) || P(m.label) })) : null].filter(Boolean);
  const box = h('div', { class: 'md3-stage' }, back, stage && stage.el), txt = h('div', { class: 'md3-words' }, ...words);
  const root = h('section', { class: `sec md3 md3-hero md3-l-${behind ? 'behind' : 'side'}${sec.flip && !behind ? ' md3-flip' : ''}${stage ? '' : ' md3-none'}${first ? ' md3-first' : ''}` }, behind ? title : null, h('div', { class: 'wrap md3-in' }, behind ? [box, txt] : [txt, box]));
  root._after = () => {
    if (behind && title) fitGiant(root, title);
    if (reduce) return;
    gsap.fromTo([...back.children], decor === 'ribbons' ? { yPercent: 130 } : { scale: 0.4, autoAlpha: 0 }, decor === 'ribbons' ? { yPercent: 0, duration: 1.1, ease: 'expo.out', stagger: 0.12, delay: 0.1 } : { scale: 1, autoAlpha: 1, duration: 1.2, ease: 'power3.out', stagger: 0.12 });
    if (title && behind) gsap.fromTo(title, { yPercent: 24, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1.1, ease: 'expo.out' });
    gsap.fromTo([...txt.children], { y: 26, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, ease: 'power3.out', stagger: 0.1, delay: behind ? 0.45 : 0.2, clearProps: 'transform' });
  };
  return root;
}
/** Run it again whenever a font arrives late (the measured width changes with it), until the page is left. */
export function onFonts(fit, el) {
  const F = document.fonts; if (!F) return; if (F.ready) void F.ready.then(fit);
  const late = () => { if (el.isConnected) fit(); else F.removeEventListener('loadingdone', late); }; if (F.addEventListener) F.addEventListener('loadingdone', late);
}
/** The very large title fills the width in one or two lines, whatever its length. */
function fitGiant(root, title) {
  const fit = () => { if (!title.isConnected || !root.clientWidth || !innerHeight) return; const w = root.clientWidth * 0.94, max = Math.min(root.clientWidth * 0.24, innerHeight * (document.documentElement.dir === 'rtl' ? 0.23 : 0.32)); title.style.cssText = 'font-size:100px;white-space:nowrap;width:max-content'; const one = (100 * w) / Math.max(1, title.offsetWidth); title.style.width = '';
    const two = one < Math.min(92, root.clientWidth * 0.15); title.classList.toggle('two', two); title.style.whiteSpace = two ? 'normal' : 'nowrap';
    let size = Math.min(max, two ? one * 1.85 : one); title.style.fontSize = size + 'px'; for (let i = 0; two && i < 12 && title.scrollWidth > w + 1; i++) { size *= 0.93; title.style.fontSize = size + 'px'; }
    root.style.setProperty('--gt', Math.round(title.offsetHeight * (innerWidth < innerHeight ? 0.8 : 0.52)) + 'px'); }; // the model stands in front of its lower half
  const ro = new ResizeObserver(fit); ro.observe(root); fit(); onFonts(fit, title);
}

/* ---------- gallery ---------- */
function modelGallery(cfg, sec, { dispose }) {
  const list = galleryModels(cfg, sec); if (!list.length) return null;
  const S = stageSettings(sec), beside = sec.layout === 'beside', stage = modelStage(cfg, { ...S, tryLogo: !!sec.tryLogo, dispose, label: P(list[0].title) });
  const say = h('div', { class: 'md3-say', 'aria-live': 'polite' }); let now = -1;
  const tabs = list.map((x, i) => { const t = modelThumb(x.m); return h('button', { type: 'button', class: 'md3-tab', 'aria-pressed': 'false', onclick: () => pick(i) }, h('span', { class: 'md3-pic' }, t ? h('img', { src: t, alt: '', loading: 'lazy', decoding: 'async' }) : null), h('b', { text: P(x.title) })); });
  const pick = (i) => { const n = (i + list.length) % list.length; if (n === now) return; now = n; const x = list[n];
    tabs.forEach((t, j) => { t.setAttribute('aria-pressed', String(j === n)); t.classList.toggle('on', j === n); }); stage.show({ m: x.m, skins: x.skins }); stage.el.setAttribute('aria-label', P(x.title));
    if (rail.scrollWidth > rail.clientWidth) { const t = tabs[n], a = rail.getBoundingClientRect(), b = t.getBoundingClientRect(); rail.scrollBy({ left: b.left + b.width / 2 - a.left - a.width / 2, behavior: reduce ? 'auto' : 'smooth' }); }
    say.replaceChildren(...[h('h3', { class: 'h3', text: P(x.title) }), P(x.text) ? richText('p', {}, P(x.text)) : null, sec.hideButtons ? null : buttonEl(cfg, x.button)].filter(Boolean));
    if (!reduce) gsap.fromTo([...say.children], { y: 12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.45, stagger: 0.05, ease: 'power2.out' }); };
  const step = (d, label, path) => h('button', { type: 'button', class: 'md3-step', 'aria-label': ui(label), onclick: () => pick(now + d), html: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>` });
  const rail = h('div', { class: 'md3-rail', role: 'group', 'aria-label': ui('Choose a product') }, tabs);
  const arrows = list.length > 1 ? h('div', { class: 'md3-steps' }, step(-1, 'Previous', 'M15 5l-7 7 7 7'), h('span', { class: 'md3-count' }), step(1, 'Next', 'M9 5l7 7-7 7')) : null;
  const root = h('section', { class: 'sec md3 md3-gal md3-g-' + (beside ? 'beside' : 'under') }, h('div', { class: 'wrap' }, head(sec), h('div', { class: 'md3-show' }, h('div', { class: 'md3-stage' }, stage.el), h('div', { class: 'md3-side' }, say, arrows, tryBar(cfg, sec, () => ({ services: list[now].service ? [list[now].service] : [], name: P(list[now].title) }))), list.length > 1 ? rail : null)));
  pick(0); return root;
}

/* ---------- tour ---------- */
function modelTour(cfg, sec, { dispose }) {
  const m = modelOf(cfg, sec.model), pts = tourPoints(sec); if (!m && !pts.length) return null;
  const pins = [], card = h('div', { class: 'md3-card', 'aria-live': 'polite' }); let now = -1;
  const put = (s) => pins.forEach((p) => { if (!p) return; const q = s.spot(p.at); if (!q) return; p.el.style.transform = `translate(-50%,-50%) translate(${(q.x * s.el.clientWidth).toFixed(1)}px,${(q.y * s.el.clientHeight).toFixed(1)}px)`; p.el.classList.toggle('back', !q.front && p.i !== now); });
  const stage = m ? modelStage(cfg, { ...stageSettings(sec), tryLogo: !!sec.tryLogo, dispose, label: P(m.title) || P(m.label), onFrame: put, onTurn: () => {} }) : null;
  const names = pts.map((p, i) => h('button', { type: 'button', class: 'md3-name', 'aria-pressed': 'false', onclick: () => pick(i === now ? -1 : i) }, h('i', { text: String(i + 1) }), h('span', { text: P(p.title) || ui('Point') + ' ' + (i + 1) })));
  const pick = (i) => { now = i; const p = pts[i]; names.forEach((n, j) => n.setAttribute('aria-pressed', String(j === i))); pins.forEach((x) => x && x.el.classList.toggle('on', x.i === i)); if (stage) stage.focus(p ? pointAt(p) : null);
    card.replaceChildren(...(p ? [h('h3', { class: 'h3', text: P(p.title) }), P(p.text) ? richText('p', {}, P(p.text)) : null, sec.hideButtons ? null : buttonEl(cfg, p.button)] : [h('p', { class: 'md3-tip', text: ui('Tap a point to take a closer look.') })]).filter(Boolean));
    if (!reduce) gsap.fromTo([...card.children], { y: 12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.45, stagger: 0.05, ease: 'power2.out' }); };
  if (stage) { stage.show({ m, skins: sec.skins }); pts.forEach((p, i) => { const at = pointAt(p); if (!at) { pins.push(null); return; } const el = h('button', { type: 'button', class: 'md3-pin', tabindex: '-1', 'aria-hidden': 'true', onclick: () => pick(i === now ? -1 : i) }, h('span', { text: String(i + 1) })); el.addEventListener('pointerdown', (e) => e.stopPropagation()); pins.push({ el, at, i }); }); stage.el.append(h('div', { class: 'md3-pins' }, pins.map((p) => p && p.el))); }
  const go = pts.length > 1 ? h('div', { class: 'md3-steps' }, h('button', { type: 'button', class: 'more md3-next', html: esc(ui('Next point')) + ARROW_SVG, onclick: () => pick((now + 1) % pts.length) }), h('button', { type: 'button', class: 'md3-all', text: ui('See all of it'), onclick: () => pick(-1) })) : null;
  const root = h('section', { class: 'sec md3 md3-tour' }, h('div', { class: 'wrap' }, head(sec), h('div', { class: 'md3-show' }, h('div', { class: 'md3-stage' }, stage && stage.el), h('div', { class: 'md3-side' }, pts.length ? h('div', { class: 'md3-names' }, names) : null, card, go, m ? tryBar(cfg, sec, () => ({ services: [], name: P(m.title) || P(m.label) })) : null))));
  pick(-1); return root;
}

/* ---------- service menu ---------- */
function modelMenu(cfg, sec, { dispose }) {
  const list = menuItems(sec); if (!list.length) return null;
  const S = stageSettings(sec), things = list.map((x) => { const m = x.model ? modelOf(cfg, x.model) : null; return m ? { m } : { pic: x.media || '' }; });
  const stage = modelStage(cfg, { ...S, tilt: 8, lean: true, dispose, label: P(list[0].title) }); let now = -1;
  const rows = list.map((x, i) => { const act = isAct(x.action) && !sec.hideButtons && !x.hideButtons, body = h('div', { class: 'md3-more' }, h('div', {}, P(x.text) ? richText('p', {}, P(x.text)) : null, act ? h('button', { type: 'button', class: 'more', 'data-svcbtn': '', html: waIcon(cfg, x.action) + esc(P(sec.moreLabel) || ui('See more')) + ARROW_SVG, onclick: () => runAction(cfg, x.action) }) : null));
    const b = h('button', { type: 'button', class: 'md3-svc', 'aria-expanded': 'false' }, x.icon ? h('span', { class: 'md3-ic', html: iconSvg(cfg, x.icon) }) : null, h('span', { text: P(x.title) }));
    let hovered = false;
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hovered = now !== i; pick(i); } }); b.addEventListener('focus', () => { if (b.matches(':focus-visible')) pick(i); });
    b.addEventListener('click', () => { if (now !== i) pick(i); else if (hovered && act) runAction(cfg, x.action); hovered = true; });
    return h('li', { 'data-svc': x._cat || null }, b, body); });
  const pick = (i) => { if (i === now) return; now = i; rows.forEach((r, j) => { const on = j === i; r.classList.toggle('on', on); r.firstChild.setAttribute('aria-expanded', String(on)); r.lastChild.inert = !on; }); stage.show(things[i]); stage.el.setAttribute('aria-label', P(list[i].title)); };
  const root = h('section', { class: 'sec md3 md3-menu' + (sec.flip ? ' md3-flip' : '') }, h('div', { class: 'wrap' }, head(sec), h('div', { class: 'md3-in' }, h('ul', { class: 'md3-list' + (list.length > 7 ? ' many' : '') }, rows), h('div', { class: 'md3-stage' }, stage.el))));
  pick(0); return root;
}

const DRAW = { modelHero, modelGallery, modelTour, modelMenu };
/** @param {{ dispose: (f: () => void) => void, page?: any }} o */
export const modelSection = (cfg, sec, { dispose, page = null }) => DRAW[sec.type](cfg, sec, { dispose, first: !!page && ((page.sections || []).find((x) => x && !x.hidden) || {}).id === sec.id });
