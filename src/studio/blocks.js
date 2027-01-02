/* ================= REUSABLE BLOCKS · MODEL =================
   Pure helpers (no DOM; tested in tests/blocks.test.ts).

   A block is a saved section: { id:"b-xxxxxx", name, group, note, section:{ type, ...its settings }, savedAt }.
   Blocks live in cfg.blocks and are made from a template (TEMPLATES below: photo grid, cards, image and text, questions…),
   or saved from any section on a page ("Save to use later").

   A block goes on a page or a modal in one of two ways:
   - Linked: the page holds { id, type:"block", blockId, anchor?, hidden? }. The site shows the saved section, so editing it
     under Saved sections changes every page that uses it. The placement keeps its own label and Shown / Hidden.
   - Copy: the block's section is copied onto the page and edited there, on its own.
   expandBlocks() swaps every linked placement for the saved section before the site draws a page. */
/* The section defaults (data.js SECTION_BLANK), handed over by data.js so this file imports nothing but libcats.js
   (proposals.js and seo.js use it too, and data.js imports proposals.js). */
import { asSaved, adById, plainCarousel, deleteAd } from "./adcarousels";
import { inCategory } from "./libcats"; // pure, imports nothing
import { boxHosts, savedIn } from "./insidebox"; // pure, imports nothing
import { LAYOUT_DESIGNS, designSection } from "./layoutstarts"; // pure, imports nothing
import { A_SIZES, B_SIZES, ENVELOPE_SIZES, sizeEntry } from "./papersizes"; // pure, imports nothing
import { OPENING_TEMPLATES } from './openings';
const bothNames = (s) => ({ ...sizeEntry(s), name: T2(s.name, s.name) }); // size names read the same in both languages
let SECTION_BLANK = {};
export function setSectionBlanks(b) { SECTION_BLANK = b || {}; }

const A = (type = "none", target = "") => ({ type, target });
const rid = (p) => p + "-" + Math.random().toString(36).slice(2, 8);
const clone = (o) => JSON.parse(JSON.stringify(o));
const P = (v) => (v && typeof v === "object" ? v.en || v.ar || "" : String(v ?? ""));

/** Groups shown in the template gallery and the Blocks list. */
export const BLOCK_GROUPS = [
  ["intro", "Intros and headers"], ["photos", "Photos"], ["services", "Services"], ["news", "News"], ["video", "Video"], ["cards", "Cards and lists"], ["text", "Text and pictures"], ["questions", "Questions"],
  ["people", "People and clients"], ["numbers", "Numbers and steps"], ["offers", "Offers and packages"], ["shop", "Shop and products"], ["action", "Calls to action and forms"], ["mine", "Saved from pages"]
];
export const groupName = (id) => (BLOCK_GROUPS.find((g) => g[0] === id) || [id, "Other"])[1];

const card = (title, text, extra = {}) => ({ media: "", icon: "", kicker: "", title, text, tag: "", button: { label: "", action: A() }, whole: false, ...extra });
const q = (title, text) => ({ title, text });
const T2 = (en, ar) => ({ en, ar });
/* Sample services for a site with no services tree yet. A site with a tree gets its own services instead (templatefit.js). */
const svc = (en, ar) => ({ title: T2(en, ar), text: "", action: A(), icon: "", media: "", sub: false });
const group = (en, ar, items) => ({ title: T2(en, ar), text: "", icon: "", media: "", button: { label: "", action: A() }, items });
export const SAMPLE_SERVICES = () => [
  group("Design", "التصميم", [svc("First service", "الخدمة الأولى"), svc("Second service", "الخدمة الثانية"), svc("Third service", "الخدمة الثالثة")]),
  group("Print", "الطباعة", [svc("First service", "الخدمة الأولى"), svc("Second service", "الخدمة الثانية"), svc("Third service", "الخدمة الثالثة")])
];

/* Every template starts from the section's own defaults (SECTION_BLANK) and adds sample words, in English and Arabic, to replace.
   No invented clients, numbers or results: samples say what goes where. Icons are ids from Design → Text and icons → Icons (missing ones just don't show). */
const W = T2("Write the answer here.", "اكتب الإجابة هنا.");
/** The placeholder for a fact only Dorma can give (case studies, pricing). */
const TBS = T2("[To be supplied]", "[تُضاف لاحقاً]");
const LINE = T2("One or two lines about it.", "سطر أو سطران عنه.");
const QUOTE_BTN = (en = "Request a quote", ar = "اطلب عرض سعر") => ({ label: T2(en, ar), action: A("modal", "md-quote") });
/* Points on the ready booth (places on the model: modelplaces.js) */
const BOOTH_POINTS = () => [
  { title: T2("Back wall", "الجدار الخلفي"), text: T2("The first thing people see from the aisle. Printed in one piece, so there are no lines across your design.", "أول ما يراه الزوار من الممر. يُطبع قطعة واحدة فلا تظهر فواصل على التصميم."), at: [0.198, 0.253, -0.668, 0, 0, 1] },
  { title: T2("Counter", "الكاونتر"), text: T2("Where the conversation starts, with room for samples inside.", "حيث يبدأ الحديث، وبداخله مساحة للعينات."), at: [0.369, -0.277, 0.392, 0, 0, 1] },
  { title: T2("Brochure stand", "ستاند البروشورات"), text: T2("Your printed material, within reach.", "موادك المطبوعة في متناول الزوار."), at: [-0.453, -0.214, 0.258, 0, 0, 1] },
  { title: T2("Lighting", "الإضاءة"), text: T2("Spotlights that keep the graphics bright.", "إضاءة موجّهة تُبرز التصميم."), at: [0, 0.664, -0.481, 0, 0.764, 0.645] } ];
