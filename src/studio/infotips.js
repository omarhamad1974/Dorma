/* ================= INFO ICONS (studio) =================
   Long descriptions in the studio fold into a small "i" button next to the group title or the setting's name.
   A tap opens the description and a line saying exactly what the change affects (this section, this flow everywhere,
   the whole site…). Works on every tab without touching each panel: comfort.js calls tuckDescriptions() whenever the
   studio body changes. Per browser, "Descriptions → Shown in full" (Aa menu) brings the old visible text back. */
/* Own small element builder, so this file loads without the rest of the studio (tests run it in Node). */
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v; else if (k === 'text') el.textContent = String(v);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)));
  return el;
}
import './infotips.css';

const KEY = 'dorma.studioHelp';
/** Descriptions at least this long become an "i" button; shorter ones stay as a small caption. */
export const LONG = 56;
export const helpFull = () => { try { return localStorage.getItem(KEY) === 'full'; } catch { return false; } };
export function setHelpFull(on) {
  try { if (on) localStorage.setItem(KEY, 'full'); else localStorage.removeItem(KEY); } catch { /* storage blocked */ }
  applyHelp();
}
export function applyHelp(root = document.querySelector('.adm')) { if (root) root.classList.toggle('help-full', helpFull()); }

const clean = (t) => String(t || '').replace(/\s+/g, ' ').trim();
/** Should this text fold into an "i"? Long enough, and not a warning or live status. */
export const shouldTuck = (text) => clean(text).length >= LONG;

/** What a setting on this tab changes, in plain words. where: 'section' | 'slide' | 'item' | '' */
export function scopeFor(panel, where = '') {
  const site = 'The whole site. Pages, sections and items set to their own custom value keep it.';
  switch (panel) {
    case 'style': case 'theme': case 'text': case 'iconLook': case 'buttons': case 'pictures': case 'layout': case 'cards': case 'headerMenu': case 'site': case 'motion': case 'logo': return site;
    case 'waButton': return 'The round WhatsApp button, on every page except the ones you hide it on.';
    case 'bottomBar': return 'The bottom menu on phones (or the screens you chose), on every page except the ones you hide it on.';
    case 'pages': return where === 'section' ? 'Only this section, on this page.' : where === 'item' ? 'Only this item, in this section.' : 'Only this page.';
    case 'carousels': return where === 'slide' ? 'Only this slide.' : 'Every carousel on the site. A carousel or slide set to its own value keeps it.';
    case 'flows': if (where === 'all') return 'Every flow on the site. A flow set to its own value keeps it.'; return 'This flow, everywhere it is used: sections, pop-ups and under carousels.';
    case 'modals': return where === 'all' ? 'Every pop-up on the site. A pop-up set to its own value keeps it.' : where === 'section' ? 'Only this section, inside this pop-up.' : 'This pop-up, from every button or link that opens it.';
    case 'carouselLib': return 'This carousel, and every page that shows it linked. Plain copies do not change.';
    case 'blockLib': return 'This saved section, and every linked copy of it on any page. Plain copies do not change.';
    case 'blog': return 'Only this post.';
    case 'shop': return 'The shop items and shop sections on the site.';
    case 'media': case 'missing': case 'stock': case 'icons': return 'This Library item, everywhere it is used on the site.';
    case 'seo': return 'How the site shows in search engines and in link previews when shared.';
    case 'deliver': return 'Copies of the site for client hosting. This site does not change.';
    case 'proposals': case 'clients': case 'wishlists': return 'Only this presentation or client. The public site does not change.';
    case 'social': case 'socialCal': case 'socialSet': case 'socialVideo': case 'socialTemplates': case 'socialImage': case 'socialSaved': case 'socialQuick': case 'socialCarousel': return 'Your social posts only. The website does not change.';
    case 'contentPlan': return 'Your content plan only. The website does not change.';
    case 'team': case 'roles': return 'Who can do what in the studio. The site does not change.';
    case 'inbox': case 'inboxSet': return 'The contact and quote forms, and your Inbox.';
    case 'glossary': return 'Every AI request from now on (Write with AI and Arabic for a page). Text already on the site does not change.';
    default: return '';
  }
}

