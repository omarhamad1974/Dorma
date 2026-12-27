/* ================= NEW SITE WIZARD · THE FIVE READY KITS (pure) =================
   Each kit is a whole small website in one site style (stylekit.js), so two kits never look alike:
   company = On the street, shop = On show, restaurant = On the cover, clinic = On the table, portfolio = On screen.
   A kit: id, type, name, hint, style, mode (the light or dark the site opens in), change (the page change, pagechange.js),
   colours (ink, panel, fg; accent and second until the brand gives its own; own = the style's paper, deep, ground, extra),
   fonts (ordinary text), slots (picture places the wizard maps to Library categories) and build(brand) → { pages, modals, flows }.
   Words in [brackets] are placeholders to replace. Nothing invents clients, numbers or results.
   "@slot" stands for the category a slot gets; sitekits.js buildFromKit swaps it. Tests: tests/sitekits.test.ts. */
import { sectionFromTemplate, blankSection } from './blocks';
import { applyPageTheme } from './pagethemes';

const rid = (p) => p + '-' + Math.random().toString(36).slice(2, 8);
const T = (en, ar) => ({ en, ar });
/** Placeholder words: shown on the site as written, so they are easy to spot and replace. */
const PH = (en, ar) => T('[' + en + ']', '[' + ar + ']');
const A = (type = 'none', target = '') => ({ type, target });
const go = (id) => A('page', id);
export const CONTACT = A('modal', 'md-contact');
const NONE = () => T('', '');
const B = (label = NONE(), action = A()) => ({ label, action });

/** A section from a template, with fresh words. Unknown template: a blank section of that type. */
export function S(tid, over = {}) {
  const base = sectionFromTemplate(tid) || { id: rid('s'), type: tid, ...blankSection(tid) };
  return Object.assign(base, over);
}
/** Pictures from a kit slot (smartfill.js). While its category is empty, the built-in scenes stand in. */
const AUTO = (slot, order = 'newest') => ({ on: true, category: '@' + slot, order, unusedFirst: true, kinds: 'image', every: false, stand: true });
const pics = (slot) => ({ autoPics: AUTO(slot, 'shuffle') });
/** The entries of a style's list: names, a line about each, and what it opens. */
const picks = (rows, action, label = NONE()) => ({ source: 'pick', category: '', items: rows.map(([title, text = NONE(), own]) => ({ title, text, media: '', label, action: own || action || A() })) });
const sheets = (rows) => ({ items: rows.map(([title, text, noPic]) => ({ title, text, media: '', button: B(), ...(noPic ? { noPic: true } : {}) })) });
const shelf = (slot, limit) => ({ source: 'library', categories: ['@' + slot], limit, photos: [], names: false });
const numbered = (n, en, ar, text, textAr) => Array.from({ length: n }, (_, i) => [PH(en + ' ' + (i + 1), ar + ' ' + (i + 1)), PH(text, textAr)]);
const card = (title, text, extra = {}) => ({ media: '', icon: '', kicker: '', title, text, tag: '', button: B(), whole: false, ...extra });
const cta = (title, label = T('Get in touch', 'تواصل معنا'), fresh = 'block') => S('cta', { title, button: B(label, CONTACT), fresh });
const faq = (rows, fresh) => S('faq', { fresh, items: rows });
const answer = PH('The answer', 'الإجابة');
/** Real words from real clients, to fill in (or hide). */
const quotes = () => S('quotes-3', { fresh: 'voice', items: [1, 2].map((n) => ({ quote: PH('The client\'s own words', 'كلمات العميل كما قالها'), name: PH('Client name ' + n, 'اسم العميل ' + n), role: PH('Company', 'الشركة') })) });
const people = (slot, n, role = PH('Role', 'المنصب'), over = {}) => S('team', { ...pics(slot), fresh: 'tall', items: Array.from({ length: n }, (_, i) => ({ media: '', name: PH('Name ' + (i + 1), 'الاسم ' + (i + 1)), role, text: '', link: B('') })), ...over });
const steps = (title, rows, fresh = 'bignum') => S('steps', { title, fresh, items: rows });
const page = (id, title, sections, nav = true) => ({ id, title, nav, layout: 'cinematic', sections });
const flow = (id, name, labels) => ({ id, name, separator: 'dots3', size: 'm', progress: false, display: 'row',
  items: labels.map(([en, ar, icon], i) => ({ id: id + '-' + (i + 1), kind: i === labels.length - 1 ? 'button' : 'text', label: T(en, ar), icon: icon || '', svg: '', showIndex: false, detail: '',
    action: i === labels.length - 1 ? CONTACT : A(), anim: null })) });
