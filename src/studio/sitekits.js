/* ================= NEW SITE WIZARD · SITE KITS (model) =================
   Pure helpers (no DOM; tested in tests/sitekits.test.ts). The studio side is sitespanel.js.

   A kit is a ready website to start from: about five pages, a contact pop-up, a flow, colours and type.
   - Built-in kits (BUILTIN_KITS) are made from the section templates (blocks.js) with placeholder words in
     [square brackets], English and Arabic. Their picture places name a "slot" ("@hero", "@work"…) instead of a category.
   - Saved kits are whole site settings saved from any site, Dorma included ("Save this site as a kit").

   buildSite() makes a new site from a kit and the wizard's answers:
   brand (name, line, logo, two colours, languages, contact) and, for each slot, the Library category whose pictures
   fill it. Carousels, page headers and photo grids use the auto pictures of smartfill.js, so they fill themselves
   (pictures nobody uses yet first). The pictures of the chosen categories are copied into the new site's Library list
   (the files themselves stay where they are). A slot left empty gets a new category of its own to upload into.

   Placeholder words: any "[…]" left in the site's text (not "[[picture]]" links). placeholders() lists them, and the
   studio warns before Publish while a site made from a built-in kit still has some. */
import { sectionFromTemplate, blankSection } from './blocks';

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const clone = (o) => JSON.parse(JSON.stringify(o));
const rid = (p) => p + '-' + Math.random().toString(36).slice(2, 8);
const T = (en, ar) => ({ en, ar });
/** Placeholder words: shown on the site as written, so they are easy to spot and replace. */
const PH = (en, ar) => T('[' + en + ']', '[' + ar + ']');
const A = (type = 'none', target = '') => ({ type, target });
const P = (v) => (isObj(v) ? v.en || v.ar || '' : String(v ?? ''));
const CONTACT = A('modal', 'md-contact');

/* ---------- site types ---------- */
export const SITE_TYPES = [
  ['company', 'Company and services', 'A business that sells services: agencies, consultants, contractors, printers.'],
  ['shop', 'Shop and products', 'Products with filters and a wish list that visitors send to you.'],
  ['restaurant', 'Restaurant or café', 'Menu highlights, the place, and bookings.'],
  ['clinic', 'Clinic or practice', 'Services, the team, how a visit works, and appointments.'],
  ['portfolio', 'Portfolio or studio', 'Work first: big pictures, projects and a short story.'],
  ['saved', 'From a saved site', 'A copy of a site you saved as a kit, Dorma included.'],
];
export const typeName = (id) => (SITE_TYPES.find((t) => t[0] === id) || [id, 'Other'])[1];

/* ---------- section helpers ---------- */
/** A section from a template, with fresh words. Unknown template: a blank section of that type. */
function S(tid, over = {}) {
  const base = sectionFromTemplate(tid) || { id: rid('s'), type: tid, ...blankSection(tid) };
  return Object.assign(base, over);
}
/** Auto pictures for a part (smartfill.js), from a kit slot. */
const AUTO = (slot, order = 'newest') => ({ on: true, category: '@' + slot, order, unusedFirst: true, kinds: 'image', every: false });
/** A carousel whose slides take their pictures from a slot; a scene shows while the category is empty. */
function carousel(slot, flowId, slides) {
  return { id: rid('s'), type: 'heroCarousel', ...blankSection('heroCarousel'), flowId, defaultMedia: 'm-nebula', autoPics: AUTO(slot, 'shuffle'),
    slides: slides.map(([eyebrow, title, lede]) => ({ eyebrow, title, lede, media: '', flowId })) };
}
/** An inner page's header with a picture from a slot. */
const pageHead = (slot, eyebrow, title, lede, button = null) => S('hero-page', { eyebrow, title, lede, media: '', autoPics: AUTO(slot, 'shuffle'), button: button || { label: T('', ''), action: A() } });
const card = (title, text, extra = {}) => ({ media: '', icon: '', kicker: '', title, text, tag: '', button: { label: '', action: A() }, whole: false, ...extra });
const ctaBand = (title, label = T('Get in touch', 'تواصل معنا')) => S('cta', { title, button: { label, action: CONTACT } });
/** Three testimonials to fill in with real words from real clients (or hide). */
const QUOTES = () => [1, 2, 3].map((n) => ({ quote: PH('The client\'s own words', 'كلمات العميل كما قالها'), name: PH('Client name ' + n, 'اسم العميل ' + n), role: PH('Company', 'الشركة') }));
const page = (id, title, sections, nav = true) => ({ id, title, nav, layout: 'cinematic', sections });
const flow = (id, name, labels) => ({ id, name, separator: 'dots3', size: 'm', progress: false, display: 'row',
  items: labels.map(([en, ar, icon], i) => ({ id: id + '-' + (i + 1), kind: i === labels.length - 1 ? 'button' : 'text', label: T(en, ar), icon: icon || '', svg: '', showIndex: false, detail: '',
    action: i === labels.length - 1 ? CONTACT : A(), anim: null })) });
/** The contact pop-up every kit has (the site's main button opens it). */
const contactModal = (title) => ({ id: 'md-contact', name: 'Contact', type: 5, kicker: T('', ''), title, text: T('', ''), media: [], caption: [], flowId: '',
  sections: [{ ...S('contact', { eyebrow: T('', ''), title: T('', '') }), anchor: 'start' }], more: { label: T('', ''), action: A() } });
/** Contact details as cards: filled from the wizard, or placeholders. */
function contactCards(b) {
  const items = [];
  items.push(card(T('Phone', 'الهاتف'), b.phone ? T(b.phone, b.phone) : PH('Phone number', 'رقم الهاتف'), { icon: 'i-phone', button: b.phone ? { label: T('Call', 'اتصل'), action: A('call', b.phone) } : { label: '', action: A() } }));
  if (b.whatsapp) items.push(card(T('WhatsApp', 'واتساب'), T(b.whatsapp, b.whatsapp), { icon: 'i-whatsapp', button: { label: T('Message us', 'راسلنا'), action: A('whatsapp', b.whatsapp) } }));
  items.push(card(T('Email', 'البريد الإلكتروني'), b.email ? T(b.email, b.email) : PH('Email address', 'البريد الإلكتروني'), { icon: 'i-mail', button: b.email ? { label: T('Write to us', 'راسلنا'), action: A('email', b.email) } : { label: '', action: A() } }));
  items.push(card(T('Address', 'العنوان'), b.address ? T(b.address, b.address) : PH('Street, city', 'الشارع، المدينة'), { icon: 'i-store' }));
  return S('cards-4-icons', { eyebrow: T('Contact', 'تواصل معنا'), title: T('Find us', 'تجدنا هنا'), cols: Math.min(4, items.length), items });
}

/* ---------- built-in kits ---------- */
/* Each kit: id, type, name, hint, colours (dark mode: ink, panel, fg; accent comes from the brand), fonts, slots
   (picture places the wizard maps to Library categories) and build(brand) → { pages, modals, flows }.
   Words in [brackets] are placeholders to replace. Nothing invents clients, numbers or results. */
