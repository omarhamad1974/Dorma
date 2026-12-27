/* ================= SITE: DIGITAL SCENES (digiscenes.js) =================
   Built in the finished state, like the print effects: complete without scripts, with less motion and after Skip. The drawing is one picture for a screen
   reader (it is told in words); the ideas under it are real buttons. */
import './digiscenes.css';
import { h, mediaBox, ui } from './core';
import { LIBRARY_BASE } from '../config';
import { P } from './stylebits';
import { effectControls, runEffect } from './effectsite';
import { part, stepList } from './effectart';
import { CONCEPT_LINE, FACTORY_STEPS, MACHINE, factoryAt, ideasOf, layPieces, piecesOf, wordSize } from './digiscenes';

const TOOLS = [['agency-pencil', 'Words'], ['agency-camera', 'Pictures'], ['agency-magnifier', 'Check']];
export const noteOf = (sec) => (sec.concept === false ? '' : P(sec.note) || ui(CONCEPT_LINE));
export const box = (r) => `inset-inline-start:${r.x.toFixed(2)}cqw;top:${r.y.toFixed(2)}cqw;width:${r.w.toFixed(2)}cqw;height:${r.h.toFixed(2)}cqw`;
const bars = (n) => h('div', { class: 'dsc-bars' }, Array.from({ length: n }, () => h('i')));

/** One idea in the shape of one place. pic() = a new box with its picture. */
function drawPiece(key, words, pic) {
  const t = () => (words ? h('b', { class: 'dsc-t', text: words }) : null), btn = () => h('i', { class: 'dsc-btn' });
  if (key === 'web') return [h('div', { class: 'dsc-bar' }, h('i'), h('i'), h('i'), h('u')), h('div', { class: 'dsc-fill' }, pic(), h('div', { class: 'dsc-over' }, t(), btn()))];
  if (key === 'post') return [h('div', { class: 'dsc-who' }, h('i'), h('u')), h('div', { class: 'dsc-fill' }, pic()), h('div', { class: 'dsc-cap' }, t(), bars(1))];
  if (key === 'story') return [h('div', { class: 'dsc-fill' }, pic(), h('div', { class: 'dsc-tabs' }, h('i'), h('i'), h('i')), h('div', { class: 'dsc-over dsc-mid' }, t(), btn()))];
  if (key === 'mail') return [h('div', { class: 'dsc-env' }, t()), h('div', { class: 'dsc-fill' }, pic()), h('div', { class: 'dsc-cap' }, bars(2), btn())];
  if (key === 'leaflet') return [h('div', { class: 'dsc-fill' }, pic()), h('div', { class: 'dsc-cap' }, t(), bars(3))];
  return [h('div', { class: 'dsc-side' }, t(), btn()), h('div', { class: 'dsc-fill' }, pic())]; // banner
}