/** The contact pop-up every kit has (the site's main button opens it). */
const contactModal = (title) => ({ id: 'md-contact', name: 'Contact', type: 5, kicker: NONE(), title, text: NONE(), media: [], caption: [], flowId: 'f-kit',
  sections: [{ ...S('contact', { eyebrow: NONE(), title: NONE() }), anchor: 'start' }], more: B() });
/** Contact details as cards: filled from the wizard, or placeholders. */
function contactCards(b) {
  const items = [];
  items.push(card(T('Phone', 'الهاتف'), b.phone ? T(b.phone, b.phone) : PH('Phone number', 'رقم الهاتف'), { icon: 'i-phone', button: b.phone ? B(T('Call', 'اتصل'), A('call', b.phone)) : B() }));
  if (b.whatsapp) items.push(card(T('WhatsApp', 'واتساب'), T(b.whatsapp, b.whatsapp), { icon: 'i-whatsapp', button: B(T('Message us', 'راسلنا'), A('whatsapp', b.whatsapp)) }));
  items.push(card(T('Email', 'البريد الإلكتروني'), b.email ? T(b.email, b.email) : PH('Email address', 'البريد الإلكتروني'), { icon: 'i-mail', button: b.email ? B(T('Write to us', 'راسلنا'), A('email', b.email)) : B() }));
  items.push(card(T('Address', 'العنوان'), b.address ? T(b.address, b.address) : PH('Street, city', 'الشارع، المدينة'), { icon: 'i-store' }));
  return S('cards-4-icons', { eyebrow: NONE(), title: T('Find us', 'تجدنا هنا'), cols: Math.min(4, items.length), items });
}
/** The style's own contact part, with its form open. */
const write = (type, title, text = NONE()) => S(type, { eyebrow: NONE(), title, text, formOpen: true, showEmail: true });

/** The new site's own logo on a 3D object that carries none (nothing without a logo). */
const onIt = (b, part) => (b.logo ? { ['ARTWORK_' + part]: { media: b.logo, fit: 'contain', color: '#ffffff' } } : {});