/* folded: near-copies of another template, now a choice on it (size, shape). They stay for older pages, plans and site kits, and no list offers them. */
export const TEMPLATES = [
  /* ---- intros and headers ---- */
  { id: "hero-page", group: "intro", type: "hero", label: "Page header with a picture", hint: "A compact opening for an inner page: small line, heading, a short line and one button over a picture.",
    make: () => ({ fresh: "split", eyebrow: T2("Our services", "خدماتنا"), title: T2("A clear heading for this page", "عنوان واضح لهذه الصفحة"), lede: T2("One sentence that says what the visitor will find here.", "جملة واحدة تقول للزائر ما سيجده هنا."), height: "compact", button: QUOTE_BTN() }) },
  { id: "hero-full", group: "intro", type: "hero", label: "Full-screen opening", hint: "A big first screen with one strong line. For the home page or a campaign page.",
    make: () => ({ fresh: "frame", eyebrow: T2("Dorma Advertising", "دورما للدعاية"), title: T2("Ideas, design, print and production", "أفكار وتصميم وطباعة وإنتاج"), lede: T2("Write one line about what you do best.", "اكتب سطرًا واحدًا عن أفضل ما تقدّمه."), height: "full", button: { label: T2("See our work", "شاهد أعمالنا"), action: A() } }) },
  { id: "about-statement", group: "intro", type: "about", label: "Short statement with highlighted words", hint: "One or two sentences, with the key words in colour. Wrap words in *stars* to highlight them.",
    make: () => ({ fresh: "giant", eyebrow: T2("About us", "من نحن"), text: T2("Since *2000*, Dorma Advertising brings creative work and *printing and production* together.", "منذ عام *2000*، تجمع دورما للدعاية بين العمل الإبداعي و*الطباعة والإنتاج*."), link: { label: T2("More about us", "المزيد عنّا"), action: A() } }) },
  { id: "division-intro", group: "intro", type: "division", label: "Division intro (picture, text, linked services)", hint: "Introduce a division with a picture, a short paragraph and its services as links. Takes the words and links from your services tree.",
    make: () => ({ fresh: "panel", eyebrow: T2("Division", "قسم"), title: T2("Dorma Agency", "دورما للدعاية"), text: T2("A short paragraph about this division and who it helps.", "فقرة قصيرة عن هذا القسم ومن يخدم."), media: "",
      button: { label: "", action: A() },
      items: [["Creative & Design", "الإبداع والتصميم", "i-pen"], ["Digital Marketing", "التسويق الرقمي", "i-screen"], ["Events Management", "إدارة الفعاليات", "i-people"]]
        .map(([en, ar, icon]) => ({ title: T2(en, ar), text: "", action: A(), icon })) }) },
  /* ---- photos ---- */
  { id: "gallery-filter", group: "photos", type: "gallery", label: "Photo grid with filters", hint: "Fills itself from Library categories, with a filter button per category. Click a photo to enlarge it.",
    make: () => ({ fresh: "wall", eyebrow: T2("Portfolio", "أعمالنا"), title: T2("Our work", "من أعمالنا"), source: "library", filterMain: true, filterBy: "category", layout: "grid", cols: 4, ratio: "1/1", lightbox: true }) },
  { id: "gallery-latest", group: "photos", type: "gallery", label: "Latest work (six newest photos)", hint: "The six newest pictures from the Library categories you tick, no filters. New uploads appear by themselves.",
    make: () => ({ fresh: "stagger", eyebrow: T2("Recent", "أحدث الأعمال"), title: T2("Latest work", "أحدث أعمالنا"), source: "library", filterBy: "none", layout: "grid", cols: 3, phoneCols: 2, ratio: "4/3", limit: 6, captions: "hover", lightbox: true }) },
  { id: "gallery-masonry", group: "photos", type: "gallery", label: "Masonry photo wall", hint: "Natural photo heights, three columns, on a dark wall. Starts with your nine newest photos; or pick them.",
    make: () => ({ fresh: "wall", title: T2("Gallery", "معرض الصور"), source: "library", filterBy: "none", layout: "masonry", cols: 3, limit: 9, captions: "below", lightbox: true }) },
  { id: "gallery-mosaic", group: "photos", type: "gallery", label: "Mosaic (one big photo)", hint: "The first photo is huge, four more sit under it. Starts with your newest photos; pick your own for a featured project.",
    make: () => ({ fresh: "lead", title: T2("Featured project", "مشروع مميّز"), source: "library", filterBy: "none", layout: "mosaic", cols: 4, limit: 5, ratio: "1/1", lightbox: true }) },
  { id: "before-after", folded: true, group: "photos", type: "cards", label: "Before and after", hint: "Two pictures side by side, labelled Before and After. For a shop front, a booth or a rebrand.",
    make: () => ({ eyebrow: T2("Before and after", "قبل وبعد"), title: T2("What changed", "ما الذي تغيّر"), cols: 2, style: "plain", ratio: "4/3", align: "center",
      items: [card(T2("Before", "قبل"), T2("How it looked.", "كيف كان.")), card(T2("After", "بعد"), T2("How it looks now.", "كيف أصبح."))] }) },
  { id: "photo", group: "photos", type: "photo", label: "One picture, any size", hint: "One picture on its own: small, half the page, page width or edge to edge. Choose its size, shape and filter.", make: () => ({}) },
  { id: "photo-medium", folded: true, group: "photos", type: "photo", label: "Image, medium (half the page)", hint: "One picture, half the page wide, centred. Full width on phones.", make: () => ({ width: "medium", ratio: "4/3", mask: "rounded" }) },
  { id: "photo-small", folded: true, group: "photos", type: "photo", label: "Image, small (a third)", hint: "A small picture, a third of the page, e.g. a badge or a product shot.", make: () => ({ width: "small", ratio: "1/1", mask: "rounded", fit: "contain" }) },
  { id: "photo-full", folded: true, group: "photos", type: "photo", label: "Image, full width (edge to edge)", hint: "One wide picture from edge to edge of the screen.", make: () => ({ width: "full", ratio: "21/9" }) },
  /* ---- services ---- */
  { id: "services-columns", group: "services", type: "services", label: "Services in two columns", hint: "Your groups side by side, each service a row that opens its page. Fills itself from your services tree.",
    make: () => ({ fresh: "bold", layout: "columns", groups: SAMPLE_SERVICES() }) },
  { id: "services-cards", group: "services", type: "services", label: "Services as cards", hint: "A heading per group and a card per service; sub-services as small links on their card. Fills itself from your services tree.",
    make: () => ({ fresh: "bold", layout: "cards", groups: SAMPLE_SERVICES() }) },
  { id: "services-tiles", group: "services", type: "services", label: "Services: one big tile per group", hint: "A tall picture tile per group with its services listed; the tile opens the group. Fills itself from your services tree.",
    make: () => ({ fresh: "bold", layout: "tiles", showPics: true, showText: false, groups: SAMPLE_SERVICES() }) },
  { id: "services-honeycomb", group: "services", type: "services", label: "Services in a honeycomb", hint: "Picture hexagons around a middle one that says Your project. Each opens its service. Fills itself from your services tree; two by two on phones.",
    make: () => ({ fresh: "", layout: "honeycomb", showPics: true, showText: false, levels: "1", centre: { label: T2("Your project", "مشروعك"), action: A("whatsapp") }, groups: SAMPLE_SERVICES() }) },
  { id: "services-folders", group: "services", type: "services", label: "Services in coloured folders", hint: "Folder tabs in blue, yellow, red and green; each opens to its cards with pictures. Fills itself from your services tree.",
    make: () => ({ fresh: "", layout: "folders", showPics: true, showText: false, eyebrow: T2("Browse", "تصفّح"), title: T2("Explore our files", "استكشف ملفاتنا"), groups: SAMPLE_SERVICES() }) },
  /* ---- news ---- */
  { id: "news-slider", group: "news", type: "blog", label: "News slider (for the Home page)", hint: "One story at a time with a big picture and an effect between stories. Moves on by itself, swipes on phones.",
    make: () => ({ fresh: "front", title: T2("Latest news", "آخر الأخبار"), style: "slider", limit: 5, filters: false, effect: "fade" }) },
  { id: "news-page", group: "news", type: "blog", label: "News page layout", hint: "The featured story with the latest beside it, then a row per category, then the earlier posts.",
    make: () => ({ fresh: "front", title: T2("News & Insights", "الأخبار والمقالات"), style: "magazine", limit: 0, filters: true }) },
  { id: "news-cards", group: "news", type: "blog", label: "Latest three posts as cards", hint: "Three cards, newest first. Good under a service or on the About page.",
    make: () => ({ fresh: "front", title: T2("Latest posts", "أحدث المقالات"), style: "grid", limit: 3, filters: false }) },
  { id: "service-detail", group: "services", type: "imageText", label: "Service detail: picture, what's included, quote button", hint: "For a service page or pop-up: what the service is, a short list of what's included, and a Request a quote button.",
    make: () => ({ fresh: "layer", eyebrow: T2("Service", "الخدمة"), title: T2("The service name", "اسم الخدمة"), text: T2("Two or three lines: what it is and who it is for.", "سطران أو ثلاثة: ما هي الخدمة ولمن هي."),
      bullets: [T2("What's included, first point", "ما تشمله الخدمة، النقطة الأولى"), T2("Second point", "النقطة الثانية"), T2("Third point", "النقطة الثالثة")],
      button: QUOTE_BTN(), side: "left", split: "50", ratio: "4/3" }) },
  { id: "service-features", group: "services", type: "features", label: "What's included (icons)", hint: "A grid of short items with an icon each: materials, sizes, finishes, extras.",
    make: () => ({ fresh: "blocks", eyebrow: T2("Included", "ما تشمله"), title: T2("What's included", "ما الذي تشمله الخدمة"), cols: 3,
      items: [["Design", "التصميم", "i-pen"], ["Printing", "الطباعة", "i-print"], ["Packaging", "التغليف", "i-box"], ["Installation", "التركيب", "i-gear"], ["Delivery", "التوصيل", "i-truck"], ["Follow-up", "المتابعة", "i-check"]]
        .map(([en, ar, icon]) => ({ title: T2(en, ar), text: "", icon })) }) },
  { id: "service-article", group: "services", type: "article", label: "Service write-up (headings ready)", hint: "A text page with the usual headings already in place: what it is, how we work, what you get.",
    make: () => ({ fresh: "read", eyebrow: T2("Service", "الخدمة"), title: T2("About this service", "عن هذه الخدمة"),
      body: T2("## What it is\n\nWrite two or three lines here.\n\n## How we work\n\n- Brief\n- Design and proof\n- Production\n- Delivery\n\n## What you get\n\nWrite what the client receives.",
        "## ما هي\n\nاكتب سطرين أو ثلاثة هنا.\n\n## كيف نعمل\n\n- الموجز\n- التصميم والبروفة\n- الإنتاج\n- التسليم\n\n## ما الذي تحصل عليه\n\nاكتب ما يستلمه العميل.") }) },
  /* ---- video ---- */
  { id: "video-head", group: "video", type: "video", label: "YouTube video with a heading", hint: "Heading and a short line above the video, page width.", make: () => ({ eyebrow: T2("Video", "فيديو"), title: T2("See how we work", "شاهد كيف نعمل"), width: "page" }) },
  { id: "video-phone", group: "video", type: "stylePhoneVideo", label: "Your Short inside a phone", hint: "A phone that turns towards visitors and plays your video, with words beside it. Paste a YouTube link or pick a Library video.",
    make: () => ({ title: T2("See us at *work*", "شاهدنا *نعمل*"), text: T2("One or two sentences about the video.", "جملة أو جملتان عن الفيديو."), button: QUOTE_BTN() }) },
  { id: "video-dots", group: "video", type: "styleDotsVideo", label: "Your logo in dots becomes the video", hint: "Hundreds of dots form your logo, then fly into place and turn into your video. Paste a YouTube link or pick a Library video.",
    make: () => ({ draw: "logo" }) },
  { id: "video-dots-word", group: "video", type: "styleDotsVideo", label: "The word Watch becomes the video", hint: "The dots write Watch, visitors press the button, and the dots turn into your video.",
    make: () => ({ draw: "word", word: T2("Watch", "شاهد"), opens: "press" }) },
  { id: "video-short", group: "video", type: "video", label: "YouTube Short (tall)", hint: "A tall 9:16 video, small and centred. Full width on phones.", make: () => ({ width: "small", ratio: "9/16" }) },
  /* ---- cards and lists ---- */
  { id: "cards-3", group: "cards", type: "cards", label: "Three cards", hint: "Picture, heading, text and a button on each card.",
    make: () => ({ fresh: "solid", title: T2("What we offer", "ماذا نقدّم"), cols: 3, style: "boxed", items: [card(T2("First card", "البطاقة الأولى"), LINE), card(T2("Second card", "البطاقة الثانية"), LINE), card(T2("Third card", "البطاقة الثالثة"), LINE)] }) },
  { id: "cards-4-icons", group: "cards", type: "cards", label: "Four cards with icons", hint: "Small icon on top instead of a picture. Good for services or values.",
    make: () => ({ fresh: "icons", title: T2("Why work with us", "لماذا تعمل معنا"), cols: 4, style: "outline", align: "center",
      items: [["Ideas", "الأفكار", "i-idea"], ["Care", "الاهتمام", "i-care"], ["Commitment", "الالتزام", "i-check"], ["Teamwork", "العمل المشترك", "i-link"]].map(([en, ar, icon]) => card(T2(en, ar), T2("A short line.", "سطر قصير."), { icon })) }) },
  { id: "cards-overlay", group: "cards", type: "cards", label: "Picture cards (text over the picture)", hint: "Big pictures with the heading on top. Each card can open a page or pop-up.",
    make: () => ({ fresh: "posters", title: T2("Explore", "استكشف"), cols: 3, style: "overlay", ratio: "4/5", items: [card(T2("First", "الأولى"), "", { whole: true }), card(T2("Second", "الثانية"), "", { whole: true }), card(T2("Third", "الثالثة"), "", { whole: true })] }) },
  { id: "cards-filter", group: "cards", type: "cards", label: "Cards with filter buttons", hint: "Give each card a tag; buttons above filter the cards.",
    make: () => ({ fresh: "solid", title: T2("Projects", "المشاريع"), cols: 3, style: "plain", filters: true, items: [card(T2("Project one", "المشروع الأول"), "", { tag: T2("Print", "طباعة") }), card(T2("Project two", "المشروع الثاني"), "", { tag: T2("Events", "فعاليات") }), card(T2("Project three", "المشروع الثالث"), "", { tag: T2("Print", "طباعة") })] }) },
  { id: "features", group: "cards", type: "features", label: "Feature list (icons and short lines)", hint: "A tidy grid of short items with icons.",
    make: () => ({ fresh: "blocks", title: T2("What's included", "ما الذي يشمله"), cols: 3, items: [["Item one", "البند الأول"], ["Item two", "البند الثاني"], ["Item three", "البند الثالث"]].map(([en, ar]) => ({ title: T2(en, ar), text: "", icon: "" })) }) },
  { id: "news-latest", folded: true, group: "cards", type: "blog", label: "Latest news (three newest)", hint: "The three newest news posts as cards. Posts are written under Pages and content → News and articles.",
    make: () => ({ title: T2("Latest news", "آخر الأخبار"), show: "news", limit: 3, filters: false, style: "grid" }) },
  /* ---- text and pictures ---- */
  { id: "image-left", group: "text", type: "imageText", label: "Picture left, text right", hint: "Heading, text, bullet points and a button beside a picture.",
    make: () => ({ fresh: "layer", title: T2("A heading for this part", "عنوان لهذا الجزء"), text: T2("A few lines about it.", "بضعة أسطر عنه."), side: "left", bullets: [T2("First point", "النقطة الأولى"), T2("Second point", "النقطة الثانية")], button: { label: T2("Learn more", "اعرف المزيد"), action: A() } }) },
  { id: "image-right", group: "text", type: "imageText", label: "Text left, picture right", hint: "The same, mirrored. Alternate the two down a page.",
    make: () => ({ fresh: "layer", title: T2("A heading for this part", "عنوان لهذا الجزء"), text: T2("A few lines about it.", "بضعة أسطر عنه."), side: "right", button: { label: T2("Get in touch", "تواصل معنا"), action: A("modal", "md-quote") } }) },
  { id: "image-third", folded: true, group: "text", type: "imageText", label: "Small picture (1/3) beside the text", hint: "The picture takes a third of the row, the text two thirds.",
    make: () => ({ title: T2("A heading for this part", "عنوان لهذا الجزء"), text: T2("A few lines about it.", "بضعة أسطر عنه."), side: "left", split: "33", ratio: "1/1" }) },
  { id: "image-big", folded: true, group: "text", type: "imageText", label: "Large picture with a short text", hint: "Picture takes most of the width.",
    make: () => ({ title: T2("A heading for this part", "عنوان لهذا الجزء"), text: T2("A few lines about it.", "بضعة أسطر عنه."), side: "left", split: "60", ratio: "16/9" }) },
  { id: "article", group: "text", type: "article", label: "Text article", hint: "Paragraphs with headings, links and pictures.",
    make: () => ({ fresh: "read", title: T2("A heading", "عنوان"), body: T2("Write here. Leave an empty line between paragraphs.", "اكتب هنا. اترك سطرًا فارغًا بين الفقرات.") }) },
  /* ---- questions ---- */
  { id: "faq", group: "questions", type: "faq", label: "Questions and answers", hint: "Click a question to open its answer. Search engines can show them as rich results.",
    make: () => ({ fresh: "open", title: T2("Questions and answers", "أسئلة وأجوبة"), items: [q(T2("What do you offer?", "ما الذي تقدّمونه؟"), W), q(T2("How long does it take?", "كم يستغرق العمل؟"), W), q(T2("How do I ask for a quote?", "كيف أطلب عرض سعر؟"), W)] }) },
  { id: "faq-print", group: "questions", type: "faq", label: "Printing questions", hint: "The usual print questions: files, proofs, timing, quantities and delivery. Write your own answers.",
    make: () => ({ fresh: "open", eyebrow: T2("Printing", "الطباعة"), title: T2("Printing questions", "أسئلة عن الطباعة"), items: [
      q(T2("Which file types do you accept?", "ما أنواع الملفات التي تقبلونها؟"), W), q(T2("Will I see a proof before printing?", "هل أرى نسخة تجريبية قبل الطباعة؟"), W),
      q(T2("How long does a print job take?", "كم يستغرق تنفيذ الطباعة؟"), W), q(T2("Is there a minimum quantity?", "هل هناك حد أدنى للكمية؟"), W), q(T2("Do you deliver and install?", "هل تقومون بالتوصيل والتركيب؟"), W)] }) },
  { id: "faq-agency", group: "questions", type: "faq", label: "Agency questions", hint: "The usual questions before a creative or marketing project. Write your own answers.",
    make: () => ({ fresh: "open", eyebrow: T2("Agency", "الوكالة"), title: T2("Before we start", "قبل أن نبدأ"), items: [
      q(T2("What do you need from me to start?", "ماذا تحتاجون مني للبدء؟"), W), q(T2("How many changes are included?", "كم عدد التعديلات المشمولة؟"), W),
      q(T2("Who owns the final designs?", "لمن تعود ملكية التصاميم النهائية؟"), W), q(T2("Can you handle the printing too?", "هل يمكنكم تولّي الطباعة أيضًا؟"), W)] }) },
  { id: "faq-2col", group: "questions", type: "faq", label: "Questions in two columns, with search", hint: "For a longer list.",
    make: () => ({ fresh: "pads", title: T2("Questions and answers", "أسئلة وأجوبة"), cols: 2, search: true, open: "none", items: [1, 2, 3, 4, 5, 6].map((n) => q(T2("Question " + n + "?", "السؤال " + n + "؟"), W)) }) },
  /* ---- people and clients ---- */
  { id: "team", group: "people", type: "team", label: "Team", hint: "Photo, name, role and an optional link per person.",
    make: () => ({ fresh: "tall", title: T2("Our team", "فريقنا"), items: [1, 2, 3, 4].map((n) => ({ media: "", name: T2("Name " + n, "الاسم " + n), role: T2("Role", "المنصب"), text: "", link: { label: "", action: A() } })) }) },
  { id: "team-round", folded: true, group: "people", type: "team", label: "Team, round photos (three)", hint: "Three people with round photos and a short line each. Good for founders or department heads.",
    make: () => ({ eyebrow: T2("People", "الأشخاص"), title: T2("Meet the team", "تعرّف على الفريق"), cols: 3, shape: "circle",
      items: [1, 2, 3].map((n) => ({ media: "", name: T2("Name " + n, "الاسم " + n), role: T2("Role", "المنصب"), text: T2("One line about this person.", "سطر واحد عن هذا الشخص."), link: { label: "", action: A() } })) }) },
  { id: "logo-wall", group: "people", type: "logoWall", label: "Logo wall", hint: "Client or partner logos, grey until hovered. Add them one by one, or give it a Library category and it fills itself.",
    make: () => ({ fresh: "tiles", title: T2("Trusted by", "يثقون بنا"), items: [] }) },
  { id: "logo-strip", group: "people", type: "logoWall", label: "Client logo strip (one row)", hint: "One slim row of small logos under a short line. Add only clients you may name.",
    make: () => ({ eyebrow: T2("Some of the brands we work with", "بعض العلامات التي نعمل معها"), style: "grid", cols: 6, height: 36, phone: 28, gray: true, items: [] }) },
  { id: "logo-marquee", group: "people", type: "logoWall", label: "Scrolling logos", hint: "Logos slide past in a loop. Give it a Library category (e.g. your client logos) and every logo in it shows by itself.",
    make: () => ({ style: "marquee", items: [] }) },
  { id: "quotes", group: "people", type: "quotes", label: "Testimonials", hint: "One quote fills the width in giant words; several become colour cards. Use real words, with permission.",
    make: () => ({ fresh: "voice", eyebrow: T2("Testimonials", "آراء العملاء"), items: [{ quote: T2("Write what the client said.", "اكتب ما قاله العميل."), name: T2("Name", "الاسم"), role: T2("Company", "الشركة") }] }) },
  { id: "quotes-3", folded: true, group: "people", type: "quotes", label: "Testimonials (three, to fill in)", hint: "Three empty quotes to replace with real words from real clients, with their permission. Hide any you don't use.",
    make: () => ({ eyebrow: T2("What clients say", "ماذا يقول عملاؤنا"), items: [1, 2, 3].map((n) => ({ quote: T2("Paste the client's own words here.", "ضع كلمات العميل هنا كما قالها."), name: T2("Client name " + n, "اسم العميل " + n), role: T2("Company", "الشركة") })) }) },
  /* ---- tabs, before / after, moving strip, tile grid ---- */
  { id: "tabs-services", group: "services", type: "tabs", label: "Tabs: our services (one tab each)", hint: "A tab per group of services from your tree; each panel has a picture, a short text and a button to its page. Moves on by itself until clicked.",
    make: () => ({ fresh: "stage", eyebrow: T2("Dorma Agency", "دورما للدعاية"), title: T2("What we do", "ماذا نقدّم"), style: "line", picSide: "end", effect: "slide", auto: 7,
      items: [["Creative & Design", "الإبداع والتصميم", "i-idea", "Brand identities, campaigns and print-ready artwork.", "هويات العلامات والحملات والتصاميم الجاهزة للطباعة."],
        ["Digital Marketing", "التسويق الرقمي", "i-megaphone", "Content and campaigns for social media and the web.", "محتوى وحملات لوسائل التواصل والويب."],
        ["Events Management", "إدارة الفعاليات", "i-calendar", "Planning, booths, logistics and on-site support.", "التخطيط والأجنحة والخدمات اللوجستية والدعم في الموقع."]]
        .map(([en, ar, icon, ten, tar]) => ({ title: T2(en, ar), kicker: "", icon, subtitle: "", text: T2(ten, tar), bullets: [], media: "", button: { label: "", action: A() } })) }) },
  { id: "tabs-pills", group: "text", type: "tabs", label: "Tabs as pills (centred)", hint: "A centred row of pill tabs over a panel with the picture on top. Good for short topics.",
    make: () => ({ fresh: "stage", title: T2("How we can help", "كيف نساعدك"), style: "pills", align: "center", picSide: "top", ratio: "21/9", effect: "fade",
      items: [1, 2, 3].map((n) => ({ title: T2("Topic " + n, "الموضوع " + n), kicker: "", icon: "", subtitle: "", text: T2("Write a short paragraph for this tab.", "اكتب فقرة قصيرة لهذا التبويب."), bullets: [], media: "", button: { label: "", action: A() } })) }) },
  { id: "tabs-cards", group: "cards", type: "tabs", label: "Tabs as cards (icon and short line)", hint: "Big tab cards with an icon and a short line; the chosen one glows and its panel opens below.",
    make: () => ({ fresh: "doors", eyebrow: T2("Print & Production", "الطباعة والتصنيع"), title: T2("From file to finished piece", "من الملف إلى القطعة النهائية"), style: "cards", picSide: "start", effect: "rise",
      items: [["Printing & Finishing", "الطباعة والتشطيبات", "Offset and digital printing, then cutting, binding and lamination.", "طباعة أوفست ورقمية، ثم القص والتجليد والتغليف."],
        ["Production", "الإنتاج", "Signage, displays, booths and giveaways, made to measure.", "لافتات وشاشات عرض وأجنحة وهدايا، حسب المقاس."]]
        .map(([en, ar, ten, tar]) => ({ title: T2(en, ar), kicker: T2(ten.split(",")[0], tar.split("،")[0]), icon: "", subtitle: "", text: T2(ten, tar), bullets: [], media: "", button: { label: "", action: A() } })) }) },
  { id: "tabs-side", group: "text", type: "tabs", label: "Tabs as a list beside the panel", hint: "The tab names stand in a list on one side, the panel on the other. On phones the list becomes a row.",
    make: () => ({ fresh: "doors", title: T2("Questions clients ask", "أسئلة يطرحها العملاء"), style: "side", picSide: "none", effect: "fade",
      items: [T2("How long does a print job take?", "كم تستغرق مهمة الطباعة؟"), T2("Can you design it for us?", "هل يمكنكم تصميمه لنا؟"), T2("Do you deliver?", "هل توفرون التوصيل؟")]
        .map((t) => ({ title: t, kicker: "", icon: "", subtitle: "", text: T2("Write the answer here.", "اكتب الإجابة هنا."), bullets: [], media: "", button: { label: "", action: A() } })) }) },
  ...OPENING_TEMPLATES, // the website openings (openings.js)
  { id: "photo-points", group: "photos", type: "hotspots", label: "Photo with points to tap", hint: "A shop front, a booth or a product with + signs on it. Each opens a few words and a button. Choose the photo, then tap where each point stands.",
    make: () => ({ eyebrow: T2("Look closer", "انظر عن قرب"), title: T2("Every part, made by us", "كل جزء من تنفيذنا"), text: T2("Tap a point to see what we design and make.", "اضغط على نقطة لترى ما نصمّمه وننفّذه."),
      points: [[T2("Sign", "اللافتة"), T2("Say what it is made of and how it is lit.", "اذكر خامتها وطريقة إضاءتها.")], [T2("Window graphics", "رسومات الواجهة الزجاجية"), T2("Say how it was printed and applied.", "اذكر كيف طُبعت ورُكّبت.")], [T2("Menu board", "لوحة القائمة"), T2("Say what makes this part special.", "اذكر ما يميّز هذا الجزء.")]].map(([title, text]) => ({ title, text, at: null, on: "", button: { label: "", action: A() } })) }) },
  { id: "photo-lens", group: "photos", type: "magnifier", label: "Magnifying glass over a photo", hint: "Visitors move a magnifying glass over foil, embossing or fine print. On phones a tap opens the photo full screen to zoom in. Use large, sharp photos.",
    make: () => ({ eyebrow: T2("The details", "التفاصيل"), title: T2("Look at the finish up close", "شاهد التشطيب عن قرب") }) },
  { id: "scratch-card", group: "photos", type: "scratch", label: "Scratch to reveal", hint: "Visitors scratch a foil layer off with a coin and find your picture under it. A Reveal button does the same for the keyboard. The layer can be silver, gold, paper, a colour or another picture.",
    make: () => ({ title: T2("Scratch and see", "اكشط واكتشف"), text: T2("Something is waiting under the foil.", "شيء ما ينتظرك تحت الطبقة.") }) },
  { id: "compare", group: "photos", type: "beforeAfter", label: "Before and after slider", hint: "Two pictures on top of each other with a handle to drag. For a shop front, a booth or a rebrand.",
    make: () => ({ eyebrow: T2("Before and after", "قبل وبعد"), title: T2("What changed", "ما الذي تغيّر"), align: "center", width: "narrow", ratio: "4/3" }) },
  /* 3D slider, Lottie animation and 3D hero (slider3d.js, lottiesite.js, hero3d.js) */
  { id: "slider-work-3d", group: "photos", type: "slider3d", label: "Our work in a 3D slider", hint: "Pictures from Library categories that turn towards the visitor (coverflow). Click one to see it full screen. Tick the categories in its settings.",
    make: () => ({ eyebrow: T2("Portfolio", "أعمالنا"), title: T2("Our work", "من أعمالنا"), source: "library", effect: "coverflow", categories: [], limit: 12, ratio: "4/3", captions: false }) },
  { id: "slider-news-cards", group: "news", type: "slider3d", label: "Latest news as a stack of cards", hint: "The newest news posts as cards to swipe through, one after the other.",
    make: () => ({ eyebrow: T2("News", "الأخبار"), title: T2("Latest news", "آخر الأخبار"), source: "news", effect: "cards", limit: 6, ratio: "4/5", auto: 5 }) },
  /* 3D object on scroll (turn3dsite.js) */
  { id: "turn-box", group: "photos", type: "turn3d", label: "Product box that turns as you scroll (3D)", hint: "Your artwork on a box that turns and moves aside while visitors read. Change it to a bag, can, mug, book, poster, a video of a real product or your own 3D model.",
    make: () => ({ kind: "box", stops: [{ title: T2("Look at it from every side", "شاهده من كل الجهات"), text: T2("The object turns while visitors scroll.", "يدور المجسّم مع تمرير الصفحة."), side: "start", face: "", zoom: 1 }, { title: T2("The details matter", "التفاصيل مهمة"), text: T2("Say what makes this side special.", "اذكر ما يميّز هذه الجهة."), side: "end", face: "side", zoom: 1.15 }, { title: T2("Ready for yours?", "جاهز لتصميمك؟"), text: T2("Tell us what you have in mind.", "أخبرنا بما تفكّر به."), side: "start", face: "front", zoom: 1 }] }) },
  { id: "turn-mug", group: "photos", type: "turn3d", label: "Mug with your logo, turning (3D)", hint: "A mug that turns to show the print. Pick the artwork in its settings.",
    make: () => ({ kind: "mug", color: "#ffffff", turns: 1, stops: [{ title: T2("Your logo on a mug", "شعارك على كوب"), text: T2("One turn shows the whole print.", "دورة واحدة تُظهر الطباعة كاملة."), side: "start", face: "front", zoom: 1 }, { title: T2("Seen from every angle", "من كل زاوية"), text: "", side: "end", face: "front", zoom: 1.1 }] }) },
  /* sections with 3D models (modelsections.js, modelsite.js): the ready models are named by their file until the section is in the studio */
  { id: "turn-models", group: "photos", type: "turn3d", label: "Three products, one after the other, as you scroll (3D)", hint: "A roll-up turns and becomes a counter, then a full booth, while visitors read. Each stop can bring its own 3D model.",
    make: () => ({ kind: "model", model: "3d-models/roll-up-banner.glb", turns: 1, start: -28, stops: [{ title: T2("Start with a roll-up", "ابدأ برول أب"), text: T2("Light, quick to set up and easy to carry.", "خفيف وسريع التركيب وسهل الحمل."), side: "start", face: "front", zoom: 1 },
      { title: T2("Add a counter", "أضف كاونتر"), text: T2("A place to meet people and hand out your material.", "مكان تستقبل فيه الزوار وتوزّع موادك."), side: "end", face: "front", zoom: 1, model: "3d-models/promotional-counter.glb" },
      { title: T2("Or build the whole booth", "أو ابنِ الجناح كاملاً"), text: T2("Walls, counter, lighting and print, designed as one.", "جدران وكاونتر وإضاءة وطباعة بتصميم واحد."), side: "start", face: "front", zoom: 1.15, model: "3d-models/modular-exhibition-booth.glb", button: { label: T2("Talk to us", "تحدّث معنا"), action: A("whatsapp") } }] }) },
  { id: "model-hero", group: "intro", type: "modelHero", label: "3D opening: a product on ribbons of colour", hint: "Your title beside a large 3D model that turns, over three ribbons in the print colours. Visitors can turn it themselves.",
    make: () => ({ eyebrow: T2("Print and production", "الطباعة والتصنيع"), title: T2("Made to be seen from every side", "صُنع ليُرى من كل الجهات"), text: T2("Turn it, look closer, then tell us what you need.", "أدره وتأمّله عن قرب، ثم أخبرنا بما تحتاجه."), layout: "side", model: "3d-models/curved-popup-backdrop.glb", button: QUOTE_BTN() }) },
  { id: "model-hero-giant", group: "intro", type: "modelHero", label: "3D opening: a giant word behind the product", hint: "One or two very large words across the screen with a 3D model standing in front of them.",
    make: () => ({ title: T2("Stand out", "كن مميّزاً"), text: T2("Exhibition booths, displays and signs, designed and made in one place.", "أجنحة معارض وستاندات ولافتات، نصمّمها وننفّذها في مكان واحد."), layout: "behind", decor: "ribbons", model: "3d-models/modular-exhibition-booth.glb", button: QUOTE_BTN() }) },
  { id: "model-gallery", group: "photos", type: "modelGallery", label: "3D showroom: pick a product and turn it", hint: "Every model of a Library category on one stage, with small pictures to choose from. Visitors can see their own logo on each.",
    make: () => ({ eyebrow: T2("Showroom", "صالة العرض"), title: T2("Pick one and turn it", "اختر منتجاً وأدره"), layout: "under", tryLogo: true }) },
  { id: "model-gallery-list", group: "photos", type: "modelGallery", label: "3D showroom with a list of names", hint: "The same showroom with the products as a list beside the stage.",
    make: () => ({ title: T2("Our products in 3D", "منتجاتنا بالأبعاد الثلاثية"), layout: "beside" }) },
  { id: "model-try-logo", group: "photos", type: "modelHero", label: "See your logo on it (3D)", hint: "Visitors add their logo and see it on a product at once. It stays in their browser. Request a quote is beside it.",
    make: () => ({ title: T2("See your logo on it", "شاهد شعارك عليه"), text: T2("Choose your logo file and turn the bag to see how it looks.", "اختر ملف شعارك وأدر الشنطة لترى كيف يبدو."), layout: "side", flip: true, decor: "rings", model: "3d-models/branded-paper-bag.glb", tryLogo: true }) },
  { id: "model-logo-wall", group: "photos", type: "modelHero", label: "See your logo on the wall (3D plaque)", hint: "Visitors add their logo and see it on a clear acrylic wall plaque at once. It stays in their browser. Request a quote is beside it.",
    make: () => ({ title: T2("See your logo on the wall", "شاهد شعارك على الحائط"), text: T2("Choose your logo file to see it on a clear acrylic plaque with metal fixings.", "اختر ملف شعارك لتراه على لوحة أكريليك شفافة بمثبتات معدنية."), layout: "side", decor: "rings", model: "3d-models/acrylic-wall-plaque.glb", sway: true, tryLogo: true }) },
  { id: "model-tour", group: "photos", type: "modelTour", label: "Booth tour: tap a point to look closer (3D)", hint: "An exhibition booth with points on it. Each point turns the booth, comes closer and tells about that part. Use any model and put the points where you like.",
    make: () => ({ eyebrow: T2("Exhibitions", "المعارض"), title: T2("Walk around the booth", "تجوّل حول الجناح"), text: T2("Tap a point to see what we design and make.", "اضغط على نقطة لترى ما نصمّمه وننفّذه."), model: "3d-models/modular-exhibition-booth.glb", points: BOOTH_POINTS() }) },
  { id: "model-menu", group: "services", type: "modelMenu", label: "3D service menu: every service with its model", hint: "Your services as a big list. The 3D model of the service you point at stands beside it. Fills itself from Services and categories.",
    make: () => ({ title: T2("What can we make for you?", "ماذا نصنع لك؟") }) },
  { id: "turn-agency", group: "photos", type: "turn3d", label: "From idea to screen, as you scroll: pencil, camera, phone (3D)", hint: "A pencil turns and becomes a camera, then a phone, while visitors read. Put your own picture on the phone and camera screens.",
    make: () => ({ kind: "model", model: "3d-models/agency-pencil.glb", turns: 2, start: -28, stops: [{ title: T2("It starts with a line", "تبدأ بخط"), text: T2("We draw the idea until it says what you mean.", "نرسم الفكرة حتى تعبّر عمّا تقصده."), side: "start", face: "front", zoom: 1 },
      { title: T2("Then we shoot it", "ثم نصوّرها"), text: T2("Photos and video planned around that one idea.", "صور وفيديو مبنية على الفكرة نفسها."), side: "end", face: "front", zoom: 1, model: "3d-models/agency-camera.glb" },
      { title: T2("And put it in their hands", "ونضعها بين أيديهم"), text: T2("On the screens your customers look at every day.", "على الشاشات التي ينظر إليها عملاؤك كل يوم."), side: "start", face: "front", zoom: 1, model: "3d-models/agency-phone.glb", button: { label: T2("Talk to us", "تحدّث معنا"), action: A("whatsapp") } }] }) },
  { id: "turn-content", group: "photos", type: "turn3d", label: "From idea to post, as you scroll: bulb, ring light, editing screen, calendar (3D)", hint: "Four 3D objects tell how content is made while visitors read. Put your own picture on the phone, the editing screen and the top of the calendar.",
    make: () => ({ kind: "model", model: "3d-models/agency-light-bulb.glb", turns: 3, start: -28, stops: [{ title: T2("First, the idea", "الفكرة أولاً"), text: T2("One clear thought that the whole month can follow.", "فكرة واضحة يسير عليها الشهر كله."), side: "start", face: "front", zoom: 1 },
      { title: T2("Then we film it", "ثم نصوّرها"), text: T2("Short videos and pictures made for the phone.", "فيديوهات قصيرة وصور معدّة للهاتف."), side: "end", face: "front", zoom: 1, model: "3d-models/agency-ring-light.glb" },
      { title: T2("We cut it until it flows", "نرتّبها حتى تنساب"), text: T2("Clips, sound and titles in the right order.", "لقطات وصوت وعناوين بالترتيب الصحيح."), side: "start", face: "front", zoom: 1, model: "3d-models/agency-video-editor.glb" },
      { title: T2("And it goes out on time", "وننشرها في موعدها"), text: T2("Every post has its day, planned before the month starts.", "لكل منشور يومه، نخطط له قبل بداية الشهر."), side: "end", face: "front", zoom: 1, model: "3d-models/agency-post-calendar.glb", button: { label: T2("Talk to us", "تحدّث معنا"), action: A("whatsapp") } }] }) },
  { id: "model-hero-social", group: "intro", type: "modelHero", label: "3D opening: social media posts", hint: "Your title beside a set of 3D social posts on ribbons of colour. Put your own picture on the front post, or change it to the post calendar.",
    make: () => ({ eyebrow: T2("Social media", "التواصل الاجتماعي"), title: T2("Posts worth stopping for", "منشورات تستحق التوقف"), text: T2("A month of posts, planned and designed around one idea.", "منشورات شهر كامل، نخططها ونصمّمها حول فكرة واحدة."), layout: "side", decor: "ribbons", model: "3d-models/agency-post-cards.glb", sway: true, button: QUOTE_BTN() }) },
  { id: "model-hero-agency", group: "intro", type: "modelHero", label: "3D opening: a megaphone for the agency", hint: "One or two very large words with a 3D megaphone in front of them. Change it to the phone, camera, laptop or any other model.",
    make: () => ({ title: T2("Be heard", "ليصل صوتك"), text: T2("Ideas, design, content and campaigns from one team.", "أفكار وتصميم ومحتوى وحملات من فريق واحد."), layout: "behind", decor: "ribbons", model: "3d-models/agency-megaphone.glb", sway: true, start: 10, button: QUOTE_BTN() }) },
  { id: "model-gallery-agency", group: "services", type: "modelGallery", label: "What the agency does, in eight 3D objects", hint: "Pencil, speech bubbles, camera, megaphone, laptop, phone, clapperboard and magnifier on one stage. Pick one and turn it.",
    make: () => ({ title: T2("Pick one and turn it", "اختر واحداً وأدره"), layout: "beside", source: "pick", sway: true, items: ["pencil", "speech-bubble", "camera", "megaphone", "laptop", "phone", "clapperboard", "magnifier"].map((n) => ({ model: `3d-models/agency-${n}.glb`, title: "", text: "", service: "", button: { label: "", action: A() } })) }) },
  { id: "strip-words", group: "intro", type: "marquee", label: "Moving words (our services)", hint: "Big words gliding past with a star between them, on a slanted band.",
    make: () => ({ look: "outline", sep: "star", height: 72, tilt: -3, speed: "slow", scrollBoost: true,
      items: [T2("Branding", "الهوية"), T2("Printing", "الطباعة"), T2("Signage", "اللافتات"), T2("Booths", "الأجنحة"), T2("Giveaways", "الهدايا"), T2("Events", "الفعاليات"), T2("Digital", "الرقمي")]
        .map((t) => ({ media: "", text: t, icon: "", action: A() })) }) },
  { id: "strip-two", group: "photos", type: "marquee", label: "Two moving rows of pictures", hint: "Two rows of pictures from a Library category, going opposite ways. Tick a category in its settings.",
    make: () => ({ source: "library", rows: 2, height: 160, gap: 16, fade: true, speed: "slow", categories: [], limit: 12 }) },
  { id: "strip-band", group: "action", type: "marquee", label: "Coloured band of words", hint: "A coloured band with short words in pills, a dot between them, for a promise or an offer.",
    make: () => ({ look: "pills", sep: "dot", height: 56, bg: "#0072BC", color: "#ffffff", speed: "normal",
      items: [T2("Since 2000", "منذ 2000"), T2("Agency", "وكالة"), T2("Print & Production", "الطباعة والتصنيع"), T2("Request a Quote", "اطلب عرض سعر")]
        .map((t) => ({ media: "", text: t, icon: "", action: A() })) }) },
  { id: "bento-services", group: "services", type: "bento", label: "Tile grid: our services (mixed sizes)", hint: "A large tile for each part of the company and smaller tiles for its services, from your services tree. Each tile opens its page.",
    make: () => ({ eyebrow: T2("Services", "خدماتنا"), title: T2("Everything under one roof", "كل شيء تحت سقف واحد"), cols: 4, rowH: 200,
      items: [{ size: "l", kicker: T2("Dorma Agency", "دورما للدعاية"), title: T2("Ideas that get noticed", "أفكار تلفت الأنظار"), text: T2("Creative, digital and events.", "الإبداع والرقمي والفعاليات."), action: A(), color: "#0072BC" },
        { size: "s", title: T2("Creative & Design", "الإبداع والتصميم"), action: A() },
        { size: "s", title: T2("Digital Marketing", "التسويق الرقمي"), action: A() },
        { size: "w", title: T2("Events Management", "إدارة الفعاليات"), action: A(), color: "#ED0677" },
        { size: "t", kicker: T2("Print & Production", "الطباعة والتصنيع"), title: T2("Made to measure", "حسب المقاس"), action: A(), color: "#FFCB08", fg: "#111111" },
        { size: "s", title: T2("Printing & Finishing", "الطباعة والتشطيبات"), action: A() },
        { size: "s", title: T2("Production", "الإنتاج"), action: A() }]
        .map((t) => ({ media: "", icon: "", kicker: "", text: "", color: "", fg: "", ...t })) }) },
  { id: "bento-work", group: "photos", type: "bento", label: "Tile grid of pictures (featured work)", hint: "Pictures in mixed sizes with the title over them. Pick the pictures, or switch on auto pictures from a category.",
    make: () => ({ title: T2("Featured work", "أعمال مميّزة"), cols: 4, rowH: 220, look: "overlay", hover: "zoom",
      items: ["l", "s", "s", "w", "s", "t", "s"].map((size, i) => ({ size, media: "", icon: "", kicker: "", title: T2("Project " + (i + 1), "المشروع " + (i + 1)), text: "", action: A(), color: "", fg: "" })) }) },
  { id: "bento-facts", group: "cards", type: "bento", label: "Tile grid of short facts (no pictures)", hint: "Coloured tiles with an icon, a heading and a line each: why choose us, in a glance.",
    make: () => ({ title: T2("Why Dorma", "لماذا دورما"), cols: 3, rowH: 170, hover: "glow",
      items: [{ size: "w", icon: "i-people", title: T2("Since 2000", "منذ 2000"), text: T2("Agency and Print & Production in one team.", "الوكالة والطباعة والتصنيع في فريق واحد.") },
        { size: "t", icon: "i-idea", title: T2("Design to delivery", "من التصميم إلى التسليم"), text: T2("One partner from the first idea to the finished piece.", "شريك واحد من الفكرة الأولى حتى القطعة النهائية.") },
        { size: "s", icon: "i-screen", title: T2("Print and digital", "طباعة ورقمي"), text: "" },
        { size: "s", icon: "", title: T2("Ask for a quote", "اطلب عرض سعر"), text: "", action: QUOTE_BTN().action }]
        .map((t) => ({ media: "", kicker: "", action: A(), color: "", fg: "", ...t })) }) },
  /* ---- numbers and steps ---- */
  { id: "steps", group: "numbers", type: "steps", label: "Steps (how it works)", hint: "Numbered steps along a line.",
    make: () => ({ fresh: "bignum", title: T2("How it works", "كيف نعمل"), items: [q(T2("Brief", "الموجز"), T2("Tell us what you need.", "أخبرنا بما تحتاجه.")), q(T2("Design", "التصميم"), T2("We share ideas and samples.", "نشاركك الأفكار والنماذج.")),
      q(T2("Produce", "الإنتاج"), T2("We print and build it.", "نطبع وننفّذ.")), q(T2("Deliver", "التسليم"), T2("On site, on time.", "في الموقع وفي الموعد."))] }) },
  { id: "steps-print", group: "numbers", type: "steps", label: "Print job steps (artwork to delivery)", hint: "Five steps of a print order: artwork, proof, print, finishing, delivery.",
    make: () => ({ fresh: "stairs", eyebrow: T2("Printing", "الطباعة"), title: T2("From your file to your door", "من ملفك إلى بابك"), cols: 5,
      items: [q(T2("Artwork", "التصميم"), T2("Send your file, or we design it.", "أرسل ملفك أو نصمّمه لك.")), q(T2("Proof", "البروفة"), T2("You check and approve a proof.", "تراجع البروفة وتوافق عليها.")),
        q(T2("Print", "الطباعة"), T2("We print on the agreed material.", "نطبع على الخامة المتفق عليها.")), q(T2("Finishing", "التشطيب"), T2("Cutting, binding, lamination and more.", "القص والتجليد والتغليف وغيرها.")),
        q(T2("Delivery", "التسليم"), T2("Packed and delivered.", "تغليف وتوصيل."))] }) },
  { id: "steps-agency", group: "numbers", type: "steps", label: "Project steps (brief to launch)", hint: "Four steps of a creative project, with large numbers.",
    make: () => ({ fresh: "bignum", eyebrow: T2("Our process", "طريقة عملنا"), title: T2("How a project runs", "كيف يسير المشروع"), style: "line", cols: 4,
      items: [q(T2("Listen", "الاستماع"), T2("We learn about your goal and audience.", "نتعرّف على هدفك وجمهورك.")), q(T2("Concept", "الفكرة"), T2("We present ideas to choose from.", "نقدّم أفكارًا لتختار منها.")),
        q(T2("Create", "التنفيذ"), T2("Design, content and production.", "التصميم والمحتوى والإنتاج.")), q(T2("Launch", "الإطلاق"), T2("We deliver and follow up.", "نسلّم ونتابع."))] }) },
  { id: "steps-cards", group: "numbers", type: "steps", label: "Steps as cards", hint: "Each step in its own box.",
    make: () => ({ fresh: "stairs", title: T2("How it works", "كيف نعمل"), style: "cards", cols: 3, items: [q(T2("First", "الأولى"), ""), q(T2("Second", "الثانية"), ""), q(T2("Third", "الثالثة"), "")] }) },
  { id: "story", group: "numbers", type: "steps", label: "Our story (milestones)", hint: "Milestones along a line, each with a year as its heading. Starts with 2000; add the real ones.",
    make: () => ({ fresh: "years", eyebrow: T2("Our story", "قصتنا"), title: T2("Milestones", "محطات"), cols: 3,
      items: [q(T2("2000", "2000"), T2("Dorma Advertising is founded.", "تأسيس دورما للدعاية.")), q(T2("Year", "السنة"), T2("Write the next milestone.", "اكتب المحطة التالية.")), q(T2("Today", "اليوم"), T2("Agency, and Print & Production.", "الوكالة، والطباعة والإنتاج."))] }) },
  { id: "stats", group: "numbers", type: "stats", label: "Numbers band", hint: "Big counting numbers with labels. Use real figures only.",
    make: () => ({ style: "giant", items: [{ label: T2("Label", "العنوان"), value: 10, suffix: "+", decimals: 0, meter: 50 }] }) },
  { id: "stats-since", group: "numbers", type: "stats", label: "Numbers band (since 2000, three to fill in)", hint: "Starts with the year Dorma was founded; the other three are empty on purpose. Put in real figures, or hide them.",
    make: () => ({ eyebrow: T2("In numbers", "بالأرقام"), style: "giant", items: [{ label: T2("Founded", "سنة التأسيس"), value: 2000, suffix: "", decimals: 0, meter: 100, year: true, fact: "founded" },
      ...[["Projects", "مشروع", "projects"], ["Clients", "عميل", "clients"], ["Team members", "عضو في الفريق", "employees"]].map(([en, ar, fact]) => ({ fact, label: T2(en + " (put the real number)", ar + " (ضع الرقم الحقيقي)"), value: 0, suffix: "+", decimals: 0, meter: 0 }))] }) },
  /* ---- offers and packages ---- */
  { id: "packages-3", group: "offers", type: "cards", label: "Packages (three options)", hint: "Three boxed cards: what each package includes and a Request a quote button. Write your own prices or 'On request'.",
    make: () => ({ fresh: "podium", eyebrow: T2("Packages", "الباقات"), title: T2("Choose a package", "اختر باقة"), cols: 3, style: "boxed", align: "center",
      items: [["Starter", "الأساسية"], ["Standard", "القياسية"], ["Complete", "الشاملة"]].map(([en, ar]) => card(T2(en, ar), T2("What it includes, in a line or two. Price on request.", "ما تشمله الباقة في سطر أو سطرين. السعر عند الطلب."),
        { kicker: T2("Package", "باقة"), button: QUOTE_BTN("Ask for this", "اطلب هذه الباقة") })) }) },
  { id: "offer-band", group: "offers", type: "cta", label: "Offer band (a short offer and a button)", hint: "One line for a seasonal or limited offer, with a glowing button. Hide it when the offer ends.",
    make: () => ({ fresh: "burst", title: T2("This season's offer: write it here", "عرض هذا الموسم: اكتبه هنا"), text: T2("Say what is included and until when.", "اذكر ما يشمله العرض وحتى متى."), button: QUOTE_BTN("Get the offer", "احصل على العرض"), size: "l", style: "ring", align: "center", in: "pop", loop: "pulse" }) },
  { id: "offer-cards", group: "offers", type: "cards", label: "Offers as picture cards", hint: "A picture card per offer with a tag, a short line and a button. The tag buttons above filter them.",
    make: () => ({ fresh: "tags", eyebrow: T2("Offers", "العروض"), title: T2("Current offers", "العروض الحالية"), cols: 3, style: "boxed", filters: true,
      items: [["Print offer", "عرض طباعة", "Print", "طباعة"], ["Giveaways offer", "عرض الهدايا", "Giveaways", "هدايا"], ["Design offer", "عرض تصميم", "Design", "تصميم"]]
        .map(([en, ar, ten, tar]) => card(T2(en, ar), T2("What is included and until when.", "ما يشمله العرض وحتى متى."), { tag: T2(ten, tar), button: QUOTE_BTN("Ask about it", "اسأل عنه") })) }) },
  /* ---- case study and pricing parts (page starters "casestudy" and "pricing"). Every fact is a placeholder for Dorma to fill:
     no client, result, number or price is made up. ---- */
  { id: "case-overview", group: "text", type: "imageText", label: "Case study: the project at a glance", hint: "A picture of the finished work beside the project name and its facts: client, sector, services, year. Fill in only what you may share.",
    make: () => ({ fresh: "layer", eyebrow: T2("Case study", "دراسة حالة"), title: T2("The project at a glance", "المشروع في لمحة"),
      text: T2("Two or three lines: who the client is and what they asked for. [To be supplied]", "سطران أو ثلاثة: من هو العميل وماذا طلب. [تُضاف لاحقاً]"),
      bullets: [["Client", "العميل"], ["Sector", "القطاع"], ["Services", "الخدمات"], ["Year", "السنة"]].map(([en, ar]) => T2(en + ": " + TBS.en, ar + ": " + TBS.ar)),
      side: "left", split: "50", ratio: "4/3" }) },
  { id: "case-story", group: "cards", type: "features", label: "Case study: challenge, approach, outcome", hint: "The story in three short parts. Write only what really happened, and leave out anything the client hasn't approved.",
    make: () => ({ fresh: "blocks", eyebrow: T2("The story", "القصة"), title: T2("From brief to finished work", "من الموجز إلى العمل المنجز"), cols: 3,
      items: [["The challenge", "التحدي", "i-idea"], ["Our approach", "طريقتنا", "i-pen"], ["The outcome", "النتيجة", "i-check"]].map(([en, ar, icon]) => ({ title: T2(en, ar), text: TBS, icon })) }) },
  { id: "case-gallery", group: "photos", type: "gallery", label: "Case study: the finished work (photos)", hint: "A mosaic of the project's own photos, the first one big. Pick them from the Library; click to enlarge.",
    make: () => ({ fresh: "lead", eyebrow: T2("The work", "العمل"), title: T2("The finished work", "العمل المنجز"), source: "library", filterBy: "none", layout: "mosaic", cols: 4, limit: 5, ratio: "1/1", captions: "hover", lightbox: true }) },
  { id: "case-results", group: "text", type: "article", label: "Case study: what was delivered", hint: "Headings ready for what the client received and what changed. Use real, approved facts only; hide it if there is nothing to say yet.",
    make: () => ({ fresh: "read", eyebrow: T2("Delivered", "ما تم تسليمه"), title: T2("What the client received", "ما استلمه العميل"),
      body: T2("## What we delivered\n\n- " + TBS.en + "\n- " + TBS.en + "\n\n## What changed for the client\n\n" + TBS.en + " Only real, approved results: no estimates.",
        "## ما سلّمناه\n\n- " + TBS.ar + "\n- " + TBS.ar + "\n\n## ما الذي تغيّر لدى العميل\n\n" + TBS.ar + " نتائج حقيقية ومعتمدة فقط، دون تقديرات.") }) },
  { id: "case-quote", group: "people", type: "quotes", label: "Case study: the client's words", hint: "One quote from the client, in their own words and with their permission. Hide it if you don't have one.",
    make: () => ({ fresh: "voice", eyebrow: T2("In the client's words", "بكلمات العميل"), items: [{ quote: T2("The client's own words, with their permission. [To be supplied]", "كلمات العميل كما قالها وبإذنه. [تُضاف لاحقاً]"), name: T2("Name [To be supplied]", "الاسم [تُضاف لاحقاً]"), role: T2("Company", "الشركة") }] }) },
  { id: "cta-similar", group: "action", type: "cta", label: "Planning something similar? (quote button)", hint: "Ends a case study: a short line and a Request a quote button.",
    make: () => ({ fresh: "line", title: T2("Planning something similar?", "تخطّط لمشروع مشابه؟"), text: T2("Tell us about it and we'll reply with a quote.", "أخبرنا عنه وسنرسل لك عرض سعر."), button: QUOTE_BTN(), size: "l", style: "solid", align: "center", in: "rise" }) },
  { id: "pricing-included", group: "offers", type: "features", label: "Pricing: what every package includes", hint: "Short items with an icon: what comes with every package. Write only what Dorma really includes; delete the rest.",
    make: () => ({ fresh: "blocks", eyebrow: T2("Packages", "الباقات"), title: T2("Included in every package", "مشمول في كل باقة"), cols: 4,
      items: ["i-check", "i-check", "i-check", "i-check"].map((icon, i) => ({ title: T2("Item " + (i + 1) + " " + TBS.en, "البند " + (i + 1) + " " + TBS.ar), text: "", icon })) }) },
  { id: "pricing-how", group: "offers", type: "steps", label: "Pricing: how we price a job", hint: "Four steps from your request to a written quote. Adjust them to how Dorma really works.",
    make: () => ({ fresh: "stairs", eyebrow: T2("Pricing", "الأسعار"), title: T2("How we price a job", "كيف نسعّر العمل"), style: "cards", cols: 4,
      items: [q(T2("Tell us what you need", "أخبرنا بما تحتاجه"), T2("Quantity, size, material and deadline.", "الكمية والمقاس والخامة والموعد.")),
        q(T2("We work it out", "نحسب التكلفة"), T2("Each job is priced on its own details.", "يُسعَّر كل عمل حسب تفاصيله.")),
        q(T2("You get a written quote", "تستلم عرض سعر مكتوباً"), T2("How long a quote stays valid: " + TBS.en, "مدة صلاحية العرض: " + TBS.ar)),
        q(T2("You approve, we start", "توافق فنبدأ"), T2("Work starts once you approve the quote.", "يبدأ العمل بعد موافقتك على العرض."))] }) },
  { id: "faq-pricing", group: "questions", type: "faq", label: "Pricing questions", hint: "The usual questions about prices, quotes and payment. The answers are left for Dorma to write.",
    make: () => ({ fresh: "open", eyebrow: T2("Pricing", "الأسعار"), title: T2("Questions about prices", "أسئلة عن الأسعار"), items: [
      q(T2("What affects the price?", "ما الذي يؤثر على السعر؟"), TBS), q(T2("Can I get a quote for something not listed?", "هل يمكنني طلب عرض سعر لشيء غير مذكور؟"), TBS),
      q(T2("Do prices include tax?", "هل الأسعار شاملة الضريبة؟"), TBS), q(T2("Do you ask for a deposit?", "هل تطلبون دفعة مقدّمة؟"), TBS),
      q(T2("How long is a quote valid?", "ما مدة صلاحية عرض السعر؟"), TBS)] }) },
  /* ---- shop (products come from Pages and content → Products; sample products show only in the draft preview) ---- */
  { id: "shop-grid", group: "shop", type: "shop", label: "Shop: grid with filters on top", hint: "Product cards in a grid, with type and price filters and a search box above. Visitors add products to their wish list.",
    make: () => ({ eyebrow: T2("Shop", "المتجر"), title: T2("Our products", "منتجاتنا"), layout: "grid", filters: "top", cols: 3 }) },
  { id: "shop-side", group: "shop", type: "shop", label: "Shop: list with filters on the side", hint: "One product per row, picture beside the text, filters in a column on the side (the right in Arabic).",
    make: () => ({ eyebrow: T2("Shop", "المتجر"), title: T2("Browse the products", "تصفّح المنتجات"), layout: "list", filters: "side", ratio: "4/3" }) },
  { id: "shop-cards", group: "shop", type: "shop", label: "Shop: large cards", hint: "Two big cards across with the short line, price and minimum order. Good for a few products.",
    make: () => ({ title: T2("Featured products", "منتجات مختارة"), layout: "cards", filters: "top", search: false, ratio: "4/3" }) },
  { id: "shop-compact", group: "shop", type: "shop", label: "Shop: compact catalogue (rows)", hint: "A tidy list like a price list: small picture, name, type, price, MOQ and quantity on one row. Good for many products.",
    make: () => ({ eyebrow: T2("Catalogue", "الكتالوج"), title: T2("All products", "كل المنتجات"), layout: "compact", filters: "top", showText: false }) },
  { id: "shop-strip", group: "shop", type: "shop", label: "Shop: featured strip (one row)", hint: "One row of products that slides sideways, no filters. Pick the products, e.g. for the Home page.",
    make: () => ({ title: T2("Popular products", "منتجات رائجة"), layout: "strip", filters: "none", search: false, source: "all", limit: 8 }) },
  { id: "shop-picks", group: "shop", type: "picks", label: "Your picks: what visitors hearted, then ask about it", hint: "Goes under a Shop section. Visitors see the products they picked, set how many, then send the list or ask on WhatsApp with the names written in.",
    make: () => ({}) },
  /* ---- calls to action ---- */
  { id: "cta", group: "action", type: "cta", label: "Heading and button", hint: "A short invitation with one big button.",
    make: () => ({ fresh: "block", title: T2("Have a project in mind?", "لديك مشروع في بالك؟"), button: { label: T2("Get in touch", "تواصل معنا"), action: A() } }) },
  { id: "cta-quote", group: "action", type: "cta", label: "Request a quote band", hint: "A centred line and a big Request a quote button that opens the quote form.",
    make: () => ({ fresh: "ticket", title: T2("Ready to print?", "جاهز للطباعة؟"), text: T2("Tell us what you need and we'll reply with a quote.", "أخبرنا بما تحتاجه وسنرسل لك عرض سعر."), button: QUOTE_BTN(), size: "xl", style: "solid", align: "center", in: "rise" }) },
  { id: "cta-talk", group: "action", type: "cta", label: "Talk to us (text link)", hint: "A quieter ending: a line and a text link with an arrow. Set where it goes (a page, a pop-up or a link).",
    make: () => ({ fresh: "line", title: T2("Not sure where to start?", "لا تعرف من أين تبدأ؟"), text: T2("Tell us about your idea; we'll suggest the next step.", "أخبرنا بفكرتك وسنقترح الخطوة التالية."), button: { label: T2("Talk to us", "تحدّث معنا"), action: A() }, size: "m", style: "link", align: "start" }) },
  /* WhatsApp and Call buttons leave the number empty: they use the site's own (Site basics → Your phone, WhatsApp and email) */
  { id: "cta-whatsapp", group: "action", type: "cta", label: "WhatsApp band (chat with us)", hint: "A line and a big glowing WhatsApp button. It uses the site's WhatsApp number unless you type another.",
    make: () => ({ fresh: "ticket", title: T2("Prefer to chat?", "تفضّل المحادثة؟"), text: T2("Send us a WhatsApp message and we'll reply soon.", "أرسل لنا رسالة واتساب وسنرد عليك قريباً."), button: { label: T2("Chat on WhatsApp", "تواصل عبر واتساب"), action: { type: "whatsapp", target: "", message: "" } }, size: "l", style: "site", align: "center", in: "rise", loop: "glow" }) },
  { id: "cta-call", group: "action", type: "cta", label: "Call band (call us now)", hint: "A line and a big Call button. It uses the site's phone number unless you type another.",
    make: () => ({ fresh: "block", title: T2("Rather talk it through?", "تفضّل أن نتحدث؟"), text: T2("Call us and we'll help you choose.", "اتصل بنا وسنساعدك في الاختيار."), button: { label: T2("Call us", "اتصل بنا"), action: { type: "call", target: "" } }, size: "l", style: "solid", align: "start", in: "rise", loop: "none" }) },
  { id: "cta-three", group: "action", type: "cards", label: "Three ways to reach us (form, WhatsApp, call)", hint: "Three cards side by side: send a request, chat on WhatsApp, or call. WhatsApp and Call use the site's own numbers.",
    make: () => ({ fresh: "solid", title: T2("How would you like to reach us?", "كيف تفضّل التواصل معنا؟"), cols: 3, style: "boxed", align: "center",
      items: [card(T2("Send a request", "أرسل طلباً"), T2("Tell us what you need and we'll reply with a quote.", "أخبرنا بما تحتاجه وسنرسل لك عرض سعر."), { icon: "i-mail", button: QUOTE_BTN("Request a quote", "اطلب عرض سعر") }),
        card(T2("Chat on WhatsApp", "تواصل عبر واتساب"), T2("Quick questions, quick answers.", "أسئلة سريعة وإجابات أسرع."), { icon: "i-whatsapp", button: { label: T2("Open WhatsApp", "افتح واتساب"), action: { type: "whatsapp", target: "", message: "" } } }),
        card(T2("Call us", "اتصل بنا"), T2("Talk to the team directly.", "تحدّث مع الفريق مباشرة."), { icon: "i-phone", button: { label: T2("Call now", "اتصل الآن"), action: { type: "call", target: "" } } })] }) },
  { id: "logo", group: "action", type: "logo", label: "Logo (size and position)", hint: "The logo at any size, aligned left, centre or right, with an entrance.", make: () => ({}) },
  { id: "contact", group: "action", type: "contact", label: "Contact form", hint: "Messages go to Clients and messages → Messages.", make: () => ({ fresh: "desk" }) }
];
/* Ready-made Free layout designs (layoutstarts.js): heroes and sections with cut-out people, pill and arch photos, circles and sparkles. */
LAYOUT_DESIGNS.forEach(([id, label, hint, group]) => TEMPLATES.push({ id: "fl-" + id, group, type: "freeLayout", label, hint, make: () => designSection(id, rid) }));
/* The full-picture carousel: a light wipe, a slow zoom, the words at the bottom. */
const SAMPLE_SLIDES = () => [["Your first message", "رسالتك الأولى", "One short line that says why it matters.", "سطر قصير يوضح أهميته."], ["What you offer", "ما تقدّمه", "What people get, in plain words.", "ما يحصل عليه الناس، بكلمات بسيطة."], ["What to do next", "الخطوة التالية", "Call, message or visit.", "اتصل أو راسلنا أو تفضل بزيارتنا."]]
  .map(([en, ar, ten, tar]) => ({ eyebrow: "", title: T2(en, ar), lede: T2(ten, tar), media: "" }));
