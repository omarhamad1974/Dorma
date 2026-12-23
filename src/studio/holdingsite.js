/* ================= COMING SOON PAGE (what visitors see) =================
   Settings and rules: holding.js. Drawn for every address of the site while it is on (store.ts route), by the pre-render
   step (main.ts bootPrerender) and as a preview from Site basics (#coming-soon, signed in only). */
import './holding.css';
import { $, h, esc, LANG, LANGS, localize, setLang, siteLangs, applyTheme, logoFor, logoHtml, logoVersionUrl, silverCss, LOGO_DEFAULTS, mediaItem, mediaNode, reduce } from './core';
import { Site, disposePage, closeModal } from './site';
import { signIn, Store } from './store';
import { holdingOf } from './holding';
import { siteContacts, contactHref } from './contact';
import { waIcon } from './waicon';

const W = {
  call: { en: 'Call us', ar: 'اتصل بنا' }, whatsapp: { en: 'WhatsApp', ar: 'واتساب' }, email: { en: 'Email us', ar: 'راسلنا' },
  team: { en: 'Team sign in', ar: 'دخول الفريق' }, mail: { en: 'Email', ar: 'البريد الإلكتروني' }, pass: { en: 'Password', ar: 'كلمة المرور' },
  go: { en: 'Sign in', ar: 'تسجيل الدخول' }, wait: { en: 'Signing in…', ar: 'جارٍ تسجيل الدخول…' },
  wrong: { en: "That email and password don't match an account.", ar: 'البريد وكلمة المرور لا يطابقان أي حساب.' },
  down: { en: "Couldn't connect. Check your connection and try again.", ar: 'تعذّر الاتصال. تحقّق من الاتصال وحاول مرة أخرى.' },
  preview: { en: 'Preview: what visitors see while the page is on', ar: 'معاينة: ما يراه الزوار عند تشغيل الصفحة' }, back: { en: 'Back to studio', ar: 'العودة إلى الاستوديو' },
};
const w = (k) => W[k][LANG.cur === 'ar' ? 'ar' : 'en'];

function signInBox() {
  const email = h('input', { type: 'email', name: 'email', autocomplete: 'username', required: true, maxlength: '200' });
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

/** The logo, large: silver with a light passing over it (Design → Logo → Silver logo sets the silver), or the header's. */
function logo(cfg, H) {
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

export function renderHolding(full, { preview = false } = {}) {
  disposePage(); closeModal(true);
  document.documentElement.classList.remove('ad-shape');
  const cfg = localize({ ...full, site: { ...full.site, holding: holdingOf(full) } }), H = holdingOf(cfg);
  applyTheme(cfg, { mode: 'dark' }); // always dark: the silver logo and the pictures need it
  const pics = slider(cfg, H);
  const other = siteLangs(cfg).find((l) => l !== cfg.__lang), C = siteContacts(cfg);
  const again = () => (preview ? renderHolding(full, { preview }) : void dispatchEvent(new HashChangeEvent('hashchange')));
  const links = [H.whatsapp && 'whatsapp', H.contacts && 'call', H.contacts && 'email'].filter(Boolean).map((type) => {
    const a = { type, target: { call: C.phone, whatsapp: C.whatsapp, email: C.email }[type] }, href = contactHref(a, cfg);
    return href ? h('a', { class: 'more', href, target: type === 'whatsapp' ? '_blank' : null, rel: 'noopener', html: waIcon(cfg, a) + '<span>' + esc((type === 'whatsapp' && H.whatsappText) || w(type)) + '</span>' }) : null;
  }).filter(Boolean);
  const page = h('div', { class: 'hold' + (pics ? ' has-pic' : ''), style: '--hold-s:' + H.seconds + 's;--hold-dim:' + H.dim + '%' },
    h('div', { class: 'hold-bg', 'aria-hidden': 'true' }, pics),
    h('header', { class: 'hold-top' }, other ? h('button', { class: 'pill lang-pill', type: 'button', lang: other, text: LANGS[other], onclick: () => { setLang(other); again(); } }) : null),
    h('main', { class: 'hold-main', id: 'main' }, logo(cfg, H), h('h1', { class: 'display', text: H.title }),
      H.text ? h('p', { class: 'lede', text: H.text }) : null, links.length ? h('div', { class: 'hold-links' }, links) : null),
    h('footer', { class: 'hold-foot' }, h('span', { text: cfg.site.footer || '' }), H.signIn && Store.mode === 'db' && !preview ? signInBox() : null),
    preview ? h('div', { class: 'hold-preview' }, h('span', { text: w('preview') }), h('button', { class: 'pill', type: 'button', text: w('back'), onclick: () => { location.hash = 'admin'; } })) : null);
  const app = $('#app'); app.textContent = ''; app.append(page); scrollTo(0, 0);
  document.title = (cfg.site.brand ? cfg.site.brand + ' · ' : '') + H.title;
  if (!document.querySelector('meta[name="robots"]')) document.head.append(h('meta', { name: 'robots', content: 'noindex', 'data-for': 'holding' })); // renderSite takes it away again
}