/* ---------- the pages of each kit ---------- */
const company = (b) => [
  page('home', T('Home', 'الرئيسية'), [
    S('streetGate', { word: b.word, first: PH('Who you help, in one line', 'من تخدم، في سطر واحد'), eyebrow: NONE(), title: PH('Your main promise in one line', 'وعدك الرئيسي في سطر واحد'), text: PH('Who you help and how, in one sentence', 'من تخدم وكيف، في جملة واحدة'), button: B(T('Get in touch', 'تواصل معنا'), CONTACT), button2: B(T('Our services', 'خدماتنا'), go('services')), ...pics('hero') }),
    S('streetList', { eyebrow: NONE(), title: T('What we do', 'ماذا نقدّم'), text: NONE(), ...picks(numbered(5, 'Service', 'الخدمة', 'One line about it', 'سطر واحد عنها'), go('services')), ...pics('work') }),
    S('streetRoad', { eyebrow: NONE(), title: T('Recent work', 'أحدث الأعمال'), text: NONE(), ...shelf('work', 8) }),
    quotes(),
    cta(PH('An invitation to start', 'دعوة للبدء'), undefined, 'burst')]),
  page('services', T('Services', 'خدماتنا'), [
    S('streetHero', { eyebrow: NONE(), title: PH('What you do, in one line', 'ما تقوم به في سطر واحد'), text: PH('Who it is for', 'لمن هذه الخدمات'), button: B(T('Get in touch', 'تواصل معنا'), CONTACT), ...pics('hero') }),
    S('streetPanels', { eyebrow: NONE(), title: T('Our services', 'خدماتنا'), text: NONE(), moreLabel: T('Ask about it', 'اسأل عنها'), ...picks(numbered(4, 'Service', 'الخدمة', 'What it includes and who it helps', 'ما تشمله ومن تخدم'), CONTACT), ...pics('work') }),
    steps(T('How it works', 'كيف نعمل'), [[T('Brief', 'الموجز'), PH('What happens first', 'ما يحدث أولاً')], [T('Plan', 'التخطيط'), PH('What happens next', 'ما يحدث بعد ذلك')], [T('Work', 'التنفيذ'), PH('How you do it', 'كيف تنفّذه')], [T('Delivery', 'التسليم'), PH('What the client gets', 'ما يحصل عليه العميل')]].map(([title, text]) => ({ title, text, icon: '' }))),
    faq([[PH('A question clients ask', 'سؤال يطرحه العملاء'), answer], [PH('Another question', 'سؤال آخر'), answer], [PH('One about prices or time', 'سؤال عن الأسعار أو الوقت'), answer]].map(([title, text]) => ({ title, text })), 'open'),
    cta(PH('Ready to talk about your project?', 'هل أنت مستعد للحديث عن مشروعك؟'), undefined, 'line')]),
  page('work', T('Work', 'أعمالنا'), [
    S('streetHero', { eyebrow: NONE(), title: PH('A line about your work', 'سطر عن أعمالك'), text: PH('What the visitor will see here', 'ما سيجده الزائر هنا'), button: B(), ...pics('work') }),
    S('gallery-filter', { eyebrow: NONE(), title: T('Our work', 'من أعمالنا'), categories: ['@work'], unusedFirst: false, fresh: 'wall' }),
    cta(PH('Want something like this?', 'تريد شيئًا كهذا؟'))]),
  page('about', T('About', 'من نحن'), [
    S('streetHero', { eyebrow: NONE(), title: PH('Your story in one line', 'قصتك في سطر واحد'), text: PH('Since when, and why', 'منذ متى، ولماذا'), button: B(), ...pics('team') }),
    S('about-statement', { eyebrow: NONE(), fresh: 'giant', text: PH('Two sentences about the company. Wrap key words in *stars* to colour them', 'جملتان عن الشركة. ضع الكلمات المهمة بين *نجمتين* لتلوينها'), link: B() }),
    S('streetFull', { eyebrow: NONE(), title: NONE(), text: NONE(), ...sheets([[T('Our mission', 'رسالتنا'), PH('What you are here to do', 'ما الذي تعمل من أجله')], [T('Our vision', 'رؤيتنا'), PH('Where you are heading', 'إلى أين تتجه')], [T('How we work', 'أسلوبنا'), PH('What clients can count on', 'ما يعتمد عليه العملاء')]]), ...pics('team') }),
    people('team', 4),
    cta(PH('Work with us', 'اعمل معنا'), undefined, 'line')]),
  page('contact', T('Contact', 'تواصل معنا'), [
    write('streetContact', T('Tell us what you need', 'أخبرنا بما تحتاجه'), PH('When you reply, and how', 'متى وكيف تردّ')),
    contactCards(b)])];