TEMPLATES.push(
  { id: "hero-classic", group: "intro", type: "heroCarousel", short: "Full picture", label: "Hero carousel: full picture, words at the bottom", hint: "A big picture as a rounded stage with a slow zoom, one giant title, a line, then the buttons one by one.",
    make: () => ({ fresh: "poster", change: "wipe", controls: "sides", counter: "", hud: false, autoplay: true, slides: SAMPLE_SLIDES() }) });
/* Dark hero carousel: each slide's picture (its cut-out when it has one) over a big colour circle, a Swipe button and the slide bars. */
TEMPLATES.push({ id: "hero-circle-dark", group: "intro", type: "heroCarousel", short: "Picture in a circle", label: "Hero carousel: cut-out person over a big circle (dark)", hint: "Slides with the picture beside the words in a big colour circle, a round Swipe button and a 01 ━ ─ ─ 03 counter. Cut each photo out first (Library → the picture → Cut out the subject); without a cut-out the photo sits inside the circle.",
  make: () => ({ layout: "side", sideShape: "circle", sideColor: "#ed0677", sideSize: "m", counter: "bars", controls: "none", hud: false, nextLabel: T2("Next", "التالي"), autoplay: true,
    slides: [["Design", "التصميم", "Brand identities, campaigns and print-ready artwork.", "هويات العلامات والحملات والتصاميم الجاهزة للطباعة."],
      ["Print", "الطباعة", "Offset and digital printing, then cutting, binding and lamination.", "طباعة أوفست ورقمية، ثم القص والتجليد والتغليف."],
      ["Production", "الإنتاج", "Signage, display units and booths, made and installed.", "اللافتات ووحدات العرض والأجنحة، تصنيعًا وتركيبًا."]]
      .map(([en, ar, ten, tar]) => ({ eyebrow: T2("Dorma Advertising", "دورما للدعاية"), title: T2(en, ar), lede: T2(ten, tar), media: "" })) }) });