export const BUILTIN_KITS = [
  { id: 'company', type: 'company', name: 'Company: Home, Services, Work, About, Contact', hint: 'A carousel home page, a services page with steps and questions, a photo grid of work, the story and the team, and a contact page.',
    colours: { ink: '#06101f', panel: '#0e1a30', fg: '#eef2fa', accent: '#2f7df6', second: '#ffc93c' }, fonts: { display: 'Sora', body: 'Inter' },
    slots: [['hero', 'Big pictures (carousel and page headers)'], ['work', 'Work and projects'], ['team', 'Team and workplace']],
    build: (b) => ({
      flows: [flow('f-kit', 'How we work', [['Listen', 'نستمع', 'i-ear'], ['Plan', 'نخطط', 'i-idea'], ['Deliver', 'ننفّذ', 'i-check'], ['Start a project', 'ابدأ مشروعك']])],
      modals: [contactModal(T('Tell us what you need', 'أخبرنا بما تحتاجه'))],
      pages: [
        page('home', T('Home', 'الرئيسية'), [
          carousel('hero', 'f-kit', [
            [T(b.name, b.name), PH('Your main promise in one line', 'وعدك الرئيسي في سطر واحد'), PH('Who you help and how, in one sentence', 'من تخدم وكيف، في جملة واحدة')],
            [PH('A service', 'خدمة'), PH('A problem you solve', 'مشكلة تحلّها'), PH('What the client gets', 'ما يحصل عليه العميل')],
            [PH('Another service', 'خدمة أخرى'), PH('A second promise', 'وعد ثانٍ'), PH('One line about it', 'سطر واحد عنه')]]),
          S('about-statement', { eyebrow: T('About us', 'من نحن'), text: PH('Two sentences about the company. Wrap key words in *stars* to colour them', 'جملتان عن الشركة. ضع الكلمات المهمة بين *نجمتين* لتلوينها'), link: { label: T('More about us', 'المزيد عنّا'), action: A('page', 'about') } }),
          S('cards-3', { eyebrow: T('Services', 'خدماتنا'), title: PH('What you offer', 'ما تقدّمه'), autoPics: AUTO('work'),
            items: [1, 2, 3].map((n) => card(PH('Service ' + n, 'الخدمة ' + n), PH('One or two lines about it', 'سطر أو سطران عنها'), { button: { label: T('More', 'المزيد'), action: A('page', 'services') } })) }),
          S('bento-work', { eyebrow: T('Work', 'أعمالنا'), title: T('Recent work', 'أحدث الأعمال'), autoPics: AUTO('work'),
            items: ['l', 's', 's', 'w', 's'].map((size, i) => ({ size, media: '', icon: '', kicker: '', title: PH('Project ' + (i + 1), 'المشروع ' + (i + 1)), text: '', action: A('page', 'work'), color: '', fg: '' })) }),
          S('quotes-3', { items: QUOTES() }),
          ctaBand(PH('An invitation to start', 'دعوة للبدء'))]),
        page('services', T('Services', 'خدماتنا'), [
          pageHead('hero', T('Services', 'خدماتنا'), PH('What you do, in one line', 'ما تقوم به في سطر واحد'), PH('Who it is for', 'لمن هذه الخدمات'), { label: T('Get in touch', 'تواصل معنا'), action: CONTACT }),
          S('image-left', { title: PH('First service', 'الخدمة الأولى'), text: PH('What it includes and who it helps', 'ما تشمله ومن تخدم'), autoPics: AUTO('work'), bullets: [PH('A point', 'نقطة'), PH('Another point', 'نقطة أخرى')], button: { label: T('Ask about it', 'اسأل عنها'), action: CONTACT } }),
          S('image-right', { title: PH('Second service', 'الخدمة الثانية'), text: PH('What it includes and who it helps', 'ما تشمله ومن تخدم'), autoPics: AUTO('work'), button: { label: T('Ask about it', 'اسأل عنها'), action: CONTACT } }),
          S('steps', { title: T('How it works', 'كيف نعمل'), items: [[T('Brief', 'الموجز'), PH('What happens first', 'ما يحدث أولاً')], [T('Plan', 'التخطيط'), PH('What happens next', 'ما يحدث بعد ذلك')], [T('Make', 'التنفيذ'), PH('How the work is done', 'كيف يُنفّذ العمل')], [T('Deliver', 'التسليم'), PH('What the client receives', 'ما يستلمه العميل')]].map(([title, text]) => ({ title, text })) }),
          S('faq', { items: [[PH('A question clients ask', 'سؤال يطرحه العملاء'), PH('The answer', 'الإجابة')], [PH('Another question', 'سؤال آخر'), PH('The answer', 'الإجابة')], [PH('How do I get a price?', 'كيف أحصل على السعر؟'), PH('The answer', 'الإجابة')]].map(([title, text]) => ({ title, text })) }),
          ctaBand(PH('Ready to talk about your project?', 'هل أنت مستعد للحديث عن مشروعك؟'))]),
        page('work', T('Work', 'أعمالنا'), [
          pageHead('work', T('Work', 'أعمالنا'), PH('A line about your work', 'سطر عن أعمالك'), PH('What the visitor will see here', 'ما سيجده الزائر هنا')),
          S('gallery-filter', { eyebrow: T('', ''), title: T('Our work', 'من أعمالنا'), categories: ['@work'], unusedFirst: false }),
          ctaBand(PH('Want something like this?', 'تريد شيئًا كهذا؟'))]),
        page('about', T('About', 'من نحن'), [
          pageHead('team', T('About us', 'من نحن'), PH('Your story in one line', 'قصتك في سطر واحد'), PH('Since when, and why', 'منذ متى، ولماذا')),
          S('image-left', { title: PH('How it started', 'كيف بدأنا'), text: PH('A short paragraph about the company', 'فقرة قصيرة عن الشركة'), autoPics: AUTO('team'), bullets: [], button: { label: T('', ''), action: A() } }),
          S('cards-4-icons', { title: T('What we care about', 'ما يهمّنا'), items: [[PH('A value', 'قيمة'), 'i-idea'], [PH('A value', 'قيمة'), 'i-care'], [PH('A value', 'قيمة'), 'i-check'], [PH('A value', 'قيمة'), 'i-link']].map(([t, icon]) => card(t, PH('A short line', 'سطر قصير'), { icon })) }),
          S('team', { autoPics: AUTO('team'), items: [1, 2, 3, 4].map((n) => ({ media: '', name: PH('Name ' + n, 'الاسم ' + n), role: PH('Role', 'المنصب'), text: '', link: { label: '', action: A() } })) }),
          ctaBand(PH('Work with us', 'اعمل معنا'))]),
        page('contact', T('Contact', 'تواصل معنا'), [
          pageHead('hero', T('Contact', 'تواصل معنا'), T('Tell us what you need', 'أخبرنا بما تحتاجه'), PH('When you reply, and how', 'متى وكيف تردّ')),
          contactCards(b),
          S('contact')])] }) },

  { id: 'shop', type: 'shop', name: 'Shop: Home, Products, About, Questions, Contact', hint: 'A carousel of products, a shop with filters and a wish list, the story, questions and a contact page. Add the products under Pages and content → Products.',
    colours: { ink: '#0d0b09', panel: '#1b1713', fg: '#f6f1ea', accent: '#e0663b', second: '#f2c14e' }, fonts: { display: 'Outfit', body: 'Manrope' },
    slots: [['hero', 'Big pictures (carousel and page headers)'], ['products', 'Product pictures'], ['place', 'The shop and the team']],
    build: (b) => ({
      flows: [flow('f-kit', 'How ordering works', [['Choose', 'اختر', 'i-store'], ['Ask', 'اسأل', 'i-mail'], ['Receive', 'استلم', 'i-truck'], ['Ask us', 'تواصل معنا']])],
      modals: [contactModal(T('Ask about a product', 'اسأل عن منتج'))],
      pages: [
        page('home', T('Home', 'الرئيسية'), [
          carousel('products', 'f-kit', [
            [T(b.name, b.name), PH('What you sell, in one line', 'ما تبيعه في سطر واحد'), PH('Why people choose you', 'لماذا يختارك الناس')],
            [PH('New in', 'وصل حديثًا'), PH('A product or a collection', 'منتج أو مجموعة'), PH('One line about it', 'سطر واحد عنه')],
            [PH('Offer', 'عرض'), PH('A seasonal offer', 'عرض موسمي'), PH('Until when', 'حتى متى')]]),
          S('shop-strip', { eyebrow: T('Shop', 'المتجر'), title: T('Popular products', 'منتجات مميّزة') }),
          S('cards-overlay', { title: PH('Shop by category', 'تسوّق حسب الفئة'), autoPics: AUTO('products'),
            items: [1, 2, 3].map((n) => card(PH('Category ' + n, 'الفئة ' + n), T('', ''), { button: { label: T('See products', 'شاهد المنتجات'), action: A('page', 'products') } })) }),
          S('features', { title: T('Why order from us', 'لماذا تطلب منّا'), items: [[PH('A reason', 'سبب'), 'i-truck'], [PH('A reason', 'سبب'), 'i-check'], [PH('A reason', 'سبب'), 'i-care']].map(([title, icon]) => ({ title, text: '', icon })) }),
          S('quotes-3', { items: QUOTES() }),
          ctaBand(PH('Can\'t find what you need?', 'لم تجد ما تبحث عنه؟'), T('Ask us', 'اسألنا'))]),
        page('products', T('Products', 'المنتجات'), [
          pageHead('products', T('Products', 'المنتجات'), PH('A line about your products', 'سطر عن منتجاتك'), PH('How to order', 'كيف تطلب')),
          S('shop-grid', { eyebrow: T('', ''), title: T('All products', 'جميع المنتجات') }),
          ctaBand(PH('Need a large order?', 'تحتاج طلبًا كبيرًا؟'), T('Ask for a price', 'اطلب السعر'))]),
        page('about', T('About', 'من نحن'), [
          pageHead('place', T('About us', 'من نحن'), PH('Your story in one line', 'قصتك في سطر واحد'), PH('Since when, and where', 'منذ متى، وأين')),
          S('image-left', { title: PH('Our story', 'قصتنا'), text: PH('A short paragraph about the shop', 'فقرة قصيرة عن المتجر'), autoPics: AUTO('place'), bullets: [], button: { label: T('', ''), action: A() } }),
          S('gallery-latest', { title: T('Our shop', 'متجرنا'), categories: ['@place'] }),
          ctaBand(PH('Visit us or order online', 'زرنا أو اطلب عبر الإنترنت'))]),
        page('questions', T('Questions', 'أسئلة'), [
          pageHead('hero', T('Questions', 'أسئلة'), T('Questions and answers', 'أسئلة وأجوبة'), PH('What people ask before they order', 'ما يسأله الناس قبل الطلب')),
          S('faq', { items: [[PH('How do I order?', 'كيف أطلب؟'), PH('The answer', 'الإجابة')], [PH('How long does delivery take?', 'كم يستغرق التوصيل؟'), PH('The answer', 'الإجابة')], [PH('Can I return a product?', 'هل يمكنني إرجاع منتج؟'), PH('The answer', 'الإجابة')], [PH('How do I pay?', 'كيف أدفع؟'), PH('The answer', 'الإجابة')]].map(([title, text]) => ({ title, text })) }),
          ctaBand(T('Still have a question?', 'لديك سؤال آخر؟'), T('Ask us', 'اسألنا'))]),
        page('contact', T('Contact', 'تواصل معنا'), [
          pageHead('place', T('Contact', 'تواصل معنا'), T('We are here to help', 'نحن هنا لمساعدتك'), PH('Opening hours', 'ساعات العمل')),
          contactCards(b),
          S('contact')])] }) },

  { id: 'restaurant', type: 'restaurant', name: 'Restaurant: Home, Menu, About, Gallery, Book', hint: 'Food pictures first, menu highlights, the story, a photo gallery and a booking form.',
    colours: { ink: '#120c08', panel: '#21170f', fg: '#f8efe4', accent: '#d9a441', second: '#b5462f' }, fonts: { display: 'Playfair Display', body: 'Manrope' },
    slots: [['food', 'Food and drinks'], ['place', 'The place and the team']],
    build: (b) => ({
      flows: [flow('f-kit', 'Your visit', [['Book', 'احجز', 'i-calendar'], ['Taste', 'تذوّق', 'i-care'], ['Enjoy', 'استمتع', 'i-spark'], ['Book a table', 'احجز طاولة']])],
      modals: [contactModal(T('Book a table', 'احجز طاولة'))],
      pages: [
        page('home', T('Home', 'الرئيسية'), [
          carousel('food', 'f-kit', [
            [T(b.name, b.name), PH('What makes your food special', 'ما يميّز طعامك'), PH('Cuisine, place, mood', 'المطبخ والمكان والأجواء')],
            [PH('Signature dish', 'الطبق المميّز'), PH('Name of the dish', 'اسم الطبق'), PH('One line about it', 'سطر واحد عنه')],
            [PH('Tonight', 'الليلة'), PH('An event or offer', 'فعالية أو عرض'), PH('When', 'متى')]]),
          S('about-statement', { eyebrow: T('Welcome', 'أهلاً بك'), text: PH('Two sentences about the kitchen and the place', 'جملتان عن المطبخ والمكان'), link: { label: T('Our story', 'قصتنا'), action: A('page', 'about') } }),
          S('cards-3', { eyebrow: T('Menu', 'القائمة'), title: T('Favourites', 'الأطباق المفضّلة'), autoPics: AUTO('food'),
            items: [1, 2, 3].map((n) => card(PH('Dish ' + n, 'الطبق ' + n), PH('Ingredients and price', 'المكوّنات والسعر'), { button: { label: T('See the menu', 'شاهد القائمة'), action: A('page', 'menu') } })) }),
          S('gallery-latest', { title: T('At our place', 'في مكاننا'), categories: ['@place'] }),
          S('quotes-3', { items: QUOTES() }),
          ctaBand(PH('Join us tonight', 'انضم إلينا الليلة'), T('Book a table', 'احجز طاولة'))]),
        page('menu', T('Menu', 'القائمة'), [
          pageHead('food', T('Menu', 'القائمة'), PH('A line about the menu', 'سطر عن القائمة'), PH('Served from … to …', 'نقدّم من … إلى …')),
          ...[[T('Starters', 'المقبلات'), 3], [T('Main dishes', 'الأطباق الرئيسية'), 3], [T('Desserts and drinks', 'الحلويات والمشروبات'), 3]].map(([title, n]) =>
            S('cards-3', { eyebrow: T('', ''), title, autoPics: AUTO('food'), items: Array.from({ length: n }, (_, i) => card(PH('Dish ' + (i + 1), 'الطبق ' + (i + 1)), PH('Ingredients · price', 'المكوّنات · السعر'))) })),
          ctaBand(PH('Allergies or a big group?', 'حساسية أو مجموعة كبيرة؟'), T('Ask us', 'اسألنا'))]),
        page('about', T('About', 'من نحن'), [
          pageHead('place', T('About us', 'من نحن'), PH('Your story in one line', 'قصتك في سطر واحد'), PH('Since when, and who cooks', 'منذ متى، ومن يطبخ')),
          S('image-left', { title: PH('How it started', 'كيف بدأنا'), text: PH('A short paragraph about the restaurant', 'فقرة قصيرة عن المطعم'), autoPics: AUTO('place'), bullets: [], button: { label: T('', ''), action: A() } }),
          S('team-round', { autoPics: AUTO('place'), items: [1, 2, 3].map((n) => ({ media: '', name: PH('Name ' + n, 'الاسم ' + n), role: PH('Role', 'المنصب'), text: PH('One line about this person', 'سطر واحد عن هذا الشخص'), link: { label: '', action: A() } })) }),
          ctaBand(PH('Come and meet us', 'تعال وتعرّف علينا'), T('Book a table', 'احجز طاولة'))]),
        page('gallery', T('Gallery', 'معرض الصور'), [
          pageHead('food', T('Gallery', 'معرض الصور'), PH('A line about the place', 'سطر عن المكان'), T('', '')),
          S('gallery-filter', { eyebrow: T('', ''), title: T('Food and place', 'الطعام والمكان'), categories: ['@food', '@place'], unusedFirst: false })]),
        page('book', T('Book', 'احجز'), [
          pageHead('place', T('Book a table', 'احجز طاولة'), PH('Opening hours', 'ساعات العمل'), PH('How bookings work', 'كيف يتم الحجز')),
          contactCards(b),
          S('contact', { title: T('Book a table', 'احجز طاولة'), text: PH('Date, time and how many people', 'التاريخ والوقت وعدد الأشخاص') })])] }) },

  { id: 'clinic', type: 'clinic', name: 'Clinic: Home, Services, Team, About, Appointments', hint: 'A calm home page, services with steps, the team, the clinic and an appointment form.',
    colours: { ink: '#07161a', panel: '#0f2429', fg: '#eef7f7', accent: '#2bb5a6', second: '#7fc8f8' }, fonts: { display: 'Manrope', body: 'Inter' },
    slots: [['hero', 'Big pictures (carousel and page headers)'], ['team', 'Team'], ['place', 'The clinic']],
    build: (b) => ({
      flows: [flow('f-kit', 'Your visit', [['Book', 'احجز', 'i-calendar'], ['Visit', 'زيارتك', 'i-care'], ['Follow-up', 'المتابعة', 'i-check'], ['Book a visit', 'احجز موعدًا']])],
      modals: [contactModal(T('Book an appointment', 'احجز موعدًا'))],
      pages: [
        page('home', T('Home', 'الرئيسية'), [
          carousel('hero', 'f-kit', [
            [T(b.name, b.name), PH('The care you give, in one line', 'الرعاية التي تقدّمها في سطر واحد'), PH('Who you treat', 'من تعالج')],
            [PH('A service', 'خدمة'), PH('What it helps with', 'بماذا تساعد'), PH('One line about it', 'سطر واحد عنها')],
            [PH('Opening hours', 'ساعات العمل'), PH('When you are open', 'متى تفتح'), PH('Where you are', 'أين أنت')]]),
          S('cards-4-icons', { eyebrow: T('Services', 'خدماتنا'), title: T('How we can help', 'كيف نساعدك'), items: [['i-care'], ['i-check'], ['i-people'], ['i-idea']].map(([icon], i) => card(PH('Service ' + (i + 1), 'الخدمة ' + (i + 1)), PH('A short line', 'سطر قصير'), { icon, button: { label: T('More', 'المزيد'), action: A('page', 'services') } })) }),
          S('image-left', { title: PH('Why patients choose you', 'لماذا يختارك المرضى'), text: PH('A short paragraph', 'فقرة قصيرة'), autoPics: AUTO('place'), bullets: [PH('A point', 'نقطة'), PH('Another point', 'نقطة أخرى')], button: { label: T('About the clinic', 'عن العيادة'), action: A('page', 'about') } }),
          S('steps', { title: T('Your visit', 'زيارتك'), items: [[T('Book', 'احجز'), PH('How to book', 'كيف تحجز')], [T('Arrive', 'الوصول'), PH('What to bring', 'ماذا تحضر')], [T('See the doctor', 'المعاينة'), PH('What happens', 'ما يحدث')], [T('Follow-up', 'المتابعة'), PH('What comes next', 'ما يأتي بعد ذلك')]].map(([title, text]) => ({ title, text })) }),
          S('quotes-3', { items: QUOTES() }),
          ctaBand(PH('An invitation to book', 'دعوة للحجز'), T('Book a visit', 'احجز موعدًا'))]),
        page('services', T('Services', 'خدماتنا'), [
          pageHead('hero', T('Services', 'خدماتنا'), PH('What you treat, in one line', 'ما تعالجه في سطر واحد'), PH('Who it is for', 'لمن')),
          S('cards-3', { eyebrow: T('', ''), title: T('Our services', 'خدماتنا'), autoPics: AUTO('place'), items: [1, 2, 3].map((n) => card(PH('Service ' + n, 'الخدمة ' + n), PH('What it includes', 'ما تشمله'), { button: { label: T('Book', 'احجز'), action: CONTACT } })) }),
          S('faq', { items: [[PH('Do I need a referral?', 'هل أحتاج إلى تحويل؟'), PH('The answer', 'الإجابة')], [PH('Which insurance do you accept?', 'ما التأمين الذي تقبلونه؟'), PH('The answer', 'الإجابة')], [PH('How long is a visit?', 'كم تستغرق الزيارة؟'), PH('The answer', 'الإجابة')]].map(([title, text]) => ({ title, text })) }),
          ctaBand(PH('Questions about a treatment?', 'أسئلة عن علاج؟'), T('Ask us', 'اسألنا'))]),
        page('team', T('Team', 'الفريق'), [
          pageHead('team', T('Our team', 'فريقنا'), PH('A line about the team', 'سطر عن الفريق'), T('', '')),
          S('team', { title: T('Doctors and staff', 'الأطباء والطاقم'), autoPics: AUTO('team'), items: [1, 2, 3, 4].map((n) => ({ media: '', name: PH('Name ' + n, 'الاسم ' + n), role: PH('Speciality', 'التخصص'), text: '', link: { label: '', action: A() } })) }),
          ctaBand(PH('Book with one of us', 'احجز مع أحدنا'), T('Book a visit', 'احجز موعدًا'))]),
        page('about', T('About', 'عن العيادة'), [
          pageHead('place', T('About the clinic', 'عن العيادة'), PH('Your story in one line', 'قصتك في سطر واحد'), PH('Since when', 'منذ متى')),
          S('image-right', { title: PH('The clinic', 'العيادة'), text: PH('A short paragraph about the clinic', 'فقرة قصيرة عن العيادة'), autoPics: AUTO('place'), button: { label: T('', ''), action: A() } }),
          S('gallery-latest', { title: T('Inside the clinic', 'داخل العيادة'), categories: ['@place'] })]),
        page('appointments', T('Appointments', 'المواعيد'), [
          pageHead('place', T('Appointments', 'المواعيد'), T('Book a visit', 'احجز موعدًا'), PH('Opening hours', 'ساعات العمل')),
          contactCards(b),
          S('contact', { title: T('Ask for an appointment', 'اطلب موعدًا'), text: PH('Which day and time suit you', 'اليوم والوقت المناسبان لك') })])] }) },

  { id: 'portfolio', type: 'portfolio', name: 'Portfolio: Home, Work, Services, About, Contact', hint: 'Work first: a full-screen carousel, a tile grid of projects, a filtered photo grid, services and the story.',
    colours: { ink: '#0a0a0b', panel: '#161618', fg: '#f2f2f0', accent: '#c6f432', second: '#9b8cff' }, fonts: { display: 'Syne', body: 'Inter' },
    slots: [['work', 'Work and projects'], ['me', 'Portraits and the studio']],
    build: (b) => ({
      flows: [flow('f-kit', 'How I work', [['Idea', 'الفكرة', 'i-idea'], ['Make', 'التنفيذ', 'i-pen'], ['Share', 'المشاركة', 'i-spark'], ['Work with me', 'اعمل معي']])],
      modals: [contactModal(T('Let\'s talk', 'لنتحدّث'))],
      pages: [
        page('home', T('Home', 'الرئيسية'), [
          carousel('work', 'f-kit', [
            [T(b.name, b.name), PH('What you make, in one line', 'ما تصنعه في سطر واحد'), PH('For whom', 'لمن')],
            [PH('Project', 'مشروع'), PH('A project name', 'اسم المشروع'), PH('One line about it', 'سطر واحد عنه')],
            [PH('Project', 'مشروع'), PH('Another project', 'مشروع آخر'), PH('One line about it', 'سطر واحد عنه')]]),
          S('bento-work', { eyebrow: T('Work', 'الأعمال'), title: T('Selected work', 'أعمال مختارة'), autoPics: AUTO('work'),
            items: ['l', 's', 's', 'w', 's', 't', 's'].map((size, i) => ({ size, media: '', icon: '', kicker: '', title: PH('Project ' + (i + 1), 'المشروع ' + (i + 1)), text: '', action: A('page', 'work'), color: '', fg: '' })) }),
          S('about-statement', { eyebrow: T('About', 'نبذة'), text: PH('Two sentences about you. Wrap key words in *stars*', 'جملتان عنك. ضع الكلمات المهمة بين *نجمتين*'), link: { label: T('More about me', 'المزيد عني'), action: A('page', 'about') } }),
          S('strip-words', { items: [1, 2, 3, 4, 5].map((n) => PH('Word ' + n, 'كلمة ' + n)) }),
          ctaBand(PH('Have a project in mind?', 'لديك مشروع في بالك؟'), T('Let\'s talk', 'لنتحدّث'))]),
        page('work', T('Work', 'الأعمال'), [
          pageHead('work', T('Work', 'الأعمال'), PH('A line about your work', 'سطر عن أعمالك'), T('', '')),
          S('gallery-filter', { eyebrow: T('', ''), title: T('All work', 'كل الأعمال'), categories: ['@work'], unusedFirst: false })]),
        page('services', T('Services', 'الخدمات'), [
          pageHead('work', T('Services', 'الخدمات'), PH('What you can do for a client', 'ما يمكنك تقديمه للعميل'), T('', ''), { label: T('Let\'s talk', 'لنتحدّث'), action: CONTACT }),
          S('features', { title: T('What I do', 'ما أقدّمه'), items: [1, 2, 3, 4, 5, 6].map((n) => ({ title: PH('Service ' + n, 'الخدمة ' + n), text: PH('A short line', 'سطر قصير'), icon: '' })) }),
          S('steps', { title: T('How a project goes', 'كيف يسير المشروع'), items: [[T('Talk', 'الحديث'), PH('What happens first', 'ما يحدث أولاً')], [T('Sketch', 'المسودة'), PH('What you share', 'ما تشاركه')], [T('Make', 'التنفيذ'), PH('How it is made', 'كيف يُنفّذ')], [T('Deliver', 'التسليم'), PH('What the client receives', 'ما يستلمه العميل')]].map(([title, text]) => ({ title, text })) }),
          ctaBand(PH('Ask for a price', 'اطلب السعر'))]),
        page('about', T('About', 'نبذة'), [
          pageHead('me', T('About', 'نبذة'), PH('Your story in one line', 'قصتك في سطر واحد'), T('', '')),
          S('image-left', { title: PH('Hello, I am …', 'مرحبًا، أنا …'), text: PH('A short paragraph about you', 'فقرة قصيرة عنك'), autoPics: AUTO('me'), bullets: [], button: { label: T('', ''), action: A() } }),
          S('logo-wall', { title: PH('Clients and partners', 'العملاء والشركاء') }),
          S('quotes-3', { items: QUOTES() })]),
        page('contact', T('Contact', 'تواصل'), [
          pageHead('me', T('Contact', 'تواصل'), T('Let\'s talk', 'لنتحدّث'), PH('When you reply', 'متى تردّ')),
          contactCards(b),
          S('contact')])] }) },
];
export const kitById = (id) => BUILTIN_KITS.find((k) => k.id === id) || null;
/** The kit's picture slots: [{ key, label }]. */
export const kitSlots = (kit) => ((kit && kit.slots) || []).map(([key, label]) => ({ key, label }));