const shop = (b) => [
  page('home', T('Home', 'الرئيسية'), [
    S('showOpen', { eyebrow: NONE(), title: PH('What you sell, in one line', 'ما تبيعه في سطر واحد'), text: PH('Why people choose you', 'لماذا يختارك الناس'), model: '3d-models/plain-paper-bag.glb', skins: onIt(b, 'Bag_print'), c1: b.tints[0], c2: b.tints[1], c3: b.tints[2], button: B(T('See the products', 'شاهد المنتجات'), go('products')), button2: B(T('Ask us', 'اسألنا'), CONTACT) }),
    S('showDetail', { eyebrow: NONE(), title: T('Shop by category', 'تسوّق حسب الفئة'), text: NONE(), moreLabel: T('See products', 'شاهد المنتجات'), ...picks(numbered(4, 'Category', 'الفئة', 'One line about it', 'سطر واحد عنها'), go('products')), ...pics('products') }),
    S('shop-strip', { eyebrow: NONE(), title: T('Popular products', 'منتجات مميّزة') }),
    S('features', { title: T('Why order from us', 'لماذا تطلب منّا'), fresh: 'blocks', items: ['i-truck', 'i-check', 'i-care'].map((icon, i) => ({ title: PH('Reason ' + (i + 1), 'السبب ' + (i + 1)), text: PH('One line about it', 'سطر واحد عنه'), icon, action: A() })) }),
    quotes(),
    cta(PH('Can\'t find what you need?', 'لم تجد ما تبحث عنه؟'), T('Ask us', 'اسألنا'), 'ticket')]),
  page('products', T('Products', 'المنتجات'), [
    S('showIntro', { eyebrow: NONE(), title: PH('A line about your products', 'سطر عن منتجاتك'), text: PH('How to order', 'كيف تطلب'), button: B(), ...pics('products') }),
    S('shop-grid', { eyebrow: NONE(), title: T('All products', 'جميع المنتجات') }),
    cta(PH('Need a large order?', 'تحتاج طلبًا كبيرًا؟'), T('Ask for a price', 'اطلب السعر'), 'block')]),
  page('about', T('About', 'من نحن'), [
    S('showIntro', { eyebrow: NONE(), title: PH('Your story in one line', 'قصتك في سطر واحد'), text: PH('Since when, and where', 'منذ متى، وأين'), button: B(), flip: true, ...pics('place') }),
    S('showCards', { eyebrow: NONE(), title: NONE(), text: NONE(), ...sheets([[T('How it started', 'كيف بدأنا'), PH('A short paragraph', 'فقرة قصيرة'), 1], [T('What we look for', 'ما نبحث عنه'), PH('How you choose your products', 'كيف تختار منتجاتك'), 1], [T('Our promise', 'وعدنا'), PH('What customers can count on', 'ما يعتمد عليه العملاء'), 1]]) }),
    S('showWork', { eyebrow: NONE(), title: T('Our shop', 'متجرنا'), text: NONE(), ...shelf('place', 8) }),
    cta(PH('Visit us or order online', 'زرنا أو اطلب عبر الإنترنت'))]),
  page('questions', T('Questions', 'أسئلة'), [
    S('showIntro', { eyebrow: NONE(), title: T('Questions and answers', 'أسئلة وأجوبة'), text: PH('What people ask before they order', 'ما يسأله الناس قبل الطلب'), button: B(), model: '3d-models/plain-gift-box.glb', skins: onIt(b, 'GiftBox_lid') }),
    faq([[PH('How do I order?', 'كيف أطلب؟'), answer], [PH('How long does delivery take?', 'كم يستغرق التوصيل؟'), answer], [PH('Can I return a product?', 'هل يمكنني إرجاع منتج؟'), answer]].map(([title, text]) => ({ title, text })), 'pads'),
    cta(T('Still have a question?', 'لديك سؤال آخر؟'), T('Ask us', 'اسألنا'), 'line')]),
  page('contact', T('Contact', 'تواصل معنا'), [
    write('showContact', T('We are here to help', 'نحن هنا لمساعدتك'), PH('Opening hours', 'ساعات العمل')),
    contactCards(b)])];