/* The showy carousel: printed dots between pictures, and flow buttons that change the slide itself (stepslides.js). */
TEMPLATES.push({ id: "hero-steps-dots", group: "intro", type: "heroCarousel", short: "Printed dots with steps", label: "Hero carousel: printed dots, steps that change the slide", hint: "One slide per service group. Its services are the steps: each one brings its picture in as printed dots, with its short line and a button. It fills itself from your services tree.",
  make: () => ({ change: "dots", steps: "stay", source: "tree", linkTo: "page", controls: "bottom", counter: "none", hud: false, autoplay: true, wordsHeight: "bottom", slides: [] }) });
/* The same carousel with a 3D object that moves with it (carouselobject.js): one for all slides over the pictures, or one for each service on a plain colour. */
const OBJECT_CAROUSEL = () => ({ steps: "stay", source: "tree", linkTo: "page", controls: "bottom", counter: "none", hud: false, autoplay: true, wordsHeight: "bottom", objSize: 1, objMove: "", objPhones: true, slides: [] });
TEMPLATES.push(
  { id: "hero-object-guide", group: "intro", type: "heroCarousel", short: "3D object that moves along", label: "Hero carousel: one 3D object that moves with every slide", hint: "A 3D object stands over your pictures and turns, comes closer and takes a new pose with every slide and step. The slides fill themselves from your services tree; pick any model from your Library.",
    make: () => ({ ...OBJECT_CAROUSEL(), object: "one", objModel: "3d-models/agency-megaphone.glb", objBehind: "dim", change: "dots" }) },
  { id: "hero-object-each", group: "intro", type: "heroCarousel", short: "3D object for each service", label: "Hero carousel: a different 3D object for each service", hint: "Every service shows its own 3D object on a plain colour: one leaves, the next arrives. The slides fill themselves from your services tree.",
    make: () => ({ ...OBJECT_CAROUSEL(), object: "step", objBehind: "colour", objBg: "#0b3a66", change: "fade" }) });
/* A walk through a hall of pictures (walkhall.js). */
TEMPLATES.push({ id: "hero-walk", group: "intro", type: "heroCarousel", short: "Walk through a hall", label: "Hero carousel: walk through a hall of your pictures", hint: "Every picture hangs as a large print in one long 3D hall, and visitors walk from one to the next. A coloured gate opens each new slide. It fills itself from your services tree.",
  make: () => ({ ...OBJECT_CAROUSEL(), change: "walk", hallGates: true, hallDots: true, hallMirror: true, timing: { change: 2.2 } }) });
/* Parts for the ready-made runs, pop-ups and page starters below (service at a glance, materials, project story, campaign,
   trust band, seasonal offer). Facts only Dorma can give stay as "[To be supplied]". */
