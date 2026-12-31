/* ================= SHOP · SITE =================
   The Shop section (five layouts, filters by type, price range and words), the product pop-up (all photos and
   videos, the full description, price, minimum order, quantity) and the wish list (a floating button and a side panel).

   The wish list is kept in this browser (localStorage "dorma.wish") while the visitor chooses. A signed-in client
   (#client) also keeps it in the database, so it waits on any device and the studio can see it; anyone else sends it
   with a name and an email or phone. The database copies names and prices from the published products
   (0013_shop_wishlists.sql): the browser only sends product ids and quantities.
   Model: shop.js. Studio: shoppanel.js (products), wishpanel.js (wish lists). Styles: shop.css. */
import './shop.css';
import { gsap } from 'gsap';
import { $, $$, h, esc, richText, LANG, reduce, mediaBox, mediaItem, mediaNode, eyebrowEl, emphasize, renderProse, plain, ARROW_SVG, runAction } from './core';
import { Store, wishGet, wishSave, wishSend } from './store';
import { shopProducts, typesIn, bandsFor, bandLabel, filterProducts, priceShown, priceText, sectionShowsPrices, minQty, cleanQty, wishAdd, wishClean, productById, typeName, productJsonLd, productLink, photoBackdrop, productPictures, picksNote, MAX_QTY } from './shop';
import { withNote } from './asknote';
import { waIcon } from './waicon';
import { youtubeId, embedUrl, thumbUrl } from './video';
import { needsLogo, readySetup, logoHeld, logoState } from './logopreview';
import { paintLogo, logoBar, hasLogo } from './logopreviewsite';

/* site.js hands these over (it imports this file, so this file can't import it back). */
const S = { openModal: null, closeModal: null, Site: null };
export function shopHooks(o) { Object.assign(S, o); }
const preview = () => !!(S.Site && S.Site.preview);

/* ---------- visitor words (English and Arabic) ---------- */
const T = (en, ar) => ({ en, ar });
const W = {
  products: T('products', 'منتجات'), all: T('All', 'الكل'), type: T('Type', 'النوع'), price: T('Price', 'السعر'), anyPrice: T('Any price', 'أي سعر'), onRequest: T('Price on request', 'السعر عند الطلب'),
  search: T('Search products', 'ابحث في المنتجات'), none: T('No products match. Try another filter.', 'لا توجد منتجات مطابقة. جرّب خياراً آخر.'), clear: T('Clear filters', 'مسح الخيارات'),
  details: T('Details', 'التفاصيل'), service: T('See the service', 'تعرّف على الخدمة'), moreInfo: T('More information', 'مزيد من المعلومات'), add: T('Add to wish list', 'أضف إلى قائمة الرغبات'), added: T('Added', 'أُضيف'), update: T('Update quantity', 'تحديث الكمية'), inList: T('In your wish list', 'في قائمة رغباتك'),
  qty: T('Quantity', 'الكمية'), less: T('Less', 'أقل'), more: T('More', 'أكثر'), moq: T('Minimum order', 'الحد الأدنى للطلب'), code: T('Code', 'الرمز'),
  from: T('From', 'من'), upTo: T('Up to', 'حتى'), under: T('Under', 'أقل من'), soon: T('Products are on the way.', 'المنتجات قريباً.'),
  empty: T('Your wish list is empty. Add products from the shop.', 'قائمة رغباتك فارغة. أضف منتجات من المتجر.'), remove: T('Remove', 'إزالة'),
  note: T('Anything we should know? (optional)', 'هل هناك ما يجب أن نعرفه؟ (اختياري)'), name: T('Your name', 'الاسم'), email: T('Email', 'البريد الإلكتروني'), phone: T('Phone', 'الهاتف'), company: T('Company', 'الشركة'),
  send: T('Send wish list', 'إرسال القائمة'), sending: T('Sending…', 'جارٍ الإرسال…'), close: T('Close', 'إغلاق'), open: T('Open wish list', 'افتح قائمة الرغبات'),
  missingName: T('Please add your name.', 'يرجى إدخال الاسم.'),
  missing: T('Please add your name and an email or phone number.', 'يرجى إدخال الاسم وبريد إلكتروني أو رقم هاتف.'), badEmail: T('Please check the email address.', 'يرجى التحقق من البريد الإلكتروني.'),
  busy: T('Too many lists were sent just now. Please try again later.', 'أُرسلت قوائم كثيرة للتو. يرجى المحاولة لاحقاً.'), gone: T('These products are no longer available. Please choose again.', 'هذه المنتجات لم تعد متوفرة. يرجى الاختيار من جديد.'),
  closedCat: T('This catalogue is closed now. Please contact us.', 'هذا الكتالوج مغلق الآن. يرجى التواصل معنا.'),
  unreachable: T('Couldn\'t send. Check your connection and try again.', 'تعذّر الإرسال. تحقّق من الاتصال وحاول مرة أخرى.'),
  asClient: T('Sending as', 'الإرسال باسم'), signIn: T('Already a client? Sign in', 'عميل لدينا؟ سجّل الدخول'), signInOnly: T('Sign in to send your wish list.', 'سجّل الدخول لإرسال قائمة رغباتك.'),
  saved: T('Saved to your account', 'محفوظة في حسابك'), earlier: T('Your earlier lists', 'قوائمك السابقة'), lines: T('products', 'منتجات'),
  st: { new: T('Sent', 'أُرسلت'), seen: T('Seen by Dorma', 'اطّلعت عليها دورما'), quoted: T('Quoted', 'أُرسل عرض السعر'), closed: T('Closed', 'مغلقة') },
  sample: T('Sample (preview only)', 'نموذج (للمعاينة فقط)'), waiting: T('Waiting for its logo setup (preview only)', 'بانتظار إعداد الشعار (للمعاينة فقط)'), previewNote: T('Shop: no products yet. Add them in Pages and content → Products.', 'Shop: no products yet. Add them in Pages and content → Products.'),
  previewSend: T('Draft preview: products that are not published yet can\'t be sent.', 'Draft preview: products that are not published yet can\'t be sent.'),
  askList: T('Ask for a quote', 'اطلب عرض السعر'), askWa: T('Ask on WhatsApp', 'اسأل على واتساب'), pick: T('Add to your picks', 'أضف إلى اختياراتك'), unpick: T('Remove from your picks', 'أزل من اختياراتك'),
  photo: T('Photo', 'صورة'), video: T('Video', 'فيديو'), count: T('items in your wish list', 'منتجات في قائمة رغباتك')
};
const w = (v) => (v && typeof v === 'object' ? (LANG.cur === 'ar' ? v.ar || v.en : v.en || v.ar) : v) || '';
/** A wish list word the studio may rename (Pages and content → Products → Wish list, e.g. "Add to quote list"), else the built-in one. */
const wl = (cfg, key, def) => w(cfg && cfg.shop && cfg.shop.wish && cfg.shop.wish[key]) || w(def);
const tr = (s) => w({ 'Price on request': W.onRequest, From: W.from, 'Up to': W.upTo, Under: W.under }[s] || s);
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10A4.4 4.4 0 0 1 12 7.6a4.4 4.4 0 0 1 7.5 2.9c0 5.4-7.5 10-7.5 10z"/></svg>';
const X_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3 3 13"/></svg>';

