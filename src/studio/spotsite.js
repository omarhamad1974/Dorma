/* ================= SPOTLIGHT PAGES (what visitors see) =================
   Rules and settings: spotlight.js. renderSite draws the page without the site's header, menu and footer; this file adds
   the cover (section type spotCover) and the small bar at the top and bottom: language, Continue to the site, Team sign in. */
import './spotlight.css';
import { h, esc, plain, LANG, LANGS, siteLangs, setLang, logoFor, logoHtml, logoVersionUrl, silverCss, LOGO_DEFAULTS, mediaItem, mediaNode, buttonEl, richText, eyebrowEl, reduce } from './core';
import { Site } from './site';
import { signIn, Store } from './store';
import { coverOf, spotOf, untilWords } from './spotlight';
import { siteContacts, contactHref } from './contact';
import { waIcon } from './waicon';

const W = {
  cont: { en: 'Continue to the site', ar: 'المتابعة إلى الموقع' },
  call: { en: 'Call us', ar: 'اتصل بنا' }, whatsapp: { en: 'WhatsApp', ar: 'واتساب' }, email: { en: 'Email us', ar: 'راسلنا' },
  team: { en: 'Team sign in', ar: 'دخول الفريق' }, mail: { en: 'Email or username', ar: 'البريد الإلكتروني أو اسم المستخدم' }, pass: { en: 'Password', ar: 'كلمة المرور' },
  go: { en: 'Sign in', ar: 'تسجيل الدخول' }, wait: { en: 'Signing in…', ar: 'جارٍ تسجيل الدخول…' },
  wrong: { en: "That sign-in and password don't match an account.", ar: 'بيانات الدخول وكلمة المرور لا يطابقان أي حساب.' },
  down: { en: "Couldn't connect. Check your connection and try again.", ar: 'تعذّر الاتصال. تحقّق من الاتصال وحاول مرة أخرى.' },
};
const w = (k) => W[k][LANG.cur === 'ar' ? 'ar' : 'en'];

function signInBox() {
  const email = h('input', { type: 'text', name: 'email', autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false', required: true, maxlength: '200' });
  const pass = h('input', { type: 'password', name: 'password', autocomplete: 'current-password', required: true, maxlength: '72' });
  const msg = h('p', { class: 'hold-msg', role: 'alert' }), go = h('button', { type: 'submit', class: 'more', text: w('go') });
  const form = h('form', { class: 'hold-form' }, h('label', {}, h('span', { text: w('mail') }), email), h('label', {}, h('span', { text: w('pass') }), pass), go, msg);
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); go.disabled = true; go.textContent = w('wait'); msg.textContent = '';
    const err = await signIn(email.value.trim(), pass.value);
    if (!err) { location.reload(); return; } // the page opens again as a signed-in visit, with the real site
    go.disabled = false; go.textContent = w('go'); msg.textContent = /match/.test(err) ? w('wrong') : /reach/.test(err) ? w('down') : err;
  });
  const box = h('details', { class: 'hold-team' }, h('summary', { text: w('team') }), form);
  box.addEventListener('toggle', () => { if (box.open) { email.focus({ preventScroll: true }); box.scrollIntoView({ block: 'nearest' }); } });
  return box;
}

