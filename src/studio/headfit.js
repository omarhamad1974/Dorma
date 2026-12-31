/* The header on computers: page links that don't fit in the row are left to the full-screen menu, so the language,
   light/dark and call buttons always stay on the screen. Rules are pure (tests/headfit.test.ts); fitHeader does the measuring. */

/** How many links fit, counted from the first. widths, gap, room (all links alone) and more (room the menu button takes) in px. */
export function linksThatFit(widths, gap, room, more) {
  const upTo = (max) => { let used = 0, n = 0; for (const w of widths) { used += w + (n ? gap : 0); if (used > max + 0.5) break; n++; } return n; };
  const all = upTo(room);
  return all === widths.length ? all : upTo(room - more);
}

const px = (v) => parseFloat(v) || 0;

/** Keeps a header fitted while the window, the logo or the fonts change. Returns a function that stops it. */
export function fitHeader(head) {
  const wrap = head.querySelector('.wrap'), nav = head.querySelector('.site-nav'), tools = head.querySelector('.head-tools'), btn = head.querySelector('.menu-btn');
  const brand = head.querySelector('.brand'), links = [...nav.children];
  const fit = () => {
    if (!head.isConnected || !wrap.clientWidth) return;
    head.classList.remove('nav-more', 'nav-none'); links.forEach((a) => a.classList.remove('nav-off'));
    const ns = getComputedStyle(nav); if (ns.display === 'none') return; // phones, or "Menu button on every screen"
    const ws = getComputedStyle(wrap), wide = (el) => el.getBoundingClientRect().width;
    const room = wrap.clientWidth - px(ws.paddingLeft) - px(ws.paddingRight) - 2 * px(ws.columnGap) - wide(brand) - wide(tools) - px(ns.paddingLeft) - px(ns.paddingRight);
    const widths = links.map(wide);
    head.classList.add('nav-more');
    const n = linksThatFit(widths, px(ns.columnGap), room, wide(btn) + px(getComputedStyle(tools).columnGap));
    if (n === links.length) { head.classList.remove('nav-more'); return; }
    links.forEach((a, i) => a.classList.toggle('nav-off', i >= n)); head.classList.toggle('nav-none', !n);
  };
  fit();
  let on = true; if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (on) fit(); });
  const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fit); if (ro) [wrap, brand, tools, ...links].forEach((el) => ro.observe(el));
  return () => { on = false; if (ro) ro.disconnect(); };
}
