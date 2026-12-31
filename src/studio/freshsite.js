/* ================= MODERN DESIGNS (site) =================
   Gives a built section its modern design (fresh.js): classes, the three colours as CSS variables, and solid colour on its
   cards with words that stay readable on it. Called for every section (site.js decorateSection), before the Background box,
   so a colour or picture chosen there still wins. Styles in fresh.css. */
import { $$, setVar } from './core';
import { freshOf, freshColours, turnColour } from './fresh';
import { toneVars } from './quickbg';
import './fresh.css';

/** Solid colour on one part, with readable words, lines and buttons on it. */
function fill(theme, el, color) {
  if (!el) return;
  const { vars, light } = toneVars(theme, color);
  Object.entries(vars).forEach(([k, v]) => setVar(el.style, k, v));
  setVar(el.style, '--frc', color); el.classList.add('fr-c', light ? 'fr-lt' : 'fr-dk');
}
/* the parts of each section type that take a colour, one after another */
const PARTS = { cards: '.bk-card', features: '.ft-item', services: '.sv-col,.sv-card,.sv-tile', steps: '.bk-step', quotes: '.qt', faq: '.bk-qa', planner: '.pn-tile', related: '.rl-card' };

export function applyFresh(cfg, sec, el, page) {
  const id = freshOf(sec); if (!id) return '';
  const T = cfg.theme, col = freshColours(T, sec, (page && page.skin) || '');
  el.classList.add('fr', 'fr-' + sec.type, 'fr-' + id);
  col.forEach((c, i) => { setVar(el.style, '--fr' + (i + 1), c); setVar(el.style, '--fr' + (i + 1) + 'f', toneVars(T, c).vars['--fg']); });
  const r = Number(T.radius); setVar(el.style, '--fr-r', r === 0 ? '0px' : Math.max(24, (r || 0) * 1.4) + 'px'); // square sites stay square
  if (sec.type === 'division') fill(T, el.querySelector('.chapter'), col[1]);
  else if (sec.type === 'imageText') fill(T, el.querySelector('.bk-it-txt'), col[sec.side === 'right' ? 0 : 1]);
  else if (sec.type === 'cta' && id !== 'line') fill(T, el.querySelector('.cta'), col[{ block: 1, ticket: 0, burst: 2 }[id]]);
  else if (sec.type === 'tabs') $$('.tb-panel', el).forEach((p, i) => fill(T, p, col[id === 'doors' ? 1 : i % 3]));
  else if (sec.type === 'contact' || sec.type === 'quote') fill(T, el.querySelector('.qf-wrap'), col[1]);
  else if (PARTS[sec.type]) {
    const all = $$(PARTS[sec.type], el);
    all.forEach((c, i) => {
      setVar(c.style, '--n', String(i)); setVar(c.style, '--fr-i', col[i % 3]); setVar(c.style, '--fr-if', toneVars(T, col[i % 3]).vars['--fg']);
      const k = sec.type === 'quotes' && all.length === 1 ? -1 : turnColour(id, i, all.length);
      if (k >= 0 && !(sec.type === 'services' && c.matches('.sv-tile.has-pic'))) fill(T, c, col[k]);
    });
    if (sec.type === 'quotes') el.classList.toggle('fr-one', all.length === 1);
  }
  return id;
}