/* ---------- names and addresses ---------- */
/** A site address word from its name: "Al Noor Clinic" → "al-noor-clinic". Arabic-only names give "site". */
export function siteIdFrom(name, taken = []) {
  let base = String(name || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 36).replace(/-+$/, '');
  if (base.length < 3) base = 'site' + (base ? '-' + base : '');
  if (['dorma', 'live', 'draft', 'admin'].includes(base)) base += '-site';
  let id = base, n = 2;
  while (taken.includes(id)) id = base + '-' + n++;
  return id;
}
export const siteIdOk = (id) => /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(String(id || '')) && !['dorma', 'live', 'draft', 'admin'].includes(id);
/** A site's own address on GitHub Pages: <Dorma address>/site/<id>/ (built by scripts/sites.mjs after its first Publish). */
export function siteOwnUrl(root, id) { return String(root || '').replace(/\/?$/, '/') + 'site/' + id + '/'; }
/** The built index.html with the site named in it, so the copy at site/<id>/ opens that site (config.ts siteParam). */
export function siteMarker(html, id) {
  if (!siteIdOk(id)) throw new Error('Not a site id: ' + id);
  if (!/<meta charset="utf-8">/.test(html)) throw new Error('index.html has no charset');
  return html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<script>window.__DORMA_SITE__=' + JSON.stringify(id) + '</script>');
}
/**
 * Do the other sites need building again? built: sites.json on the site (or null), now: [{ id, published_at }].
 * Returns why (words) or "".
 */
