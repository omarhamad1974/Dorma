/* ================= SITE: THE OTHER DIGITAL SCENES (rules in digiscenes.js) =================
   Knowledge hub, Connected ecosystem, Physical to digital, Update once. Same frame, base and rules as the content factory (digiscenesite.js): built finished,
   told in words to a screen reader, choices are real buttons, and a line says it is a concept. Everything is HTML, CSS and still pictures; nothing runs when nothing moves. */
import './digistories.css';
import { h, mediaBox, ui } from './core';
import { LIBRARY_BASE } from '../config';
import { P } from './stylebits';
import { effectControls, runEffect } from './effectsite';
import { part, stepList } from './effectart';
import { box, noteOf, tryRow } from './digiscenesite';
import { ECO, ECO_STEPS, HUB, HUB_STEPS, PHYS_STEPS, PRODUCTS, SCREENS, THINGS, UPDATE_STEPS, ecoAt, ecoPlaces, has, hubAt, hubHeight, layPieces, physAt, shown, thingFile, updateAt, wordSize } from './digiscenes';

const rtl = () => (document.documentElement.dir === 'rtl' ? -1 : 1), comma = () => (document.documentElement.lang === 'ar' ? '، ' : ', ');
const TICK = '<svg viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const imageOf = (cfg, id) => { const m = id && (cfg.media || []).find((x) => x.id === id); return m && (m.kind || 'image') === 'image' ? m : null; };
/** The picture of an item: its own, else the ready one of its object, else nothing. */
function thing(cfg, x, set, cls) {
  if (imageOf(cfg, x.media)) return h('div', { class: cls + ' dst-own' }, mediaBox(cfg, x.media, { res: 500 }));
  const f = thingFile(set, x.thing); return f ? h('img', { class: cls, src: LIBRARY_BASE + f, alt: '', width: '300', height: '300', decoding: 'async', loading: 'lazy' }) : null;
}
/** Section, steps, note and choices. o = { cls, steps, height, scene, draw, clear } → the section; o.run() plays it again. */
function story(cfg, sec, page, preview, o) {
  const C = effectControls(sec), steps = sec.steps !== false ? stepList(o.steps) : null, stage = h('div', { class: 'dsc-stage dst-stage' }, o.scene), s = part(cfg, sec, page, 'dsc ' + o.cls + (sec.tools === 'mono' ? ' dst-mono' : ''), stage, steps, C, noteOf(sec)); let run = null;
  o.scene.style.height = o.height.toFixed(2) + 'cqw'; o.stage = stage; o.run = () => { if (run && run.mode !== 'still') run.play(); };
  s._after = () => { run = runEffect(s, sec, { box: stage, controls: C, preview, draw: (p) => { const k = o.draw(p); if (steps) steps.at(k); }, clear: () => { o.draw(1); if (steps) steps.at(o.steps.length); } }); };
  return s;
}
/** One line for each item in the same place, so choosing another never moves the page. → { el, at(k) } */
function sayings(items) {
  const lines = items.map((x) => h('p', {}, h('b', { text: P(x.title) }), P(x.text) ? ` ${P(x.text)}` : '')), el = h('div', { class: 'dst-say' + (items.some((x) => has(x.text)) ? '' : ' dst-off') }, lines);
  return { el, at: (k) => lines.forEach((l, i) => { l.classList.toggle('on', i === k); l.setAttribute('aria-hidden', String(i !== k)); }) };
}
const press = (btns, k) => btns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === k)));