const TBS_EN = TBS.en, TBS_AR = TBS.ar;
TEMPLATES.push(
  { id: "site-search", group: "news", type: "siteSearch", label: "Search box (articles, services, pages)", hint: "A search field over your articles, services and pages. Visitors find things in English or Arabic, even with a small typo. Before they type it shows the latest articles.",
    make: () => ({ eyebrow: T2("Search", "بحث"), title: T2("Find a guide, a service or a page", "ابحث عن دليل أو خدمة أو صفحة"), text: T2("", ""), placeholder: T2("Search…", "ابحث…"), noneText: T2("Nothing found. Try another word.", "لا توجد نتائج. جرّب كلمة أخرى."),
      showNews: true, showServices: true, showPages: true, showProducts: false, hiddenPages: false, startWith: "latest", limit: 9, allLabel: T2("", "") }) },
  { id: "bundles-cards", group: "offers", type: "bundles", label: "Sets and bundles (cards with what is in each)", hint: "Curated sets for one occasion, each with a picture, what is in it and an Ask about this button that sends the set's name with the enquiry. Replace the placeholders with your real sets; a set with no name is left out of the site, and no price is shown unless you type one.",
    make: () => ({ eyebrow: T2("Sets", "المجموعات"), title: T2("Curated sets", "مجموعات مختارة"), text: T2("", ""), includedLabel: T2("What is in it", "ما تحتويه"), columns: "3", mediaRatio: "portrait", buttonText: T2("Ask about this set", "اسأل عن هذه المجموعة"), briefHere: true, action: A(), itemWord: T2("", ""),
      items: [[T2("Set one", "المجموعة الأولى")], [T2("Set two", "المجموعة الثانية")], [T2("Set three", "المجموعة الثالثة")]].map(([title]) => ({ title, text: T2("", ""), media: "", includes: [TBS.en, TBS.en], priceText: T2("", ""), key: "", services: [], action: A(), buttonText: T2("", "") })) }) },
  { id: "specs-rows", group: "numbers", type: "specs", label: "Specifications (label and value rows)", hint: "Technical capabilities, sizes or what is included, as rows of label and value. Fill in only values you know for sure: a row with no value is left out of the site.",
    make: () => ({ eyebrow: T2("Specifications", "المواصفات"), title: T2("Technical capabilities", "القدرات التقنية"), text: T2("", ""), mode: "rows", columns: "2",
      items: [[T2("Maximum sheet size", "أقصى مقاس للفرخ")], [T2("Paper and board", "الورق والكرتون")], [T2("Finishing", "التشطيب")], [T2("Typical turnaround", "مدة التنفيذ المعتادة")]].map(([label]) => ({ label, value: { ...TBS }, note: T2("", "") })) }) },
  { id: "specs-cards", group: "numbers", type: "specs", label: "Specifications (cards)", hint: "Key facts as small cards: the value big, its label under it. Fill in only values you know for sure.",
    make: () => ({ eyebrow: T2("At a glance", "نظرة سريعة"), title: T2("Key facts", "أهم الحقائق"), text: T2("", ""), mode: "cards", columns: "1",
      items: [[T2("Maximum sheet size", "أقصى مقاس للفرخ")], [T2("Colours", "الألوان")], [T2("Typical turnaround", "مدة التنفيذ المعتادة")]].map(([label]) => ({ label, value: { ...TBS }, note: T2("", "") })) }) },
  { id: "materials-soft", group: "text", type: "materials", label: "Materials showcase (soft-edged photos)", hint: "Your materials and finishes with filter chips, each photo fading softly into the page. Add the real materials, with their own photos and facts.",
    make: () => ({ fresh: "samples", look: "", eyebrow: T2("Materials", "الخامات"), title: T2("Materials and finishes", "الخامات والتشطيبات"), text: T2("Pick what it is for to see the materials that suit it.", "اختر الاستخدام لترى الخامات المناسبة له."), filters: true,
      filterLabel: T2("What is it for?", "لأي استخدام؟"), allLabel: T2("All", "الكل"), imgfx: { feather: "edges", featherSize: 30 },
      items: [1, 2, 3].map((n) => ({ title: T2("Material name " + n, "اسم الخامة " + n), text: T2("One line about this material or finish.", "سطر عن هذه الخامة أو التشطيب."), media: "", uses: [], facts: [], services: [], action: A(), buttonText: T2("Ask about this finish", "اسأل عن هذا التشطيب") })) }) },
  { id: "paper-sizes", group: "text", type: "paperSizes", label: "Paper sizes guide (A0 to A7, drawn to scale)", hint: "The standard A sizes inside each other, to scale. Visitors tap a size to see it in centimetres, what it is good for, and ask about it.",
    make: () => ({ look: "", eyebrow: T2("Paper sizes", "مقاسات الورق"), title: T2("Standard paper sizes", "مقاسات الورق القياسية"), text: T2("Tap a size to see its measurements and what it is good for. Each size is half of the one before it.", "اضغط على أي مقاس لترى أبعاده واستخداماته. كل مقاس نصف المقاس الذي قبله."),
      sizes: A_SIZES.map(bothNames), start: "A4", view: "nested", orient: "portrait", orientSwitch: true, buttonText: T2("Ask about printing this size", "اسأل عن الطباعة بهذا المقاس"), briefHere: true, action: A(), services: [], unit: "cm", alsoUnits: "", relations: true, goodLabel: T2("Good for", "مناسب لـ"),
      note: T2("Sizes follow the international ISO 216 standard.", "المقاسات وفق المعيار الدولي ISO 216.") }) },
  { id: "paper-sizes-b", group: "text", type: "paperSizes", label: "Paper sizes guide: B sizes, side by side", hint: "The B sizes (B0 to B6), used for some posters and books, side by side to scale.",
    make: () => ({ look: "", eyebrow: T2("Paper sizes", "مقاسات الورق"), title: T2("B paper sizes", "مقاسات الورق B"), text: T2("The B sizes sit between the A sizes.", "مقاسات B تقع بين مقاسات A."),
      sizes: B_SIZES.map(bothNames), start: "B3", view: "row", orient: "portrait", orientSwitch: true, buttonText: T2("Ask about printing this size", "اسأل عن الطباعة بهذا المقاس"), briefHere: true, action: A(), services: [], unit: "cm", alsoUnits: "", relations: true, goodLabel: T2("Good for", "مناسب لـ"), note: T2("", "") }) },
  { id: "paper-sizes-envelopes", group: "text", type: "paperSizes", label: "Envelope sizes guide (C4, C5, C6, DL)", hint: "Envelope sizes and which paper fits each, drawn to scale.",
    make: () => ({ look: "", eyebrow: T2("Envelopes", "الأظرف"), title: T2("Envelope sizes", "مقاسات الأظرف"), text: T2("Which envelope fits what you print.", "أي ظرف يناسب مطبوعاتك."),
      sizes: ENVELOPE_SIZES.map(bothNames), start: "DL", view: "row", orient: "landscape", orientSwitch: true, buttonText: T2("Ask about printing this envelope", "اسأل عن طباعة هذا الظرف"), itemWord: T2("Envelope to print", "ظرف للطباعة"), briefHere: true, action: A(), services: [], unit: "cm", alsoUnits: "", relations: false, goodLabel: T2("Fits", "يناسب"),
      note: T2("Sizes follow the international ISO 269 standard.", "المقاسات وفق المعيار الدولي ISO 269.") }) },
  { id: "brief-size", group: "action", type: "brief", label: "Ask about a size (short brief form)", hint: "A short brief form after the paper sizes guide: the size picked above is written in for the visitor. Answers arrive in Inbox.",
    make: () => ({ anchor: "brief", eyebrow: T2("Plan your print", "خطط لطباعتك"), title: T2("Tell us what you want to print", "أخبرنا بما تريد طباعته"), text: T2("The size you picked is already written in. Add what it is for, how many and when.", "المقاس الذي اخترته مكتوب بالفعل. أضف الاستخدام والكمية والموعد."),
      pickText: T2("Which service is it for?", "لأي خدمة؟"), thanks: T2("Thank you. We will get back to you soon.", "شكراً لك. سنعود إليك قريباً."), hint: T2("", "") }) },
  { id: "paper-types", group: "text", type: "materials", label: "Paper types (coated, offset, duplex, kraft…)", hint: "Nine common papers with what each is good for and filter chips. Add your own photos and the weights you offer in each card's Facts.",
    make: () => ({ look: "", eyebrow: T2("Paper types", "أنواع الورق"), title: T2("Which paper suits your print?", "أي ورق يناسب مطبوعاتك؟"), text: T2("Pick what you are printing to see the papers that suit it.", "اختر ما تطبعه لترى أنواع الورق المناسبة له."), filters: true,
      filterLabel: T2("What are you printing?", "ماذا تطبع؟"), allLabel: T2("All", "الكل"), buttonText: T2("Ask about printing on this paper", "اسأل عن الطباعة على هذا الورق"), itemWord: T2("Print on", "الطباعة على"), autoPics: { off: true }, briefHere: true, action: A(),
      items: [
        { title: T2('Gloss coated paper', 'كوشيه لامع'), text: T2('Smooth and shiny. Colours look bright and photos look sharp.', 'ناعم ولامع. تظهر الألوان زاهية والصور واضحة.'), media: "", paper: "gloss", uses: [T2('Brochures and catalogues', 'البروشورات والكتالوجات'), T2('Flyers and posters', 'المنشورات والبوسترات')], facts: [T2('Finish: Shiny', 'السطح: لامع')], services: [], action: A(), buttonText: T2("Ask about printing on this paper", "اسأل عن الطباعة على هذا الورق") },
        { title: T2('Matte coated paper', 'كوشيه مط'), text: T2('Smooth with no shine. Calm and elegant, easy to read under light.', 'ناعم دون لمعة. هادئ وأنيق وسهل القراءة تحت الإضاءة.'), media: "", paper: "matte", uses: [T2('Brochures and catalogues', 'البروشورات والكتالوجات'), T2('Flyers and posters', 'المنشورات والبوسترات')], facts: [T2('Finish: Matte', 'السطح: مط')], services: [], action: A(), buttonText: T2("Ask about printing on this paper", "اسأل عن الطباعة على هذا الورق") },
        { title: T2('Offset paper', 'ورق طبع (أوفست)'), text: T2('Plain uncoated paper you can write on with any pen.', 'ورق غير مطلي يمكن الكتابة عليه بأي قلم.'), media: "", paper: "offset", uses: [T2('Office stationery', 'المطبوعات المكتبية'), T2('Large print runs', 'الطباعة بكميات كبيرة')], facts: [T2('Finish: Uncoated', 'السطح: غير مطلي')], services: [], action: A(), buttonText: T2("Ask about printing on this paper", "اسأل عن الطباعة على هذا الورق") },
        { title: T2('Duplex board', 'دوبلكس'), text: T2('Firm board, white on the printed side, grey or white on the back.', 'كرتون متين، أبيض من وجه الطباعة، ورمادي أو أبيض من الظهر.'), media: "", paper: "duplex", uses: [T2('Boxes and packaging', 'العلب والتغليف'), T2('Cards and invitations', 'الكروت والدعوات')], facts: [T2('Back: Grey or white', 'الظهر: رمادي أو أبيض')], services: [], action: A(), buttonText: T2("Ask about printing on this paper", "اسأل عن الطباعة على هذا الورق") },
        { title: T2('Bristol / ivory board', 'بريستول / آيفوري'), text: T2('Thick, smooth white card, white on both sides.', 'كرتون أبيض سميك وناعم، أبيض من الوجهين.'), media: "", paper: "ivory", uses: [T2('Cards and invitations', 'الكروت والدعوات'), T2('Brochures and catalogues', 'البروشورات والكتالوجات')], facts: [T2('Sides: White on both', 'الوجهان: أبيض')], services: [], action: A(), buttonText: T2("Ask about printing on this paper", "اسأل عن الطباعة على هذا الورق") },
        { title: T2('Paperboard', 'كرتون مقوى'), text: T2('Stiff board that holds its shape.', 'كرتون صلب يحافظ على شكله.'), media: "", paper: "board", uses: [T2('Boxes and packaging', 'العلب والتغليف'), T2('Displays and boards', 'الاستاندات واللوحات')], facts: [], services: [], action: A(), buttonText: T2("Ask about printing on this paper", "اسأل عن الطباعة على هذا الورق") },
        { title: T2('Kraft paper', 'ورق كرافت'), text: T2('Strong brown paper with a natural look.', 'ورق بني قوي بمظهر طبيعي.'), media: "", paper: "kraft", uses: [T2('Boxes and packaging', 'العلب والتغليف'), T2('Labels and stickers', 'الملصقات والاستيكرات')], facts: [T2('Colour: Brown', 'اللون: بني')], services: [], action: A(), buttonText: T2("Ask about printing on this paper", "اسأل عن الطباعة على هذا الورق") },
        { title: T2('Sticker paper', 'ورق استيكر'), text: T2('Paper or vinyl with a glue back that peels off a backing sheet.', 'ورق أو فينيل بظهر لاصق يُنزع من ورقة الحماية.'), media: "", paper: "sticker", uses: [T2('Labels and stickers', 'الملصقات والاستيكرات')], facts: [T2('Kinds: Paper or vinyl', 'الأنواع: ورق أو فينيل')], services: [], action: A(), buttonText: T2("Ask about printing on this paper", "اسأل عن الطباعة على هذا الورق") },
        { title: T2('Newsprint', 'ورق جرائد'), text: T2('Light paper, economical for large print runs.', 'ورق خفيف واقتصادي للطباعة بكميات كبيرة.'), media: "", paper: "news", uses: [T2('Large print runs', 'الطباعة بكميات كبيرة'), T2('Flyers and posters', 'المنشورات والبوسترات')], facts: [], services: [], action: A(), buttonText: T2("Ask about printing on this paper", "اسأل عن الطباعة على هذا الورق") } ] }) },
  { id: "brief-paper", group: "action", type: "brief", label: "Ask about a paper (short brief form)", hint: "A short brief form after the paper types: which paper, what it is for, how many and when. Answers arrive in Inbox.",
    make: () => ({ anchor: "brief", eyebrow: T2("Plan your print", "خطط لطباعتك"), title: T2("Tell us what you want to print", "أخبرنا بما تريد طباعته"), text: T2("Tell us what you are printing and which paper you like. We reply with advice and a price for the printing.", "أخبرنا بما تطبعه وبالورق الذي أعجبك، وسنرد بنصيحة وسعر للطباعة."),
      pickText: T2("Which service is it for?", "لأي خدمة؟"), thanks: T2("Thank you. We will get back to you soon.", "شكراً لك. سنعود إليك قريباً."), hint: T2("", "") }) },
  { id: "brief-finish", group: "action", type: "brief", label: "Ask about this finish (short brief form)", hint: "A short brief form after the materials: which finish, what it is for, how many and when. Answers arrive in Inbox.",
    make: () => ({ anchor: "brief", eyebrow: T2("Ask about a finish", "اسأل عن تشطيب"), title: T2("Ask about this finish", "اسأل عن هذا التشطيب"), text: T2("Tell us which material or finish you like and what it is for. We reply with advice and a price.", "أخبرنا بالخامة أو التشطيب الذي أعجبك واستخدامه، وسنرد بنصيحة وسعر."),
      pickText: T2("Which service is it for?", "لأي خدمة؟"), thanks: T2("Thank you. We will get back to you soon.", "شكراً لك. سنعود إليك قريباً."), hint: T2("", "") }) },
  { id: "brief-campaign", group: "action", type: "brief", label: "Project brief form (start a project)", hint: "The step-by-step brief form: services, a few questions, contact details. Answers arrive in Inbox and on the Sales pipeline.",
    make: () => ({ anchor: "brief", eyebrow: T2("Start a project", "ابدأ مشروعاً"), title: T2("Tell us about your project", "أخبرنا عن مشروعك"), text: T2("A few short steps. We will get back to you with ideas and a price.", "خطوات قليلة وقصيرة، ثم نعود إليك بالأفكار والسعر."),
      pickText: T2("Which services do you need?", "ما الخدمات التي تحتاجها؟"), thanks: T2("Thank you. Your brief has reached us and we will get back to you soon.", "شكراً لك. وصلنا وصف مشروعك وسنعود إليك قريباً."), hint: T2("", "") }) },
  /* On the table look (tablesite.js): each has the look's own colours; the page theme "On the table" adds its titles, header and pop-ups */
  { id: "table-ask", group: "intro", type: "tableAsk", label: "I need help with… (needs and three photos)", hint: "Visitors pick what they need; the title, the answer and the photos follow. Fills itself from Solution finder.",
    make: () => ({ lead: T2("I need help with", "أحتاج إلى المساعدة في") }) },
  { id: "table-doors", group: "services", type: "tableDoors", label: "Two doors: agency and production", hint: "Your companies side by side with their services. Fills itself from Services and categories.", make: () => ({}) },
  { id: "table-desk", group: "photos", type: "tableDesk", label: "Photos on the table (drag and tidy)", hint: "Scattered photos visitors can move, with a Tidy up button. Pick the Library categories to show.",
    make: () => ({ title: T2("Go on, move things around", "حرّك الصور كما تحب") }) },
  { id: "table-talk", group: "text", type: "tableTalk", label: "Who are we? A conversation", hint: "About, mission and vision as questions and answers. Change the answers to your own words.",
    make: () => ({ items: [["Who are you?", "من أنتم؟", "An agency and a production house under one roof. We think of it, then we make it.", "وكالة إعلان وتصنيع تحت سقف واحد. نبتكر الفكرة ثم ننفذها."],
      ["What are you here to do?", "ما رسالتكم؟", "Write your mission here.", "اكتب رسالتك هنا."], ["Where are you heading?", "إلى أين تتجهون؟", "Write your vision here.", "اكتب رؤيتك هنا."]].map(([a, b, c, d]) => ({ title: T2(a, b), text: T2(c, d), media: "", button: { label: "", action: A() } })) }) },
  { id: "table-stack", group: "services", type: "tableStack", label: "Services that pile up while scrolling", hint: "One big card per service under the page's category, each in its own colour. Fills itself.", make: () => ({ source: "tree" }) },
  { id: "table-hero", group: "intro", type: "tableHero", label: "Title beside a soft shape", hint: "A big title, one line, one button and a picture in a soft moving shape. Good for a service page.",
    make: () => ({ title: T2("Say it in one line", "قلها في سطر واحد"), text: T2("One short sentence about this service.", "جملة قصيرة عن هذه الخدمة."), button: { label: T2("Request a quote", "اطلب عرض سعر"), action: { type: "modal", target: "md-quote" } } }) },
  { id: "table-numbers", group: "numbers", type: "stats", label: "Numbers in big shapes", hint: "Up to a few figures, each in its own shape and colour. Use only numbers you can prove.",
    make: () => ({ num: "", eyebrow: "", style: "shapes", items: [{ label: T2("The year we started", "عام انطلاقنا"), value: 2000, suffix: "", decimals: 0, year: true, meter: 0 }, { label: T2("Teams: agency and production", "فريقان: الوكالة والإنتاج"), value: 2, suffix: "", decimals: 0, meter: 0 }, { label: T2("Roof over both", "سقف واحد يجمعهما"), value: 1, suffix: "", decimals: 0, meter: 0 }] }) },
  { id: "table-contact", group: "action", type: "tableContact", label: "Chat contact (WhatsApp, call, form)", hint: "Ways to reach you as chat bubbles, with a short form that opens right there. Uses the site's own numbers.",
    make: () => ({ title: T2("So, what are you planning?", "إذن، ما الذي تخطط له؟") }) },
  { id: "table-try", group: "cards", type: "tableTry", label: "Your name on it", hint: "Visitors type a name and see it on your picture. Good for gifts, awards and engraving.", make: () => ({ title: T2("Your name on it", "اسمك عليها") }) },
  { id: "table-pick", group: "cards", type: "tablePick", label: "Pick one, the picture follows", hint: "Kinds, sizes or finishes as choices, each with its own picture.",
    make: () => ({ title: T2("Which one suits you?", "أيها يناسبك؟"), items: [["First choice", "الخيار الأول"], ["Second choice", "الخيار الثاني"], ["Third choice", "الخيار الثالث"]].map(([a, b]) => ({ title: T2(a, b), text: T2("", ""), media: "", label: T2("", ""), action: A() })) }) },
  { id: "table-line", group: "numbers", type: "tableLine", label: "Photo steps", hint: "How something is made, one photo per step.",
    make: () => ({ title: T2("From idea to delivery", "من الفكرة إلى التسليم"), items: [["Idea", "الفكرة"], ["Design", "التصميم"], ["Production", "الإنتاج"], ["Delivery", "التسليم"]].map(([a, b]) => ({ title: T2(a, b), text: T2("", ""), media: "" })) }) },
  /* On press look (presssite.js) */
  { id: "press-hero", group: "intro", type: "pressHero", label: "A picture that prints itself in", hint: "Colour by colour while the visitor scrolls, then your title and one button. Use a sharp, wide picture.",
    make: () => ({ first: T2("It starts as a line.", "البداية خط."), title: T2("It ends in your hands.", "والنهاية بين يديك."), button: { label: T2("Request a quote", "اطلب عرض سعر"), action: { type: "modal", target: "md-quote" } } }) },
  { id: "press-intro", group: "intro", type: "pressIntro", label: "Very big title, wide picture under it", hint: "A strong opening for an About or service page.",
    make: () => ({ title: T2("We make things people can touch.", "نصنع أشياء يمكنك لمسها.") }) },
  { id: "press-state", group: "text", type: "pressState", label: "One sentence that inks in", hint: "Its words darken one by one while scrolling. Keep it to one or two short sentences.",
    make: () => ({ text: T2("We design it, print it and install it. One team, one roof.", "نصممه ونطبعه ونركّبه. فريق واحد تحت سقف واحد.") }) },
  { id: "press-fan", group: "services", type: "pressFan", label: "Services as a colour swatch book", hint: "Visitors pick a card and its line and button follow. Fills itself from Services and categories.",
    make: () => ({ title: T2("Pick one, like a colour", "اختر خدمتك كأنك تختار لوناً") }) },
  { id: "press-sheets", group: "photos", type: "pressSheets", label: "Big prints that pile up", hint: "Large pictures landing one over the other. Pick the Library categories to show.",
    make: () => ({ title: T2("Fresh off the press", "خرجت للتو من المطبعة") }) },
  { id: "press-cards", group: "cards", type: "pressCards", label: "Loose sheets: mission, vision, values", hint: "Three printed sheets lying side by side. Change the answers to your own words.",
    make: () => ({ items: [["Our mission", "رسالتنا", "Write your mission here.", "اكتب رسالتك هنا."], ["Our vision", "رؤيتنا", "Write your vision here.", "اكتب رؤيتك هنا."], ["Our values", "قيمنا", "Write your values here.", "اكتب قيمك هنا."]].map(([a, b, c, d]) => ({ title: T2(a, b), text: T2(c, d), media: "", button: { label: "", action: A() } })) }) },
  { id: "press-follow", group: "services", type: "pressFollow", label: "Words beside a picture that follows them", hint: "For a service page: the picture changes with each service as visitors read. Fills itself.",
    make: () => ({ title: T2("Say it in one line", "قلها في سطر واحد"), text: T2("One short sentence about this service.", "جملة قصيرة عن هذه الخدمة."), button: { label: T2("Request a quote", "اطلب عرض سعر"), action: { type: "modal", target: "md-quote" } }, source: "tree" }) },
  { id: "press-contact", group: "action", type: "pressContact", label: "Tear-off ticket contact", hint: "WhatsApp, call and a short form on a ticket. Uses the site's own numbers.",
    make: () => ({ title: T2("What are we making for you?", "ماذا نصنع لك؟") }) },
  { id: "giant-numbers", group: "numbers", type: "stats", label: "Giant numbers", hint: "A few figures, very large. Use only numbers you can prove.",
    make: () => ({ num: "", eyebrow: "", style: "giant", items: [{ label: T2("The year we started", "عام انطلاقنا"), value: 2000, suffix: "", decimals: 0, year: true, meter: 0 }, { label: T2("Teams: agency and production", "فريقان: الوكالة والإنتاج"), value: 2, suffix: "", decimals: 0, meter: 0 }, { label: T2("Roof over both", "سقف واحد يجمعهما"), value: 1, suffix: "", decimals: 0, meter: 0 }] }) },
  /* On the street look (streetsite.js) */
  { id: "street-gate", group: "intro", type: "streetGate", label: "Walk in through your name", hint: "Your name is cut out of a screen of colour; scrolling goes through it into the picture.",
    make: () => ({ first: T2("Keep scrolling to walk in.", "مرر للأسفل لتدخل."), title: T2("Be seen.", "ليراك الجميع."), button: { label: T2("Request a quote", "اطلب عرض سعر"), action: { type: "modal", target: "md-quote" } } }) },
  { id: "street-hero", group: "intro", type: "streetHero", label: "Full-screen picture, giant title", hint: "For a service page. The picture moves slower than the page.",
    make: () => ({ title: T2("Say it in one line", "قلها في سطر واحد"), text: T2("One short sentence about this service.", "جملة قصيرة عن هذه الخدمة."), button: { label: T2("Request a quote", "اطلب عرض سعر"), action: { type: "modal", target: "md-quote" } } }) },
  { id: "street-road", group: "photos", type: "streetRoad", label: "Pictures along a road", hint: "The page rolls sideways past your pictures. Pick the Library categories to show.",
    make: () => ({ title: T2("Out there, every day", "في الشارع كل يوم") }) },
  { id: "street-list", group: "services", type: "streetList", label: "Giant list of services", hint: "One giant line per service; the picture follows the pointer. Fills itself from Services and categories.",
    make: () => ({}) },
  { id: "street-full", group: "text", type: "streetFull", label: "Full screens: mission, vision, values", hint: "One full-screen picture after the other, each with a title and a line. Change the answers to your own words.",
    make: () => ({ items: [["Our mission", "رسالتنا", "Write your mission here.", "اكتب رسالتك هنا."], ["Our vision", "رؤيتنا", "Write your vision here.", "اكتب رؤيتك هنا."], ["Our values", "قيمنا", "Write your values here.", "اكتب قيمك هنا."]].map(([a, b, c, d]) => ({ title: T2(a, b), text: T2(c, d), media: "", button: { label: "", action: A() } })) }) },
  { id: "street-panels", group: "services", type: "streetPanels", label: "Tall panels that open wide", hint: "The services under the page's category as tall pictures. Fills itself.",
    make: () => ({ source: "tree" }) },
  { id: "street-contact", group: "action", type: "streetContact", label: "Giant contact lines", hint: "WhatsApp, call and a short form as giant lines. Uses the site's own numbers.",
    make: () => ({ title: T2("Where should people see you?", "أين تريد أن يراك الناس؟") }) },
  /* On screen look (screensite.js) */
  { id: "screen-open", group: "intro", type: "screenOpen", label: "Turning cube of your pictures", hint: "Visitors can turn it; the service in front opens with one tap. Fills itself from Services and categories.",
    make: () => ({ title: T2("Ideas that keep moving", "أفكار لا تتوقف"), button: { label: T2("Request a quote", "اطلب عرض سعر"), action: { type: "modal", target: "md-quote" } } }) },
  { id: "screen-intro", group: "intro", type: "screenIntro", label: "A frame that opens into a full scene", hint: "For an About or service page. Use a sharp, wide picture.",
    make: () => ({ title: T2("Step into the picture", "ادخل إلى المشهد"), text: T2("One short sentence about this service.", "جملة قصيرة عن هذه الخدمة."), button: { label: T2("Request a quote", "اطلب عرض سعر"), action: { type: "modal", target: "md-quote" } } }) },
  { id: "screen-services", group: "services", type: "screenServices", label: "Picture tiles that open", hint: "One press shows the line and the button of a service. Fills itself from Services and categories.",
    make: () => ({ title: T2("What we do", "ماذا نقدم") }) },
  { id: "screen-detail", group: "services", type: "screenDetail", label: "Services as scenes of a film", hint: "One full-screen picture per service, changing as visitors read. Fills itself from Services and categories.",
    make: () => ({  }) },
  { id: "screen-work", group: "photos", type: "screenWork", label: "Frames that open like curtains", hint: "Wide and narrow pictures. Pick the Library categories to show.",
    make: () => ({ title: T2("Look closer", "انظر عن قرب") }) },
  { id: "screen-cards", group: "cards", type: "screenCards", label: "Cards in a spotlight: mission, vision, values", hint: "A light follows the pointer. Change the answers to your own words.",
    make: () => ({ items: [["Our mission", "رسالتنا", "Write your mission here.", "اكتب رسالتك هنا."], ["Our vision", "رؤيتنا", "Write your vision here.", "اكتب رؤيتك هنا."], ["Our values", "قيمنا", "Write your values here.", "اكتب قيمك هنا."]].map(([a, b, c, d]) => ({ title: T2(a, b), text: T2(c, d), media: "", button: { label: "", action: A() } })) }) },
  { id: "screen-contact", group: "action", type: "screenContact", label: "Contact beside an open form", hint: "WhatsApp and call on one side, a short form on the other. Uses the site's own numbers.",
    make: () => ({ title: T2("What are you imagining?", "ماذا يدور في خيالك؟") }) },
  /* On show look (showsite.js) */
  { id: "show-open", group: "intro", type: "showOpen", label: "Giant title behind a 3D model", hint: "Choose one of your 3D models and put your artwork on it.",
    make: () => ({ title: T2("On show", "في الواجهة"), button: { label: T2("Request a quote", "اطلب عرض سعر"), action: { type: "modal", target: "md-quote" } } }) },
  { id: "show-intro", group: "intro", type: "showIntro", label: "Title in a soft panel with a model or picture", hint: "For an About or service page.",
    make: () => ({ title: T2("Made to be looked at", "صُنع ليُرى"), text: T2("One short sentence about this service.", "جملة قصيرة عن هذه الخدمة."), button: { label: T2("Request a quote", "اطلب عرض سعر"), action: { type: "modal", target: "md-quote" } } }) },
  { id: "show-services", group: "services", type: "showServices", label: "Services with a 3D model beside them", hint: "The model changes with each service. Fills itself from Services and categories.",
    make: () => ({ title: T2("Pick a service", "اختر خدمة") }) },
  { id: "show-detail", group: "services", type: "showDetail", label: "Product tiles", hint: "A service's 3D model, else its picture, on a soft ground. Fills itself from Services and categories.",
    make: () => ({ title: T2("Made for you", "نصنعه لك") }) },
  { id: "show-work", group: "photos", type: "showWork", label: "Pictures standing on shelves", hint: "Pick the Library categories to show.",
    make: () => ({ title: T2("On the shelf", "على الرف") }) },
  { id: "show-cards", group: "cards", type: "showCards", label: "Rounded colour cards: mission, vision, values", hint: "Change the answers to your own words.",
    make: () => ({ items: [["Our mission", "رسالتنا", "Write your mission here.", "اكتب رسالتك هنا."], ["Our vision", "رؤيتنا", "Write your vision here.", "اكتب رؤيتك هنا."], ["Our values", "قيمنا", "Write your values here.", "اكتب قيمك هنا."]].map(([a, b, c, d]) => ({ title: T2(a, b), text: T2(c, d), media: "", button: { label: "", action: A() } })) }) },
  { id: "show-contact", group: "action", type: "showContact", label: "Soft contact panel", hint: "WhatsApp, call and a short form as round buttons. Uses the site's own numbers.",
    make: () => ({ title: T2("What shall we make for you?", "ماذا نصنع لك؟") }) },
  /* On the wall look (wallsite.js) */
  { id: "wall-open", group: "intro", type: "wallOpen", label: "A poster that breaks into your services", hint: "Scrolling breaks it into pieces; each piece opens a service. Fills itself from Services and categories.",
    make: () => ({ title: T2("Get noticed", "الفت الأنظار"), button: { label: T2("Request a quote", "اطلب عرض سعر"), action: { type: "modal", target: "md-quote" } } }) },
  { id: "wall-intro", group: "intro", type: "wallIntro", label: "Title among blocks of colour", hint: "For an About or service page. Add your own picture or leave it to fill itself.",
    make: () => ({ title: T2("Say it loud", "قلها بصوت عالٍ"), text: T2("One short sentence about this service.", "جملة قصيرة عن هذه الخدمة."), button: { label: T2("Request a quote", "اطلب عرض سعر"), action: { type: "modal", target: "md-quote" } } }) },
  { id: "wall-services", group: "services", type: "wallServices", label: "Services that fall into place", hint: "Blocks drop and bounce when visitors arrive. Fills itself from Services and categories.",
    make: () => ({ title: T2("Take your pick", "اختر ما يناسبك") }) },
  { id: "wall-detail", group: "services", type: "wallDetail", label: "Chequerboard of pictures and words", hint: "A picture, a block of words, a picture. Fills itself from Services and categories.",
    make: () => ({  }) },
  { id: "wall-work", group: "photos", type: "wallWork", label: "Posters sliding past each other", hint: "Best with eight pictures or more. Pick the Library categories to show.",
    make: () => ({ title: T2("Up on the wall", "على الجدار") }) },
  { id: "wall-cards", group: "cards", type: "wallCards", label: "Three posters: mission, vision, values", hint: "Change the answers to your own words.",
    make: () => ({ items: [["Our mission", "رسالتنا", "Write your mission here.", "اكتب رسالتك هنا."], ["Our vision", "رؤيتنا", "Write your vision here.", "اكتب رؤيتك هنا."], ["Our values", "قيمنا", "Write your values here.", "اكتب قيمك هنا."]].map(([a, b, c, d]) => ({ title: T2(a, b), text: T2(c, d), media: "", button: { label: "", action: A() } })) }) },
  { id: "wall-contact", group: "action", type: "wallContact", label: "Contact as big colour blocks", hint: "WhatsApp, call and a short form. Uses the site's own numbers.",
    make: () => ({ title: T2("Tell us what you need", "أخبرنا بما تحتاجه") }) },
  /* On the cover look (coversite.js) */
  { id: "cover-open", group: "intro", type: "coverOpen", label: "Magazine cover", hint: "Your name across the top, a picture, and services as cover lines. Fills itself from Services and categories.",
    make: () => ({ eyebrow: T2("In this issue", "في هذا العدد"), title: T2("Work worth keeping", "أعمال تستحق أن تُحفظ"), button: { label: T2("Request a quote", "اطلب عرض سعر"), action: { type: "modal", target: "md-quote" } } }) },
  { id: "cover-intro", group: "intro", type: "coverIntro", label: "Article opening", hint: "A large title, text in columns and a wide picture. For an About or service page.",
    make: () => ({ title: T2("Say it in one line", "قلها في سطر واحد"), text: T2("One short sentence about this service.", "جملة قصيرة عن هذه الخدمة."), button: { label: T2("Request a quote", "اطلب عرض سعر"), action: { type: "modal", target: "md-quote" } } }) },
  { id: "cover-services", group: "services", type: "coverServices", label: "Contents page of your services", hint: "One line per service, its picture beside the list. Fills itself from Services and categories.",
    make: () => ({ title: T2("Contents", "المحتويات") }) },
  { id: "cover-detail", group: "services", type: "coverDetail", label: "Services as magazine spreads", hint: "A picture on one page, words on the other. Fills itself from Services and categories.",
    make: () => ({  }) },
  { id: "cover-work", group: "photos", type: "coverWork", label: "Pictures laid out like a magazine", hint: "Pick the Library categories to show.",
    make: () => ({ title: T2("In pictures", "بالصور") }) },
  { id: "cover-cards", group: "cards", type: "coverCards", label: "Three columns: mission, vision, values", hint: "Change the answers to your own words.",
    make: () => ({ items: [["Our mission", "رسالتنا", "Write your mission here.", "اكتب رسالتك هنا."], ["Our vision", "رؤيتنا", "Write your vision here.", "اكتب رؤيتك هنا."], ["Our values", "قيمنا", "Write your values here.", "اكتب قيمك هنا."]].map(([a, b, c, d]) => ({ title: T2(a, b), text: T2(c, d), media: "", button: { label: "", action: A() } })) }) },
  { id: "cover-contact", group: "action", type: "coverContact", label: "Postcard contact", hint: "WhatsApp, call and a short form on a postcard. Uses the site's own numbers.",
    make: () => ({ title: T2("Write to us", "اكتب إلينا") }) },
  /* Three moving sections that take the page's style (motionsite.js) */
  { id: "dots-word", group: "intro", type: "styleDots", label: "Opening made of moving dots: your name", hint: "Hundreds of dots fly in and form your brand name, or any short word. They step aside for the pointer.",
    make: () => ({ title: T2("Every idea starts with a dot", "كل فكرة تبدأ بنقطة"), button: QUOTE_BTN() }) },
  { id: "dots-logo", group: "intro", type: "styleDots", label: "Opening made of moving dots: your logo", hint: "The dots form your logo in its own colours.",
    make: () => ({ draw: "logo", title: T2("Every idea starts with a dot", "كل فكرة تبدأ بنقطة"), button: QUOTE_BTN() }) },
  { id: "screens-three", group: "photos", type: "styleScreens", label: "Your work on a computer, tablet and phone", hint: "Pick a picture for each screen. A long picture of a whole web page rolls inside while visitors scroll.",
    make: () => ({ title: T2("Good on every screen", "جميل على كل شاشة") }) },
  { id: "screens-side", group: "photos", type: "styleScreens", label: "Words beside a computer and a phone", hint: "Good for websites, apps and social media work.",
    make: () => ({ layout: "side", tabletOff: true, title: T2("Good on every screen", "جميل على كل شاشة"), text: T2("One or two sentences about it.", "جملة أو جملتان عنه."), button: QUOTE_BTN() }) },
  { id: "reveal-services", group: "services", type: "styleReveal", label: "Printed cards: ink clears to show each service", hint: "Fills itself from Services and categories.",
    make: () => ({ title: T2("What we do", "ماذا نقدم") }) },
  { id: "reveal-press", group: "cards", type: "styleReveal", label: "Printed cards visitors press to reveal", hint: "Good for offers, facts or a small surprise. Fills itself from your services, or add your own cards.",
    make: () => ({ how: "press", title: T2("Press a card", "اضغط على بطاقة") }) },
  /* Print effects over real content (printrevealsite.js) */
  { id: "print-part", group: "intro", type: "printReveal", label: "A printer prints this part of the page", hint: "The paper comes out and your heading, picture, words and button stand behind the printed line. Afterwards it is an ordinary part of the page.",
    make: () => ({ title: T2("From your screen to paper", "من الشاشة إلى الورق"), text: T2("One or two sentences about it.", "جملة أو جملتان عنه."), button: QUOTE_BTN() }) },
  { id: "print-opening", group: "intro", type: "printReveal", label: "Opening that a printer prints", hint: "The first screen of a page, printed in about three seconds, with a Skip button.",
    make: () => ({ size: "opening", title: T2("We print what you imagine", "نطبع ما تتخيله"), text: T2("One or two sentences about it.", "جملة أو جملتان عنه."), button: QUOTE_BTN() }) },
  { id: "cmyk-part", group: "intro", type: "cmykReveal", label: "A picture goes on in four inks", hint: "Cyan, magenta, yellow and black, one after the other, and then the finished picture. Choose a photo with strong colours.",
    make: () => ({ title: T2("Four inks, every colour", "أربعة أحبار لكل الألوان"), text: T2("One or two sentences about it.", "جملة أو جملتان عنه."), note: T2("An illustration of colour printing, not a press proof.", "رسم توضيحي للطباعة الملونة وليس بروفة طباعة."), button: QUOTE_BTN() }) },
  { id: "cmyk-opening", group: "intro", type: "cmykReveal", label: "Opening that goes on in four inks", hint: "The first screen of a page. The four inks slide in as clear sheets.",
    make: () => ({ size: "opening", arrive: "slide", title: T2("Colour, done properly", "ألوان كما يجب أن تكون"), text: T2("One or two sentences about it.", "جملة أو جملتان عنه."), button: QUOTE_BTN() }) },
  { id: "cut-sticker", group: "intro", type: "cutReveal", label: "A sticker is printed, cut and applied", hint: "A cutter follows the outline, the paper around it peels away and the sticker lands on a bag, a box or a door. Five ready outlines, or your own SVG.",
    make: () => ({ title: T2("Cut to any shape", "قص بأي شكل"), text: T2("Printed, cut along its outline and ready to apply.", "يُطبع ويُقص حول حدوده ويصبح جاهزاً للّصق."), button: QUOTE_BTN() }) },
  { id: "bind-stapled", group: "intro", type: "bindReveal", label: "Sheets become a stapled booklet", hint: "The sheets gather, the cover joins, two staples go in, and it folds and opens.",
    make: () => ({ title: T2("From loose sheets to a booklet", "من أوراق منفصلة إلى كتيب"), text: T2("Stapled on the fold, for booklets with fewer pages.", "تدبيس على الثنية، للكتيبات ذات الصفحات الأقل."), button: QUOTE_BTN() }) },
  { id: "bind-glued", group: "intro", type: "bindReveal", label: "Sheets become a glued book", hint: "The pages stack up, the spine is glued, the cover goes on and the book opens.",
    make: () => ({ method: "glued", title: T2("A flat spine that carries your title", "كعب مسطح يحمل عنوانك"), text: T2("Glued binding, for catalogues and reports with more pages.", "تجليد بالغراء، للكتالوجات والتقارير ذات الصفحات الأكثر."), button: QUOTE_BTN() }) },
  { id: "scene-factory", group: "intro", type: "sceneFactory", label: "Content factory: one idea in every format", hint: "One idea goes into a machine and comes out as a website, a post, a story, an email, a leaflet and a banner. Visitors can try your other ideas.",
    make: () => ({ title: T2("One idea. Every format.", "فكرة واحدة. بكل الأشكال."), text: T2("We write it, picture it and shape it for each place, online and in print. You approve it before it goes out.", "نكتبها ونصورها ونشكلها لكل مكان، رقمياً ومطبوعاً. وتعتمدها أنت قبل نشرها."), button: QUOTE_BTN() }) },
  { id: "scene-hub", group: "intro", type: "sceneHub", label: "Knowledge hub: everything about you in one place", hint: "Layers stack up: your brand, services, clients and voice. The website, social media and print all use them. Visitors can press each layer.",
    make: () => ({ title: T2("Say it once, in one place", "قلها مرة واحدة، في مكان واحد"), text: T2("We connect your website, social media and content around one shared knowledge base.", "نربط موقعك الإلكتروني ومنصات التواصل والمحتوى من خلال قاعدة معرفة مشتركة."), button: QUOTE_BTN() }) },
  { id: "scene-ecosystem", group: "intro", type: "sceneEcosystem", label: "Connected ecosystem: your channels around you", hint: "Your brand in the middle, up to six channels on a ring around it. Visitors can press each one.",
    make: () => ({ title: T2("One business. One digital ecosystem.", "نشاط واحد. منظومة رقمية متكاملة."), text: T2("Every channel tells the same story, in its own way.", "كل قناة تروي القصة نفسها بطريقتها."), button: QUOTE_BTN() }) },
  { id: "scene-physical", group: "intro", type: "scenePhysical", label: "Physical to digital: a printed code opens a page", hint: "A brochure, box or bag carries a code, a phone reads it, a page opens and a question comes in.",
    make: () => ({ title: T2("Print that keeps talking", "مطبوعات تواصل الحديث"), text: T2("A code on what we print can open a page we design for it.", "رمز على ما نطبعه يمكن أن يفتح صفحة نصممها له."), button: QUOTE_BTN() }) },
  { id: "scene-update", group: "intro", type: "sceneUpdate", label: "Update once: one change, new everywhere", hint: "Your opening hours change in one place, you approve, and the website, phone, post and next print show the new ones.",
    make: () => ({ title: T2("Change it once", "غيّره مرة واحدة"), text: T2("When the places you use share one source, a change is made once and checked once.", "حين تعتمد كل الأماكن على مصدر واحد، يتم التغيير مرة واحدة وتتم مراجعته مرة واحدة."), button: QUOTE_BTN() }) },
  /* The carousel that follows the page's style (slidesite.js) */
  { id: "slides-services", group: "services", type: "styleSlides", label: "Carousel of your services, in the page's style", hint: "Changes its look with the site style of the page. Fills itself from Services and categories.",
    make: () => ({ source: "tree", title: T2("Our services", "خدماتنا") }) },
  { id: "slides-pictures", group: "photos", type: "styleSlides", label: "Carousel of pictures, in the page's style", hint: "Pick the Library categories to show.",
    make: () => ({ source: "library", title: T2("Our work", "أعمالنا") }) },
  { id: "slides-film", group: "photos", type: "styleSlides", label: "Film carousel (wide frames, the middle one large)", hint: "Pick the Library categories to show.",
    make: () => ({ source: "library", look: "film" }) },
  { id: "slides-posters", group: "services", type: "styleSlides", label: "Poster carousel (tall, with a block of colour)", hint: "Fills itself from Services and categories.",
    make: () => ({ source: "tree", look: "posters", title: T2("Our services", "خدماتنا") }) },
  { id: "slides-magazine", group: "services", type: "styleSlides", label: "Magazine carousel (picture and words side by side)", hint: "Fills itself from Services and categories.",
    make: () => ({ source: "tree", look: "spread" }) },
  { id: "slides-panels", group: "services", type: "styleSlides", label: "Carousel of expanding panels", hint: "The chosen picture opens wide with its words; the others wait beside it as narrow strips. Fills itself from Services and categories.",
    make: () => ({ source: "tree", look: "panels", title: T2("What we do", "ماذا نقدم") }) },
  { id: "slides-filmstrip", group: "photos", type: "styleSlides", label: "Filmstrip with stages", hint: "Show a job from start to finish: a picture for each stage on a strip of film, with the names on a line under it. Add your own pictures.",
    make: () => ({ source: "pick", look: "reel", title: T2("From start to finish", "من البداية إلى النهاية"), items: [T2("Build", "البناء"), T2("Install", "التركيب"), T2("Complete", "التسليم")].map((title) => ({ title, text: "", media: "", button: { label: "", action: { type: "none" } } })) }) },
  { id: "slides-window", group: "services", type: "styleSlides", label: "Round window carousel", hint: "One big round picture with the next ones at the sides, on a colour of your choice. Fills itself from Services and categories.",
    make: () => ({ source: "tree", look: "window", tone: "pop" }) },
  { id: "slides-billboard", group: "services", type: "styleSlides", label: "Rolling billboard", hint: "Your services on a lit billboard over a street. The board is made of slats that turn one after the other to the next picture. Fills itself from Services and categories.",
    make: () => ({ source: "tree", look: "billboard", auto: 6, title: T2("", "") }) },
  { id: "slides-dealer", group: "services", type: "styleSlides", label: "Card dealer (a fan of cards)", hint: "Your services as cards in a hand. The chosen card stands upright in front and opens the service; the others lie behind it. Fills itself from Services and categories.",
    make: () => ({ source: "tree", look: "dealer", tone: "ground", title: T2("Pick a card", "اختر بطاقة") }) },
  { id: "print-forms", group: "action", type: "printForms", label: "Print order forms: tick boxes", hint: "Business cards, brochures, envelopes and more: visitors tick size, paper and finishing, choose a quantity and send the request. Products and prices are in Pages and content → Print order forms.",
    make: () => ({ look: "", eyebrow: T2("Printing", "الطباعة"), title: T2("Order your printing", "اطلب مطبوعاتك"), text: T2("Choose a product, tick what you need and send it to us.", "اختر المنتج وحدد ما تحتاجه ثم أرسله إلينا."), product: "", several: true, share: true, advise: true, showPics: true, askDesign: true, askDate: true, askNotes: true, pickText: T2("", ""), thanks: T2("", ""), hint: T2("", "") }) },
  { id: "finder", group: "action", type: "finder", label: "Solution finder (By need · By service)", hint: "Two tabs: what the visitor wants to do, and your service groups. Fills itself from Solution finder and Services and categories.",
    make: () => ({ eyebrow: T2("", ""), title: T2("What can we help you with?", "كيف يمكننا مساعدتك؟"), text: T2("Choose what you are planning, or go straight to a service.", "اختر ما تخطط له، أو انتقل مباشرة إلى الخدمة."), show: "both", first: "needs", limit: 8, morePage: "", showPics: true, showText: true, showItems: true, showQuote: true, needLabel: T2("", ""), serviceLabel: T2("", ""), moreLabel: T2("", "") }) },
  ...[["branches-cards", "cards", "Branches: cards with a map each", "Every branch with its address, numbers, hours, a map and Directions, Call and WhatsApp buttons. Fills itself from Site basics → Branches."],
    ["branches-map", "map", "Branches: list beside one large map", "Pick a branch to see its details and move the map. Fills itself from Site basics → Branches."]].map(([id, layout, label, hint]) => ({ id, group: "action", type: "branches", label, hint,
    make: () => ({ eyebrow: T2("", ""), title: T2("Our branches", "فروعنا"), text: T2("", ""), only: [], layout, showMap: true, mapHeight: "m", mapLook: "", mapLoad: "auto", showPics: true, showHours: true, showDirections: true, showCall: true, showWhatsapp: true, directionsText: T2("", "") }) })),
  { id: "checklist", group: "action", type: "checklist", label: "Checklist to an enquiry (photo beside it)", hint: "Visitors tick the services they need, look over their choices and send them on WhatsApp, by email or to the brief form.",
    make: () => ({ eyebrow: T2("Plan it with us", "خطّط معنا"), title: T2("What do you need?", "ماذا تحتاج؟"), text: T2("Tick what applies. You can look it over before you send it.", "حدّد ما تحتاج إليه، ويمكنك مراجعته قبل الإرسال.") }) },
  { id: "checklist-puzzle", group: "action", type: "checklist", label: "Project puzzle (pick the pieces)", hint: "Your services as puzzle pieces: a tap snaps a piece into the project, another tap takes it out. Then the visitor looks it over and sends it, as in the checklist.",
    make: () => ({ look: "puzzle", eyebrow: T2("", ""), title: T2("Put your project together", "ركّب مشروعك"), text: T2("Pick the pieces you need. You can look them over before you send.", "اختر القطع التي تحتاج إليها، ويمكنك مراجعتها قبل الإرسال.") }) },
  { id: "checklist-exhibition", group: "action", type: "checklist", label: "Exhibition checklist", hint: "The same checklist with ready rows for an exhibition: booth, brochures, screens and giveaways. Change them as you like.",
    make: () => ({ title: T2("Exhibition checklist", "قائمة المعرض"), text: T2("Tick what you need for your stand.", "حدّد ما تحتاج إليه لجناحك."), auto: false, items: [[T2("Booth", "الجناح"), "d-building-pavilion", true], [T2("Brochures", "البروشورات"), "d-book", true], [T2("Screens", "الشاشات"), "d-device-tv", false], [T2("Giveaways", "الهدايا الدعائية"), "d-gift", false]].map(([title, icon, on]) => ({ title, text: "", icon, on })) }) },
  { id: "planner-tiles", group: "action", type: "planner", label: "What are you planning? (tiles to a brief)", hint: "Tiles for what the visitor is planning; each shows the services that help, then opens the brief form with them picked. Pick the services for each tile.",
    make: () => ({ fresh: "ideas", eyebrow: T2("Ideas", "أفكار"), title: T2("What are you planning?", "ماذا تخطط؟"), text: T2("Pick what you are working on and see the services that help.", "اختر ما تعمل عليه لترى الخدمات التي تساعدك."), briefButton: true, briefPage: "", briefLabel: T2("Start a brief with these", "ابدأ وصف مشروع بهذه الخدمات"),
      items: [["An exhibition", "معرض"], ["A new shop or office", "متجر أو مكتب جديد"], ["An event", "فعالية"], ["Gifts for clients or staff", "هدايا للعملاء أو الموظفين"]].map(([en, ar]) => ({ title: T2(en, ar), text: T2("", ""), services: [], media: "", icon: "", button: T2("", "") })) }) },
  { id: "project-steps", group: "numbers", type: "steps", label: "Project story: from brief to delivery", hint: "How the project went, step by step along a line. Change the words to this project's own story.",
    make: () => ({ fresh: "bignum", eyebrow: T2("The project", "المشروع"), title: T2("From brief to delivery", "من الموجز إلى التسليم"), style: "line",
      items: [q(T2("The brief", "الموجز"), T2("What the client asked for.", "ما طلبه العميل.")), q(T2("The idea", "الفكرة"), T2("How we answered it.", "كيف استجبنا له.")),
        q(T2("Production", "الإنتاج"), T2("How it was printed and built.", "كيف طُبع ونُفّذ.")), q(T2("Delivery", "التسليم"), T2("Where and when it went up.", "أين ومتى رُكّب."))] }) },
  { id: "related-auto", group: "cards", type: "related", label: "You may also like (fills itself)", hint: "Services, pages and news that share this page's category, found by themselves.",
    make: () => ({ fresh: "next", eyebrow: T2("See also", "انظر أيضاً"), title: T2("You may also like", "قد يعجبك أيضاً"), text: T2("", "") }) },
  { id: "cta-whatsapp-offer", group: "offers", type: "cta", label: "Ask about the offer on WhatsApp", hint: "A line and a glowing WhatsApp button with a message about the offer ready to send. Uses the site's WhatsApp number.",
    make: () => ({ fresh: "burst", title: T2("Questions about the offer?", "أسئلة عن العرض؟"), text: T2("Message us on WhatsApp and we will reply soon.", "راسلنا عبر واتساب وسنرد عليك قريباً."), button: { label: T2("Ask on WhatsApp", "اسأل عبر واتساب"), action: { type: "whatsapp", target: "", message: T2("Hello, I would like to know more about your offer.", "مرحباً، أود معرفة المزيد عن عرضكم.") } }, size: "l", style: "site", align: "center", in: "rise", loop: "glow" }) },
  { id: "strip-offer", group: "offers", type: "marquee", label: "Moving strip for an offer (links to its pop-up)", hint: "A bright moving strip announcing the offer. Set each word's link to Open pop-up → your offer pop-up (Seasonal offer pop-up in Ready-made pop-ups).",
    make: () => ({ look: "plain", sep: "star", height: 56, speed: "normal", bg: "#ffcb08", color: "#0b1630",
      items: [T2("Seasonal offer", "عرض موسمي"), T2("See the offer", "شاهد العرض"), T2("Ends: " + TBS_EN, "ينتهي: " + TBS_AR)].map((t) => ({ media: "", text: t, icon: "", action: A() })) }) },
);
/* ---------- print in 3D (printbuilder.js, papersizesite.js, relatedsite.js) ---------- */
const kind3 = (paper, en, ar, ten, tar, uses) => ({ title: T2(en, ar), text: T2(ten, tar), media: "", paper, uses, facts: [], services: [], action: A(), buttonText: T2("", "") });
const big3 = (name, w, h, way, uses) => ({ name: T2(...name), w, h, way, text: T2("", ""), uses, hidden: false });
const U3 = { out: T2("Outdoor", "للاستخدام الخارجي"), in: T2("Indoor", "للاستخدام الداخلي"), event: T2("Events", "الفعاليات"), shop: T2("Shops", "المتاجر"), card: T2("Business cards", "بطاقات الأعمال"), cover: T2("Covers", "الأغلفة"), wall: T2("Walls", "الحوائط") };
const PRINT_3D = [
  { id: "print-3d", group: "action", type: "printForms", label: "Choose your print in 3D (every product)", hint: "Visitors pick a product, then see it change in 3D with every choice: size, pages, paper, binding, finishing, quantity. Their request arrives in Messages. The products are in Pages and content → Print order forms.",
    make: () => ({ ...tpl("print-forms").make(), look: "3d", tryLogo: true, inks: true, scale: true, title: T2("Build your print, see it as you choose", "صمّم مطبوعك وشاهده أثناء الاختيار"), text: T2("Choose a product, then its size, paper and finishing. The 3D model changes with you.", "اختر المنتج ثم المقاس والورق والتشطيب، ويتغير المجسّم مع كل اختيار.") }) },
  ...[["booklet", "pf-booklets", "booklets", "Build your booklet", "صمّم كتيبك", "Turn it, open it and see the pages, the binding and the finishing.", "أدره وافتحه وشاهد الصفحات والتجليد والتشطيب."],
    ["brochure", "pf-brochures", "brochures (the folds open)", "Build your brochure", "صمّم بروشورك", "See how each fold opens before you choose.", "شاهد كيف تُفتح كل طية قبل أن تختار."],
    ["cards", "pf-cards", "business cards", "Build your business card", "صمّم بطاقتك", "Paper, corners, foil and spot gloss, in your hand.", "الورق والزوايا والفويل واللمعة الموضعية بين يديك."],
    ["folder", "pf-folders", "presentation folders", "Build your folder", "صمّم ملفك", "One pocket or two, a slot for your card, and the finishing.", "جيب أو جيبان ومكان لبطاقتك والتشطيب."],
    ["stickers", "pf-stickers", "stickers and labels", "Build your stickers", "صمّم ملصقاتك", "Any shape, on a sheet or on a roll.", "بأي شكل، على فرخ أو رول."],
    ["poster", "pf-posters", "posters (beside a person)", "Build your poster", "صمّم ملصقك", "See each size beside a person.", "شاهد كل مقاس بجانب شخص."],
    ["large", "pf-large", "banners and large prints (beside a person)", "How large will it really be?", "كم سيكون حجمه الحقيقي؟", "Set the width and height and see the print beside a person.", "حدد العرض والارتفاع وشاهد المطبوع بجانب شخص."]]
    .map(([k, product, what, en, ar, ten, tar]) => ({ id: "print-3d-" + k, group: "action", type: "printForms", label: "3D order form: " + what, hint: "Only this product, in 3D, with its questions one at a time. Change its choices in Pages and content → Print order forms.",
      make: () => ({ ...tpl("print-3d").make(), product, several: false, title: T2(en, ar), text: T2(ten, tar) }) })),
  { id: "paper-sizes-3d", group: "text", type: "paperSizes", label: "Paper sizes in 3D (true size, beside a pen or a person)", hint: "Tap A3, A4, A5… and the sheet changes size beside a pen, or a person for the large ones. Visitors can also set their own size and ask about it.",
    make: () => ({ ...tpl("paper-sizes").make(), look: "3d", scale: true, outlines: true, own: true, title: T2("How big is it, really?", "ما حجمه الحقيقي؟"), text: T2("Tap a size to see it at its true size beside something you know.", "اضغط على مقاس لتراه بحجمه الحقيقي بجانب شيء تعرفه.") }) },
  { id: "print-sizes-3d", group: "text", type: "paperSizes", label: "Large print sizes in 3D (beside a person)", hint: "Roll-ups, banners and backdrops at their true size beside a person, and a size of the visitor's own. The sizes are examples: change them to the ones you make.",
    make: () => ({ ...tpl("paper-sizes").make(), look: "3d", scale: true, outlines: false, own: true, eyebrow: T2("Large prints", "المطبوعات الكبيرة"), title: T2("See it beside a person", "شاهده بجانب شخص"), text: T2("Pick a common size, or set your own.", "اختر مقاساً شائعاً أو حدد مقاسك."), start: "Roll-up", orientSwitch: false, relations: false, note: T2("", ""), autoPics: { off: true },
      sizes: [big3(["Roll-up", "رول أب"], 85, 200, "portrait", [U3.event, U3.shop]), big3(["Poster A0", "بوستر A0"], 84.1, 118.9, "portrait", [U3.in, U3.shop]), big3(["Banner 3 × 1 m", "بانر 3 × 1 م"], 100, 300, "landscape", [U3.out]), big3(["Backdrop 3 × 2 m", "خلفية 3 × 2 م"], 200, 300, "landscape", [U3.event]), big3(["Shop front 5 × 1.2 m", "واجهة 5 × 1.2 م"], 120, 500, "landscape", [U3.shop])] }) },
  { id: "paper-types-3d", group: "text", type: "materials", label: "Paper types in 3D (sheets that turn in the light)", hint: "Nine papers as sheets visitors turn, printed or blank, with what each is good for.",
    make: () => ({ ...tpl("paper-types").make(), look: "3d", title: T2("Feel the paper with your eyes", "المس الورق بعينيك"), text: T2("Pick a paper and turn it in the light, printed or blank.", "اختر ورقاً وأدره في الضوء، مطبوعاً أو فارغاً.") }) },
  { id: "finishes-3d", group: "text", type: "materials", label: "Finishing in 3D (foil, spot gloss, embossing, lamination)", hint: "The shine moves as visitors turn the sheet. Take out what you don't offer.",
    make: () => ({ ...tpl("paper-types").make(), look: "3d", eyebrow: T2("Finishing", "التشطيب"), title: T2("The finish people remember", "التشطيب الذي يُتذكر"), text: T2("Turn the sheet and watch the light move across it.", "أدر الورقة وشاهد الضوء يتحرك عليها."), filterLabel: T2("What is it for?", "لأي استخدام؟"), itemWord: T2("Finishing", "التشطيب"), buttonText: T2("Ask about this finish", "اسأل عن هذا التشطيب"),
      items: [kind3("foil", "Gold foil", "فويل ذهبي", "Real metal shine on a logo or a title.", "لمعان معدني حقيقي على الشعار أو العنوان.", [U3.card, U3.cover]), kind3("silver", "Silver foil", "فويل فضي", "The same metal shine, in silver.", "اللمعان المعدني نفسه باللون الفضي.", [U3.card, U3.cover]), kind3("uv", "Spot gloss (UV)", "لمعة موضعية (يو في)", "Shiny only where you choose, over a calm surface.", "لمعان في الأجزاء التي تختارها فقط فوق سطح هادئ.", [U3.card, U3.cover]),
        kind3("emboss", "Embossing", "طباعة بارزة", "Raised from the sheet, so you can feel it.", "بارزة عن الورقة يمكنك لمسها.", [U3.card]), kind3("mlam", "Matte lamination", "سلفان مط", "A soft film without shine.", "طبقة ناعمة دون لمعان.", [U3.card, U3.cover]), kind3("glam", "Gloss lamination", "سلفان لامع", "A clear, shiny film over the print.", "طبقة شفافة لامعة فوق الطباعة.", [U3.cover])] }) },
  { id: "large-materials-3d", group: "text", type: "materials", label: "Large print materials in 3D (banner, mesh, canvas, foam…)", hint: "Banner, mesh, canvas, sticker vinyl, foam board and acrylic as samples visitors turn. Take out what you don't offer.",
    make: () => ({ ...tpl("finishes-3d").make(), eyebrow: T2("Large prints", "المطبوعات الكبيرة"), title: T2("What will it be printed on?", "على ماذا سيُطبع؟"), text: T2("Pick a material and turn it to see its surface and edge.", "اختر خامة وأدرها لترى سطحها وحافتها."), itemWord: T2("Print on", "الطباعة على"), buttonText: T2("Ask about printing on this", "اسأل عن الطباعة على هذه الخامة"),
      items: [kind3("banner", "Banner", "بانر", "Strong and flexible, for streets and events.", "قوي ومرن للشوارع والفعاليات.", [U3.out, U3.event]), kind3("mesh", "Mesh banner", "بانر شبكي", "Small holes let the wind through.", "ثقوب صغيرة تسمح بمرور الهواء.", [U3.out]), kind3("canvas", "Canvas", "كانفاس", "Woven cloth, like a painting.", "قماش منسوج يشبه اللوحات.", [U3.in, U3.wall]),
        kind3("vinyl", "Sticker vinyl", "فينيل لاصق", "Sticks to glass, walls and cars.", "يلتصق بالزجاج والحوائط والسيارات.", [U3.shop, U3.wall]), kind3("foam", "Foam board", "فوم بورد", "Light and stiff, with a thick edge.", "خفيف وصلب بحافة سميكة.", [U3.in, U3.event]), kind3("acrylic", "Acrylic", "أكريليك", "A glossy face with a clear, thick edge.", "وجه لامع بحافة شفافة سميكة.", [U3.in, U3.shop])] }) },
];
function tpl(id) { return TEMPLATES.find((t) => t.id === id) || PRINT_3D.find((t) => t.id === id); }
/* they stand before the flat ones of the same kind */
[["print-forms", /^print-3d/], ["paper-sizes", /-sizes-3d$/], ["paper-types", /paper-types-3d|^finishes|^large/]].forEach(([id, r]) => TEMPLATES.splice(TEMPLATES.findIndex((t) => t.id === id), 0, ...PRINT_3D.filter((t) => r.test(t.id))));
/* Near-copies (Omar 2 Jan 2027): each is another ready section with one choice or its sample words changed, so no list offers it.
   hidden id → the one to use instead, which the search also finds by the hidden one's name. They still work by id (older
   pages, page plans, starters and site kits), and taking a line out here brings one back. */