export function sitesChanged(built, now) {
  const had = new Map(((built && built.sites) || []).map((s) => [s.id, s.published_at]));
  if (!built && !(now || []).length) return '';
  for (const s of now || []) {
    if (!had.has(s.id)) return 'New site to build: ' + s.id;
    if (Date.parse(s.published_at || '') > Date.parse(had.get(s.id) || '')) return 'Published since the last build: ' + s.id;
  }
  const ids = new Set((now || []).map((s) => s.id));
  for (const id of had.keys()) if (!ids.has(id)) return 'Taken off line or deleted: ' + id;
  return '';
}
/** Is this site's own address built yet? sites.json from the Dorma address (or null). */
export const builtSite = (built, id) => ((built && built.sites) || []).find((s) => s.id === id) || null;
/** The address visitors use for a site before its own address is built: the Dorma address with ?site=<id>. */
export function siteAddress(base, id) {
  const u = new URL(base); u.search = id ? '?site=' + encodeURIComponent(id) : ''; u.hash = ''; return u.href;
}

/* ---------- categories for the slots ---------- */
/** A category and its sub-categories (two levels, as in libcats.js). */
function family(cats, id) { const out = new Set([id]); let grew = true; while (grew) { grew = false; (cats || []).forEach((c) => { if (c && out.has(c.parent) && !out.has(c.id)) { out.add(c.id); grew = true; } }); } return out; } // every level under it
/** Pictures in a category (and its sub-categories) of a site: how many, for the wizard. */
export function categoryCount(cfg, id) {
  const fam = family(cfg.categories, id);
  return (cfg.media || []).filter((m) => m && !m.hidden && (m.kind === 'image' || m.kind === 'video') && fam.has(m.category)).length;
}
/** A first guess for each slot: the category whose name or id shares a word with the slot, else none (empty). */
export function guessSlots(cfg, kit) {
  const out = {}, used = new Set();
  const words = { hero: ['hero', 'background', 'cover', 'banner', 'content', 'photo'], work: ['work', 'project', 'portfolio', 'event', 'exhibit', 'brand', 'print'], team: ['team', 'people', 'staff', 'office'],
    products: ['product', 'shop', 'gift', 'item'], place: ['place', 'shop', 'store', 'interior', 'office', 'clinic', 'restaurant'], food: ['food', 'dish', 'menu', 'drink', 'kitchen'], me: ['portrait', 'me', 'studio', 'team'] };
  kitSlots(kit).forEach((s) => {
    const w = words[s.key] || [s.key];
    const c = (cfg.categories || []).filter((x) => x && !x.parent && !used.has(x.id) && categoryCount(cfg, x.id) > 0)
      .find((x) => w.some((k) => (x.id + ' ' + P(x.label)).toLowerCase().includes(k)));
    out[s.key] = c ? c.id : ''; if (c) used.add(c.id);
  });
  return out;
}

