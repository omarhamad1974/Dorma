/* ================= PRICE REQUEST · THE TEAM MEMBER'S PAGE (#rfq, #rfq/<id>) =================
   A page of its own: no site menu, no other pages. The team member signs in with their team email and
   password, sees the request (client, logo, date, brief, items, pictures, files) and fills in a price and a
   production time per item, an overall time, a note, and their own pictures or files.
   #rfq lists every request sent to them. The database lets them open only their own requests (0015_rfq.sql). */
import './clientsite.css';
import './rfq.css';
import { $, h, LANG, setLang, setDocLang, applyTheme, brandLogoUrl, fmtDate } from './core';
import { Store, normalize, route, signIn, signOut, signedInEmail, rfqOpen, rfqMine, rfqSaveAnswer, rfqUpload, rfqRemoveFile, rfqFileLinks } from './store';
import { loginName } from './roles';
import { robots } from './proposalsite';
import { rfqData, rfqAnswer, rfqNumber, lineTotal, answerTotal, money, isImage, fileSize, filePath, rfqKit } from './rfq';
import { optimizeImage, MAX_UPLOAD_BYTES } from './optimize';

const T = (en, ar) => ({ en, ar });
const W = {
  title: T('Price requests', 'طلبات التسعير'),
  request: T('Price request', 'طلب تسعير'),
  signIn: T('Sign in', 'تسجيل الدخول'),
  intro: T('Sign in with your Dorma team email and password to see the request and fill in your prices.', 'سجّل الدخول ببريدك وكلمة المرور في فريق دورما لرؤية الطلب وإدخال أسعارك.'),
  email: T('Email or username', 'البريد الإلكتروني أو اسم المستخدم'), pass: T('Password', 'كلمة المرور'), show: T('Show', 'إظهار'), hide: T('Hide', 'إخفاء'),
  wait: T('Signing in…', 'جارٍ تسجيل الدخول…'), loading: T('Loading…', 'جارٍ التحميل…'),
  forgot: T('Forgot your password? Ask Dorma for a new one.', 'نسيت كلمة المرور؟ اطلب كلمة جديدة من دورما.'),
  out: T('Sign out', 'تسجيل الخروج'), signedAs: T('Signed in as', 'مسجّل الدخول باسم'),
  missing: T('This request isn\'t open to this account. Check that you signed in with the email it was sent to.', 'هذا الطلب غير متاح لهذا الحساب. تأكّد أنك سجّلت الدخول بالبريد الذي أُرسل إليه.'),
  unreachable: T('Couldn\'t connect. Check your connection and try again.', 'تعذّر الاتصال. تحقّق من الاتصال وحاول مرة أخرى.'),
  offline: T('This copy of the site is offline: requests can only be answered on the live website.', 'هذه النسخة غير متصلة: يمكن الرد على الطلبات من الموقع الفعلي فقط.'),
  none: T('No price requests for you right now.', 'لا توجد طلبات تسعير لك الآن.'),
  all: T('All my requests', 'كل طلباتي'), open: T('Open', 'فتح'),
  client: T('Client', 'العميل'), date: T('Date', 'التاريخ'), due: T('Prices needed by', 'مطلوب التسعير قبل'), no: T('Request no.', 'رقم الطلب'),
  brief: T('Brief', 'الوصف'), note: T('Note from Dorma', 'ملاحظة من دورما'), files: T('Pictures and reference files', 'الصور والملفات المرجعية'),
  items: T('Items', 'البنود'), item: T('Item', 'البند'), qty: T('Qty', 'الكمية'),
  price: T('Unit price', 'سعر الوحدة'), lineTotal: T('Total', 'الإجمالي'), days: T('Production time', 'مدة التنفيذ'), lineNote: T('Note', 'ملاحظة'),
  daysHint: T('e.g. 5 working days', 'مثال: 5 أيام عمل'), currency: T('Prices in', 'الأسعار بـ'),
  overall: T('Your answer', 'ردّك'), allDays: T('Production time for the whole order (if known)', 'مدة التنفيذ للطلب كاملاً (إن وُجدت)'),
  allNote: T('Notes (conditions, options, what\'s included…)', 'ملاحظات (شروط، خيارات، ما يشمله السعر…)'),
  yourFiles: T('Your pictures or files (optional)', 'صورك أو ملفاتك (اختياري)'), add: T('Add pictures or files', 'إضافة صور أو ملفات'),
  uploading: T('Uploading…', 'جارٍ الرفع…'), tooBig: T('is over 25 MB.', 'أكبر من 25 ميجابايت.'), remove: T('Remove', 'حذف'),
  total: T('Total of priced items', 'إجمالي البنود المسعّرة'),
  save: T('Save for later', 'حفظ للمتابعة لاحقاً'), send: T('Send my prices to Dorma', 'إرسال الأسعار إلى دورما'), resend: T('Send the update to Dorma', 'إرسال التعديل إلى دورما'),
  saved: T('Saved. Dorma sees it when you send it.', 'تم الحفظ. ستراه دورما عند الإرسال.'),
  sent: T('Sent. Thank you! You can still change it until Dorma closes the request.', 'تم الإرسال. شكراً! يمكنك التعديل حتى تُغلق دورما الطلب.'),
  closed: T('This request is closed. You can read it, but prices can no longer be changed.', 'هذا الطلب مُغلق. يمكنك قراءته، لكن لا يمكن تعديل الأسعار.'),
  answered: T('Prices sent', 'تم إرسال الأسعار'), waiting: T('Waiting for your prices', 'بانتظار أسعارك'), closedS: T('Closed', 'مُغلق'),
  unsaved: T('You have changes that aren\'t saved yet.', 'لديك تعديلات لم تُحفظ بعد.'), bad: T('Couldn\'t save. Try again.', 'تعذّر الحفظ. حاول مرة أخرى.'),
  wrong: T('That sign-in and password don\'t match an account.', 'بيانات الدخول وكلمة المرور لا يطابقان أي حساب.')
};
const w = v => (v && typeof v === 'object' ? (LANG.cur === 'ar' ? v.ar || v.en : v.en || v.ar) : v) || '';
const STATE = { dirty: false };
const uuidOk = s => /^[0-9a-f-]{36}$/i.test(s);