const SKIP = '.warn,.bad,.err,.error,[role=alert],[aria-live],.cpanel,.adm-pop,.it-pop,.wf-sheet,.pe-panel,.lp-win';
const HAS_CONTROLS = 'a,button,input,select,textarea';

function whereOf(el, panel) {
  if (el.closest('.ec-fold')) return 'all'; // Every carousel, Every pop-up, Every flow
  const sub = el.closest('.sub-item'); if (!sub) return '';
  if (sub.matches('[data-sec]')) return 'section';
  if (sub.parentElement && sub.parentElement.closest('.sub-item[data-sec]')) return 'item';
  return panel === 'carousels' ? 'slide' : 'item';
}
/** The words of a title or label, without buttons in it. */
const nameOf = (el) => { if (!el) return ''; let s = ''; el.childNodes.forEach((n) => { if (n.nodeType === 3) s += n.textContent; else if (n.nodeType === 1 && !n.matches('button,input,select,.it-i')) s += ' ' + n.textContent; }); return clean(s); };

/* ---------- the popover ---------- */
let pop = null, popBtn = null;
export function closeTip() { if (pop) { pop.remove(); pop = null; } if (popBtn) { popBtn.setAttribute('aria-expanded', 'false'); popBtn = null; } }
function openTip(btn) {
  if (popBtn === btn) { closeTip(); return; }
  closeTip();
  const texts = (btn._tips || []).map((el) => clean(el.textContent)).filter(Boolean);
  if (!texts.length) return;
  const scope = btn._scope ? btn._scope() : '';
  pop = h('div', { class: 'it-pop', role: 'dialog', 'aria-label': btn.getAttribute('aria-label') || 'About this' },
    btn._title ? h('p', { class: 'it-t', text: btn._title }) : null,
    ...texts.map((t) => h('p', { text: t })),
    scope ? h('p', { class: 'it-scope' }, h('b', { text: 'Changes: ' }), scope) : null);
  (document.querySelector('.adm') || document.body).append(pop);
  popBtn = btn; btn.setAttribute('aria-expanded', 'true');
  place();
}
/** Keeps the popover by its button; closes it once the button has scrolled out of sight. */
function place() {
  if (!pop || !popBtn) return;
  const r = popBtn.getBoundingClientRect();
  if (!popBtn.isConnected || r.bottom < 0 || r.top > innerHeight || (!r.width && !r.height)) { closeTip(); return; }
  const w = pop.offsetWidth, ph = pop.offsetHeight;
  let left = Math.min(Math.max(8, r.left - 12), innerWidth - w - 8), top = r.bottom + 8;
  if (top + ph > innerHeight - 8) top = Math.max(8, r.top - ph - 8);
  pop.style.left = left + 'px'; pop.style.top = top + 'px';
}
let wired = false;
function wire() {
  if (wired) return; wired = true;
  document.addEventListener('pointerdown', (e) => { if (pop && !pop.contains(e.target) && !(popBtn && popBtn.contains(e.target))) closeTip(); }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && pop) { const b = popBtn; closeTip(); b && b.focus(); } });
  addEventListener('scroll', (e) => { if (pop && !(e.target && e.target.nodeType === 1 && pop.contains(e.target))) place(); }, { passive: true, capture: true });
  addEventListener('resize', place);
  addEventListener('hashchange', closeTip);
}

function infoButton(label, title, scope) {
  const b = h('button', { type: 'button', class: 'it-i', 'aria-expanded': 'false', 'aria-label': 'About ' + (label || 'this'), title: 'What this does',
    onclick: (e) => { e.preventDefault(); e.stopPropagation(); openTip(b); } });
  b._tips = []; b._title = title || ''; b._scope = scope; return b;
}

