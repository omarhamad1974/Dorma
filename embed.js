/* ================= LIVE PREVIEW (inside the studio's floating window) =================
   The studio opens this same site in a frame at ?dpreview=1. Here the site does not load anything
   from Supabase: the studio sends its draft by postMessage (same origin only) and the frame renders it,
   keeping the scroll position between updates. Links inside the frame still move between pages of the draft. */
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Store, normalize } from './store';
import { Site, renderSite, openModal } from './site';

export const isEmbed = () => { try { return new URLSearchParams(location.search).has('dpreview') && window.parent !== window; } catch { return false; } };

export function bootEmbed() {
  document.documentElement.classList.add('dpreview');
  const ld = document.getElementById('loader'); if (ld) ld.remove();
  Store.live = normalize(null); Site.preview = true;
  const page = () => { const id = (location.hash || '').slice(1); return id === 'admin' ? '' : id; };
  const draw = (keep) => {
    if (!Store.draft) return;
    /* Keep what is being edited exactly where it is on screen: remember where its section sits, draw again,
       then move the page by however far that section moved. Editing text above it, or adding a card, never pushes it out of view. */
    const y = scrollY, a = selSec ? document.getElementById('sec-' + selSec) : null, top0 = a ? a.getBoundingClientRect().top : 0;
    renderSite(Store.draft, page());
    if (keep) requestAnimationFrame(() => requestAnimationFrame(() => {
      const b = selSec ? document.getElementById('sec-' + selSec) : null;
      if (a && b) { const dy = b.getBoundingClientRect().top - top0; if (Math.abs(dy) > 1) scrollBy(0, dy); } else if (y) scrollTo(0, y);
      try { ScrollTrigger.refresh(); } catch { /* not ready */ }
      if (selPath) { const el = resolvePath(selPath); if (!el && selSec && !document.getElementById('sec-' + selSec)) clearSel(); else mark(el, true); }
      placeBar();
    }));
    else clearSel();
  };
  const toSection = (id) => requestAnimationFrame(() => requestAnimationFrame(() => {
    const el = document.getElementById('sec-' + id); if (el) el.scrollIntoView({ block: 'start' });
  }));
  addEventListener('hashchange', () => { if ((location.hash || '').slice(1) === 'admin') { history.replaceState(null, '', '#'); } draw(false); });
  addEventListener('message', (e) => {
    if (e.origin !== location.origin || e.source !== window.parent) return;
    const d = e.data; if (!d || d.type !== 'dorma:preview') return;
    if (d.cfg) Store.draft = normalize(d.cfg);
    const go = d.go || null;
    if (go && go.page != null && go.page !== page()) { history.replaceState(null, '', '#' + go.page); draw(false); }
    else if (d.cfg || d.redraw) draw(true);
    if (go && go.sec) toSection(go.sec);
    if (go && go.modal && Site.cfg) { try { openModal(Site.cfg, go.modal); } catch { /* modal not found */ } }
  });
  /* "Edit on page": while the studio asks for it, a tap on text, a picture or a button is not followed.
     It is sent to the studio instead, which opens the editor for that part. */
  let picking = false;
  const hint = document.createElement('div'); hint.className = 'dp-pick-hint'; hint.textContent = 'Tap any text or picture to change it';
  let hintTimer = 0, sel = null, selSec = '', selPath = null;
  /* the selected part is remembered by where it is inside its section, so it can be found again after the site is drawn again */
  const pathOf = (el) => { const sec = el.closest('[id^="sec-"]'); if (!sec) return null; const path = []; for (let n = el; n && n !== sec && n.parentElement; n = n.parentElement) path.unshift([...n.parentElement.children].indexOf(n)); return { sec: sec.id, path }; };
  const resolvePath = (sp) => { let n = document.getElementById(sp.sec); for (let i = 0; n && i < sp.path.length; i++) n = n.children[sp.path[i]]; return n || null; };
  const mark = (el, again) => {
    if (sel && sel !== el) sel.classList.remove('dp-sel'); sel = el; if (el) el.classList.add('dp-sel');
    if (!again) { selPath = el ? pathOf(el) : null; selSec = selPath ? selPath.sec.slice(4) : ''; }
    placeBar();
  };
  const clearSel = () => { if (sel) sel.classList.remove('dp-sel'); sel = null; selPath = null; selSec = ''; placeBar(); };

  /* Section tools on the page itself: add above or below, remove. They sit on the selected section and follow it as you scroll. */
  const bar = document.createElement('div'); bar.className = 'dp-secbar'; bar.hidden = true;
  const bt = (act, label, title) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'dp-sb ' + act; b.textContent = label; b.title = title; b.setAttribute('aria-label', title);
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); const sec = selSec && document.getElementById('sec-' + selSec); if (sec) window.parent.postMessage({ type: 'dorma:secact', action: act, ...describePick(sec, page()) }, location.origin); }); return b; };
  bar.append(bt('above', '+ Above', 'Add a section or block above this one'), bt('below', '+ Below', 'Add a section or block below this one'), bt('remove', 'Remove', 'Remove this section from the page'));
  document.body.append(bar);
  function placeBar() {
    const sec = picking && selSec ? document.getElementById('sec-' + selSec) : null;
    if (!sec) { bar.hidden = true; return; }
    const r = sec.getBoundingClientRect(), H = 40;
    if (r.bottom < H || r.top > innerHeight - H) { bar.hidden = true; return; } // the section is off screen
    bar.hidden = false; bar.style.top = Math.max(8, Math.min(r.top + 8, r.bottom - H - 4, innerHeight - H - 8)) + 'px';
  }
  addEventListener('scroll', placeBar, { passive: true }); addEventListener('resize', placeBar);
  const setPick = (on) => {
    const was = picking; picking = !!on; document.documentElement.classList.toggle('dp-picking', picking);
    clearTimeout(hintTimer);
    if (picking && !was) { document.body.append(hint); hintTimer = setTimeout(() => hint.remove(), 3500); } // the hint gets out of the way; the yellow outline stays
    if (!picking) { hint.remove(); clearSel(); } else placeBar();
  };
  let lit = null;
  const light = (el) => { if (lit === el) return; if (lit) lit.classList.remove('dp-lit'); lit = el; if (el) el.classList.add('dp-lit'); };
  addEventListener('pointerover', (e) => { if (picking) light(e.target.closest && e.target.closest('.dp-secbar') ? null : pickTarget(e.target)); }, true);
  const swallow = (e) => { if (!picking) return; e.preventDefault(); e.stopPropagation(); };
  addEventListener('submit', swallow, true);
  addEventListener('click', (e) => {
    if (!picking || (e.target.closest && e.target.closest('.dp-secbar'))) return; e.preventDefault(); e.stopPropagation();
    const el = pickTarget(e.target); light(null); mark(el);
    window.parent.postMessage({ type: 'dorma:pick', ...describePick(el || e.target, page()) }, location.origin);
  }, true);
  addEventListener('message', (e) => {
    if (e.origin !== location.origin || e.source !== window.parent) return;
    if (e.data && e.data.type === 'dorma:pickmode') setPick(e.data.on);
  });
  window.parent.postMessage({ type: 'dorma:ready' }, location.origin);
}