const restaurant = (b) => { const dishes = (n) => numbered(n, 'Dish', 'الطبق', 'Ingredients · price', 'المكوّنات · السعر'); return [
  page('home', T('Home', 'الرئيسية'), [
    S('coverOpen', { word: T(b.name, b.nameAr || b.name), eyebrow: PH('Cuisine and place', 'المطبخ والمكان'), title: PH('What makes your food special', 'ما يميّز طعامك'), text: NONE(), button: B(T('Book a table', 'احجز طاولة'), CONTACT), button2: B(T('See the menu', 'شاهد القائمة'), go('menu')), ...picks([[T('The menu', 'القائمة'), NONE(), go('menu')], [T('Our story', 'قصتنا'), NONE(), go('about')], [T('The place', 'المكان'), NONE(), go('gallery')], [T('Book a table', 'احجز طاولة'), NONE(), go('book')]]), ...pics('food') }),
    S('coverDetail', { eyebrow: NONE(), title: T('Favourites', 'الأطباق المفضّلة'), text: NONE(), moreLabel: T('See the menu', 'شاهد القائمة'), ...picks([[PH('Signature dish', 'الطبق المميّز'), PH('A sentence that makes people hungry', 'جملة تفتح الشهية')], [PH('Another dish', 'طبق آخر'), PH('What is in it', 'مكوّناته')], [PH('Something sweet', 'طبق حلو'), PH('What is in it', 'مكوّناته')]], go('menu')), ...pics('food') }),
    S('coverWork', { eyebrow: NONE(), title: T('At our place', 'في مكاننا'), text: NONE(), ...shelf('place', 7) }),
    quotes(),
    cta(PH('Join us tonight', 'انضم إلينا الليلة'), T('Book a table', 'احجز طاولة'), 'line')]),
  page('menu', T('Menu', 'القائمة'), [
    S('coverIntro', { eyebrow: NONE(), title: PH('A line about the menu', 'سطر عن القائمة'), text: PH('Served from … to …', 'نقدّم من … إلى …'), button: B(), ...pics('food') }),
    ...[T('Starters', 'المقبلات'), T('Main dishes', 'الأطباق الرئيسية'), T('Desserts and drinks', 'الحلويات والمشروبات')].map((title) => S('coverServices', { eyebrow: NONE(), title, text: NONE(), ...picks(dishes(4)), ...pics('food') })),
    cta(PH('Allergies or a big group?', 'حساسية أو مجموعة كبيرة؟'), T('Ask us', 'اسألنا'), 'ticket')]),
  page('about', T('About', 'من نحن'), [
    S('coverIntro', { eyebrow: NONE(), title: PH('Your story in one line', 'قصتك في سطر واحد'), text: PH('A short paragraph about the restaurant: since when, and who cooks', 'فقرة قصيرة عن المطعم: منذ متى، ومن يطبخ'), button: B(), ...pics('place') }),
    S('coverCards', { eyebrow: NONE(), title: NONE(), text: NONE(), ...sheets([[T('The kitchen', 'المطبخ'), PH('How you cook', 'كيف تطبخ'), 1], [T('The ingredients', 'المكوّنات'), PH('Where they come from', 'من أين تأتي'), 1], [T('The place', 'المكان'), PH('What it feels like', 'كيف تبدو الأجواء'), 1]]) }),
    people('place', 3),
    cta(PH('Come and meet us', 'تعال وتعرّف علينا'), T('Book a table', 'احجز طاولة'), 'line')]),
  page('gallery', T('Gallery', 'معرض الصور'), [
    S('coverIntro', { eyebrow: NONE(), title: PH('A line about the place', 'سطر عن المكان'), text: NONE(), button: B(), ...pics('place') }),
    S('gallery-filter', { eyebrow: NONE(), title: T('Food and place', 'الطعام والمكان'), categories: ['@food', '@place'], unusedFirst: false, fresh: 'stagger' })]),
  page('book', T('Book', 'احجز'), [
    write('coverContact', T('Book a table', 'احجز طاولة'), PH('Opening hours, and how bookings work', 'ساعات العمل، وكيف يتم الحجز')),
    contactCards(b)])]; };