function langNow() { let l = ''; try { l = localStorage.getItem('dorma.lang') || ''; } catch { /* blocked */ } return l === 'ar' || l === 'en' ? l : (rfqKit(Store.live && Store.live.rfqKit).lang === 'ar' ? 'ar' : 'en'); }

/* ---------- the page frame: logo, language, who is signed in ---------- */
function frame(content) {
  const cfg = Store.live || normalize(null);
  const other = LANG.cur === 'ar' ? 'en' : 'ar';
  return h('div', { class: 'rq-page' },
    h('header', { class: 'rq-top' },
      h('img', { class: 'rq-brand', src: brandLogoUrl(cfg), alt: (cfg.site && cfg.site.brand) || 'Dorma' }),
      h('span', { class: 'grow' }),
      h('button', { type: 'button', class: 'rq-lang', lang: other, text: other === 'ar' ? 'العربية' : 'English', onclick: () => { if (STATE.dirty && !confirm(w(W.unsaved))) return; STATE.dirty = false; setLang(other); route(); } }),
      Store.session ? h('button', { type: 'button', class: 'rq-lang', text: w(W.out), title: w(W.signedAs) + ' ' + loginName(signedInEmail()), onclick: async () => { STATE.dirty = false; await signOut(); route(); } }) : null),
    h('main', { class: 'rq-main' }, content));
}

function signInForm() {
  const email = h('input', { type: 'text', name: 'email', autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false', required: true, maxlength: '200' });
  const pass = h('input', { type: 'password', name: 'password', autocomplete: 'current-password', required: true, maxlength: '72' });
  const eye = h('button', { type: 'button', class: 'cl-eye', text: w(W.show), onclick: () => { const on = pass.type === 'password'; pass.type = on ? 'text' : 'password'; eye.textContent = w(on ? W.hide : W.show); } });
  const msg = h('p', { class: 'cl-msg', role: 'alert' });
  const go = h('button', { type: 'submit', class: 'more cl-go', text: w(W.signIn) });
  const form = h('form', { class: 'cl-form', novalidate: true },
    h('label', {}, h('span', { text: w(W.email) }), email),
    h('label', {}, h('span', { text: w(W.pass) }), h('span', { class: 'cl-pw' }, pass, eye)),
    msg, go, h('p', { class: 'cl-small', text: w(W.forgot) }));
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!email.value.trim() || !pass.value) { (email.value.trim() ? pass : email).focus(); return; }
    go.disabled = true; go.textContent = w(W.wait); msg.textContent = '';
    const err = await signIn(email.value.trim(), pass.value);
    go.disabled = false; go.textContent = w(W.signIn);
    if (err) { msg.textContent = /match/.test(err) ? w(W.wrong) : /reach/.test(err) ? w(W.unreachable) : err; pass.select(); return; }
    pass.value = ''; route();
  });
  setTimeout(() => { if (form.isConnected && !matchMedia('(pointer: coarse)').matches) email.focus(); }, 60);
  return form;
}