/* ---------- what was tapped ---------- */
const INNER = 'h1,h2,h3,h4,h5,h6,p,li,blockquote,figcaption,img,video,canvas,picture,figure,[data-media],[data-mid],.media,.ph';
/** The smallest sensible thing under the finger: a heading, a paragraph, a picture or a button. */
export function pickTarget(t) {
  if (!t || !t.closest) return null;
  const fi = t.closest('.fi'); if (fi) return fi;
  const btn = t.closest('button,a,.btn'), inner = t.closest(INNER);
  if (inner && btn && btn.contains(inner) && inner !== btn) return inner; // a whole card that is a link: the heading or picture tapped, not the card
  return btn || inner || t.closest('[id^="sec-"]');
}
const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 120);
/** Where the tapped element is in the settings: page, section, modal or flow, and what kind of part it is. */
export function describePick(el, pageId) {
  const out = { page: pageId || '', sec: '', modal: '', flow: '', item: -1, part: 'section', text: '', mid: '' };
  if (!el || !el.closest) return out;
  const modal = el.closest('[data-modal]'); if (modal) out.modal = modal.dataset.modal;
  const sec = el.closest('[id^="sec-"]'); if (sec) out.sec = sec.id.slice(4);
  const fi = el.closest('.fi'), flow = el.closest('[data-flow]');
  if (fi && flow) { out.flow = flow.dataset.flow; out.item = [...flow.querySelectorAll('.fi')].indexOf(fi); out.part = 'flow'; out.text = clean(fi.textContent); return out; }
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
