/* ================= CLIENT SIGN-IN (#client) =================
   A client or lead signs in with the username and password Dorma sent them, then sees the presentations shared
   with them (linked to their client in the studio and live). #client/for/<code> signs in and then opens that one.
   A presentation set to "Only their logins" shows the same sign-in form in place when nobody is signed in.
   The sign-in token stays in this browser (localStorage); the database keeps only its hash and checks it on each open. */
import './clientsite.css';
import { $, h, LANG, fmtDate } from './core';
import { Store, clientLogin, clientHome, clientLogout, normalize, route } from './store';
import { Site, renderSite, SECTIONS } from './site';
import { robots } from './proposalsite';

const KEY = 'dorma.client';
const T = (en, ar) => ({ en, ar });
const W = {
  title: T('Your presentations', 'العروض الخاصة بك'),
  signIn: T('Sign in', 'تسجيل الدخول'),
  signInTo: T('Sign in to see this presentation', 'سجّل الدخول لمشاهدة هذا العرض'),
  intro: T('Use the username and password Dorma sent you.', 'استخدم اسم المستخدم وكلمة المرور التي أرسلتها لك دورما.'),
  user: T('Username', 'اسم المستخدم'),
  pass: T('Password', 'كلمة المرور'),
  show: T('Show', 'إظهار'),
  hide: T('Hide', 'إخفاء'),
  wrong: T('That username or password isn\'t right.', 'اسم المستخدم أو كلمة المرور غير صحيحة.'),
  locked: T('Too many tries. Please wait 15 minutes and try again.', 'محاولات كثيرة. يرجى الانتظار 15 دقيقة ثم المحاولة مجدداً.'),
  unreachable: T('Couldn\'t connect. Check your connection and try again.', 'تعذّر الاتصال. تحقّق من الاتصال وحاول مرة أخرى.'),
  wait: T('Signing in…', 'جارٍ تسجيل الدخول…'),
  welcome: T('Welcome', 'أهلاً بك'),
  none: T('Nothing is shared with you right now. Dorma will let you know when something is ready.', 'لا يوجد شيء مشترك معك الآن. ستُعلمك دورما عندما يكون شيء جاهزاً.'),
  open: T('Open', 'فتح'),
  out: T('Sign out', 'تسجيل الخروج'),
  loading: T('Loading…', 'جارٍ التحميل…'),
  forgot: T('Forgot your password? Ask Dorma for a new one.', 'نسيت كلمة المرور؟ اطلب كلمة جديدة من دورما.'),
  fullSite: T('View the full website', 'تصفّح الموقع الكامل'),
  kinds: { proposal: T('Proposal', 'عرض'), offer: T('Offer', 'عرض خاص'), showcase: T('Showcase', 'معرض أعمال'), other: T('Presentation', 'عرض تقديمي') }
};
const w = v => (v && typeof v === 'object' ? (LANG.cur === 'ar' ? v.ar || v.en : v.en || v.ar) : v) || '';

/** The sign-in kept in this browser, or null when there is none or it has run out. */
export function clientSession() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!s || typeof s.token !== 'string' || !/^[0-9a-f]{64}$/.test(s.token)) return null;
    if (s.expires_at && Date.parse(s.expires_at) < Date.now()) { localStorage.removeItem(KEY); return null; }
    return s;
  } catch { return null; }
}
const SESSION = { token: '' }; // when this browser blocks storage: kept for this visit only
export const clientToken = () => (clientSession() || {}).token || SESSION.token;
function forget() { try { localStorage.removeItem(KEY); } catch { /* blocked */ } }

/* ---------- the sign-in form ---------- */
function signInForm(next) {
  const user = h('input', { type: 'text', name: 'username', autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false', required: true, maxlength: '40' });
  const pass = h('input', { type: 'password', name: 'password', autocomplete: 'current-password', required: true, maxlength: '72' });
  const eye = h('button', { type: 'button', class: 'cl-eye', text: w(W.show), onclick: () => { const on = pass.type === 'password'; pass.type = on ? 'text' : 'password'; eye.textContent = w(on ? W.hide : W.show); } });
  const msg = h('p', { class: 'cl-msg', role: 'alert' });
  const go = h('button', { type: 'submit', class: 'more cl-go', text: w(W.signIn) });
  const form = h('form', { class: 'cl-form', novalidate: true },
    h('label', {}, h('span', { text: w(W.user) }), user),
    h('label', {}, h('span', { text: w(W.pass) }), h('span', { class: 'cl-pw' }, pass, eye)),
    msg, go, h('p', { class: 'cl-small', text: w(W.forgot) }));
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!user.value.trim() || !pass.value) { (user.value.trim() ? pass : user).focus(); return; }
    go.disabled = true; go.textContent = w(W.wait); msg.textContent = '';
    const r = await clientLogin(user.value, pass.value);
    go.disabled = false; go.textContent = w(W.signIn);
    if (!r || !r.ok || !r.token) { msg.textContent = w(W[r && r.code] || W.wrong); pass.select(); return; }
    try { localStorage.setItem(KEY, JSON.stringify({ token: r.token, expires_at: r.expires_at, name: r.name || '' })); } catch { /* blocked: this visit only */ SESSION.token = r.token; }
    pass.value = '';
    if (next && location.hash.slice(1) !== next) location.hash = next; else route();
  });
  setTimeout(() => { if (form.isConnected && !matchMedia('(pointer: coarse)').matches) user.focus(); }, 60);
  return form;
}

