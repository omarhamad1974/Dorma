/* ================= SITE: PRINT THE WEBPAGE (printreveal.js) =================
   The heading, picture, words and button stand on a sheet as ordinary HTML. While it prints, the sheet is cut off at the paper's end and a second, blank
   sheet covers what is not printed yet. Afterwards both are gone and the plain content stays. */
import './stylebits.css';
import './printreveal.css';
import { h, mediaBox } from './core';
import { styleOf } from './stylekit';
import { paint } from './tablesite';
import { buttons, eyebrow, isFirst, lede, title } from './stylebits';
import { effectControls, runEffect } from './effectsite';
import { effectSeconds } from './effectbase';
import { coverClip, curveOf, passesOf, printAt, sheetClip } from './printreveal';

const LOOKS = ['gloss', 'canvas', 'banner'];
export function printReveal(cfg, sec, page, { preview = false } = {}) {
  const skin = styleOf((page && page.skin) || '') ? page.skin : 'table', opening = sec.size === 'opening', look = LOOKS.includes(sec.paperLook) ? sec.paperLook : 'matte';
  const words = [eyebrow(sec), title(sec, page, opening ? 'display' : 'h2'), lede(sec), buttons(cfg, sec)].filter(Boolean), pic = sec.media ? mediaBox(cfg, sec.media, { ratio: opening ? 1.25 : 1.4, res: 1400 }) : null;
  if (!words.length && !pic) return null;
  const place = pic && words.length ? sec.layout || 'side' : 'one', C = effectControls(sec);
  const sheet = h('div', { class: 'pw-sheet pw-' + look }, h('div', { class: 'pw-in pw-l-' + place + (sec.flip ? ' pw-flip' : '') }, words.length ? h('div', { class: 'pw-words' }, words) : null, pic ? h('div', { class: 'pw-pic' }, pic) : null));
  const roll = h('i', { class: 'pw-roll' }), ink = sec.ink === 'none' ? null : h('i', { class: 'pw-ink' + (sec.ink === 'site' ? ' pw-ink-site' : '') }), blank = h('div', { class: 'pw-blank pw-' + look }, ink, roll), shade = h('i', { class: 'pw-shade' });
  const head = h('i', { class: 'pw-head' }), machine = sec.printer === false ? null : h('div', { class: 'pw-machine', 'aria-hidden': 'true' }, h('div', { class: 'pw-win' }, h('i', { class: 'pw-rail' }), head), h('i', { class: 'pw-slot' }));
  if (sec.tone !== 'none') { const t = ['pop', 'paper', 'deep', 'ground'].includes(sec.tone) ? sec.tone : 'paper'; paint(cfg, sheet, t, skin); paint(cfg, blank, t, skin); } else sheet.classList.add('pw-clear');
  const stage = h('div', { class: 'pw-stage' }, sheet, h('div', { class: 'pw-over', 'aria-hidden': 'true' }, shade, blank));
  if (sec.plays === 'tap') stage.append(h('div', { class: 'pw-start' }, C.start));
  const bar = h('div', { class: 'pw-ctl' }, C.skip, C.again), panel = h('div', { class: 'pw-top' }, machine, bar); // Skip and Play again sit on the printer
  const s = h('section', { class: 'sec tb-sec tb-bare sx pw' + (opening ? ' pw-open' : '') + (opening && isFirst(sec, page) ? ' pw-first' : '') + (machine ? '' : ' pw-nomachine') }, h('div', { class: 'wrap pw-wrap' }, h('div', { class: 'pw-body' }, panel, stage)));
  s._after = () => {
    const passes = passesOf(sec, effectSeconds(sec, innerWidth <= 760));
    let w = 0, hh = 0; const measure = () => { w = stage.offsetWidth; hh = stage.offsetHeight; }; // read only when the size changes, never while drawing
    measure(); const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => (s.isConnected ? measure() : ro.disconnect())) : null; if (ro) ro.observe(stage);
    runEffect(s, sec, { box: stage, controls: C, preview,
      draw(p) {
        const m = printAt(p, { w, h: hh, dip: curveOf(sec, w), passes, stepped: sec.stepped !== false });
        sheet.style.clipPath = sheetClip(m); blank.style.clipPath = coverClip(m);
        roll.style.transform = `translate3d(0,${(m.end + m.dip - 46).toFixed(1)}px,0)`; shade.style.transform = `translate3d(0,${(m.end + m.dip * .7 - 12).toFixed(1)}px,0)`; shade.style.opacity = m.p > 0 ? Math.min(1, (m.h - m.line) / 90).toFixed(2) : '0';
        if (ink) ink.style.transform = `translate3d(0,${m.line.toFixed(1)}px,0)`; if (machine) machine.style.setProperty('--hx', m.head.toFixed(3));
      },
      clear() { sheet.style.clipPath = ''; blank.style.clipPath = ''; if (machine) machine.style.removeProperty('--hx'); } });
  };
  return s;
}
export const PRINT_EFFECTS = { printReveal };