/* ---------- Knowledge hub ---------- */
export function sceneHub(cfg, sec, page, { preview = false } = {}) {
  const layers = shown(sec.layers, 5), places = shown(sec.places, 4), n = layers.length, m = places.length; if (!n) return null;
  const { mid, d, flat, gap, top } = HUB, side = d * Math.SQRT2, y = (i) => top + d * flat + gap * i, foot = y(n - 1) + d * flat, say = sayings(layers); let on = 0;
  const tiles = layers.map((x, i) => h('div', { class: 'dst-tile', style: `inset-inline-start:${mid - d}cqw;top:${y(i) - d * flat}cqw;width:${d * 2}cqw;height:${d * 2 * flat}cqw;z-index:${n - i};--k:${(n > 1 ? i / (n - 1) : 0).toFixed(2)}` }, h('i', { style: `width:${side}cqw;height:${side}cqw;margin:${-side / 2}cqw 0 0 ${-side / 2}cqw;transform:scaleY(${flat}) rotate(45deg)` })));
  const names = layers.map((x, i) => h('button', { type: 'button', class: 'dst-name', style: `top:${(y(i) - gap / 2).toFixed(2)}cqw;height:${gap}cqw;inset-inline-start:${mid + d - 7}cqw`, 'aria-pressed': 'false', onclick: () => pick(i) }, h('i', { 'aria-hidden': 'true' }), h('span', { text: P(x.title) })));
  const w = 100 / Math.max(1, m), spots = places.map((x, i) => h('div', { class: 'dst-place', style: `inset-inline-start:${i * w}cqw;width:${w}cqw;top:${foot + 14}cqw` }, thing(cfg, x, THINGS, 'dst-pic'), h('span', { text: P(x.title) })));
  const xs = places.map((_, i) => (i + .5) * w), bus = foot + 7.5, wires = h('div', { class: 'dst-wires', 'aria-hidden': 'true', html: m ? `<svg viewBox="0 0 100 ${foot + 14}" preserveAspectRatio="none"><path pathLength="1" d="M${mid} ${foot - 1}V${bus}"/>${xs.map((v) => `<path pathLength="1" d="M${mid} ${bus}H${v}V${foot + 13}"/>`).join('')}</svg>` : '', style: `height:${foot + 14}cqw` }), lines = [...wires.querySelectorAll('path')];
  const pick = (k) => { on = k; press(names, k); tiles.forEach((t, i) => t.classList.toggle('on', i === k)); say.at(k); };
  const scene = h('div', { class: 'dsc-scene', role: 'group', 'aria-label': `${layers.map((x) => P(x.title)).join(comma())}${m ? `. ${places.map((x) => P(x.title)).join(comma())}.` : '.'}` }, wires, h('div', { 'aria-hidden': 'true' }, tiles), names, spots);
  const o = { cls: 'dst-hub', steps: HUB_STEPS, height: hubHeight(n, m), scene, draw(p) {
    const q = hubAt(p, n, m); tiles.forEach((t, i) => { const v = q.layers[i]; t.style.opacity = Math.min(1, v * 2).toFixed(3); t.style.transform = `translateY(${(-22 * (1 - v)).toFixed(2)}cqw)`; names[i].style.opacity = v.toFixed(3); });
    lines.forEach((l, i) => { l.style.strokeDashoffset = String(1 - (i ? Math.max(0, q.beam * 1.6 - .6) : Math.min(1, q.beam * 2.4))); }); spots.forEach((el, i) => { const v = q.places[i]; el.style.opacity = (.22 + .78 * v).toFixed(3); el.style.transform = `scale(${(.9 + .1 * v + .06 * Math.sin(Math.PI * v)).toFixed(3)})`; }); return q.step; } };
  pick(on); o.draw(1); const s = story(cfg, sec, page, preview, o); o.stage.after(say.el); return s;
}

