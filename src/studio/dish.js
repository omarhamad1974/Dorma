/* ================= DISH OF THE DAY (طبق اليوم) · MODEL =================
   One plate per person. A task has ONE plate (plate_id), so it is never on two; passing it on moves it. Notes and
   ideas lie beside a plate and can become tasks. Pure: no DOM, tested in tests/dish.test.ts.
   Rows and rules: supabase/migrations/0031_dish_of_the_day.sql. Board: dishboard.js. Guest page: dishdrop.js. */

const T = (en, ar) => ({ en, ar });
/** The board and the guest's page open in Arabic, always (Omar, 25 Dec 2026). The English words are all written;
    set this to true to show the language button. */
export const ENGLISH_ON = false;
/** Task states, in order: id, words. 'late' is worked out from the date, never stored. */
export const STATUSES = [
  ['new', T('Not started', 'لم تبدأ')],
  ['cooking', T('Cooking', 'قيد التنفيذ')],
  ['help', T('Needs help', 'تحتاج مساعدة')],
  ['served', T('Served', 'تم تقديمها')],
];
const STATE_WORDS = { ...Object.fromEntries(STATUSES), late: T('Late', 'متأخرة') };
export const stateWord = (state, lang) => (STATE_WORDS[state] || STATE_WORDS.new)[lang === 'ar' ? 'ar' : 'en'];
/** Priority 0, 1, 2: drawn as none, one or two chillies. */
export const PRIORITIES = [T('Normal', 'عادية'), T('High', 'مهمة'), T('Urgent', 'عاجلة')];
export const priorityWord = (n, lang) => (PRIORITIES[n] || PRIORITIES[0])[lang === 'ar' ? 'ar' : 'en'];
/** What the plate itself says. */
const PLATE_WORDS = { late: T('Something is late', 'هناك مهمة متأخرة'), help: T('Needs help', 'يحتاج مساعدة'), cooking: T('Cooking', 'يعمل الآن'), new: T('Ready to start', 'جاهز للبدء'), served: T('Clean plate, all served', 'طبق نظيف، تم كل شيء'), empty: T('Empty plate', 'طبق فارغ') };
export const plateWord = (state, lang) => PLATE_WORDS[state][lang === 'ar' ? 'ar' : 'en'];

/** Today as YYYY-MM-DD on this person's clock. */
export const dayOf = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
/** Whole days from today to a date (negative = past), or null. */
export function daysTo(due, today) {
  const p = (s) => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(s || ''); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN; };
  const n = (p(due) - p(today)) / 864e5; return Number.isFinite(n) ? n : null;
}
const isTask = (t) => t.kind === 'task';
/** The state shown for a task: its status, or 'late' when its date has passed and it isn't served. */
export function stateOf(t, today) {
  if (t.status === 'served') return 'served';
  const n = daysTo(t.due, today); return n !== null && n < 0 ? 'late' : t.status || 'new';
}
const arDays = (n) => (n === 1 ? 'يوم' : n === 2 ? 'يومين' : n <= 10 ? n + ' أيام' : n + ' يومًا');
/** "Today", "In 3 days", "2 days late" (also in Arabic); '' without a date. */
export function dueWords(due, today, lang) {
  const n = daysTo(due, today); if (n === null) return '';
  const ar = lang === 'ar';
  if (n === 0) return ar ? 'اليوم' : 'Today';
  if (n === 1) return ar ? 'غدًا' : 'Tomorrow';
  if (n < 0) return ar ? 'متأخرة ' + arDays(-n) : -n + (n === -1 ? ' day late' : ' days late');
  if (n <= 14) return ar ? 'بعد ' + arDays(n) : 'In ' + n + ' days';
  const [y, m, d] = due.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(ar ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short' });
}

const URGENCY = { late: 0, help: 1, cooking: 2, new: 3, served: 4 };
/** Most pressing first: late, needs help, cooking, not started, served; then the nearest date, then the oldest. */
export function byUrgency(list, today) {
  return [...list].sort((a, b) => URGENCY[stateOf(a, today)] - URGENCY[stateOf(b, today)]
    || String(a.due || '9999').localeCompare(String(b.due || '9999')) || (a.pos || 0) - (b.pos || 0) || String(a.created_at || '').localeCompare(String(b.created_at || '')));
}
/** One plate: its state (the most pressing task), the dish in the middle, the rest around it, notes and ideas beside it. */
export function plateView(plate, rows, today) {
  // the order on the plate: priority first, then the most pressing; the rim always shows the most pressing state
  const own = (rows || []).filter((t) => t.plate_id === plate.id);
  const pressing = byUrgency(own.filter(isTask), today), tasks = [...pressing].sort((a, b) => (b.priority || 0) - (a.priority || 0)), open = tasks.filter((t) => t.status !== 'served');
  const done = tasks.length - open.length;
  return { tasks, open, done, dish: open[0] || null, sides: open.slice(1),
    napkin: own.filter((t) => !isTask(t)).sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || ''))),
    state: open.length ? stateOf(pressing[0], today) : done ? 'served' : 'empty' };
}
/** Where are we now: how many tasks in each state, and the share served. */
export function whereNow(rows, today) {
  const tasks = (rows || []).filter(isTask), by = { served: 0, cooking: 0, new: 0, help: 0, late: 0 };
  tasks.forEach((t) => { by[stateOf(t, today)]++; });
  return { total: tasks.length, by, pct: tasks.length ? Math.round(by.served / tasks.length * 100) : 0 };
}