/* ---------- building the site ---------- */
/** Replaces every "@slot" string in a tree (in place). */
function mapSlots(v, map) {
  if (Array.isArray(v)) { v.forEach((x, i) => { if (typeof x === 'string' && x[0] === '@' && x.slice(1) in map) v[i] = map[x.slice(1)]; else mapSlots(x, map); }); return; }
  if (!isObj(v)) return;
  Object.keys(v).forEach((k) => { const x = v[k]; if (typeof x === 'string' && x[0] === '@' && x.slice(1) in map) v[k] = map[x.slice(1)]; else mapSlots(x, map); });
}
const hexOk = (v) => /^#[0-9a-f]{6}$/i.test(String(v || ''));
const LANGS = ['en', 'ar', 'both'];
/** The wizard's brand answers, cleaned. */
export function cleanBrand(b = {}) {
  const s = (v, n = 160) => String(v ?? '').trim().slice(0, n);
  return { name: s(b.name, 80) || 'New site', nameAr: s(b.nameAr, 80), line: s(b.line, 160), lineAr: s(b.lineAr, 160), logo: s(b.logo, 80), logoLight: s(b.logoLight, 80),
    colour: hexOk(b.colour) ? b.colour.toLowerCase() : '', colour2: hexOk(b.colour2) ? b.colour2.toLowerCase() : '',
    languages: LANGS.includes(b.languages) ? b.languages : 'both', defaultLang: b.defaultLang === 'ar' ? 'ar' : 'en',
    phone: s(b.phone, 40), whatsapp: s(b.whatsapp, 40), email: s(b.email, 120), address: s(b.address, 200), about: s(b.about, 1200) };
}
const bi = (en, ar) => (ar ? T(en, ar) : T(en, en));