/* ---------- Connected ecosystem ---------- */
export function sceneEcosystem(cfg, sec, page, { preview = false } = {}) {
  const nodes = shown(sec.nodes, 6), n = nodes.length; if (!n) return null;
  const at = ecoPlaces(n), say = sayings(nodes), name = P(sec.core) || P(cfg.site && cfg.site.brand), core = h('div', { class: 'dst-core', style: `inset-inline-start:${ECO.x - 14}cqw;top:${ECO.y - 14}cqw` }, h('b', { text: name, style: `font-size:${wordSize(name, 22, 4.6).toFixed(2)}cqw` }));
  const wires = h('div', { class: 'dst-wires', 'aria-hidden': 'true', style: 'height:100cqw', html: `<svg viewBox="0 0 100 100"><ellipse class="dst-track" cx="${ECO.x}" cy="${ECO.y}" rx="${ECO.rx}" ry="${ECO.ry}"/><ellipse class="dst-ring" pathLength="1" cx="${ECO.x}" cy="${ECO.y}" rx="${ECO.rx}" ry="${ECO.ry}"/>${at.map((a) => `<path pathLength="1" d="M${ECO.x} ${ECO.y}L${a.x.toFixed(2)} ${a.y.toFixed(2)}"/>`).join('')}</svg>` });
  const ring = wires.querySelector('.dst-ring'), lines = [...wires.querySelectorAll('path')];
  const btns = nodes.map((x, i) => h('button', { type: 'button', class: 'dst-node', style: `inset-inline-start:${(at[i].x - 13.5).toFixed(2)}cqw;top:${(at[i].y - 12.5).toFixed(2)}cqw`, 'aria-pressed': 'false', onclick: () => pick(i, true) }, thing(cfg, x, THINGS, 'dst-pic'), h('span', { text: P(x.title) })));
  /* a press sends a light from this channel through the middle to all the others */
  const pick = (k, tell) => { press(btns, k); say.at(k); lines.forEach((l, i) => l.classList.toggle('on', i === k)); if (!tell) return; core.classList.remove('dst-beat'); void core.offsetWidth; core.classList.add('dst-beat'); btns.forEach((b, i) => { b.classList.remove('dst-hear'); void b.offsetWidth; if (i !== k) b.classList.add('dst-hear'); }); };
  const scene = h('div', { class: 'dsc-scene', role: 'group', 'aria-label': name || ui('Your business') }, wires, core, btns);
  const o = { cls: 'dst-eco', steps: ECO_STEPS, height: 100, scene, draw(p) {
    const q = ecoAt(p, n); core.style.opacity = q.core.toFixed(3); core.style.transform = `scale(${(.6 + .4 * q.core + .1 * Math.sin(Math.PI * q.core)).toFixed(3)})`; ring.style.strokeDashoffset = String(1 - q.ring);
    btns.forEach((b, i) => { const v = q.nodes[i], d = rtl(); lines[i].style.strokeDashoffset = String(1 - q.lines[i]); b.style.opacity = v.toFixed(3); b.style.transform = `translate(${((ECO.x - at[i].x) * .45 * (1 - v) * d).toFixed(2)}cqw,${((ECO.y - at[i].y) * .45 * (1 - v)).toFixed(2)}cqw) scale(${(.5 + .5 * v).toFixed(3)})`; }); return q.step; } };
  pick(0); o.draw(1); const s = story(cfg, sec, page, preview, o); o.stage.after(say.el); return s;
}