const clinic = (b) => { const visit = T('Book a visit', 'احجز موعدًا'); return [
  page('home', T('Home', 'الرئيسية'), [
    S('tableHero', { tone: 'paper', eyebrow: NONE(), title: PH('The care you give, in one line', 'الرعاية التي تقدّمها في سطر واحد'), text: PH('Who you treat', 'من تعالج'), button: B(visit, CONTACT), button2: B(T('Our services', 'خدماتنا'), go('services')), ...pics('hero') }),
    S('tablePick', { eyebrow: NONE(), title: T('How can we help?', 'كيف نساعدك؟'), text: NONE(), items: picks(numbered(4, 'Service', 'الخدمة', 'What it helps with', 'بماذا تساعد'), go('services')).items, tone: 'paper', ...pics('place') }),
    S('tableLine', { eyebrow: NONE(), title: T('Your visit', 'زيارتك'), text: NONE(), tone: 'ground', items: [[T('Book', 'احجز'), PH('How to book', 'كيف تحجز')], [T('Arrive', 'الوصول'), PH('What to bring', 'ماذا تحضر')], [T('Care', 'العلاج'), PH('What happens', 'ما الذي يحدث')], [T('Follow-up', 'المتابعة'), PH('What happens after', 'ما يحدث بعد ذلك')]].map(([title, text]) => ({ title, text, media: '' })), ...pics('place') }),
    quotes(),
    cta(PH('An invitation to book', 'دعوة للحجز'), visit)]),
  page('services', T('Services', 'خدماتنا'), [
    S('tableHero', { tone: 'paper', eyebrow: NONE(), title: PH('What you treat, in one line', 'ما تعالجه في سطر واحد'), text: PH('Who it is for', 'لمن'), button: B(visit, CONTACT), flip: true, ...pics('hero') }),
    S('tableStack', { eyebrow: NONE(), title: T('Our services', 'خدماتنا'), text: NONE(), moreLabel: T('Ask about it', 'اسأل عنها'), ...picks(numbered(4, 'Service', 'الخدمة', 'What it includes', 'ما تشمله'), CONTACT), ...pics('place') }),
    faq([[PH('Do I need a referral?', 'هل أحتاج إلى تحويل؟'), answer], [PH('Which insurance do you accept?', 'ما التأمين الذي تقبلونه؟'), answer], [PH('Where can I park?', 'أين يمكنني إيقاف السيارة؟'), answer]].map(([title, text]) => ({ title, text })), 'pads'),
    cta(PH('Questions about a treatment?', 'أسئلة عن علاج؟'), T('Ask us', 'اسألنا'))]),
  page('team', T('Team', 'الفريق'), [
    S('tableHero', { tone: 'paper', eyebrow: NONE(), title: PH('A line about the team', 'سطر عن الفريق'), text: NONE(), button: B(), ...pics('team') }),
    people('team', 4, PH('Speciality', 'التخصص'), { title: T('Doctors and staff', 'الأطباء والطاقم') }),
    cta(PH('Book with one of us', 'احجز مع أحدنا'), visit)]),
  page('about', T('About', 'عن العيادة'), [
    S('tableHero', { tone: 'paper', eyebrow: NONE(), title: PH('Your story in one line', 'قصتك في سطر واحد'), text: PH('Since when', 'منذ متى'), button: B(), flip: true, ...pics('place') }),
    S('tableTalk', { eyebrow: NONE(), title: NONE(), text: NONE(), tone: 'paper', items: [[T('Who are you?', 'من أنتم؟'), PH('A short answer about the clinic', 'إجابة قصيرة عن العيادة')], [T('Why do patients choose you?', 'لماذا يختاركم المرضى؟'), PH('An honest reason', 'سبب صادق')], [T('What is the clinic like?', 'كيف هي العيادة؟'), PH('One or two lines about the place', 'سطر أو سطران عن المكان')]].map(([title, text]) => ({ title, text, media: '', button: B() })) }),
    S('gallery-latest', { eyebrow: NONE(), title: T('Inside the clinic', 'داخل العيادة'), categories: ['@place'], fresh: 'stagger' })]),
  page('appointments', T('Appointments', 'المواعيد'), [
    write('tableContact', visit, PH('Opening hours, and which day suits', 'ساعات العمل، واليوم المناسب')),
    contactCards(b)])]; };