/* ---------- files ---------- */
const LINKS = {};
async function fillLinks(files) { const need = files.filter(f => f.path && !LINKS[f.path]).map(f => f.path); if (need.length) Object.assign(LINKS, await rfqFileLinks(need)); }
const urlOf = f => f.url || LINKS[f.path] || '';
function chips(files, onRemove) {
  const box = h('div', { class: 'rq-files' });
  files.forEach((f, i) => {
    const u = urlOf(f), x = onRemove ? h('button', { type: 'button', class: 'pr-x-btn', 'aria-label': w(W.remove) + ' ' + f.name, title: w(W.remove), text: '×', onclick: () => onRemove(i) }) : null;
    if (isImage(f)) box.append(h('div', { class: 'rq-thumb' }, u ? h('a', { href: u, target: '_blank', rel: 'noopener', title: f.name }, h('img', { src: u, alt: f.name, loading: 'lazy' })) : h('span', { class: 'rq-wait', text: '…' }), x));
    else box.append(h('div', { class: 'rq-file' }, h('span', { class: 'rq-ext', text: ((f.name || '').split('.').pop() || 'file').slice(0, 4).toUpperCase() }),
      u ? h('a', { href: u, target: '_blank', rel: 'noopener', text: f.name }) : h('span', { text: f.name }), h('small', { class: 'mono', text: fileSize(f.size) }), x));
  });
  return box;
}

/* ---------- #rfq: the list ---------- */
async function drawList(box) {
  box.append(h('p', { class: 'lede', text: w(W.loading) }));
  const rows = await rfqMine();
  box.textContent = '';
  box.append(h('h1', { text: w(W.title) }));
  if (!rows.length) { box.append(h('p', { class: 'lede', text: w(W.none) })); return; }
  const prefix = rfqKit(Store.live && Store.live.rfqKit).prefix;
  box.append(h('div', { class: 'cl-list' }, ...rows.map(r => h('a', { class: 'card cl-item', href: '#rfq/' + r.id },
    h('span', { class: 'mono cl-kind', text: rfqNumber(r.no, prefix) + ' · ' + w(r.status === 'answered' ? W.answered : r.status === 'closed' ? W.closedS : W.waiting) }),
    h('b', { text: (LANG.cur === 'ar' && r.client_ar) || r.client || r.client_ar || w(W.request) }),
    r.title ? h('span', { text: r.title }) : null,
    r.date ? h('small', { class: 'mono', text: fmtDate(r.date) }) : null,
    h('span', { class: 'arrow-link', text: w(W.open) + (LANG.cur === 'ar' ? ' ←' : ' →') })))));
}

