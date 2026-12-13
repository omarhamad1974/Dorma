/* ================= DESIGN → COLOURS → "WHERE EACH COLOUR GOES" =================
   A window with a small sample of the site in dark AND light mode, drawn with the draft's colours. Every part carries a
   numbered dot that matches a colour in the list; pointing at (or tapping) a colour outlines and labels every part it
   changes in both modes, and tapping a part picks the colour that paints it. Each colour opens the colour wheel right
   there, and the samples redraw as it changes. Rules (which key, what follows what): colourmap.js. */
import { h } from './core';
import { Store } from './store';
import { touch, colorPanel, openPanel, Admin } from './admin';
import { ROLES, ROLE, PARTS, getColour, setColour, painters, sampleColours, roleNote, seeThrough, makeSolid } from './colourmap';
import './colourmap.css';

const MODES = [['dark', 'Dark mode'], ['light', 'Light mode']];
const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/></svg>';
const ICON2 = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="18" height="12" rx="2"/><path d="M8 7V5h8v2M3 12h18"/></svg>';

/* Sample words in both languages (the sample can switch to Arabic, right to left) */
const W = {
  en: { menu: ['Work', 'Services', 'Contact'], eyebrow: 'Printing and production', heading: 'Print that gets noticed', text1: 'Business cards, banners and booths, ', hi: 'designed and printed', text2: ' in one place.',
    flow: ['Brief', 'Design', 'Print'], button: 'Ask for a price', c1: 'Printing', c1t: 'Offset and digital print.', c2: 'Booths', c2t: 'Stands for shows and events.', modal: 'Pop-up', modalT: 'Pop-up title', modalX: 'Text inside a pop-up.' },
  ar: { menu: ['أعمالنا', 'الخدمات', 'تواصل'], eyebrow: 'الطباعة والإنتاج', heading: 'طباعة تلفت الأنظار', text1: 'بطاقات أعمال ولافتات وأجنحة، ', hi: 'تصميم وطباعة', text2: ' في مكان واحد.',
    flow: ['الفكرة', 'التصميم', 'الطباعة'], button: 'اطلب عرض سعر', c1: 'الطباعة', c1t: 'طباعة أوفست ورقمية.', c2: 'الأجنحة', c2t: 'أجنحة للمعارض والفعاليات.', modal: 'نافذة', modalT: 'عنوان النافذة', modalX: 'نص داخل النافذة.' }
};

const IDLE = 'Point at or tap a colour to see where it goes. Tap a colour square to change it.';
const num = id => ROLES.findIndex(r => r.id === id) + 1;

