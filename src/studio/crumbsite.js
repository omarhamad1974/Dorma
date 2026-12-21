/* Breadcrumbs on the site: draws the trail from crumbs.js (Pages and content → Site basics → Breadcrumbs). */
import { h, ui } from './core';
import { crumbSettings, SEP_CHAR } from './crumbs';

/** The trail drawn as a <nav>. onPage(id, event) is called for page links (a modal uses it to close first). */
export function crumbsNav(cfg, items, { cls = '', onPage = null } = {}) {
  if (!items || !items.length) return null;
  const S = crumbSettings(cfg), sep = SEP_CHAR[S.sep] || SEP_CHAR.chevron;
  const ol = h('ol');
  items.forEach((c, i) => {
    const li = h('li');
    if (i) li.append(h('span', { class: 'crumb-sep' + (S.sep === 'arrow' || S.sep === 'chevron' ? ' flip' : ''), 'aria-hidden': 'true', text: sep }));
    if (c.current) li.append(h('span', { class: 'crumb-here', 'aria-current': 'page', text: c.label }));
    else if (c.page != null) {
      const a = h('a', { href: '#' + c.page, text: c.label });
      if (onPage) a.addEventListener('click', (e) => onPage(c.page, e));
      li.append(a);
    } else li.append(h('span', { text: c.label }));
    ol.append(li);
  });
  return h('nav', { class: 'crumbs' + (cls ? ' ' + cls : ''), 'aria-label': ui('Breadcrumb') }, ol);
}
