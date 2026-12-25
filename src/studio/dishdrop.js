/* ================= DISH OF THE DAY · THE GUEST'S UPLOAD PAGE (#drop/<token>) =================
   Someone without an account adds pictures, videos or PDFs for one task. The page knows only the task's title and the
   message written for them. The link is checked by the edge function "dish-drop" on every step; each file gets its own
   one-time upload address. In English and Arabic, no site menu, never listed by search engines. */
import './dish.css';
import { $, h, setDocLang, applyTheme, brandLogoUrl } from './core';
import { Store, normalize, db } from './store';
import { robots } from './proposalsite';
import { optimizeImage, MAX_UPLOAD_BYTES } from './optimize';
import { videoUploadType } from './deviceupload';
import { MEDIA_BUCKET } from '../config';
import { ICON } from './dishart';
import { dateWords, ENGLISH_ON } from './dish';

const L = (en, ar) => ({ en, ar });
const W = {
  hello: L('Add your files', 'أضف ملفاتك'), pick: L('Choose files', 'اختر الملفات'), or: L('or drop them here', 'أو أفلتها هنا'), kinds: L('Pictures, videos (MP4, WebM) and PDFs, up to 25 MB each.', 'صور وفيديو (MP4 وWebM) وملفات PDF، حتى 25 ميجابايت للملف.'),
  name: L('Your name (optional)', 'اسمك (اختياري)'), until: L('Open until', 'متاح حتى'), wait: L('Loading…', 'جارٍ التحميل…'),
  sending: L('Sending…', 'جارٍ الإرسال…'), done: L('Sent', 'تم الإرسال'), again: L('Try again', 'حاول مرة أخرى'), thanks: L('Thank you. Your files arrived. You can add more or close this page.', 'شكرًا لك. وصلت ملفاتك. يمكنك إضافة المزيد أو إغلاق الصفحة.'),
  missing: L('This link isn\'t right. Ask the person who sent it for a new one.', 'هذا الرابط غير صحيح. اطلب رابطًا جديدًا ممن أرسله إليك.'), closed: L('This link is closed. Ask the person who sent it for a new one.', 'هذا الرابط مغلق. اطلب رابطًا جديدًا ممن أرسله إليك.'),
  full: L('This link is full. Ask the person who sent it for a new one.', 'اكتمل عدد الملفات لهذا الرابط. اطلب رابطًا جديدًا ممن أرسله إليك.'), big: L('Over 25 MB. Send a smaller copy.', 'أكبر من 25 ميجابايت. أرسل نسخة أصغر.'), kind: L('This kind of file can\'t be sent here.', 'لا يمكن إرسال هذا النوع من الملفات هنا.'), net: L('Couldn\'t connect. Check your connection.', 'تعذّر الاتصال. تحقّق من الاتصال.'),
};
let LNG = 'ar'; // Arabic first, always
const w = (k) => (W[k] || W.net)[LNG];
async function call(body) {
  if (Store.mode !== 'db') return { ok: false, code: 'net' };
  try { const { data, error } = await db().functions.invoke('dish-drop', { body }); return error || !data ? { ok: false, code: 'net' } : data; } catch { return { ok: false, code: 'net' }; }
}
let RUN = 0;
export async function renderDrop(id) {
  const token = id.slice(5), run = ++RUN, cfg = Store.live || normalize(null), app = $('#app'); robots(false); applyTheme(cfg);
  const S = { info: null, by: '', rows: [] };
  const box = h('main', { class: 'dsh drop', id: 'main' });
  const draw = () => {
    setDocLang(LNG); document.title = w('hello'); box.textContent = ''; const I = S.info;
    box.append(h('header', { class: 'dsh-head' }, h('img', { class: 'dsh-logo', src: brandLogoUrl(cfg), alt: 'Dorma' }), ENGLISH_ON ? h('button', { type: 'button', class: 'dsh-lang', lang: LNG === 'ar' ? 'en' : 'ar', text: LNG === 'ar' ? 'English' : 'العربية', onclick: () => { LNG = LNG === 'ar' ? 'en' : 'ar'; draw(); } }) : null));
    if (!I) { box.append(h('p', { class: 'dsh-wait', text: w('wait') })); return; }
    if (!I.ok) { box.append(h('div', { class: 'dsh-card' }, h('h1', { text: w('hello') }), h('p', { role: 'alert', text: w(I.code) }))); return; }
    const inp = h('input', { type: 'file', multiple: true, hidden: true, accept: 'image/*,video/mp4,video/webm,video/quicktime,application/pdf', onchange: () => { const l = [...inp.files]; inp.value = ''; take(l); } });
    const zone = h('div', { class: 'dsh-zone', ondragover: (e) => { e.preventDefault(); zone.classList.add('on'); }, ondragleave: () => zone.classList.remove('on'), ondrop: (e) => { e.preventDefault(); zone.classList.remove('on'); take([...e.dataTransfer.files]); } },
      h('span', { class: 'dsh-dish small', 'aria-hidden': 'true' }, h('span', { class: 'dsh-band' }), h('span', { class: 'dsh-well' }), h('i', { html: ICON.file })), h('button', { type: 'button', class: 'dsh-b main', text: w('pick'), onclick: () => inp.click() }), h('span', { class: 'dsh-or', text: w('or') }), inp, h('small', { text: w('kinds') }));
    box.append(h('div', { class: 'dsh-card' }, h('h1', { dir: 'auto', text: I.title }), I.message ? h('p', { class: 'dsh-msg', dir: 'auto', text: I.message }) : null,
      h('label', { class: 'dsh-by-in' }, h('span', { text: w('name') }), h('input', { type: 'text', maxlength: 80, dir: 'auto', autocomplete: 'name', value: S.by, oninput: (e) => { S.by = e.target.value; } })), zone,
      h('ul', { class: 'dsh-sent', 'aria-live': 'polite' }, ...S.rows.map((r) => h('li', { class: 'is-' + r.state }, h('span', { dir: 'auto', text: r.file.name }), h('small', { text: r.state === 'bad' ? w(r.code) : r.state === 'done' ? w('done') : w('sending') }), r.state === 'bad' && r.code === 'net' ? h('button', { type: 'button', class: 'dsh-b sm', text: w('again'), onclick: () => { r.state = 'wait'; void next(); } }) : null))),
      S.rows.length && S.rows.every((r) => r.state === 'done') ? h('p', { class: 'dsh-thanks', role: 'status', text: w('thanks') }) : null,
      h('p', { class: 'dsh-by', text: w('until') + ' ' + dateWords(I.until, LNG) })));
  };
  const take = (files) => { files.forEach((file) => S.rows.push({ file, state: 'wait' })); void next(); };
  let busy = false;
  async function next() { // one at a time: kind to phones, and the link's limits stay exact
    if (busy) return; busy = true;
    for (let r; (r = S.rows.find((x) => x.state === 'wait'));) { r.state = 'going'; draw(); const code = await send(r.file).catch(() => 'net'); if (code) { r.state = 'bad'; r.code = code; } else r.state = 'done'; draw(); }
    busy = false;
  }
  async function send(file) {
    let f = file;
    if (/^image\//.test(file.type) || /\.(heic|heif)$/i.test(file.name)) { try { f = (await optimizeImage(file, { optimize: true, maxSide: 2400, quality: .85, format: 'webp', keepPng: true })).file; } catch { /* sent as it is */ } }
    else if (/^video\//.test(file.type) || /\.(mp4|m4v|webm|mov)$/i.test(file.name)) { const v = videoUploadType(file); f = new File([file], v.name, { type: v.type }); }
    else if (/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') f = new File([file], file.name, { type: 'application/pdf' });
    if (f.size > MAX_UPLOAD_BYTES) return 'big';
    const a = await call({ action: 'start', token, name: f.name, type: f.type, size: f.size, by: S.by.trim() }); if (!a.ok) return W[a.code] ? a.code : 'net';
    const { error } = await db().storage.from(MEDIA_BUCKET).uploadToSignedUrl(a.path, a.upload, f, { contentType: f.type, cacheControl: '31536000' });
    if (error) return 'net';
    const d = await call({ action: 'done', token, id: a.id }); return d.ok ? '' : W[d.code] ? d.code : 'net';
  }
  app.textContent = ''; app.append(box); draw();
  const info = await call({ action: 'open', token }); if (run !== RUN || !box.isConnected) return; S.info = info; draw();
}