const portfolio = (b) => { const talk = T('Let\'s talk', 'لنتحدّث'); return [
  page('home', T('Home', 'الرئيسية'), [
    S('screenOpen', { eyebrow: T(b.name, b.nameAr || b.name), title: PH('What you make, in one line', 'ما تصنعه في سطر واحد'), text: PH('For whom', 'لمن'), button: B(talk, CONTACT), button2: B(T('See the work', 'شاهد الأعمال'), go('work')), ...picks(numbered(6, 'Project', 'المشروع', 'One line about it', 'سطر واحد عنه'), go('work')), ...pics('work') }),
    S('screenWork', { eyebrow: NONE(), title: T('Selected work', 'أعمال مختارة'), text: NONE(), ...shelf('work', 6) }),
    S('about-statement', { eyebrow: NONE(), fresh: 'giant', text: PH('Two sentences about you. Wrap key words in *stars*', 'جملتان عنك. ضع الكلمات المهمة بين *نجمتين*'), link: B(T('More about me', 'المزيد عنّي'), go('about')) }),
    S('strip-words', { items: [1, 2, 3, 4, 5].map((n) => ({ text: PH('Word ' + n, 'كلمة ' + n), icon: '', media: '', action: A() })) }),
    cta(PH('Have a project in mind?', 'لديك مشروع في بالك؟'), talk, 'line')]),
  page('work', T('Work', 'الأعمال'), [
    S('screenIntro', { eyebrow: NONE(), title: PH('A line about your work', 'سطر عن أعمالك'), text: NONE(), button: B(), length: 2, ...pics('work') }),
    S('gallery-filter', { eyebrow: NONE(), title: T('All work', 'كل الأعمال'), categories: ['@work'], unusedFirst: false, fresh: 'wall' })]),
  page('services', T('Services', 'الخدمات'), [
    S('screenDetail', { eyebrow: NONE(), title: PH('What you can do for a client', 'ما يمكنك تقديمه للعميل'), text: NONE(), moreLabel: T('Ask about it', 'اسأل عنها'), ...picks(numbered(4, 'Service', 'الخدمة', 'A short line', 'سطر قصير'), CONTACT), ...pics('work') }),
    steps(T('How a project goes', 'كيف يسير المشروع'), [[T('Talk', 'الحديث'), PH('What happens first', 'ما يحدث أولاً')], [T('Sketch', 'المسودة'), PH('What you show', 'ما تعرضه')], [T('Make', 'التنفيذ'), PH('How you make it', 'كيف تنفّذه')], [T('Hand over', 'التسليم'), PH('What the client gets', 'ما يحصل عليه العميل')]].map(([title, text]) => ({ title, text, icon: '' }))),
    cta(PH('Ask for a price', 'اطلب السعر'), talk, 'line')]),
  page('about', T('About', 'نبذة'), [
    S('screenIntro', { eyebrow: NONE(), title: PH('Your story in one line', 'قصتك في سطر واحد'), text: NONE(), button: B(), length: 2, ...pics('me') }),
    S('image-left', { fresh: 'layer', title: PH('Hello, I am …', 'مرحبًا، أنا …'), text: PH('A short paragraph about you', 'فقرة قصيرة عنك'), bullets: [], button: B(), ...pics('me') }),
    S('screenCards', { eyebrow: NONE(), title: T('What matters to me', 'ما يهمّني'), text: NONE(), ...sheets([1, 2, 3].map((n) => [PH('A value ' + n, 'قيمة ' + n), PH('One line about it', 'سطر واحد عنها'), 1])) }),
    quotes()]),
  page('contact', T('Contact', 'تواصل'), [
    write('screenContact', talk, PH('When you reply', 'متى تردّ')),
    contactCards(b)])]; };

/** Finishes a kit's pages: its site style on every page. */
const dress = (style, pages) => pages.map((p) => { applyPageTheme(p, style); return p; });
/** The name as one short word, for the openings that write it very large (the whole name when it is short already, or no word fits). */
const KINDS = /^(the|al|شركة|مجموعة|مؤسسة|عيادة|عيادات|مطعم|متجر|محل|ستوديو|استوديو|مكتب|مركز)$/i;
const short = (name) => { const w = String(name || '').trim(), one = w.split(/\s+/).find((x) => x.length >= 3 && x.length <= 14 && !KINDS.test(x)); return w.length <= 12 ? w : one || w; };
const kit = (o, pages, flowRow, title) => ({ ...o, build: (b0) => { const b = { ...b0, tints: [b0.colour || o.colours.accent, b0.colour2 || o.colours.second, o.colours.own.ground], word: T(short(b0.name), short(b0.nameAr || b0.name)) };
  return { flows: [flow('f-kit', ...flowRow)], modals: [contactModal(title)], pages: dress(o.style, pages(b)) }; } });