/* ---------- Physical to digital ---------- */
/* a drawing of a code, not one that can be read: three corners and a pattern */
const CODE = (() => { const n = 17, cell = []; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const c = (x < 6 && y < 6) || (x > n - 7 && y < 6) || (x < 6 && y > n - 7); if (!c && (x * 7 + y * 11 + x * y * 3 + (x ^ y)) % 5 < 2) cell.push(`M${x} ${y}h1v1h-1z`); } const eye = (x, y) => `M${x} ${y}h5v5h-5zM${x + 1} ${y + 1}v3h3v-3zM${x + 1.8} ${y + 1.8}h1.4v1.4h-1.4z`; return `<svg viewBox="-1 -1 19 19"><path fill-rule="evenodd" fill="currentColor" d="${cell.join('')}${eye(0, 0)}${eye(n - 5, 0)}${eye(0, n - 5)}"/></svg>`; })();
const PHONE = { x: 62, y: 2, w: 35, h: 71 }, TAG = { x: 35, y: 49, w: 20, h: 20 };
export function scenePhysical(cfg, sec, page, { preview = false } = {}) {
  const items = shown(sec.items, 4, (x) => has(x.title) || x.thing || x.media); if (!items.length) return null;
  const obj = h('div', { class: 'dst-object' }), tag = h('div', { class: 'dst-tag', style: box(TAG), html: CODE }), cam = h('div', { class: 'dst-cam' }, h('div', { html: CODE }), h('i')), site = h('div', { class: 'dst-page' }), phone = h('div', { class: 'dst-phone', style: box(PHONE) }, h('div', { class: 'dst-screen' }, cam, site)), ask = h('div', { class: 'dst-ask' }, h('p', {}));
  const scene = h('div', { class: 'dsc-scene', role: 'img' }, obj, tag, phone, ask), line = cam.lastChild;
  const fill = (k) => { const x = items[k], t = P(x.page) || P(x.title), pic = imageOf(cfg, x.pic) ? mediaBox(cfg, x.pic, { res: 500 }) : h('div', { class: 'ph dsc-none' }), own = thing(cfg, x, PRODUCTS, 'dst-pic'); obj.replaceChildren(...(own ? [own] : []));
    site.replaceChildren(h('div', { class: 'dst-hero' }, pic), h('b', { class: 'dsc-t', text: t, style: `--t:${wordSize(t, PHONE.w - 7, 4.4).toFixed(2)}cqw` }), h('div', { class: 'dsc-bars' }, h('i'), h('i'), h('i')), h('i', { class: 'dsc-btn' })); ask.firstChild.textContent = P(x.ask); ask.hidden = !has(x.ask);
    scene.setAttribute('aria-label', [P(x.title), ui('Scan'), t, P(x.ask)].filter(Boolean).join('. ')); };
  const o = { cls: 'dst-phys', steps: PHYS_STEPS, height: 84, scene, draw(p) {
    const q = physAt(p), d = rtl(), n = q.near; obj.style.opacity = q.thing.toFixed(3); obj.style.transform = `translateY(${(8 * (1 - q.thing)).toFixed(2)}cqw) scale(${(.92 + .08 * q.thing).toFixed(3)})`; tag.style.opacity = Math.min(1, q.tag * 2).toFixed(3); tag.style.transform = `rotate(${(-7 * d - 20 * d * (1 - q.tag)).toFixed(1)}deg) scale(${(.4 + .6 * q.tag).toFixed(3)})`;
    phone.style.opacity = Math.min(1, q.phone * 1.6).toFixed(3); phone.style.transform = `translate(${(((TAG.x + TAG.w / 2 - PHONE.x - PHONE.w / 2) * n + 14 * (1 - q.phone)) * d).toFixed(2)}cqw,${((TAG.y + TAG.h / 2 - PHONE.y - PHONE.h / 2) * n * .72).toFixed(2)}cqw) rotate(${(-6 * n * d).toFixed(1)}deg)`;
    line.style.top = `${(18 + 64 * Math.abs(Math.sin(q.scan * Math.PI * 1.5))).toFixed(1)}%`; line.style.opacity = q.scan > 0 && q.scan < 1 ? '1' : '0'; site.style.transform = `translateY(${((1 - q.open) * 101).toFixed(1)}%)`; ask.style.opacity = q.ask.toFixed(3); ask.style.transform = `translateY(${(4 * (1 - q.ask)).toFixed(2)}cqw) scale(${(.8 + .2 * q.ask).toFixed(3)})`; return q.step; } };
  fill(0); o.draw(1); const s = story(cfg, sec, page, preview, o); tryRow(o.stage, ui('Try another one'), items.map((x, k) => P(x.title) || `${k + 1}`), (k) => { fill(k); o.run(); }); return s;
}

