/* ================= STUDIO › DISH OF THE DAY (طبق اليوم) =================
   A small game-like board for the team: one round plate per person, each task a food on exactly one plate. The band on
   the plate takes the colour of its most pressing task. On top, "Where are we now": one bar made of every task.
   Tap a food to open it; drag it (mouse) or use "On whose plate" to pass it on. Everything is in English and Arabic.
   Rules: dish.js. Saving: dishstore.ts. Sounds: dishsound.js. The guest's page: dishdrop.js.
   #dish opens the board alone, without the studio around it. */
import './dish.css';
import { h, reduce, plain, mediaUrl } from './core';
import { Store, allowed, media, scheduleSave, teamCall } from './store';
import { toast, categorySelect, Admin } from './admin';
import { askConfirm } from './confirmdlg';
import { optimizeImage } from './optimize';
import { dateWords, newsSince, ENGLISH_ON, STATUSES, PRIORITIES, priorityWord, stateWord, plateWord, stateOf, dueWords, dayOf, plateView, whereNow, readLink, linkParts, linkState, canTake, newsWords, moveWords, foodOf, sideSpot } from './dish';
import { Dish, canDish, loadDish, loadChat, addTask as addTask_, changeTask as changeTask_, takeTask as takeTask_, removeTask as removeTask_, say as say_, unsay as unsay_, savePlate, removePlate, saveSound, saveAvatar as saveAvatar_, toLibrary as toLibrary_, removeFile as removeFile_, fileGuests, addLink as addLink_, switchLink as switchLink_, news as news_, newsSeen as newsSeen_, newToPop, publicUrl } from './dishstore';
import { FOODS, ICON, CHILLI } from './dishart';
import { sendFile } from './dishsend';
import { play, soundOn, setSound, readClip, hasOwn } from './dishsound';
import { MOMENTS, CLIP_FILE, CLIP_SECS, newsSound, wavBytes } from './dishclip';
import { recordButton, canRecord } from './recorder';

