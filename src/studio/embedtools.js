/* ================= LIVE PREVIEW · ADD AND DELETE ON THE PAGE (inside the preview frame) =================
   While "Edit on page" is on and the person may change the page's structure:
   - a "+ Add section here" button sits on every line between two sections (and after the last one);
     a tap asks the studio to open the ＋ gallery for that exact spot;
   - the part picked in the studio's panel (a heading, a card, the whole section) gets a blue outline and a small bar
     on it: Add, Duplicate, Hide, Delete. A tap sends the action to the studio, which makes the change (with Undo).
     Delete asks for a second tap.
   The frame is scaled down to fit the preview window, so these controls are scaled back up (--dp-k) to stay readable.
   Styles are in styles.css (.dp-*). */

const SEC = '[id^="sec-"]';
const IC = {
  plus: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  hide: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 20 20 4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  bg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3s6 6.4 6 11a6 6 0 0 1-12 0c0-4.6 6-11 6-11z" fill="currentColor"/></svg>',
  bin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
const ACT_IC = { bg: IC.bg, addAfter: IC.plus, addAbove: IC.plus, addBelow: IC.plus, duplicate: IC.copy, hide: IC.hide, remove: IC.bin };

/** The card under the finger (quickbgsite.js marks them): its place in the section's list, or the service it shows. */
export function cardAt(t) {
  const c = t && t.closest ? t.closest('[data-carditem],[data-cardsvc]') : null;
  return { card: c && c.dataset.carditem != null ? +c.dataset.carditem : -1, cardSvc: (c && c.dataset.cardsvc) || '' };
}
/** Sections drawn at the top level of the page, or of the open modal when one is open (the page is behind it then). */
export function topSections(doc = document) {
  const modal = [...doc.querySelectorAll('#modalRoot [data-modal]')].find((m) => m.getClientRects().length);
  const scope = modal || doc;
  return [...scope.querySelectorAll(SEC)].filter((el) => !(el.parentElement && el.parentElement.closest(SEC)) && (modal || !el.closest('[data-modal]')) && el.getClientRects().length);
}

/**
 * The repeated boxes around a tapped element inside its section, innermost first: a box counts when its parent
 * holds two or more boxes of the same kind (cards in a grid, rows in a list, flow items).
 */
export function repeatedChain(el) {
  const out = [];
  const sec = el && el.closest ? el.closest(SEC) : null;
  for (let e = el; e && e !== sec && e.parentElement; e = e.parentElement) {
    const kind = (x) => x.tagName + '.' + (x.classList[0] || '');
    const k = kind(e), same = [...e.parentElement.children].filter((c) => kind(c) === k).length;
    if (same >= 2 && !/^(P|SPAN|BR|I|B|EM|STRONG|SVG|PATH)$/.test(e.tagName)) out.push(e);
  }
  return out;
}

/**
 * @param {{ post: (msg: object) => void, page: () => string, selected: () => Element | null, mark: (el: Element | null) => void }} o
 */
export function mountEmbedTools({ post, page, selected, mark }) {
  const layer = document.createElement('div'); layer.className = 'dp-layer';
  const bar = document.createElement('div'); bar.className = 'dp-bar'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Change this part');
  let on = false, gaps = { page: false, modal: false }, spec = null, target = null, raf = 0, armed = null, armT = 0, cover = 0, bring = false;
  const viewH = () => Math.max(120, innerHeight - cover); // on a phone the studio's panel covers the lower part of the preview

  const modalId = () => { const m = [...document.querySelectorAll('#modalRoot [data-modal]')].find((x) => x.getClientRects().length); return m ? m.dataset.modal : ''; };
  const button = (cls, html, label, fn) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.innerHTML = html; b.title = label; b.setAttribute('aria-label', label);
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); fn(b); }, true);
    return b;
  };

  /* ---------- the "+ Add section here" lines ---------- */
  function drawGaps() {
    layer.querySelectorAll('.dp-gap').forEach((g) => g.remove());
    const m = modalId();
    if (!on || !(m ? gaps.modal : gaps.page)) return;
    const secs = topSections(), vh = viewH();
    const spots = secs.map((s, i) => ({ y: s.getBoundingClientRect().top, before: s.id.slice(4), after: i ? secs[i - 1].id.slice(4) : '' }));
    if (secs.length) { const last = secs[secs.length - 1]; spots.push({ y: last.getBoundingClientRect().bottom, before: '', after: last.id.slice(4) }); }
    else spots.push({ y: Math.min(vh / 2, 200), before: '', after: '' });
    spots.forEach((s) => {
      if (s.y < 4 || s.y > vh - 4) return; // only lines on screen
      const g = button('dp-gap', IC.plus + '<span>Add section here</span>', 'Add a section or block here', () => post({ type: 'dorma:addat', page: page(), modal: m, before: s.before, after: s.after }));
      g.style.top = s.y + 'px';
      layer.append(g);
    });
  }

  /* ---------- the bar on the picked part ---------- */
  function findTarget() {
    if (!spec) return null;
    const sel = selected();
    if (spec.kind === 'section') return (spec.sec && document.getElementById('sec-' + spec.sec)) || (sel && sel.isConnected ? sel.closest(SEC) : null);
    if (!sel || !sel.isConnected) return null;
    if (spec.kind === 'item') { const ch = repeatedChain(sel); return ch[Math.min(spec.depth || 0, ch.length - 1)] || sel; }
    return sel;
  }
  function drawBar() {
    disarm();
    bar.textContent = '';
    if (!on || !spec || !spec.acts || !spec.acts.length || spec.quiet) { bar.remove(); return; } // quiet: a phone, where the studio's panel under the page has the same buttons
    const lab = document.createElement('span'); lab.className = 'dp-bar-l'; lab.textContent = spec.label || ''; bar.append(lab);
    spec.acts.forEach(([act, label, hint]) => {
      const b = button('dp-bar-b' + (act === 'remove' ? ' danger' : ''), (ACT_IC[act] || '') + '<span>' + label + '</span>', hint || label, (btn) => {
        disarm(); post({ type: 'dorma:act', act });
      });
      bar.append(b);
    });
    layer.append(bar);
  }
  function disarm() { clearTimeout(armT); if (armed) { armed.classList.remove('armed'); if (armed.dataset.was) armed.innerHTML = armed.dataset.was; } armed = null; }
  function placeBar() {
    if (!bar.isConnected && !(on && spec && spec.quiet)) return;
    const t = findTarget();
    if (t !== target) { target = t; if (spec) mark(t); }
    if (!t) { bar.style.visibility = 'hidden'; return; }
    let r = t.getBoundingClientRect(); const bh = spec && spec.quiet ? 0 : bar.offsetHeight || 40, bw = bar.offsetWidth || 200, vw = document.documentElement.clientWidth, vh = viewH();
    if (bring) { bring = false; if (spec.quiet ? r.bottom < 80 || r.top > vh - 80 : r.top < bh + 12 || r.top > vh * 0.6) { scrollBy(0, r.top - Math.min(vh * 0.3, bh + 24)); r = t.getBoundingClientRect(); } } // the picked part comes into the part of the preview that shows
    if (r.bottom < 0 || r.top > vh) { bar.style.visibility = 'hidden'; return; }
    let y;
    if (spec.kind === 'section') { const k = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--dp-k')) || 1; y = Math.max(r.top, 6) + 36 * k; } // inside the section, clear of its "+ Add section here" line
    else { y = r.top - bh - 8; if (y < 6) y = Math.min(r.bottom + 8, vh - bh - 6); }
    if (y < 6) y = 6;
    const x = Math.max(6, Math.min(r.left, vw - bw - 6));
    Object.assign(bar.style, { top: y + 'px', left: x + 'px', visibility: '' });
  }

  /* ---------- "Show 3 other designs": a label with "Use this design" on each design shown under the section ---------- */
  let optList = null, optAt = '', optScroll = false;
  function markOpts() {
    document.querySelectorAll('.dp-opt').forEach((el) => el.classList.remove('dp-opt'));
    (optList || []).forEach((o) => { const el = document.getElementById('sec-' + o.id); if (el) el.classList.add('dp-opt'); });
    if (optScroll) {
      optScroll = false;
      const a = document.getElementById('sec-' + optAt) || (optList && optList[0] && document.getElementById('sec-' + optList[0].id));
      if (a) requestAnimationFrame(() => { a.scrollIntoView({ block: 'start' }); scrollBy(0, -12); later(); });
    }
  }
  function drawOpts() {
    layer.querySelectorAll('.dp-optl').forEach((g) => g.remove());
    if (!on || !optList) return;
    const vh = viewH();
    optList.forEach((o) => {
      const el = document.getElementById('sec-' + o.id); if (!el) return;
      const r = el.getBoundingClientRect(); if (r.bottom < 40 || r.top > vh - 20) return;
      const tag = document.createElement('div'); tag.className = 'dp-optl';
      const lab = document.createElement('span'); lab.textContent = 'Design ' + o.n + ' · ' + o.label;
      tag.append(lab, button('dp-optl-b', '<span>Use this design</span>', 'Use design ' + o.n + ' for this section', () => post({ type: 'dorma:optuse', n: o.n })));
      tag.style.top = Math.max(r.top, 6) + 'px';
      layer.append(tag);
    });
  }
  function frame() { raf = 0; drawGaps(); drawOpts(); placeBar(); }
  const later = () => { if (on && !raf) raf = requestAnimationFrame(frame); };
  addEventListener('scroll', later, true); addEventListener('resize', later);

  return {
    /** Edit on page switched on or off. g: may the page / the modal's sections be changed. */
    mode(isOn, g) { on = !!isOn; gaps = { page: !!(g && g.page), modal: !!(g && g.modal) }; if (on) { document.body.append(layer); later(); } else { spec = null; target = null; layer.remove(); bar.remove(); disarm(); } },
    /** The studio says which level of the tapped part is picked and what can be done to it. */
    level(s) { spec = s && s.acts ? s : null; target = null; bring = !!spec; drawBar(); later(); },
    /** How much of the preview the studio's panel covers at the bottom (in this page's pixels). */
    cover(px) { const c = Math.max(0, +px || 0); if (Math.abs(c - cover) > 2) { cover = c; bring = !!spec; } later(); },
    /** The page was drawn again. */
    redrawn() { target = null; markOpts(); later(); setTimeout(later, 400); },
    /** The designs shown under a section ([{ id, n, label }], or null), and the section they are for (scrolled to when they first show). */
    opts(list, at) { const was = optList, wasAt = optAt; optList = list && list.length ? list : null; optAt = at || ''; if (optList && (!was || wasAt !== optAt)) optScroll = true; },
    /** A new part was tapped: the old bar goes until the studio answers. */
    tapped() { spec = null; drawBar(); },
    /** Scaled down by s: the controls are drawn 1/s bigger so they look normal size. */
    scale(s) { const k = s > 0 && s < 1 ? 1 / s : 1; document.documentElement.style.setProperty('--dp-k', String(Math.min(k, 4))); later(); },
  };
}