/* ---------- Update once ---------- */
export function sceneUpdate(cfg, sec, page, { preview = false } = {}) {
  const facts = shown(sec.facts, 4, (x) => has(x.after)); if (!facts.length) return null;
  const list = SCREENS.map(([k, name, r]) => [k, name, name, r]), lay = layPieces(list, { top: 38, most: 33 }), n = list.length, old = h('s'), neu = h('b'), what = h('span'), ok = h('i', { class: 'dst-ok', html: TICK });
  const edit = h('div', { class: 'dst-edit' }, what, h('div', { class: 'dst-line' }, old, neu), ok), wave = h('i', { class: 'dst-wave' });
  const chrome = { web: () => h('div', { class: 'dsc-bar' }, h('i'), h('i'), h('i'), h('u')), profile: () => h('div', { class: 'dst-face' }), post: () => h('div', { class: 'dsc-who' }, h('i'), h('u')), leaflet: () => h('div', { class: 'dst-band' }) };
  const cards = lay.pieces.map((r, i) => { const a = h('b', { class: 'dst-old' }), b = h('b', { class: 'dst-new' }), t = h('span'); return { r, a, b, t, el: h('div', { class: 'dsc-spot', style: box(r) }, h('div', { class: 'dsc-piece dst-' + r.key }, chrome[r.key](), h('div', { class: 'dst-fact' }, t, h('div', { class: 'dst-flip' }, a, b)), h('div', { class: 'dsc-bars' }, h('i'), h('i'))), h('i', { class: 'dsc-ok', html: TICK }), h('span', { class: 'dsc-name', text: ui(list[i][1]) })) }; });
  const scene = h('div', { class: 'dsc-scene', role: 'img' }, wave, edit, cards.map((c) => c.el));
  const fill = (k) => { const x = facts[k], b4 = P(x.before), now = P(x.after); what.textContent = P(x.title); old.textContent = b4; neu.textContent = now; edit.style.setProperty('--t', Math.min(6, 78 / (.6 * Math.max(8, b4.length, now.length))).toFixed(2) + 'cqw');
    cards.forEach((c) => { c.a.textContent = b4; c.b.textContent = now; c.t.textContent = P(x.title); c.el.style.setProperty('--t', wordSize(`${b4} ${now}`, c.r.w - 5, c.r.key === 'web' ? 5 : 4.2).toFixed(2) + 'cqw'); });
    scene.setAttribute('aria-label', `${P(x.title)}: ${b4 ? `${b4} → ` : ''}${now}. ${list.map((v) => ui(v[1])).join(comma())}.`); };
  const o = { cls: 'dst-upd', steps: UPDATE_STEPS, height: lay.height, scene, draw(p) {
    const q = updateAt(p, n), e = q.edit; old.style.setProperty('--cut', `${Math.min(100, e * 220).toFixed(0)}%`); old.style.opacity = (1 - .45 * Math.min(1, e * 2)).toFixed(2); const v = Math.max(0, e * 2 - 1); neu.style.clipPath = v < 1 ? (rtl() < 0 ? `inset(-10% 0 -10% ${((1 - v) * 100).toFixed(1)}%)` : `inset(-10% ${((1 - v) * 100).toFixed(1)}% -10% 0)`) : '';
    ok.style.transform = `scale(${(q.ok * (1 + .3 * Math.sin(Math.PI * q.ok))).toFixed(3)})`; wave.style.opacity = Math.sin(Math.PI * q.wave).toFixed(3); wave.style.transform = `translateY(${(q.wave * 72).toFixed(2)}cqw) scaleX(${(.5 + .5 * q.wave).toFixed(3)})`;
    cards.forEach((c, i) => { const s = q.screens[i], turn = s < .5 ? s * 180 : (s - 1) * 180; c.a.style.visibility = s < .5 ? 'visible' : 'hidden'; c.b.style.visibility = s < .5 ? 'hidden' : 'visible'; c.a.parentNode.style.transform = turn ? `rotateX(${turn.toFixed(1)}deg)` : ''; c.el.children[1].style.transform = `scale(${Math.max(0, s * 2 - 1).toFixed(3)})`; c.el.firstChild.style.transform = `scale(${(1 + .05 * Math.sin(Math.PI * s)).toFixed(3)})`; }); return q.step; } };
  fill(0); o.draw(1); const s = story(cfg, sec, page, preview, o); tryRow(o.stage, ui('Try another change'), facts.map((x, k) => P(x.title) || `${k + 1}`), (k) => { fill(k); o.run(); }); return s;
}
export const STORIES = { sceneHub, sceneEcosystem, scenePhysical, sceneUpdate };