const L = (en, ar) => ({ en, ar });
const W = {
  title: L('Dish of the Day', 'طبق اليوم'), now: L('Where are we now', 'أين نحن الآن'), served: L('served', 'تم تقديمها'), of: L('of', 'من'),
  noTasks: L('No tasks yet. Put the first one on a plate.', 'لا توجد مهام بعد. ضع أول مهمة على طبق.'),
  sound: L('Sounds', 'الأصوات'), ownSay: L('Your own notification sounds: 2 to 3 seconds each. Record them here, or upload an MP3. “Any notification” plays for everything without its own sound. A task can have its own sound too, inside the task.', 'أصواتك الخاصة للإشعارات: من ثانيتين إلى 3 ثوانٍ. سجّلها هنا أو ارفع ملف MP3. «أي إشعار» يعمل لكل ما ليس له صوت خاص. ويمكن أن يكون لكل مهمة صوتها من داخل المهمة.'),
  m_any: L('Any notification', 'أي إشعار'), m_urgent: L('An urgent task', 'مهمة عاجلة'), m_task: L('Sound of this task', 'صوت هذه المهمة'), usual: L('The usual notification sound', 'صوت الإشعار المعتاد'),
  m_help: L('Someone needs help', 'أحدهم يحتاج مساعدة'), m_mine: L('A task came to your plate', 'وصلت مهمة إلى طبقك'), m_serve: L('A task was served', 'تم تقديم مهمة'),
  builtIn: L('Built-in sound', 'الصوت الأساسي'), listen: L('Listen', 'استمع'), upSound: L('Upload a sound', 'رفع صوت'), newSound: L('Replace', 'استبدال'), oldSound: L('Back to the built-in sound', 'العودة إلى الصوت الأساسي'),
  r_record: L('Record', 'تسجيل'), r_wait: L('Opening the microphone…', 'جارٍ تشغيل الميكروفون…'), r_speak: L('Speak now (5 seconds at most)', 'تحدّث الآن (5 ثوانٍ كحد أقصى)'), r_stop: L('Stop', 'إيقاف'), r_cancel: L('Cancel', 'إلغاء'), r_making: L('One moment…', 'لحظة من فضلك…'), r_use: L('Use this one', 'استخدم هذا التسجيل'), r_again: L('Record again', 'سجّل مرة أخرى'), r_saving: L('Saving…', 'جارٍ الحفظ…'), r_listen: L('Your recording', 'تسجيلك'), r_name: L('Recording', 'تسجيل صوتي'),
  r_blocked: L('The microphone is not allowed for this site. Tap the icon beside the address, open Permissions, allow the Microphone, then press Record again.', 'الميكروفون غير مسموح لهذا الموقع. اضغط الأيقونة بجانب العنوان، ثم الأذونات، واسمح بالميكروفون، ثم اضغط تسجيل مرة أخرى.'), r_none: L('No microphone was found on this device.', 'لم يتم العثور على ميكروفون في هذا الجهاز.'), r_busy: L('Another app is using the microphone. Close it and press Record again.', 'تطبيق آخر يستخدم الميكروفون. أغلقه ثم اضغط تسجيل مرة أخرى.'), r_failed: L('That didn\'t work. Try again.', 'لم ينجح ذلك. حاول مرة أخرى.'), r_empty: L('Nothing was heard. Check the microphone and speak closer to it.', 'لم يُسمع أي صوت. تحقّق من الميكروفون وتحدّث بالقرب منه.'),
  sLong: L('Too long: 5 seconds at most.', 'الملف طويل: 5 ثوانٍ كحد أقصى.'), sBad: L("This file can't be read as a sound.", 'تعذرت قراءة هذا الملف كصوت.'), sSaved: L('Sound saved.', 'تم حفظ الصوت.'), on: L('on', 'مفعّلة'), off: L('off', 'متوقفة'), news: L('Notifications', 'الإشعارات'), noNews: L('Nothing new.', 'لا جديد.'), browser: L('Also show them on this device while the studio is open', 'إظهارها على هذا الجهاز أيضًا أثناء فتح الاستوديو'),
  blocked: L('This browser blocks notices from this site. Allow them in the browser\'s site settings.', 'المتصفح يمنع الإشعارات من هذا الموقع. اسمح بها من إعدادات الموقع في المتصفح.'),
  full: L('Board only', 'اللوحة فقط'), leave: L('Back to the studio', 'العودة إلى الاستوديو'), plates: L('Plates and people', 'الأطباق والأشخاص'),
  task: L('Task', 'مهمة'), note: L('Note', 'ملاحظة'), idea: L('Idea', 'فكرة'), addTask: L('Add a task…', 'أضف مهمة…'), addNote: L('Write a note…', 'اكتب ملاحظة…'), addIdea: L('Share an idea…', 'شارك فكرة…'), add: L('Add', 'إضافة'),
  you: L('you', 'أنت'), more: L('more', 'أخرى'), less: L('Show less', 'عرض أقل'), dish: L('Dish of the day', 'طبق اليوم'), close: L('Close', 'إغلاق'),
  status: L('Status', 'الحالة'), priority: L('Priority', 'الأولوية'), due: L('Expected date', 'التاريخ المتوقع'), whose: L('On whose plate', 'على طبق من'), folder: L('Library category for guests\' files', 'تصنيف المكتبة لملفات الضيوف'), unfiled: L('Unclassified', 'غير مصنّف'),
  about: L('Details', 'التفاصيل'), aboutHint: L('What is needed, specs, references…', 'المطلوب، المواصفات، المراجع…'), links: L('Links', 'الروابط'), linkHint: L('Paste a link, with a name if you like', 'الصق رابطًا، مع اسم إن أردت'), badLink: L('That doesn\'t look like a web address.', 'هذا لا يبدو رابطًا صحيحًا.'),
  files: L('Files', 'الملفات'), upload: L('Upload files', 'رفع ملفات'), uploading: L('Uploading…', 'جارٍ الرفع…'), offline: L('Uploads and guest links need the online studio.', 'الرفع وروابط الضيوف تحتاج الاستوديو المتصل بالإنترنت.'),
  from: L('from', 'من'), guest: L('guest', 'ضيف'), waiting: L('waiting to be checked', 'بانتظار المراجعة'), approve: L('Approve for use', 'اعتماد للاستخدام'), approveAll: L('Approve all', 'اعتماد الكل'), approved: L('Approved. They can now be picked for the site.', 'تم الاعتماد. يمكن الآن استخدامها في الموقع.'), takeOff: L('Take off this task (it stays in the Library)', 'إزالة من المهمة (يبقى في المكتبة)'),
  guests: L('Guest upload link', 'رابط رفع للضيوف'), guestsHint: L('Anyone with the link can add files for this task, and nothing else. They go to the Library and wait for approval. They can\'t see the Library or this board.', 'من لديه الرابط يمكنه إضافة ملفات لهذه المهمة فقط. تذهب إلى المكتبة وتنتظر الاعتماد. ولا يرى المكتبة ولا هذه اللوحة.'), guestMsg: L('Message for the guest (optional)', 'رسالة للضيف (اختيارية)'), make: L('Make a link', 'إنشاء رابط'), days: L('days', 'يومًا'), copy: L('Copy', 'نسخ'), copied: L('Link copied.', 'تم نسخ الرابط.'), until: L('until', 'حتى'), switchOff: L('Switch off', 'إيقاف'), switchOn: L('Switch on', 'تشغيل'), isOff: L('switched off', 'متوقف'), isOver: L('ended', 'انتهى'),
  chat: L('Notes and chat', 'الملاحظات والمحادثة'), chatHint: L('Write to the team…', 'اكتب للفريق…'), send: L('Send', 'إرسال'), remove: L('Remove', 'حذف'), toTask: L('Turn into a task', 'تحويل إلى مهمة'),
  fromGuests: L('From guests', 'من الضيوف'), take: L('I\'ll take it', 'سآخذها أنا'), took: L('It\'s on your plate now', 'أصبحت على طبقك'), quicker: L('Someone else took it first.', 'سبقك إليها شخص آخر.'), signOut: L('Sign out', 'تسجيل الخروج'), filesHint: L('Pictures, videos and PDFs, up to 25 MB each. They stay on this task.', 'صور وفيديو وملفات PDF، حتى 25 ميجابايت للملف. تبقى على هذه المهمة.'), toLib: L('Add to the Library…', 'أضف إلى المكتبة…'), inLib: L('in the Library', 'في المكتبة'), onWay: L('on its way to the Library', 'في الطريق إلى المكتبة'), addedLib: L('Added to the Library', 'أضيف إلى المكتبة'),
  tooBig: L('Over 25 MB. Send a smaller copy.', 'أكبر من 25 ميجابايت. أرسل نسخة أصغر.'), badKind: L('This kind of file can\'t be sent here.', 'لا يمكن إرسال هذا النوع من الملفات هنا.'),
  asGo: L('See as this person', 'شاهد كما يرى'), asSay: L('You see the board as', 'أنت ترى اللوحة كما يراها'), onlyLook: L('Only to look: nothing is saved.', 'للمشاهدة فقط، لا يُحفظ أي تغيير.'), asStop: L('Back to my board', 'العودة إلى لوحتي'),
  notYet: L('The board\'s tables aren\'t in the database yet. They arrive with the next database update from GitHub.', 'جداول اللوحة ليست في قاعدة البيانات بعد. ستصل مع التحديث القادم من GitHub.'), unread: L('The board couldn\'t be read. Check your connection and open it again.', 'تعذّرت قراءة اللوحة. تحقّق من الاتصال وافتحها مرة أخرى.'), keep: L('Keep', 'إبقاء'), sure: L('Delete or keep?', 'حذف أم إبقاء؟'),
  passed: L('Passed to', 'انتقلت إلى'), failed: L('That wasn\'t saved. Check your connection and try again.', 'لم يتم الحفظ. تحقّق من الاتصال وحاول مرة أخرى.'), oldBoard: L('Couldn\'t refresh the board. Showing the last version.', 'تعذّر تحديث اللوحة. هذه آخر نسخة.'),
  set: L('Set the table', 'جهّز المائدة'), setSay: L('Add one plate for each person. You can link each plate to their studio account now or later.', 'أضف طبقًا لكل شخص. يمكنك ربط كل طبق بحسابه في الاستوديو الآن أو لاحقًا.'), noPlates: L('No plates yet. The owner sets the table first.', 'لا توجد أطباق بعد. المالك يجهّز المائدة أولًا.'),
  name: L('Name', 'الاسم'), nameAr: L('Name in Arabic', 'الاسم بالعربية'), account: L('Studio account', 'حساب الاستوديو'), noAccount: L('No account yet', 'لا يوجد حساب بعد'), addPlate: L('Add a plate', 'إضافة طبق'), photo: L('Add photo', 'إضافة صورة'), newPhoto: L('Change photo', 'تغيير الصورة'), noPhoto: L('Remove photo', 'حذف الصورة'), badPhoto: L('That picture couldn\'t be read. Try a JPG or PNG.', 'تعذّرت قراءة الصورة. جرّب JPG أو PNG.'), hasFood: L('Pass on or remove what is on this plate first.', 'انقل أو احذف ما على هذا الطبق أولًا.'),
};
const V = { lang: '', filter: '', open: '', kinds: {}, all: {}, bell: false, plates: false, people: null, first: true, as: '' };
/* "See it as Ahmed" (the owner): the board as that person has it, only to look. Nothing is saved while V.as is set. */
const viewing = () => Dish.plates.find((p) => p.id === V.as) || null;
/* A board-only account (roles.js boardOnlyPerms) has no draft: folder names come from the published site. */
const CFG = () => Store.draft || Store.live || {};
let OUT = null; // Sign out, for those accounts
const own = () => Store.isOwner && !viewing();
const meId = () => { const p = viewing(); return p ? p.user_id || 'plate:' + p.id : Dish.me; };
const real = (fn, no = false) => (...a) => (viewing() ? Promise.resolve(no) : fn(...a));
const addTask = real(addTask_, null);
const changeTask = real(changeTask_);
const takeTask = real(takeTask_, 'failed');
const removeTask = real(removeTask_);
const say = real(say_);
const unsay = real(unsay_);
const saveAvatar = real(saveAvatar_);
const toLibrary = real(toLibrary_);
const removeFile = real(removeFile_);
const addLink = real(addLink_, null);
const switchLink = real(switchLink_);
const newsSeen = real(newsSeen_);
/** What that person would find under the bell: the last three days (when they last looked is kept on their own device). */
const news = () => (viewing() ? newsSince(Dish, meId(), new Date(Date.now() - 3 * 864e5).toISOString()) : news_());
const lang = () => { if (!ENGLISH_ON) return 'ar'; if (!V.lang) { try { V.lang = localStorage.getItem('dorma.dishLang') || ''; } catch { /* storage blocked */ } V.lang = V.lang === 'en' ? 'en' : 'ar'; } return V.lang; };
const w = (k) => W[k][lang()];
const today = () => dayOf();
const personOf = (id) => Dish.plates.find((p) => p.user_id && p.user_id === id);
const newsText = (n) => newsWords({ ...n, who: n.by && personOf(n.by) ? nameOf(personOf(n.by)) : n.who, text: n.type === 'pass' ? moveWords(n.text, Dish.plates, lang()) : n.text }, lang());
const nameOf = (p) => (lang() === 'ar' && p.name_ar) || p.name;
const plateOf = (t) => Dish.plates.find((p) => p.id === t.plate_id);
const food = (t) => FOODS[foodOf(t.id, FOODS.length)];
const edit = () => canDish();
const btn = (cls, label, icon, onclick, attrs = {}) => h('button', { type: 'button', class: cls, 'aria-label': label, title: label, html: icon, onclick, ...attrs });
/** The studio's own "delete or keep?" window, in the board's language. */
const ask = (en, ar, yes) => askConfirm({ msg: lang() === 'ar' ? ar : en, yesLabel: w('remove'), noLabel: w('keep'), title: lang() === 'ar' ? w('sure') : '', yes });
const fail = () => toast(w(viewing() ? 'onlyLook' : 'failed'));
let ROOT = null, SIG = '', T1 = 0;