/** Puts the brand on a site (name, line, logo, colours, languages, contact). Used for built-in kits and copies alike. */
export function applyBrand(cfg, brand, { colours = true } = {}) {
  const b = cleanBrand(brand), year = new Date().getFullYear();
  cfg.site = cfg.site || {};
  cfg.site.brand = b.name;
  cfg.site.footer = bi('© ' + year + ' ' + b.name, b.nameAr ? '© ' + year + ' ' + b.nameAr : '');
  cfg.site.languages = b.languages; cfg.site.defaultLang = b.languages === 'ar' ? 'ar' : b.languages === 'en' ? 'en' : b.defaultLang;
  cfg.site.quoteEmail = b.email;
  cfg.site.contact = { phone: b.phone, whatsapp: b.whatsapp, email: b.email }; // what empty Call / WhatsApp / email buttons use (contact.js)
  cfg.site.logo = b.logo; cfg.site.logoLight = b.logoLight || '';
  cfg.site.logoMode = b.logo ? 'image' : 'text';
  if (isObj(cfg.site.logos)) { cfg.site.logos.white = ''; cfg.site.logos.colour = ''; cfg.site.logos.versions = []; }
  cfg.site.seo = { ...(isObj(cfg.site.seo) ? cfg.site.seo : {}), siteUrl: '', description: b.line, image: '', pages: {} };
  if (isObj(cfg.loader)) Object.assign(cfg.loader, { mark: 'wordmark', text: b.name.toUpperCase().slice(0, 24), sub: '', logo: '', image: '' });
  if (colours && cfg.theme) {
    const c1 = b.colour || cfg.theme.accent, c2 = b.colour2 || c1;
    cfg.theme.accent = c1; cfg.theme.light = { ...(cfg.theme.light || {}), accent: c1 };
    cfg.theme.swatches = [{ name: 'Main colour', hex: c1, note: 'buttons, links and highlights' }, { name: 'Second colour', hex: c2, note: 'second accent' }];
    cfg.theme.imageOverlay = { ...(cfg.theme.imageOverlay || {}), c1, c2 };
  }
  if (isObj(cfg.ai)) { cfg.ai.brand = [b.name + (b.nameAr ? ' (' + b.nameAr + ')' : '') + (b.line ? '. ' + b.line : '.'), b.about].filter(Boolean).join('\n'); cfg.ai.arabic = b.nameAr ? 'Write the name as ' + b.nameAr + '.' : ''; cfg.ai.refs = []; }
  return cfg;
}

