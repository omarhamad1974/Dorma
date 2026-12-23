/* ================= PRICE REQUESTS (RFQ) · MODEL =================
   Pure helpers for studio → Clients and messages → Price requests and the receiver's page #rfq/<id> (no DOM, tested in
   tests/rfq.test.ts). A row is { id, no, status, client_id, assignee, data, answer } (0015_rfq.sql).
   data   = what the studio asks: client, date, due, title, brief, note, currency, items, files.
   answer = what the receiver fills in (saved by the database function rfq_answer): lines, days, note, files.
   A file is { path } in the private "rfq" bucket or { url } (a Library picture), with name, type and size. */

export const RFQ_STATUSES = [['draft', 'Draft (not sent)'], ['sent', 'Sent, waiting for prices'], ['answered', 'Prices received'], ['closed', 'Closed']];
export const statusName = s => (RFQ_STATUSES.find(x => x[0] === s) || RFQ_STATUSES[0])[1];

const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v, n = 500) => (typeof v === 'string' ? v.slice(0, n) : typeof v === 'number' ? String(v).slice(0, n) : '');
const num = v => { const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(/,/g, '')); return isFinite(n) && n >= 0 ? n : null; };

/* ---------- files ---------- */
export const IMAGE_EXT = /\.(jpe?g|png|webp|gif|heic|heif|svg|tiff?)$/i;
export const isImage = f => !!f && (/^image\//.test(f.type || '') || IMAGE_EXT.test(f.name || f.path || f.url || ''));
/** A storage-safe file name: "Roll up (final) v2.PDF" → "roll-up-final-v2.pdf", at most 80 characters. */
export function safeFileName(name) {
  const s = String(name || 'file').normalize('NFKD').replace(/[̀-ͯ]/g, '');
  const m = s.match(/\.([a-z0-9]{1,6})$/i), ext = m ? '.' + m[1].toLowerCase() : '';
  let base = (m ? s.slice(0, -m[0].length) : s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70);
  if (!base) base = 'file';
  return base + ext;
}
/** Where a file goes in the "rfq" bucket: <request id>/<brief|reply>/<random>-<name>. */
export function filePath(rfqId, part, name, rand = Math.random) {
  const tag = Math.floor(rand() * 36 ** 6).toString(36).padStart(6, '0');
  return rfqId + '/' + (part === 'reply' ? 'reply' : 'brief') + '/' + tag + '-' + safeFileName(name);
}
export function cleanFile(f) {
  if (!isObj(f)) return null;
  const path = str(f.path, 300), url = typeof f.url === 'string' && !/^\s*(javascript|data|vbscript):/i.test(f.url) ? str(f.url, 1000) : '';
  if (!path && !url) return null;
  return { ...(path ? { path } : { url }), ...(f.lib ? { lib: str(f.lib, 80) } : {}), name: str(f.name, 160) || (path || url).split('/').pop(), type: str(f.type, 100), size: num(f.size) || 0 };
}
const files = v => (Array.isArray(v) ? v.map(cleanFile).filter(Boolean).slice(0, 40) : []);
export const fileSize = b => (!b ? '' : b < 1024 * 1024 ? Math.max(1, Math.round(b / 1024)) + ' KB' : (b / 1024 / 1024).toFixed(b < 10 * 1024 * 1024 ? 1 : 0) + ' MB');

/* ---------- the request ---------- */
export const newItem = (rand = Math.random) => ({ id: 'i' + Math.floor(rand() * 36 ** 6).toString(36), desc: '', qty: '', unit: '', files: [] });
function item(it) {
  const x = isObj(it) ? it : {};
  return { id: str(x.id, 40) || newItem().id, desc: str(x.desc, 2000), qty: x.qty === '' || x.qty == null ? '' : num(x.qty) ?? '', unit: str(x.unit, 40), files: files(x.files) };
}
export function rfqData(d) {
  const s = isObj(d) ? d : {}, c = isObj(s.client) ? s.client : {};
  const items = Array.isArray(s.items) ? s.items.map(item) : [];
  return {
    ...s,
    client: { name: str(c.name, 120), name_ar: str(c.name_ar, 120), logo: str(c.logo, 80), logoSrc: str(c.logoSrc, 1000), logoBg: c.logoBg === 'none' ? 'none' : 'white' },
    date: str(s.date, 10), due: str(s.due, 10), title: str(s.title, 160), brief: str(s.brief, 8000), note: str(s.note, 2000),
    currency: str(s.currency, 12), items: items.length ? items : [newItem()], files: files(s.files)
  };
}
export function rfqAnswer(a) {
  const s = isObj(a) ? a : {}, lines = isObj(s.lines) ? s.lines : {};
  const out = {};
  for (const [k, l] of Object.entries(lines)) if (isObj(l)) out[k] = { price: num(l.price), days: str(l.days, 80), note: str(l.note, 1000) };
  return { lines: out, days: str(s.days, 120), note: str(s.note, 4000), files: files(s.files), saved_at: str(s.saved_at, 40) };
}
export function normalizeRfq(r) {
  const x = isObj(r) ? r : {};
  return { ...x, status: RFQ_STATUSES.some(s => s[0] === x.status) ? x.status : 'draft', client_id: x.client_id || null, assignee: x.assignee || null,
    data: rfqData(x.data), answer: rfqAnswer(x.answer), answer_seen: x.answer_seen !== false };
}
export function newRfq(id, kit = {}, today = new Date().toISOString().slice(0, 10)) {
  const k = rfqKit(kit);
  return normalizeRfq({ id, status: 'draft', assignee: k.receiver || null, data: { date: today, currency: k.currency, note: k.note, items: [newItem()] }, answer: {} });
}
/** A copy to send again: same client, brief, items and files; new id, back to draft, no answer. */
export function copyRfq(r, id, today = new Date().toISOString().slice(0, 10)) {
  const n = normalizeRfq(JSON.parse(JSON.stringify(r)));
  return normalizeRfq({ id, status: 'draft', client_id: n.client_id, assignee: n.assignee, data: { ...n.data, date: today, due: '' }, answer: {} });
}

/* ---------- the settings (site settings key "rfqKit", studio → Clients and messages → Price request settings) ---------- */
export const KIT_DEFAULTS = { prefix: 'RFQ-', currency: 'EGP', receiver: '', note: '', message: { en: '', ar: '' }, uploads: true, lang: 'both' };
export function rfqKit(k) {
  const s = isObj(k) ? k : {}, m = isObj(s.message) ? s.message : {};
  return { prefix: str(s.prefix ?? KIT_DEFAULTS.prefix, 12), currency: str(s.currency ?? KIT_DEFAULTS.currency, 12), receiver: str(s.receiver, 40), note: str(s.note, 2000),
    message: { en: str(m.en, 2000), ar: str(m.ar, 2000) }, uploads: s.uploads !== false, lang: ['en', 'ar', 'both'].includes(s.lang) ? s.lang : 'both' };
}
export const rfqNumber = (no, prefix = 'RFQ-') => (no ? str(prefix, 12) + String(no).padStart(4, '0') : '');

/* ---------- prices ---------- */
/** Line total (qty × price) or null when either is missing. Money in hundredths to dodge 0.1 + 0.2. */
export function lineTotal(qty, price) {
  const q = num(qty), p = num(price);
  if (q == null || p == null || qty === '') return null;
  return Math.round(q * p * 100) / 100;
}
export function answerTotal(data, answer) {
  let sum = 0, priced = 0, n = 0;
  for (const it of (data && data.items) || []) {
    n++; const l = answer && answer.lines && answer.lines[it.id];
    const p = l ? num(l.price) : null; if (p == null) continue; priced++;
    const t = lineTotal(it.qty === '' ? 1 : it.qty, p); if (t != null) sum = Math.round((sum + t) * 100) / 100;
  }
  return { total: sum, priced, items: n };
}
export const money = (v, cur = '') => (v == null ? '' : Number(v).toLocaleString('en-US', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }) + (cur ? ' ' + cur : ''));