export function openColourMap() {
  const T = Store.draft.theme;
  let pinned = '', hover = '', lang = 'en', dots = true, phoneMode = 'dark';
  const prevFocus = document.activeElement;

  const scrim = h('div', { class: 'cm-scrim' });
  const box = h('div', { class: 'cm', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Where each colour goes' });
  const samples = h('div', { class: 'cm-samples' });
  const list = h('div', { class: 'cm-list', role: 'list' });
  const status = h('p', { class: 'cm-status', 'aria-live': 'polite' });

  /* ---------- the sample page ---------- */
  const P = (part, tag, attrs, ...kids) => h(tag, { ...attrs, 'data-part': part }, ...kids);
  function sample(mode) {
    const c = sampleColours(T, mode), w = W[lang], ty = T.type || {};
    const font = n => `"${n}","${ty.arabic || 'IBM Plex Sans Arabic'}",system-ui,sans-serif`;
    const style = `--c-ink:${c.ink};--c-panel:${c.panel};--c-fg:${c.fg};--c-accent:${c.accent};--c-muted:${c.muted};--c-line:${c.line};--c-heading:${c.heading};--c-sub:${c.sub};--c-text:${c.text};--c-icon:${c.icon};--c-sec:${c.section};--c-head:${c.header};--c-soft:${c.accentSoft};--c-aline:${c.accentLine};--c-glow:${c.accentGlow};--c-display:${font(T.display || 'Sora')};--c-body:${font(T.body || 'Inter')}`;
    const site = P('page', 'div', { class: 'cm-site', style, dir: lang === 'ar' ? 'rtl' : 'ltr', lang },
      P('header', 'div', { class: 'cm-head' }, h('span', { class: 'cm-logo', text: 'DORMA' }),
        h('span', { class: 'cm-menu' }, ...w.menu.map(t => P('menu', 'span', { text: t })))),
      P('section', 'div', { class: 'cm-sec' },
        P('eyebrow', 'p', { class: 'cm-eyebrow' }, P('eyebrowNum', 'b', { text: '01' }), ' ' + w.eyebrow),
        P('heading', 'h4', { class: 'cm-h', text: w.heading }),
        P('text', 'p', { class: 'cm-p' }, w.text1, P('highlight', 'em', { text: w.hi }), w.text2),
        h('div', { class: 'cm-flow' }, P('flowActive', 'span', { class: 'on', text: w.flow[0] }), P('line', 'i', {}), P('flowStep', 'span', { text: w.flow[1] }), h('i', {}), h('span', { text: w.flow[2] })),
        P('button', 'span', { class: 'cm-btn' }, P('buttonText', 'span', { text: w.button }), h('span', { class: 'cm-arr', html: ARROW }))),
      h('div', { class: 'cm-cards' },
        ...[[w.c1, w.c1t, ICON], [w.c2, w.c2t, ICON2]].map(([t, x, ic], i) => P('card', 'div', { class: 'cm-card' },
          i === 0 ? P('cardIcon', 'span', { class: 'cm-ic', html: ic }) : h('span', { class: 'cm-ic', html: ic }),
          i === 0 ? P('cardTitle', 'b', { text: t }) : h('b', { text: t }), i === 0 ? P('cardText', 'span', { text: x }) : h('span', { text: x })))),
      P('modal', 'div', { class: 'cm-modal' }, h('small', { text: w.modal }), P('modalTitle', 'b', { text: w.modalT }), h('span', { text: w.modalX }), h('i', { class: 'cm-x', 'aria-hidden': 'true', text: '×' })));
    const layer = h('div', { class: 'cm-layer', 'aria-hidden': 'true' });
    const wrap = h('div', { class: 'cm-frame', 'data-mode': mode }, h('div', { class: 'cm-mode' }, h('b', { text: mode === 'dark' ? 'Dark mode' : 'Light mode' })), h('div', { class: 'cm-stage' }, site, layer));
    site.addEventListener('click', e => { const el = e.target.closest('[data-part]'); if (!el) return; const role = painters(T, mode)[el.dataset.part];
      pin(role === pinned ? '' : role, { scroll: true, from: PARTS[el.dataset.part] + ' (' + (mode === 'dark' ? 'dark' : 'light') + ')' }); });
    return wrap;
  }
  /* numbered dots on every part and labels on the parts of the colour in focus */
  function mark() {
    const role = hover || pinned;
    samples.querySelectorAll('.cm-frame').forEach(fr => {
      const mode = fr.dataset.mode, p = painters(T, mode), stage = fr.querySelector('.cm-stage'), layer = fr.querySelector('.cm-layer');
      layer.textContent = ''; const sr = stage.getBoundingClientRect(); if (!sr.width) return; const tags = [];
      stage.querySelectorAll('[data-part]').forEach(el => {
        const part = el.dataset.part, r = el.getBoundingClientRect(), hit = !!role && p[part] === role;
        el.classList.toggle('cm-hit', hit); el.classList.toggle('cm-big', ['page', 'section', 'header'].includes(part));
        const x = Math.max(0, r.left - sr.left), y = Math.max(0, r.top - sr.top);
        const big = ['page', 'section'].includes(part);
        const at = `left:${Math.max(2, Math.min(sr.width - 22, x + (big ? 6 : -8)))}px;top:${Math.max(2, y + (big ? 6 : -8))}px`;
        if (hit && !tags.some(t => t[5] === part)) tags.push([h('span', { class: 'cm-tag', text: PARTS[part] }), x, y, r.height, big || part === 'header', part]);
        else if (dots && !role) layer.append(h('span', { class: 'cm-dot', style: at, title: PARTS[part] + ': ' + ROLE[p[part]].label, text: String(num(p[part])) }));
      });
      /* labels sit just above their part (inside it for the page, header and section), pushed aside when two meet */
      const placed = [];
      tags.forEach(([t, x, y, ht, inside]) => { layer.append(t); const tw = t.offsetWidth, th = t.offsetHeight;
        let left = Math.max(2, Math.min(sr.width - tw - 2, inside ? x + 6 : x)), top = inside ? y + 6 : y - th - 2;
        if (top < 2) top = Math.min(sr.height - th - 2, y + ht + 2);
        for (let k = 0; k < 6; k++) { const hitTag = placed.find(q => left < q.l + q.w + 3 && left + tw + 3 > q.l && top < q.t + q.h && top + th > q.t); if (!hitTag) break;
          left = hitTag.l + hitTag.w + 4; if (left + tw > sr.width - 2) { left = Math.max(2, x); top = hitTag.t + hitTag.h + 2; } }
        t.style.left = left + 'px'; t.style.top = top + 'px'; placed.push({ l: left, t: top, w: tw, h: th }); });
    });
    list.querySelectorAll('.cm-row').forEach(r => { r.classList.toggle('on', r.dataset.role === role); r.setAttribute('aria-pressed', r.dataset.role === pinned ? 'true' : 'false'); });
  }
  function drawSamples() {
    samples.textContent = '';
    samples.classList.toggle('one', false);
    MODES.forEach(([m]) => { const s = sample(m); s.classList.toggle('cm-hide-phone', m !== phoneMode); samples.append(s); });
    requestAnimationFrame(mark);
  }
  function pin(role, { scroll = false, from = '' } = {}) {
    pinned = role; hover = '';
    if (role) status.textContent = (from ? from + ' uses ' : '') + ROLE[role].label + '. ' + ROLE[role].what;
    else status.textContent = IDLE;
    mark();
    if (scroll && role) { const row = list.querySelector(`[data-role="${role}"]`); if (row) row.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  }

  /* ---------- the colour list ---------- */
  function changed() { touch({ theme: true }); drawSamples(); drawList(); }
  function swatch(r, mode) {
    const v = getColour(T, r.id, mode), shown = sampleColoursValue(r.id, mode);
    const b = h('button', { type: 'button', 'data-sw': r.id + ':' + mode, class: 'cm-sw' + (v ? '' : ' empty'), style: 'background:' + shown, title: 'Change ' + r.label + ' (' + (mode === 'dark' ? 'dark mode' : 'light mode') + ')',
      'aria-label': 'Change ' + r.label + ', ' + (mode === 'dark' ? 'dark mode' : 'light mode') + ', now ' + (v || 'empty') });
    b.addEventListener('click', e => { e.stopPropagation(); pin(r.id);
      colorPanel(b, { value: v || hexOf(shown) || '#888888', title: r.label + ' · ' + (mode === 'dark' ? 'dark mode' : 'light mode'), onPick: hex => { setColour(T, r.id, mode, hex); touch({ theme: true }); drawSamples(); paintSwatches(); },
        onClose: () => setTimeout(() => { if (document.body.contains(scrim) && !document.querySelector('.cpanel')) drawList(); }, 350) }); });
    const note = roleNote(T, r.id, mode);
    const tools = [];
    if (r.follows && v) tools.push(h('button', { type: 'button', class: 'linkish', text: 'Use ' + ROLE[r.follows].label, onclick: e => { e.stopPropagation(); setColour(T, r.id, mode, ''); changed(); } }));
    if (v && seeThrough(T, r.id, mode)) tools.push(h('button', { type: 'button', class: 'linkish', text: 'Make it solid', title: r.id === 'header' ? 'The header strength is shared by both modes' : '', onclick: e => { e.stopPropagation(); makeSolid(T, r.id, mode); changed(); } }));
    return h('div', { class: 'cm-cell' }, h('small', { class: 'cm-cell-m', text: mode === 'dark' ? 'Dark' : 'Light' }),
      h('span', { class: 'cm-cell-row' }, b, h('code', { text: v || 'empty' })), h('small', { class: 'cm-note', text: note, hidden: !note }), ...tools);
  }
  const hexOf = v => (/^#[\da-f]{6}$/i.test(v) ? v : '');
  function sampleColoursValue(id, mode) {
    const c = sampleColours(T, mode);
    return ({ ink: c.ink, panel: c.panel, accent: c.accent, fg: c.fg, heading: c.heading, sub: hexOf(getColour(T, 'sub', mode)) || c.fg, text: hexOf(getColour(T, 'text', mode)) || c.fg, icon: c.icon,
      section: getColour(T, 'section', mode) || c.ink, header: getColour(T, 'header', mode) || c.ink })[id];
  }
  function row(r) {
    const el = h('div', { class: 'cm-row', role: 'listitem', 'data-role': r.id, tabindex: '0', 'aria-pressed': 'false' },
      h('span', { class: 'cm-num', text: String(num(r.id)) }),
      h('div', { class: 'cm-txt' }, h('b', { text: r.label }), h('span', { text: r.what })),
      h('div', { class: 'cm-cells' }, swatch(r, 'dark'), swatch(r, 'light')));
    el.addEventListener('mouseenter', () => { hover = r.id; mark(); });
    el.addEventListener('mouseleave', () => { hover = ''; mark(); });
    el.addEventListener('click', () => pin(pinned === r.id ? '' : r.id));
    el.addEventListener('keydown', e => { if (e.target === el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pin(pinned === r.id ? '' : r.id); } });
    return el;
  }
  /* while the colour wheel is open: update the squares in place (the wheel stays anchored to its square) */
  function paintSwatches() {
    list.querySelectorAll('[data-sw]').forEach(b => { const [id, mode] = b.dataset.sw.split(':'), v = getColour(T, id, mode);
      b.style.background = sampleColoursValue(id, mode); b.classList.toggle('empty', !v);
      const code = b.parentNode.querySelector('code'); if (code) code.textContent = v || 'empty';
      const note = b.closest('.cm-cell').querySelector('.cm-note'); if (note) { const t = roleNote(T, id, mode); note.textContent = t; note.hidden = !t; } });
  }
  function drawList() { list.textContent = ''; ROLES.forEach(r => list.append(row(r))); mark(); }

  /* ---------- tools ---------- */
  const seg = (items, cur, set, label) => { const g = h('div', { class: 'cm-seg', role: 'group', 'aria-label': label });
    items.forEach(([v, t]) => g.append(h('button', { type: 'button', class: v === cur() ? 'on' : '', 'aria-pressed': v === cur() ? 'true' : 'false', text: t, onclick: () => { set(v); g.querySelectorAll('button').forEach(b => { const on = b.textContent === t; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }); } })));
    return g; };
  const modeSeg = seg(MODES.map(([m, t]) => [m, t]), () => phoneMode, v => { phoneMode = v; drawSamples(); }, 'Which mode to show');
  modeSeg.classList.add('cm-phone-only');
  const langSeg = seg([['en', 'English'], ['ar', 'عربي']], () => lang, v => { lang = v; drawSamples(); }, 'Sample language');
  const dotBtn = h('label', { class: 'cm-check' }, h('input', { type: 'checkbox', checked: true, onchange: e => { dots = e.target.checked; mark(); } }), 'Numbers');

  function close() {
    document.removeEventListener('keydown', onKey, true); removeEventListener('resize', onResize); ro.disconnect(); scrim.remove();
    const y = scrollY; if (Admin.panel) openPanel(Admin.panel); requestAnimationFrame(() => scrollTo(0, y));
    if (prevFocus && prevFocus.focus) try { prevFocus.focus(); } catch (e) { /* gone */ }
  }
  const onKey = e => { if (e.key !== 'Escape') return; if (document.querySelector('.cpanel')) return; e.preventDefault(); if (pinned) pin(''); else close(); };
  let rt = 0; const onResize = () => { cancelAnimationFrame(rt); rt = requestAnimationFrame(mark); };
  const ro = new ResizeObserver(onResize);

  box.append(
    h('div', { class: 'cm-top' },
      h('div', { class: 'cm-ttl' }, h('b', { text: 'Where each colour goes' }), h('span', { text: 'Your colours on a small sample of the site. Point at a colour (or tap it) to see every part it changes, in dark and light mode. Tap a part of the sample to find its colour. Tap a colour square to change it.' })),
      h('div', { class: 'cm-tools' }, modeSeg, langSeg, dotBtn, h('button', { type: 'button', class: 'btn sm primary', text: 'Done', onclick: close }))),
    h('div', { class: 'cm-body' }, h('div', { class: 'cm-left' }, samples, status), list));
  scrim.append(box);
  scrim.addEventListener('click', e => { if (e.target === scrim) close(); });
  document.body.append(scrim);
  document.addEventListener('keydown', onKey, true); addEventListener('resize', onResize); ro.observe(samples);
  samples.addEventListener('scroll', onResize, { passive: true });
  status.textContent = IDLE; drawSamples(); drawList();
  box.querySelector('.cm-tools .btn.primary').focus();
  return { close };
}
