/* ================= SITE: THE ROLLING BILLBOARD (a look of styleSlides, stagesite.js) =================
   A lit billboard over a street. The chosen slide is one flat picture with its words; only while it changes is it cut into
   three-sided slats that turn one after the other (rules: stagemodel.js slatTurns). Less motion, or a video on the board: a soft fade. */
import './billboard.css';
import { gsap } from 'gsap';
import { h, svgEl, mediaBox, reduce } from './core';
import { rtl } from './stylebits';
import { slatTurns, slatCount } from './stagemodel';

/** A made-up city in the evening: houses with lit windows, trees, a street. Always the same, no real place. */
function city() {
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647); let far = '', near = '', win = '';
  for (let x = -20; x < 1640; x += 46 + rnd() * 34) { const hh = 60 + rnd() * 120; far += `M${x.toFixed(0)} 300V${(300 - hh).toFixed(0)}h${(40 + rnd() * 30).toFixed(0)}V300Z`; }
  for (let x = -20; x < 1640;) { const w = 60 + rnd() * 70, hh = 40 + rnd() * 110, y = 300 - hh; near += `M${x.toFixed(0)} 300V${y.toFixed(0)}h${w.toFixed(0)}V300Z`;
    for (let r = y + 12; r < 288; r += 15) for (let c = x + 9; c < x + w - 10; c += 13) if (rnd() > .62) win += `M${c.toFixed(0)} ${r.toFixed(0)}h5v7h-5Z`; x += w + rnd() * 16; }
  return svgEl(`<svg class="bb-city" viewBox="0 0 1600 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path class="f" d="${far}"/><path class="n" d="${near}"/><path class="w" d="${win}"/></svg>`);
}
/** The street, the post, the lamps and the frame around the slides. */
export function billboard(cfg, sec, row) {
  const back = ['day', 'plain'].includes(sec.boardBack) ? sec.boardBack : 'evening', own = sec.boardMedia ? mediaBox(cfg, sec.boardMedia, { ratio: 16 / 9, res: 1920 }) : null;
  const lamps = sec.boardLamps === false ? null : h('div', { class: 'bb-lamps', 'aria-hidden': 'true' }, [0, 1, 2, 3].map(() => h('i')));
  const screen = h('div', { class: 'bb-screen' }, row);
  return { screen, el: h('div', { class: `bb bb-${own ? 'own' : back}${sec.boardTilt === false ? ' bb-flat' : ''}` }, h('div', { class: 'bb-back', 'aria-hidden': 'true' }, own || (back === 'plain' ? null : city())), h('div', { class: 'bb-stand' }, h('div', { class: 'bb-frame' }, lamps, screen), h('span', { class: 'bb-post', 'aria-hidden': 'true' }))) };
}
/** turn(from, to, back): the slide `from` is still shown, `to` comes. A turn that is still going ends at once. */
export function slats(screen, sec) {
  let now = null; const stop = () => { if (now) { const n = now; now = null; n.tl.kill(); n.el.remove(); screen.classList.remove('turning'); } };
  return { stop, turn(from, to, back) {
    stop(); const W = screen.clientWidth, H = screen.clientHeight, secs = Math.max(.5, Math.min(5, +sec.turnTime || 1.6)); if (!W || !H) return;
    if (reduce || from.querySelector('video,iframe') || to.querySelector('video,iframe')) { if (!reduce) gsap.fromTo(to, { autoAlpha: 0 }, { autoAlpha: 1, duration: .6, clearProps: 'all' }); return; }
    const n = slatCount(sec.slats, W), w = W / n, deep = w / (2 * Math.sqrt(3)), spread = Math.max(0, Math.min(85, +(sec.slatWave ?? 55))) / 100, way = back ? -1 : 1, flow = rtl() ? !back : back;
    /* a copy of a slide, cut to one slat; canvases (built-in scenes) are painted over by hand */
    const copy = (el, i) => { const c = el.cloneNode(true); c.classList.add('on'); c.removeAttribute('data-svc'); c.style.cssText = `width:${W}px;height:${H}px;left:${-i * w}px`; const a = el.querySelectorAll('canvas'), b = c.querySelectorAll('canvas'); a.forEach((x, k) => { b[k].width = x.width; b[k].height = x.height; b[k].getContext('2d').drawImage(x, 0, 0); }); c.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id')); return c; };
    const prisms = Array.from({ length: n }, (_, i) => { const face = (k, kid) => h('div', { class: 'bb-face', style: `transform:rotateY(${k * 120}deg) translateZ(${deep}px)` }, kid);
      return h('div', { class: 'bb-prism', style: `left:${i * w}px;width:${w + .6}px` }, face(0, copy(from, i)), face(way, copy(to, i)), face(-way, null)); });
    const el = h('div', { class: 'bb-slats', 'aria-hidden': 'true' }, prisms); el.inert = true; screen.append(el); screen.classList.add('turning');
    const p = { v: 0 }, draw = () => slatTurns(n, p.v, { spread, back: flow }).forEach((d, i) => { prisms[i].style.transform = `translateZ(${-deep}px) rotateY(${-way * d}deg)`; }); draw();
    now = { el, tl: gsap.to(p, { v: 1, duration: secs, ease: 'none', onUpdate: draw, onComplete: stop }) };
  } };
}
