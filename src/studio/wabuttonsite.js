/* ================= FLOATING WHATSAPP BUTTON (site) =================
   Draws cfg.waButton (Studio → Design → Header, logo and menus → WhatsApp button) in a bottom corner of the page. Rules: wabutton.js. */
import { h, iconSvg, hexOk, setVar } from './core';
import { waFor, waShows, waLink, waSide, waBarMode, waSize, waText, WA_LOGO } from './wabutton';
import './wabutton.css';

const SEEN = 'dorma.waGreet';
const seen = () => { try { return sessionStorage.getItem(SEEN) === '1'; } catch (e) { return false; } };
const markSeen = () => { try { sessionStorage.setItem(SEEN, '1'); } catch (e) { /* blocked */ } };

/** The button (and its greeting bubble) for these settings. Also used by the studio's preview.
    opts: lang, dir ('ltr' | 'rtl'), still (no arrival, bubble shown at once), onClick (studio: instead of opening WhatsApp). */
export function waEl(cfg, opts = {}) {
  const W = waFor(cfg), lang = opts.lang || cfg.__lang || 'en', href = waLink(cfg, lang);
  if (!href && !opts.onClick) return null;
  const side = waSide(W, opts.dir || (lang === 'ar' ? 'rtl' : 'ltr'));
  const on = ['phone', 'tablet', 'desktop'].includes(W.on) ? W.on : 'all';
  const label = waText(W.label, lang), greet = waText(W.greeting, lang);
  const wrap = h('div', { class: `wa-float wa-${side} on-${on} bar-${waBarMode(cfg)} arrive-${['pop', 'fade'].includes(W.arrive) ? W.arrive : 'none'}` + (opts.still ? ' in' : '') });
  const st = wrap.style;
  setVar(st, '--wa-size', waSize(W) + 'px');
  setVar(st, '--wa-edge', Math.max(0, Math.min(80, W.edge === '' || W.edge == null ? 20 : +W.edge)) + 'px');
  if (hexOk(W.bg)) st.setProperty('--wa-bg', W.bg);
  if (hexOk(W.fg)) st.setProperty('--wa-fg', W.fg);
  const ic = W.icon ? iconSvg(cfg, W.icon) : '';
  const words = lang === 'ar' ? 'تواصل معنا عبر واتساب' : 'Chat with us on WhatsApp';
  const a = h('a', { class: 'wa-fab' + (W.glow ? ' glow' : '') + (W.shadow ? ' shadow' : '') + (label ? ' has-label lab-' + (W.labelOn === 'all' ? 'all' : 'wide') : '') + (ic ? ' own-ic' : ''),
    href: href || '#', target: '_blank', rel: 'noopener', 'aria-label': label || words, title: label ? null : words },
    h('span', { class: 'wa-ic', html: ic || WA_LOGO, 'aria-hidden': 'true' }), label ? h('span', { class: 'wa-t', text: label }) : null);
  if (opts.onClick) a.addEventListener('click', e => { e.preventDefault(); opts.onClick(); });
  wrap.append(a);
  if (greet && (opts.still || !seen())) {
    const bub = h('div', { class: 'wa-bub' + (opts.still ? ' show' : ''), role: 'status' });
    const x = h('button', { type: 'button', class: 'wa-bub-x', 'aria-label': lang === 'ar' ? 'إغلاق' : 'Close', html: '<svg viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8"/></svg>',
      onclick: e => { e.stopPropagation(); bub.classList.remove('show'); markSeen(); } });
    const t = h('a', { class: 'wa-bub-t', href: href || '#', target: '_blank', rel: 'noopener', text: greet });
    if (opts.onClick) t.addEventListener('click', e => { e.preventDefault(); opts.onClick(); });
    else t.addEventListener('click', markSeen);
    bub.append(t, x); wrap.append(bub);
    wrap._bub = bub;
  }
  if (!opts.onClick) a.addEventListener('click', () => { if (wrap._bub) wrap._bub.classList.remove('show'); markSeen(); });
  return wrap;
}

/** Adds the button to the page. */
export function waButton(cfg, page, app, { proposal = false, disposers = [] } = {}) {
  if (!waShows(cfg, page, { proposal })) return null;
  const W = waFor(cfg), el = waEl(cfg, { dir: document.documentElement.dir === 'rtl' ? 'rtl' : 'ltr' });
  if (!el) return null;
  app.append(el);
  const timers = [];
  const after = Math.max(0, Math.min(120, +W.appearAfter || 0)) * 1000;
  timers.push(setTimeout(() => el.classList.add('in'), after + 60));
  if (el._bub) timers.push(setTimeout(() => { if (!seen()) { el._bub.classList.add('show'); markSeen(); } }, after + Math.max(0, Math.min(120, W.greetAfter === '' || W.greetAfter == null ? 5 : +W.greetAfter)) * 1000));
  disposers.push(() => timers.forEach(clearTimeout));
  return el;
}
