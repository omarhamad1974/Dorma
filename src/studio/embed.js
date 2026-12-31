/* ================= LIVE PREVIEW (inside the studio's floating window) =================
   The studio opens this same site in a frame at ?dpreview=1. Here the site does not load anything
   from Supabase: the studio sends its draft by postMessage (same origin only) and the frame renders it,
   keeping the scroll position between updates. Links inside the frame still move between pages of the draft. */
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Store, normalize } from './store';
import { Site, renderSite, openModal } from './site';
import { mountEmbedTools, cardAt } from './embedtools';
import { normText } from './pagetools';
import { goPage } from './pagechangesite';
import { forceLang } from './core';

export const isEmbed = () => { try { return new URLSearchParams(location.search).has('dpreview') && window.parent !== window; } catch { return false; } };

export function bootEmbed() {
  document.documentElement.classList.add('dpreview');
  const ld = document.getElementById('loader'); if (ld) ld.remove();
  Store.live = normalize(null); Site.preview = true;
  const page = () => { const id = (location.hash || '').slice(1); return id === 'admin' ? '' : id; };
  const draw = (keep) => {
    if (!Store.draft) return;
    /* Keep what is being edited where it is on screen: note where its section sits, draw again, then move the page
       by however far that section moved, so adding or deleting above it never pushes it out of view. */
    const y = scrollY, a = tapPath ? document.getElementById(tapPath.sec) : null, top0 = a ? a.getBoundingClientRect().top : 0;
    renderSite(Store.draft, page());
    if (!keep) { tapEl = null; tapPath = null; mark(null); }
    if (keep) requestAnimationFrame(() => requestAnimationFrame(() => {
      const b = tapPath ? document.getElementById(tapPath.sec) : null;
      if (a && b) { const dy = b.getBoundingClientRect().top - top0; if (Math.abs(dy) > 1) scrollBy(0, dy); } else if (y) scrollTo(0, y);
      try { ScrollTrigger.refresh(); } catch { /* not ready */ }
      if (tapPath) { tapEl = resolvePath(tapPath); if (!tapEl) tapPath = null; mark(tapEl); }
      if (tools) tools.redrawn();
      showMarks();
    }));
    else { if (tools) tools.redrawn(); requestAnimationFrame(() => requestAnimationFrame(showMarks)); }
  };
  /* a carousel filmed for a video (carouselfilmpanel.js): the studio then draws its frames with window.dormaFilm */
  addEventListener('message', (e) => {
    if (e.origin !== location.origin || e.source !== window.parent || !e.data || e.data.type !== 'dorma:film') return;
    import('./carouselfilm').then((m) => m.filmCarousel(e.data.film)).then((F) => { /** @type {any} */ (window).dormaFilm = F; window.parent.postMessage({ type: 'dorma:film-ready' }, location.origin); })
      .catch((x) => { console.error('film', x); window.parent.postMessage({ type: 'dorma:film-error', why: String((x && x.message) || x) }, location.origin); });
  });
  Site.onHero = (slide, step) => window.parent.postMessage({ type: 'dorma:at', slide, step }, location.origin);
  const toSection = (id) => requestAnimationFrame(() => requestAnimationFrame(() => {
    const el = document.getElementById('sec-' + id); if (el) el.scrollIntoView({ block: 'start' });
  }));
  addEventListener('dorma:replay', () => draw(true)); // style preview (styleguidesite.js): play the animations again where you are
  addEventListener('hashchange', () => { if ((location.hash || '').slice(1) === 'admin') { history.replaceState(null, '', '#'); } goPage({ cfg: Store.draft, now: Site.page, draw: () => draw(false) }); });
  addEventListener('message', (e) => {
    if (e.origin !== location.origin || e.source !== window.parent) return;
    const d = e.data; if (!d || d.type !== 'dorma:preview') return;
    if (d.cfg) { Store.draft = normalize(d.cfg); }
    const go = d.go || null; if (go && go.lang != null) forceLang(go.lang); // a video in one language (adpreview.js)
    if (go && go.bare != null) document.documentElement.classList.toggle('film-look', !!go.bare);
    if (go && go.slide != null) { Site.heroStart = Math.max(0, +go.slide || 0); Site.heroStay = !!go.stay; if (!d.cfg && !d.redraw && Site.heroGo) { Site.heroGo(Site.heroStart, go.step == null ? -1 : go.step); return; } } // the carousel timeline (adpreview.js)
    if (go && go.page != null && go.page !== page()) { history.replaceState(null, '', '#' + go.page); draw(false); }
    else if (d.cfg || d.redraw) draw(true);
    if (go && go.sec) toSection(go.sec);
    if (go && go.modal && Site.cfg) { try { openModal(Site.cfg, go.modal); } catch { /* modal not found */ } }
  });
  /* "Edit on page": while the studio asks for it, a tap on text, a picture or a button is not followed.
     It is sent to the studio instead, which opens the editor for that part. */
  let picking = false, tools = null;
  const hint = document.createElement('div'); hint.className = 'dp-pick-hint'; hint.textContent = 'Tap any text or picture to change it';
  let hintTimer = 0, sel = null, tapEl = null, tapPath = null, gapMarks = [];
  /* Language check: outline each part that is missing its Arabic or English, with a small label */
  function showMarks() {
    document.querySelectorAll('.dp-lang').forEach((el) => { el.classList.remove('dp-lang'); el.removeAttribute('data-gap'); });
    document.querySelectorAll('.dp-lang-tag').forEach((el) => el.remove());
    gapMarks.forEach((g) => {
      const el = findGap(g); if (!el) return;
      const label = g.need === 'ar' ? 'No Arabic yet' : 'No English yet';
      el.classList.add('dp-lang'); el.setAttribute('data-gap', label);
      const r = el.getBoundingClientRect(), tag = document.createElement('div');
      tag.className = 'dp-lang-tag'; tag.textContent = label; tag._el = el;
      document.body.append(tag);
    });
    placeTags();
  }
  /* the parts move while they animate in and while the page scrolls: the labels follow them */
  function placeTags() {
    document.querySelectorAll('.dp-lang-tag').forEach((tag) => {
      const el = tag._el; if (!el || !el.isConnected) { tag.remove(); return; }
      const r = el.getBoundingClientRect();
      tag.style.left = Math.max(0, r.left + scrollX) + 'px'; tag.style.top = (r.top + scrollY - 4) + 'px';
    });
  }
  let tagRaf = 0;
  const follow = () => { if (!gapMarks.length || tagRaf) return; tagRaf = requestAnimationFrame(() => { tagRaf = 0; placeTags(); }); };
  addEventListener('scroll', follow, { passive: true });
  addEventListener('resize', follow);
  setInterval(() => { if (gapMarks.length) placeTags(); }, 400);
  /* The tapped part is remembered by where it sits inside its section, so it is found again after the page is drawn again */
  function pathOf(el) { const sec = el && el.closest ? el.closest('[id^="sec-"]') : null; if (!sec) return null; const path = []; for (let n = el; n && n !== sec && n.parentElement; n = n.parentElement) path.unshift([...n.parentElement.children].indexOf(n)); return { sec: sec.id, path }; }
  function resolvePath(sp) { let n = document.getElementById(sp.sec); for (let i = 0; n && i < sp.path.length; i++) n = n.children[sp.path[i]]; return n || null; }
  const mark = (el) => { if (sel) sel.classList.remove('dp-sel'); sel = el; if (el) el.classList.add('dp-sel'); };
  /* Add and delete on the page (embedtools.js): "+ Add section here" lines and a bar on the picked part */
  tools = mountEmbedTools({ post: (m) => window.parent.postMessage(m, location.origin), page, selected: () => tapEl, mark: (el) => mark(el) });
  const setPick = (on, gaps) => {
    const was = picking; picking = !!on; document.documentElement.classList.toggle('dp-picking', picking);
    tools.mode(picking, gaps);
    clearTimeout(hintTimer);
    if (picking && !was) { document.body.append(hint); hintTimer = setTimeout(() => hint.remove(), 3500); } // the hint gets out of the way; the yellow outline stays
    if (!picking) { hint.remove(); mark(null); tapEl = null; tapPath = null; }
  };
  let lit = null;
  const light = (el) => { if (lit === el) return; if (lit) lit.classList.remove('dp-lit'); lit = el; if (el) el.classList.add('dp-lit'); };
  const ours = (e) => !!(e.target && e.target.closest && e.target.closest('.dp-layer'));
  addEventListener('pointerover', (e) => { if (picking) light(ours(e) ? null : pickTarget(e.target)); }, true);
  const swallow = (e) => { if (!picking) return; e.preventDefault(); e.stopPropagation(); };
  addEventListener('submit', swallow, true);
  addEventListener('click', (e) => {
    if (!picking || ours(e)) return; e.preventDefault(); e.stopPropagation();
    const el = pickTarget(e.target); light(null); mark(el); tapEl = el; tapPath = pathOf(el); tools.tapped();
    window.parent.postMessage({ type: 'dorma:pick', ...describePick(el || e.target, page()), ...cardAt(e.target) }, location.origin);
  }, true);
  addEventListener('message', (e) => {
    if (e.origin !== location.origin || e.source !== window.parent) return;
    const m = e.data || {};
    if (m.type === 'dorma:pickmode') setPick(m.on, m.gaps);
    if (m.type === 'dorma:level') tools.level(m.level);
    if (m.type === 'dorma:ui') tools.scale(m.scale);
    if (m.type === 'dorma:cover') tools.cover(m.px);
    if (m.type === 'dorma:marks') {
      gapMarks = Array.isArray(m.list) ? m.list : []; showMarks();
      /* "On the page" for one part: bring that part to the middle once the preview has moved to its section */
      if (m.focus) setTimeout(() => { const g = gapMarks.find((x) => x.sec === m.focus.sec && x.text === m.focus.text) || gapMarks.find((x) => x.sec === m.focus.sec); const el = g && findGap(g); if (el) { const r = el.getBoundingClientRect(); scrollTo(0, Math.max(0, r.top + scrollY - innerHeight / 3)); setTimeout(placeTags, 400); } }, 1200);
    }
  });
  window.parent.postMessage({ type: 'dorma:ready' }, location.origin);
}