/** The logo, large (H.logo): silver with a light passing over it (Design → Header, logo and menus → Logo → Silver logo sets the silver), or the header's. */
function logo(cfg, H) {
  if (H.logo === 'none') return null;
  let spec = logoFor(cfg, 'header', 'dark');
  if (H.logo !== 'header') {
    const from = (((cfg.site.logos || {}).silver) || LOGO_DEFAULTS.silver).from;
    spec = { src: logoVersionUrl(cfg, !from || from === 'silver' || from === 'allwhite' ? 'white' : from), silver: silverCss(cfg), shine: H.shine ? 'loop' : 'none', shineTime: H.shine };
  }
  return h('div', { class: 'hold-logo', html: logoHtml({ ...spec, size: 0, phone: 0 }, { alt: cfg.site.brand || '' }) });
}
/** The pictures, one on top of the other; the next one loads just before it is needed. */
function slider(cfg, H) {
  const ids = H.pictures.filter((id) => { const m = mediaItem(cfg, id); return m && m.kind === 'image'; });
  const make = (id) => { const n = mediaNode(cfg, id, { w: 1920, hh: 1200 }); if (n) { n.removeAttribute('loading'); n.alt = ''; } return n; };
  const list = ids.map((id, i) => (i < 2 ? make(id) : null)), box = h('div', { class: 'hold-pics' }, list.filter(Boolean));
  if (list[0]) list[0].classList.add('on');
  if (ids.length > 1 && !reduce) {
    let at = 0;
    const t = setInterval(() => {
      const next = (at + 1) % ids.length, n = list[next];
      if (n && n.complete === false) return; // still loading: keep this one a little longer
      if (n && n.naturalWidth) { box.querySelectorAll('.on').forEach((x) => x.classList.remove('on')); n.classList.add('on'); }
      at = next; const after = (at + 1) % ids.length;
      if (!list[after]) { list[after] = make(ids[after]); if (list[after]) box.append(list[after]); }
    }, H.seconds * 1000);
    Site.disposers.push(() => clearInterval(t));
  }
  return list[0] ? box : null;
}

/** Section type spotCover: one full screen with the logo, the words and buttons over slowly changing pictures. */
export function spotCover(cfg, sec, page) {
  const H = coverOf(sec), pics = slider(cfg, H), C = siteContacts(cfg), end = H.showEnd ? untilWords(spotOf(page).to, LANG.cur) : '';
  const links = [H.whatsapp && 'whatsapp', H.contacts && 'call', H.contacts && 'email'].filter(Boolean).map((type) => {
    const a = { type, target: { call: C.phone, whatsapp: C.whatsapp, email: C.email }[type] }, href = contactHref(a, cfg);
    return href ? h('a', { class: 'more', href, target: type === 'whatsapp' ? '_blank' : null, rel: 'noopener', html: waIcon(cfg, a) + '<span>' + esc((type === 'whatsapp' && plain(H.whatsappText)) || w(type)) + '</span>' }) : null;
  }).filter(Boolean);
  const btn = buttonEl(cfg, H.button); if (btn) links.unshift(btn);
  return h('section', { class: 'hold' + (pics ? ' has-pic' : '') + (H.align === 'start' ? ' hold-start' : '') + (H.place === 'bottom' ? ' hold-low' : '') + (H.frame ? ' hold-frame' : ''), style: '--hold-s:' + H.seconds + 's;--hold-dim:' + H.dim + '%' },
    h('div', { class: 'hold-bg', 'aria-hidden': 'true' }, pics),
    h('div', { class: 'hold-main' }, logo(cfg, H), eyebrowEl('', H.eyebrow), plain(H.title) ? h('h1', { class: 'display', text: H.title }) : null,
      plain(H.text) ? richText('p', { class: 'lede' }, H.text) : null, end ? h('p', { class: 'hold-end mono', text: end }) : null, links.length ? h('div', { class: 'hold-links' }, links) : null));
}

/** The bar at the top (language) and at the bottom (Continue, footer line, Team sign in) of a Spotlight page. */
export function spotBars(cfg, page) {
  const S = spotOf(page), before = S.mode === 'before', other = siteLangs(cfg).find((l) => l !== cfg.__lang);
  const top = h('div', { class: 'spot-top' }, other ? h('button', { class: 'pill lang-pill', type: 'button', lang: other, text: LANGS[other], onclick: () => { setLang(other); dispatchEvent(new HashChangeEvent('hashchange')); } }) : null);
  const go = () => { if (Site.leaveSpot) Site.leaveSpot(); else location.hash = cfg.site.homePage || 'home'; };
  const foot = h('footer', { class: 'spot-foot' + (before ? ' is-before' : '') }, h('span', { text: cfg.site.footer || '' }),
    !before && S.signIn && Store.mode === 'db' && !Site.preview && !Store.canEdit ? signInBox() : null);
  const cont = before ? h('button', { class: 'spot-go pill', type: 'button', onclick: go }, h('span', { text: plain(S.cont) || w('cont') }), h('span', { class: 'spot-ar', 'aria-hidden': 'true', html: '<svg viewBox="0 0 16 16"><path d="M3 8h10M9 4l4 4-4 4"/></svg>' })) : null;
  return { top, foot, cont };
}
