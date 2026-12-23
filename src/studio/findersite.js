/* ================= SITE: SOLUTION FINDER (needs.js) =================
   Section `finder`: "By need" cards (Pages and content → Solution finder) and "By service" cards (the service groups with
   their services), in two tabs. A card opens its pop-up or page; its services open directly; "Request a quote" takes the
   services to the Project brief form. servicesfill.js fills sec.needCards and sec.serviceCards before the site is drawn. */
import './finder.css';
import { gsap } from 'gsap';
import { h, ui, esc, plain, eyebrowEl, emphasize, richText, mediaBox, iconSvg, hexOk, runAction, ARROW_SVG, reduce } from './core';

const P = (v) => plain(v == null ? '' : v);
let N = 0;
const phone = () => typeof matchMedia === 'function' && matchMedia('(max-width:599px)').matches; // one card a row there: four first, the rest under Show all

export function finderSection(cfg, sec) {
  const uid = 'fd' + (++N), kinds = sec.show === 'needs' ? ['needs'] : sec.show === 'services' ? ['services'] : sec.first === 'services' ? ['services', 'needs'] : ['needs', 'services'];
  const sets = { needs: { label: P(sec.needLabel) || ui('By need'), cards: sec.needCards || [] }, services: { label: P(sec.serviceLabel) || ui('By service'), cards: sec.serviceCards || [] } };
  const shown = kinds.filter((k) => sets[k].cards.length);
  const w = h('div', { class: 'wrap fd-wrap' });
  const head = h('div', { class: 'txt fd-head', 'data-rv': '' }), eb = eyebrowEl('', P(sec.eyebrow)); if (eb) head.append(eb);
  if (P(sec.title)) head.append(h('h2', { class: 'h2', html: emphasize(P(sec.title)) }));
  if (P(sec.text)) head.append(richText('p', { class: 'lede' }, P(sec.text)));
  if (head.childElementCount) w.append(head);
  const panes = shown.map((k) => pane(k));
  if (shown.length > 1) w.append(tabs());
  w.append(...panes);
  if (!shown.length) w.append(h('p', { class: 'lede', text: ui('Ideas are on the way.') }));
  return h('section', { class: 'sec finder-sec' }, w);

  function tabs() {
    const bar = h('div', { class: 'fd-tabs', role: 'tablist', 'aria-label': P(sec.title) || ui('How would you like to look?'), 'data-rv': '' });
    const pick = (i, focus) => {
      [...bar.children].forEach((b, j) => { b.setAttribute('aria-selected', String(j === i)); b.tabIndex = j === i ? 0 : -1; if (j === i && focus) b.focus(); });
      panes.forEach((p, j) => { p.hidden = j !== i; });
      if (focus !== undefined && !reduce) gsap.fromTo(panes[i].querySelectorAll('.fd-card'), { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.4, stagger: 0.03, ease: 'power3.out', overwrite: true, clearProps: 'all' });
    };
    shown.forEach((k, i) => {
      const b = h('button', { type: 'button', role: 'tab', id: uid + '-t' + k, 'aria-controls': uid + '-p' + k, text: sets[k].label, onclick: () => pick(i, false) });
      b.addEventListener('keydown', (e) => { const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!step) return; e.preventDefault(); pick((i + (getComputedStyle(b).direction === 'rtl' ? -step : step) + shown.length) % shown.length, true); });
      bar.append(b);
    });
    pick(0); return bar;
  }
  function pane(k) {
    const cards = sets[k].cards, max = Math.min(Math.max(2, +sec.limit || 8), phone() ? 4 : 99),  grid = h('div', { class: 'fd-grid fd-' + k });
    cards.forEach((c, i) => { const el = card(c, k); if (i >= max) el.hidden = true; grid.append(el); });
    const p = h('div', { class: 'fd-pane' }, grid);
    if (shown.length > 1) { p.setAttribute('role', 'tabpanel'); p.id = uid + '-p' + k; p.setAttribute('aria-labelledby', uid + '-t' + k); }
    if (cards.length > max) {
      const page = sec.morePage && (cfg.pages || []).some((x) => x && x.id === sec.morePage);
      const more = h('button', { type: 'button', class: 'more fd-more', html: esc(P(sec.moreLabel) || ui('Show all')) + ' (' + cards.length + ')' + ARROW_SVG, onclick: () => {
        if (page) { runAction(cfg, { type: 'page', target: sec.morePage }); return; }
        const rest = [...grid.children].filter((x) => x.hidden); rest.forEach((x) => { x.hidden = false; }); more.remove();
        const f = rest[0] && rest[0].querySelector('button'); if (f) f.focus({ preventScroll: true });
        if (!reduce) gsap.fromTo(rest, { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.4, stagger: 0.04, clearProps: 'all' });
      } });
      p.append(more);
    }
    return p;
  }
  function card(c, k) {
    const open = () => runAction(cfg, c.action), icon = c.icon ? iconSvg(cfg, c.icon) : '';
    const pic = sec.showPics !== false && c.media ? mediaBox(cfg, c.media, { ratio: 16 / 10, res: 700 }) : null;
    const items = sec.showItems === false ? [] : c.items || [];
    /* the title is the button; its ::after covers the card, so the whole card opens it while its services stay buttons of their own */
    const el = h('article', { class: 'fd-card card' + (pic ? ' has-pic' : '') },
      pic ? h('div', { class: 'fd-pic', 'aria-hidden': 'true' }, pic) : sec.showPics !== false ? h('div', { class: 'fd-pic fd-nopic', 'aria-hidden': 'true', html: icon || '' }) : null,
      h('div', { class: 'fd-in' },
        h('h3', { class: 'fd-t' }, sec.showPics === false && icon ? h('span', { class: 'fd-ic', style: hexOk(c.iconColor) ? '--ic:' + c.iconColor : null, 'aria-hidden': 'true', html: icon }) : null, h('button', { type: 'button', class: 'fd-open', text: P(c.title), onclick: open })),
        sec.showText !== false && P(c.text) ? h('p', { class: 'fd-x', text: P(c.text) }) : null,
        items.length ? h('ul', { class: 'fd-list' }, ...items.map((s) => h('li', {}, h('button', { type: 'button', class: 'fd-svc', 'data-svc': s._cat, text: P(s.title), onclick: () => runAction(cfg, s.action) })))) : null,
        c.quote && !sec.hideButtons ? h('button', { type: 'button', class: 'fd-q', html: esc(P(c.quote.label)) + ARROW_SVG, 'aria-label': P(c.quote.label) + ': ' + P(c.title), onclick: () => runAction(cfg, c.quote.action) }) : null));
    if (k === 'services') el.dataset.svc = c.id;
    return el;
  }
}