export const NEAR_COPIES = {
  "print-3d-booklet": "print-3d", "print-3d-brochure": "print-3d", "print-3d-cards": "print-3d", "print-3d-folder": "print-3d", "print-3d-stickers": "print-3d", "print-3d-poster": "print-3d", "print-3d-large": "print-3d",
  "print-opening": "print-part", "cmyk-opening": "cmyk-part", "bind-glued": "bind-stapled", "slides-film": "slides-services", "slides-posters": "slides-services", "slides-magazine": "slides-services",
  "faq-agency": "faq", "faq-pricing": "faq", "steps-cards": "steps", "pricing-how": "steps", "project-steps": "steps-agency", "stats-since": "stats", "giant-numbers": "stats",
  "cta-call": "cta", "cta-similar": "cta", "cta-whatsapp-offer": "cta-whatsapp", "cards-filter": "cards-3", "pricing-included": "features",
  "case-overview": "image-left", "case-story": "features", "case-gallery": "gallery-masonry", "case-results": "article", "case-quote": "quotes",
  "tabs-pills": "tabs-cards", "tabs-side": "tabs-cards", "logo-strip": "logo-wall", "dots-logo": "dots-word", "video-dots-word": "video-dots", "screens-side": "screens-three", "reveal-press": "reveal-services",
  "model-gallery-list": "model-gallery", "model-gallery-agency": "model-gallery", "model-hero-agency": "model-hero", "turn-agency": "turn-models", "turn-mug": "turn-box", "type-video": "type-fill",
  "fl-poster-since": "fl-poster-overlap", "specs-cards": "specs-rows", "image-right": "image-left",
};
TEMPLATES.forEach((t) => { if (NEAR_COPIES[t.id]) t.folded = true; });
/** The templates the studio's lists offer. */
export const shownTemplates = () => TEMPLATES.filter((t) => !t.folded);
/** Names of the hidden near-copies a template stands in for: search words. */
export const alsoNamed = (id) => TEMPLATES.filter((t) => NEAR_COPIES[t.id] === id).map((t) => t.label).join(" ");
export const templateById = (id) => TEMPLATES.find((t) => t.id === id) || null;
/* ---------- ready-made modals: a whole pop-up (modal with sections) in one go ----------
   parts: template ids, in order. Shown in the ＋ gallery when making a new modal (Ready-made modals). */
