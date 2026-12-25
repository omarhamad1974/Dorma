/* ================= DISH OF THE DAY · THE GUEST'S UPLOAD PAGE (#drop/<token>) =================
   Someone without an account adds pictures, videos or PDFs for one task. The page knows only the task's title and the
   message written for them. The link is checked by the edge function "dish-drop" on every step; each file gets its own
   one-time upload address. In English and Arabic, no site menu, never listed by search engines.
   The same page is all a signed-in guest sees (renderGuest, role "guest"): they pick a category, images or links only. */
import './dish.css';
import { $, h, setDocLang, applyTheme, brandLogoUrl } from './core';
import { Store, normalize, signOut, route } from './store';
import { categorySelect } from './admin';
import { dropCall, sendFile } from './dishsend';
import { robots } from './proposalsite';
import { ICON } from './dishart';
import { dateWords, readLink, ENGLISH_ON } from './dish';

const L = (en, ar) => ({ en, ar });
const W = {
  images: L('Pictures, up to 25 MB each.', 'صور، حتى 25 ميجابايت للصورة.'), pickImages: L('Choose pictures', 'اختر الصور'), where: L('Category', 'التصنيف'), unsure: L('Not sure (Unclassified)', 'لست متأكدًا (غير مصنّف)'),
  link: L('Or paste a link', 'أو الصق رابطًا'), add: L('Add', 'إضافة'), badLink: L('That doesn\'t look like a link.', 'هذا لا يبدو رابطًا صحيحًا.'), out: L('Sign out', 'تسجيل الخروج'),
  over: L('This account has ended. Ask the person who gave it to you.', 'انتهت مدة هذا الحساب. تواصل مع من أعطاك إياه.'), category: L('That category is no longer there. Pick another.', 'هذا التصنيف لم يعد موجودًا. اختر تصنيفًا آخر.'),
  allFull: L('This account has reached its limit. Ask the person who gave it to you.', 'وصل هذا الحساب إلى الحد الأقصى. تواصل مع من أعطاك إياه.'),
  hello: L('Add your files', 'أضف ملفاتك'), pick: L('Choose files', 'اختر الملفات'), or: L('or drop them here', 'أو أفلتها هنا'), kinds: L('Pictures, videos (MP4, WebM) and PDFs, up to 25 MB each.', 'صور وفيديو (MP4 وWebM) وملفات PDF، حتى 25 ميجابايت للملف.'),
  name: L('Your name (optional)', 'اسمك (اختياري)'), until: L('Open until', 'متاح حتى'), wait: L('Loading…', 'جارٍ التحميل…'),
  sending: L('Sending…', 'جارٍ الإرسال…'), done: L('Sent', 'تم الإرسال'), again: L('Try again', 'حاول مرة أخرى'), thanks: L('Thank you. Your files arrived. You can add more or close this page.', 'شكرًا لك. وصلت ملفاتك. يمكنك إضافة المزيد أو إغلاق الصفحة.'),
  missing: L('This link isn\'t right. Ask the person who sent it for a new one.', 'هذا الرابط غير صحيح. اطلب رابطًا جديدًا ممن أرسله إليك.'), closed: L('This link is closed. Ask the person who sent it for a new one.', 'هذا الرابط مغلق. اطلب رابطًا جديدًا ممن أرسله إليك.'),
  full: L('This link is full. Ask the person who sent it for a new one.', 'اكتمل عدد الملفات لهذا الرابط. اطلب رابطًا جديدًا ممن أرسله إليك.'), big: L('Over 25 MB. Send a smaller copy.', 'أكبر من 25 ميجابايت. أرسل نسخة أصغر.'), kind: L('This kind of file can\'t be sent here.', 'لا يمكن إرسال هذا النوع من الملفات هنا.'), net: L('Couldn\'t connect. Check your connection.', 'تعذّر الاتصال. تحقّق من الاتصال.'),
};
let LNG = 'ar'; // Arabic first, always
const w = (k) => (W[k] || W.net)[LNG];
let RUN = 0;
/** The page for a signed-in guest (Store.guest, from dish_guest_me). */
export const renderGuest = () => renderDrop('', Store.guest);
export async function renderDrop(id, guest = null) {
  const token = id.slice(5), run = ++RUN, cfg = Store.live || normalize(null), app = $('#app'); robots(false); applyTheme(cfg);
  const S = { info: guest && (guest.ok ? { ok: true, title: w('hello'), until: guest.until } : { ok: false, code: 'over' }), by: '', cat: 'unclassified', link: '', bad: '', rows: [] };
  const box = h('main', { class: 'dsh drop', id: 'main' });
  const draw = () => {
    setDocLang(LNG); document.title = w('hello'); box.textContent = ''; const I = S.info;
    box.append(h('header', { class: 'dsh-head' }, h('img', { class: 'dsh-logo', src: brandLogoUrl(cfg), alt: 'Dorma' }), ENGLISH_ON ? h('button', { type: 'button', class: 'dsh-lang', lang: LNG === 'ar' ? 'en' : 'ar', text: LNG === 'ar' ? 'English' : 'العربية', onclick: () => { LNG = LNG === 'ar' ? 'en' : 'ar'; draw(); } }) : null,
      guest ? h('button', { type: 'button', class: 'dsh-lang', text: w('out'), onclick: async () => { await signOut(); route(); } }) : null));
    if (!I) { box.append(h('p', { class: 'dsh-wait', text: w('wait') })); return; }
    if (!I.ok) { box.append(h('div', { class: 'dsh-card' }, h('h1', { text: w('hello') }), h('p', { role: 'alert', text: w(I.code) }))); return; }
    const inp = h('input', { type: 'file', multiple: true, hidden: true, accept: guest ? 'image/*' : 'image/*,video/mp4,video/webm,video/quicktime,application/pdf', onchange: () => { const l = [...inp.files]; inp.value = ''; take(l); } });
    const zone = h('div', { class: 'dsh-zone', ondragover: (e) => { e.preventDefault(); zone.classList.add('on'); }, ondragleave: () => zone.classList.remove('on'), ondrop: (e) => { e.preventDefault(); zone.classList.remove('on'); take([...e.dataTransfer.files]); } },
      h('span', { class: 'dsh-dish small', 'aria-hidden': 'true' }, h('span', { class: 'dsh-band' }), h('span', { class: 'dsh-well' }), h('i', { html: ICON.file })), h('button', { type: 'button', class: 'dsh-b main', text: w(guest ? 'pickImages' : 'pick'), onclick: () => inp.click() }), h('span', { class: 'dsh-or', text: w('or') }), inp, h('small', { text: w(guest ? 'images' : 'kinds') }));
    box.append(h('div', { class: 'dsh-card' }, h('h1', { dir: 'auto', text: I.title }), I.message ? h('p', { class: 'dsh-msg', dir: 'auto', text: I.message }) : null,
      guest ? h('label', { class: 'dsh-by-in' }, h('span', { text: w('where') }), whereSelect()) : h('label', { class: 'dsh-by-in' }, h('span', { text: w('name') }), h('input', { type: 'text', maxlength: 80, dir: 'auto', autocomplete: 'name', value: S.by, oninput: (e) => { S.by = e.target.value; } })), zone, guest ? linkForm() : null,
      h('ul', { class: 'dsh-sent', 'aria-live': 'polite' }, ...S.rows.map((r) => h('li', { class: 'is-' + r.state }, h('span', { dir: 'auto', text: r.file.name }), h('small', { text: r.state === 'bad' ? w(guest && r.code === 'full' ? 'allFull' : r.code) : r.state === 'done' ? w('done') : w('sending') }), r.state === 'bad' && r.code === 'net' ? h('button', { type: 'button', class: 'dsh-b sm', text: w('again'), onclick: () => { r.state = 'wait'; void next(); } }) : null))),
      S.rows.length && S.rows.every((r) => r.state === 'done') ? h('p', { class: 'dsh-thanks', role: 'status', text: w('thanks') }) : null,
      h('p', { class: 'dsh-by', text: w('until') + ' ' + dateWords(I.until, LNG) })));
  };
  /** The site's own categories, in Arabic, starting at Unclassified. */
  const whereSelect = () => {
    const s = categorySelect(S.cat, (v) => { S.cat = v; }, { cfg, required: true });
    s.prepend([...s.options].find((o) => o.value === 'unclassified') || h('option', { value: 'unclassified' }));
    [...s.options].forEach((o) => { const c = (cfg.categories || []).find((x) => x.id === o.value); if (o.value === 'unclassified') o.text = w('unsure'); else if (c && c.hidden) o.remove(); else if (c && LNG === 'ar' && c.label && c.label.ar) o.text = o.text.replace(c.label.en, c.label.ar); });
    s.value = S.cat; return s;
  };
  const linkForm = () => {
    const inp = h('input', { type: 'text', dir: 'auto', inputmode: 'url', maxlength: 2000, value: S.link, placeholder: 'https://', oninput: (e) => { S.link = e.target.value; } });
    return h('form', { class: 'dsh-by-in', onsubmit: (e) => { e.preventDefault(); if (!S.link.trim()) return; const l = readLink(S.link); S.bad = l ? '' : w('badLink'); if (l) { S.link = ''; S.rows.push({ file: { name: l.label }, link: l, cat: S.cat, state: 'wait' }); void next(); } draw(); } },
      h('label', {}, h('span', { text: w('link') }), h('div', { class: 'dsh-line' }, inp, h('button', { type: 'submit', class: 'dsh-b', text: w('add') }))), S.bad ? h('p', { class: 'dsh-hint', role: 'alert', text: S.bad }) : null);
  };
  const take = (files) => { files.forEach((file) => S.rows.push(guest && !/^image\//.test(file.type) && !/\.(heic|heif)$/i.test(file.name) ? { file, state: 'bad', code: 'kind' } : { file, cat: S.cat, state: 'wait' })); draw(); void next(); };
  let busy = false;
  async function next() { // one at a time: kind to phones, and the link's limits stay exact
    if (busy) return; busy = true;
    for (let r; (r = S.rows.find((x) => x.state === 'wait'));) { r.state = 'going'; draw(); const code = await send(r).catch(() => 'net'); if (code) { r.state = 'bad'; r.code = code; } else r.state = 'done'; draw(); }
    busy = false;
  }
  async function send({ file, link, cat }) {
    if (link) { const a = await dropCall({ action: 'guest-link', category: cat, url: link.url, name: link.label }); return a.ok ? '' : W[a.code] ? a.code : 'net'; }
    const code = await sendFile(file, guest ? { start: { action: 'guest-start', category: cat }, done: { action: 'guest-done' } } : { start: { action: 'start', token, by: S.by.trim() }, done: { action: 'done', token } }); return !code || W[code] ? code : 'net';
  }
  app.textContent = ''; app.append(box); draw();
  if (guest) return;
  const info = await dropCall({ action: 'open', token }); if (run !== RUN || !box.isConnected) return; S.info = info; draw();
}
