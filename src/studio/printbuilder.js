/* ================= CHOOSE PRINT IN 3D · THE FORM =================
   One question at a time beside the object that shows the answer. It fills the same picks as the tick boxes
   (printforms.js), so prices, the request and the Inbox stay the same. Given to printformsite.js as the form of one
   product when the section's look is '3d', the product can be drawn (kindOf) and the visitor's browser can draw it. */
import { gsap } from 'gsap';
import { h, ui, plain, reduce, ARROW_SVG, esc, LANG } from './core';
import { ASK, OWN, answered, jobLines, jobQty, shownGroups, tapOption } from './printforms';
import { logoBar } from './logopreviewsite';
import { choiceArt } from './printicons';
import { printStage } from './printstage';
import { ownSizeBox, sizeSliders } from './printsize';
import { blockedWhy, jobProblems, mmWords, ownRange, ownSize } from './printrules';
import { RANGE, biggest, helpOf, kindOf, lookOf, parseSize, roleOf, sizeWords, valueOf } from './printvisual';

const P = (v) => plain(v == null ? '' : v), mineOf = (v) => (v && typeof v === 'object' ? (LANG.cur === 'ar' ? v.ar || v.en : v.en) : v) || '';
const INKS = [['#14233f', '#ffcb08'], ['#0b6e4f', '#f2c14e'], ['#b3122e', '#ffd9c7'], ['#f0ece2', '#e4572e'], ['#6c2bd9', '#7fe7dc']];

/**
 * @param {any} cfg  @param {any} sec  @param {any} p  the product  @param {any} job
 * @param {{ changed: (wait?: number) => void, done: () => void, plain: (failed?: boolean) => void, missed: () => string[] }} on
 */