/* ================= THE WISH LIST (this browser, plus the database for signed-in clients) ================= */
// one list per site: other sites share Dorma's address (…/site/<id>/), so their lists must not mix
const SITE_KEY = 'dorma.wish' + (Store.siteId ? ':' + Store.siteId : '');
let KEY = SITE_KEY;
/* A catalogue presentation (#for/<code>, kind "catalogue") keeps its own selection, apart from the site's wish list,
   and sends it with the presentation's code (wishlist_send checks the lines against the presentation's copy). */
const WL = { lines: [], note: '', sent: [], synced: false, timer: 0, listeners: new Set(), cfg: null, scope: '' };
function readLocal() { try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); return v && Array.isArray(v.lines) ? v : null; } catch { return null; } }
function writeLocal() { try { localStorage.setItem(KEY, JSON.stringify({ lines: WL.lines, note: WL.note, at: Date.now() })); } catch { /* blocked: this visit only */ } }
function loadLocal() { const v = readLocal(); WL.lines = v ? v.lines.filter((l) => l && typeof l.id === 'string').map((l) => ({ id: l.id, qty: +l.qty || 1 })) : []; WL.note = v ? String(v.note || '') : ''; }
/** Switches between the site's wish list ('') and a catalogue presentation's selection (its code). */
function useScope(slug) {
  slug = slug || ''; if (WL.scope === slug) return;
  WL.scope = slug; KEY = slug ? SITE_KEY + ':for:' + slug : SITE_KEY; WL.sent = []; WL.synced = !!slug; loadLocal();
}
const forCatalogue = (cfg) => !!(cfg && cfg.__proposal && cfg.__proposal.catalogue);
/** The client sign-in kept by clientsite.js, or null. */
function client() {
  try { const s = JSON.parse(localStorage.getItem('dorma.client') || 'null');
    if (!s || !/^[0-9a-f]{64}$/.test(String(s.token || '')) || (s.expires_at && Date.parse(s.expires_at) < Date.now())) return null; return s; } catch { return null; }
}
loadLocal();
const changed = () => { writeLocal(); WL.listeners.forEach((f) => { try { f(); } catch { /* a closed drawer */ } }); };
function syncSoon() {
  const c = client(); if (!c || preview() || WL.scope) return;
  clearTimeout(WL.timer); WL.timer = setTimeout(() => { void wishSave(c.token, WL.lines, WL.note); }, 900);
}
/** First time a page with a shop opens for a signed-in client: their saved list joins this browser's one. */
async function pullOnce(cfg) {
  if (WL.synced || WL.scope) return; WL.synced = true;
  const c = client(); if (!c) return;
  const r = await wishGet(c.token); if (!r || !r.ok) return;
  let lines = WL.lines;
  (r.items || []).forEach((it) => { if (!lines.some((l) => l.id === it.id)) lines = [...lines, { id: it.id, qty: +it.qty || 1 }]; });
  WL.lines = wishClean(cfg, lines, { preview: preview() }); if (!WL.note && r.note) WL.note = r.note;
  WL.sent = Array.isArray(r.sent) ? r.sent : [];
  changed(); if (lines.length !== (r.items || []).length) syncSoon();
}
export function wishSet(p, qty, { replace = false } = {}) { WL.lines = wishAdd(WL.lines, p, qty, { replace }); changed(); syncSoon(); }
function wishRemove(id) { WL.lines = WL.lines.filter((l) => l.id !== id); changed(); syncSoon(); }
const lineOf = (id) => WL.lines.find((l) => l.id === id) || null;