export const MODAL_TEMPLATES = [
  { id: "mt-service", label: "Service detail pop-up", hint: "Picture with what's included, the icons list, the steps and a quote button. Use one per service.", name: "Service detail", parts: ["service-detail", "service-features", "steps-print", "cta-quote"] },
  { id: "mt-gallery", label: "Project gallery pop-up", hint: "A heading, a masonry photo wall you fill with the project's photos, and a quote button.", name: "Project gallery", parts: ["gallery-masonry", "cta-quote"] },
  { id: "mt-video", label: "Video pop-up", hint: "A YouTube video with a heading, then a short invitation.", name: "Video", parts: ["video-head", "cta-talk"] },
  { id: "mt-quote", label: "Quote request pop-up", hint: "How ordering works in four steps, then the quote form. Requests go to Clients and messages → Messages.", name: "Quote request", parts: ["steps", "@quote"] },
  { id: "mt-contact", label: "Contact pop-up", hint: "The contact form with a few common questions above it.", name: "Contact", parts: ["faq", "contact"] },
  { id: "mt-offer", label: "Offer pop-up", hint: "The offer band, the packages and the quote form.", name: "Offer", parts: ["offer-band", "packages-3", "@quote"] },
  { id: "mt-faq", label: "Questions pop-up", hint: "Printing questions, then a Request a quote band.", name: "Questions", parts: ["faq-print", "cta-quote"] },
  { id: "mt-before-after", label: "Before and after pop-up", hint: "Before and after pictures, a short write-up and a quote button.", name: "Before and after", parts: ["before-after", "image-third", "cta-quote"] },
  { id: "mt-shop", label: "Shop pop-up", hint: "A product grid with filters, then a short invitation to ask about anything else.", name: "Shop", parts: ["shop-grid", "cta-talk"] },
  { id: "mt-about", label: "About us pop-up", hint: "The short statement, milestones and the team.", name: "About us", parts: ["about-statement", "story", "team-round"] },
  { id: "mt-seasonal", label: "Seasonal offer pop-up", hint: "A poster with a photo, the offer and a star badge (end date to write), then a WhatsApp button. Open it from the offer's moving strip.", name: "Seasonal offer", parts: ["fl-poster-offer", "cta-whatsapp-offer"] },
  { id: "mt-project", label: "Project story pop-up", hint: "Before and after, the project's steps, its photos and the client's words.", name: "Project story", parts: ["compare", "project-steps", "gallery-latest", "quotes"] },
  { id: "mt-material", label: "Material or finish pop-up", hint: "The materials with soft-edged photos and the Ask about this finish form.", name: "Materials", parts: ["materials-soft", "brief-finish"] }
];
/** The sections of a ready-made modal (fresh ids; the first is the modal's start). */
export function modalTemplateSections(id) {
  const m = MODAL_TEMPLATES.find((x) => x.id === id); if (!m) return [];
  const out = m.parts.map((p) => sectionFromTemplate(p)).filter(Boolean);
  if (out[0] && !out[0].anchor) out[0].anchor = "start";
  return out;
}
/** Template id → section type, for the picker drawings (typepick.js). */
export const TEMPLATE_TYPES = Object.fromEntries(TEMPLATES.map((t) => [t.id, t.type]));

/** A section type's own defaults (no id, no sample words beyond the type's). Used by Da Vinci (restyle.js). */
export const blankSection = (type) => (SECTION_BLANK[type] ? clone(SECTION_BLANK[type]()) : {});
/** A fresh section from a template: its type's defaults, then the template's sample content. */
export function sectionFromTemplate(tid) {
  if (tid === "@quote") return { id: rid("s"), type: "quote", ...blankSection("quote"), fresh: "desk" };
  const t = templateById(tid); if (!t) return null;
  const sec = { id: rid("s"), type: t.type, ...blankSection(t.type), ...clone(t.make()) };
  return fitted ? fitted(sec, tid) : sec;
}
/* What makes a new part fit the site it goes on (its quote page, its services): templatefit.js, given by the studio (admin.js). */
let fitted = null;
/** @param {((sec: any, tid: string) => any) | null} fn */
export function setTemplateFit(fn) { fitted = fn; }

/** Saves a block made from a template, or from a section (a copy: the original stays as it was). Returns the block. */
export function addBlock(cfg, { template = "", section = null, name = "", group = "" } = {}) {
  cfg.blocks = Array.isArray(cfg.blocks) ? cfg.blocks : [];
  const t = template ? templateById(template) : null;
  let sec = section ? clone(section) : t ? sectionFromTemplate(template) : null;
  if (!sec || sec.type === "block") return null;
  delete sec.hidden; sec.id = rid("s");
  const b = { id: rid("b"), name: name || (t ? t.label : P(sec.title) || P(sec.eyebrow) || "Saved section"), group: group || (t ? t.group : "mine"), note: "", section: sec, savedAt: new Date().toISOString() };
  let n = 2; const base = P(b.name); while (cfg.blocks.some((x) => P(x.name) === P(b.name))) b.name = base + " (" + n++ + ")";
  cfg.blocks.push(b); return b;
}
/** A linked placement of a block, for a page or modal's sections. */
export const placement = (blockId) => ({ id: rid("s"), type: "block", blockId });
/** A copy of a block's section, to edit on one page only (keeps the placement's id, label and Shown / Hidden). */
export function copyOf(block, from = null) {
  const s = clone(block.carousel ? plainCarousel(block.section) : block.section); s.id = from && from.id ? from.id : rid("s");
  if (from) { if (from.anchor) s.anchor = from.anchor; if (from.hidden) s.hidden = true; if (from.previewOnly) s.previewOnly = true; }
  return s;
}
export const blockById = (cfg, id) => ((cfg && cfg.blocks) || []).find((b) => b && b.id === id) || asSaved(adById(cfg, id)); // or a carousel of My carousels (adcarousels.js)