/* ---------- sending ---------- */
export const rfqLink = (siteUrl, id) => String(siteUrl || '').replace(/#.*$/, '') + '#rfq/' + id;
/** The message that goes with the link (WhatsApp, email or copy). [name] [client] [link] [number] [due] fill in. */
export function rfqMessage({ link, name = '', client = '', number = '', due = '', lang = 'both', template = { en: '', ar: '' } }) {
  const fill = t => t.replace(/\[name\]|\[الاسم\]/g, name).replace(/\[client\]|\[العميل\]/g, client).replace(/\[link\]|\[الرابط\]/g, link)
    .replace(/\[number\]|\[الرقم\]/g, number).replace(/\[due\]|\[الموعد\]/g, due);
  const en = template.en ? fill(template.en) : 'Hello' + (name ? ' ' + name : '') + ',\n\nPlease price this request' + (client ? ' for ' + client : '') + (number ? ' (' + number + ')' : '') + '.' +
    (due ? '\nWe need your prices by ' + due + '.' : '') + '\n\nOpen: ' + link + '\nSign in with your Dorma team email and password, then fill in the prices and production time.\n';
  const ar = template.ar ? fill(template.ar) : 'مرحباً' + (name ? ' ' + name : '') + '،\n\nبرجاء تسعير هذا الطلب' + (client ? ' للعميل ' + client : '') + (number ? ' (' + number + ')' : '') + '.' +
    (due ? '\nنحتاج الأسعار قبل ' + due + '.' : '') + '\n\nالرابط: ' + link + '\nسجّل الدخول ببريدك وكلمة المرور في فريق دورما، ثم أدخل الأسعار ومدة التنفيذ.\n';
  return lang === 'en' ? en : lang === 'ar' ? ar : en + '\n—\n\n' + ar;
}
/** "Waiting 2 days" / "Opened, not answered" / "Answered 3 Dec" for the studio list. */
export function rfqState(r, now = Date.now()) {
  if (r.status === 'draft') return 'Draft';
  if (r.status === 'closed') return 'Closed';
  if (r.status === 'answered') return 'Prices received' + (r.answer_seen === false ? ' · new' : '');
  const d = Math.floor((now - Date.parse(r.sent_at || '')) / 864e5);
  return (r.opened_at ? 'Opened, waiting' : 'Sent, not opened yet') + (d >= 1 ? ' · ' + d + (d === 1 ? ' day' : ' days') : '');
}