export function printBuilder(cfg, sec, p, job, on) {
  const kind = kindOf(p), groups = shownGroups(p), max = biggest(p), v3 = p.v3 || {}, R = RANGE[kind];
  const steps = [...groups.map((g) => ({ id: g.id, g, role: roleOf(g) })), { id: '_qty', g: null, role: '_qty' }]; let at = 0, peek = null;
  const stage = printStage(cfg, { design: { cover: v3.cover, inside: v3.inside, color: v3.color, name: v3.name }, tryLogo: sec.tryLogo !== false, label: P(p.title) });
  const rail = h('ol', { class: 'pb-rail' }), panel = h('div', { class: 'pb-panel' }), sum = h('div', { class: 'pb-sum', role: 'group', 'aria-label': ui('Your request') }), tools = h('div', { class: 'pb-tools' });
  const el = h('div', { class: 'pb' }, h('div', { class: 'pb-view' }, stage.el, tools), h('div', { class: 'pb-side' }, rail, panel, sum));
  /** What stands there while the binding isn't chosen: the first one these pages can have. */
  const canBind = (j) => { const g = groups.find((x) => roleOf(x) === 'bind'); if (!g || answered(j.picks[g.id])) return {}; const o = g.options.find((x) => !blockedWhy(p, j, g, x)); return o && valueOf('bind', o) ? { bind: valueOf('bind', o) } : {}; };
  const mine = (j) => ({ ...lookOf(p, j), ...canBind(j), art: /letter/.test(p.id) || /letterhead|رسمية/i.test(JSON.stringify(p.title || '')) ? 'letter' : '' });
  const ar = LANG.cur === 'ar', problems = () => jobProblems(p, job, ui, ar), problemAt = (s) => problems().find((x) => x.id === s.id);
  const show = () => { const s = steps[at], j = peek || job, L = mine(j), own = Object.values(j.picks).some((v) => Array.isArray(v) && v.includes(OWN)); stage.show(L, s.role, { big: own ? { w: Math.max(L.w, max ? max.w : 0), h: Math.max(L.h, max ? max.h : 0) } : max, friend: s.role === 'size' && sec.scale === false ? 'none' : undefined }); };
  const isDone = (s) => (s.id === '_qty' ? !!jobQty(job) : answered(job.picks[s.id])) && !problemAt(s);
  const said = (s) => (s.id === '_qty' ? jobQty(job) : (jobLines({ ...p, groups: [s.g] }, job, ui)[0] || {}).a || '');
  const need = (s) => (s.id === '_qty' ? true : !!s.g.required);

  /** The bars at the top (one per question), and the list of what is chosen so far. */
  function drawRail() {
    rail.textContent = ''; sum.textContent = '';
    steps.forEach((s, i) => { const miss = on.missed().includes(s.id), name = s.g ? P(s.g.label) : ui('Quantity'), v = said(s), cls = (i === at ? 'on ' : '') + (isDone(s) ? 'done ' : '') + (miss ? 'miss' : '');
      rail.append(h('li', { class: cls }, h('button', { type: 'button', 'aria-label': name + (v ? ': ' + v : ''), title: name, 'aria-current': i === at ? 'step' : null, onclick: () => go(i) }, h('i', { 'aria-hidden': 'true' }))));
      if (v || miss) sum.append(h('button', { type: 'button', class: cls, onclick: () => go(i) }, h('small', { text: name }), h('b', { text: v || ui('Choose one') }))); });
    sum.hidden = !sum.children.length;
  }
  const pictured = (o, role) => choiceArt(role, valueOf(role, o), { max: max ? Math.max(max.w, max.h) : 30 });
  function choice(s, id, label, art, help, tap, onNow, why = '') {
    const cut = s.role === 'size' && !help && label.match(/^(.+?)\s*\((.+)\)$/); if (cut) { label = cut[1]; help = cut[2]; } // "A4 (21 × 29.7 cm)" on two lines
    const b = h('button', { type: 'button', class: 'pb-c' + (onNow ? ' on' : '') + (art ? '' : ' pb-plain'), 'aria-pressed': String(onNow), 'data-k': s.id + ':' + id }, art ? h('span', { class: 'pb-art', html: art }) : null, h('span', { class: 'pb-w' }, h('b', { text: label }), help && !why ? h('small', { text: help }) : null, why ? h('small', { class: 'pb-why', text: why }) : null));
    if (why && !onNow) { b.setAttribute('aria-disabled', 'true'); b.classList.add('off'); } else b.addEventListener('click', tap); return b;
  }
  /** With a mouse, pointing at a choice already shows it. */
  const tryOn = (b, picks) => { b.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'mouse') return; peek = { ...job, ...picks() }; show(); }); b.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'mouse' || !peek) return; peek = null; show(); }); };
  const refocus = (k) => { const b = panel.querySelector('[data-k="' + CSS.escape(k) + '"]'); if (b) b.focus({ preventScroll: true }); };
  const update = (k, wait) => { peek = null; on.changed(wait); drawRail(); drawPanel(false); show(); if (k) refocus(k); };

  function sizeBox(s) {
    const [, hi, , w0, h0] = R || RANGE.sign, now = parseSize(job.picks[s.id]) || { w: w0, h: h0 }, big = hi > 100, vals = { w: now.w, h: now.h };
    const box = sizeSliders(R || RANGE.sign, vals, () => { job.picks[s.id] = sizeWords(vals.w, vals.h, ui('cm')); on.changed(400); drawRail(); show(); });
    if (big) box.append(h('p', { class: 'bf-note', text: ui('Drag, or type the size. The person shows how large it really is.') }));
    if (!answered(job.picks[s.id])) { job.picks[s.id] = sizeWords(vals.w, vals.h, ui('cm')); on.changed(400); }
    return box;
  }
  /** What has to be put right in this question, with the numbers that work. */
  function problemBox(s) {
    const box = h('div', { class: 'pf-prob', role: 'status' }), draw = () => { const x = problemAt(s); box.textContent = ''; box.hidden = !x; if (!x) return;
      box.append(h('p', { text: x.text }), ...x.use.map((n) => h('button', { type: 'button', class: 'bf-chip sm', text: ui('Use') + ' ' + n, onclick: () => { job.picks[s.id] = String(n); update(''); } }))); };
    draw(); return { box, draw };
  }
  function pagesBox(s, said2) {
    const r = h('input', { type: 'range', min: '4', max: '200', step: '4', 'aria-label': P(s.g.label) }), n = h('input', { type: 'number', min: '1', max: '9999', step: '1', inputmode: 'numeric', 'aria-label': P(s.g.label) }); r.value = job.picks[s.id] || '16'; n.value = job.picks[s.id] || '';
    r.addEventListener('input', () => { n.value = r.value; job.picks[s.id] = r.value; on.changed(400); drawRail(); said2(); show(); }); n.addEventListener('input', () => { job.picks[s.id] = n.value; r.value = n.value || '16'; on.changed(400); drawRail(); said2(); show(); });
    return h('div', { class: 'pb-size' }, h('div', { class: 'pb-dim' }, h('span', { text: P(s.g.label) }), s.role === 'pages' ? r : null, h('span', { class: 'pb-num' }, n)));
  }
  function qtyBox(s) {
    const box = h('div', { class: 'pb-cs pb-qty' }); p.qtys.forEach((q) => { const b = choice(s, String(q), q.toLocaleString('en-US'), '', '', () => { job.qty = job.qty === q ? null : q; job.other = ''; update('_qty:' + q); }, job.qty === q); tryOn(b, () => ({ qty: q, other: '' })); box.append(b); });
    if (p.otherQty !== false || !p.qtys.length) { const i = h('input', { type: 'text', inputmode: 'numeric', maxlength: '40', class: 'pf-other', placeholder: ui('Other quantity'), 'aria-label': ui('Other quantity') }); i.value = job.other; i.addEventListener('input', () => { job.other = i.value; if (i.value.trim()) { job.qty = null; box.querySelectorAll('.on').forEach((b) => { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); }); } on.changed(500); drawRail(); show(); }); box.append(i); }
    return box;
  }
  function drawPanel(moved) {
    const s = steps[at], g = s.g, v = job.picks[s.id], trouble = problemBox(s); panel.textContent = ''; const name = g ? P(g.label) : ui('How many do you need?'), miss = on.missed().includes(s.id);
    panel.append(h('p', { class: 'pb-count', text: ui('Step') + ' ' + (at + 1) + ' / ' + steps.length }), h('h4', { class: 'pb-q' + (miss ? ' miss' : ''), tabindex: '-1', text: name + (need(s) ? '\u00a0*' : '') })); const help = g ? P(g.help) || (g.kind === 'many' ? ui('You can pick more than one') : '') : ''; if (help) panel.append(h('p', { class: 'pb-help', text: help })); const cover = g && s.role === 'pages' && g.count ? ui(g.count === 'in' ? 'Count the cover too: it is 4 pages.' : 'Count the inside pages only, without the cover.') : ''; if (cover) panel.append(h('p', { class: 'pb-help', text: cover }));
    if (!g) panel.append(qtyBox(s));
    else if (g.kind === 'text' && s.role === 'size' && R) panel.append(sizeBox(s));
    else if (g.kind === 'number') panel.append(pagesBox(s, trouble.draw));
    else if (g.kind === 'text') { const i = h('input', { type: 'text', maxlength: '200', class: 'pb-text', 'aria-label': name }); i.value = v || ''; i.addEventListener('input', () => { job.picks[s.id] = i.value; on.changed(500); drawRail(); show(); }); panel.append(i); }
    else { const box = h('div', { class: 'pb-cs', role: 'group', 'aria-label': name });
      g.options.forEach((o) => { const why = blockedWhy(p, job, g, o, ui, ar), b = choice(s, o.id, P(o.label), pictured(o, s.role), mineOf(helpOf(s.role, o)), () => { job.picks[s.id] = tapOption(g.kind, job.picks[s.id], o.id); update(s.id + ':' + o.id); }, Array.isArray(v) && v.includes(o.id), why); if (!why) tryOn(b, () => ({ picks: { ...job.picks, [s.id]: g.kind === 'one' ? [o.id] : [...new Set([...(job.picks[s.id] || []).filter((x) => x !== ASK), o.id])] } })); box.append(b); });
      const range = ownRange(p, g), mineOn = !!range && Array.isArray(v) && v.includes(OWN); if (range) box.append(choice(s, OWN, ui('Your own size'), '', '', () => { if (mineOn) { job.picks[s.id] = []; update(s.id + ':' + OWN); return; } const L = mine(job), put = (x) => Math.max(range[0], Math.min(range[1], x)); (job.own = job.own || {})[s.id] = job.own[s.id] || mmWords({ w: put(L.w), h: put(L.h) }, ui('mm')); job.picks[s.id] = [OWN]; update(s.id + ':' + OWN); }, mineOn));
      if (sec.advise !== false) box.append(choice(s, ASK, ui('Not sure, advise me'), '', '', () => { job.picks[s.id] = tapOption(g.kind, job.picks[s.id], ASK); update(s.id + ':' + ASK); }, Array.isArray(v) && v.includes(ASK))); panel.append(box);
      if (mineOn) { const vals = ownSize(range, job.own[s.id]) || { w: range[0], h: range[0] }; panel.append(ownSizeBox(range, vals, (t) => { job.own[s.id] = t; on.changed(400); drawRail(); show(); })); } }
    panel.append(trouble.box);
    const end = at === steps.length - 1; panel.append(h('div', { class: 'pb-nav' }, at ? h('button', { type: 'button', class: 'bf-back', text: ui('Back'), onclick: () => go(at - 1) }) : h('span'), h('button', { type: 'button', class: 'more', 'data-next': '', html: esc(end ? ui('Continue to your details') : ui('Next')) + ARROW_SVG, onclick: () => (end ? on.done() : go(at + 1)) })));
    if (moved && !reduce) gsap.fromTo(panel.children, { y: 12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.35, stagger: 0.04, ease: 'power3.out', clearProps: 'transform,opacity,visibility' });
  }
  function go(i, focus = true) { at = Math.max(0, Math.min(steps.length - 1, i)); peek = null; drawRail(); drawPanel(true); show(); if (focus) { const q = panel.querySelector('.pb-q'); if (q) q.focus({ preventScroll: true }); } }

  /* colours, the visitor's logo, and the way back to tick boxes */
  if (sec.inks !== false && !v3.cover) { const own = [stage.design.color, stage.design.pop], box = h('div', { class: 'pb-inks', role: 'group', 'aria-label': ui('Try a colour') }), list = [own, ...INKS.filter((c) => c[0] !== own[0])];
    list.forEach((c, i) => { const b = h('button', { type: 'button', 'aria-label': ui('Try a colour') + ' ' + (i + 1), 'aria-pressed': String(!i), style: '--a:' + c[0] + ';--b:' + c[1], onclick: () => { stage.colour(c[0], c[1]); [...box.children].forEach((x) => x.setAttribute('aria-pressed', String(x === b))); } }); box.append(b); }); tools.append(box); }
  tools.append(h('button', { type: 'button', class: 'bf-back pb-simple', text: ui('Show as a simple form'), onclick: () => { stage.stop(); on.plain(); } }));
  if (sec.tryLogo !== false) el.querySelector('.pb-view').append(h('div', { class: 'pb-logo' }, logoBar(cfg, { compact: true, words: { title: P(sec.tryTitle) || ui('See your logo on it') } })));
  stage.onFail = () => { stage.stop(); on.plain(true); };
  drawRail(); drawPanel(false); show();
  return { el, stop: stage.stop,
    /** Opens the first question that still needs an answer. */
    missing(ids) { const i = steps.findIndex((s) => ids.includes(s.id)); if (i >= 0) go(i); }, refresh() { drawRail(); } };
}
