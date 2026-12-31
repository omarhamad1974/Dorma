/* The "Big and moving" look of a flow (rules: flowshowmodel.js). Four designs, all using each item's picture, words and button:
   - wheel  (Circle): a turning ring of pictures, the chosen one opens in the middle with its words beside it;
   - road   (Step path): a wide line across the page, a printed sheet travels along it from step to step;
   - story  (Vertical timeline): big steps down the page, the picture stays in view and changes as the visitor scrolls;
   - panels (Tabs): tall pictures side by side, the chosen one opens wide;
   - gears  (Gearbox): gears that drive each other, one per step; Run goes through the steps, on phones the words stand beside.
   An item without its own picture takes the one of the service or pop-up it opens; without any, its icon or number stands in.
   Everything is on the page from the start (search engines, screen readers); less motion = no turning by itself. */
import { gsap } from 'gsap';
import { h, flowAnim, presetTween, flowColors, accentVars, setVar, mediaBox, iconSvg, sanitizeSvg, richText, plain, esc, ui, ARROW_SVG, runAction, reduce, svgEl } from './core';
import { stepScene } from './stepslides';
import { waIcon } from './waicon';
import { showKind, autoSecs, wheelTurn, roadPath, roadAcross, gearTrain, gearTurn, gearPath } from './flowshowmodel';
import { combEl } from './honeycombsite';
import './flowshow.css';

const SHEET = '<g class="fs-sheet"><path d="M-15-19H9l7 7V19H-15Z"/><path class="fs-fold" d="M9-19v7h7"/><rect x="-9" y="8" width="5" height="5" fill="#00a4e4"/><rect x="-3" y="8" width="5" height="5" fill="#ed0677"/><rect x="3" y="8" width="5" height="5" fill="#ffcb08"/><path class="fs-lines" d="M-9-9H3M-9-3H9M-9 3H5"/></g>';