/* ---------- #rfq/<id>: one request and the answer form ---------- */
async function drawOne(box, id) {
  box.append(h('p', { class: 'lede', text: w(W.loading) }));
  const r = await rfqOpen(id);
  box.textContent = '';
  if (!r || !r.ok) { box.append(h('h1', { text: w(W.request) }), h('p', { class: 'cl-msg', text: w(r && r.code === 'unreachable' ? W.unreachable : W.missing) }), h('a', { class: 'arrow-link', href: '#rfq', text: w(W.all) })); return; }
  const d = rfqData(r.data), a = rfqAnswer(r.answer), cur = d.currency, closed = r.status === 'closed', ro = closed || !r.mine;
  const prefix = rfqKit(Store.live && Store.live.rfqKit).prefix, no = rfqNumber(r.no, prefix);
  const allFiles = [...d.files, ...d.items.flatMap(it => it.files), ...a.files];
  await fillLinks(allFiles); if (!box.isConnected) return;
  document.title = w(W.request) + (no ? ' ' + no : '') + ' · ' + ((Store.live && Store.live.site.brand) || 'Dorma');

  /* the request */
  const c = d.client, cname = (LANG.cur === 'ar' && c.name_ar) || c.name || c.name_ar;
  box.append(h('a', { class: 'arrow-link rq-back', href: '#rfq', text: (LANG.cur === 'ar' ? '→ ' : '← ') + w(W.all) }),
    h('div', { class: 'cl-who rq-who' },
      c.logoSrc ? h('span', { class: 'cl-logo' + (c.logoBg === 'none' ? ' bare' : '') }, h('img', { src: c.logoSrc, alt: cname || '' })) : null,
      h('div', {}, h('p', { class: 'mono cl-eyebrow', text: w(W.request) + (no ? ' · ' + no : '') }), h('h1', { text: cname || d.title || w(W.request) }), cname && d.title ? h('p', { class: 'rq-sub', text: d.title }) : null)),
    h('dl', { class: 'rq-facts' },
      d.date ? h('div', {}, h('dt', { text: w(W.date) }), h('dd', { text: fmtDate(d.date) })) : null,
      d.due ? h('div', {}, h('dt', { text: w(W.due) }), h('dd', { text: fmtDate(d.due) })) : null,
      cur ? h('div', {}, h('dt', { text: w(W.currency) }), h('dd', { text: cur })) : null));
  if (closed) box.append(h('p', { class: 'rq-banner', text: w(W.closed) }));
  if (d.brief) box.append(h('section', { class: 'rq-block' }, h('h2', { text: w(W.brief) }), h('p', { class: 'rq-text', dir: 'auto', text: d.brief })));
  if (d.note) box.append(h('section', { class: 'rq-block rq-dnote' }, h('h2', { text: w(W.note) }), h('p', { class: 'rq-text', dir: 'auto', text: d.note })));
  if (d.files.length) box.append(h('section', { class: 'rq-block' }, h('h2', { text: w(W.files) }), chips(d.files)));

  /* the items with price fields */
  const totals = new Map(), sumEl = h('b', {});
  const drawSum = () => { const t = answerTotal(d, a); sumEl.textContent = money(t.total, cur) + ' (' + t.priced + ' / ' + t.items + ')';
    d.items.forEach(it => { const el = totals.get(it.id); if (!el) return; const l = a.lines[it.id]; const v = l ? lineTotal(it.qty === '' ? 1 : it.qty, l.price) : null; el.textContent = v == null ? '—' : money(v, cur); }); };
  const touched = () => { STATE.dirty = true; status.textContent = w(W.unsaved); drawSum(); };
  const list = h('ol', { class: 'rq-lines' });
  d.items.forEach((it, i) => {
    const l = a.lines[it.id] || (a.lines[it.id] = { price: null, days: '', note: '' });
    const price = h('input', { type: 'text', inputmode: 'decimal', value: l.price == null ? '' : String(l.price), disabled: ro || null, 'aria-label': w(W.price) + ' ' + (i + 1), placeholder: '0' + (cur ? ' ' + cur : '') });
    price.addEventListener('input', () => { const v = price.value.replace(/[^\d.,٠-٩]/g, '').replace(/[٠-٩]/g, x => String('٠١٢٣٤٥٦٧٨٩'.indexOf(x))).replace(/,/g, ''); l.price = v === '' || isNaN(+v) ? null : +v; touched(); });
    const days = h('input', { type: 'text', dir: 'auto', value: l.days, disabled: ro || null, maxlength: 80, placeholder: w(W.daysHint), 'aria-label': w(W.days) + ' ' + (i + 1) });
    days.addEventListener('input', () => { l.days = days.value; touched(); });
    const note = h('input', { type: 'text', dir: 'auto', value: l.note, disabled: ro || null, maxlength: 1000, 'aria-label': w(W.lineNote) + ' ' + (i + 1) });
    note.addEventListener('input', () => { l.note = note.value; touched(); });
    const tot = h('output', { class: 'rq-ltot' }); totals.set(it.id, tot);
    list.append(h('li', { class: 'rq-line' },
      h('div', { class: 'rq-line-head' }, h('span', { class: 'mono', text: w(W.item) + ' ' + (i + 1) }),
        it.qty !== '' ? h('span', { class: 'rq-qty', text: w(W.qty) + ': ' + it.qty + (it.unit ? ' ' + it.unit : '') }) : null),
      it.desc ? h('p', { class: 'rq-text', dir: 'auto', text: it.desc }) : null,
      it.files.length ? chips(it.files) : null,
      h('div', { class: 'rq-inputs' },
        h('label', {}, h('span', { text: w(W.price) + (cur ? ' (' + cur + ')' : '') }), price),
        h('label', {}, h('span', { text: w(W.lineTotal) }), tot),
        h('label', {}, h('span', { text: w(W.days) }), days),
        h('label', { class: 'wide' }, h('span', { text: w(W.lineNote) }), note))));
  });
  box.append(h('section', { class: 'rq-block' }, h('h2', { text: w(W.items) }), list, h('p', { class: 'rq-sum' }, w(W.total) + ': ', sumEl)));

  /* overall answer, files, buttons */
  const allDays = h('input', { type: 'text', dir: 'auto', value: a.days, disabled: ro || null, maxlength: 120 });
  allDays.addEventListener('input', () => { a.days = allDays.value; touched(); });
  const allNote = h('textarea', { rows: 4, disabled: ro || null, maxlength: 4000, dir: 'auto' }); allNote.value = a.note;
  allNote.addEventListener('input', () => { a.note = allNote.value; touched(); });
  const filesBox = h('div', {});
  const drawFiles = () => { filesBox.textContent = ''; filesBox.append(chips(a.files, ro ? null : k => { const [f] = a.files.splice(k, 1); if (f && f.path) void rfqRemoveFile(f.path); touched(); drawFiles(); })); };
  drawFiles();
  const status = h('p', { class: 'rq-status', role: 'status' });
  const input = h('input', { type: 'file', multiple: true, hidden: true });
  input.addEventListener('change', async () => {
    const fs = [...input.files]; input.value = ''; status.textContent = w(W.uploading);
    for (const f0 of fs) {
      try {
        let f = f0; if (/^image\//.test(f.type)) f = (await optimizeImage(f, null, {})).file;
        if (f.size > MAX_UPLOAD_BYTES) { status.textContent = f0.name + ' ' + w(W.tooBig); continue; }
        const up = await rfqUpload(filePath(id, 'reply', f.name), f); up.name = f0.name;
        a.files.push(up);
      } catch (e) { status.textContent = f0.name + ': ' + ((e && e.message) || w(W.bad)); }
    }
    await fillLinks(a.files); drawFiles(); touched();
  });
  const save = async send => {
    btnSave.disabled = btnSend.disabled = true;
    const res = await rfqSaveAnswer(id, a, send);
    btnSave.disabled = btnSend.disabled = false;
    if (!res || !res.ok) { status.textContent = w(res && res.code === 'closed' ? W.closed : res && res.code === 'unreachable' ? W.unreachable : W.bad); return; }
    STATE.dirty = false; status.textContent = w(send ? W.sent : W.saved);
    if (send) { r.status = 'answered'; btnSend.textContent = w(W.resend); }
  };
  const btnSave = h('button', { type: 'button', class: 'rq-btn', text: w(W.save), onclick: () => save(false) });
  const btnSend = h('button', { type: 'button', class: 'more rq-send', text: w(r.status === 'answered' ? W.resend : W.send), onclick: () => save(true) });
  box.append(h('section', { class: 'rq-block' }, h('h2', { text: w(W.overall) }),
    h('div', { class: 'rq-inputs' }, h('label', { class: 'wide' }, h('span', { text: w(W.allDays) }), allDays), h('label', { class: 'wide' }, h('span', { text: w(W.allNote) }), allNote)),
    d.uploads === false && !a.files.length ? null : h('div', { class: 'rq-yours' }, h('span', { class: 'rq-lab', text: w(W.yourFiles) }), filesBox,
      ro || d.uploads === false ? null : h('button', { type: 'button', class: 'rq-btn', text: '+ ' + w(W.add), onclick: () => input.click() }), input),
    ro ? null : h('div', { class: 'rq-actions' }, btnSend, btnSave), status));
  if (r.status === 'answered' && !ro) status.textContent = w(W.answered) + (r.answered_at ? ' · ' + new Date(r.answered_at).toLocaleString(LANG.cur === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');
  drawSum();
}

let leaveHooked = false;
/** Route: rfq (my requests) or rfq/<id> (one request). */
export function renderRfq(hash) {
  if (!leaveHooked) { leaveHooked = true; addEventListener('beforeunload', e => { if (STATE.dirty && /^#rfq/.test(location.hash)) { e.preventDefault(); e.returnValue = ''; } }); }
  const id = hash.startsWith('rfq/') ? hash.slice(4) : '';
  if (id && !uuidOk(id)) { location.hash = 'rfq'; return; }
  const cfg = Store.live || normalize(null);
  const lang = langNow(); LANG.cur = lang; setDocLang(lang);
  applyTheme(cfg);
  robots(false);
  STATE.dirty = false;
  const box = h('div', { class: 'rq-box' });
  const app = $('#app'); app.textContent = ''; app.append(frame(h('div', {}, Store.mode !== 'db' ? h('p', { class: 'rq-banner', text: w(W.offline) }) : null, box))); scrollTo(0, 0);
  document.title = w(W.title) + ' · ' + ((cfg.site && cfg.site.brand) || 'Dorma');
  if (Store.mode === 'db' && !Store.session) { box.append(h('h1', { text: w(W.signIn) }), h('p', { class: 'lede', text: w(W.intro) }), signInForm()); return; }
  void (id ? drawOne(box, id) : drawList(box));
}