export function panelDish(body, { signOut = null } = {}) {
  OUT = signOut;
  const el = h('div', { class: 'dsh' }); body.append(el); ROOT = el; SIG = ''; V.first = true; V.people = null; V.as = '';
  el.append(h('p', { class: 'dsh-wait', text: '…' }));
  const look = async (again) => {
    const ok = await loadDish(); if (ROOT !== el || !el.isConnected) return;
    if (!ok && !Dish.loaded) { el.textContent = ''; el.append(h('p', { class: 'dsh-wait', text: w(Dish.missing ? 'notYet' : 'unread') })); return; }
    if (!ok && !again) toast(w('oldBoard'));
    const went = await fileGuests(); if (went && Admin.hist) Admin.hist.settle();
    if (ROOT === el && el.isConnected) refresh();
  };
  void look(false);
  clearInterval(T1); T1 = setInterval(() => { if (!el.isConnected) { clearInterval(T1); return; } if (document.visibilityState === 'visible') void look(true); }, 20000);
}
/** Board only (#dish): the studio's own menus step aside. */
export function boardOnly(on) { document.querySelector('.adm')?.classList.toggle('dsh-only', on); }
const onlyBoard = () => !!document.querySelector('.adm.dsh-only');

const sig = () => JSON.stringify([Dish.plates, Dish.tasks, Dish.notes, Dish.files, Dish.links, today()]);
/** Draws what changed. Someone typing is never interrupted: their box waits until they are done. */
function refresh() {
  popNews();
  const s = sig(); if (s === SIG && ROOT.querySelector('.dsh-table,.dsh-set')) { drawBell(); return; }
  const a = document.activeElement, typing = a && ROOT.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);
  if (typing && a.closest('.dsh-sheet')) { drawChat(); drawFiles(); drawTable(); return; }
  if (typing && a.value) return;
  draw();
}
function draw() {
  const at = foods(), y = scrollY, el = ROOT; el.textContent = ''; el.lang = lang(); el.dir = lang() === 'ar' ? 'rtl' : 'ltr';
  el.append(head()); const as = viewing();
  if (as) el.append(h('div', { class: 'dsh-as', role: 'status' }, face(as, 'sm'), h('p', { text: w('asSay') + ' ' + nameOf(as) + '. ' + w('onlyLook') }), h('button', { type: 'button', class: 'dsh-b main', text: w('asStop'), onclick: () => { V.as = ''; V.open = ''; V.bell = false; draw(); } })));
  if (V.bell) el.append(bellBox());
  if (V.plates && own() || !Dish.plates.length) el.append(setTable());
  el.append(h('div', { class: 'dsh-board' }));
  drawTable(at);
  if (V.open) openSheet();
  scrollTo(0, y); SIG = sig();
}
function drawTable(at = foods()) {
  const box = ROOT.querySelector('.dsh-board'); if (!box) return; box.textContent = '';
  box.append(nowBar(), guestBox() || '', h('div', { class: 'dsh-table' }, ...Dish.plates.map(plateEl)));
  SIG = sig(); fly(at); V.first = false;
}

/* ---------- top ---------- */
function head() {
  const other = lang() === 'ar' ? 'English' : 'العربية';
  return h('header', { class: 'dsh-head' }, h('h2', { text: w('title') }),
    h('div', { class: 'dsh-tools' },
      ENGLISH_ON ? h('button', { type: 'button', class: 'dsh-lang', lang: lang() === 'ar' ? 'en' : 'ar', text: other, onclick: () => { V.lang = lang() === 'ar' ? 'en' : 'ar'; try { localStorage.setItem('dorma.dishLang', V.lang); } catch { /* storage blocked */ } draw(); } }) : null,
      h('span', { class: 'dsh-bell-at' }, bellBtn()),
      btn('dsh-ic', w('sound') + ': ' + (soundOn() ? w('on') : w('off')), soundOn() ? ICON.sound : ICON.mute, () => { setSound(!soundOn()); play('note'); draw(); }, { 'aria-pressed': String(soundOn()) }),
      own() ? btn('dsh-ic', w('plates'), ICON.plates, () => { V.plates = !V.plates; draw(); }, { 'aria-expanded': String(V.plates) }) : null,
      OUT ? btn('dsh-ic', w('signOut'), ICON.out, () => void OUT()) : btn('dsh-ic', onlyBoard() ? w('leave') : w('full'), onlyBoard() ? ICON.close : ICON.full, () => { boardOnly(!onlyBoard()); draw(); scrollTo(0, 0); })));
}
const bellBtn = () => { const n = news().length; return btn('dsh-ic', w('news') + (n ? ': ' + n : ''), ICON.bell + (n ? '<b class="dsh-n">' + (n > 99 ? '99+' : n) + '</b>' : ''), () => { V.bell = !V.bell; draw(); if (!V.bell) { newsSeen(); drawBell(); } }, { 'aria-expanded': String(V.bell) }); };
function drawBell() { const b = ROOT && ROOT.querySelector('.dsh-bell-at'); if (b) b.replaceChildren(bellBtn()); }
function bellBox() {
  const list = news(), N = window.Notification, box = h('section', { class: 'dsh-news', 'aria-label': w('news') });
  if (!list.length) box.append(h('p', { text: w('noNews') }));
  list.slice(0, 30).forEach((n) => box.append(h('button', { type: 'button', class: n.mine ? 'mine' : '', onclick: () => { V.bell = false; newsSeen(); V.open = n.task.id; draw(); } },
    h('i', { class: 'dsh-mini', html: food(n.task) }), h('span', { text: newsText(n) }), h('small', { text: when(n.at) }))));
  if (N) box.append(h('label', { class: 'dsh-check' }, h('input', { type: 'checkbox', checked: noticesOn(), disabled: N.permission === 'denied', onchange: async (e) => {
    const on = e.target.checked, ok = on && (N.permission === 'granted' || await N.requestPermission() === 'granted');
    try { localStorage.setItem('dorma.dishNotices', ok ? 'on' : 'off'); } catch { /* storage blocked */ } draw(); } }), N.permission === 'denied' ? w('blocked') : w('browser')));
  return box;
}
const noticesOn = () => { try { return !!window.Notification && Notification.permission === 'granted' && localStorage.getItem('dorma.dishNotices') === 'on'; } catch { return false; } };
/** New things from others: a small sound, and a notice from the browser when the person allowed it. */
function popNews() {
  const fresh = newToPop(); if (!fresh.length) return; if (!V.first) play(newsSound(fresh, hasOwn));
  if (!noticesOn() || document.visibilityState === 'visible' && ROOT && ROOT.isConnected) return;
  fresh.slice(0, 3).forEach((n) => { try { const x = new Notification(w('title'), { body: newsText(n), tag: 'dish-' + n.id }); x.onclick = () => { window.focus(); x.close(); }; } catch { /* phones without a service worker can't */ } });
}
/** For the studio's badge while another tab of the studio is open (admin.js watchBadges, every two minutes). */
export async function dishBadge() { if (!allowed('dish', 'view') || Store.siteId || !(await loadDish())) return 0; if (await fileGuests() && Admin.hist) Admin.hist.settle(); popNews(); return news().length; }
const when = (at) => { const d = new Date(at), same = dayOf(d) === today(); return same ? d.toLocaleTimeString(lang() === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString(lang() === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'short' }); };

