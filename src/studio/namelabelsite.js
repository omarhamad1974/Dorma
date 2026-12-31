/* Name labels on the site, for signed-in editors who switched them on (namelabels.js has the names and links).
   Each tag opens the studio on that page, section, block, flow or modal. Visitors never get them: they need a signed-in
   editor on this browser (Store.canEdit) and the per-browser switch, and the studio's live preview frame never shows them. */
import { h, $$ } from './core';
import { Store } from './store';
import { SECTION_TYPES } from './data';
import { labelsOn, setLabelsOn, rememberStudioGo, sectionGo, pageGo, flowGo, modalGo, sectionName, flowName, modalName } from './namelabels';
import { debugOn } from './debugswitch';

const inFrame = () => { try { return window.self !== window.top; } catch { return true; } };
export const labelsWanted = () => !!Store.canEdit && (labelsOn() || debugOn()) && !inFrame();

export function openStudio(go) { rememberStudioGo(go); if (location.hash.slice(1) === 'admin') dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = 'admin'; }
function tag(kind, text, go, cls = '', id = '', full = '') {
  return h('a', { class: 'nm-tag nm-' + kind.toLowerCase().replace(/[^a-z]+/g, '-') + (cls ? ' ' + cls : ''), href: '#admin', 'data-nm': '',
    title: kind + ' · ' + (full || text) + (id ? ' (saved as ' + id + ')' : '') + '\nClick to open it in the studio: rename, change or edit it.',
    onclick: (e) => { e.preventDefault(); e.stopPropagation(); if (go) openStudio(go); } },
    h('b', { text: kind }), h('span', { text: text }), id ? h('small', { text: id }) : null, h('i', { class: 'nm-edit', 'aria-hidden': 'true', text: '✎' }));
}
function pin(el, t) { if (getComputedStyle(el).position === 'static') el.classList.add('nm-host'); el.append(t); }
const clear = (root) => $$('[data-nm]', root).forEach((n) => n.remove());

function sectionTags(cfg, list, host, root, { firstTop = false } = {}) {
  let i = 0;
  $$('[data-sid]', root).forEach((el) => {
    if (el.closest('[data-sid]') !== el || (el.parentElement && el.parentElement.closest('[data-sid]'))) return; // outermost sections only
    const sec = (list || []).find((s) => s && s.id === el.dataset.sid); if (!sec) return;
    const n = sectionName(cfg, sec, SECTION_TYPES);
    pin(el, tag(n.kind, n.text, sectionGo(host, sec, cfg), firstTop && i === 0 ? 'nm-first' : '', n.id, n.full));
    i++;
  });
  $$('[data-flow]', root).forEach((el) => { const id = el.dataset.flow; if (!id || id[0] === '_' || (el.parentElement && el.parentElement.closest('[data-flow]'))) return; // "_bf"… are the site's own filter rows
    pin(el, tag('Flow', flowName(cfg, id), flowGo(id), '', id)); });
}

/* Debug mode loads its own part only when it is on; el gone meanwhile = another page was drawn. */
function debug(run, el) { import('./debugsite').then((m) => { if (el.isConnected) run(m); }).catch((e) => console.error('debug mode', e)); }

/** Tags for the page just drawn, and the bar at the bottom with the page's name and "Hide names". */
export function pageLabels(cfg, page, main, state = {}) {
  document.querySelectorAll('.nm-bar,.dbg-card').forEach((n) => n.remove());
  if (!main || !labelsWanted()) return;
  clear(main);
  const host = page.isPost ? { kind: 'post', id: page.postId } : { kind: 'page', id: page.id };
  sectionTags(cfg, page.sections, host, main, { firstTop: true });
  if (debugOn() && !cfg.__proposal) { debug((m) => m.debugPage(page, main, state), main); return; } // debug mode has its own bar and cards (debugsite.js)
  const bar = h('div', { class: 'nm-bar', role: 'region', 'aria-label': 'Name labels (only you see them)' },
    tag(page.isPost ? 'Post' : 'Page', (typeof page.title === 'string' ? page.title : '') || page.id, pageGo(page), '', page.isPost ? page.postId || page.id : page.id),
    h('button', { type: 'button', text: 'Hide names', title: 'Turn the name labels off on this browser (Site care → Health check turns them back on)',
      onclick: () => { setLabelsOn(false); clear(document); bar.remove(); } }));
  document.body.append(bar);
}
/** Tags inside an open modal: the modal itself, its sections and flows. */
export function modalLabels(cfg, md, panel, state = {}) {
  if (!panel || !labelsWanted()) return;
  clear(panel);
  panel.append(tag('Pop-up', modalName(md), modalGo(md.id), '', md.id));
  sectionTags(cfg, md.sections, { kind: 'modal', id: md.id }, panel);
  if (debugOn() && !cfg.__proposal) debug((m) => m.debugModal(md, panel, state), panel);
}