/* ---------- a quantity box that never goes under the minimum order ---------- */
function qtyBox(p, val, onChange) {
  const min = minQty(p);
  const i = h('input', { type: 'number', inputmode: 'numeric', min: String(min), max: String(MAX_QTY), step: '1', value: String(cleanQty(p, val)), 'aria-label': w(W.qty) + (min > 1 ? ' (' + w(W.moq) + ' ' + min + ')' : '') });
  const set = (v) => { i.value = String(cleanQty(p, v)); onChange && onChange(+i.value); };
  const step = Math.max(1, min >= 100 ? Math.round(min / 10) : 1);
  const minus = h('button', { type: 'button', class: 'sh-step', 'aria-label': w(W.less), text: '−', onclick: () => set((+i.value || min) - step) });
  const plus = h('button', { type: 'button', class: 'sh-step', 'aria-label': w(W.more), text: '+', onclick: () => set((+i.value || min) + step) });
  i.addEventListener('change', () => set(i.value));
  const box = h('span', { class: 'sh-qty' }, minus, i, plus); box._input = i; return box;
}
/** Quantity and "Add to wish list" for one product (cards and the pop-up). */
function addRow(cfg, p, { big = false } = {}) {
  const ln = lineOf(p.id), q = qtyBox(p, ln ? ln.qty : minQty(p));
  const btn = h('button', { type: 'button', class: (big ? 'more' : 'sh-add') + ' sh-add-btn', html: HEART + '<span>' + esc(ln ? w(W.update) : wl(cfg, 'addLabel', W.add)) + '</span>' });
  const row = h('div', { class: 'sh-addrow' + (big ? ' big' : '') + (ln ? ' in' : '') }, q, btn);
  btn.addEventListener('click', (e) => { e.stopPropagation(); wishSet(p, +q._input.value, { replace: true }); row.classList.add('in');
    btn.innerHTML = HEART + '<span>' + esc(w(W.added)) + '</span>'; bump(); setTimeout(() => { if (btn.isConnected) btn.innerHTML = HEART + '<span>' + esc(w(W.update)) + '</span>'; }, 1600); });
  q.addEventListener('click', (e) => e.stopPropagation());
  // follow the list: removed in the side panel or sent → back to "Add"
  const follow = () => { if (!row.isConnected) { WL.listeners.delete(follow); return; } const l = lineOf(p.id); row.classList.toggle('in', !!l);
    if (!l && !btn.textContent.includes(w(W.added))) btn.innerHTML = HEART + '<span>' + esc(wl(cfg, 'addLabel', W.add)) + '</span>'; else if (l) q._input.value = String(l.qty); };
  setTimeout(() => WL.listeners.add(follow), 0);
  return row;
}

/** Puts the shop's photo backdrop (Pages and content → Products → Photo backdrop) on a section, a pop-up or the wish list. */
function withBackdrop(cfg, el) {
  const b = photoBackdrop(cfg); if (!b || !el) return el;
  el.classList.add('sh-bd'); if (b.whole) el.classList.add('sh-bd-whole');
  el.style.setProperty('--sh-bd', b.color); el.style.setProperty('--sh-bd-pad', b.pad + '%');
  return el;
}

