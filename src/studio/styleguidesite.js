/* ================= "HOW YOUR SITE LOOKS" · STYLE PREVIEW (on the page) =================
   The parts of the style preview page (styleguide.js) that are not ordinary sections: the label band before each group,
   the colour swatches, the type samples and the defaults at a glance. Drawn only in the studio's live preview.
   The label's "Change these" button asks the studio to open the tab where those defaults live (livepreview.js: dorma:goto). */
import { h } from './core';
import './styleguide.css';
import { defaultsSummary } from './styleguide';

const toStudio = (panel) => { try { window.parent.postMessage({ type: 'dorma:goto', panel }, location.origin); } catch { /* not in the studio */ } };

/** The band that opens a group: "All your carousels will look like this". */
export function sgLabel(g, { first = false } = {}) {
  const change = h('button', { type: 'button', class: 'sg-change', text: 'Change these in ' + (g.change || 'the studio') });
  change.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); toStudio(g.panel); });
  const replay = h('button', { type: 'button', class: 'sg-change sg-replay', text: 'Play the animations again' });
  replay.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); dispatchEvent(new CustomEvent('dorma:replay')); });
  return h('div', { class: 'sg-label' + (first ? ' sg-first' : ''), 'data-sg': g.key, dir: 'ltr' },
    h('div', { class: 'wrap' },
      first ? h('p', { class: 'sg-only', text: 'Only you see this page. It is part of the studio preview, never the public site. The words and pictures are samples; the look is your current draft defaults.' }) : null,
      h('h2', { class: 'sg-t', text: g.title }), h('p', { class: 'sg-n', text: g.note }),
      h('div', { class: 'sg-acts' }, change, first ? replay : null)));
}

const SW = [
  ['Background', '--ink'], ['Panels', '--panel'], ['Text', '--fg'], ['Accent', '--accent'], ['Headings', '--heading'],
  ['Small lines above titles', '--sub-c', '--fg'], ['Body text', '--text-c', '--fg'], ['Icons', '--icon-c', '--accent']
];
function coloursSection(cfg) {
  const grid = h('div', { class: 'sg-sw' });
  SW.forEach(([name, v, fb]) => grid.append(h('figure', { class: 'sg-swatch' }, h('i', { style: `background:var(${v}${fb ? ',var(' + fb + ')' : ''})` }), h('figcaption', { class: 'mono', text: name }))));
  const mine = ((cfg.theme && cfg.theme.swatches) || []).filter((s) => s && s.hex);
  const my = mine.length ? h('div', {}, h('p', { class: 'eyebrow', text: 'My colours' }),
    h('div', { class: 'sg-sw sm' }, ...mine.map((s) => h('figure', { class: 'sg-swatch' }, h('i', { style: 'background:' + s.hex }), h('figcaption', { class: 'mono', text: (s.name || '') + ' ' + s.hex }))))) : null;
  return h('section', { class: 'sec sg-sec' }, h('div', { class: 'wrap' }, h('p', { class: 'eyebrow', text: 'Site colours' }), grid, my));
}
function typeSection() {
  return h('section', { class: 'sec sg-sec' }, h('div', { class: 'wrap sg-type' },
    h('p', { class: 'eyebrow', text: 'Small line · label' }),
    h('h1', { class: 'display', text: 'Page title' }),
    h('h2', { class: 'h2', text: 'Section heading' }),
    h('h3', { class: 'h3', text: 'Card or item title' }),
    h('p', { class: 'lede', text: 'A short paragraph sits under the heading, in its own font and size.' }),
    h('p', { class: 'sg-body', text: 'Body text is what most paragraphs use. It follows the body font, size and colour set for the whole site.' }),
    h('p', { class: 'sg-ar', dir: 'rtl', lang: 'ar', text: 'هكذا يظهر النص العربي في موقعك، بالخط والحجم المحددين للغة العربية.' })));
}
function settingsSection(cfg) {
  const groups = defaultsSummary(cfg).map((g) => {
    const dl = h('dl', {});
    g.rows.forEach(([k, v, c]) => dl.append(h('dt', { text: k }), h('dd', {}, c ? h('i', { class: 'sg-dot', style: 'background:' + c }) : null, h('span', { text: String(v) }))));
    const b = h('button', { type: 'button', class: 'sg-mini', text: 'Change' }); b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); toStudio(g.panel); });
    return h('div', { class: 'sg-card' }, h('div', { class: 'sg-ch' }, h('h3', { class: 'h3', text: g.group }), b), dl);
  });
  return h('section', { class: 'sec sg-sec' }, h('div', { class: 'wrap' }, h('div', { class: 'sg-cards', dir: 'ltr' }, ...groups)));
}

/** The style preview's own section types (site.js SECTIONS). */
export const SG_SECTIONS = { _sgColours: (cfg) => coloursSection(cfg), _sgType: () => typeSection(), _sgSettings: (cfg) => settingsSection(cfg) };