/** The section a placement shows on the site (null when its block was deleted). */
export function resolvePlacement(cfg, s) {
  if (!s || s.type !== "block") return s;
  const b = blockById(cfg, s.blockId); if (!b || !b.section || b.section.type === "block") return null;
  const out = { ...(b.carousel ? plainCarousel(b.section) : b.section), id: s.id, _block: b.id };
  if (s.anchor) out.anchor = s.anchor;
  out.hidden = !!s.hidden || !!b.section.hidden;
  if (s.previewOnly) out.previewOnly = true;
  return out;
}
const expandList = (cfg, list) => (Array.isArray(list) ? list.map((s) => resolvePlacement(cfg, s)).filter(Boolean) : list);
/** The settings with every linked placement swapped for its saved section, for drawing the site. The input is not changed. */
export function expandBlocks(cfg) {
  if (!cfg || cfg.__blocks || !Array.isArray(cfg.pages)) return cfg;
  const has = (l) => Array.isArray(l) && l.some((s) => s && s.type === "block");
  const pages = cfg.pages.some((p) => p && has(p.sections)), modals = (cfg.modals || []).some((m) => m && has(m.sections));
  const out = { ...cfg, __blocks: true };
  if (pages) out.pages = cfg.pages.map((p) => (p && has(p.sections) ? { ...p, sections: expandList(cfg, p.sections) } : p));
  if (modals) out.modals = cfg.modals.map((m) => (m && has(m.sections) ? { ...m, sections: expandList(cfg, m.sections) } : m));
  return out;
}

/** Where a block is placed: [{ kind:"page"|"modal", id, title, section }]. */
export function blockUses(cfg, blockId) {
  const out = [];
  (cfg.pages || []).forEach((p) => (p && p.sections || []).forEach((s) => { if (s && s.type === "block" && s.blockId === blockId) out.push({ kind: "page", id: p.id, title: P(p.title) || p.id, section: s.id, hidden: !!s.hidden }); }));
  (cfg.modals || []).forEach((m) => (m && m.sections || []).forEach((s) => { if (s && s.type === "block" && s.blockId === blockId) out.push({ kind: "modal", id: m.id, title: m.name || P(m.title) || m.id, section: s.id, hidden: !!s.hidden }); }));
  boxHosts(cfg).forEach(({ sec, kind, host }) => { if (savedIn(sec).includes(blockId)) out.push({ kind, id: host.id, title: P(kind === "modal" ? host.name || host.title : host.title || host.name) || host.id, section: sec.id, hidden: !!sec.hidden, inside: true }); }); // in a Free layout box
  return out;
}
/** Placements whose block no longer exists (for the health check). */
export function brokenPlacements(cfg) {
  const out = [];
  const look = (list, where, go) => (list || []).forEach((s) => { if (s && s.type === "block" && !blockById(cfg, s.blockId)) out.push({ where, go: { ...go, section: s.id }, section: s }); });
  (cfg.pages || []).forEach((p) => p && look(p.sections, "Page: " + (P(p.title) || p.id), { panel: "pages", sel: p.id }));
  (cfg.modals || []).forEach((m) => m && look(m.sections, "Pop-up: " + (m.name || P(m.title) || m.id), { panel: "modals", sel: m.id }));
  boxHosts(cfg).forEach(({ sec, kind, host }) => { if (savedIn(sec).some((id) => !blockById(cfg, id))) out.push({ where: { page: "Page: ", modal: "Pop-up: ", saved: "Saved section: " }[kind] + (P(host.title || host.name) || host.id), go: { panel: { page: "pages", modal: "modals", saved: "blockLib" }[kind], sel: host.id, section: sec.id }, section: sec }); });
  return out;
}
/** Deleting a block: each linked place becomes a copy, so no page loses content. Returns how many places were copied.
    A Free layout box can only show a saved one: while a box uses it nothing is deleted and the answer is -1. */
export function deleteBlock(cfg, blockId) {
  const b = blockById(cfg, blockId); if (!b) return 0; let n = 0;
  if (blockUses(cfg, blockId).some((u) => u.inside)) return -1;
  const fix = (list) => (list || []).forEach((s, i) => { if (s && s.type === "block" && s.blockId === blockId) { list[i] = copyOf(b, s); n++; } });
  (cfg.pages || []).forEach((p) => p && fix(p.sections)); (cfg.modals || []).forEach((m) => m && fix(m.sections));
  if (b.carousel) deleteAd(cfg, blockId); else cfg.blocks = cfg.blocks.filter((x) => x !== b);
  return n;
}
/** A duplicate of a block under a new name (not linked anywhere yet). */
export function duplicateBlock(cfg, blockId) {
  const b = blockById(cfg, blockId); if (!b) return null;
  return addBlock(cfg, { section: b.section, name: P(b.name) + " copy", group: b.group });
}

/* ---------- page starters: a new page made of templates in one go ---------- */
const splitHero = () => ({ fresh: "split" }), frameHero = () => ({ fresh: "frame", height: "full" }); // the opening's modern design (fresh.js)
export const PAGE_STARTERS = [
  { id: "portfolio", label: "Portfolio page (a big opening, a picture carousel, all your photos with filters, call to action)", hero: frameHero, parts: ["slides-pictures", "gallery-filter", "cta"] },
  { id: "about", label: "About page (one giant sentence, picture and words, milestones, numbers, team, logos)", hero: splitHero, parts: ["about-statement", "image-left", "story", "giant-numbers", "team", "logo-wall", "cta-talk"] },
  { id: "services2", label: "Services page (services in solid colour, picture and words, steps, questions, quote form)", hero: splitHero, parts: ["services-cards", "image-right", "steps", "faq", "@quote"] },
  { id: "faqpage", label: "Questions page (questions in two columns, contact form)", hero: splitHero, parts: ["faq-2col", "contact"] },
  { id: "landing", label: "Landing page (one giant sentence, tall posters, picture and words, client’s words, ticket)", hero: frameHero, parts: ["about-statement", "cards-overlay", "image-left", "quotes", "cta-quote"] },
  { id: "eventpage", label: "Event page (picture and words, colour stairs, one huge photo, call to action)", hero: frameHero, parts: ["image-left", "steps-cards", "gallery-mosaic", "cta"] },
  { id: "contactpage", label: "Contact page (contact form, picture and words, questions)", hero: splitHero, parts: ["contact", "image-right", "faq"] },
  { id: "newspage", label: "News page (your news as a magazine page, a line to talk to you)", hero: splitHero, parts: ["news-page", "cta-talk"] },
  { id: "shoppage", label: "Shop page (offer band, products with filters, questions, call to action)", hero: splitHero, parts: ["offer-band", "shop-grid", "faq", "cta"] },
  { id: "teampage", label: "Team page (one giant sentence, tall portraits, numbers, client’s words)", hero: splitHero, parts: ["about-statement", "team", "giant-numbers", "quotes", "cta-talk"] },
  { id: "printhome", label: "Print & Production home (services as printed cards that reveal, steps, dark photo wall, ticket)", hero: frameHero, parts: ["about-statement", "reveal-services", "steps", "gallery-masonry", "cta-quote"] },
  { id: "agencyhome", label: "Agency home (moving dots, two big doors to your services, your work on screens, client’s words)", noHero: true, parts: ["dots-word", "about-statement", "services-columns", "screens-three", "quotes", "cta"] },
  { id: "exhibitionpage", label: "Exhibitions page (3D stand opening, tour around it, colour stairs, photos, project brief)", noHero: true, parts: ["model-hero", "model-tour", "steps-cards", "gallery-latest", "brief-campaign"] },
  { id: "productpage", label: "Product collection (3D models, try your logo, products with filters, packages)", noHero: true, parts: ["model-hero-giant", "model-try-logo", "shop-grid", "packages-3", "cta-quote"] },
  { id: "campaignbold", label: "Campaign page, bold (a big opening, sunburst offer, tall posters, colour stairs, brief form)", hero: frameHero, parts: ["offer-band", "cards-overlay", "steps-cards", "brief-campaign"] },
  { id: "casestudy", label: "Case study page (hero, project at a glance, the story, steps, photos, what was delivered, client's words, call to action)",
    parts: ["case-overview", "case-story", "steps-agency", "case-gallery", "case-results", "case-quote", "cta-similar"],
    hero: () => ({ eyebrow: T2("Case study", "دراسة حالة"), title: T2("Project name", "اسم المشروع"), lede: T2("One line about the project. [To be supplied]", "سطر واحد عن المشروع. [تُضاف لاحقاً]") }) },
  { id: "pricing", label: "Pricing or packages page (hero, packages, what's included, how we price, questions, ways to reach us)",
    parts: ["packages-3", "pricing-included", "pricing-how", "faq-pricing", "cta-three"],
    hero: () => ({ eyebrow: T2("Pricing", "الأسعار"), title: T2("Packages and prices", "الباقات والأسعار"), lede: T2("Choose a package or ask for a quote made for your job.", "اختر باقة أو اطلب عرض سعر مخصّصاً لعملك.") }) },
  { id: "glancepage", label: "Service at a glance (picture and details, before and after, related, WhatsApp)", parts: ["service-detail", "compare", "related-auto", "cta-whatsapp"] },
  { id: "papersizespage", label: "Paper sizes guide (A sizes to scale, envelope sizes, Ask about a size)", parts: ["paper-sizes-3d", "paper-sizes-envelopes", "brief-size"],
    hero: () => ({ eyebrow: T2("Guide", "دليل"), title: T2("Paper sizes, simply explained", "مقاسات الورق ببساطة"), lede: T2("A4, A5, A3 and the rest: see them side by side, in centimetres, with what each one is good for.", "A4 وA5 وA3 وغيرها: شاهدها جنباً إلى جنب بالسنتيمتر، مع استخدام كل مقاس.") }) },
  { id: "papertypespage", label: "Paper types guide (nine common papers, Ask about a paper)", parts: ["paper-types-3d", "brief-paper"],
    hero: () => ({ eyebrow: T2("Guide", "دليل"), title: T2("Paper types, simply explained", "أنواع الورق ببساطة"), lede: T2("Coated, offset, duplex, kraft and more: what each paper is and what it is good for.", "كوشيه وأوفست ودوبلكس وكرافت وغيرها: ما هو كل نوع وما استخدامه.") }) },
  { id: "print3dpage", label: "Order your print in 3D (the 3D order form, paper and finishing samples)", parts: ["print-3d", "paper-types-3d", "finishes-3d"],
    hero: () => ({ eyebrow: T2("Printing", "الطباعة"), title: T2("See it before we print it", "شاهده قبل أن نطبعه"), lede: T2("Choose, turn it around, and send us exactly what you need.", "اختر وأدره من كل جانب وأرسل لنا ما تحتاجه بالضبط.") }) },
  { id: "largepage", label: "Large prints (true size beside a person, materials, order form)", parts: ["print-sizes-3d", "large-materials-3d", "print-3d-large"],
    hero: () => ({ eyebrow: T2("Large prints", "المطبوعات الكبيرة"), title: T2("How large will it really be?", "كم سيكون حجمه الحقيقي؟"), lede: T2("Banners, posters and shop fronts at their true size, before you order.", "بانرات وملصقات وواجهات بحجمها الحقيقي قبل أن تطلب.") }) },
  { id: "materialspage", label: "Materials showcase (materials with soft photos, Ask about this finish)", parts: ["materials-soft", "brief-finish"] },
  { id: "projectpage", label: "Project story (before and after, steps, photos, client quote)", parts: ["compare", "project-steps", "gallery-latest", "quotes"] },
  { id: "campaignpage", label: "Campaign landing (cut-out hero, What are you planning?, brief form, WhatsApp)", noHero: true, parts: ["fl-hero-cutout", "planner-tiles", "brief-campaign", "cta-whatsapp"] },
  { id: "offerpage", label: "Seasonal offer page (offer poster, moving strip, WhatsApp)", noHero: true, parts: ["fl-poster-offer", "strip-offer", "cta-whatsapp-offer"] },
  { id: "thankspage", label: "Thank you page (after a form: next steps, WhatsApp, more to see)", parts: ["steps", "cta-whatsapp", "related-auto"] },
  { id: "presshome", theme: "press", label: "On press: home or landing (a picture that prints in, one sentence, services as a swatch book, prints that pile up, ticket contact)", noHero: true, parts: ["press-hero", "press-state", "giant-numbers", "press-fan", "press-sheets", "press-contact"] },
  { id: "pressabout", theme: "press", label: "On press: about (very big title, one sentence, mission and vision sheets, numbers, ticket contact)", noHero: true, parts: ["press-intro", "press-state", "press-cards", "giant-numbers", "press-contact"] },
  { id: "pressservice", theme: "press", label: "On press: service (words beside a picture that follows them, ticket contact)", noHero: true, parts: ["press-follow", "press-contact"] },
  { id: "streethome", theme: "street", label: "On the street: home or landing (walk in through your name, pictures along a road, giant services, numbers, giant contact)", noHero: true, parts: ["street-gate", "street-road", "street-list", "giant-numbers", "street-contact"] },
  { id: "streetabout", theme: "street", label: "On the street: about (full screens for mission, vision and values, numbers, giant contact)", noHero: true, parts: ["street-full", "giant-numbers", "street-contact"] },
  { id: "streetservice", theme: "street", label: "On the street: service (full-screen picture, tall panels, giant contact)", noHero: true, parts: ["street-hero", "street-panels", "street-contact"] },
  { id: "screenhome", theme: "screen", label: "On screen: home or landing (a turning cube of pictures, picture tiles, a film carousel, numbers, contact beside a form)", noHero: true, parts: ["screen-open", "screen-services", "slides-pictures", "giant-numbers", "screen-contact"] },
  { id: "screenabout", theme: "screen", label: "On screen: about (a frame that opens, mission and vision in a spotlight, numbers, frames, contact)", noHero: true, parts: ["screen-intro", "screen-cards", "giant-numbers", "screen-work", "screen-contact"] },
  { id: "screenservice", theme: "screen", label: "On screen: service (a frame that opens, scenes of a film, frames, contact)", noHero: true, parts: ["screen-intro", "screen-detail", "screen-work", "screen-contact"] },
  { id: "showhome", theme: "show", label: "On show: home or landing (a giant title behind a 3D model, services with models, a carousel, shelves, soft contact panel)", noHero: true, parts: ["show-open", "show-services", "slides-services", "show-work", "show-contact"] },
  { id: "showabout", theme: "show", label: "On show: about (a soft panel, colour cards, numbers, shelves, contact)", noHero: true, parts: ["show-intro", "show-cards", "giant-numbers", "show-work", "show-contact"] },
  { id: "showservice", theme: "show", label: "On show: service (a soft panel, product tiles, contact)", noHero: true, parts: ["show-intro", "show-detail", "show-contact"] },
  { id: "wallhome", theme: "wall", label: "On the wall: home or landing (a poster that breaks into your services, services that fall into place, a poster carousel, contact blocks)", noHero: true, parts: ["wall-open", "wall-services", "slides-pictures", "giant-numbers", "wall-contact"] },
  { id: "wallabout", theme: "wall", label: "On the wall: about (blocks of colour, three posters, numbers, sliding posters, contact blocks)", noHero: true, parts: ["wall-intro", "wall-cards", "giant-numbers", "wall-work", "wall-contact"] },
  { id: "wallservice", theme: "wall", label: "On the wall: service (blocks of colour, a chequerboard, contact blocks)", noHero: true, parts: ["wall-intro", "wall-detail", "wall-contact"] },
  { id: "coverhome", theme: "cover", label: "On the cover: home or landing (a magazine cover, a contents page, a magazine carousel, pictures, a postcard)", noHero: true, parts: ["cover-open", "cover-services", "slides-services", "cover-work", "cover-contact"] },
  { id: "coverabout", theme: "cover", label: "On the cover: about (article opening, three columns, numbers, pictures, a postcard)", noHero: true, parts: ["cover-intro", "cover-cards", "giant-numbers", "cover-work", "cover-contact"] },
  { id: "coverservice", theme: "cover", label: "On the cover: service (article opening, spreads, a postcard)", noHero: true, parts: ["cover-intro", "cover-detail", "cover-contact"] },
  { id: "tablehome", theme: "table", label: "On the table: home or landing (pick a need, two doors, photos to move, numbers, chat contact)", noHero: true, parts: ["table-ask", "table-doors", "table-desk", "table-numbers", "table-contact"] },
  { id: "tableabout", theme: "table", label: "On the table: about (a conversation, numbers, chat contact)", noHero: true, parts: ["table-talk", "table-numbers", "table-contact"] },
  { id: "tableservice", theme: "table", label: "On the table: service (soft shape, services that pile up, photo steps, chat contact)", noHero: true, parts: ["table-hero", "table-stack", "table-line", "table-contact"] },
  { id: "soonpage", label: "Coming soon page (poster, WhatsApp)", noHero: true, parts: ["fl-poster-overlap", "cta-whatsapp"] },
  { id: "eventpage2", label: "Exhibition or event landing (poster, planner, numbers, brief form)", noHero: true, parts: ["fl-poster-ring", "planner-tiles", "stats-since", "brief-campaign"] }
];
/* Starters no list offers: nine that repeat a newer page (the complete pages and Ready pages on top of New page), and the site
   style pages, which have their own button there ("One of seven site styles"). All still work by id. */
const OLD_STARTERS = new Set(["about", "contactpage", "faqpage", "teampage", "thankspage", "portfolio", "casestudy", "projectpage", "soonpage"]);
/** The page starters the studio's lists offer. */
export const shownStarters = () => PAGE_STARTERS.filter((p) => !p.theme && !OLD_STARTERS.has(p.id));
/** The words a page starter puts in its hero (eyebrow, title, line), or {} to keep the plain hero. */
export function starterHero(id) { const st = PAGE_STARTERS.find((x) => x.id === id); return st && st.hero ? st.hero() : {}; }
/** The sections of a page starter, after its hero. "@quote" is the quote request form. */
export function starterSections(id) {
  const st = PAGE_STARTERS.find((x) => x.id === id); if (!st) return [];
  return st.parts.map((p) => sectionFromTemplate(p)).filter(Boolean);
}
/* ---------- Photo grid and questions: pure parts (blocksite.js draws them) ---------- */
const words = (v) => String(P(v) || "").trim();
/** The photos a grid shows: picked ones, or every picture in the chosen Library categories (newest first). Pure. */
export function galleryPhotos(cfg, sec) {
  const lib = cfg.media || [], tagOk = (m) => !sec.onlyTag || (m && (m.tags || []).some((t) => P(t).toLowerCase() === words(sec.onlyTag).toLowerCase()));
  let list;
  if (sec.source === "library" && Array.isArray(sec.smartIds)) { // worked out with the site's other auto pictures (smartfill.js)
    const byId = new Map(lib.map((m) => [m && m.id, m]));
    list = sec.smartIds.map((id) => byId.get(id)).filter(Boolean).map((m) => ({ media: m.id, caption: P(m.alt) || P(m.label) || "", tag: "", m }));
  } else if (sec.source === "library") {
    const cats = Array.isArray(sec.categories) ? sec.categories : [];
    list = lib.filter((m) => m && (m.kind === "image" || m.kind === "video") && !m.hidden && (!cats.length || cats.some((c) => inCategory(cfg, m.category, c))) && tagOk(m))
      .slice().sort((a, b) => String(b.added || "").localeCompare(String(a.added || "")))
      .map((m) => ({ media: m.id, caption: P(m.alt) || P(m.label) || "", tag: "", m }));
  } else {
    list = (sec.photos || []).filter((p) => p && !p.hidden && p.media).map((p) => ({ ...p, m: lib.find((x) => x && x.id === p.media) || null })).filter((p) => tagOk(p.m) || !sec.onlyTag);
  }
  const lim = +sec.limit || 0; if (lim > 0) list = list.slice(0, lim);
  return list;
}
/** The filter value of one photo: its own filter word, else (by tag) its first Library tag, or (by category) its Library category. */
export function photoKey(p, by) {
  if (by === "tag") return words(p.tag) || (p.m && (p.m.tags || []).map(P).find(Boolean)) || "";
  return words(p.tag) || (p.m && p.m.category) || "";
}
/** FAQPage structured data for search engines (Pages → section → "Tell search engines…"). Pure. */
export function faqJsonLd(secs) {
  const qs = []; (secs || []).forEach((s) => { if (s && s.type === "faq" && !s.hidden && s.schema !== false) (s.items || []).forEach((it) => { if (it && !it.hidden && P(it.title) && P(it.text))
    qs.push({ "@type": "Question", name: P(it.title), acceptedAnswer: { "@type": "Answer", text: P(it.text).replace(/\*([^*]+)\*/g, "$1") } }); }); });
  return qs.length ? { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: qs } : null;
}