/* ================= THE SHOP SECTION ================= */
const RATIOS = { '1/1': 1, '4/3': 4 / 3, '3/4': 3 / 4, '16/9': 16 / 9 };
const LAYOUTS = new Set(['grid', 'list', 'cards', 'compact', 'strip']);
function picture(cfg, p, ratio, res = 700) {
  const id = productPictures(cfg, p, 1).find((m) => mediaItem(cfg, m)) || '';
  const box = id ? mediaBox(cfg, id, { ratio, res, cls: 'sh-pic' }) : h('div', { class: 'ph sh-pic sh-nopic' }, h('span', { html: HEART }));
  withLogo(cfg, p, id, $('img', box));
  box.style.aspectRatio = String(ratio); return box;
}
/** The visitor's logo (or ours, as the example) on a product photo whose logo is set up (logopreview.js). */
function withLogo(cfg, p, mediaId, img, size = 800) { if (img && needsLogo(cfg, p) && readySetup(cfg, mediaId)) paintLogo(img, cfg, mediaId, size); }
export function shopSection(cfg, sec) {
  if (cfg.__proposal) useScope(forCatalogue(cfg) ? cfg.__proposal.slug : '');
  const list = shopProducts(cfg, sec, { preview: preview() });
  const s = withBackdrop(cfg, h('section', { class: 'sec shop-sec' })), wrap = h('div', { class: 'wrap' }); s.append(wrap);
  const head = h('div', { class: 'sh-head', 'data-rv': '' }), eb = eyebrowEl('', sec.eyebrow); if (eb) head.append(eb);
  if (sec.title) head.append(h('h2', { class: 'h2', text: sec.title }));
  if (sec.text) head.append(richText('p', { class: 'lede' }, sec.text, { emph: true }));
  if (head.children.length) wrap.append(head);
  if (list.some((p) => logoState(cfg, p) === 'ready')) wrap.append(logoBar(cfg));
  if (!list.length) {
    if (!preview()) { s.hidden = true; return s; }
    wrap.append(h('p', { class: 'sh-empty mono', text: w(W.previewNote) })); return s;
  }
  const layout = LAYOUTS.has(sec.layout) ? sec.layout : 'grid', cur = String((cfg.shop && cfg.shop.currency) || '').trim();
  const ratio = RATIOS[sec.ratio] || 1, cols = Math.max(2, Math.min(5, +sec.cols || 3));
  const where = layout === 'strip' ? 'none' : ['top', 'side', 'none'].includes(sec.filters) ? sec.filters : 'top';
  const F = { type: '', band: '', q: '' };
  const types = typesIn(cfg, list), prices = sectionShowsPrices(cfg, sec, list), bands = prices ? bandsFor(cfg, list.filter((p) => priceShown(cfg, sec, p))) : [];
  const count = h('p', { class: 'sh-count mono', role: 'status', 'aria-live': 'polite' });
  const body = h('div', { class: 'sh-body f-' + where });
  const grid = h('div', { class: 'sh-list l-' + layout + (sec.showText === false ? ' no-text' : '') + (sec.wish !== false && sec.wishLook === 'heart' ? ' has-hearts' : '') }); grid.style.setProperty('--cols', String(cols));
  const noneMsg = h('div', { class: 'sh-none', hidden: true }, h('p', { text: w(W.none) }), h('button', { type: 'button', class: 'arrow-link', html: esc(w(W.clear)) + ARROW_SVG, onclick: () => clearAll() }));
  /* filters */
  let bar = null, chipsType = null, selBand = null, q = null;
  if (where !== 'none' && (types.length > 1 || bands.length || sec.search !== false)) {
    bar = h('div', { class: 'sh-filters', role: 'search', 'data-rv': '' });
    if (sec.search !== false) { q = h('input', { type: 'search', class: 'sh-search', placeholder: w(W.search), 'aria-label': w(W.search) }); q.addEventListener('input', () => { F.q = q.value; apply(); }); bar.append(q); }
    if (types.length > 1) {
      chipsType = h('div', { class: 'sh-chips', role: 'group', 'aria-label': w(W.type) });
      const chip = (id, label) => { const b = h('button', { type: 'button', class: 'sh-chip' + (F.type === id ? ' on' : ''), 'aria-pressed': String(F.type === id), text: label,
        onclick: () => { F.type = id; $$('.sh-chip', chipsType).forEach((x) => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); }); apply(); } }); return b; };
      chipsType.append(chip('', w(W.all)), ...types.map((t) => chip(t.id, plain(t.label))));
      bar.append(h('div', { class: 'sh-fgroup' }, h('span', { class: 'sh-flabel mono', text: w(W.type) }), chipsType));
    }
    if (bands.length) {
      selBand = h('select', { class: 'sh-band', 'aria-label': w(W.price) }, h('option', { value: '', text: w(W.anyPrice) }),
        ...bands.map((b) => h('option', { value: b.id, text: bandLabel(b, cur, tr) })),
        list.some((p) => !priceShown(cfg, sec, p) || !p.priceFrom && !p.priceTo) ? h('option', { value: 'none', text: w(W.onRequest) }) : null);
      selBand.addEventListener('change', () => { F.band = selBand.value; apply(); });
      bar.append(h('div', { class: 'sh-fgroup' }, h('span', { class: 'sh-flabel mono', text: w(W.price) }), selBand));
    }
    bar.append(count); body.append(bar);
  } else if (list.length > 3 && layout !== 'strip') wrap.append(count);
  /* products */
  const cards = list.map((p) => { const c = productCard(cfg, sec, p, { layout, ratio, cur }); c._p = p; grid.append(c); return c; });
  body.append(h('div', { class: 'sh-main' }, grid, noneMsg)); wrap.append(body);
  const setCount = (n) => { count.innerHTML = '<b>' + n + '</b> ' + esc(w(W.products)); };
  setCount(list.length);
  function clearAll() { F.type = ''; F.band = ''; F.q = ''; if (q) q.value = ''; if (selBand) selBand.value = '';
    if (chipsType) $$('.sh-chip', chipsType).forEach((b, i) => { b.classList.toggle('on', !i); b.setAttribute('aria-pressed', String(!i)); }); apply(); }
  function apply() {
    // a product without a shown price counts as "on request" for the price filter
    const view = list.map((p) => (priceShown(cfg, sec, p) ? p : { ...p, priceFrom: '', priceTo: '' }));
    const keep = new Set(filterProducts(cfg, view, F, bands).map((p) => p.id)), show = cards.filter((c) => keep.has(c._p.id));
    setCount(show.length); noneMsg.hidden = !!show.length;
    if (reduce) { cards.forEach((c) => (c.hidden = !keep.has(c._p.id))); return; }
    gsap.to(cards, { autoAlpha: 0, y: 8, duration: 0.18, ease: 'power2.in', onComplete() { cards.forEach((c) => (c.hidden = !keep.has(c._p.id)));
      gsap.fromTo(show, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power3.out', stagger: 0.035, clearProps: 'transform' }); } });
  }
  void pullOnce(cfg);
  return s;
}

/** The heart on a product's picture: one tap adds it, another takes it out. */
function heartButton(cfg, p) {
  const b = h('button', { type: 'button', class: 'sh-heart', html: HEART });
  const draw = () => { const on = !!lineOf(p.id); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', w(on ? W.unpick : W.pick) + ': ' + plain(p.title)); };
  const follow = () => { if (!b.isConnected) { WL.listeners.delete(follow); return; } draw(); };
  b.addEventListener('click', (e) => { e.stopPropagation(); if (lineOf(p.id)) wishRemove(p.id); else { wishSet(p, minQty(p)); bump(); if (!reduce) gsap.fromTo(b, { scale: 0.7 }, { scale: 1, duration: 0.5, ease: 'back.out(3)', clearProps: 'transform' }); } });
  draw(); setTimeout(() => WL.listeners.add(follow), 0); return b;
}
/** "Your picks": the products this visitor chose, right on the page, then the buttons to ask about them. */
export function picksSection(cfg, sec) {
  if (cfg.__proposal || !wishOn(cfg)) { const s = h('section', { class: 'sec pk-sec' }); s.hidden = true; return s; }
  const s = withBackdrop(cfg, h('section', { class: 'sec pk-sec' })), box = h('div', { class: 'pk' }), head = h('div', { class: 'pk-head' }), list = h('ul', { class: 'pk-list' }), ask = h('div', { class: 'pk-ask' });
  s.append(h('div', { class: 'wrap' }, box)); box.append(head, list, ask);
  let was = null;
  const draw = () => {
    const lines = wishClean(cfg, WL.lines, { preview: preview() }), any = !!lines.length, title = w(any ? sec.title : sec.emptyTitle || sec.title), text = any ? sec.text : sec.emptyText;
    if (was !== any) { was = any; s.classList.toggle('pk-none', !any); head.textContent = '';
      const eb = eyebrowEl('', sec.eyebrow); if (eb) head.append(eb);
      if (title) head.append(h('h2', { class: 'h2', text: title })); if (plain(text)) head.append(richText('p', { class: 'lede' }, text)); }
    list.textContent = ''; ask.textContent = '';
    lines.forEach((l) => { const p = productById(cfg, l.id); if (!p) return;
      const pic = picture(cfg, p, 1, 320); pic.classList.add('sh-go'); pic.addEventListener('click', () => openProduct(cfg, p.id));
      list.append(h('li', {}, pic, h('b', { class: 'pk-name', text: plain(p.title) }), qtyBox(p, l.qty, (n) => wishSet(p, n, { replace: true })),
        h('button', { type: 'button', class: 'pk-x', 'aria-label': w(W.unpick) + ': ' + plain(p.title), html: X_SVG, onclick: () => wishRemove(p.id) }))); });
    if (!any) return;
    if (sec.showSend !== false) ask.append(h('button', { type: 'button', class: 'more', html: '<span>' + esc(w(sec.sendLabel) || wl(cfg, 'sendLabel', W.askList)) + '</span>' + ARROW_SVG, onclick: () => openDrawer(cfg) }));
    if (sec.showWhatsapp !== false) { const wa = { type: 'whatsapp', target: '', message: w(sec.waMessage) };
      ask.append(h('button', { type: 'button', class: 'more pk-wa', html: waIcon(cfg, wa) + '<span>' + esc(w(sec.waLabel) || w(W.askWa)) + '</span>', onclick: () => runAction(cfg, withNote(wa, picksNote(cfg, lines, (p) => plain(p.title)))) })); }
  };
  const follow = () => { if (!s.isConnected) { WL.listeners.delete(follow); return; } if (!list.contains(document.activeElement) || lineCount() !== list.children.length) draw(); };
  const lineCount = () => wishClean(cfg, WL.lines, { preview: preview() }).length;
  draw(); setTimeout(() => WL.listeners.add(follow), 0); void pullOnce(cfg);
  return s;
}

function productCard(cfg, sec, p, { layout, ratio, cur }) {
  const open = () => openProduct(cfg, p.id, sec);
  const tn = sec.showType !== false ? plain(typeName(cfg, p.type)) : '';
  const price = priceShown(cfg, sec, p) ? priceText(p, cur, tr) : w(W.onRequest);
  const moq = sec.showMoq !== false && minQty(p) > 1 ? h('span', { class: 'sh-moq mono', text: w(W.moq) + ': ' + minQty(p).toLocaleString('en-US') + (plain(p.unit) ? ' ' + plain(p.unit) : '') }) : null;
  const title = h('h3', { class: 'h3 sh-title' }, h('button', { type: 'button', class: 'sh-open', text: plain(p.title), onclick: open }));
  const meta = tn ? h('p', { class: 'sh-type mono', text: tn }) : null;
  const text = sec.showText !== false && plain(p.text) ? h('p', { class: 'sh-text', text: plain(p.text) }) : null;
  const priceEl = sec.prices === 'none' ? null : h('p', { class: 'sh-price' }, price);
  const hearts = sec.wish !== false && wishOn(cfg) && sec.wishLook === 'heart' && layout !== 'compact';
  const sample = p.sample ? h('span', { class: 'sh-sample mono', text: w(W.sample) }) : preview() && !cfg.__proposal && logoHeld(cfg, p) ? h('span', { class: 'sh-sample mono', text: w(W.waiting) }) : null;
  const add = sec.wish !== false && wishOn(cfg) ? addRow(cfg, p) : h('button', { type: 'button', class: 'arrow-link', html: esc(w(W.details)) + ARROW_SVG, onclick: open });
  if (layout === 'compact') {
    const thumb = picture(cfg, p, 1, 160); thumb.addEventListener('click', open); thumb.classList.add('sh-go');
    return h('article', { class: 'sh-row', 'data-rv': '' }, thumb, h('div', { class: 'sh-info' }, title, meta, sample), h('div', { class: 'sh-rmeta' }, priceEl, moq), add);
  }
  const pic = picture(cfg, p, layout === 'list' ? Math.max(1, ratio) : ratio, layout === 'cards' ? 1100 : 700); pic.classList.add('sh-go'); pic.addEventListener('click', open);
  if (sample) pic.append(sample);
  return h('article', { class: 'sh-card' + (hearts ? ' has-heart' : ''), 'data-rv': '' }, pic, hearts ? heartButton(cfg, p) : null, h('div', { class: 'sh-info' }, meta, title, text, priceEl || moq ? h('div', { class: 'sh-meta' }, priceEl, moq) : null, hearts ? null : add));
}
const wishOn = (cfg) => !cfg.shop || !cfg.shop.wish || cfg.shop.wish.on !== false;

/* ================= THE PRODUCT POP-UP ================= */
/** Opens a product in the site's own pop-up (Type 5 modal look, logo and animations). */
export function openProduct(cfg, id, sec = {}) {
  const p = productById(cfg, id); if (!p || !S.openModal) return;
  const mid = '_product/' + id;
  const md = { id: mid, name: plain(p.title), type: 5, kicker: plain(typeName(cfg, p.type)), title: plain(p.title), text: '', sections: [{ id: '_pd', type: 'productDetail', product: id, prices: sec.prices || '', wish: sec.wish !== false, showMoq: sec.showMoq !== false }] };
  S.openModal({ ...cfg, modals: [...(cfg.modals || []).filter((m) => m.id !== mid), md] }, mid);
}
/** Inside the pop-up: a big viewer with every photo and video, thumbnails, then the details. */
export function productDetail(cfg, sec) {
  const p = productById(cfg, sec.product); if (!p) return null;
  const cur = String((cfg.shop && cfg.shop.currency) || '').trim();
  const media = [...productPictures(cfg, p).filter((m) => mediaItem(cfg, m)).map((m) => ({ kind: 'lib', id: m })), ...(p.videos || []).map((u) => ({ kind: 'yt', id: youtubeId(u) })).filter((x) => x.id)];
  const stage = h('div', { class: 'pd-stage ph' }); stage.style.aspectRatio = '4/3';
  const show = (k) => {
    const it = media[k]; stage.textContent = ''; $$('.pd-thumb', thumbs).forEach((t, i) => t.setAttribute('aria-current', String(i === k)));
    if (!it) { stage.append(h('span', { class: 'sh-nopic', html: HEART })); return; }
    if (it.kind === 'lib') { const n = mediaNode(cfg, it.id, { w: 1400, hh: 1050 }); if (n) { stage.append(n); withLogo(cfg, p, it.id, n.tagName === 'IMG' ? n : null, 1400); if (n.tagName === 'VIDEO') { n.controls = true; n.muted = true; } } }
    else {
      const cover = h('img', { src: thumbUrl(it.id, 'hq'), alt: '', loading: 'lazy' });
      const play = h('button', { type: 'button', class: 'pd-play', 'aria-label': w(W.video), html: '<svg viewBox="0 0 16 16"><path d="M4 2.5v11l9-5.5z"/></svg>' });
      play.addEventListener('click', () => { stage.textContent = ''; stage.append(h('iframe', { src: embedUrl(it.id, { autoplay: true, lang: LANG.cur }), title: plain(p.title), allow: 'autoplay; fullscreen; picture-in-picture', allowfullscreen: true, referrerpolicy: 'strict-origin-when-cross-origin' })); });
      stage.append(cover, play);
    }
    if (!reduce) gsap.fromTo(stage.firstElementChild, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 });
  };
  const thumbs = h('div', { class: 'pd-thumbs', role: 'group', 'aria-label': plain(p.title) });
  if (media.length > 1) media.forEach((it, k) => {
    const label = w(it.kind === 'yt' || (mediaItem(cfg, it.id) || {}).kind === 'video' ? W.video : W.photo) + ' ' + (k + 1);
    const inner = it.kind === 'lib' ? mediaNode(cfg, it.id, { w: 200, hh: 150, thumb: true }) : h('img', { src: thumbUrl(it.id, 'hq'), alt: '', loading: 'lazy' });
    if (it.kind === 'lib' && inner && inner.tagName === 'IMG') withLogo(cfg, p, it.id, inner);
    if (inner && inner.tagName === 'VIDEO') { inner.autoplay = false; inner.removeAttribute('autoplay'); inner.pause && inner.pause(); }
    const b = h('button', { type: 'button', class: 'pd-thumb' + (it.kind === 'yt' || (inner && inner.tagName === 'VIDEO') ? ' vid' : ''), 'aria-label': label, onclick: () => show(k) }, inner);
    thumbs.append(b);
  });
  show(0);
  const shown = priceShown(cfg, sec, p);
  const info = h('div', { class: 'pd-info' });
  if (p.sample) info.append(h('span', { class: 'sh-sample mono', text: w(W.sample) }));
  if (plain(p.text)) info.append(h('p', { class: 'lede pd-lede', text: plain(p.text) }));
  const facts = h('dl', { class: 'pd-facts' });
  const fact = (k, v) => { if (v) facts.append(h('div', {}, h('dt', { class: 'mono', text: k }), h('dd', { text: v }))); };
  if (sec.prices !== 'none') fact(w(W.price), shown ? priceText(p, cur, tr) : w(W.onRequest));
  if (sec.showMoq !== false && minQty(p) > 1) fact(w(W.moq), minQty(p).toLocaleString('en-US') + (plain(p.unit) ? ' ' + plain(p.unit) : ''));
  fact(w(W.type), plain(typeName(cfg, p.type)));
  fact(w(W.code), plain(p.sku));
  info.append(facts);
  if (logoState(cfg, p) === 'ready') info.append(logoBar(cfg, { compact: true }));
  if (sec.wish !== false && wishOn(cfg)) {
    info.append(addRow(cfg, p, { big: true }), h('button', { type: 'button', class: 'arrow-link pd-openwish', html: esc(wl(cfg, 'openLabel', W.open)) + ARROW_SVG, onclick: () => { S.closeModal && S.closeModal(); setTimeout(() => openDrawer(cfg), reduce ? 0 : 450); } }));
  }
  // a product made from a service: a button to its page (inside a presentation, it opens on the full website)
  if (p.page && (cfg.__proposal || (cfg.pages || []).some((x) => x && x.id === p.page))) info.append(h('button', { type: 'button', class: 'arrow-link pd-service', html: esc(w(W.service)) + ARROW_SVG,
    onclick: () => { const go = () => runAction(cfg, { type: 'page', target: p.page }); if (cfg.__proposal) go(); else { S.closeModal && S.closeModal(); setTimeout(go, reduce ? 0 : 450); } } }));
  const link = productLink(p);
  if (link) info.append(h('a', { class: 'arrow-link pd-more', href: link, target: '_blank', rel: 'noopener', html: esc(w(p.linkLabel) || w(W.moreInfo)) + ARROW_SVG }));
  if (plain(p.body)) info.append(renderProse(cfg, plain(p.body)));
  return withBackdrop(cfg, h('section', { class: 'sec pd-sec' }, h('div', { class: 'wrap pd' }, h('div', { class: 'pd-media' }, stage, thumbs), info)));
}

/* ================= FLOATING BUTTON AND SIDE PANEL ================= */
const D = { btn: null, panel: null, cfg: null };
/** After each page draw (site.js): shows the wish list button when this page has a shop, or the list has products. */
export function wishMount(cfg, page) {
  D.cfg = cfg;
  const hasShop = !!(page && (page.sections || []).some((s) => s && (s.type === 'picks' || (s.type === 'shop' && s.wish !== false)) && !s.hidden));
  if (!wishOn(cfg) || (cfg.__proposal && !forCatalogue(cfg))) { if (D.btn) D.btn.hidden = true; return; }
  useScope(forCatalogue(cfg) ? cfg.__proposal.slug : '');
  WL.lines = wishClean(cfg, WL.lines, { preview: preview() });
  if (!D.btn) {
    D.btn = h('button', { type: 'button', class: 'wish-fab', 'aria-haspopup': 'dialog', onclick: () => openDrawer(D.cfg) }, h('span', { class: 'wf-ic', html: HEART }), h('span', { class: 'wf-label' }), h('b', { class: 'wf-n' }));
    document.body.append(D.btn);
    WL.listeners.add(drawFab);
  }
  D.btn._shop = hasShop; drawFab();
  if (hasShop || WL.lines.length) void pullOnce(cfg);
}
function drawFab() {
  if (!D.btn) return; const n = WL.lines.length;
  D.btn.hidden = !(D.btn._shop || n);
  $('.wf-label', D.btn).textContent = w((D.cfg && D.cfg.shop && D.cfg.shop.wish && D.cfg.shop.wish.title) || W.open);
  $('.wf-n', D.btn).textContent = String(n); D.btn.classList.toggle('has', n > 0);
  D.btn.setAttribute('aria-label', w((D.cfg && D.cfg.shop && D.cfg.shop.wish && D.cfg.shop.wish.title) || W.open) + ': ' + n + ' ' + w(W.count));
}
function bump() { if (!D.btn || reduce) return; gsap.fromTo(D.btn, { scale: 1 }, { scale: 1.12, duration: 0.18, yoyo: true, repeat: 1, ease: 'power2.out' }); }

export function openDrawer(cfg) {
  cfg = cfg || D.cfg; if (!cfg) return;
  closeDrawer(true);
  const wish = (cfg.shop && cfg.shop.wish) || {}, cur = String((cfg.shop && cfg.shop.currency) || '').trim();
  const opener = document.activeElement;
  const scrim = h('div', { class: 'wish-scrim', onclick: () => closeDrawer() });
  const panel = h('aside', { class: 'wish-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': w(wish.title || W.open) });
  const shell = h('div', { class: 'wish-root' }, scrim, panel); document.body.append(shell); D.panel = shell;
  const t0 = Date.now();
  const draw = () => {
    panel.textContent = '';
    panel.append(h('header', { class: 'wp-head' }, h('h2', { class: 'h3', html: HEART + '<span>' + esc(w(wish.title || W.open)) + '</span>' }),
      h('button', { type: 'button', class: 'm-close', 'aria-label': w(W.close), html: X_SVG, onclick: () => closeDrawer() })));
    const body = h('div', { class: 'wp-body' }); panel.append(body);
    const lines = WL.lines.map((l) => ({ l, p: productById(cfg, l.id) })).filter((x) => x.p);
    if (!lines.length) body.append(h('p', { class: 'wp-empty', text: wl(cfg, 'emptyText', W.empty) }));
    else {
      if (plain(wish.intro)) body.append(h('p', { class: 'wp-intro', text: plain(wish.intro) }));
      const ul = withBackdrop(cfg, h('ul', { class: 'wp-lines' }));
      lines.forEach(({ l, p }) => {
        const shownPrice = priceShown(cfg, {}, p) ? priceText(p, cur, tr) : '';
        ul.append(h('li', {}, picture(cfg, p, 1, 160),
          h('div', { class: 'wp-it' }, h('button', { type: 'button', class: 'sh-open', text: plain(p.title), onclick: () => { closeDrawer(true); openProduct(cfg, p.id); } }),
            h('span', { class: 'mono', text: [plain(typeName(cfg, p.type)), minQty(p) > 1 ? w(W.moq) + ' ' + minQty(p).toLocaleString('en-US') : '', shownPrice].filter(Boolean).join(' · ') }),
            qtyBox(p, l.qty, (v) => { wishSet(p, v, { replace: true }); })),
          h('button', { type: 'button', class: 'wp-rm', 'aria-label': w(W.remove) + ': ' + plain(p.title), html: X_SVG, onclick: () => { wishRemove(p.id); draw(); } })));
      });
      body.append(ul);
      body.append(sendForm(cfg, wish, t0, draw));
    }
    if (WL.sent.length) body.append(h('div', { class: 'wp-earlier' }, h('p', { class: 'mono', text: w(W.earlier) }),
      h('ul', {}, ...WL.sent.slice(0, 5).map((x) => h('li', {}, h('span', { text: new Date(x.sent_at).toLocaleDateString(LANG.cur === 'ar' ? 'ar-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) + ' · ' + x.lines + ' ' + w(W.lines) }),
        h('b', { class: 'st-' + x.status, text: w(W.st[x.status] || W.st.new) }))))));
  };
  draw();
  if (!reduce) { gsap.fromTo(scrim, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 }); gsap.fromTo(panel, { xPercent: LANG.cur === 'ar' ? -100 : 100 }, { xPercent: 0, duration: 0.5, ease: 'power3.out' }); }
  const key = (e) => { if (e.key === 'Escape') closeDrawer(); };
  addEventListener('keydown', key); shell._off = () => { removeEventListener('keydown', key); if (opener && opener.focus) opener.focus({ preventScroll: true }); };
  setTimeout(() => { const c = $('.m-close', panel); c && c.focus({ preventScroll: true }); }, 60);
}
export function closeDrawer(instant) {
  const sh = D.panel; if (!sh) return; D.panel = null;
  const done = () => { sh._off && sh._off(); sh.remove(); };
  if (instant || reduce) { done(); return; }
  gsap.to($('.wish-scrim', sh), { autoAlpha: 0, duration: 0.25 });
  gsap.to($('.wish-panel', sh), { xPercent: LANG.cur === 'ar' ? -100 : 100, duration: 0.35, ease: 'power2.in', onComplete: done });
}

/** The visitor tried their own logo on something in the list: the team should ask for the file (it was never sent). */
function logoNote(cfg, note) {
  if (!hasLogo() || !WL.lines.some((l) => logoState(cfg, productById(cfg, l.id)) === 'ready')) return note;
  const add = '[Saw their own logo on the products. Ask for the logo file.]';
  return (note ? note.slice(0, 1990 - add.length) + '\n' : '') + add;
}
function sendForm(cfg, wish, t0, redraw) {
  const cat = forCatalogue(cfg) ? cfg.__proposal : null; // a catalogue presentation: the client is known, a name is enough
  const c = client(), guestsOk = cat ? cat.catalogue.guests !== false : wish.guests !== false;
  const form = h('form', { class: 'wp-form', novalidate: true });
  const note = h('textarea', { name: 'note', rows: '3', maxlength: '2000', placeholder: w(W.note), 'aria-label': w(W.note) }); note.value = WL.note;
  note.addEventListener('input', () => { WL.note = note.value; writeLocal(); syncSoon(); });
  form.append(note);
  const field = (k, label, type = 'text', ac = '') => h('label', { class: 'wp-f' }, h('span', { class: 'mono', text: label + (k === 'name' ? ' *' : '') }), h('input', { name: k, type, maxlength: k === 'phone' ? '60' : '200', autocomplete: ac || null }));
  if (c) form.append(h('p', { class: 'wp-as mono', text: w(W.asClient) + ': ' + (LANG.cur === 'ar' && c.name_ar ? c.name_ar : c.name || '') }));
  else if (guestsOk) form.append(h('div', { class: 'wp-fields' }, field('name', w(W.name), 'text', 'name'), field('email', w(W.email), 'email', 'email'), field('phone', w(W.phone), 'tel', 'tel'), cat ? null : field('company', w(W.company), 'text', 'organization')),
    h('label', { class: 'qf-trap', 'aria-hidden': 'true' }, 'Website', h('input', { name: 'website', type: 'text', tabindex: '-1', autocomplete: 'off' })));
  if (!c && !cat) form.append(h('a', { class: 'arrow-link wp-signin', href: '#client', html: esc(w(guestsOk ? W.signIn : W.signInOnly)) + ARROW_SVG, onclick: () => closeDrawer(true) }));
  const status = h('p', { class: 'wp-status', role: 'status', 'aria-live': 'polite' });
  const send = h('button', { type: 'submit', class: 'more wp-send', html: esc(wl(cfg, 'sendLabel', W.send)) + ARROW_SVG });
  if (c || guestsOk) form.append(h('div', { class: 'wp-go' }, send, status));
  if (preview()) form.append(h('p', { class: 'wp-hint mono', text: w(W.previewSend) }));
  const v = (k) => ((form.elements[k] && form.elements[k].value) || '').trim();
  let busy = false;
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); if (busy) return;
    if (!c) {
      if (!v('name') || (!cat && !v('email') && !v('phone'))) { status.textContent = w(cat ? W.missingName : W.missing); return; }
      if (v('email') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v('email'))) { status.textContent = w(W.badEmail); return; }
    }
    busy = true; send.disabled = true; status.textContent = w(W.sending);
    const lines = WL.lines.map((l) => ({ id: l.id, qty: l.qty }));
    const r = await wishSend({ token: c ? c.token : '', items: lines, name: v('name'), email: v('email'), phone: v('phone'), company: v('company'), note: logoNote(cfg, v('note')),
      lang: cfg.__lang || LANG.cur, page: location.hash.slice(1), website: v('website'), elapsed: Date.now() - t0, ...(cat ? { for: cat.slug } : {}) },
    WL.lines.map((l) => { const p = productById(cfg, l.id) || {}; return { id: l.id, qty: l.qty, title: p.title, type: p.type, moq: minQty(p), unit: p.unit, priceFrom: p.priceFrom, priceTo: p.priceTo }; }));
    busy = false; send.disabled = false;
    if (r && r.ok) {
      if (c) WL.sent = [{ id: '', sent_at: new Date().toISOString(), status: 'new', lines: lines.length }, ...WL.sent];
      WL.lines = []; WL.note = ''; changed();
      redraw(); const b = $('.wp-body', D.panel || document); if (b) b.prepend(h('p', { class: 'wp-thanks', role: 'status', text: w(wish.thanks) || w(W.st.new) }));
      return;
    }
    const code = r && r.code;
    status.textContent = w(code === 'missing' ? W.missing : code === 'email' ? W.badEmail : code === 'busy' ? W.busy : code === 'empty' ? (preview() ? W.previewSend : W.gone) : code === 'off' ? W.closedCat : W.unreachable);
  });
  return form;
}

/* ================= SEARCH ENGINES ================= */
/** Products on this page as schema.org data (an ItemList of Products), in the page head. The static pages keep it. */
export function shopData(cfg, page, imgUrl) {
  let el = document.getElementById('shop-ld');
  const ld = productJsonLd(cfg, (page && page.sections) || [], { img: imgUrl, preview: preview() });
  if (!ld) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('script'); el.type = 'application/ld+json'; el.id = 'shop-ld'; document.head.append(el); }
  el.textContent = JSON.stringify(ld).replace(/</g, '\\u003c');
}
export const SHOP_SECTIONS = { shop: shopSection, picks: picksSection, productDetail };