/**
 * A new site from a built-in kit.
 * @param {any} starter  normalize(null): every default setting (the caller passes it, so this stays pure)
 * @param {any} source   the site the wizard runs in: its Library and categories are offered for the slots
 * @param {{ kit: string, brand: object, slots?: Record<string,string> }} o   slots: slot key → source category id ("" = new empty category)
 */
export function buildFromKit(starter, source, { kit, brand, slots = {} }) {
  const K = kitById(kit); if (!K) throw new Error('Unknown kit ' + kit);
  const b = cleanBrand(brand), out = clone(starter), made = K.build(b);
  out.contentVersion = starter.contentVersion; // never pull in Dorma's starter pages
  out.pages = made.pages; out.modals = made.modals; out.flows = made.flows;
  out.site = { ...out.site, homePage: 'home', cta: { label: T('Contact us', 'تواصل معنا'), action: CONTACT }, showNumbers: false };
  out.blocks = []; out.posts = []; out.products = []; out.styles = []; out.libIgnore = []; out.catMoved = {};
  out.stock = { ...(out.stock || {}), rejected: [] };
  out.health = { ...(out.health || {}), ignore: [] };
  if (isObj(out.glossary)) out.glossary = { ...out.glossary, terms: [], closings: [] };
  if (isObj(out.bottomBar) && Array.isArray(out.bottomBar.items)) { // keep the menu on with the new brand's own number, never Dorma's
    const own = { call: b.phone || '', whatsapp: b.whatsapp || b.phone || '', email: b.email || '' };
    const pids = new Set(out.pages.map((p) => p && p.id)), mids = new Set(out.modals.map((m) => m && m.id));
    out.bottomBar.items = out.bottomBar.items
      .filter((it) => !(it && it.action && ((it.action.type === 'page' && !pids.has(it.action.target)) || (it.action.type === 'modal' && !mids.has(it.action.target)))))
      .map((it) => it && it.action && it.action.type in own ? { ...it, action: { ...it.action, target: own[it.action.type] } } : it);
  }
  if (isObj(out.waButton)) out.waButton = { ...out.waButton, show: false, number: '' }; // a new site never opens Dorma's WhatsApp
  out.theme = { ...out.theme, ink: K.colours.ink, panel: K.colours.panel, fg: K.colours.fg, display: K.fonts.display, body: K.fonts.body, myPalettes: [],
    header: { ...(out.theme.header || {}), bg: K.colours.ink } };
  applyBrand(out, { ...b, colour: b.colour || K.colours.accent, colour2: b.colour2 || K.colours.second });
  // Library: the generated scenes stay (they show while a category is empty); each slot gets its category
  const srcCats = (source && source.categories) || [], srcMedia = (source && source.media) || [];
  out.categories = []; out.media = (out.media || []).filter((m) => m && m.kind === 'scene');
  const map = {}, addCat = (c) => { if (!out.categories.some((x) => x.id === c.id)) out.categories.push(clone(c)); };
  kitSlots(K).forEach((s) => {
    const pick = slots[s.key] || '', from = pick && srcCats.find((c) => c && c.id === pick);
    if (from) {
      const fam = family(srcCats, from.id);
      srcCats.filter((c) => c && fam.has(c.id)).forEach((c) => addCat({ ...c, page: '' }));
      srcMedia.filter((m) => m && fam.has(m.category) && !out.media.some((x) => x.id === m.id)).forEach((m) => out.media.push(clone(m)));
      map[s.key] = from.id;
    } else {
      let id = s.key, n = 2; while (out.categories.some((c) => c.id === id) || srcCats.some((c) => c && c.id === id && !Object.values(slots).includes(id))) id = s.key + '-' + n++;
      addCat({ id, label: s.label }); map[s.key] = id;
    }
  });
  if (!out.categories.some((c) => c.id === 'backgrounds')) out.categories.push({ id: 'backgrounds', label: 'Backgrounds & Textures' });
  mapSlots(out.pages, map); mapSlots(out.modals, map);
  if (b.logo && !out.media.some((m) => m.id === b.logo)) { const m = srcMedia.find((x) => x && x.id === b.logo); if (m) { out.media.push(clone(m)); addCat({ id: m.category, label: (srcCats.find((c) => c.id === m.category) || {}).label || m.category }); } }
  if (b.logoLight && !out.media.some((m) => m.id === b.logoLight)) { const m = srcMedia.find((x) => x && x.id === b.logoLight); if (m) out.media.push(clone(m)); }
  out.site.kit = { from: K.id, type: K.type, made: new Date().toISOString().slice(0, 10), placeholders: true };
  return out;
}

/**
 * A new site from a whole site's settings (a saved kit, or "Copy this site"). Blog posts, products and the
 * studio-only lists are left out unless asked; the pictures stay (they are the same files).
 */
export function buildFromCopy(config, { brand, keepColours = true, keepPosts = false, keepProducts = false, name = '' }) {
  const out = kitFromSite(config, { keepPosts, keepProducts });
  applyBrand(out, brand, { colours: !keepColours });
  out.site.kit = { from: name || 'copy', type: 'saved', made: new Date().toISOString().slice(0, 10), placeholders: false };
  return out;
}

/** Settings to keep as a kit: the whole site without what belongs to one business only. */
export function kitFromSite(cfg, { keepPosts = false, keepProducts = false } = {}) {
  const out = clone(cfg);
  if (!keepPosts) out.posts = [];
  if (!keepProducts) out.products = [];
  out.branches = []; // addresses and numbers belong to one business
  if (isObj(out.stock)) out.stock.rejected = [];
  if (isObj(out.ai)) out.ai.refs = [];
  if (isObj(out.site)) { delete out.site.kit; if (isObj(out.site.seo)) out.site.seo = { ...out.site.seo, siteUrl: '' }; }
  out.health = { ...(out.health || {}), ignore: [] };
  return out;
}

/** Size of a settings object in KB (kits and sites are one row each; the free database holds 500 MB). */
export const sizeKB = (cfg) => Math.round(JSON.stringify(cfg || {}).length / 1024);