/** The big look of a flow, or null when it uses the simple one. Same shape as core.js flowBlock's answer. */
export function flowShow(cfg, flowId, { display = '', onAction = null } = {}) {
  const flow = (cfg.flows || []).find((f) => f.id === flowId), kind = showKind(cfg, flow, display); if (!kind) return null;
  const items = flow.items, n = items.length, scenes = items.map((it) => stepScene(cfg, it)), fc = flowColors(cfg, flow);
  const el = h('div', { class: `fshow fs-${kind} sz-${flow.size || 'm'}${flow.picSide === 'end' ? ' fs-end' : ''}${flow.custom && flow.custom.colors ? ' fs-own' : ''}`, role: 'group', 'aria-label': plain(flow.name) || 'Flow', 'data-flow': flow.id }); el.style.setProperty('--n', String(n));
  setVar(el.style, '--flow-fg', fc.text || null); setVar(el.style, '--flow-sep', fc.sep || null); accentVars(el.style, fc.accent); setVar(el.style, '--fs-ic', fc.icon || null);
  const box = h('div', { class: 'fs-box' }); el.append(box);

  /* the parts every design uses */
  const mark = (it, i) => { const svg = it.kind === 'svg' ? sanitizeSvg(it.svg) : it.icon ? iconSvg(cfg, it.icon) : ''; return svg ? h('span', { class: 'fs-ic', html: svg }) : h('b', { class: 'fs-no', text: String(i + 1) }); };
  const pic = (i, res = 900) => { const m = scenes[i].media; if (m) { const b = mediaBox(cfg, m, { ratio: 1.2, res }); b.classList.add('fs-ph'); if (b.firstElementChild) return b; } return h('span', { class: 'ph fs-ph fs-none' }, mark(items[i], i)); };
  const name = (i) => plain(items[i].label) || scenes[i].label || '';
  const words = (i) => { const it = items[i], act = scenes[i].action, own = plain(it.detail) ? it.detail : scenes[i].line;
    return h('div', { class: 'fs-txt' }, flow.numbers ? h('span', { class: 'fs-count', text: `${i + 1} / ${n}` }) : null, h('h3', { class: 'fs-t', text: name(i) }), flow.details !== false && plain(own) ? richText('p', { class: 'fs-d' }, own) : null,
      act ? h('button', { class: 'more', type: 'button', html: waIcon(cfg, act) + esc(plain(it.ctaLabel) || ui('Explore')) + ARROW_SVG, onclick: (e) => { e.stopPropagation(); hold(); if (onAction) onAction(it); else runAction(cfg, it.action, { flow, index: i }); } }) : null); };
  const pick = (i, cls, ...kids) => h('button', { class: 'fs-it ' + cls, type: 'button', 'aria-label': name(i), onclick: () => { hold(); go(i); } }, ...kids);

  if (kind === 'comb') { /* hexagons around the flow's own words; each runs its own action (honeycombsite.js) */
    const cells = items.map((it, i) => { const act = scenes[i].action, on = [h('span', { class: 'hxc-in' }, pic(i, 700), h('span', { class: 'hxc-t' }, flow.numbers ? h('small', { text: String(i + 1) }) : null, h('b', { text: name(i) }), flow.details !== false && plain(it.detail) ? h('small', { text: plain(it.detail) }) : null))];
      return act ? h('button', { class: 'fs-it', type: 'button', onclick: () => (onAction ? onAction(it) : runAction(cfg, it.action, { flow, index: i })) }, ...on) : h('div', { class: 'fs-it' }, ...on); });
    cells.forEach((c, i) => { if (!scenes[i].media) { const p = c.querySelector('.fs-none'); if (p) { const ic = p.firstChild; p.remove(); ic.classList.add('hxc-ic'); c.querySelector('.hxc-t').prepend(ic); } } });
    const mid = plain(flow.center) ? h('div', {}, h('span', { class: 'hxc-in' }, h('span', { class: 'hxc-t' }, h('b', { text: plain(flow.center) })))) : null, comb = combEl(cells, mid); box.append(comb);
    const play = (extra = 0, at = null, stagger = null) => { if (reduce) return; const a = flowAnim(cfg, flow), d = (at != null ? at : (+a.delay || 0)) + (at != null ? 0 : extra), gap = stagger != null ? stagger : a.mode === 'group' ? 0 : Math.max(+a.stagger || 0, .08);
      [mid, ...cells].filter(Boolean).forEach((c, i) => presetTween(c.firstChild, 'scale', { duration: Math.max(.5, +a.duration || .7), delay: d + i * gap, cfg })); };
    return { flow, el, flowEl: el, btns: cells, pairs: [], seps: [], design: flow.design, show: () => {}, setActive: () => {}, play };
  }

  let cur = -1, timer = 0, held = false, over = false, seen = false; const btns = [], units = [], draws = [];
  const alone = autoSecs(flow, kind), once = kind === 'gears' && !alone, secs = reduce ? 0 : once ? 3 : alone; let onHold = null; held = once; /* gears that wait: Run goes through them once */ el.style.setProperty('--auto', secs + 's');
  function hold() { held = true; clearTimeout(timer); el.classList.remove('fs-run'); if (onHold) onHold(); }
  function wait() { clearTimeout(timer); el.classList.remove('fs-run'); if (!secs || held || over || !seen || n < 2) return; void el.offsetWidth; el.classList.add('fs-run');
    timer = setTimeout(() => { if (!el.isConnected) return; if (document.hidden) return wait(); if (once && cur === n - 1) return hold(); go((cur + 1) % n); }, secs * 1000); }
  function go(i, now = false) { if (!items[i] || i === cur) return; const was = cur; cur = i;
    btns.forEach((b, j) => { b.classList.toggle('on', j === i); b.classList.toggle('past', j < i); b.setAttribute('aria-pressed', String(j === i)); }); draws.forEach((f) => f(i, was, now)); wait(); }
  /** One of several layers on top of each other: the chosen one shows, the others are out of reach. */
  const stack = (list) => { let z = 1; draws.push((i, was, now) => list.forEach((x, j) => { x.classList.toggle('on', j === i); x.classList.toggle('was', j === was && !now); x.toggleAttribute('inert', j !== i); if (j === i) x.style.zIndex = String(++z); })); };

  if (kind === 'wheel') {
    const mid = h('div', { class: 'fs-mid' }), wheel = h('div', { class: 'fs-spin' }), side = h('div', { class: 'fs-side' }), shots = [], texts = [];
    items.forEach((it, i) => { const s = h('div', { class: 'fs-shot', 'aria-hidden': 'true' }, pic(i)); shots.push(s); mid.append(s); const t = words(i); texts.push(t); side.append(t);
      const b = pick(i, 'fs-node', h('span', { class: 'fs-in' }, pic(i, 240)), h('span', { class: 'fs-lbl', text: name(i) })); b.style.setProperty('--a', (i / n) * 360 + 'deg'); btns.push(b); units.push(b.firstChild); wheel.append(b); });
    stack(shots); stack(texts); let turn = 0; draws.push((i, was, now) => { turn = wheelTurn(i, n, turn); wheel.classList.toggle('still', now); wheel.style.setProperty('--turn', turn + 'deg'); });
    box.append(h('div', { class: 'fs-wheelbox' }, svgEl('<svg class="fs-ring" viewBox="0 0 200 200" aria-hidden="true"><circle class="a" cx="100" cy="100" r="82"/><circle class="b" cx="100" cy="100" r="96"/><circle class="c" cx="100" cy="100" r="66" pathLength="1"/></svg>'), mid, wheel), side);
  } else if (kind === 'panels') {
    items.forEach((it, i) => { const p = h('div', { class: 'fs-panel' }), b = pick(i, 'fs-tab', h('span', { class: 'fs-lbl', text: name(i) })); btns.push(b); const t = words(i);
      const inn = h('div', { class: 'fs-in' }, pic(i, 1200), h('span', { class: 'fs-shade', 'aria-hidden': 'true' }), t, b, h('i', { class: 'fs-bar', 'aria-hidden': 'true' })); p.append(inn); units.push(inn); box.append(p);
      draws.push((c) => { p.classList.toggle('on', c === i); t.toggleAttribute('inert', c !== i); }); });
  } else if (kind === 'gears') {
    const train = h('div', { class: 'fs-train' }), side = h('div', { class: 'fs-side' }), rail = h('div', { class: 'fs-rail', 'aria-hidden': 'true' }, h('i'), ...items.map(() => h('b'))), turns = [], texts = items.map((it, i) => words(i));
    const run = secs && n > 1 ? h('button', { class: 'fs-runbtn', type: 'button', onclick: () => { if (!held) return hold(); held = false; over = false; if (cur === n - 1) go(0); else go(cur + 1); onHold(); } }) : null;
    if (run) { onHold = () => { run.innerHTML = esc(ui(held ? 'Run' : 'Pause')) + (held ? ARROW_SVG : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6v12M16 6v12"/></svg>'); }; onHold(); }
    items.forEach((it, i) => { const a = svgEl('<svg class="fs-teeth" aria-hidden="true"><path/></svg>'), b = svgEl('<svg class="fs-bolts" viewBox="-50 -50 100 100" aria-hidden="true">' + [0, 120, 240].map((d) => `<g transform="rotate(${d}) translate(41.5 0)"><circle r="3.6"/><path d="M-2 0H2M0-2V2"/></g>`).join('') + '</svg>');
      const g = pick(i, 'fs-gear', h('span', { class: 'fs-in' }, a, h('span', { class: 'fs-disc' }), b, h('span', { class: 'fs-hub' }, mark(it, i), h('span', { class: 'fs-lbl', text: name(i) })))); turns.push([a, b]); btns.push(g); units.push(g.firstChild); train.append(g); });
    box.append(train, h('div', { class: 'fs-foot' }, side, h('div', { class: 'fs-ctl' }, rail, run)));
    let T = null, was = 0; const spin = { v: 0 }, paint = () => { if (T) T.gears.forEach((_, i) => turns[i].forEach((s) => { s.style.transform = `rotate(${gearTurn(T.gears, i, spin.v).toFixed(2)}deg)`; })); };
    const reach = () => texts.forEach((t, i) => { t.classList.toggle('on', i === cur); t.toggleAttribute('inert', !!T && T.across && i !== cur); });
    const measure = () => { const W = train.clientWidth; if (!W || W === was) return; was = W; const flip = getComputedStyle(el).direction === 'rtl', k = { s: .82, l: 1.15 }[flow.size] || 1, wide = gearTrain(n, W, { flip, most: 17 * k });
      T = wide.across ? wide : gearTrain(n, Math.min(W * .5, 224 * k), { flip, across: false }); const x0 = T.across ? (W - T.w) / 2 : flip ? W - T.w : 0; el.classList.toggle('across', T.across); train.style.height = T.h + 'px';
      T.gears.forEach((g, i) => { const R = g.r + g.m, b = btns[i], [a] = turns[i]; b.style.cssText = `left:${x0 + g.x - R}px;top:${g.y - R}px;width:${R * 2}px;height:${R * 2}px;--r:${g.r}px`; a.setAttribute('viewBox', `${-R} ${-R} ${R * 2} ${R * 2}`); a.firstChild.setAttribute('d', gearPath(g.z, g.m));
        const t = texts[i]; t.style.top = T.across ? '' : g.y + 'px'; t.style.width = T.across ? '' : W - T.w - 16 + 'px'; if (t.parentNode !== (T.across ? side : train)) (T.across ? side : train).append(t); }); reach(); paint(); };
    draws.push((i, before, now) => { reach(); rail.style.setProperty('--at', String(n > 1 ? i / (n - 1) : 0)); [...rail.querySelectorAll('b')].forEach((d, j) => d.classList.toggle('on', j <= i)); if (!now && !reduce) gsap.to(spin, { v: spin.v + 90, duration: Math.min(2.2, Math.max(1.2, secs * .8)), ease: 'power2.inOut', onUpdate: paint, overwrite: true }); });
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(measure).observe(train); requestAnimationFrame(measure);
  } else if (kind === 'road') {
    const svg = svgEl('<svg class="fs-way" aria-hidden="true"><path class="fs-r1"/><path class="fs-r2" pathLength="1"/>' + SHEET + '</svg>'), [p1, p2] = svg.querySelectorAll('.fs-r1,.fs-r2'), sheet = svg.querySelector('.fs-sheet'); box.append(svg);
    const steps = items.map((it, i) => { const b = pick(i, 'fs-node', h('span', { class: 'fs-in' }, pic(i, 480))), t = words(i), s = h('div', { class: 'fs-step' + (i % 2 ? ' low' : '') }, b, t); btns.push(b); units.push(b.firstChild); box.append(s);
      t.addEventListener('click', () => { if (cur !== i) { hold(); go(i); } }); draws.push((c) => s.classList.toggle('on', c === i)); return s; });
    const at = { v: 0 }; let len = 0, stops = [], width = 0, across = false;
    const paint = () => { if (!len) return; const L = at.v * len, a = p1.getPointAtLength(L), b = p1.getPointAtLength(Math.min(len, L + 2)), c = p1.getPointAtLength(Math.max(0, L - 2)); const tilt = Math.atan2(b.y - c.y, Math.abs(b.x - c.x) + .01) * 57.3 * .5 * (b.x < c.x ? -1 : 1);
      const R = btns[0].offsetHeight / 2, near = Math.min(...stops.map((q) => Math.abs(q * len - L))), up = across ? 34 + (R * 1.14 - 6) * Math.max(0, 1 - near / (R * 1.6)) : 0; /* it hops over every picture */
      sheet.setAttribute('transform', `translate(${a.x.toFixed(1)} ${(a.y - up).toFixed(1)}) rotate(${tilt.toFixed(1)})`); p2.style.strokeDashoffset = String(1 - at.v); };
    const measure = () => { const r = box.getBoundingClientRect(); if (!r.width) return; across = roadAcross(box.offsetWidth, n); box.classList.toggle('across', across); const k = box.offsetWidth / r.width, r2 = box.getBoundingClientRect();
      const pts = btns.map((b) => { const q = b.getBoundingClientRect(); return { x: (q.left + q.width / 2 - r2.left) * k, y: (q.top + q.height / 2 - r2.top) * k }; });
      svg.setAttribute('viewBox', `0 0 ${box.offsetWidth} ${box.offsetHeight}`); const d = roadPath(pts, across); p1.setAttribute('d', d); p2.setAttribute('d', d); len = pts.length > 1 ? p1.getTotalLength() : 0;
      stops = pts.map((p, i) => { p2.setAttribute('d', roadPath(pts.slice(0, i + 1), across)); return i && len ? p2.getTotalLength() / len : 0; }); p2.setAttribute('d', d);
      gsap.killTweensOf(at); at.v = stops[Math.max(0, cur)] || 0; paint(); };
    draws.push((i, was, now) => { gsap.killTweensOf(at); if (now || reduce || !len) { at.v = stops[i] || 0; paint(); } else gsap.to(at, { v: stops[i], duration: Math.min(1.8, .8 + Math.abs(stops[i] - at.v)), ease: 'power2.inOut', onUpdate: paint }); });
    if (typeof ResizeObserver !== 'undefined') { const ro = new ResizeObserver(() => { const s = box.offsetWidth + 'x' + box.offsetHeight; if (s !== width) { width = s; measure(); } }); ro.observe(box); }
    steps.length && requestAnimationFrame(measure);
  } else {
    const view = h('div', { class: 'fs-view', 'aria-hidden': 'true' }), list = h('div', { class: 'fs-list' }, h('span', { class: 'fs-line', 'aria-hidden': 'true' }, h('i'))), shots = [], rows = [];
    items.forEach((it, i) => { const s = h('div', { class: 'fs-shot' }, pic(i, 1100)); shots.push(s); view.append(s);
      const b = pick(i, 'fs-node', h('span', { class: 'fs-in' })), r = h('div', { class: 'fs-row' }, b, h('div', { class: 'fs-own' }, pic(i, 700)), words(i)); btns.push(b); units.push(r); rows.push(r); list.append(r); b.addEventListener('click', () => r.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' })); });
    stack(shots); box.append(h('div', { class: 'fs-hold' }, view), list); const line = list.querySelector('.fs-line');
    draws.push((i) => { rows.forEach((r, j) => { r.classList.toggle('on', j === i); r.classList.toggle('past', j < i); }); const a = rows[i]; if (a.offsetHeight) line.style.setProperty('--to', ((btns[i].offsetTop + a.offsetTop + btns[i].offsetHeight / 2 - line.offsetTop) / Math.max(1, line.offsetHeight)).toFixed(3)); });
    if (typeof IntersectionObserver !== 'undefined') { const io = new IntersectionObserver((es) => { if (!el.isConnected) return io.disconnect(); es.forEach((e) => { if (e.isIntersecting) go(rows.indexOf(e.target)); }); }, { rootMargin: '-46% 0px -46% 0px' }); rows.forEach((r) => io.observe(r)); }
  }
  go(0, true); if (kind === 'gears') el.classList.add(flow.gearLook === 'site' ? 'fs-tint' : 'fs-metal');
  if (secs) { el.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') { over = true; wait(); } }); el.addEventListener('pointerleave', () => { over = false; wait(); }); el.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) hold(); });
    if (typeof IntersectionObserver !== 'undefined') { const io = new IntersectionObserver((es) => { if (!el.isConnected) { clearTimeout(timer); return io.disconnect(); } const was = seen; seen = es[es.length - 1].isIntersecting; if (was !== seen) wait(); }, { threshold: .35 }); io.observe(el); } }

  const play = (extra = 0, at = null, stagger = null) => { if (reduce) return; const a = flowAnim(cfg, flow), d = (at != null ? at : (+a.delay || 0)) + (at != null ? 0 : extra), gap = stagger != null ? stagger : a.mode === 'group' ? 0 : Math.max(+a.stagger || 0, .09);
    units.forEach((u, i) => { const own = items[i].anim && items[i].anim.preset ? items[i].anim : a; presetTween(u, own.preset, { duration: Math.max(.5, +own.duration || .8), delay: d + i * gap + (own !== a ? +own.delay || 0 : 0), cfg }); });
    const r = el.querySelector('.fs-ring .c'); if (r) gsap.fromTo(r, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut', delay: d });
    const p = el.querySelector('.fs-r1'); if (p) gsap.fromTo(p, { autoAlpha: 0 }, { autoAlpha: 1, duration: 1, delay: d }); };
  return { flow, el, flowEl: el, btns, pairs: [], seps: [], design: flow.design, show: go, setActive: (i) => go(i), play };
}
