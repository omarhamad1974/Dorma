/* ================= STUDIO › DESIGN › WHAT DO YOU WANT TO CHANGE? =================
   A small sample page drawn with the draft's own colours and fonts. Tap a part and its whole-site settings are listed
   beside it; each opens the exact card. The parts and where they lead: changemap.js. */
import './changemap.css';
import { h } from './core';
import { Store } from './store';
import { card, openPanel, Admin } from './admin';
import { revealEl } from './comfort';
import { panelLevel } from './roles';
import { sampleColours } from './colourmap';
import { CHANGE_PARTS, changePart, changesFor } from './changemap';

const allowed = (k) => panelLevel(Store.perms, k) !== 'none';
/** Opens a tab and brings one of its cards into view, open. */
export function openCard(panel, title) {
  if (['carousels', 'modals', 'flows'].includes(panel)) Admin.sel[panel] = null;
  openPanel(panel); if (!title) return;
  setTimeout(() => {
    const el = [...document.querySelectorAll('#admBody .card-a')].find((c) => { const t = c.querySelector(':scope > h2'); return t && t.textContent.trim().startsWith(title); });
    if (!el) return;
    revealEl(el, panel); el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    el.classList.add('find-hit'); setTimeout(() => el.classList.remove('find-hit'), 1800);
  }, 120);
}

export function changeMapCard() {
  const D = Store.draft, T = D.theme, side = h('div', { class: 'cg-side', 'aria-live': 'polite' }), site = h('div', { class: 'cg-site' });
  const mode = document.querySelector('.adm.light') ? 'light' : 'dark', c = sampleColours(T, mode);
  site.style.cssText = `--c-ink:${c.ink};--c-panel:${c.panel};--c-fg:${c.fg};--c-accent:${c.accent};--c-line:${c.line};--c-heading:${c.heading};--c-text:${c.text};--c-icon:${c.icon};--c-display:"${T.display || 'Sora'}",sans-serif;--c-body:"${T.body || 'Sora'}",sans-serif`;
  let on = '';
  const pick = (id) => {
    on = id; const p = changePart(id);
    site.querySelectorAll('[data-cg]').forEach((b) => { b.classList.toggle('on', b.dataset.cg === id); b.setAttribute('aria-pressed', String(b.dataset.cg === id)); });
    names.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.id === id));
    side.textContent = '';
    if (!p) { side.append(h('p', { class: 'cg-tip', text: 'Tap a part of the page. Its settings show here, and each one opens the right place.' })); return; }
    const list = changesFor(id, allowed);
    side.append(h('b', { class: 'cg-t', text: p.label }), h('p', { class: 'cg-say', text: p.say }),
      list.length ? h('div', { class: 'cg-go' }, list.map(([t, k, title]) => h('button', { type: 'button', class: 'btn', onclick: () => openCard(k, title) }, h('span', { text: t }), h('i', { 'aria-hidden': 'true', text: '›' })))) : h('p', { class: 'cg-say', text: 'Your role can\'t change this part.' }),
      h('p', { class: 'cg-tip', text: 'These change the whole site. For one page only, open Preview, press Edit on page and tap the part there.' }));
  };
  /* a tappable part of the sample; the parts sit inside each other, so the innermost one tapped wins */
  const P = (id, cls, ...kids) => { const p = changePart(id);
    const b = h('div', { class: 'cg-p ' + cls, 'data-cg': id, role: 'button', tabindex: '0', 'aria-pressed': 'false', 'aria-label': 'Change: ' + p.label, title: p.label }, ...kids);
    b.addEventListener('click', (e) => { e.stopPropagation(); pick(id); });
    b.addEventListener('keydown', (e) => { if (e.target === b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(id); } });
    return b; };
  const cardBox = (t, first) => h('div', { class: 'cg-cardwrap' }, P('card', 'cg-card', first ? P('icon', 'cg-ic') : h('span', { class: 'cg-ic' }), h('b', { text: t }), h('span', { text: 'A short line.' })));
  site.append(P('page', 'cg-page',
    P('header', 'cg-head', P('logo', 'cg-logo', 'LOGO'), h('span', { text: 'Menu' }), h('span', { text: 'Menu' }), h('span', { class: 'cg-hbtn', text: 'Button' })),
    P('hero', 'cg-hero', h('b', { text: 'Hero slide' }), P('steps', 'cg-steps', h('span', { text: 'Step' }), h('i'), h('span', { text: 'Step' }), h('i'), h('span', { text: 'Step' }))),
    P('section', 'cg-sec',
      P('smallline', 'cg-small', 'SMALL LINE'), P('title', 'cg-title', 'Section title'), P('text', 'cg-text', 'Paragraph text under the title.'),
      h('div', { class: 'cg-cards' }, cardBox('Card', true), cardBox('Card'), P('picture', 'cg-pic', 'Picture')),
      P('button', 'cg-btn', 'Button')),
    P('popup', 'cg-pop', h('b', { text: 'Pop-up' }), h('span', { text: 'Opens over the page' })),
    P('contact', 'cg-wa', h('span', { text: 'Phone menu' }), h('i', { 'aria-hidden': 'true' }))));
  const names = h('div', { class: 'cg-names', role: 'group', 'aria-label': 'Or pick by name' }, CHANGE_PARTS.map((p) => h('button', { type: 'button', class: 'chip', 'data-id': p.id, text: p.label, onclick: () => pick(p.id) })));
  pick(on);
  return card('What do you want to change?', h('div', { class: 'cg' }, site, side), names);
}