/* ---------- placeholder words ---------- */
const PH_RE = /(^|[^[])\[([^[\]\n]{2,120})\](?!\])/g;
/** The placeholder words in one string. */
export function placeholdersIn(s) { const out = []; String(s || '').replace(PH_RE, (_, a, w) => { out.push(w.trim()); return ''; }); return out; }
/**
 * Every placeholder word left on a site: [{ where, text, go }] (go opens the studio there: { panel, sel, section }).
 * Looks at the site settings, pages, modals, flows and saved sections; hidden sections count too (they are still there).
 */
export function placeholders(cfg) {
  const out = [];
  const walk = (v, where, go) => {
    if (typeof v === 'string') { placeholdersIn(v).forEach((text) => out.push({ where, text, go })); return; }
    if (Array.isArray(v)) { v.forEach((x) => walk(x, where, go)); return; }
    if (isObj(v)) Object.keys(v).forEach((k) => { if (k !== 'id' && k !== 'svg') walk(v[k], where, go); });
  };
  const site = cfg.site || {};
  ['brand', 'footer', 'cta'].forEach((k) => walk(site[k], 'Site basics', { panel: 'site' }));
  (cfg.pages || []).forEach((p) => { if (!isObj(p)) return; const pw = 'Page: ' + (P(p.title) || p.id);
    walk(p.title, pw, { panel: 'pages', sel: p.id });
    (p.sections || []).forEach((s) => isObj(s) && walk(s, pw, { panel: 'pages', sel: p.id, section: s.id })); });
  (cfg.modals || []).forEach((m) => isObj(m) && walk(m, 'Pop-up: ' + (m.name || P(m.title) || m.id), { panel: 'modals', sel: m.id }));
  (cfg.flows || []).forEach((f) => isObj(f) && walk(f.items, 'Flow: ' + (f.name || f.id), { panel: 'flows', sel: f.id }));
  (cfg.blocks || []).forEach((b) => isObj(b) && walk(b.section, 'Saved section: ' + (P(b.name) || b.id), { panel: 'blockLib', sel: b.id }));
  return out;
}
/** Placeholders grouped by place, for the studio list: [{ where, go, texts }] */
export function placeholderGroups(cfg) {
  const m = new Map();
  placeholders(cfg).forEach((x) => { const k = x.where + '|' + (x.go.section || ''); if (!m.has(k)) m.set(k, { where: x.where, go: x.go, texts: [] }); const g = m.get(k); if (!g.texts.includes(x.text)) g.texts.push(x.text); });
  return [...m.values()];
}
/** Should Publish warn? Sites made from a built-in kit, while any placeholder is left. */
export const publishWarning = (cfg) => (cfg && cfg.site && isObj(cfg.site.kit) && cfg.site.kit.placeholders ? placeholders(cfg).length : 0);

/* ---------- what visitors see when a site isn't published ---------- */
export function notPublished(starter, id = '') {
  const out = clone(starter);
  out.site = { ...out.site, brand: '', footer: T('', ''), cta: { label: T('', ''), action: A() }, logoMode: 'text', showStudioLink: true, homePage: 'home' };
  out.loader = { ...out.loader, enabled: false };
  out.pages = [page('home', T('Coming soon', 'قريبًا'), [{ ...S('cta', { title: T('This website is not published yet.', 'هذا الموقع غير منشور بعد.'), text: T(id ? 'Address: ' + id : '', ''), button: { label: T('', ''), action: A() } }), id: 'np' }])];
  out.modals = []; out.flows = []; out.posts = []; out.products = []; out.blocks = []; out.media = (out.media || []).filter((m) => m && m.kind === 'scene');
  out.contentVersion = starter.contentVersion;
  out.__notPublished = true;
  return out;
}

/* ---------- a small drawing of a kit's home page (wizard cards) ---------- */
const DRAW = { heroCarousel: 34, hero: 18, about: 10, cards: 16, bento: 22, quotes: 10, cta: 8, gallery: 20, imageText: 16, steps: 10, faq: 12, team: 14, features: 12, shop: 18, contact: 14, marquee: 6, logoWall: 8 };
export function kitThumbSvg(kit, accent = '') {
  const c = kit.colours || { ink: '#0b1630', panel: '#16223d', fg: '#eef2fa', accent: '#ffc93c' }, ac = hexOk(accent) ? accent : c.accent;
  const pages = kit.build ? kit.build(cleanBrand({ name: 'Brand' })).pages : [];
  const home = (pages[0] && pages[0].sections) || [];
  let y = 8; const bars = [];
  home.forEach((s, i) => { const hgt = DRAW[s.type] || 12; if (y + hgt > 118) return;
    if (s.type === 'heroCarousel' || s.type === 'hero') bars.push(`<rect x="4" y="${y}" width="152" height="${hgt}" rx="2" fill="${c.panel}"/><rect x="12" y="${y + hgt - 13}" width="60" height="4" rx="1" fill="${c.fg}" opacity=".85"/><rect x="12" y="${y + hgt - 7}" width="18" height="3" rx="1" fill="${ac}"/>`);
    else if (s.type === 'cards' || s.type === 'features' || s.type === 'team') bars.push([0, 1, 2].map((k) => `<rect x="${8 + k * 49}" y="${y}" width="45" height="${hgt - 3}" rx="2" fill="${c.panel}"/>`).join(''));
    else if (s.type === 'bento' || s.type === 'gallery') bars.push(`<rect x="8" y="${y}" width="70" height="${hgt - 3}" rx="2" fill="${c.panel}"/><rect x="81" y="${y}" width="33" height="${(hgt - 6) / 2}" rx="2" fill="${c.panel}"/><rect x="117" y="${y}" width="35" height="${(hgt - 6) / 2}" rx="2" fill="${c.panel}"/><rect x="81" y="${y + (hgt - 3) / 2}" width="71" height="${(hgt - 6) / 2}" rx="2" fill="${c.panel}"/>`);
    else if (s.type === 'cta') bars.push(`<rect x="50" y="${y + 1}" width="60" height="3" rx="1" fill="${c.fg}" opacity=".7"/><rect x="66" y="${y + 6}" width="28" height="4" rx="2" fill="${ac}"/>`);
    else bars.push(`<rect x="8" y="${y + 2}" width="${i % 2 ? 110 : 140}" height="3" rx="1" fill="${c.fg}" opacity=".5"/><rect x="8" y="${y + 7}" width="${i % 2 ? 80 : 96}" height="3" rx="1" fill="${c.fg}" opacity=".3"/>`);
    y += hgt + 3; });
  return `<svg viewBox="0 0 160 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${(kit.name || '').replace(/"/g, '')}"><rect width="160" height="120" rx="4" fill="${c.ink}"/><rect x="0" y="0" width="160" height="6" fill="${c.panel}"/><circle cx="7" cy="3" r="1.4" fill="${ac}"/>${bars.join('')}</svg>`;
}
/** Page names of a kit, for the wizard. */
export const kitPages = (kit) => (kit && kit.build ? kit.build(cleanBrand({ name: 'Brand' })).pages.map((p) => P(p.title)) : []);