export const BUILTIN_KITS = [
  kit({ id: 'company', type: 'company', name: 'Company: Home, Services, Work, About, Contact', style: 'street', mode: 'dark', change: 'slant',
    hint: 'Visitors walk in through your name, then giant service names, work along a road, full screens about the company and big contact lines.',
    colours: { ink: '#06101f', panel: '#0e1a30', fg: '#eef2fa', accent: '#2f7df6', second: '#ffc93c', own: { deep: '#06101f', paper: '#ffffff', ground: '#12315f' } }, fonts: { display: 'Sora', body: 'Inter' },
    slots: [['hero', 'Big pictures (openings)'], ['work', 'Work and projects'], ['team', 'Team and workplace']] },
  company, ['How we work', [['Listen', 'نستمع', 'i-ear'], ['Plan', 'نخطط', 'i-idea'], ['Deliver', 'ننفّذ', 'i-check'], ['Start a project', 'ابدأ مشروعك']]], T('Tell us what you need', 'أخبرنا بما تحتاجه')),

  kit({ id: 'shop', type: 'shop', name: 'Shop: Home, Products, About, Questions, Contact', style: 'show', mode: 'light', change: 'curve',
    hint: 'Light and spacious like a product launch: a 3D shopping bag under a giant title, rounded tiles, a shop with filters and a wish list. Add the products in Pages and content → Products.',
    colours: { ink: '#1b1713', panel: '#2a231d', fg: '#f6f1ea', accent: '#e0663b', second: '#f2c14e', own: { deep: '#1b1713', paper: '#f7f4f0', ground: '#7a3418' } }, fonts: { display: 'Outfit', body: 'Manrope' },
    slots: [['products', 'Product pictures'], ['place', 'The shop and the team']] },
  shop, ['How ordering works', [['Choose', 'اختر', 'i-store'], ['Ask', 'اسأل', 'i-mail'], ['Receive', 'استلم', 'i-truck'], ['Ask us', 'تواصل معنا']]], T('Ask about a product', 'اسأل عن منتج')),

  kit({ id: 'restaurant', type: 'restaurant', name: 'Restaurant: Home, Menu, About, Gallery, Book', style: 'cover', mode: 'light', change: 'fade',
    hint: 'Like a food magazine: a cover with your best dish, favourites as wide spreads, the menu as an elegant list, and a postcard to book a table.',
    colours: { ink: '#241811', panel: '#33231a', fg: '#f8efe4', accent: '#b5462f', second: '#d9a441', own: { deep: '#241811', paper: '#faf4ea', ground: '#5b2a1c' } }, fonts: { display: 'Playfair Display', body: 'Manrope' },
    slots: [['food', 'Food and drinks'], ['place', 'The place and the team']] },
  restaurant, ['Your visit', [['Book', 'احجز', 'i-calendar'], ['Taste', 'تذوّق', 'i-care'], ['Enjoy', 'استمتع', 'i-spark'], ['Book a table', 'احجز طاولة']]], T('Book a table', 'احجز طاولة')),

  kit({ id: 'clinic', type: 'clinic', name: 'Clinic: Home, Services, Team, About, Appointments', style: 'table', mode: 'light', change: 'shape',
    hint: 'Friendly and clear: round shapes, a "How can we help?" picker, your visit step by step, the clinic explained as a chat, and contact bubbles.',
    colours: { ink: '#0c2f35', panel: '#164049', fg: '#eef7f7', accent: '#2bb5a6', second: '#7fc8f8', own: { deep: '#0c2f35', paper: '#f3fafa', ground: '#125b66' } }, fonts: { display: 'Manrope', body: 'Inter' },
    slots: [['hero', 'Big pictures (openings)'], ['team', 'Team'], ['place', 'The clinic']] },
  clinic, ['Your visit', [['Book', 'احجز', 'i-calendar'], ['Visit', 'زيارتك', 'i-care'], ['Follow-up', 'المتابعة', 'i-check'], ['Book a visit', 'احجز موعدًا']]], T('Book an appointment', 'احجز موعدًا')),

  kit({ id: 'portfolio', type: 'portfolio', name: 'Portfolio: Home, Work, Services, About, Contact', style: 'screen', mode: 'dark', change: 'ink',
    hint: 'Dark and cinematic, work first: your projects on a turning cube, frames that open like curtains, services as scenes of a film.',
    colours: { ink: '#0d0d10', panel: '#1a1a1f', fg: '#f2f2f0', accent: '#c6f432', second: '#9b8cff', own: { deep: '#0d0d10', paper: '#f2f1ea', ground: '#3a2f7a' } }, fonts: { display: 'Syne', body: 'Inter' },
    slots: [['work', 'Work and projects'], ['me', 'Portraits and the studio']] },
  portfolio, ['How I work', [['Idea', 'الفكرة', 'i-idea'], ['Make', 'التنفيذ', 'i-pen'], ['Share', 'المشاركة', 'i-spark'], ['Work with me', 'اعمل معي']]], T('Let\'s talk', 'لنتحدّث')),
];
