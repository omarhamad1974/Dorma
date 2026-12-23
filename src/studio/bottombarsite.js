/* ================= PHONE BOTTOM MENU (site) =================
   Draws cfg.bottomBar (Studio → Design → Header, logo and menus → Phone bottom menu) at the bottom of the screen. Settings and rules: bottombar.js. */
import { h, iconSvg, runAction, hexOk, rgba, setVar } from './core';
import { Site } from './site';
import { BAR_WIDTHS, barFor, barItems, barShows, activeIndex, barHeight } from './bottombar';
import { contactHref } from './contact';
import './bottombar.css';

const ROOT_CLASSES = ['bb-on', 'bb-phone', 'bb-tablet', 'bb-all', 'bb-nohead'];
let menuWired = false;
function wireMenuEvent() {
  if (menuWired || typeof addEventListener === 'undefined') return; menuWired = true;
  addEventListener('dorma:menu', () => { if (Site.openMenu) Site.openMenu(); });
}

/** The bar element for these settings (also used by the studio's preview). opts.pageId marks the current page. */
export function barEl(cfg, opts = {}) {
  const B = barFor(cfg), items = barItems(cfg);
  if (!items.length) return null;
  const nav = h('nav', { class: `bbar look-${B.look} lab-${B.labels === 'none' ? 'none' : 'below'} hl-${B.hlStyle || 'raised'}` + (B.shadow ? ' shadow' : '') + (B.glow ? ' glow' : '') + (B.arrive && B.arrive !== 'none' && !opts.still ? ' in-' + B.arrive : ''), 'aria-label': opts.label || 'Quick links' });
  const st = nav.style;
  if (hexOk(B.bg)) st.setProperty('--bb-bg', rgba(B.bg, Math.max(0, Math.min(1, B.bgAlpha === '' || B.bgAlpha == null ? .92 : +B.bgAlpha))));
  setVar(st, '--bb-blur', Math.max(0, Math.min(30, +B.blur || 0)) + 'px');
  ['fg', 'active', 'line', 'hlBg', 'hlFg'].forEach(k => { if (hexOk(B[k])) st.setProperty('--bb-' + k.toLowerCase(), B[k]); });
  setVar(st, '--bb-icon', Math.max(14, Math.min(40, +B.iconSize || 22)) + 'px');
  setVar(st, '--bb-label', Math.max(8, Math.min(16, +B.labelSize || 11)) + 'px');
  setVar(st, '--bb-n', String(items.length));
  const on = activeIndex(items, opts.pageId);
  let lifted = false;
  items.forEach((it, i) => {
    const a = it.action || {}, href = contactHref(a, cfg);
    const label = typeof it.label === 'string' ? it.label : (it.label && (it.label.en || it.label.ar)) || '';
    const hl = !!it.highlight && !lifted; if (hl) lifted = true;
    const ic = it.icon ? iconSvg(cfg, it.icon) : '';
    const el = h(href ? 'a' : 'button', { class: 'bb-it' + (hl ? ' hl' : '') + (i === on ? ' on' : '') + (ic ? '' : ' no-ic'), ...(href ? { href, ...(a.type === 'whatsapp' ? { target: '_blank', rel: 'noopener' } : {}) } : { type: 'button' }),
      'aria-label': B.labels === 'none' || !label ? label || a.type : null, 'aria-current': i === on ? 'page' : null, title: B.labels === 'none' ? label : null });
    if (hexOk(it.color)) el.style.setProperty('--bb-it', it.color);
    if (hexOk(it.bg)) el.style.setProperty('--bb-it-bg', it.bg);
    el.append(h('span', { class: 'bb-ic', html: ic || '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/></svg>', 'aria-hidden': 'true' }));
    if (B.labels !== 'none' && label) el.append(h('span', { class: 'bb-t', text: label }));
    if (!href) el.addEventListener('click', () => { if (opts.onClick) opts.onClick(it); else runAction(cfg, a); });
    nav.append(el);
  });
  return nav;
}

/** Adds the bar to the page and keeps room for it under the content. */
export function bottomBar(cfg, page, app, { proposal = false, disposers = [] } = {}) {
  const root = document.documentElement;
  root.classList.remove(...ROOT_CLASSES); root.style.removeProperty('--bb-h');
  if (!barShows(cfg, page, { proposal })) return null;
  const B = barFor(cfg), nav = barEl(cfg, { pageId: page && page.id, label: cfg.__lang === 'ar' ? 'روابط سريعة' : 'Quick links' });
  if (!nav) return null;
  wireMenuEvent();
  const on = B.on === 'all' || B.on === 'tablet' ? B.on : 'phone';
  nav.classList.add('on-' + on);
  root.classList.add('bb-on', 'bb-' + on);
  if (B.hideHeaderButton && barItems(cfg).some(it => it.action && it.action.type === 'menu')) root.classList.add('bb-nohead');
  root.style.setProperty('--bb-h', barHeight(B) + 'px');
  if (on !== 'all') root.style.setProperty('--bb-w', BAR_WIDTHS[on] + 'px');
  app.append(nav);
  if (B.hideOnScroll) {
    let last = scrollY, ticking = false;
    const onScroll = () => { if (ticking) return; ticking = true; requestAnimationFrame(() => { ticking = false;
      const y = scrollY, down = y > last + 6, up = y < last - 6;
      if (down && y > 120) nav.classList.add('away'); else if (up || y < 60) nav.classList.remove('away');
      if (down || up) last = y; }); };
    addEventListener('scroll', onScroll, { passive: true });
    disposers.push(() => removeEventListener('scroll', onScroll));
  }
  disposers.push(() => { root.classList.remove(...ROOT_CLASSES); root.style.removeProperty('--bb-h'); });
  return nav;
}