/** "I'll take it": a task that needs help, on someone else's plate, for a person who has a plate of their own. */
export const canTake = (t, mine) => !!mine && isTask(t) && t.status === 'help' && t.plate_id !== mine.id;

/* ---------- links ---------- */
/** A web address that is safe to open ("dorma.com/a" gets https://), or ''. */
export function safeUrl(s) {
  let v = String(s || '').trim(); if (!v || /\s/.test(v)) return '';
  if (!/^[a-z][a-z0-9+.-]*:/i.test(v)) { if (!/^[\w-]+(\.[\w-]+)+([/?#]|$)/.test(v)) return ''; v = 'https://' + v; }
  try { const u = new URL(v); return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : ''; } catch { return ''; }
}
/** "Google photos https://…" → { url, label }; null when there is no address in it. */
export function readLink(text) {
  const parts = String(text || '').trim().split(/\s+/), i = parts.findIndex((p) => safeUrl(p)); if (i < 0) return null;
  const url = safeUrl(parts[i]), label = parts.filter((_, n) => n !== i).join(' ').slice(0, 120);
  return { url, label: label || new URL(url).hostname.replace(/^www\./, '') };
}
/** Text cut into plain pieces and web addresses, so a chat line can show them as links. */
export function linkParts(text) {
  const out = []; let at = 0; const s = String(text || '');
  for (const m of s.matchAll(/(https?:\/\/|www\.)[^\s<>"]+/gi)) {
    const raw = m[0].replace(/[.,;:!?)\]،؛؟]+$/, ''), url = safeUrl(raw); if (!url) continue;
    if (m.index > at) out.push({ text: s.slice(at, m.index) });
    out.push({ text: raw, url }); at = m.index + raw.length;
  }
  if (at < s.length) out.push({ text: s.slice(at) });
  return out;
}

/* ---------- files into the Library ---------- */
/** The Library kind of a stored file. */
export const libKind = (mime) => (/^image\//.test(mime) ? 'image' : /^video\//.test(mime) ? 'video' : mime === 'application/pdf' ? 'pdf' : '');
export const libIdFor = (file) => 'm-g' + String(file.id).replace(/-/g, '').slice(0, 14);
/**
 * Files on their way to the Library: every guest's file, and a team member's only when someone chose "Add to the
 * Library" (f.category). They arrive hidden: nothing sent here can appear on the site (by hand or through an automatic rule) before a team member approves it.
 * The same file always gets the same id, so two studios open at once can't add it twice.
 */
export function guestItems(cfg, files, rows, urlOf) {
  const cats = new Set((cfg.categories || []).map((c) => c && c.id)), have = new Set((cfg.media || []).map((m) => m && m.id));
  const task = new Map((rows || []).map((t) => [t.id, t])), out = [];
  (files || []).forEach((f) => {
    if (!f.ready || f.lib_id || (!f.guest && !f.category)) return;
    const on = task.get(f.task_id), t = f.category ? { category: f.category, title: on ? on.title : '' } : on, kind = libKind(f.mime); if (!t || !kind) return; // a link has no kind
    const id = libIdFor(f);
    out.push({ file: f.id, id, item: have.has(id) ? null : { id, label: String(f.name).replace(/\.[a-z0-9]{1,5}$/i, '').replace(/[-_]+/g, ' ').trim() || t.title, kind, assetId: f.path, url: urlOf(f.path),
      category: cats.has(t.category) ? t.category : cats.has('unclassified') ? 'unclassified' : ((cfg.categories || [])[0] || {}).id || '', tags: [], alt: '', bytes: f.bytes, hidden: true, fromGuest: true, added: f.created_at } });
  });
  return out;
}
/** 'open', 'off' or 'over' for a guest link. */
export const linkState = (l, now = Date.now()) => (l.off ? 'off' : Date.parse(l.expires_at) <= now ? 'over' : 'open');

/* ---------- notifications ---------- */
/**
 * What other people did since `since` (ISO time), newest first: { id, at, type, task, who, text }.
 * types: say (a chat line), pass (a task moved), status, add (a new task, note or idea), file (a guest's file).
 * Everyone sees everything: the board is one small team. mine = it is on this person's plate.
 */
export function newsSince(/** @type {any} */ { plates = [], tasks = [], notes = [], files = [] }, me, since) {
  const task = new Map(tasks.map((t) => [t.id, t])), my = plates.find((p) => p.user_id && p.user_id === me), out = [];
  const after = (at) => Date.parse(at) > (Date.parse(since) || 0);
  const add = (id, at, type, t, who, text, by) => { if (t && after(at)) out.push({ id, at, type, task: t, who, by, text, mine: !!my && t.plate_id === my.id }); };
  notes.forEach((n) => { if (n.user_id !== me) add('n' + n.id, n.created_at, n.kind === 'move' ? 'pass' : n.kind, task.get(n.task_id), n.author, n.text, n.user_id); });
  tasks.forEach((t) => { if (t.created_by !== me) add('t' + t.id, t.created_at, 'add', t, t.author, t.title, t.created_by); });
  files.forEach((f) => { if (f.guest && f.ready) add('f' + f.id, f.created_at, 'file', task.get(f.task_id) || (f.category ? { id: '', title: '', kind: 'guest' } : null), f.author, f.name); });
  return out.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}
/** One notification in words. */
export function newsWords(n, lang) {
  const ar = lang === 'ar', who = n.who || (n.type === 'file' ? (ar ? 'ضيف' : 'A guest') : ar ? 'أحدهم' : 'Someone'), t = '“' + n.task.title.slice(0, 80) + '”';
  if (n.type === 'say') return who + (ar ? ' كتب في ' : ' wrote on ') + t + ': ' + n.text.slice(0, 120);
  if (n.type === 'pass') return t + (ar ? ' انتقلت: ' : ' moved: ') + n.text;
  if (n.type === 'status') return who + ': ' + t + ' · ' + stateWord(n.text, lang);
  if (n.type === 'file' && !n.task.id) return who + (ar ? ' أضاف إلى المكتبة: ' : ' added to the Library: ') + n.text;
  if (n.type === 'file') return who + (ar ? ' أرسل ملفًا إلى ' : ' sent a file for ') + t;
  return who + (n.task.kind === 'task' ? (ar ? ' أضاف مهمة ' : ' added a task ') : n.task.kind === 'idea' ? (ar ? ' أضاف فكرة ' : ' added an idea ') : (ar ? ' ترك ملاحظة ' : ' left a note ')) + t;
}

/** A date in the board's language, whatever language the site is in. */
export const dateWords = (at, lang) => (isNaN(Date.parse(at)) ? '' : new Date(at).toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }));
/** "Omar → Ahmed" as the database writes it, in the board's language (Arabic names, and the arrow follows the reading direction). */
export function moveWords(text, plates, lang) {
  if (lang !== 'ar') return text;
  return String(text).split(' → ').map((n) => { const p = (plates || []).find((x) => x.name === n); return (p && p.name_ar) || n; }).join(' ← ');
}
/** The food a task is drawn as: always the same one for the same task. */
export const foodOf = (id, n) => { let x = 7; for (const c of String(id)) x = (x * 31 + c.charCodeAt(0)) >>> 0; return x % n; };
/** Where the side dishes sit around the middle one (up to 6): percent from the centre. */
export function sideSpot(i, n) { const a = -Math.PI / 2 + (i + (n % 2 ? 0 : 0.5)) * 2 * Math.PI / n; return { x: 50 + Math.cos(a) * 30.5, y: 50 + Math.sin(a) * 30.5 }; }