/* ---------- where are we now ---------- */
function nowBar() {
  const now = whereNow(Dish.tasks, today()), order = ['served', 'cooking', 'new', 'help', 'late'];
  const tasks = Dish.tasks.filter((t) => t.kind === 'task').map((t) => [t, stateOf(t, today())]).sort((a, b) => order.indexOf(a[1]) - order.indexOf(b[1]));
  const box = h('section', { class: 'dsh-now', 'aria-label': w('now') }, h('h3', { text: w('now') }));
  if (!now.total) { box.append(h('p', { text: w('noTasks') })); return box; }
  box.append(h('p', { class: 'dsh-count' }, h('b', { text: String(now.by.served) }), ' ' + w('of') + ' ' + now.total + ' ' + w('served')),
    h('div', { class: 'dsh-bar' }, ...tasks.map(([t, s], i) => h('button', { type: 'button', class: 's-' + s, 'data-seg': t.id, style: '--i:' + i, title: t.title, 'aria-label': t.title + ', ' + stateWord(s, lang()), onclick: () => { V.open = t.id; play('tap'); openSheet(); } }))),
    h('div', { class: 'dsh-keys' }, ...order.filter((s) => now.by[s]).map((s) => h('button', { type: 'button', class: 's-' + s, 'aria-pressed': String(V.filter === s), onclick: () => { V.filter = V.filter === s ? '' : s; play('tap'); drawTable(); } },
      h('i'), h('b', { text: String(now.by[s]) }), ' ' + stateWord(s, lang())))));
  return box;
}

/* ---------- a plate ---------- */
const hot = (t) => (t.priority ? h('span', { class: 'dsh-hot', role: 'img', 'aria-label': priorityWord(t.priority, lang()), title: priorityWord(t.priority, lang()), html: CHILLI.repeat(t.priority) }) : null);
const initials = (p) => [...nameOf(p).trim()][0] || '?';
const face = (p, cls = '') => h('span', { class: 'dsh-face ' + cls, 'aria-hidden': 'true' }, p.avatar ? h('img', { src: p.avatar, alt: '' }) : initials(p));
function plateEl(p) {
  const v = plateView(p, Dish.tasks, today()), sides = v.sides.slice(0, 6), extra = v.sides.length - sides.length, mine = p.user_id ? p.user_id === meId() : p.id === V.as;
  const rows = [...v.open, ...v.tasks.filter((t) => t.status === 'served')].filter((t) => !V.filter || stateOf(t, today()) === V.filter), some = V.filter || V.all[p.id] ? rows : rows.filter((t, i) => i < 4 || canTake(t, myPlate()));
  const list = h('ul', { class: 'dsh-list' }, ...some.map((t) => { const s = stateOf(t, today()), n = Dish.notes.filter((x) => x.task_id === t.id && x.kind === 'say').length;
    return h('li', {}, h('button', { type: 'button', class: 's-' + s + (t === v.dish ? ' first' : ''), onclick: () => { V.open = t.id; play('tap'); openSheet(); } }, h('i', { title: stateWord(s, lang()) }), h('span', { dir: 'auto', text: t.title }), hot(t),
      n ? h('small', { class: 'dsh-c', html: ICON.chat, title: String(n) }, String(n)) : null, t.status === 'served' ? h('small', { text: stateWord('served', lang()) }) : t.due ? h('small', { class: s === 'late' ? 'late' : '', text: dueWords(t.due, today(), lang()) }) : null), takeBtn(t)); }));
  if (!V.filter && (V.all[p.id] ? rows.length > 4 : rows.length > some.length)) list.append(h('li', {}, h('button', { type: 'button', class: 'dsh-more', text: V.all[p.id] ? w('less') : '+' + (rows.length - some.length) + ' ' + w('more'), onclick: () => { V.all[p.id] = !V.all[p.id]; drawTable(); } })));
  return h('article', { class: 'dsh-plate s-' + v.state + (V.first ? ' in' : ''), 'data-plate': p.id, 'aria-label': nameOf(p) + ': ' + plateWord(v.state, lang()) },
    h('div', { class: 'dsh-dish' }, h('span', { class: 'dsh-band' }), h('span', { class: 'dsh-well' }),
      v.dish ? foodEl(v.dish, 'main') : v.state === 'served' ? h('span', { class: 'dsh-clean', 'aria-hidden': 'true' }) : null,
      ...sides.map((t, i) => { const at = sideSpot(i, sides.length); return foodEl(t, 'side', 'left:' + at.x.toFixed(1) + '%;top:' + at.y.toFixed(1) + '%'); }),
      extra > 0 ? h('span', { class: 'dsh-extra', text: '+' + extra }) : null),
    h('div', { class: 'dsh-name' }, mine && edit() ? photoBtn(p) : face(p), h('div', {}, h('h3', { dir: 'auto' }, nameOf(p), mine ? h('small', { text: ' (' + w('you') + ')' }) : null), h('p', { text: plateWord(v.state, lang()) + (v.tasks.length ? ' · ' + v.done + '/' + v.tasks.length : '') }))),
    rows.length ? list : null,
    v.napkin.length ? h('div', { class: 'dsh-napkins' }, ...v.napkin.slice(0, V.all[p.id] ? 99 : 4).map((t) => h('button', { type: 'button', class: 'is-' + t.kind, onclick: () => { V.open = t.id; play('tap'); openSheet(); } }, h('i', { html: t.kind === 'idea' ? ICON.idea : ICON.note, title: w(t.kind) }), h('span', { dir: 'auto', text: t.title })))) : null,
    edit() ? quick(p) : null);
}
function foodEl(t, place, style = '') {
  const s = stateOf(t, today()), b = h('button', { type: 'button', class: 'dsh-food ' + place + ' s-' + s + (V.filter && V.filter !== s ? ' dim' : ''), style, 'data-food': t.id, title: t.title, 'aria-label': t.title + ', ' + stateWord(s, lang()) + (t.due ? ', ' + dueWords(t.due, today(), lang()) : '') },
    h('span', { class: 'dsh-pic', html: food(t) }), hot(t), s === 'cooking' ? h('span', { class: 'dsh-steam', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')) : null, s === 'help' || s === 'late' ? h('b', { class: 'dsh-flag', 'aria-hidden': 'true', text: '!' }) : null);
  b.addEventListener('click', () => { if (b._dragged) { b._dragged = false; return; } V.open = t.id; play('tap'); openSheet(); });
  if (edit()) dragFood(b, t);
  return b;
}
/** Drag a food to another plate (mouse; on touch screens the page scrolls and "On whose plate" does it). */
function dragFood(b, t) {
  b.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' || e.button) return;
    const x0 = e.clientX, y0 = e.clientY; let on = null; const over = (ev) => document.elementsFromPoint(ev.clientX, ev.clientY).map((x) => x.closest('.dsh-plate')).find(Boolean) || null;
    const lit = (p) => ROOT.querySelectorAll('.dsh-plate.over').forEach((x) => { if (x !== p) x.classList.remove('over'); });
    const move = (ev) => { const dx = ev.clientX - x0, dy = ev.clientY - y0; if (!on && Math.hypot(dx, dy) < 8) return; on = true; b.classList.add('drag'); b.style.translate = 'calc(-50% + ' + dx + 'px) calc(-50% + ' + dy + 'px)'; const p = over(ev); lit(p); if (p && p.dataset.plate !== t.plate_id) p.classList.add('over'); };
    const up = (ev) => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (!on) return; b._dragged = true; setTimeout(() => { b._dragged = false; }, 50);
      const p = ev.type === 'pointerup' ? over(ev) : null; lit(null); if (p && p.dataset.plate !== t.plate_id) void pass(t, p.dataset.plate); else { b.classList.remove('drag'); b.style.translate = ''; } };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); e.preventDefault();
  });
}
/** Three kinds in one box: a task, a note or an idea. */
function quick(p) {
  const kind = V.kinds[p.id] || 'task', ask = { task: 'addTask', note: 'addNote', idea: 'addIdea' };
  const inp = h('input', { type: 'text', maxlength: 1000, dir: 'auto', enterkeyhint: 'done', placeholder: w(ask[kind]), 'aria-label': w(ask[kind]) + ' ' + nameOf(p) });
  const f = h('form', { class: 'dsh-quick', onsubmit: async (e) => { e.preventDefault(); const v = inp.value.trim(); if (!v || f._busy) return; f._busy = true;
    const t = await addTask(p.id, V.kinds[p.id] || 'task', v); f._busy = false; if (!t) { fail(); return; }
    inp.value = ''; play(t.kind === 'task' ? 'drop' : 'note'); drawTable(); ROOT.querySelector('[data-plate="' + p.id + '"] .dsh-quick input')?.focus({ preventScroll: true }); } },
  h('div', { class: 'dsh-kind', role: 'group' }, ...['task', 'note', 'idea'].map((k) => h('button', { type: 'button', 'aria-pressed': String(k === kind), text: w(k), onclick: () => { V.kinds[p.id] = k; const keep = inp.value, n = quick(p); f.replaceWith(n); const i = n.querySelector('input'); i.value = keep; i.focus({ preventScroll: true }); } }))),
  h('div', { class: 'dsh-line' }, inp, h('button', { type: 'submit', class: 'dsh-go', 'aria-label': w('add'), title: w('add'), html: ICON.plus })));
  return f;
}