/* ---------- the list of shared presentations ---------- */
async function fillHome(box, token) {
  box.append(h('p', { class: 'lede', text: w(W.loading) }));
  const r = await clientHome(token);
  box.textContent = '';
  if (!r || !r.ok) {
    if (r && r.code === 'signin') { forget(); box.append(signInForm('')); return; }
    box.append(h('p', { class: 'cl-msg', text: w(W.unreachable) })); return;
  }
  const c = r.client || {}, name = LANG.cur === 'ar' && c.name_ar ? c.name_ar : c.name;
  const head = h('div', { class: 'cl-who' },
    c.logo ? h('span', { class: 'cl-logo' + (c.logoBg === 'none' ? ' bare' : '') }, h('img', { src: c.logo, alt: name || '', decoding: 'async' })) : null,
    h('div', {}, h('p', { class: 'mono cl-eyebrow', text: w(W.welcome) }), h('h2', { text: name || '' })),
    h('button', { type: 'button', class: 'arrow-link cl-out', text: w(W.out), onclick: async () => { const t = token; forget(); SESSION.token = ''; await clientLogout(t); route(); } }));
  box.append(head);
  const items = r.items || [];
  if (!items.length) { box.append(h('p', { class: 'lede cl-none', text: w(W.none) })); return; }
  box.append(h('div', { class: 'cl-list' }, ...items.map(it => h('a', { class: 'card cl-item', href: '#for/' + it.slug },
    h('span', { class: 'mono cl-kind', text: w(W.kinds[it.kind] || W.kinds.other) }),
    h('b', { text: w(it.title) || it.slug }),
    it.date || it.updated_at ? h('small', { class: 'mono', text: fmtDate(it.date || String(it.updated_at).slice(0, 10)) }) : null,
    h('span', { class: 'arrow-link', text: w(W.open) + (LANG.cur === 'ar' ? ' ←' : ' →') })))));
}

/* The section: sign-in form, or the signed-in client's list. sec.next = where to go after signing in. */
function clientPortal(cfg, sec) {
  const token = clientToken();
  const box = h('div', { class: 'cl-box' });
  const el = h('section', { class: 'sec cl-portal' }, h('div', { class: 'wrap' },
    h('p', { class: 'mono cl-eyebrow', text: cfg.site.brand || '' }),
    h('h1', { text: w(sec.next ? W.signInTo : (token ? W.title : W.signIn)) }),
    !token ? h('p', { class: 'lede', text: w(W.intro) }) : null,
    box));
  if (token && !sec.next) void fillHome(box, token); else box.append(signInForm(sec.next || ''));
  return el;
}
function install() { if (!SECTIONS.clientPortal) SECTIONS.clientPortal = clientPortal; }

/** The site with one more page holding the portal (keeps the site's header, look and language switch). */
export function portalSite(cfg, pageId, next = '') {
  install();
  const page = { id: pageId, title: { en: 'Client sign-in', ar: 'دخول العملاء' }, nav: false, layout: 'cinematic', sections: [{ id: 'cl', type: 'clientPortal', next }] };
  return { ...cfg, pages: [page, ...(cfg.pages || []).filter(p => p.id !== pageId)] };
}

/** Route: client, or client/for/<code> (sign in, then open that presentation). */
export function renderClientPortal(hash) {
  const next = hash.startsWith('client/') ? hash.slice(7) : '';
  if (next && !/^for\/[a-z0-9-]+$/.test(next)) { location.hash = 'client'; return; }
  if (next && clientToken()) { location.hash = next; return; }
  const base = (Site.preview && Store.draft) || Store.live || normalize(null);
  renderSite(portalSite(base, hash, next), hash);
  robots(false);
  const t = $('#app h1'); if (t) document.title = t.textContent + ' · ' + (base.site.brand || '');
}