/** Fold the long descriptions found under root into "i" buttons. Safe to call again and again. */
export function tuckDescriptions(root, panel) {
  if (!root) return; wire(); tuckLabels(root, panel);
  root.querySelectorAll('.adm-intro:not([data-it]), .hint:not([data-it])').forEach((el) => {
    el.dataset.it = '';
    if (el.closest(SKIP) || el.querySelector(HAS_CONTROLS) || el.hidden || !shouldTuck(el.textContent)) return;
    const field = el.closest('.field'), card = el.closest('.card-a');
    const scope = () => (el.parentElement && el.parentElement.matches('.adm-body') ? '' : scopeFor(panel, whereOf(el, panel)));
    let host = null, label = '';
    if (field) { // a setting: the "i" goes next to its name
      const lab = field.querySelector(':scope > label') || field.querySelector(':scope > * > label') || field.querySelector('label');
      if (lab) { host = lab; label = nameOf(lab); }
    } else if (card && (el.parentElement === card || el.parentElement === card.querySelector(':scope > .card-body'))) { // a group's description: next to the group title
      const h2 = card.querySelector(':scope > h2'); if (h2) { host = h2; label = nameOf(h2); }
    }
    let btn = host && host.querySelector(':scope > .it-i');
    if (!btn) {
      btn = infoButton(label, label, scope);
      if (host) { const grow = host.querySelector(':scope > .grow'); (grow || host).append(btn); }
      else { btn.classList.add('it-inline'); el.before(btn); btn.append(h('span', { class: 'it-more', text: shortLead(el.textContent) })); }
    }
    btn._tips.push(el); el.classList.add('it-tucked');
  });
}
/** A long bracketed note at the end of a setting's name: "Hide the logo (Design → Header, logo and menus → Logo sets it for all)" → ["Hide the logo", "Design → Header, logo and menus → Logo sets it for all"]. */
export function splitLabel(text) {
  const m = /^([\s\S]*?\S)\s*\(([^()]{16,})\)\s*$/.exec(String(text || ''));
  if (!m || clean(m[1]).length < 3 || /^e\.g\./i.test(m[2].trim())) return null;
  const note = clean(m[2]); return [m[1], note.charAt(0).toUpperCase() + note.slice(1) + (/[.!?]$/.test(note) ? '' : '.')];
}
/** Setting names with a long note in brackets keep the short name; the note moves behind an "i". */
function tuckLabels(root, panel) {
  root.querySelectorAll('.field label:not([data-itl]), label.toggle:not([data-itl])').forEach((lab) => {
    lab.dataset.itl = '';
    if (lab.closest(SKIP) || lab.querySelector('.it-i')) return;
    const node = [...lab.childNodes, ...[...lab.querySelectorAll(':scope > span')].flatMap((sp) => [...sp.childNodes])].reverse().find((n) => n.nodeType === 3 && n.textContent.trim());
    const parts = node && splitLabel(node.textContent); if (!parts) return;
    const kept = h('span', { class: 'it-tucked', text: ' (' + node.textContent.slice(node.textContent.lastIndexOf('(') + 1).replace(/\)\s*$/, '') + ')' });
    const note = h('span', { class: 'it-note', text: parts[1] }); note.hidden = true;
    node.textContent = parts[0];
    const btn = infoButton(clean(parts[0]), clean(parts[0]), () => scopeFor(panel, whereOf(lab, panel)));
    btn._tips.push(note); node.after(kept, btn, note);
  });
}
/** A few words of the description, shown beside an "i" that has no title to sit next to. */
export function shortLead(t) { const s = clean(t); const first = s.split(/(?<=[.!?])\s/)[0]; return first.length <= 48 ? first : s.slice(0, 44).replace(/\s+\S*$/, '') + '…'; }