/* ---------- movement ---------- */
function foods() { const m = new Map(); if (ROOT) ROOT.querySelectorAll('[data-food]').forEach((e) => { const r = e.getBoundingClientRect(); if (r.width) m.set(e.dataset.food, { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, html: e.querySelector('.dsh-pic').innerHTML }); }); return m; }
/** Every food glides from where it was; new ones drop in; served ones hop onto the bar. */
function fly(before) {
  if (reduce || !before.size || !ROOT.animate) return;
  ROOT.querySelectorAll('[data-food]').forEach((e) => { const a = before.get(e.dataset.food), r = e.getBoundingClientRect(), pic = e.querySelector('.dsh-pic');
    if (!a) { pic.animate([{ transform: 'translateY(-140px) rotate(-25deg)', opacity: 0 }, { transform: 'none', opacity: 1, offset: .6 }, { transform: 'translateY(-10px)' }, { transform: 'none' }], { duration: 560, easing: 'ease-out' }); return; }
    const dx = a.x - (r.x + r.width / 2), dy = a.y - (r.y + r.height / 2); if (Math.hypot(dx, dy) < 2 && Math.abs(a.w - r.width) < 2) return;
    pic.animate([{ transform: `translate(${dx}px,${dy}px) scale(${a.w / r.width})` }, { transform: `translate(${dx * .4}px,${dy * .4 - Math.min(90, Math.abs(dx) * .25)}px) scale(1.08) rotate(${dx > 0 ? -8 : 8}deg)` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.3,.7,.3,1)' }); });
  before.forEach((a, id) => { if (ROOT.querySelector('[data-food="' + id + '"]')) return; const seg = ROOT.querySelector('.dsh-bar .s-served[data-seg="' + id + '"]'); if (!seg) return;
    const r = seg.getBoundingClientRect(), g = h('span', { class: 'dsh-ghost', html: a.html, style: `left:${a.x - a.w / 2}px;top:${a.y - a.w / 2}px;width:${a.w}px;height:${a.w}px` }); ROOT.append(g);
    const dx = r.x + r.width / 2 - a.x, dy = r.y + r.height / 2 - a.y;
    g.animate([{ transform: 'none' }, { transform: 'translateY(-26px) scale(1.15)', offset: .25 }, { transform: `translate(${dx}px,${dy}px) scale(.12)` }], { duration: 760, easing: 'cubic-bezier(.4,0,.3,1)' }).onfinish = () => { g.remove(); seg.classList.add('pop'); }; setTimeout(() => g.remove(), 1200); });
}
async function change(t, patch, sound) {
  const go = changeTask(t, patch); if (sound) play(sound); drawTable(); drawStatus();
  if (!(await go)) { fail(); drawTable(); drawStatus(); return false; }
  if (patch.status || patch.plate_id) { await loadChat(t.id); drawChat(); }
  SIG = sig(); return true;
}
const myPlate = () => viewing() || Dish.plates.find((p) => p.user_id && p.user_id === Dish.me);
/** On a task that needs help, for the others: one press and it is theirs. */
const takeBtn = (t) => (edit() && canTake(t, myPlate()) ? h('button', { type: 'button', class: 'dsh-take', text: w('take'), 'aria-label': w('take') + ': ' + t.title, onclick: () => void take(t) }) : null);
async function take(t) {
  const why = await takeTask(t, myPlate().id); if (why === 'gone') { toast(w('quicker')); await loadDish(); } else if (why) { fail(); return; } else { play('pass'); toast(w('took')); }
  drawTable(); if (V.open === t.id) openSheet(); if (!why) { await loadChat(t.id); drawChat(); SIG = sig(); }
}
const pass = async (t, plate_id) => { if (await change(t, { plate_id }, 'pass')) { const p = plateOf(t); if (p) toast(w('passed') + ' ' + nameOf(p)); } };

/* ---------- one task, note or idea ---------- */
const current = () => Dish.tasks.find((t) => t.id === V.open);
let back = null, saves = {};
/** Text boxes save a moment after the last letter, and at once when the window closes. */
function later(t, key, value) { const k = t.id + key; clearTimeout(saves[k]?.t); const run = async () => { delete saves[k]; if (!(await changeTask(t, { [key]: value }))) fail(); else drawTable(); }; saves[k] = { run, t: setTimeout(run, 700) }; }
function closeSheet() { Object.values(saves).forEach((s) => { clearTimeout(s.t); void s.run(); }); V.open = ''; ROOT.querySelectorAll('.dsh-sheet,.dsh-scrim').forEach((x) => x.remove()); document.removeEventListener('keydown', onKey); if (back && back.isConnected) back.focus({ preventScroll: true }); else ROOT.querySelector('.dsh-head button')?.focus({ preventScroll: true }); back = null; }
const onKey = (e) => { if (!ROOT || !ROOT.isConnected) { document.removeEventListener('keydown', onKey); return; } if (e.key === 'Escape' && !document.querySelector('.cdlg')) closeSheet(); };
const part = (cls, label, ...kids) => h('section', { class: cls }, h('h4', { text: label }), ...kids);
/** The Library's categories in the board's language, Unclassified first (first = the words for "none chosen"). */
function catSelect(value, first, onChange) {
  const s = categorySelect(value, onChange, { cfg: CFG(), allLabel: first });
  [...s.options].forEach((o) => { const c = (CFG().categories || []).find((x) => x.id === o.value); if (!c) return; if (o.value === 'unclassified') { o.text = w('unfiled'); s.options[0].after(o); } else if (lang() === 'ar' && c.label && c.label.ar) o.text = o.text.replace(plain(c.label), c.label.ar); });
  return s;
}
function openSheet() {
  const t = current(); if (!t) { V.open = ''; return; }
  const had = ROOT.querySelector('.dsh-sheet'), a = document.activeElement; ROOT.querySelectorAll('.dsh-sheet,.dsh-scrim').forEach((x) => x.remove()); if (!had && a && a !== document.body) back = a;
  const can = edit(), ro = can ? {} : { readonly: true }, isTask = t.kind === 'task';
  const title = h('textarea', { class: 'dsh-title', rows: 1, maxlength: 1000, dir: 'auto', 'aria-label': w(t.kind), oninput: (e) => { e.target.value = e.target.value.replace(/\n/g, ' '); grow(e.target); if (e.target.value.trim()) later(t, 'title', e.target.value.trim()); }, ...ro }); title.value = t.title;
  const about = h('textarea', { rows: 3, maxlength: 8000, dir: 'auto', placeholder: w('aboutHint'), 'aria-label': w('about'), oninput: (e) => { grow(e.target); later(t, 'about', e.target.value); }, ...ro }); about.value = t.about;
  const due = h('input', { type: 'date', value: t.due || '', disabled: !can, onchange: (e) => void change(t, { due: e.target.value || null }) });
  const who = h('div', { class: 'dsh-who', role: 'group', 'aria-label': w('whose') }, ...Dish.plates.map((p) => h('button', { type: 'button', disabled: !can, 'data-to': p.id, onclick: () => { if (p.id !== t.plate_id) void pass(t, p.id); } }, face(p, 'sm'), h('span', { dir: 'auto', text: nameOf(p) }))));
  const sheet = h('aside', { class: 'dsh-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': t.title },
    h('div', { class: 'dsh-top' }, h('i', { class: 'dsh-mini big is-' + t.kind, html: isTask ? food(t) : t.kind === 'idea' ? ICON.idea : ICON.note }), title, btn('dsh-ic dark', w('close'), ICON.close, closeSheet)),
    isTask ? part('dsh-st', w('status'), h('div', { class: 'dsh-status', role: 'group', 'aria-label': w('status') }, ...STATUSES.map(([s]) => h('button', { type: 'button', class: 's-' + s, 'data-s': s, disabled: !can, onclick: () => { if (s !== t.status) void change(t, { status: s }, s === 'served' ? 'serve' : s === 'help' ? 'help' : 'drop'); } }, h('i'), stateWord(s, lang())))), h('p', { class: 'dsh-late', role: 'status' }))
      : can ? h('button', { type: 'button', class: 'dsh-b main', text: w('toTask'), onclick: async () => { if (await change(t, { kind: 'task' }, 'drop')) openSheet(); } }) : null,
    takeBtn(t),
    part('dsh-w', w('whose'), who),
    isTask ? part('dsh-pr', w('priority'), h('div', { class: 'dsh-prio', role: 'group', 'aria-label': w('priority') }, ...PRIORITIES.map((_, n) => h('button', { type: 'button', 'data-p': n, disabled: !can, onclick: () => { if (n !== (t.priority || 0)) void change(t, { priority: n }, 'drop'); } }, h('span', { class: 'dsh-hot', html: CHILLI.repeat(n) }), priorityWord(n, lang()))))) : null,
    isTask ? h('div', { class: 'dsh-two' }, h('label', {}, h('span', { text: w('due') }), due)) : null,
    isTask ? part('dsh-ab', w('about'), about) : null,
    part('dsh-links', w('links'), h('div', { class: 'dsh-linkbox' })),
    isTask ? part('dsh-files', w('files'), h('div', { class: 'dsh-filebox' })) : null,
    isTask && own() ? taskSound(t) : null,
    isTask && can ? part('dsh-guests', w('guests'), h('div', { class: 'dsh-guestbox' })) : null,
    part('dsh-chat', w('chat'), h('div', { class: 'dsh-says', 'aria-live': 'polite' }), can ? chatForm(t) : null),
    h('p', { class: 'dsh-by' }, h('bdi', { text: t.author }), t.author ? ' · ' : '', h('bdi', { text: dateWords(t.created_at, lang()) })),
    can ? h('button', { type: 'button', class: 'dsh-b quiet', html: ICON.bin, onclick: () => ask('Remove "' + t.title + '" with its chat and files? Files already in the Library stay there.', 'حذف "' + t.title + '" مع محادثته وملفاته؟ ما أضيف إلى المكتبة يبقى فيها.', async () => { if (!(await removeTask(t))) { fail(); return; } closeSheet(); drawTable(); }) }, w('remove')) : null);
  ROOT.append(h('div', { class: 'dsh-scrim', onclick: closeSheet }), sheet);
  if (had) sheet.classList.add('still');
  document.removeEventListener('keydown', onKey); document.addEventListener('keydown', onKey);
  [title, about].forEach(grow); drawStatus(); drawLinks(); drawFiles(); drawGuests(); drawChat();
  if (!had) { sheet.querySelector('.dsh-top button').focus({ preventScroll: true }); void loadChat(t.id).then(() => { if (V.open === t.id) { SIG = sig(); drawChat(); } }); }
}
const grow = (el) => { el.style.height = 'auto'; if (el.scrollHeight) el.style.height = el.scrollHeight + 2 + 'px'; };
const inSheet = (sel) => (ROOT ? ROOT.querySelector('.dsh-sheet ' + sel) : null);
function drawStatus() {
  const t = current(); if (!t || !inSheet('.dsh-top')) return;
  ROOT.querySelectorAll('.dsh-status [data-s]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.s === t.status)));
  ROOT.querySelectorAll('.dsh-prio [data-p]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.p === (t.priority || 0))));
  ROOT.querySelectorAll('.dsh-who [data-to]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.to === t.plate_id)));
  const l = inSheet('.dsh-late'); if (l) l.textContent = stateOf(t, today()) === 'late' ? dueWords(t.due, today(), lang()) : '';
}
const aLink = (url, text) => h('a', { href: url, target: '_blank', rel: 'noopener noreferrer', dir: 'auto', text });
function drawLinks() {
  const t = current(), box = inSheet('.dsh-linkbox'); if (!t || !box) return; box.textContent = '';
  (t.links || []).forEach((l, i) => { const r = readLink(l.url); if (!r) return; box.append(h('p', { class: 'dsh-link' }, h('i', { html: ICON.link }), aLink(r.url, l.label || r.label), edit() ? btn('dsh-x', w('remove'), ICON.close, () => void change(t, { links: t.links.filter((_, n) => n !== i) }).then(drawLinks)) : null)); });
  if (!edit()) return;
  const inp = h('input', { type: 'text', dir: 'auto', placeholder: w('linkHint'), 'aria-label': w('linkHint'), maxlength: 1500 });
  box.append(h('form', { class: 'dsh-line', onsubmit: (e) => { e.preventDefault(); if (!inp.value.trim()) return; const l = readLink(inp.value); if (!l) { toast(w('badLink')); return; } void change(t, { links: [...(t.links || []), l].slice(0, 40) }).then(drawLinks); } }, inp, h('button', { type: 'submit', class: 'dsh-go', 'aria-label': w('add'), html: ICON.plus })));
}

/* ---------- files: they stay on the task; adding one to the Library is a choice ---------- */
const libItem = (f) => f.lib_id && (CFG().media || []).find((m) => m.id === f.lib_id);
const canLib = () => !viewing() && allowed('library', 'edit') && !!media();
/** Files go to the task through the edge function "dish-drop". */
async function sendAll(t, list) {
  let bad = '';
  for (const f of list) { const code = await sendFile(f, { start: { action: 'member-start', task: t.id }, done: { action: 'member-done' } }).catch(() => 'net'); if (code) bad = code; }
  await loadDish(); if (bad) toast(w(bad === 'big' ? 'tooBig' : bad === 'kind' ? 'badKind' : 'failed')); else play('drop');
}
/** "Add to the Library…": the person picks a category. Without Library rights it waits there for approval. */
const libPick = (f) => { const s = catSelect('', w('toLib'), async (v) => { if (!v) return; s.disabled = true; if (!(await toLibrary(f, v))) { fail(); drawFiles(); return; }
  if (canLib()) { await fileGuests(); const m = libItem(f); if (m) { m.hidden = false; delete m.fromGuest; scheduleSave(); if (Admin.hist) Admin.hist.settle(); toast(w('addedLib')); } } play('drop'); SIG = sig(); drawFiles(); }); s.className = 'dsh-lib'; s.setAttribute('aria-label', w('toLib')); return s; };
function drawFiles() {
  const t = current(), box = inSheet('.dsh-filebox'); if (!t || !box || box._busy) return; box.textContent = '';
  const files = Dish.files.filter((f) => f.task_id === t.id && f.ready), wait = files.map(libItem).filter((m) => m && m.fromGuest && m.hidden);
  const ok = (list) => { if (viewing()) { fail(); return; } list.forEach((m) => { m.hidden = false; delete m.fromGuest; }); scheduleSave(); play('drop'); toast(w('approved')); drawFiles(); };
  if (files.length) box.append(h('div', { class: 'dsh-grid' }, ...files.map((f) => { const m = libItem(f), url = (m && mediaUrl(m)) || publicUrl(f.path), held = m && m.fromGuest && m.hidden;
    return h('figure', {}, h('a', { href: url, target: '_blank', rel: 'noopener noreferrer', title: f.name }, /^image\//.test(f.mime) ? h('img', { src: url, alt: f.name, loading: 'lazy' }) : h('span', { class: 'dsh-doc', html: ICON.file }, h('b', { text: f.mime === 'application/pdf' ? 'PDF' : 'Video' }))),
      h('figcaption', {}, h('span', { dir: 'auto', text: f.name }), h('small', { dir: 'auto', text: (f.author || (f.guest ? w('guest') : '')) + (f.guest && f.author ? ' (' + w('guest') + ')' : '') + (held ? ' · ' + w('waiting') : m && !m.hidden ? ' · ' + w('inLib') : f.category && !f.guest ? ' · ' + w('onWay') : '') }),
        held && canLib() ? h('button', { type: 'button', class: 'dsh-b sm', text: w('approve'), onclick: () => ok([m]) }) : null, edit() && !f.lib_id && !f.guest && !f.category ? libPick(f) : null),
      edit() ? btn('dsh-x', w(f.lib_id ? 'takeOff' : 'remove'), ICON.close, () => { const go = async () => { if (!(await removeFile(f))) fail(); SIG = sig(); drawFiles(); }; if (f.lib_id) void go(); else ask('Delete "' + f.name + '"?', 'حذف "' + f.name + '"؟', go); }) : null); })));
  if (wait.length > 1 && canLib()) box.append(h('button', { type: 'button', class: 'dsh-b', text: w('approveAll') + ' (' + wait.length + ')', onclick: () => ok(wait) }));
  if (!edit()) return;
  if (Store.mode !== 'db') { box.append(h('p', { class: 'dsh-hint', text: w('offline') })); return; }
  const inp = h('input', { type: 'file', multiple: true, hidden: true, accept: 'image/*,video/mp4,video/webm,video/quicktime,application/pdf' });
  const b = h('button', { type: 'button', class: 'dsh-b', text: w('upload'), onclick: () => { if (viewing()) fail(); else inp.click(); } });
  inp.addEventListener('change', async () => { const list = [...inp.files]; inp.value = ''; if (!list.length) return; box._busy = true; b.disabled = true; b.textContent = w('uploading');
    await sendAll(t, list); box._busy = false; SIG = ''; drawFiles(); });
  box.append(h('div', { class: 'dsh-up' }, inp, b, h('p', { class: 'dsh-hint', text: w('filesHint') })));
}

/* ---------- what signed-in guests sent to a category: pictures wait for approval, links until taken off ---------- */
function guestBox() {
  if (!canLib() || !Store.draft) return null;
  const mine = Dish.files.filter((f) => !f.task_id && f.ready), wait = mine.filter((f) => { const m = libItem(f); return m && m.fromGuest && m.hidden; }), links = mine.filter((f) => f.url); if (!wait.length && !links.length) return null;
  const catName = (id) => { const c = (CFG().categories || []).find((x) => x.id === id); return !c || id === 'unclassified' ? w('unfiled') : (lang() === 'ar' && c.label && c.label.ar) || plain(c.label); }, say = (f) => (f.author || w('guest')) + ' · ' + catName(f.category);
  const ok = (list) => { list.forEach((f) => { const m = libItem(f); m.hidden = false; delete m.fromGuest; }); scheduleSave(); play('drop'); toast(w('approved')); drawTable(); };
  return h('section', { class: 'dsh-now dsh-from', 'aria-label': w('fromGuests') }, h('h3', { text: w('fromGuests') }),
    wait.length ? h('div', { class: 'dsh-grid' }, ...wait.map((f) => { const m = libItem(f), url = mediaUrl(m) || publicUrl(f.path); return h('figure', {}, h('a', { href: url, target: '_blank', rel: 'noopener noreferrer', title: f.name }, h('img', { src: url, alt: f.name, loading: 'lazy' })),
      h('figcaption', {}, h('small', { dir: 'auto', text: say(f) }), h('button', { type: 'button', class: 'dsh-b sm', text: w('approve'), onclick: () => ok([f]) }))); })) : null,
    wait.length > 1 ? h('button', { type: 'button', class: 'dsh-b', text: w('approveAll') + ' (' + wait.length + ')', onclick: () => ok(wait) }) : null,
    ...links.map((f) => { const r = readLink(f.url); return r && h('p', { class: 'dsh-link' }, h('i', { html: ICON.link }), aLink(r.url, f.name || r.label), h('small', { dir: 'auto', text: say(f) }), btn('dsh-x', w('takeOff'), ICON.close, async () => { if (!(await removeFile(f))) fail(); drawTable(); })); }));
}

/* ---------- guest links ---------- */
const linkUrl = (l) => location.origin + location.pathname + '#drop/' + l.token;
async function copyText(s) { try { await navigator.clipboard.writeText(s); toast(w('copied')); } catch { window.prompt(w('copy'), s); } }
function drawGuests() {
  const t = current(), box = inSheet('.dsh-guestbox'); if (!t || !box) return; box.textContent = '';
  box.append(h('p', { class: 'dsh-hint', text: Store.mode === 'db' ? w('guestsHint') : w('offline') })); if (Store.mode !== 'db') return;
  Dish.links.filter((l) => l.task_id === t.id).forEach((l) => { const s = linkState(l), n = Dish.files.filter((f) => f.link_id === l.id && f.ready).length;
    box.append(h('div', { class: 'dsh-glink is-' + s }, h('span', {}, h('b', { dir: 'auto', text: l.message || w('guests') }), h('small', { text: (s === 'open' ? w('until') + ' ' + dateWords(l.expires_at, lang()) : s === 'off' ? w('isOff') : w('isOver')) + ' · ' + n + '/' + l.max_files })),
      s === 'open' ? h('button', { type: 'button', class: 'dsh-b sm main', text: w('copy'), onclick: () => void copyText(linkUrl(l)) }) : null,
      s !== 'over' ? h('button', { type: 'button', class: 'dsh-b sm', text: s === 'off' ? w('switchOn') : w('switchOff'), onclick: async () => { if (!(await switchLink(l, s !== 'off'))) fail(); drawGuests(); } }) : null)); });
  const cat = catSelect(t.category === 'unclassified' ? '' : t.category, w('unfiled'), (v) => void change(t, { category: v })); if (cat.querySelector('[value=unclassified]')) cat.querySelector('[value=unclassified]').remove(); cat.setAttribute('aria-label', w('folder'));
  box.append(h('label', { class: 'dsh-gcat' }, h('span', { class: 'dsh-hint', text: w('folder') }), cat));
  const msg = h('input', { type: 'text', dir: 'auto', maxlength: 1000, placeholder: w('guestMsg'), 'aria-label': w('guestMsg') }), days = h('select', { 'aria-label': w('until') }, ...[7, 14, 30, 90].map((d) => h('option', { value: d, selected: d === 14, text: d + ' ' + w('days') })));
  const go = h('button', { type: 'button', class: 'dsh-b', text: w('make'), onclick: async () => { go.disabled = true; const l = await addLink(t.id, msg.value, +days.value); if (!l) { go.disabled = false; fail(); return; } drawGuests(); await copyText(linkUrl(l)); } });
  box.append(h('div', { class: 'dsh-make' }, msg, days, go));
}

/* ---------- chat ---------- */
function chatForm(t) {
  const box = h('textarea', { rows: 1, maxlength: 4000, dir: 'auto', placeholder: w('chatHint'), 'aria-label': w('chatHint'), oninput: (e) => grow(e.target), onkeydown: (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer:fine)').matches) { e.preventDefault(); f.requestSubmit(); } } });
  const f = h('form', { class: 'dsh-line', onsubmit: async (e) => { e.preventDefault(); const v = box.value.trim(); if (!v || f._busy) return; f._busy = true; const ok = await say(t.id, v); f._busy = false; if (!ok) { fail(); return; } box.value = ''; grow(box); play('tap'); drawChat(); SIG = ''; } }, box, h('button', { type: 'submit', class: 'dsh-go', 'aria-label': w('send'), title: w('send'), html: ICON.send }));
  return f;
}
function drawChat() {
  const t = current(), box = inSheet('.dsh-says'); if (!t || !box) return; box.textContent = '';
  Dish.notes.filter((n) => n.task_id === t.id).forEach((n) => { const mine = n.user_id === meId(), p = personOf(n.user_id), who = p ? nameOf(p) : n.author;
    if (n.kind !== 'say') { box.append(h('p', { class: 'dsh-log' }, who ? h('bdi', { text: who }) : null, who ? ': ' : '', h('bdi', { text: n.kind === 'status' ? stateWord(n.text, lang()) : moveWords(n.text, Dish.plates, lang()) }), ' · ', h('bdi', { text: when(n.created_at) }))); return; }
    box.append(h('div', { class: 'dsh-say' + (mine ? ' mine' : '') }, p ? face(p, 'sm') : null, h('div', {}, h('small', {}, h('bdi', { text: who }), ' · ', h('bdi', { text: when(n.created_at) })), h('p', { dir: 'auto' }, ...linkParts(n.text).map((x) => (x.url ? aLink(x.url, x.text) : x.text)))),
      edit() && (mine || own()) ? btn('dsh-x', w('remove'), ICON.close, async () => { if (!(await unsay(n))) fail(); drawChat(); }) : null)); });
}

/* ---------- plates and people (the owner) ---------- */
/** A photo cut to a small square. It is kept with the plate, not in the public Library. */
async function squarePhoto(file) {
  const img = await createImageBitmap((await optimizeImage(file, { optimize: true, maxSide: 800, quality: .9, format: 'jpeg', keepPng: false })).file), n = Math.min(img.width, img.height), c = document.createElement('canvas'); c.width = c.height = 192;
  c.getContext('2d').drawImage(img, (img.width - n) / 2, (img.height - n) / 2, n, n, 0, 0, 192, 192); return c.toDataURL('image/jpeg', .85);
}
function photoBtn(p) {
  const inp = h('input', { type: 'file', accept: 'image/*', hidden: true }), b = h('button', { type: 'button', class: 'dsh-photo', title: p.avatar ? w('newPhoto') : w('photo'), 'aria-label': (p.avatar ? w('newPhoto') : w('photo')) + ': ' + nameOf(p), onclick: () => { if (viewing()) fail(); else inp.click(); } }, face(p, 'lg'), h('i', { html: ICON.camera }));
  inp.addEventListener('change', async () => { const f = inp.files[0]; if (!f) return; b.disabled = true; let src = ''; try { src = await squarePhoto(f); } catch { b.disabled = false; toast(w('badPhoto')); return; } if (!(await saveAvatar(p, src))) fail(); draw(); });
  return h('span', {}, inp, b);
}
function setTable() {
  const box = h('section', { class: 'dsh-set' }), own = Store.isOwner && !viewing();
  if (!own) { box.append(h('p', { text: w('noPlates') })); return box; }
  box.append(h('h3', { text: Dish.plates.length ? w('plates') : w('set') }), h('p', { text: w('setSay') }));
  if (!V.people && Store.mode === 'db') { V.people = []; void teamCall('list').then((r) => { V.people = r.ok ? r.members : []; if (!ROOT.querySelector('.dsh-set :focus')) draw(); }); }
  Dish.plates.forEach((p) => {
    const put = async (patch) => { if (!(await savePlate({ ...p, ...patch }))) fail(); drawTable(); };
    const acc = h('select', { 'aria-label': w('account'), onchange: (e) => void put({ user_id: e.target.value || null }) }, h('option', { value: '', text: w('noAccount') }), ...(V.people || []).filter((m) => m.role !== 'pricing' && (m.user_id === p.user_id || !Dish.plates.some((x) => x.user_id === m.user_id))).map((m) => h('option', { value: m.user_id, selected: m.user_id === p.user_id, text: m.name || m.email })));
    box.append(h('div', { class: 'dsh-prow' }, photoBtn(p), h('input', { type: 'text', value: p.name, maxlength: 60, 'aria-label': w('name'), onchange: (e) => { if (e.target.value.trim()) void put({ name: e.target.value }); else e.target.value = p.name; } }),
      h('input', { type: 'text', value: p.name_ar, maxlength: 60, dir: 'rtl', placeholder: w('nameAr'), 'aria-label': w('nameAr'), onchange: (e) => void put({ name_ar: e.target.value }) }), Store.mode === 'db' ? acc : null,
      p.user_id && p.user_id === Dish.me ? null : h('button', { type: 'button', class: 'dsh-b sm', text: w('asGo'), title: w('asSay') + ' ' + nameOf(p), onclick: () => { V.as = p.id; V.plates = false; V.open = ''; V.bell = false; draw(); scrollTo(0, 0); } }),
      p.avatar ? h('button', { type: 'button', class: 'dsh-b sm', text: w('noPhoto'), onclick: async () => { if (!(await saveAvatar(p, ''))) fail(); draw(); } }) : null,
      btn('dsh-x', w('remove') + ': ' + nameOf(p), ICON.close, () => { if (Dish.tasks.some((t) => t.plate_id === p.id)) { toast(w('hasFood')); return; } ask('Remove the plate of ' + nameOf(p) + '?', 'حذف طبق ' + nameOf(p) + '؟', async () => { if (!(await removePlate(p))) fail(); draw(); }); })));
  });
  const n = h('input', { type: 'text', maxlength: 60, dir: 'auto', placeholder: w('name'), 'aria-label': w('name') });
  box.append(h('form', { class: 'dsh-prow new', onsubmit: async (e) => { e.preventDefault(); if (!n.value.trim()) return; V.plates = true; if (!(await savePlate({ name: n.value, pos: Date.now() / 1000 }))) { fail(); return; } play('drop'); draw(); ROOT.querySelector('.dsh-prow.new input')?.focus(); } }, n, h('button', { type: 'submit', class: 'dsh-b main', text: w('addPlate') })));
  box.append(h('h3', { text: w('sound') }), h('p', { text: w('ownSay') }), ...MOMENTS.map((m) => soundRow(m)));
  return box;
}
const taskSound = (t) => { const row = soundRow(t.id, t, () => row.replaceWith(taskSound(t))); return row; };
/** One kind of notification, or one task (the owner's): listen, upload its own short clip, or go back to the usual sound. */
function soundRow(m, task = null, redraw = draw) {
  const own = Dish.sounds.find((x) => x.moment === m), name = w(task ? 'm_task' : 'm_' + m), general = !task && m !== 'any' && hasOwn('any'), usual = task || general ? w('usual') : w('builtIn');
  const inp = h('input', { type: 'file', accept: 'audio/*,.mp3,.m4a,.wav,.aac,.ogg', hidden: true }), up = h('button', { type: 'button', class: 'dsh-b sm', text: own ? w('newSound') : w('upSound'), 'aria-label': (own ? w('newSound') : w('upSound')) + ': ' + name, onclick: () => inp.click() });
  inp.addEventListener('change', async () => {
    const f = inp.files[0]; inp.value = ''; if (!f) return; up.disabled = true; let audio = '';
    try { if (f.size > CLIP_FILE) throw new Error('long'); audio = await readClip(f); } catch (e) { up.disabled = false; toast(w(e?.message === 'long' ? 'sLong' : 'sBad')); return; }
    if (!(await saveSound(m, { name: f.name, audio, task_id: task ? task.id : null }))) { up.disabled = false; fail(); return; }
    toast(w('sSaved')); play(m, true); redraw();
  });
  const words = Object.fromEntries(Object.keys(W).filter((k) => k.startsWith('r_')).map((k) => [k.slice(2), w(k)]));
  const rec = canRecord() ? recordButton({ words, name, cls: 'dsh-b sm', main: 'main', maxSecs: CLIP_SECS - .2,
    make: async (blob) => { try { const audio = await readClip(blob); return { audio, blob: new Blob([wavBytes(audio)], { type: 'audio/wav' }) }; } catch (e) { if (e?.message === 'empty') return null; throw e; } },
    use: async (take) => { if (!(await saveSound(m, { name: words.name, audio: take.audio, task_id: task ? task.id : null }))) return false; toast(w('sSaved')); redraw(); return true; } }) : null;
  return h('div', { class: 'dsh-prow dsh-srow', 'data-moment': m }, task && !own ? null : btn('dsh-ic', w('listen') + ': ' + name, ICON.sound, () => play(!own && general ? 'any' : m, true)), h('span', {}, h('b', { text: name }), h('small', { dir: 'auto', text: own ? own.name : usual })), inp, rec && rec.button, up,
    own ? btn('dsh-x', w('oldSound') + ': ' + name, ICON.close, () => ask('Go back to the built-in sound? Your clip is deleted.', 'العودة إلى الصوت الأساسي؟ سيُحذف ملفك.', async () => { if (!(await saveSound(m, null))) fail(); redraw(); })) : null, rec && rec.box);
}