/** The choices under a drawing (none for a single one). pick(k) = what a press does. */
export function tryRow(after, words, names, pick) {
  if (names.length < 2) return;
  const btns = names.map((t, k) => h('button', { type: 'button', class: 'dsc-try', 'aria-pressed': String(!k), onclick: () => { btns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === k))); pick(k); } }, t));
  after.after(h('div', { class: 'dsc-ideas', role: 'group', 'aria-label': words }, h('span', { text: words }), h('div', {}, btns)));
}
export function sceneFactory(cfg, sec, page, { preview = false } = {}) {
  const ideas = ideasOf(sec), list = piecesOf(sec), lay = layPieces(list), C = effectControls(sec), steps = sec.steps !== false ? stepList(FACTORY_STEPS) : null; if (!ideas.length || !list.length) return null;
  const picOf = (idea, res) => { const m = idea.media && (cfg.media || []).find((x) => x.id === idea.media); return m && (m.kind || 'image') === 'image' ? mediaBox(cfg, m.id, { res }) : h('div', { class: 'ph dsc-none' }); };
  const card = h('div', { class: 'dsc-idea' }), pieces = lay.pieces.map((r) => h('div', { class: 'dsc-piece dsc-' + r.key }));
  const tools = TOOLS.map(([f, name]) => h('div', { class: 'dsc-tool' }, sec.tools === 'none' ? null : h('img', { src: `${LIBRARY_BASE}3d-models/${f}.webp`, alt: '', width: '200', height: '200', decoding: 'async', loading: 'lazy' }), h('span', { text: ui(name) })));
  const machine = h('div', { class: 'dsc-machine' + (sec.tools === 'mono' ? ' dsc-mono' : ''), style: box(MACHINE) }, h('i', { class: 'dsc-slot' }), h('div', { class: 'dsc-tools' }, tools), h('i', { class: 'dsc-slot dsc-exit' }));
  const spots = lay.pieces.map((r, i) => h('div', { class: 'dsc-spot', style: box(r) }, pieces[i], h('i', { class: 'dsc-ok', html: '<svg viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>' }), h('span', { class: 'dsc-name', text: ui(list[i][1]) })));
  const scene = h('div', { class: 'dsc-scene', role: 'img', style: `height:${lay.height.toFixed(2)}cqw` }, card, spots, machine), stage = h('div', { class: 'dsc-stage' }, scene);
  const fill = (k) => {
    const idea = ideas[k], words = P(idea.title); card.replaceChildren(picOf(idea, 400), h('b', { class: 'dsc-t', text: words || ui('Idea') }));
    list.forEach(([key], i) => pieces[i].replaceChildren(...drawPiece(key, words, () => picOf(idea, 640)).filter(Boolean)));
    pieces.forEach((el, i) => { const r = lay.pieces[i], kind = r.key; el.style.setProperty('--t', wordSize(words, (kind === 'banner' ? r.w * .46 : r.w) - 4.4, { web: 4.4, banner: 4, story: 3.2 }[kind] || 3).toFixed(2) + 'cqw'); });
    scene.setAttribute('aria-label', `${ui('One idea')}${words ? `: ${words}` : ''}. ${list.map((x) => ui(x[1])).join(document.documentElement.lang === 'ar' ? '، ' : ', ')}.`);
  };
  fill(0);
  const s = part(cfg, sec, page, 'dsc', stage, steps, C, noteOf(sec)); let run = null;
  tryRow(stage, ui('Try another idea'), ideas.map((x, k) => P(x.title) || `${ui('Idea')} ${k + 1}`), (k) => { fill(k); if (run && run.mode !== 'still') run.play(); });
  s._after = () => {
    const dir = document.documentElement.dir === 'rtl' ? -1 : 1, exit = MACHINE.y + MACHINE.h - 3;
    run = runEffect(s, sec, { box: stage, controls: C, preview,
      draw(p, ms = 0) {
        const m = factoryAt(p, list.length); if (steps) steps.at(m.step); card.style.opacity = m.idea.on.toFixed(3); card.style.transform = `translateY(${(-9 * m.idea.up).toFixed(2)}cqw) rotate(${(-5 * m.idea.up * dir).toFixed(2)}deg)`;
        machine.classList.toggle('dsc-busy', m.busy); machine.style.transform = m.busy ? `translateY(${(Math.sin(ms / 60) * .22).toFixed(3)}cqw)` : '';
        tools.forEach((el, i) => { const t = m.tools[i], pop = Math.sin(Math.PI * t); el.style.opacity = (.35 + .65 * t).toFixed(3); el.style.transform = `translateY(${(-2 * pop).toFixed(2)}cqw) rotate(${(pop * 10 * (i % 2 ? -1 : 1)).toFixed(1)}deg) scale(${(1 + .16 * pop).toFixed(3)})`; });
        spots.forEach((el, i) => { const r = lay.pieces[i], t = m.out[i], b = pieces[i], bend = Math.sin(Math.PI * t); el.classList.toggle('dsc-here', t > .97); b.style.opacity = t > 0 ? '1' : '0';
          b.style.transform = `translate(${((50 - r.x - r.w / 2) * (1 - t) * dir).toFixed(2)}cqw,${((exit - r.y - r.h / 2) * (1 - t)).toFixed(2)}cqw) rotate(${(bend * (r.x + r.w / 2 < 50 ? -8 : 8) * dir).toFixed(2)}deg) scale(${(.16 + .84 * t).toFixed(3)})`;
          el.children[1].style.transform = `scale(${(m.ok[i] * (1 + .35 * Math.sin(Math.PI * m.ok[i]))).toFixed(3)})`; });
      },
      clear() { [card, machine, ...tools, ...pieces, ...spots.map((x) => x.children[1])].forEach((el) => { el.style.opacity = ''; el.style.transform = ''; }); machine.classList.remove('dsc-busy'); spots.forEach((x) => x.classList.remove('dsc-here')); if (steps) steps.at(4); } });
  };
  return s;
}
export const SCENES = { sceneFactory };