/* ---------- Language check marks ---------- */
const GAP_TAGS = 'h1,h2,h3,h4,h5,h6,p,li,small,b,strong,span,a,button,blockquote,figcaption,label,.rich,.btn';
/** The smallest element in the part's section (or modal) whose words start like the text that is missing its other language. */
export function findGap(g) {
  const scope = (g.modal ? document.querySelector('[data-modal="' + CSS.escape(g.modal) + '"]') : null) || (g.sec ? document.getElementById('sec-' + g.sec) : null) || (g.modal ? null : document.querySelector('main') || document.body);
  if (!scope) return null;
  const want = normText(String(g.text || '').replace(/^(#{2,3} |[-•] |\d{1,3}[.)] |> )/gm, '')).slice(0, 60); if (want.length < 2) return null;
  let best = null, size = Infinity;
  scope.querySelectorAll(GAP_TAGS).forEach((el) => {
    if (el.closest('.dp-layer')) return;
    const t = normText(el.textContent); if (!t) return;
    if (!(t.startsWith(want) || (t.length >= 4 && want.startsWith(t) && t.length >= want.length * 0.6))) return;
    if (t.length < size) { best = el; size = t.length; }
  });
  return best;
}

/* ---------- what was tapped ---------- */
const INNER = 'h1,h2,h3,h4,h5,h6,p,li,blockquote,figcaption,img,video,canvas,picture,figure,[data-media],[data-mid],.media,.ph';
/** The smallest sensible thing under the finger: a heading, a paragraph, a picture or a button. */
export function pickTarget(t) {
  if (!t || !t.closest) return null;
  const fi = t.closest('.fi,.fs-it'); if (fi) return fi;
  const ic = t.closest(ICON_SEL); if (ic) return ic; // an icon: its colour opens (Edit on page)
  const btn = t.closest('button,a,.btn'), inner = t.closest(INNER);
  if (inner && btn && btn.contains(inner) && inner !== btn) return inner; // a whole card that is a link: the heading or picture tapped, not the card
  return btn || inner || t.closest('[id^="sec-"]');
}
const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 120);
/** Icons by rows, cards and titles, and the row or card around one. */
const ICON_SEL = '.sv-ic,.sv-gic,.hi-ic,.mq-ic,.bt-ic,.tb-ic,.bk-ic,.ft-mark';
const ICON_ROW = '.sv-row,.sv-cardmain,.sv-gh,.sv-chip,.sv-name,.dv-row,.dv-t,.ft-item,.acc-btn,.card,.cat-card,.mq-it,.bt-tile,li,article,button,a';
/** Where the tapped element is in the settings: page, section, modal or flow, and what kind of part it is. */
export function describePick(el, pageId) {
  const out = { page: pageId || '', sec: '', modal: '', flow: '', item: -1, part: 'section', text: '', mid: '', svc: '', svcBtn: '', more: false };
  if (!el || !el.closest) return out;
  const modal = el.closest('[data-modal]'); if (modal) out.modal = modal.dataset.modal;
  const sec = el.closest('[id^="sec-"]'); if (sec) out.sec = sec.id.slice(4);
  /* a card or button that fills itself from the services tree, or the button at the bottom of a pop-up (svcbuttons.js) */
  const sb = el.closest('[data-svcbtn]'), sv = sb || el.closest('[data-svc]');
  if (sv) { out.svc = sv.dataset.svc || ''; if (sb) out.svcBtn = sb.dataset.svcbtn || ''; }
  if (el.closest('[data-part="more"]') && modal) out.more = true;
  const fi = el.closest('.fi,.fs-it'), flow = el.closest('[data-flow]');
  if (fi && flow) { out.flow = flow.dataset.flow; out.item = [...flow.querySelectorAll('.fi,.fs-it')].indexOf(fi); out.part = 'flow'; out.text = clean(fi.textContent); return out; }
  /* an icon (by a row, card, title or service): the words of the row it sits in find the item */
  const ic = el.closest(ICON_SEL);
  if (ic) {
    out.part = 'icon';
    const row = ic.closest(ICON_ROW) || ic.parentElement;
    out.text = clean(row ? row.textContent : '');
    return out;
  }
  const tag = el.tagName ? el.tagName.toLowerCase() : '';
  if (/^(img|video|picture|figure|canvas)$/.test(tag) || el.matches('[data-media],[data-mid],.media,.ph')) {
    out.part = 'image';
    const m = el.matches('[data-mid]') ? el : el.querySelector('[data-mid]') || el.closest('[data-mid]');
    if (m) out.mid = m.getAttribute('data-mid') || '';
  }
  else if (tag === 'button' || tag === 'a' || el.matches('.btn')) out.part = 'button';
  else if (/^h[1-6]$/.test(tag)) out.part = 'title';
  else if (/^(p|li|blockquote|figcaption)$/.test(tag)) out.part = 'text';
  out.text = clean(el.textContent);
  return out;
}
