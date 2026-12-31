import { SCRATCH_TYPE, SCRATCH_BLANK } from './scratch';
import { HOT_LAYOUTS, PIN_LOOKS, LENS_SIZES } from './photodetail';
import { OPENING_BLANK, OPENING_TYPES } from './openings';
import { FACT_OPTIONS, factBlanks, syncFacts } from './companyfacts';
import { CHANGES, STEP_MODES } from './stepslides';
import { OBJ_BEHIND, OBJ_MODES, OBJ_MOVES, OBJ_SIDES } from './carouselobject';
import { EDGE_SHAPES } from './edges';
import { T3_FACES, T3_NEEDS, T3_STANDS, T3_KINDS, T3_SIDES, stopBlank, turn3dBlank } from './turn3d';
import { PAGE_CHANGES, PAGE_CHANGE_DEFAULTS } from './pagechange';
import { addButtonSwitches } from './hidebuttons';
import { FRESH, freshFields } from './fresh';
import { FEATHER_STYLES } from './feather';
import { FLOWS, MODALS, PAGES, POSTS, SITE_MAP } from './content';
import { LOGO_DEFAULTS } from './logos';
import { WORD_PLACES, WORD_HEIGHTS, FLOW_PLACES } from './herowords';
import { CARD_ARRANGE } from './cardarrange';
import { kitDefaults } from './proposals';
import { setSectionBlanks } from './blocks';
import { NEWS_STYLES, SLIDER_EFFECTS, NEWS_BLANK } from './news';
import { BANNER_HEIGHTS, CAROUSEL_HEIGHTS, bannerBlank } from './banner';
import { CRUMB_DEFAULTS } from './crumbs';
import { COVER_DEFAULTS, moveHolding } from './spotlight';
import { BAR_DEFAULTS, BAR_STARTERS, BAR_ICONS } from './bottombar';
import { WA_DEFAULTS } from './wabutton';
import { WIDTHS as SEC_WIDTHS } from './sectionwidth';
import { glossaryDefaults } from '../../supabase/functions/ai-write/glossary';
import { normalizeNeeds } from './needs';
import { mendQuotes } from './templatefit';
import { TONES, HERO_SHAPES } from './tablemodel';
import { STYLE_TYPES, STYLE_BLANK } from './styletypes';
import { MODEL_TYPES, MODEL_BLANK, isReadyRef } from './modelsections';
import { normalizeBranches, BRANCH_LAYOUTS, MAP_LOOKS, MAP_HEIGHTS, MAP_LOADS } from './branches';
import { normalizePrint } from './printforms';
import { SHOP_DEFAULTS, SHOP_SECTION_BLANK, PICKS_SECTION_BLANK, WISH_LOOKS, normalizeShop, shopTypesToCategories, LAYOUTS as SHOP_LAYOUTS, FILTER_PLACES, SOURCES as SHOP_SOURCES, SORTS as SHOP_SORTS, PRICE_MODES } from './shop';
import { SOUND, SLIDE_SOUND } from './adcarousels';
import { SERVICE_LOOK_DEFAULTS, moveLooksToTree } from './servicelook';
import { SMOOTH_FEELS, TEXT_IN, SHAPE_KINDS, LINE_KINDS, SHAPE_SIDES, SHAPE_DEFAULTS, SLIDER_EFFECTS as S3_EFFECTS, SLIDER_SOURCES, SLIDER_BLANK, VIEWER_KINDS, VIEWER_DEFAULTS, LOTTIE_PLAY, LOTTIE_BLANK, HERO3D_EFFECTS, HERO3D_BLANK } from './motionlibs';
import { A_SIZES, sizeEntry } from './papersizes';
import { PAPER_LOOKS } from "./materials"; // pure, imports nothing
/* ================= STARTER TEMPLATE =================
   The site renders entirely from one settings object. This is the starter
   template the studio falls back to before anything has been saved. */
const A = (type="none",target="") => ({type,target});
const T2 = (en,ar) => ({en,ar});
/* Dorma's light mode colours (Design → Colours → "Use Dorma light colours"): navy text on a cool white page, Dorma blue
   for headings, buttons and icons (readable on white), Dorma yellow kept for the thin highlights and section edges. */
const LIGHT_DORMA = { ink: "#f4f6fb", panel: "#ffffff", fg: "#0b1630", heading: "#0072bc", accent: "#0072bc", sub: "", text: "", icon: "#0072bc", sectionBg: "", headerBg: "#ffffff", heroHeader: "light" };
const STARTER = {
  version: 1,
  contentVersion: 3,   // bump with a migration in normalize() when the starter structure changes
  site: {
    /* Pages and content → Services: where each service's icon and colour show, and whether they replace icons set on items (servicelook.js) */
    serviceLook: SERVICE_LOOK_DEFAULTS(),
    brand: "Dorma Advertising",
    facts: factBlanks(),   // Site basics → Company facts (companyfacts.js)
    homePage: "home",
    cta: { label: T2("Request a Quote","اطلب عرض سعر"), action: A("modal","md-quote") },
    contact: { phone: "", whatsapp: "", email: "" }, // Site basics → Your phone, WhatsApp and email: what empty Call / WhatsApp / email buttons use (contact.js siteContacts)
    quoteEmail: "",      // Dorma's email: shown on printable proposals, and where requests go when forms use the email app
    forms: { mode: "inbox", thanks: T2("Thank you. Your message has reached us and we'll get back to you soon.","شكراً لك. وصلتنا رسالتك وسنعود إليك قريباً.") }, // site forms: inbox (saved to Clients and messages → Messages) | email (visitor's email app)
    footer: T2("© 2026 Dorma Advertising · Agency | Print & Production","© 2026 دورما للإعلان · خدمات الوكالة | الطباعة والإنتاج"),
    showStudioLink: true,
    crumbs: { ...CRUMB_DEFAULTS, homeLabel: T2("Home","الرئيسية") }, // Pages and content → Site basics → Breadcrumbs (crumbs.js)
    languages: "both",
    defaultLang: "en",
    showNumbers: false,
    logoMode: "image",
    logo: "",
    logoHeight: 34,
    logos: JSON.parse(JSON.stringify(LOGO_DEFAULTS)),  // Design → Header, logo and menus → Logo: versions (white, colour, silver, added SVGs) and where each is used
    seo: { prerender: true, offline: true, siteUrl: "", description: "", image: "", pages: {} } // Site basics → Google and sharing (seo.js)
  },
  /* Studio → Library → Free stock photos: free stock photo search (stock-search edge function). Rejected photos ("pexels:123") stay hidden. */
  stock: { ai: true, orientation: "any", colour: "any", providers: { pexels: true, pixabay: true, unsplash: true }, rejected: [] },
  /* Studio → Writing help → AI writer: the "Write with AI" buttons (Gemini through the ai-write edge function).
     The notes are sent with every request so the AI writes in Dorma's voice and only uses real facts. */
  ai: {
    enabled: true,
    model: "flash",
    articleModel: "flash", // Create an article: "flash" or "same" (follow model)
    order: "gemini,groq,openrouter", // who answers when Gemini is busy (keys in Supabase; a service without a key is skipped)
    general: true,   // may explain general industry topics (offset, digital printing…); Dorma facts still only from the site
    brand: "Dorma Advertising, established in 2000. Two divisions under one roof:\n" +
      "- Agency: Creative & Design; Photography, Video & Music; Digital Marketing & Social Media; Websites & Mobile Apps; Event & Activation Logistics.\n" +
      "- Printing & Production: Printing & Finishing; Giveaways & Branded Merchandise; Packaging; Signage & Displays; In-Store Branding; Booth Production; Custom Fabrication; Event & Activation Accessories.\n" +
      "Dorma brings agency services and in-house print and production together, from concept and design to manufacturing, delivery, and setup.\n" +
      "Voice: clear, practical and confident. Explain what Dorma does and how it helps the client. Speak to the client as \"you\".",
    arabic: "Write Dorma as دورما. Use the same service names as the Arabic site.",
    avoid: "world-class, cutting-edge, best-in-class, unleash, elevate, synergy, one-stop shop",
    /* default length and style (choices in supabase/functions/ai-write/prompt.ts TUNE); "auto" lets the box decide */
    style: { length:"auto", words:"", tone:"auto", purpose:"auto", formality:"auto", level:"auto", sentences:"auto", arabicStyle:"auto", cta:"auto", audience:"", extra:"" },
    /* named styles to pick in the AI window */
    presets: [
      { id:"pr-social", name:"Social media post", style:{ length:"short", tone:"friendly", purpose:"social", sentences:"short", cta:"yes" } },
      { id:"pr-service", name:"Service page", style:{ length:"medium", tone:"confident", purpose:"marketing", level:"standard" } },
      { id:"pr-guide", name:"Technical guide", style:{ length:"long", tone:"calm", purpose:"technical", level:"expert", sentences:"varied", cta:"no" } },
    ],
    /* reference websites the AI reads for facts and focus: [{ url, note, on }] (on = used by default) */
    refs: [],
    /* Writing help → Service facts for AI (svcrefs.js): house rules for service copy, the file's title and intro, and entries
       from an imported file not linked to a service yet. Each service's own reference is on its category (c.ref). */
    svcRefs: { on: true, links: true, rules: "", title: "", intro: "", loose: [] },
    /* "Fill missing content" (fillpanel.js): the style asked before each run, remembered as the default.
       style null follows the default style above; general null follows the switch above. */
    fill: { presetId: "", style: null, general: null, optional: false, hidden: false },
    /* "Create an article" (articlepanel.js): the type, tone, length and category used last, so the next article starts from them. */
    article: { type: "news", tone: "auto", length: "medium", category: "" },
    /* Voice control (voice.js): dictation mics and spoken commands; see voicemodel.js VOICE_DEFAULTS */
    voice: { enabled: true, commands: true, confirm: "changes", speak: false, arabic: "ar-AE", english: "en-US" },
  },
  /* Studio → Writing help → Approved wording: approved wording every AI request follows (terms, never-use words, closing lines, tone).
     Starts with the service names as the site writes them in English and Arabic (glossary.ts SEED_TERMS). */
  glossary: glossaryDefaults(),
  /* Clients and messages → Presentations → Templates and signature: brief templates with [placeholders], default sender and company. */
  proposalKit: kitDefaults(),
  loader: { enabled: true, mark: "image", image: "", bg: "theme", text: "DORMA", sub: "ADVERTISING", logo: "", style: "reveal", exit: "wipe", minTime: 1.2 },
  theme: {
    ink: "#040915", panel: "#0b1630", fg: "#eef2fa", accent: "#ffc93c",
    mutedOpacity: 0.66, lineOpacity: 0.14,
    display: "Sora", body: "Sora", mono: "JetBrains Mono",
    radius: 4, grain: true, overlay: 1, imageBrightness: 0.8,
    /* Colour or gradient laid over every image. Each library item can follow this, turn it off, or use its own. */
    /* "My colours": named swatches offered in every colour picker, and palettes saved from the studio. */
    swatches: [ { name: "Dorma blue", hex: "#0072bc" }, { name: "Dorma yellow", hex: "#ffcb08" }, { name: "Dorma magenta", hex: "#ed0677" } ],
    myPalettes: [],
    imageOverlay: { mode: "none", c1: "#0072bc", a1: 0.55, c2: "#ffcb08", a2: 0.35, angle: 135, blend: "normal" },
    /* Global style (Design). An empty colour ("") follows the site colours above. */
    heading: "",                  // headings and titles; empty = Text colour
    modelTone: "", modelToneColor: "", // 3D objects: "" = their own colours, "site" = shades of one colour (modeltone.js)
    captions: "show",             // captions with pictures and videos: "show" or "hide" (each Library item can choose its own)
    overlayIntensity: 1,          // multiplies every colour overlay on images (0 = off)
    header: { bg: "#040915", bgAlpha: 0, text: "", link: "", accent: "" },
    flow: { text: "", accent: "", sep: "" },        // every flow unless the flow has its own colours
    slide: { title: "", text: "", accent: "", headerText: "" }, // every carousel slide unless the carousel or slide has its own
    /* Type: sizes are multipliers of the built-in sizes (1 = as designed). Empty fonts follow Headings / Body above. */
    type: { titleSize: 1, titleFont: "", titleWeight: "", headingSize: 1, headingFont: "", headingWeight: 500, subFont: "", subSize: 1, bodySize: 1, labelFont: "", labelSize: 1, arabic: "IBM Plex Sans Arabic", arLine: 1.3, hand: "Caveat", handAr: "Aref Ruqaa", scale: { preset: "", base: 17, top: 6, phone: "gentle" } },
    /* Every section unless a section is set to Custom (Pages → section → Look). */
    sections: { pad: 1, padPhone: "", padTop: "", padBottom: "", width: 1320, bg: "", bgAlpha: 0, titleSize: 1, subSize: 1, bgfx: { type: "none", color: "", opacity: 0.4, speed: 1 },
      /* Section edge shapes (edges.js): the top and bottom edge of every section; each section can use its own. */
      edgeTop: "none", edgeBottom: "none", edgeSize: 70, edgeFlip: false, edgePhone: 0.6, edgeStripes: ["#00aeef","#ec008c","#ffd400"],
      /* Moving shapes (MorphSVG) and a line that draws itself as you scroll (DrawSVG) behind every section that has none of its own (shapesite.js) */
      ...SHAPE_DEFAULTS },
    /* Every modal unless a modal is set to Custom (Pages and content → Pop-ups → Look). */
    modals: { width: 980, bg: "", bgAlpha: 0.88, corners: true, scan: true, blur: 4, dim: 0.3, titleSize: 1 },
    /* Light mode colours (the colours above are the dark mode). Empty heading/accent follow text/Dorma blue. */
    /* Header links and the full-screen menu (Design → Menu). */
    menu: { mode: "auto", linkStyle: "underline", hover: "fade", upper: false, size: 1, gap: 30, open: "fade", items: "rise", align: "start", itemSize: 1, numbers: false, bg: "", bgAlpha: 0.96, blur: 12, fx: "none", logoBottom: true, logo: "", note: "" },
    light: { ink: "#f4f6fb", panel: "#ffffff", fg: "#0b1630", heading: "", accent: "#0072bc", sectionBg: "", headerBg: "", heroHeader: "light" }
  },
  /* Dark and light mode for visitors: the starting mode and whether the header shows a switch (their choice is remembered). */
  colorMode: { default: "auto", toggle: true },
  motion: {
    speed: 1, ease: "expo",
    kenBurns: true, kbZoom: 1.18, kbDuration: 10,
    slideDuration: 7, buttonGlow: 0.45, transition: "wipe", titleReveal: "chars",
    modalOpen: "line", scrollReveal: "rise", parallax: true, counters: true,
    /* Smooth scrolling (Lenis, smoothscroll.js) and paragraphs arriving line by line or word by word (SplitText, textsplit.js): off until chosen */
    smooth: "off", smoothPhones: false, smoothWheel: 1, textIn: "none", level: "", maxWait: 1.5,
    /* What visitors see on the way from one page to another (pagechange.js). Off until chosen; a page can have its own (page.pageChange) */
    pageChange: { ...PAGE_CHANGE_DEFAULTS },
    /* Enlarged photos: the full-screen viewer with pinch and zoom (PhotoSwipe, viewer.js) or the simple one */
    ...VIEWER_DEFAULTS,
    /* Global flow animation: every flow follows it unless that flow is set to its own animation. */
    flow: { mode: "items", preset: "rise", duration: 0.8, stagger: 0.06, delay: 0 },
    /* Global slide timing (seconds from when a slide's text starts). Carousels and slides can override each part. */
    slideTiming: { eyebrow: 0.05, title: 0, text: 0.5, flow: 1.5, stagger: 0.2 },
    /* Pictures in sections and modals: reveal mask, shape and hover (each section can use its own). */
    imageFx: { reveal: "none", dir: "left", duration: 1.2, color: "", shape: "none", hover: "none", feather: "none", featherSize: 35 },
    /* Every section's entrance as it scrolls in and exit as it leaves (each section can use its own). */
    sectionFx: { in: "none", out: "none", duration: 1 },
    modalClose: "auto",
    /* Headings, icons and cards on every section (each section can use its own: Pages → section → Cards and buttons). */
    deco: { headStyle: "none", headIn: "", cardHover: "none", cardLook: "", cardRound: "", cardSpace: "", cardSpacePhone: "", cardDesc: "", eyebrowsOff: "", flowLook: "", picsMarked: "", postCovers: "", galleryTitles: "", modalMore: "", popCta: "", btnLook: "", waIcon: "", iconAnim: "pop", iconSize: 0.9 }
  },
  /* Generated placeholder scenes. Replace them with real project photos in the studio (Images). */
  media: [
    { id:"m-nebula", label:"Placeholder · Nebula", kind:"scene", category:"backgrounds", scene:"nebula", fx:.5, fy:.5, zoom:1 },
    { id:"m-ridges", label:"Placeholder · Ridges", kind:"scene", category:"backgrounds", scene:"ridges", fx:.5, fy:.5, zoom:1 },
    { id:"m-city", label:"Placeholder · City", kind:"scene", category:"backgrounds", scene:"city", fx:.5, fy:.5, zoom:1 },
    { id:"m-ocean", label:"Placeholder · Ocean", kind:"scene", category:"backgrounds", scene:"ocean", fx:.55, fy:.5, zoom:1 },
    { id:"m-nebula-2", label:"Placeholder · Nebula detail", kind:"scene", category:"backgrounds", scene:"nebula", fx:.72, fy:.42, zoom:1.6 },
    { id:"m-ridges-2", label:"Placeholder · Ridges detail", kind:"scene", category:"backgrounds", scene:"ridges", fx:.7, fy:.56, zoom:1.6 },
    { id:"m-city-2", label:"Placeholder · City detail", kind:"scene", category:"backgrounds", scene:"city", fx:.75, fy:.6, zoom:1.6 },
    { id:"m-ocean-2", label:"Placeholder · Ocean motion", kind:"scene", category:"backgrounds", scene:"ocean", fx:.55, fy:.62, zoom:1.7, animate:true }
  ],
  /* Design → Header, logo and menus → Phone bottom menu (bottombar.js): on by default with Call, Home, WhatsApp (stands out), Quote, Menu.
     Buttons without a number or page are left out until filled in, so the bar stays hidden until a number is typed. */
  bottomBar: { ...BAR_DEFAULTS, show: true, items: BAR_STARTERS[0][2]("home").map((x,i)=>({ id:"bb-"+(i+1), ...x })) },
  /* Design → Header, logo and menus → WhatsApp button (wabutton.js): the round button in a bottom corner, off until turned on */
  waButton: JSON.parse(JSON.stringify(WA_DEFAULTS)),
  icons: [
    { id:"i-idea", label:"Idea", svg:'<svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg>' },
    { id:"i-camera", label:"Camera", svg:'<svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>' },
    { id:"i-people", label:"People", svg:'<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2c2.9.4 5 2.8 5 5.8"/></svg>' },
    { id:"i-booth", label:"Booth", svg:'<svg viewBox="0 0 24 24"><path d="M3 20V6h18v14M3 10h18M8 20v-6h8v6"/></svg>' },
    { id:"i-screen", label:"Screen", svg:'<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/></svg>' },
    { id:"i-print", label:"Print", svg:'<svg viewBox="0 0 24 24"><path d="M7 9V3h10v6M7 17H4v-7h16v7h-3"/><path d="M7 14h10v7H7z"/></svg>' },
    { id:"i-gift", label:"Gift", svg:'<svg viewBox="0 0 24 24"><path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13"/><path d="M12 7c-2-3-5-3-5-1s3 1 5 1c2 0 5 1 5-1s-3-2-5 1"/></svg>' },
    { id:"i-ear", label:"Understanding", svg:'<svg viewBox="0 0 24 24"><path d="M7 9a5 5 0 0 1 10 0c0 3-3 4-3 7a3 3 0 0 1-5.5 1.6"/><path d="M10 9a2 2 0 0 1 4 0c0 1.5-2 2-2 3.5"/></svg>' },
    { id:"i-spark", label:"Creativity", svg:'<svg viewBox="0 0 24 24"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/></svg>' },
    { id:"i-care", label:"Care", svg:'<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>' },
    { id:"i-check", label:"Commitment", svg:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m8 12.5 3 3 5-6"/></svg>' },
    { id:"i-link", label:"Collaboration", svg:'<svg viewBox="0 0 24 24"><circle cx="8" cy="12" r="4.5"/><circle cx="16" cy="12" r="4.5"/></svg>' },
    { id:"i-arrow", label:"Arrow", svg:'<svg viewBox="0 0 24 24"><path d="M4 12h16M14 6l6 6-6 6"/></svg>' },
    { id:"i-truck", label:"Delivery", svg:'<svg viewBox="0 0 24 24"><path d="M3 6h11v10H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>' },
    { id:"i-box", label:"Packaging", svg:'<svg viewBox="0 0 24 24"><path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="m3 7.5 9 4.5 9-4.5M12 12v9"/></svg>' },
    { id:"i-sign", label:"Signage", svg:'<svg viewBox="0 0 24 24"><path d="M12 3v18M5 6h12l2 2.5L17 11H5zM19 13H8l-2 2.5L8 18h11z"/></svg>' },
    { id:"i-store", label:"Store", svg:'<svg viewBox="0 0 24 24"><path d="M4 10v10h16V10M3 4h18l-1.5 6h-15z"/><path d="M9 20v-5h6v5"/></svg>' },
    { id:"i-gear", label:"Fabrication", svg:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/></svg>' },
    { id:"i-pen", label:"Writing", svg:'<svg viewBox="0 0 24 24"><path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="m14 7 3 3"/></svg>' },
    { id:"i-megaphone", label:"Marketing", svg:'<svg viewBox="0 0 24 24"><path d="M3 10v4h3l8 5V5L6 10z"/><path d="M6 14l1.5 5h3L9 15.5"/><path d="M18 9a4 4 0 0 1 0 6"/></svg>' },
    { id:"i-calendar", label:"Events", svg:'<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="m9.5 15 2 2 3.5-3.5"/></svg>' },
    { id:"i-rollup", label:"Roll-up stand", svg:'<svg viewBox="0 0 24 24"><rect x="7" y="3" width="10" height="15" rx="1"/><path d="M10 7h4M10 10h4M5 21h14M12 18v3"/></svg>' },
    { id:"i-factory", label:"Production", svg:'<svg viewBox="0 0 24 24"><path d="M3 20V10l5 3V10l5 3V10l5 3V4h3v16z"/><path d="M7 17h2M12 17h2"/></svg>' },
    ...BAR_ICONS.map(x=>({...x}))
  ],
  flows: FLOWS,
  modals: MODALS,
  /* Saved sections: saved sections (photo grid, cards, questions…) placed on any page or modal. A page holds
     {type:"block",blockId} for a linked saved section (edited in one place) or a plain copy of the section. See blocks.js. */
  blocks: [],
  davinci: { sections: [], styles: [], pages: [], popups: [], homes: [], no: [] }, // designs kept with a thumbs up (davincikeep.js) and what got a thumbs down (taste.js)
  /* My carousels: carousels with a name, for pages, videos and posts (adcarousels.js) */
  adCarousels: [], carouselSets: [], // carouselSets: saved timing and video settings (carouselsets.js)
  branches: [], // Pages and content → Site basics → Branches (branches.js): { id, title, what, address, phone, phone2, whatsapp, email, hours, map, zoom, media, hidden }
  needs: [],  // Pages and content → Solution finder (needs.js): { id, name, text, desc, services:[category ids], media, icon, page, hidden }
  campaigns: [],  // Social → Campaign builder (campaign.js): { id, name, brief, pieces:[{kind,ref,status}], made }
  /* Shop: one product catalogue for the whole site and its settings (Pages and content → Products, shop.js) */
  products: [],
  shop: SHOP_DEFAULTS(),
  /* Catalogues: named choices of products for a page or a client (Pages and content → Catalogues, shop.js) */
  catalogues: [],
  /* The site's one category list (Pages and content → Services and categories): Library items, blog posts, products, pages, sections, carousels and
     modals all use it. Each one can sit under a main category (parent) and name its service page (page). Each one matches
     a folder in public/library/ on GitHub. */
  categories: [
    { id:"brand", label:"Brand & Identity" },
    { id:"content", label:"Photo & Video" },
    { id:"events", label:"Events & Activations" },
    { id:"exhibitions", label:"Exhibitions & Booths" },
    { id:"digital", label:"Digital & Social" },
    { id:"print", label:"Print & Packaging" },
    { id:"signage", label:"Signage & Fabrication" },
    { id:"gifts", label:"Gifts & Displays" },
    { id:"backgrounds", label:"Backgrounds & Textures" },
    { id:"articles", label:"Articles & Guides" },
    { id:"news", label:T2("Projects & News","المشاريع والأخبار") },
    { id:"guides", label:T2("Guides & Insights","الأدلة والمقالات") },
    /* the default home of every upload when no other category is chosen; it can be renamed but never removed */
    { id:"unclassified", label:T2("Unclassified","غير مصنّف") }
  ],
  posts: POSTS,
  pages: PAGES,
  /* Pictures uploaded from the studio are made smaller in the browser first (studio › Library › Picture optimizing). */
  uploads: { optimize:true, maxSide:2400, quality:0.85, format:"webp", keepPng:true },
  /* GitHub files deleted from the Library (or copied to Supabase under a new name), so Check GitHub doesn't add them back. */
  libIgnore: [],
  /* Library categories removed in the studio: { oldId: id its things moved to, or "" }, so Check GitHub doesn't bring
     a removed category back from its folder and puts new files from that folder in the right place (libcats.js). */
  catMoved: {},
  /* Studio › Site care › Backups and versions: how many versions (publishes and snapshots) the database keeps; pinned ones are extra. */
  backups: { keep: 30 },
  /* Studio › Site care › Health check: problems the editor chose to ignore (by id), and the big-file warning size. */
  health: { ignore: [], bigFileKB: 1500 }
};

/* ================= FIELD SCHEMAS =================
   One generic form engine edits everything below. Field: [key, kind, label, opts] */
/* Brand overlay presets: Dorma blue #0072bc, yellow #ffcb08, magenta #ed0677 (from the logo), ink #040915. */
const OV_PRESETS = [
  ["Blue tint",       { mode:"solid",  c1:"#0072bc", a1:.5,  c2:"#0072bc", a2:.5, angle:180, blend:"multiply" }],
  ["Blue mono",       { mode:"solid",  c1:"#0072bc", a1:1,   c2:"#0072bc", a2:1,  angle:180, blend:"color" }],
  ["Yellow glow",     { mode:"solid",  c1:"#ffcb08", a1:.4,  c2:"#ffcb08", a2:.4, angle:180, blend:"soft-light" }],
  ["Blue to yellow",  { mode:"linear", c1:"#0072bc", a1:.7,  c2:"#ffcb08", a2:.45, angle:135, blend:"multiply" }],
  ["Blue fade",       { mode:"linear", c1:"#0072bc", a1:.85, c2:"#0072bc", a2:0,  angle:0,   blend:"normal" }],
  ["Night fade",      { mode:"linear", c1:"#040915", a1:.9,  c2:"#040915", a2:0,  angle:0,   blend:"normal" }],
  ["Spotlight",       { mode:"radial", c1:"#040915", a1:0,   c2:"#040915", a2:.8, angle:0,   blend:"normal" }],
  ["Magenta to blue", { mode:"linear", c1:"#ed0677", a1:.55, c2:"#0072bc", a2:.6, angle:120, blend:"screen" }]
];
const OPT = {
  overlayModes: [["none","No overlay"],["solid","Solid colour"],["linear","Linear gradient"],["radial","Radial gradient (centre to edges)"]],
  blends: [["normal","Normal"],["multiply","Multiply (darken, keep detail)"],["screen","Screen (lighten)"],["overlay","Overlay (contrast)"],["soft-light","Soft light"],["hard-light","Hard light"],["color","Colour (recolour the image)"],["luminosity","Luminosity"],["color-burn","Colour burn"],["color-dodge","Colour dodge"],["darken","Darken"],["lighten","Lighten"],["hue","Hue"],["saturation","Saturation"]],
  fonts: ["Sora","Space Grotesk","Manrope","Unbounded","Inter","Outfit","Syne","Archivo","Poppins","Fraunces","Playfair Display","DM Serif Display"],
  arabicFonts: ["IBM Plex Sans Arabic","Cairo","Tajawal","Noto Kufi Arabic","Readex Pro","Almarai","Alexandria"],
  handFonts: ["Caveat","Kalam","Reenie Beanie","Gochi Hand","Patrick Hand","Nanum Pen Script"],
  handArFonts: ["Aref Ruqaa","Marhey","Lalezar","Reem Kufi Ink"],
  flowDisplays: [["row","Row: each item runs its own action"],["reveal","Reveal: each item reveals its part of the section"],["tabs","Tabs: items switch the visible panel"]],
  bgfx: [["none","None"],["contours","Contour lines (drawn, drifting)"],["orbits","Orbits (rings and a travelling dot)"],["grid","Spotlight grid (masked, follows the pointer)"],["goo","Liquid colour (CMYK blobs)"],["stripes","CMYK stripes (masked reveal on scroll)"],["waves","Waves (layered lines)"],["reveal","Circle mask reveal on scroll"],["type","Outline word (drawn behind the section)"]],
  pads: [[.5,"Tight"],[.75,"Compact"],[1,"Normal"],[1.3,"Roomy"],[1.6,"Airy"]],
  /* Spacing on phones (spacing.js): the built-in phone spacing is 64 px above and below; these multiply it */
  padsPhone: [[0,"None"],[.25,"Very tight (16 px)"],[.5,"Tight (32 px)"],[.75,"Compact (48 px)"],[1,"Normal (64 px)"],[1.3,"Roomy (83 px)"]],
  /* Space above / below one section: a share of its spacing */
  padSides: [[0,"None"],[.25,"A quarter"],[.5,"Half"],[.75,"Three quarters"],[1.5,"One and a half"],[2,"Double"]],
  /* Width on computers (sectionwidth.js): how wide the content of a section may get on a big screen */
  secWidths: SEC_WIDTHS,
  monos: ["JetBrains Mono","IBM Plex Mono"],
  ease: [["expo","Expo (sharp, cinematic)"],["power3","Power (smooth)"],["sine","Sine (gentle)"],["back","Back (overshoot)"],["elastic","Elastic (springy)"]],
  transition: [["wipe","Light wipe"],["fade","Crossfade"],["slide","Slide"],["zoom","Zoom through"],["dots","Printed dots"]],
  titleReveal: [["chars","Letter by letter"],["words","Word by word"],["lines","Line by line"],["fade","Fade up"],["blur","Blur in"]],
  modalOpen: [["line","Scan line"],["fade","Fade"],["scale","Scale up"],["slide","Slide up"],["iris","Circle from the click"],["zoom","Grow from the click"],["wipe","Wipe across"],["curtain","Open from the centre"],["unfold","Unfold (line, then open)"],["diagonal","Diagonal wipe"],["flip","Flip down (3D)"],["drop","Drop and bounce"],["blur","Blur into focus"],["blinds","Colour bars sweep"],["cmyk","CMYK print pass"]],
  modalClose: [["auto","Match the opening"],["fade","Fade"],["shrink","Shrink"],["slideDown","Slide down"],["iris","Circle into the click"],["zoomOut","Shrink into the click"],["wipe","Wipe away"],["curtain","Close to the centre"],["collapse","Collapse to a line"],["flip","Flip away (3D)"],["blur","Blur away"],["blinds","Colour bars cover"]],
  imageReveal: [["none","None (pictures just show)"],["wipe","Wipe (from a side)"],["iris","Circle (iris opens)"],["diamond","Diamond opens"],["diagonal","Diagonal cut"],["split","Split from the centre"],["bars","Opens from a line"],["curtain","Curtain (two halves slide away)"],["blinds","Blinds (horizontal slats)"],["shutters","Shutters (vertical slats)"],["tiles","Tiles (squares flip away)"],["cmyk","CMYK print pass (colour bands)"],["spot","Soft spotlight grows"],["zoom","Zoom out of a frame"],["blur","Blur into focus"]],
  imageShape: [["none","As designed (rectangle)"],["rounded","Rounded corners"],["pill","Pill"],["arch","Arch"],["circle","Circle or oval"],["hexagon","Hexagon"],["diamond","Diamond"],["slant","Slanted bottom"],["notch","Cut corners"],["leaf","Leaf"],["blob","Soft blob"]],
  imageHover: [["none","None"],["zoom","Slow zoom"],["tilt","3D tilt with the pointer"],["spot","Light follows the pointer"],["color","Black and white, colour on hover"],["lift","Lift with a glow"]],
  dirs4: [["left","From the left"],["right","From the right"],["up","From the bottom"],["down","From the top"]],
  sectionIn: [["none","None"],["rise","Rise"],["fade","Fade"],["scale","Scale up"],["zoom","Zoom in"],["blur","Blur into focus"],["slideLeft","Slide from the left"],["slideRight","Slide from the right"],["tilt","Tilt up (3D)"],["skew","Skew up"],["wipe","Wipe up (mask)"],["iris","Circle opens (mask)"],["curtain","Open from the centre (mask)"],["stagger","Each part in turn"]],
  sectionOut: [["none","None"],["fade","Fade as it leaves"],["shrink","Shrink as it leaves"],["blur","Blur as it leaves"],["parallax","Lag behind (parallax)"],["dim","Darken as it leaves"],["fold","Fold back (3D)"],["slide","Slide away"]],
  fxPalettes: [["single","One colour"],["two","Two colours"],["brand","Dorma CMYK"]],
  fxDirs: [["","Effect default"],["right","Right"],["left","Left"],["up","Up"],["down","Down"],["diag","Diagonal up"],["diag2","Diagonal down"]],
  fxPos: [["","Effect default"],["left","Left"],["center","Centre"],["right","Right"]],
  fxSoften: [["","Effect default"],["side","Fade behind the text side"],["even","Even veil"],["none","No veil (full effect)"]],
  menuModes: [["auto","Links on computers (those that don't fit go to the menu button), menu button on phones"],["overlay","Menu button on every screen"]],
  menuLinkStyles: [["underline","Underline"],["overline","Line above"],["dot","Dot"],["pill","Pill"],["bracket","[ Brackets ]"],["glow","Glow"],["none","No mark"]],
  menuHover: [["fade","Brighten"],["line","Line grows"],["lift","Lift"],["glow","Glow"]],
  menuOpen: [["fade","Fade"],["slide","Slide in from the side"],["drop","Drop from the top"],["circle","Circle from the button"],["curtain","Open from the centre"],["wipe","Wipe down"],["cmyk","CMYK print pass"]],
  menuItems: [["rise","Rise one by one"],["fade","Fade one by one"],["slide","Slide in one by one"],["scale","Grow one by one"],["blur","Blur into focus"],["none","All at once"]],
  colorModes: [["auto","Follow the visitor's device"],["dark","Dark"],["light","Light"]],
  scrollReveal: [["rise","Rise"],["fade","Fade"],["none","None"]],
  smoothFeels: SMOOTH_FEELS, textIn: TEXT_IN, shapeKinds: SHAPE_KINDS, lineKinds: LINE_KINDS, shapeSides: SHAPE_SIDES, viewerKinds: VIEWER_KINDS,
  pageChanges: PAGE_CHANGES, slider3dEffects: S3_EFFECTS, slider3dSources: SLIDER_SOURCES, lottiePlay: LOTTIE_PLAY, hero3dEffects: HERO3D_EFFECTS, turn3dKinds: T3_KINDS,
  presets: [["rise","Rise"],["fade","Fade"],["scale","Scale"],["blur","Blur"],["slideLeft","Slide from left"],["slideRight","Slide from right"],["flip","Flip"],["pop","Pop"],["none","None"]],
  heroControls: [["sides","Over the picture: arrows on the left and right, dots at the bottom"],["bottom","Over the picture: arrows and dots together at the bottom"],["bar","Bar under the text, with a line above it"],["none","None: visitors swipe, or use the Swipe button and the counter"]],
  separators: [["dots3","Three dots"],["dot","Single dot"],["line","Line"],["chevron","Chevron"],["none","None"]],
  kinds: [["button","Button"],["text","Text (optional icon before it)"],["icon","Icon only"],["note","Animated note (icon and handwriting)"],["svg","Custom SVG"]],
  sizes: [["s","Small"],["m","Medium"],["l","Large"]],
  actions: [["none","Nothing"],["modal","Open pop-up"],["page","Go to page"],["post","Open blog post"],["doc","Open library article"],["slide","Go to slide"],["url","Open link"],["call","Call a phone number"],["whatsapp","WhatsApp chat"],["email","Send an email"],["menu","Open the site menu"],["top","Back to the top"]],
  layouts: [["cinematic","Cinematic"],["index","Index"],["console","Console (side menu)"]],
  heights: [["full","Full screen"],["tall","Tall"],["compact","Compact"]],
  statStyles: [["band","Band"],["hud","HUD tiles"],["meters","Meters"],["shapes","Big shapes (On the table look)"],["giant","Giant numbers (site styles)"]],
  clientStyles: [["grid","Logo grid"],["marquee","Scrolling logos"],["table","Table"]],
  modalTypes: [[1,"Type 1 · Media"],[2,"Type 2 · Gallery"],[3,"Type 3 · Flow"],[4,"Type 4 · Service list"],[5,"Type 5 · Sections (any page sections, each with a label)"]],
  scenes: [["nebula","Nebula"],["ridges","Ridges"],["city","City"],["ocean","Ocean"]],
  /* ---- section edge shapes (edges.js) ---- */
  edgeShapes: EDGE_SHAPES,
  featherStyles: FEATHER_STYLES,
  /* ---- section extras (extras.js): heading icons, logo and button blocks, photo sections, heading styles ---- */
  iconPos: [["before","Before the title (left in English)"],["after","After the title (right in English)"],["above","Above the title"],["below","Below the title"]],
  weights: [[300,"Light"],[400,"Regular"],[500,"Medium"],[600,"Semibold"],[700,"Bold"],[800,"Extra bold"]],
  captionModes: [["","Site default"],["show","Always show"],["hide","Always hide"]],
  itemImagePos: [["title","Under the title"],["after","After the text (beside it)"],["before","Before the text (beside it)"],["below","Under the text"],["bg","Behind the whole item (background)"]],
  iconAnim: [["none","None (just shows)"],["pop","Pop in"],["spin","Spin in"],["draw","Draw its lines"],["rise","Rise"],["float","Float (keeps moving)"],["pulse","Pulse (keeps moving)"],["glow","Glow (keeps glowing)"],["swing","Swing (keeps moving)"]],
  blockIn: [["none","None (just shows)"],["fade","Fade"],["rise","Rise"],["pop","Pop (grow with a bounce)"],["blur","Blur into focus"],["spin","Spin in"],["drop","Drop and bounce"],["wipe","Wipe across"],["flip","Flip in (3D)"]],
  blockLoop: [["none","None"],["float","Float"],["pulse","Pulse"],["glow","Glow"],["shine","Light sweeps across"],["breathe","Breathe (slow grow)"],["nudge","Nudge now and then"]],
  blockAlign: [["start","Start"],["center","Centre"],["end","End"]],
  blockPos: [["top","Above the section's content"],["bottom","Below the section's content"]],
  ctaSizes: [["s","Small"],["m","Medium"],["l","Large"],["xl","Extra large"]],
  ctaStyles: [["site","Site button (soft, glows)"],["solid","Solid accent"],["outline","Outline"],["ring","Glowing ring"],["link","Text with an arrow"]],
  headStyles: [["none","As designed"],["gradient","Gradient (text colour to accent)"],["shimmer","Shimmer (light runs through)"],["glow","Glow"],["outline","Outline letters"],["marker","Marker highlight"],["underline","Underline draws in"],["cmyk","CMYK print offset"]],
  headIn: [["","Site default (the section rises)"],["chars","Letter by letter"],["words","Word by word"],["lines","Line by line"],["blur","Blur in"],["type","Typewriter"],["fade","Fade up"]],
  cardArrange: CARD_ARRANGE,
  cardHover: [["none","None"],["lift","Lift with a shadow"],["glow","Glow"],["tilt","3D tilt with the pointer"],["zoom","Picture zooms"],["border","Accent border"],["shine","Light sweeps across"]],
  cardLook: [["","As designed"],["flat","Flat panel (no border)"],["outline","Outline only"],["solid","Solid panel with a border"],["glass","Frosted glass"],["shadow","Soft shadow, no border"],["accent","Accent bar on top"],["line","Underline only (open rows)"],["lifted","Lifted (raised on a shadow, rises more under the pointer)"],["print","Print style (offset pop-colour shadow, crop marks, square)"]],
  waIcon: [["","Show, in the button's own colour"],["green","Show, in WhatsApp green"],["off","No icon"]],
  btnLook: [["","As designed (soft, glows)"],["solid","Solid pop colour"],["outline","Outline only"],["glass","Frosted glass"],["lifted","Lifted on a shadow"],["print","Print style (square, offset shadow)"],["pill","Plain pill (no glow)"]],
  cardRound: [["","As designed"],["sharp","Square corners"],["soft","Slightly rounded"],["round","Rounded"],["pill","Very round"]],
  cardDesc: [["","Show them"],["hide","Hide them"]],
  siteEyebrows: [["","Show them"],["hide","Hide them on the whole site"]],
  postCovers: [["","Automatic: a picture from the article's category"],["off","Leave it without a picture"]],
  picsMarked: [["","Any picture in the right category"],["only","Marked For the website first (all of a group when none are marked)"],["strict","Only marked For the website, never others (a place with none stays empty)"]],
  galleryTitles: [["","Show them"],["hide","Hide them on the whole site"]],
  modalMore: [["","Show it"],["hide","Hide it on every pop-up"]],
  popCta: [["","Off"],["on","Show on every service pop-up"]],
  cardSpace: [["","As designed"],["compact","Compact padding"],["roomy","Roomy padding"]],
  cardSpacePhone: [["","Same as computers"],["tight","Tight padding"],["compact","Compact padding"],["normal","Normal padding (as designed)"],["roomy","Roomy padding"]],
  photoMasks: [["none","None (rectangle)"],["rounded","Rounded corners"],["pill","Pill"],["arch","Arch"],["circle","Circle or oval"],["hexagon","Hexagon"],["diamond","Diamond"],["slant","Slanted bottom"],["notch","Cut corners"],["leaf","Leaf"],["blob","Soft blob"],["frame","Frame (hole in the middle)"],
    ["fadeBottom","Fade out at the bottom"],["fadeTop","Fade out at the top"],["fadeSides","Fade out at the sides"],["soft","Soft oval (fades at every edge)"],["wave","Wave at the bottom"],["stripes","Diagonal stripes"],["halftone","Halftone dots (print)"],["word","Inside a word"]],
  photoRatios: [["21/9","Cinema 21:9"],["16/9","Wide 16:9"],["3/2","Photo 3:2"],["4/3","Classic 4:3"],["1/1","Square"],["4/5","Portrait 4:5"],["screen","Full screen height"]],
  photoWidths: [["small","Small (a third of the page)"],["medium","Medium (half the page)"],["narrow","Large (two thirds of the page)"],["page","Page width"],["full","Full (edge to edge)"]],
  videoRatios: [["16/9","Wide 16:9 (most videos)"],["4/3","Classic 4:3"],["1/1","Square"],["9/16","Tall 9:16 (Shorts)"],["21/9","Cinema 21:9"]],
  servicesLayouts: [["columns","Columns (one per group, services as rows)"],["cards","Cards (a heading per group, a card per service)"],["tiles","Group tiles (one big tile per group)"],
    ["accordion","Expandable list (a group opens to show its services and sub-services)"],["tabs","Tabs (one tab per group, cards with sub-service chips)"],["hub","Hub and spokes (the group in the middle, its services around it)"],
    ["mosaic","Picture mosaic (hover a picture to see its line and sub-services)"],["index","Big list with a picture (the picture changes as you point at each service)"],
    ["wide","Wide cards (the picture beside the words, two or three across on a wide screen)"],["zigzag","Alternating rows (a big picture on one side, the words on the other, swapping sides)"],
    ["feature","Feature card (the first service big, the others as small cards beside it)"],["panels","Picture panels (tall panels side by side; the one you point at opens to show its words)"],
    ["numbers","Numbered list (01, 02, 03 in columns, no pictures)"],
    ["honeycomb","Honeycomb (picture hexagons around a middle one)"],["folders","Folders (coloured folder tabs, each opens to its cards)"]],
  /* ---- reusable blocks (blocks.js, blocksite.js): photo grid, cards, image and text, questions, team, logo wall, steps ---- */
  galleryLayouts: [["grid","Even grid"],["masonry","Masonry (natural heights)"],["mosaic","Mosaic (first photo large)"]],
  gallerySources: [["pick","Photos I pick"],["library","Fills itself from Library categories"]],
  galleryFilters: [["category","By Library category"],["tag","By tag"],["none","No filter buttons"]],
  galleryCaptions: [["hover","On hover"],["below","Under each photo"],["none","None"]],
  cardStyles: [["plain","Plain"],["boxed","Boxed (panel behind)"],["overlay","Text over the picture"],["outline","Outline"]],
  mediaSides: [["left","Picture on the left"],["right","Picture on the right"]],
  splits: [["33","Picture 1/3, text 2/3"],["40","Picture 2/5, text 3/5"],["50","Half and half"],["60","Picture 3/5, text 2/5"],["67","Picture 2/3, text 1/3"]],
  picSplits: [["","As designed (picture a bit larger)"],["33","Picture 1/3, text 2/3"],["40","Picture 2/5, text 3/5"],["50","Half and half"],["60","Picture 3/5, text 2/5"],["67","Picture 2/3, text 1/3"]],
  faqOpen: [["first","First one open"],["none","All closed"],["all","All open"]],
  teamShapes: [["circle","Round"],["square","Square"],["portrait","Portrait"]],
  logoWallStyles: [["grid","Grid"],["marquee","Scrolling row"]],
  logoSources: [["pick","Logos I add below"],["library","Every logo in a Library category (fills itself)"]],
  libOrders: [["az","By name (A to Z)"],["newest","Newest first"],["oldest","Oldest first"],["shuffle","Mixed (stays the same until you change it)"]],
  stepStyles: [["line","Numbered line"],["cards","Numbered cards"]],
  /* ---- tabs, before / after, moving strip, tile grid (moresections.js) ---- */
  tabStyles: [["line","Underline (a line under the chosen tab)"],["pills","Pills (a sliding pill)"],["cards","Cards (a box per tab, icon and short line)"],["side","List beside the panel"]],
  tabPics: [["end","Picture after the text"],["start","Picture before the text"],["top","Picture above the text"],["none","No picture"]],
  tabEffects: [["slide","Slide"],["fade","Fade"],["rise","Rise"],["wipe","Wipe across"]],
  baHandles: [["circle","Round handle with arrows"],["line","Slim bar"],["arrows","Accent-coloured handle"]],
  baDirs: [["x","Sideways"],["y","Up and down"]],
  stripSpeeds: [["slow","Slow"],["normal","Normal"],["fast","Fast"]],
  stripLooks: [["plain","Plain"],["outline","Outlined words"],["pills","In pills"]],
  stripSeps: [["none","Nothing"],["dot","Dot"],["star","Star"],["slash","Slash"],["plus","Plus"]],
  stripDirs: [["start","Toward the start of the line (left in English, right in Arabic)"],["end","Toward the end of the line"]],
  tileLooks: [["overlay","Text over the picture"],["below","Text under the picture"],["panel","Text in a glass panel"]],
  tileHovers: [["zoom","Picture zooms in"],["lift","Tile lifts"],["glow","Tile glows"],["none","Nothing"]],
  tileSizes: [["","Automatic (follows a pattern)"],["s","Small (1 × 1)"],["w","Wide (2 × 1)"],["t","Tall (1 × 2)"],["l","Large (2 × 2)"],["f","Full row"]],
  flowDesigns: [["row","Row (items side by side)"],["orbit","Circle (items around a centre)"],["timeline","Vertical timeline"],["path","Step path (curved line between steps)"],["comb","Honeycomb (picture hexagons around a middle one)"],["gears","Gearbox (gears that drive each other)"]],
  flowLooks: [["","Same as every flow"],["show","Big and moving, with pictures"],["plain","Simple, small buttons"]],
  flowSiteLooks: [["","Simple, small buttons"],["show","Big and moving, with pictures"]],
  flowSides: [["","At the start of the line (left in English)"],["end","At the end of the line"]],
  cols26: [[2,"2"],[3,"3"],[4,"4"],[5,"5"],[6,"6"]],
  phoneCols: [[1,"1"],[2,"2"]],
  logoPos: [["top","Above the section's content"],["bottom","Below the section's content"],["tl","Pinned to the top-left corner"],["tr","Pinned to the top-right corner"],["bl","Pinned to the bottom-left corner"],["br","Pinned to the bottom-right corner"]]
};
/* Settings every list item that has a title can use (cards, accordion rows, chapters, linked items, catalog items, slides). */
const ITEM_ICON=[["headIcon","icon","Icon by the title (optional)",{wide:true}],["headIconPos","select","Icon position",{options:[["","Default (follows the section or carousel)"],...OPT.iconPos]}],
  ["headIconSize","number","Icon size (1 = as tall as the title, up to 8; empty = section default)",{optional:true,min:.2,step:.1,placeholder:"Default"}],
  ["headIconPhone","number","Icon size on phones (empty = same)",{optional:true,min:.2,step:.1,placeholder:"Same"}],
  ["headIconColor","color","Icon colour",{optional:true,placeholder:"Section",globalLabel:"Use section"}],
  ["ownIcon","toggle","Keep this icon here (not its service's icon)",{adv:true,hint:"When this item opens a service, it shows the service's icon and colour from Pages and content → Services. Switch this on to keep the icon set here instead."}]];
/* A picture from the Library on a linked item (Division sections): beside the text, under it or behind the item. Empty settings follow the section, then Global style. */
const ITEM_IMAGE=[["image","media","Picture (optional)",{wide:true,allowNone:true,hideKey:"imageHidden"}],
  ["imagePos","select","Picture place",{options:[["","Section default"],...OPT.itemImagePos]}],
  ["imageSize","number","Picture size in px (width; behind the item: its height)",{optional:true,min:40,step:10,placeholder:"Section default"}],
  ["imagePhone","number","Picture size on phones in px (empty = same)",{optional:true,min:40,step:10,placeholder:"Same"}],
  ["imageShade","number","Dark shade over a background picture (0 = none, 0.95 = almost black)",{optional:true,min:0,step:.05,placeholder:"Section default"}],
  ["imageOverlay","overlay","Colour filter over the picture"]];
const ITEM_HIDE=(sub="Hide the small line above the title")=>[["hideSub","toggle",sub],["hideText","toggle","Hide the text"]];
const ACTION_FIELDS = [["action","action","Action"]];
const SECTION_TYPES = {
  heroCarousel: { label:"Hero carousel", fields:[
    ["change","select","How pictures change",{options:CHANGES,aka:["carousel transition","halftone","cmyk dots","printed dots"],hint:"Printed dots: the next picture arrives as cyan, magenta and yellow dots, starting from the step that was pressed. Walk: every picture hangs in one long hall, and the visitor walks from one to the next."}],
    ["dotSize","range","Size of the dots",{min:.5,max:2.5,step:.1,theme:true,when:s=>s.change==="dots"}],
    ["hallBg","color","Colour of the hall",{optional:true,placeholder:"The dark page colour",when:s=>s.change==="walk",aka:["gallery","exhibition","walk through"]}],
    ["hallGates","toggle","A coloured gate before every new slide",{when:s=>s.change==="walk"}],
    ["hallDots","toggle","Printed dots on the floor",{when:s=>s.change==="walk"}],
    ["hallMirror","toggle","Pictures mirror in the floor",{when:s=>s.change==="walk"}],
    ["steps","select","What the flow buttons do",{options:STEP_MODES,aka:["steps on the slide","carousel story","flow changes the picture"],hint:"Change the slide: the flow plays by itself, one step after another, then the next slide begins. A step uses its own picture and detail text; when it has none, they come from the service or pop-up it opens."}],
    ["object","select","3D object",{options:OBJ_MODES,aka:["3d carousel","3d model on the carousel","moving object"],hint:"It stands over the pictures, opposite the words, and takes a new pose with every slide and step. A different object for each slide or step comes from the service it shows (Services and categories → its 3D model); a slide can choose its own."}],
    ["objModel","media","The object (empty = the megaphone)",{wide:true,allowNone:true,noAuto:true,kinds:["model"],noun:"3D models",when:s=>!!s.object}],
    ["objSkins","modelArt","Artwork on the object (this carousel only)",{wide:true,from:"objModel",when:s=>!!s.object&&!!s.objModel}],
    ["objMove","select","How it moves",{options:OBJ_MOVES,when:s=>!!s.object}],
    ["objSide","select","Where it stands",{options:OBJ_SIDES,when:s=>!!s.object}],
    ["objSize","range","Its size",{min:.5,max:1.6,step:.05,when:s=>!!s.object}],
    ["objSizePhone","range","Its size on phones",{min:.5,max:1.6,step:.05,same:"objSize",when:s=>!!s.object&&s.objPhones!==false}],
    ["objBehind","select","Behind the object",{options:OBJ_BEHIND,when:s=>!!s.object}],
    ["objBg","color","That colour",{optional:true,placeholder:"The site's accent",when:s=>!!s.object&&s.objBehind==="colour"}],
    ["objPhones","toggle","Show the object on phones",{when:s=>!!s.object}],
    ["wordsAlign","select","Text position",{options:WORD_PLACES,aka:["centre the title","center title","align title","carousel title alignment","slide text alignment"],hint:"Where the small line, title and short paragraph sit on every slide. One slide can choose its own."}],
    ["flowPlace","select","Flow place",{options:FLOW_PLACES,aka:["two columns","side by side","flow beside text","text and flow columns"],hint:"Beside the text: two columns with a gap between them on computers and wide tablets; a long title shrinks to stay in its column. Phones keep the flow under the text. Not used with the picture beside the words."}],
    ["flowAlign","select","Flow position",{options:[["","Same as the text"],...WORD_PLACES],aka:["centre the flow","center flow","align flow","centre buttons"]}],
    ["wordsHeight","select","Height on the picture",{options:WORD_HEIGHTS,aka:["centre vertically","center vertically","vertical alignment","middle of the slide"],hint:"Moves the text and the flow together. With the picture beside the words, they are already in the middle on computers and stay under the picture on phones."}],
    ["hideSlideTitle","toggle","Hide the title on every slide",{aka:["slide without title","flow without title"]}],["hideSlideSub","toggle","Hide the small line above the title on every slide",{aka:["hide eyebrows carousel","hide subtitle slides"]}],["hideSlideText","toggle","Hide the short paragraph on every slide",{aka:["hide subtitles carousel","hide paragraph slides"]}],
    ["flowId","flow","Default flow (for slides without their own)"],["defaultMedia","media","Default image (for slides without their own)",{wide:true}],["defaultMobileMedia","media","Default picture on phones (optional: shown instead of the image on small screens)",{wide:true,kinds:["image"],allowNone:true,hint:"Make a tall version with Library → the picture → Edit this picture → crop 9:16 → Save as a copy. Slides with their own picture on phones use that instead."}],
    ["height","select","Height",{options:CAROUSEL_HEIGHTS}],["heightPx","number","Exact height in px (optional, replaces Height)",{optional:true,min:200,max:1400,step:1}],
    ["autoplay","toggle","Move to next slide automatically",{hint:"Off: each slide stays until the visitor uses the arrows, dots or swipe."}],
    ["hud","toggle","Show counter and timecode"],
    ["controls","select","Arrows and dots",{options:OPT.heroControls,aka:["carousel arrows","slide arrows","overlay arrows"],hint:"Over the picture takes no room under the text. On phones the side arrows sit at the bottom, beside the dots."}],
    ["arrowsPhone","toggle","Show the arrows on phones",{adv:true,hint:"Off: phones show only the dots, and visitors swipe to change the slide."}],
    ["counter","select","Slide counter",{options:[["","Numbers (01 / 05, when numbering is on)"],["bars","Bars with numbers (02 ━ ─ ─ 05): the current bar fills while the slide is on screen"],["none","None"]],aka:["slide counter","progress bar","slide bars","02 05"]}],
    ["nextLabel","text","Swipe button words (empty: no button)",{placeholder:"Swipe right",aka:["swipe button","next button"],hint:"A round arrow button with these words under the text. It moves to the next slide."}],
    ["layout","select","Picture",{options:[["","Full screen behind the words"],["side","Beside the words, in a big colour circle"]],aka:["picture beside","circle hero","cut-out hero"],hint:"Beside the words: each slide's picture sits in a circle on a plain dark background. A picture with a cut-out (Library → the picture → Cut out the subject) stands in front of the circle."}],
    ["sideShape","select","Behind the picture (beside the words)",{options:[["circle","A filled circle"],["ring","A thin ring"],["none","Nothing"]]}],
    ["sideColor","color","Circle colour (beside the words)",{optional:true,placeholder:"Pop colour"}],
    ["sideBg","color","Background colour (beside the words)",{optional:true,placeholder:"The dark page colour"}],
    ["sideSize","select","Circle size (beside the words)",{options:[["m","Medium"],["s","Small"],["l","Large"]],adv:true}],
    ["useCutout","toggle","Use the cut-out when a picture has one (beside the words)",{adv:true}],
    ["timing","timing","Timing for every slide",{parts:[["eyebrow",.05],["title",0],["text",.5],["flow",1.5],["stagger",.2],["first",4],["step",5],["change",1.5]],hint:"Seconds from when each slide starts. \"Before the first step\" and \"Each step stays\" count when the flow buttons change the slide. Empty follows the timing for every slide (Design → Carousels), shown in grey. Each slide can override these below."}],
    ["look","look","Colours, title and filter for this carousel",{level:"carousel"}],
    ["replayFlow","toggle","Replay the flow animation on every slide, even when it is the same flow"],
    ["sound","select","Sound of video slides",{options:SOUND,hint:"Muted is the default. With sound: browsers start a video muted, so visitors get a speaker button to hear it. Each slide can choose its own."}],
    ["volume","number","Video volume with sound, 0 to 1 (empty is full volume)",{min:0,max:1,step:.05,optional:true,placeholder:"1",adv:true}],
    ["source","select","Where the slides come from",{options:[["","Made here (the Slides below)"],["tree","The services tree (one slide per service, fills itself)"]],hint:"The services tree is under Pages and content → Services and categories. When the flow buttons change the slide, it makes one slide per service group and its services are the steps. Otherwise each slide gets the service's cover picture, its group, name and short line, and a button to it. A new service adds a slide by itself and one set to Hidden for now leaves; the Slides below are then not used."}],
    ["category","category","Start from (services tree)",{emptyLabel:"The page's category, else every company",hint:"A company or a service group shows every service under it."}],
    ["levels","select","Levels to show (services tree)",{options:[["","The last level (one slide per service)"],["1","One level (the next one only)"],["2","Two levels down"]],aka:["how many levels","depth","levels"],hint:"One level makes a slide for each step right under where it starts, e.g. one per company, or one per service group under a company."}],
    ["ownChoice","select","Each service's own choice (Services and categories)",{options:[["","Counts: a service can open its page or a pop-up"],["ignore","Ignore it: every slide here follows the setting above"]]}],
    ["linkTo","select","Each slide's button opens (services tree)",{options:[["page","Its page (a pop-up of its pictures when it has none)"],["popup","A pop-up of its pictures"],["none","No button"]]}],
    ["linkLabel","text","Words on the button (services tree)",{placeholder:"See the service"}],
    ["lineFrom","select","Words under each title (services tree)",{options:[["bank","A sentence from its sentence bank (else its short line)"],["short","Its short line"],["none","None"]],hint:"Sentence banks are under Pages and content → Services and categories: a few short sentences per category, in English and Arabic. Each slide gets a different one."}],
    ["slides","list","Slides",{ itemName:"slide", title:"title", hideable:true, fields:[["media","media","Background image",{wide:true}],["mobileMedia","media","Picture on phones (optional: shown instead of the background image on small screens)",{wide:true,kinds:["image"],allowNone:true}],["title","text","Title"],["eyebrow","text","Small line above the title"],["lede","area","Short paragraph",{wide:true}],["hideTitle","toggle","Hide the title"],["hideSub","toggle","Hide the small line above the title"],["hideText","toggle","Hide the short paragraph"],["wordsAlign","select","Text position",{options:[["","Same as the carousel"],...WORD_PLACES]}],["flowPlace","select","Flow place",{options:[["","Same as the carousel"],...FLOW_PLACES]}],["flowAlign","select","Flow position",{options:[["","Same as the carousel"],...WORD_PLACES]}],["wordsHeight","select","Height on the picture",{options:[["","Same as the carousel"],...WORD_HEIGHTS]}],["bankLine","bankLine","Short paragraph from a sentence bank",{wide:true,hint:"Automatic takes a different sentence for each slide from the carousel's category (else the page's). A sentence picked here replaces the paragraph typed above. Sentence banks are under Pages and content → Services and categories."}],["flowId","flow","This slide's flow (buttons under the text; empty uses the default)"],["hold","toggle","Stay on this slide until the visitor moves on",{aka:["stay on this slide"]}],["timing","timing","This slide's timing",{parts:[["duration",null],["eyebrow",null],["title",null],["text",null],["flow",null],["stagger",null],["first",null],["step",null],["change",null]],hint:"Seconds on screen (any length, no limit), and when each piece starts. Empty follows the carousel timing, then the site default."}],["look","look","This slide's colours, title and filter",{level:"slide"}],["model","media","This slide's 3D object (when each slide has its own)",{wide:true,allowNone:true,noAuto:true,kinds:["model"],noun:"3D models",adv:true}],["skins","modelArt","Artwork on this slide's object",{wide:true,from:"model",when:o=>!!o.model,adv:true}],["poses","list","Poses of the 3D object (the slide first, then one for each step; empty = automatic)",{itemName:"pose",adv:true,fields:[["turn","number","Turn in degrees (-180 to 180)",{min:-180,max:180,step:5,optional:true,placeholder:"Automatic"}],["tilt","number","Tilt in degrees",{min:-40,max:60,step:5,optional:true,placeholder:"Automatic"}],["size","number","Size (1 = usual)",{min:.4,max:2,step:.05,optional:true,placeholder:"Automatic"}],["x","number","Across, from the middle to the end side (%)",{min:-50,max:50,step:1,optional:true,placeholder:"Automatic"}],["y","number","Up from the middle (%)",{min:-50,max:50,step:1,optional:true,placeholder:"Automatic"}]],blank:()=>({turn:"",tilt:"",size:"",x:"",y:""})}],...ITEM_ICON,["hideButtons","toggle","Hide the buttons under the text (this slide's flow)",{hint:"The flow stays chosen: switch this off to bring the buttons back."}],["sound","select","Sound of this slide's video",{options:SLIDE_SOUND,hint:"Only for a video background. Empty follows the carousel."}],["volume","number","This slide's video volume, 0 to 1 (empty follows the carousel)",{min:0,max:1,step:.05,optional:true,placeholder:"Carousel",adv:true}]], blank:()=>({eyebrow:"New",title:"New slide",lede:"",media:"m-nebula"}) }]
  ]},
  pageBanner: { label:"Banner (top of a page, instead of the hero)", aka:["Banner","Page banner","Top banner","Header banner"], fields:[["eyebrow","text","Small line above the title (optional)"],["title","text","Title",{wide:true}],["lede","area","Short paragraph (optional)",{wide:true}],["button","button","Button (empty label hides it)"],
    ["media","media","Background picture (empty: the colour below)",{wide:true}],["bg","color","Background colour",{optional:true,placeholder:"Accent",globalLabel:"Accent"}],["fg","color","Text colour",{optional:true,placeholder:"White",globalLabel:"Auto"}],
    ["shade","range","Darken the picture (keeps the words readable)",{min:0,max:.9,step:.05}],["height","select","Height",{options:BANNER_HEIGHTS}],["heightPx","number","Exact height in px (optional, replaces Height)",{optional:true,min:160,max:1000,step:10}],["align","select","Align the words",{options:[["start","Start"],["center","Centre"],["end","End"]]}]] },
  hero: { label:"Hero", fields:[["num","text","Number"],["eyebrow","text","Small line above the title"],["title","text","Title",{wide:true}],["lede","area","Short paragraph",{wide:true}],["button","button","Button (empty label hides it)"],["height","select","Height",{options:OPT.heights}],["flowId","flow","Flow"],["media","media","Background image",{wide:true}],["timing","timing","Timing",{parts:[["eyebrow",.1],["title",.15],["text",.2],["flow",.4]],hint:"Seconds from when the page opens. Empty uses the default shown. Lower numbers come first."}]] },
  chapters: { label:"Chapters", fields:[["split","select","Picture and text widths",{options:OPT.picSplits,hint:"How much of the row the picture takes. On phones the picture and text stack."}],["items","list","Chapters",{ itemName:"chapter", title:"title", fields:[["title","text","Title"],["text","area","Text",{wide:true}],["bullets","strings","Bullet points (one per line)",{wide:true}],["caption","strings","Caption items (one per line)",{wide:true}],["more","button","More button"],["media","media","Image",{wide:true}],...ITEM_ICON,...ITEM_HIDE("Hide the caption")], blank:()=>({title:"New chapter",text:"",bullets:[],caption:[],media:"m-ridges",more:{label:"More",action:A()}}) }]] },
  stats: { label:"Numbers", fields:[["num","text","Number"],["eyebrow","text","Small line above the title"],["style","select","Style",{options:OPT.statStyles}],["tone","select","Colour of this part (Big shapes)",{options:TONES,preview:false,adv:true}],["items","list","Figures",{ title:"label", fields:[["label","text","Label"],["value","number","Value"],["suffix","text","Suffix"],["decimals","number","Decimals"],["year","toggle","It's a year (no thousands comma, e.g. 2000)"],["meter","range","Meter %",{min:0,max:100,step:1}],["fact","select","Take the number from",{options:FACT_OPTIONS,hint:"Company facts are typed once in Pages and content → Site basics. While that fact is filled, it replaces the value and suffix here."}]], blank:()=>({label:"New figure",value:10,suffix:"",decimals:0,meter:50}) }]] },
  about: { label:"About", fields:[["num","text","Number"],["eyebrow","text","Small line above the title"],["text","area","Statement (wrap words in *stars* to highlight)",{wide:true,rich:false}],["link","button","Link"],["media","media","Image (optional)",{wide:true,allowNone:true}],["split","select","Picture and text widths",{options:OPT.picSplits}]] },
  clients: { label:"Clients", fields:[["num","text","Number"],["eyebrow","text","Small line above the title"],["style","select","Style",{options:OPT.clientStyles}],["items","list","Clients",{ title:"name", fields:[["name","text","Name"],["sector","text","Sector"],["since","text","Since"],["work","text","Work"]], blank:()=>({name:"New client",sector:"",since:"",work:""}) }]] },
  grid: { label:"Card grid", fields:[["title","text","Heading"],["filters","toggle","Show tag filters as a flow"],["items","list","Cards",{ itemName:"card", title:"title", fields:[["code","text","Code"],["tag","text","Tag"],["title","text","Title"],["text","area","Text",{wide:true}],["action","action","On click"],["media","media","Image",{wide:true}],...ITEM_ICON,...ITEM_HIDE("Hide the code and tag")], blank:()=>({code:"X-00",tag:"Tag",title:"New card",text:"",media:"m-city",action:A()}) }]] },
  accordion: { label:"Accordion", fields:[["num","text","Number"],["eyebrow","text","Small line above the title"],["items","list","Rows",{ itemName:"row", title:"title", fields:[["title","text","Title"],["tags","strings","Tags (one per line)"],["text","area","Text",{wide:true}],["more","button","More button"],["media","media","Image",{wide:true}],...ITEM_ICON,...ITEM_HIDE("Hide the tags")], blank:()=>({title:"New row",tags:[],text:"",media:"m-ocean",more:{label:"More",action:A()}}) }]] },
  timeline: { label:"Timeline", fields:[["num","text","Number"],["eyebrow","text","Small line above the title"],["text","area","Statement",{wide:true}],["flowId","flow","Timeline flow (each item's detail text shows on click)"],["timing","timing","Timing",{parts:[["eyebrow",0],["text",.1],["flow",.2],["detail",.5]]}]] },
  flowStrip: { label:"Flow strip", fields:[["num","text","Number"],["eyebrow","text","Small line above the title"],["title","text","Heading",{wide:true}],["flowId","flow","Flow"],["timing","timing","Timing",{parts:[["eyebrow",0],["title",.1],["flow",.2]]}]] },
  banner: { label:"Wide banner", fields:[["caption","strings","Caption items (one per line)",{wide:true}],["media","media","Image",{wide:true}]] },
  division: { label:"Division (image, text, button and linked items)", fields:[["num","text","Number"],["eyebrow","text","Small line above the title"],["title","text","Title",{wide:true}],["text","area","Short paragraph",{wide:true}],["button","button","Button (e.g. open a pop-up; empty label hides it)"],["flip","toggle","Image on the right"],["split","select","Picture and text widths",{options:OPT.picSplits,hint:"How much of the row the picture takes. On phones the picture and text stack."}],
    ["items","list","Linked items (each opens a page, pop-up or link)",{ title:"title", hideable:true, fields:[["title","text","Title"],["text","area","Brief",{wide:true}],["action","action","On click"],...ITEM_ICON,["hideText","toggle","Hide the brief"],...ITEM_IMAGE], blank:()=>({title:"New item",text:"",action:A()}) }],
    ["media","media","Image",{wide:true}],["timing","timing","Timing",{parts:[["eyebrow",0],["title",.1],["text",.2],["more",.3],["flow",.4],["stagger",.08]],hint:"Seconds from when the section comes into view. \"Flow\" is the linked items, \"Gap between flow items\" the time between them."}]] },
  cta: { label:"Call to action (heading and button)", fields:[["title","text","Heading",{wide:true}],["text","area","Short line under the heading (optional)",{wide:true}],["button","button","Button"],
    ["size","select","Button size",{options:OPT.ctaSizes}],["style","select","Button style",{options:OPT.ctaStyles}],["align","select","Align",{options:OPT.blockAlign}],["in","select","Button entrance",{options:OPT.blockIn}],["loop","select","Button keeps moving",{options:OPT.blockLoop}],["delay","number","Button starts after (seconds)",{min:0,step:.1}]] },
  photo: { label:"Image (one picture: size, shape, filter)", aka:["Photo only","Photo","Image","Picture"], fields:[["media","media","Photo",{wide:true}],["mask","select","Mask shape",{options:OPT.photoMasks}],["maskWord","text","Word for \"Inside a word\" (e.g. DORMA)"],
    ["opacity","range","Opacity (1 = solid, lower = see-through)",{min:0,max:1,step:.05}],["ratio","select","Height",{options:OPT.photoRatios}],["width","select","Size",{options:OPT.photoWidths}],["phoneFull","toggle","Full width on phones (small and medium sizes)"],["align","select","Align",{options:OPT.blockAlign}],
    ["fit","select","Fit",{options:[["cover","Fill the shape (crops the edges)"],["contain","Show the whole photo"]]}],["bg","color","Colour behind the photo (shows through when see-through)",{optional:true,placeholder:"None",globalLabel:"None"}],
    ["blur","range","Blur (px)",{min:0,max:20,step:1}],["gray","toggle","Black and white"],["zoom","toggle","Slow zoom as you scroll"],["parallax","range","Moves with the scroll (0 = off)",{min:0,max:30,step:1}],
    ["overlay","overlay","Colour filter over the photo"],["caption","strings","Caption (optional, one item per line)",{wide:true}],["action","action","On click (optional: open a page, pop-up or link)"]] },
  video: { label:"Video (YouTube)", aka:["YouTube","Video"], fields:[["url","text","YouTube link (paste the address of the video, a Short or its Share link)",{wide:true,placeholder:"https://www.youtube.com/watch?v=…"}],
    ["eyebrow","text","Small line above the title (optional)"],["title","text","Heading (optional)",{wide:true}],["text","area","Short paragraph (optional)",{wide:true}],
    ["width","select","Size",{options:OPT.photoWidths}],["align","select","Align",{options:OPT.blockAlign}],["ratio","select","Shape",{options:OPT.videoRatios}],
    ["cover","media","Cover picture before it plays (optional; empty uses YouTube's own)",{wide:true,allowNone:true}],["playLabel","text","Words on the play button (optional)"],
    ["start","number","Start at (seconds)",{min:0,step:1,optional:true,placeholder:"0"}],["muted","toggle","Start with the sound off"],["loop","toggle","Play again when it ends"],
    ["round","toggle","Rounded corners"],["phoneFull","toggle","Full width on phones (small and medium sizes)"],["caption","strings","Caption under the video (optional, one item per line)",{wide:true}]] },
  services: { label:"Services (groups with their services)", fields:[["eyebrow","text","Small line above the title"],["title","text","Heading",{wide:true}],["text","area","Short paragraph (optional)",{wide:true}],
    ["layout","select","Layout",{options:OPT.servicesLayouts}],["showText","toggle","Show each service's short line"],["shortNames","toggle","Use short names (when a service has one)",{adv:true,hint:"For sections that follow the services tree: each card shows the service's short name (Services and categories → the service → Short name), e.g. SEO, instead of its full name."}],["showIcons","toggle","Show icons"],["showPics","toggle","Show pictures (cards, tiles, tabs; the mosaic and the big list always show them unless this is off)"],
    ["centre","button","Honeycomb: the hexagon in the middle, such as Your project (empty label: each group's name)",{when:o=>o.layout==="honeycomb"}],
    ["folderColours","select","Folders: colours",{options:[["","Blue, yellow, red, green"],["own","Each service's own colour"],["site","The site's colour"]],when:o=>o.layout==="folders"}],
    ["allClosed","toggle","Expandable list: start with every group closed (otherwise the first one is open)",{adv:true}],
    ["source","select","Where the services come from",{options:[["","Typed here (old, not linked to the tree)"],["tree","The services tree (fills itself)"]],hint:"The services tree is under Pages and content → Services and categories. A new service shows by itself and one set to Hidden for now leaves by itself; the Groups below are then not used."}],
    ["category","category","Start from (services tree)",{emptyLabel:"The page's category, else every company",hint:"A company shows its service groups with their services; a service group shows its services."}],
    ["levels","select","Levels to show (services tree)",{options:[["","All levels"],["1","One level (the next one only)"],["2","Two levels"]],aka:["how many levels","depth","levels"],hint:"One level shows only the next step of the tree, e.g. on Home just the companies, or under a company just its service groups. Each card then opens its page, or a pop-up with its pictures, the services under it and a button to its page (see Each service opens)."}],
    ["ownChoice","select","Each service's own choice (Services and categories)",{options:[["","Counts: a service can open its page or a pop-up"],["ignore","Ignore it: every card here follows the setting below"]]}],
    ["linkTo","select","Each service opens (services tree)",{options:[["page","Its page (a pop-up when it has none)"],["popup","A pop-up: its pictures, the services under it and a button to its page"],["here","Right here, below the cards (its pictures, short line and sub-services)"],["none","Nothing"]]}],
    ["picPlace","select","Each card's picture",{options:[["","As the design shows it"],["bg","Behind it (background picture)"],["before","Before it"],["after","After it"],["none","No picture"]],aka:["background picture","card background","picture place","image before","image after"],hint:"Cards, tabs, two columns and the expandable list. A service can choose its own under Pages and content → Services and categories (its row → How it shows in its parent), which wins over this."}],
    ["picShade","number","Darken background pictures (0 = none, 0.9 = almost black)",{min:0,max:.9,step:.05,optional:true,placeholder:"0.55",adv:true}],
    ["ownLooks","toggle","Use each service's own card look (from the services tree)",{adv:true,hint:"Off: every card follows Each card's picture above."}],
    ["herePics","number","Pictures when it opens right here",{min:0,max:12,step:1,optional:true,placeholder:"6",adv:true}],
    ["groups","list","Groups (e.g. Agency, Print & Production)",{ itemName:"group", title:"title", hideable:true, fields:[["title","text","Group name"],["text","area","Short line (optional)",{wide:true}],["icon","icon","Icon (optional)",{wide:true}],["media","media","Picture (optional)",{wide:true,allowNone:true}],
      ["button","button","Group button, e.g. More (empty label hides it)"],
      ["items","list","Services",{ itemName:"service", title:"title", hideable:true, fields:[["title","text","Service name"],["text","area","Short line (optional)",{wide:true}],["hideText","toggle","Hide this short line on its card",{hint:"The words stay saved."}],["action","action","On click"],["icon","icon","Icon (optional)",{wide:true}],["ownIcon","toggle","Keep this icon here (not its service's icon)",{adv:true}],["media","media","Picture (optional, cards)",{wide:true,allowNone:true}],["sub","toggle","Sub-service (shown under the one above)"]],
        blank:()=>({title:"New service",text:"",action:A(),icon:"",media:"",sub:false}) }]],
      blank:()=>({title:"New group",text:"",icon:"",media:"",button:{label:"",action:A()},items:[]}) }]] },
  logo: { label:"Logo (size and animation)", fields:[["version","logoVersion","Logo version"],["size","number","Height in px",{min:12,step:2}],["phone","number","Height on phones in px (empty = same)",{optional:true,min:12,step:2}],
    ["align","select","Align",{options:OPT.blockAlign}],
    ["dx","number","Move sideways in px (minus = left, plus = right)",{optional:true,step:2,placeholder:"0"}],["dy","number","Move up or down in px (minus = up, plus = down)",{optional:true,step:2,placeholder:"0"}],
    ["in","select","Entrance",{options:OPT.blockIn}],["loop","select","Keeps moving",{options:OPT.blockLoop}],["delay","number","Starts after (seconds)",{min:0,step:.1}],["action","action","On click (optional)"]] },
  features: { label:"Feature list (grid of items with icons)", fields:[["num","text","Number"],["eyebrow","text","Small line above the title"],["title","text","Heading",{wide:true}],["text","area","Short paragraph",{wide:true}],["cols","select","Columns",{options:[[2,"2"],[3,"3"],[4,"4"]]}],
    ["items","list","Items",{ title:"title", hideable:true, fields:[["title","text","Title"],["text","area","Text (optional)",{wide:true}],["icon","icon","Icon (optional)",{wide:true}],["hideText","toggle","Hide the text"]], blank:()=>({title:"New item",text:"",icon:""}) }]] },
  quotes: { label:"Testimonials", fields:[["num","text","Number"],["eyebrow","text","Small line above the title"],["items","list","Quotes",{ title:"name", hideable:true, fields:[["quote","area","Quote",{wide:true}],["name","text","Name"],["role","text","Role or company"],["hideSub","toggle","Hide the role or company"]], blank:()=>({quote:"",name:"",role:""}) }]] },
  quote: { label:"Quote request form", fields:[["form","select","Form",{options:[["quote","Quote request (service, quantity, deadline)"],["contact","Contact message (name, email, phone, message)"]]}],["eyebrow","text","Small line above the title"],["title","text","Heading",{wide:true}],["text","area","Short paragraph",{wide:true}],["service","text","Service (filled in on the form)"],["hint","area","Note under the form (optional)",{wide:true}]] },
  contact: { label:"Contact form (messages go to Clients and messages → Messages)", fields:[["eyebrow","text","Small line above the title"],["title","text","Heading",{wide:true}],["text","area","Short paragraph",{wide:true}],["hint","area","Note under the form (optional)",{wide:true}]] },
  catalog: { label:"Catalog (items with filters and quote requests)", fields:[["title","text","Heading",{wide:true}],["text","area","Short paragraph",{wide:true}],["filters","strings","Filter names, one per line (1: item type, 2: package type, 3: price range)",{wide:true}],
    ["items","list","Catalog items",{ itemName:"catalog item", title:"title", hideable:true, fields:[["title","text","Title"],["text","area","Description",{wide:true}],["itemType","text","Item type"],["packageType","text","Package type"],["price","text","Price range"],["media","media","Image",{wide:true}],...ITEM_ICON,...ITEM_HIDE("Hide the type and price line")], blank:()=>({title:"New item",text:"",itemType:"",packageType:"",price:"",media:"m-nebula"}) }]] },
  blog: { label:"Blog posts", fields:[["title","text","Heading",{wide:true}],["category","category","Only this category",{allowAll:true}],["show","select","Show",{options:[["all","News and articles"],["news","News only"],["article","Articles only"]]}],["limit","number","Most posts to show",{hint:"Slider: how many stories it moves through (default 5). News page: empty or 0 shows every post."}],["style","select","Style",{options:NEWS_STYLES,hint:"Slider: one story at a time with an effect, made for the Home page. News page: the featured story with the latest beside it, then a row per category and the earlier posts."}],["filters","toggle","Show category filters as a flow",{hint:"Cards and News page."}],
    ["pick","select","Slider: which stories",{options:[["newest","Newest"],["featuredFirst","Posts marked Featured first, then newest"],["featured","Only posts marked Featured"]],hint:"Mark a post as Featured in Pages and content → News and articles."}],
    ["effect","select","Slider: effect between stories",{options:SLIDER_EFFECTS}],["duration","number","Slider: seconds on each story",{min:2,step:.5,placeholder:"6"}],["autoplay","toggle","Slider: move on by itself",{hint:"Off: visitors use the arrows, the story titles or swipe. It also pauses while the mouse is over it."}],
    ["speed","number","Slider: effect length in seconds",{adv:true,min:.3,max:3,step:.1,placeholder:"1.1"}],["height","select","Slider: height",{adv:true,options:[["s","Short"],["m","Medium"],["l","Tall"]]}],["arrows","toggle","Slider: arrows and pause button",{adv:true}],["thumbs","toggle","Slider: story titles along the bottom",{adv:true}],["excerpt","toggle","Slider: show each story's summary",{adv:true}],["seeAll","toggle","Slider: See all button (goes to the News page)",{adv:true}],
    ["latest","number","News page: stories in the Latest column",{adv:true,min:0,max:8,step:1,placeholder:"4"}],["byCategory","toggle","News page: a row per category",{adv:true,hint:"Off: after the featured story and the Latest column, the other posts show as one list."}],["perCategory","number","News page: stories in each category row",{adv:true,min:1,max:6,step:1,placeholder:"3"}],
    ["related","number","Article pages: related posts at the end",{adv:true,min:0,max:6,step:1,placeholder:"3",hint:"Same category first, then shared tags. Set on the News page's section. 0 hides them."}],["count","toggle","Show the number of posts",{adv:true}]] },
  article: { label:"Text article", fields:[["num","text","Number"],["eyebrow","text","Small line above the title"],["title","text","Heading",{wide:true}],["body","prose","Text",{wide:true}]] },
  /* ---- reusable block types (rendered by blocksite.js) ---- */
  gallery: { label:"Photo grid (filters, click to enlarge)", fields:[["eyebrow","text","Small line above the title"],["title","text","Heading",{wide:true}],["text","area","Short paragraph (optional)",{wide:true}],
    ["source","select","Photos",{options:OPT.gallerySources,hint:"Fills itself: every picture in the categories you tick shows here, newest first, so new uploads appear without editing the grid."}],
    ["categories","categories","Library categories (for \"Fills itself\", none ticked: the section's or page's category)",{hint:"A main category also takes the pictures in its sub-categories."}],["kinds","select","What it shows",{options:[["both","Photos and videos"],["image","Photos only"],["video","Videos only"]]}],["order","select","Order",{options:[["newest","Newest first"],["oldest","Oldest first"],["az","By name (A to Z)"],["shuffle","Mixed (stays the same until you change it)"]]}],
    ["unusedFirst","toggle","Pictures not used elsewhere on the site first",{hint:"With a most-photos number: the grid takes pictures nobody has placed yet, so the same photo doesn't show twice on the site."}],["onlyTag","text","Only pictures with this tag (optional)"],["limit","number","Most photos to show (0 = all)",{min:0,step:1}],
    ["photos","list","Photos I pick",{ itemName:"photo", title:"caption", hideable:true, fields:[["media","media","Photo",{wide:true}],["caption","text","Caption (optional)"],["tag","text","Filter word (optional; empty uses its Library category)"]], blank:()=>({media:"",caption:"",tag:""}) }],
    ["filterBy","select","Filter buttons",{options:OPT.galleryFilters}],["filterMain","toggle","Buttons for the main categories only",{when:s=>s.filterBy==="category"&&s.source==="library",hint:"Fewer buttons: one for each main category, showing everything under it."}],["allLabel","text","Label of the \"show everything\" button"],
    ["layout","select","Layout",{options:OPT.galleryLayouts}],["cols","select","Columns",{options:OPT.cols26}],["phoneCols","select","Columns on phones",{options:OPT.phoneCols}],
    ["ratio","select","Photo shape (even grid)",{options:OPT.photoRatios.filter(r=>r[0]!=="screen")}],["gap","number","Gap between photos in px",{min:0,step:2}],
    ["captions","select","Captions",{options:OPT.galleryCaptions}],["lightbox","toggle","Click a photo to enlarge it (with next and previous)"],["count","toggle","Show how many photos"]] },
  cards: { label:"Cards (picture, heading, text, button)", fields:[["eyebrow","text","Small line above the title"],["title","text","Heading",{wide:true}],["text","area","Short paragraph (optional)",{wide:true}],
    ["cols","select","Columns",{options:[[2,"2"],[3,"3"],[4,"4"]]}],["style","select","Card style",{options:OPT.cardStyles}],["arrange","select","Card layout",{options:OPT.cardArrange}],["ratio","select","Picture shape",{options:OPT.photoRatios.filter(r=>r[0]!=="screen")}],
    ["align","select","Text align",{options:OPT.blockAlign.filter(a=>a[0]!=="end")}],["filters","toggle","Filter buttons from the cards' tags"],
    ["items","list","Cards",{ itemName:"card", title:"title", hideable:true, fields:[["media","media","Picture (optional)",{wide:true,allowNone:true}],["icon","icon","Icon (optional, when there is no picture)",{wide:true}],
      ["kicker","text","Small label above the heading"],["title","text","Heading"],["text","area","Text",{wide:true}],["tag","text","Tag (for the filter buttons)"],["button","button","Button (empty label hides it)"],["whole","toggle","The whole card opens the button's action"]],
      blank:()=>({media:"",icon:"",kicker:"",title:"New card",text:"",tag:"",button:{label:"",action:A()},whole:false}) }]] },
  imageText: { label:"Image and text", fields:[["eyebrow","text","Small line above the title"],["title","text","Heading",{wide:true}],["text","area","Text (wrap words in *stars* to highlight)",{wide:true}],["bullets","strings","Bullet points (one per line, optional)",{wide:true}],
    ["button","button","Button (empty label hides it)"],["button2","button","Second button (optional)"],["media","media","Picture or video",{wide:true}],["side","select","Picture side",{options:OPT.mediaSides}],
    ["split","select","Picture and text widths",{options:OPT.splits,hint:"How much of the row the picture takes. On phones the picture and text stack."}],["ratio","select","Picture shape",{options:OPT.photoRatios.filter(r=>r[0]!=="screen")}],["valign","select","Text sits",{options:[["center","In the middle"],["start","At the top"]]}],
    ["flowId","flow","Flow beside the picture (optional)",{hint:"Shows under the words, on the side the picture leaves free. It is edited once under Step buttons (flows)."}],["flowDisplay","select","How the flow behaves",{options:[["","As set on the flow"],...OPT.flowDisplays],when:o=>!!o.flowId}],["flowOnly","toggle","Only the flow beside the picture (the words stay saved)",{when:o=>!!o.flowId}],
    ["phoneFirst","select","On phones show first",{options:[["media","The picture"],["text","The text"]]}],["caption","strings","Caption under the picture (optional)",{wide:true}]] },
  faq: { label:"Questions and answers (FAQ)", fields:[["eyebrow","text","Small line above the title"],["title","text","Heading",{wide:true}],["text","area","Short paragraph (optional)",{wide:true}],
    ["items","list","Questions",{ itemName:"question", title:"title", hideable:true, fields:[["title","text","Question",{wide:true}],["text","area","Answer",{wide:true}]], blank:()=>({title:"New question?",text:""}) }],
    ["open","select","When the page opens",{options:OPT.faqOpen}],["multi","toggle","Allow several answers open at once"],["cols","select","Columns",{options:[[1,"One column"],[2,"Two columns"]]}],
    ["search","toggle","Search box above the questions"],["schema","toggle","Tell search engines these are questions and answers (rich results)"]] },
  team: { label:"Team (photos, names, roles)", fields:[["eyebrow","text","Small line above the title"],["title","text","Heading",{wide:true}],["text","area","Short paragraph (optional)",{wide:true}],
    ["cols","select","Columns",{options:[[2,"2"],[3,"3"],[4,"4"],[5,"5"]]}],["shape","select","Photo shape",{options:OPT.teamShapes}],
    ["items","list","People",{ itemName:"person", title:"name", hideable:true, fields:[["media","media","Photo",{wide:true}],["name","text","Name"],["role","text","Role"],["text","area","Short line (optional)",{wide:true}],["link","button","Link (optional, e.g. LinkedIn)"]],
      blank:()=>({media:"",name:"New person",role:"",text:"",link:{label:"",action:A()}}) }]] },
  logoWall: { label:"Logo wall (client or partner logos)", fields:[["eyebrow","text","Small line above the title"],["title","text","Heading",{wide:true}],
    ["style","select","Style",{options:OPT.logoWallStyles}],["cols","select","Columns (grid)",{options:OPT.cols26}],["height","number","Logo height in px",{min:16,step:2}],["phone","number","Logo height on phones in px (empty = same)",{optional:true,min:12,step:2}],
    ["align","select","Align",{options:OPT.blockAlign}],["gray","toggle","Grey until the pointer is on it"],
    ["source","select","Logos",{options:OPT.logoSources,hint:"Fills itself: every picture in the category shows here, so a logo you add to the Library category appears without editing this section. Giving an empty logo wall a category does the same."}],
    ["categories","categories","Library categories (for \"fills itself\"; none ticked: the section's or page's category)",{hint:"A main category also takes the logos in its sub-categories. The logo's name in the Library is read out to screen readers."}],
    ["order","select","Order (fills itself)",{options:OPT.libOrders}],["limit","number","Most logos (0 = all)",{min:0,step:1}],
    ["items","list","Logos",{ itemName:"logo", title:"name", hideable:true, fields:[["media","media","Logo picture",{wide:true}],["name","text","Name (for screen readers)"],["action","action","On click (optional)"]], blank:()=>({media:"",name:"",action:A()}) }]] },
  steps: { label:"Steps (how it works)", fields:[["eyebrow","text","Small line above the title"],["title","text","Heading",{wide:true}],["text","area","Short paragraph (optional)",{wide:true}],
    ["style","select","Style",{options:OPT.stepStyles}],["cols","select","Columns",{options:[[2,"2"],[3,"3"],[4,"4"],[5,"5"]]}],
    ["items","list","Steps",{ itemName:"step", title:"title", hideable:true, fields:[["title","text","Title"],["text","area","Text",{wide:true}],["icon","icon","Icon (optional, replaces the number)",{wide:true}]], blank:()=>({title:"New step",text:"",icon:""}) }]] },
  tabs: { label:"Tabs", aka:["Tabs","Tabbed"], fields:[["eyebrow","text","Small line above the title"],["title","text","Heading",{wide:true}],["text","area","Short paragraph (optional)",{wide:true}],
    ["style","select","Tab style",{options:OPT.tabStyles}],["align","select","Align",{options:[["start","Start"],["center","Centre"]]}],["picSide","select","Picture in the panel",{options:OPT.tabPics}],
    ["ratio","select","Picture shape",{options:OPT.photoRatios.filter(r=>r[0]!=="screen")}],["effect","select","Panel change",{options:OPT.tabEffects}],
    ["auto","number","Move to the next tab every … seconds (0 = only when clicked)",{min:0,step:1,hint:"Stops as soon as a visitor picks a tab, and pauses while the pointer is on the section."}],["first","number","Tab open at the start (1 = the first)",{min:1,step:1}],
    ["items","list","Tabs",{ itemName:"tab", title:"title", hideable:true, fields:[["title","text","Tab name"],["kicker","text","Short line under the name (Cards style)"],["icon","icon","Icon (optional)",{wide:true}],
      ["subtitle","text","Heading in the panel (empty uses the tab name)",{wide:true}],["text","area","Text (wrap words in *stars* to highlight)",{wide:true}],["bullets","strings","Bullet points (one per line, optional)",{wide:true}],
      ["media","media","Picture (optional)",{wide:true,allowNone:true}],["button","button","Button (empty label hides it)"]],
      blank:()=>({title:"New tab",kicker:"",icon:"",subtitle:"",text:"",bullets:[],media:"",button:{label:"",action:A()}}) }],
    ["timing","timing","Timing",{parts:[["eyebrow",0],["title",.1],["text",.2],["flow",.15],["media",.3]],hint:"Seconds from when the section comes into view. \"Flow\" is the tabs, \"Image or video\" the panel."}]] },
  beforeAfter: { label:"Before and after slider", aka:["Before and after","Before after","Compare"], fields:[["eyebrow","text","Small line above the title"],["title","text","Heading",{wide:true}],["text","area","Short paragraph (optional)",{wide:true}],
    ["media","media","Before picture",{wide:true}],["image","media","After picture",{wide:true}],["kicker","text","Before label (empty: Before; a dash - hides it)"],["sub","text","After label (empty: After; a dash - hides it)"],
    ["labels","toggle","Show the labels"],["dir","select","Handle moves",{options:OPT.baDirs}],["start","range","Handle starts at (%)",{min:0,max:100,step:1}],["handle","select","Handle",{options:OPT.baHandles}],
    ["hover","toggle","Follows the mouse without dragging (computers)"],["nudge","toggle","Moves a little when first seen, so visitors know they can drag it"],
    ["ratio","select","Shape",{options:OPT.photoRatios.filter(r=>r[0]!=="screen")}],["width","select","Size",{options:OPT.photoWidths}],["align","select","Align",{options:OPT.blockAlign}],
    ["round","toggle","Rounded corners"],["phoneFull","toggle","Full width on phones (small and medium sizes)"],["caption","strings","Caption under it (optional, one item per line)",{wide:true}]] },
  marquee: { label:"Moving strip (logos, words)", aka:["Moving strip","Marquee","Moving logo strip","Ticker"], fields:[["eyebrow","text","Small line above the title (optional)"],["title","text","Heading (optional)",{wide:true}],["text","area","Short paragraph (optional)",{wide:true}],
    ["source","select","What moves",{options:[["pick","Items I add below"],["library","Pictures from Library categories (fills itself)"]]}],
    ["categories","categories","Library categories (for \"fills itself\"; none ticked: the section's or page's category)",{hint:"A main category also takes the pictures in its sub-categories. Giving an empty strip a category fills it too."}],["order","select","Order (fills itself)",{options:OPT.libOrders}],["limit","number","Most pictures (0 = all)",{min:0,step:1}],
    ["items","list","Items",{ itemName:"item", title:"text", hideable:true, fields:[["media","media","Logo or picture (optional)",{wide:true,allowNone:true}],["text","text","Words (or the logo's name for screen readers)"],["icon","icon","Icon (optional, when there is no picture)",{wide:true}],["ownIcon","toggle","Keep this icon here (not its service's icon)",{adv:true}],["action","action","On click (optional)"]],
      blank:()=>({media:"",text:"New item",icon:"",action:A()}) }],
    ["speed","select","Speed",{options:OPT.stripSpeeds}],["dir","select","Moves",{options:OPT.stripDirs}],["rows","select","Rows",{options:[[1,"One row"],[2,"Two rows (the second goes the other way)"]]}],
    ["look","select","Look",{options:OPT.stripLooks}],["sep","select","Between items",{options:OPT.stripSeps}],["height","number","Height of logos and words in px",{min:12,step:2}],["phone","number","Height on phones in px (empty = a bit smaller)",{optional:true,min:10,step:2}],
    ["gap","number","Space between items in px",{min:0,step:4}],["gray","toggle","Logos grey until the pointer is on them"],["fade","toggle","Fade out at both edges"],["pause","toggle","Stops while the pointer is on it"],
    ["scrollBoost","toggle","Speeds up while the page scrolls"],["tilt","range","Slant (degrees, 0 = straight)",{min:-8,max:8,step:1}],["bleed","toggle","Edge to edge of the screen"],
    ["bg","color","Band colour (optional)",{optional:true,placeholder:"None",globalLabel:"None"}],["color","color","Words colour (optional)",{optional:true,placeholder:"Site text",globalLabel:"Site text"}]] },
  bento: { label:"Tile grid (mixed sizes)", aka:["Tile grid","Bento","Mixed tiles","Mosaic tiles"], fields:[["eyebrow","text","Small line above the title"],["title","text","Heading",{wide:true}],["text","area","Short paragraph (optional)",{wide:true}],
    ["cols","select","Columns",{options:[[3,"3"],[4,"4"],[5,"5"],[6,"6"]]}],["phoneCols","select","Columns on phones",{options:OPT.phoneCols}],["rowH","number","Row height in px",{min:80,step:10}],["gap","number","Gap between tiles in px",{min:0,step:2}],
    ["look","select","Text on tiles with a picture",{options:OPT.tileLooks}],["hover","select","When the pointer is on a tile",{options:OPT.tileHovers}],["round","toggle","Rounded corners"],
    ["items","list","Tiles",{ itemName:"tile", title:"title", hideable:true, fields:[["size","select","Size",{options:OPT.tileSizes,hint:"Large tiles take two columns and two rows. Empty spaces fill themselves."}],
      ["media","media","Picture (optional; without one the tile shows its colour)",{wide:true,allowNone:true}],["icon","icon","Icon (optional)",{wide:true}],["ownIcon","toggle","Keep this icon here (not its service's icon)",{adv:true}],["kicker","text","Small label"],["title","text","Heading"],["text","area","Text (optional)",{wide:true}],
      ["action","action","On click (optional)"],["color","color","Tile colour (optional)",{optional:true,placeholder:"Panel",globalLabel:"Panel"}],["fg","color","Text colour (optional)",{optional:true,placeholder:"Automatic",globalLabel:"Automatic"}]],
      blank:()=>({size:"",media:"",icon:"",kicker:"",title:"New tile",text:"",action:A(),color:"",fg:""}) }],
    ["timing","timing","Timing",{parts:[["eyebrow",0],["title",.1],["text",.2],["flow",.15]],hint:"Seconds from when the section comes into view. \"Flow\" is the tiles."}]] },
  /* 3D slider (Swiper), Lottie animation, 3D hero (OGL): slider3d.js, lottiesite.js, hero3d.js; rules in motionlibs.js */
  slider3d: { label:"3D slider (coverflow, cards, cube)", aka:["3D slider","Swiper","Coverflow","Cards slider","Cube slider","Work slider"], fields:[["eyebrow","text","Small line above the title"],["title","text","Heading",{wide:true}],["text","area","Short paragraph (optional)",{wide:true}],
    ["effect","select","Effect",{options:S3_EFFECTS,hint:"Coverflow and Slide show several pictures at once; the others show one at a time."}],
    ["source","select","Slides",{options:SLIDER_SOURCES}],["categories","categories","Library categories (for \"fills itself\"; none ticked: every picture)"],["limit","number","Most slides (0 = 8 news posts or 12 pictures)",{min:0,step:1}],
    ["items","list","Slides (for \"Slides I add below\")",{ itemName:"slide", title:"title", hideable:true, fields:[["media","media","Picture",{wide:true}],["title","text","Title (optional)"],["text","text","Short line (optional)"],["action","action","On click (optional; empty enlarges the picture)"]],
      blank:()=>({media:"",title:"",text:"",action:A()}) }],
    ["ratio","select","Picture shape",{options:OPT.photoRatios.filter(r=>r[0]!=="screen")}],["perView","number","Pictures side by side on computers (Slide effect)",{min:1,max:5,step:1}],
    ["auto","number","Next slide every … seconds (0 = only when moved)",{min:0,step:1,hint:"Stops when a visitor moves it, and pauses while the pointer is on it."}],["loop","toggle","Start again after the last slide"],
    ["arrows","toggle","Arrows"],["dots","toggle","Dots under it"],["captions","toggle","Titles on the pictures"],["enlarge","toggle","Click a picture to enlarge it (full-screen viewer)"],["round","toggle","Rounded corners"],
    ["height","number","Fixed picture height in px (0 = follow the shape)",{min:0,step:10,adv:true}]] },
  lottie: { label:"Animation (Lottie)", aka:["Lottie","Animation","Animated illustration","Animated icon","LottieFiles"], fields:[["eyebrow","text","Small line above the title (optional)"],["title","text","Heading (optional)",{wide:true}],["text","area","Short paragraph (optional)",{wide:true}],
    ["media","media","Animation from the Library (upload the \"Lottie JSON\" file from LottieFiles)",{wide:true,kinds:["lottie"],noun:"animations",noAuto:true}],["url","text","…or a link to a Lottie .json file (https)",{wide:true,adv:true}],
    ["play","select","How it plays",{options:LOTTIE_PLAY}],["speed","range","Speed",{min:.25,max:3,step:.05}],["size","number","Size in px",{min:40,step:10}],["phone","number","Size on phones in px (empty = same)",{optional:true,min:40,step:10}],
    ["side","select","Words",{options:[["none","Under the animation"],["end","Beside it, animation at the end"],["start","Beside it, animation at the start"]]}],["align","select","Align",{options:OPT.blockAlign}],["button","button","Button (empty label hides it)"]] },
  /* 3D object on scroll (turn3dsite.js, turn3dgl.js, turn3dframes.js; rules in turn3d.js) */
  turn3d: { label:"3D object on scroll", aka:["3D object","Rotating object","Turning product","Product 360","360 view","Turntable","Helmet","GLB model","Scroll story"], fields:[["eyebrow","text","Small line above the first title (optional)"],
    ["kind","select","The object",{options:T3_KINDS,preview:false,hint:"The ready shapes carry your own artwork. Turntable video: film the product turning once, all the way round, in 5 to 15 seconds, on a plain background with the phone standing still."}],
    ["art","media","Artwork on the front (box, bag, can, mug, book, poster)",{when:T3_NEEDS.art,wide:true,allowNone:true,noAuto:true,kinds:["image","scene"],noun:"pictures"}],["art2","media","Artwork on the back (box, bag, book, poster; empty: the front again on a box or bag, plain on a book or poster)",{when:T3_NEEDS.back,wide:true,allowNone:true,noAuto:true,kinds:["image"],noun:"pictures",adv:true}],
    ["color","color","Colour of the object",{when:T3_NEEDS.shape}],
    ["video","media","Turntable video (for \"My turntable video\")",{when:T3_NEEDS.video,wide:true,allowNone:true,noAuto:true,kinds:["video"],noun:"videos"}],["model","media","3D model (for \"My 3D model\": a .glb file, up to 25 MB; under 5 MB opens fastest)",{when:T3_NEEDS.model,wide:true,allowNone:true,noAuto:true,kinds:["model"],noun:"3D models"}],
    ["skins","modelArt","Artwork on the model (in this section only)",{when:T3_NEEDS.model,wide:true,from:"model"}],["stands","select","How the model stands",{when:T3_NEEDS.model,options:T3_STANDS,preview:false}],["credit","text","Credit line under the section (optional)",{wide:true,when:T3_NEEDS.model,hint:"Free models often ask you to name their maker. On Sketchfab, copy the credit from the model's download window."}],["stops","list","Stops (what visitors read while it turns)",{ itemName:"stop", title:"title", hideable:true, fields:[["title","text","Title",{wide:true}],["text","area","Text",{wide:true}],["side","select","Words",{options:T3_SIDES,preview:false,hint:"The object stands on the other side. On phones the object is above and the words below."}],
      ["face","select","The object here",{options:T3_FACES,preview:false}],["zoom","range","Size here",{min:.5,max:1.8,step:.05}],["button","button","Button (empty label hides it)"],["model","media","Another 3D model from this stop on (optional, for \"My 3D model\")",{wide:true,allowNone:true,noAuto:true,kinds:["model"],noun:"3D models"}],["skins","modelArt","Artwork on that model (here only)",{when:o=>!!o.model,wide:true,from:"model"}]], blank:()=>stopBlank("New stop","") }],
    ["turns","range","Full turns from the first stop to the last",{min:0,max:5,step:.25}],["size","range","Size of the object",{min:.4,max:1.8,step:.05}],["sizePhone","range","Size on phones",{min:.4,max:1.8,step:.05,same:"size"}],["start","range","Angle at the start (degrees)",{min:-180,max:180,step:5}],["tilt","range","Seen from above (degrees)",{min:-30,max:45,step:1}],
    ["phones","toggle","Moves on phones too (off: the still picture)"],["shine","range","Shine",{min:0,max:1,step:.05,adv:true}],["shadow","toggle","Shadow under it",{adv:true}],["pointer","toggle","Leans towards the mouse",{adv:true}],
    ["frames","number","Turntable video: pictures taken from it (more = smoother, slower to load)",{when:T3_NEEDS.video,min:12,max:90,step:6,adv:true}],["soft","toggle","Turntable video: fade its edges into the page",{when:T3_NEEDS.video,adv:true}],
    ["still","media","Still picture (for visitors who ask for less motion, and while it loads; empty: the artwork)",{wide:true,allowNone:true,noAuto:true,kinds:["image"],noun:"pictures",adv:true}]] },
  /* Free layout: boxes placed anywhere on a grid, per screen size (freelayout.js, freelayoutsite.js, freelayoutpanel.js) */
  brief: { label:"Project brief form (step by step, to the Inbox)", aka:["Brief","Project brief","Guided form","Brief form","Questionnaire","Enquiry form"], fields:[["eyebrow","text","Small line above the title"],["title","text","Heading",{wide:true}],["text","area","Short paragraph",{wide:true}],
    ["services","categories","Services visitors can pick (none ticked = every service group)",{services:true,hint:"From Pages and content → Services and categories. With one service only, the first step is skipped."}],
    ["pickOne","toggle","Visitors pick one service only"],["pickText","text","Question over the services (empty = \u201cWhich services do you need?\u201d)",{wide:true,adv:true}],
    ["questions","list","Questions",{ itemName:"question", title:"q", hideable:true, fields:[["q","text","Question",{wide:true}],["kind","select","Answer",{options:[["text","Short answer"],["long","Longer answer"],["choice","Pick one"],["many","Pick several"],["number","Number"],["date","Date"]]}],["options","strings","Choices, one per line (for Pick one / Pick several)",{wide:true}],["required","toggle","Must be answered"],["for","category","Only when this service is picked",{emptyLabel:"Every brief",services:true}],["help","text","Small help under the question",{wide:true}]], blank:()=>({q:"New question",kind:"text",options:[],required:false,for:"",help:""}) }],
    ["askQty","toggle","Ask the quantity"],["askDeadline","toggle","Ask when they need it"],["askPlace","toggle","Ask where it is for (city or venue)"],["askBudget","toggle","Ask the budget"],["budgets","strings","Budget choices, one per line (your own ranges; the question only shows when there are some)",{wide:true}],
    ["thanks","area","Thank-you message after sending (empty = the standard one)",{wide:true}],["hint","area","Note on the last step (optional)",{wide:true}]] },
  checklist: { label:"Checklist to an enquiry (tick services, then send)", aka:["Checklist","Exhibition checklist","Tick list","Pick services","Shopping list","To do list","Puzzle","Project puzzle"], fields:[["eyebrow","text","Small line above the title"],["title","text","Heading",{wide:true}],["text","area","Short paragraph (optional)",{wide:true}],
    ["look","select","Drawn as",{options:[["","A list to tick, with a photo"],["puzzle","Puzzle pieces that snap together"]]}],
    ["pieceColours","select","Colours of the pieces",{options:[["","Blue, yellow, pink, purple, green, orange"],["own","Each service's own colour"],["site","The site's colour"]],when:o=>o.look==="puzzle"}],["pickLabel","text","Line above the loose pieces (empty: Tap a piece to add it)",{adv:true,when:o=>o.look==="puzzle"}],
    ["media","media","Photo beside the list",{wide:true,allowNone:true,when:o=>o.look!=="puzzle"}],["side","select","Photo stands",{options:[["","At the start of the line (left in English)"],["end","At the end of the line"]],when:o=>o.look!=="puzzle"}],
    ["services","categories","Services to tick (none = those under the page's service, else every group)",{services:true,hint:"From Pages and content → Services and categories. Hidden services stay out by themselves."}],["auto","toggle","Fill with services by itself when none is ticked above"],
    ["items","list","Other rows (things that are not a service)",{itemName:"row",title:"title",hideable:true,fields:[["title","text","Name",{wide:true}],["text","text","A line about it (optional)",{wide:true}],["icon","icon","Icon (optional)",{wide:true}],["on","toggle","Ticked from the start"]],blank:()=>({title:"New row",text:"",icon:"",on:false})}],
    ["showText","toggle","Show each row's short line"],["showIcons","toggle","Show icons"],["askNote","toggle","Visitors can add a note"],
    ["briefHere","toggle","Fill in the project brief form when this page has one"],["action","action","Otherwise, Send opens (WhatsApp and email get the list written in)",{wide:true}],["reviewLabel","text","First button (empty = Review your choices)",{adv:true}],["sendLabel","text","Send button (empty = by itself)",{adv:true}]] },
  planner: { label:"What are you planning? (occasions → services → brief)", aka:["What are you planning","Planner","Occasions","Ideas by occasion","Needs"], fields:[["eyebrow","text","Small line above the title"],["title","text","Heading",{wide:true}],["text","area","Short paragraph",{wide:true}],
    ["items","list","Occasions",{ itemName:"occasion", title:"title", hideable:true, fields:[["title","text","Occasion (e.g. An exhibition)"],["text","area","A line about it",{wide:true}],["services","categories","Services for it",{services:true}],["media","media","Picture (optional)",{wide:true}],["icon","icon","Icon (when there is no picture)"],["button","text","Button text (empty = \u201cStart a brief with these\u201d)"]], blank:()=>({title:"New occasion",text:"",services:[],media:"",icon:"",button:""}) }],
    ["briefButton","toggle","Show \u201cStart a brief\u201d (opens the project brief form with these services picked)"],["briefPage","page","Page with the project brief form (empty = this page, else the first page that has one)"],["briefLabel","text","Button text for every occasion",{adv:true}]] },
  printForms: { label:"Print order forms (in 3D or tick boxes, instant price)", aka:["Print order forms (tick boxes per product, instant price)","3D booklet","Choose in 3D","Print configurator","Print order forms","Print order form","Print form","Order printing","Instant quote","Business cards","Brochures"], fields:[["eyebrow","text","Small line above the title"],["title","text","Heading",{wide:true}],["text","area","Short paragraph",{wide:true,hint:"The products, their choices and their prices are in Pages and content → Print order forms."}],
    ["look","select","How visitors choose",{options:[["","Tick boxes"],["3d","In 3D: the print changes as they choose"]],preview:false}],["product","printProduct","Shows"],["several","toggle","Visitors can add several products to one request"],["share","toggle","Visitors can save or share their choices as a link"],["advise","toggle","Offer \u201cNot sure, advise me\u201d on every question"],["showPics","toggle","Show product pictures"],
    ["askDesign","toggle","Ask if the design is ready"],["askDate","toggle","Ask when they need it"],["askNotes","toggle","Ask for anything else to know"],
    ["tryLogo","toggle","Visitors can put their logo on it",{when:(x)=>x.look==="3d"}],["inks","toggle","Visitors can try other colours",{when:(x)=>x.look==="3d"}],["scale","toggle","Show a pen or a person beside it for size",{when:(x)=>x.look==="3d"}],
    ["tryTitle","text","Words over the logo button (empty = \u201cSee your logo on it\u201d)",{wide:true,adv:true,when:(x)=>x.look==="3d"}],["pickText","text","Question over the products (empty = \u201cWhat would you like to print?\u201d)",{wide:true,adv:true}],["thanks","area","Thank-you message after sending (empty = the standard one)",{wide:true,adv:true}],["hint","area","Note above the send button (optional)",{wide:true,adv:true}]] },
  finder: { label:"Solution finder (By need · By service)", aka:["Solution finder","Finder","By need","By service","What can we help you with","Client needs","Solutions"], fields:[["eyebrow","text","Small line above the title"],["title","text","Heading",{wide:true}],["text","area","Short paragraph",{wide:true,hint:"The needs come from Pages and content → Solution finder, and the services from Services and categories."}],
    ["show","select","Shows",{options:[["both","Needs and services, in two tabs"],["needs","Needs only"],["services","Services only"]]}],["first","select","Tab that is open first",{options:[["needs","By need"],["services","By service"]]}],
    ["limit","number","Cards before \u201cShow all\u201d (phones start with 4)",{min:2,max:24,step:1,placeholder:"8"}],["morePage","page","\u201cShow all\u201d opens this page (empty = the rest shows right here)"],
    ["showPics","toggle","Show pictures (off = icons)"],["showText","toggle","Show the short line on each card"],["showItems","toggle","Show the services on each card"],["showQuote","toggle","Show \u201cRequest a quote\u201d on each card"],
    ["needLabel","text","Name of the first tab (empty = \u201cBy need\u201d)",{adv:true}],["serviceLabel","text","Name of the second tab (empty = \u201cBy service\u201d)",{adv:true}],["moreLabel","text","Words on \u201cShow all\u201d",{adv:true}]] },
  /* the site styles (stylekit.js, styletypes.js) */
  ...STYLE_TYPES,
  /* sections with 3D models (modelsections.js, modelsite.js) */
  ...MODEL_TYPES,
  /* On the table look (tablemodel.js, tablesite.js): friendly, hands-on parts on solid colours */
  tableAsk: { label:"I need help with… (visitors pick a need)", aka:["I want to","I need help with","Need picker","Needs hero","On the table"], fields:[["eyebrow","text","Small line above the title (optional)"],["lead","text","Start of the title (empty = “I need help with”; the need follows it)",{wide:true,hint:"The needs, their words, services and pictures come from Pages and content → Solution finder."}],
    ["only","needs","Which needs"],["limit","number","How many needs at most",{min:1,max:12,step:1,placeholder:"8"}],["photos","number","Photos beside the words (0 to 3)",{min:0,max:3,step:1}],["tone","select","Colour of this part",{options:TONES,preview:false,hint:"The four colours come from your site. Change them in Pages → a page → Page theme, under On the table."}],
    ["showSee","toggle","Show the link that opens the need"],["quoteLabel","text","Words on the main button (empty = the quote button's own)"],["seeLabel","text","Words on the link (empty = “See how we help”)"],["follow","toggle","Photos lean after the pointer (computers)",{adv:true}]] },
  tableDoors: { label:"Two doors (each side of your company with its services)", aka:["Two doors","Doors","Agency and production","Split services","On the table"], fields:[["eyebrow","text","Small line above the title (optional)"],["title","text","Heading over the doors (optional)",{wide:true}],["text","area","Short paragraph (optional)",{wide:true}],
    ["items","list","Doors (none = one for each company in Services and categories)",{ itemName:"door", title:"title", hideable:true, fields:[["title","text","Title (empty = the company's or group's name)",{wide:true}],["text","text","A short line (optional)",{wide:true}],["category","category","Shows the services of",{services:true,emptyLabel:"Choose a company or group"}],["tone","select","Colour",{options:TONES.filter(t=>t[0]!=="none"),preview:false}]], blank:()=>({title:"",text:"",category:"",tone:""}) }],
    ["showPics","toggle","Show a small photo on each service"]] },
  tableDesk: { label:"Photos on the table (visitors move and tidy them)", aka:["Photos on the table","Drag photos","Scattered photos","Work table","On the table"], fields:[["eyebrow","text","Small line above the title (optional)"],["title","text","Heading",{wide:true}],["text","area","Short paragraph (optional)",{wide:true}],
    ["source","select","Photos",{options:[["library","From Library categories (fills itself)"],["pick","Photos I add below"]]}],["categories","categories","Library categories (none ticked = every picture)"],["onlyTag","text","Only pictures with this label (optional)"],["limit","number","How many photos",{min:2,max:16,step:1}],
    ["photos","list","Photos (for “Photos I add below”)",{ itemName:"photo", title:"caption", hideable:true, fields:[["media","media","Picture",{wide:true}],["caption","text","Name under it (optional)"]], blank:()=>({media:"",caption:""}) }],
    ["names","toggle","Show the name under each photo (its description or name in the Library)"],["start","select","They start",{options:[["mess","Scattered"],["tidy","Tidy"]],preview:false}],["showTidy","toggle","Show the Tidy up button"],["tidyLabel","text","Words on it when scattered (empty = “Tidy up”)",{adv:true}],["messLabel","text","Words on it when tidy (empty = “Mess it up”)",{adv:true}],["tone","select","Colour of this part",{options:TONES,preview:false,hint:"The four colours come from your site. Change them in Pages → a page → Page theme, under On the table."}]] },
  tableTalk: { label:"Conversation (questions and answers as chat)", aka:["Conversation","Chat","About as a chat","Dialogue","On the table"], fields:[["eyebrow","text","Small line above the title (optional)"],["title","text","Heading",{wide:true}],["text","area","Short paragraph (optional)",{wide:true}],
    ["items","list","Lines",{ itemName:"line", title:"title", hideable:true, fields:[["title","text","Question (their bubble)",{wide:true}],["text","area","Answer (your bubble)",{wide:true}],["media","media","Picture in the answer (optional)",{wide:true,allowNone:true}],["button","button","Button in the answer (empty label hides it)"]], blank:()=>({title:"New question",text:"",media:"",button:{label:"",action:A()}}) }],["tone","select","Colour of this part",{options:TONES,preview:false,hint:"The four colours come from your site. Change them in Pages → a page → Page theme, under On the table."}]] },
  tableStack: { label:"Piled cards (big cards that stack while scrolling)", aka:["Piled cards","Stacked cards","Sticky cards","Card pile","On the table"], fields:[["eyebrow","text","Small line above the title (optional)"],["title","text","Heading",{wide:true}],["text","area","Short paragraph (optional)",{wide:true}],
    ["source","select","Cards",{options:[["pick","Cards I add below"],["tree","The services under a category (fills itself)"]]}],["category","category","Services under (for “fills itself”; empty = the page's category)",{services:true,emptyLabel:"The page's category"}],["limit","number","Most cards (fills itself)",{min:1,max:12,step:1}],
    ["items","list","Cards",{ itemName:"card", title:"title", hideable:true, fields:[["title","text","Title",{wide:true}],["text","area","Text",{wide:true}],["media","media","Picture",{wide:true}],["label","text","Button text (empty = the section's)"],["action","action","The button opens (nothing = no button)"],["tone","select","Colour",{options:TONES.filter(t=>t[0]!=="none"),preview:false}]], blank:()=>({title:"New card",text:"",media:"",label:"",action:A(),tone:""}) }],
    ["moreLabel","text","Button text for every card (empty = “See more”)"],["pile","toggle","Pile up while scrolling (off = one under the other)"],["tone","select","Colour of this part",{options:TONES,preview:false,hint:"The four colours come from your site. Change them in Pages → a page → Page theme, under On the table."}]] },
  tableHero: { label:"Words beside a soft shape", aka:["Blob hero","Soft shape","Round picture hero","Service intro","On the table"], fields:[["eyebrow","text","Small line above the title (optional)"],["title","text","Title",{wide:true}],["text","area","Short paragraph",{wide:true}],["media","media","Picture",{wide:true}],["shape","select","Picture shape",{options:HERO_SHAPES,preview:false}],["flip","toggle","Picture first (computers)"],
    ["button","button","Button (empty label hides it)"],["button2","button","Second link (empty label hides it)"],["tone","select","Colour of this part",{options:TONES,preview:false,hint:"The four colours come from your site. Change them in Pages → a page → Page theme, under On the table."}]] },
  tableContact: { label:"Chat contact (WhatsApp, call, form as bubbles)", aka:["Chat contact","Contact bubbles","Contact chat","Ways to reach us","On the table"], fields:[["eyebrow","text","Small line above the title (optional)"],["title","text","Heading",{wide:true}],["text","area","Short paragraph (optional)",{wide:true}],
    ["showWhatsapp","toggle","WhatsApp"],["showCall","toggle","Call"],["showEmail","toggle","Email"],["showForm","toggle","A short form right here"],["formOpen","toggle","The form starts open"],["form","select","Form",{options:[["contact","Contact message"],["quote","Quote request (service, quantity, deadline)"]],preview:false}],["hint","area","Note under the form (optional)",{wide:true}],
    ["waLabel","text","Words for WhatsApp (empty = “WhatsApp us”)",{adv:true}],["callLabel","text","Words for Call (empty = “Call us”)",{adv:true}],["emailLabel","text","Words for Email (empty = “Email us”)",{adv:true}],["formLabel","text","Words for the form (empty = “Write to us here”)",{adv:true}],["tone","select","Colour of this part",{options:TONES,preview:false,hint:"The four colours come from your site. Change them in Pages → a page → Page theme, under On the table."}]] },
  tableTry: { label:"Your name on it (visitors type, the picture shows it)", aka:["Your name on it","Try your name","Name on it","Personalise","Engraving preview","On the table"], fields:[["eyebrow","text","Small line above the title (optional)"],["title","text","Heading",{wide:true}],["text","area","Short paragraph (optional)",{wide:true}],["media","media","Picture to write on",{wide:true}],
    ["place","select","Where the name sits",{options:[["bottom","Near the bottom"],["middle","In the middle"],["top","Near the top"]],preview:false}],["plate","text","Words shown before anyone types (empty = “Your name”)"],["ask","text","Line over the box (empty = “Type a name to see it here”)"],["max","number","Longest name (letters)",{min:4,max:40,step:1,adv:true}],["button","button","Button (empty label hides it)"],["tone","select","Colour of this part",{options:TONES,preview:false,hint:"The four colours come from your site. Change them in Pages → a page → Page theme, under On the table."}]] },
  tablePick: { label:"Pick one (the picture follows the choice)", aka:["Pick one","Options with pictures","Choices","Variants","On the table"], fields:[["eyebrow","text","Small line above the title (optional)"],["title","text","Heading",{wide:true}],["text","area","Short paragraph (optional)",{wide:true}],
    ["items","list","Choices",{ itemName:"choice", title:"title", hideable:true, fields:[["title","text","Name"],["text","area","A line about it",{wide:true}],["media","media","Picture",{wide:true}],["label","text","Link text (empty = “See more”)"],["action","action","The link opens (nothing = no link)"]], blank:()=>({title:"New choice",text:"",media:"",label:"",action:A()}) }],["tone","select","Colour of this part",{options:TONES,preview:false,hint:"The four colours come from your site. Change them in Pages → a page → Page theme, under On the table."}]] },
  tableLine: { label:"Photo steps (one after the other)", aka:["Photo steps","How it is made","Process photos","On the table"], fields:[["eyebrow","text","Small line above the title (optional)"],["title","text","Heading",{wide:true}],["text","area","Short paragraph (optional)",{wide:true}],
    ["items","list","Steps",{ itemName:"step", title:"title", hideable:true, fields:[["title","text","Step"],["text","area","A line about it",{wide:true}],["media","media","Picture",{wide:true,allowNone:true}]], blank:()=>({title:"New step",text:"",media:""}) }],["tone","select","Colour of this part",{options:TONES,preview:false,hint:"The four colours come from your site. Change them in Pages → a page → Page theme, under On the table."}]] },
  branches: { label:"Branches (address, phone, hours and map)", aka:["Branches","Locations","Our locations","Offices","Address","Map","Google map","Find us","Where we are","فروعنا","العنوان","الخريطة"], fields:[["eyebrow","text","Small line above the title"],["title","text","Heading",{wide:true}],["text","area","Short paragraph",{wide:true}],
    ["only","branches","Which branches"],["layout","select","Design",{options:BRANCH_LAYOUTS,preview:false}],
    ["showMap","toggle","Show the map"],["mapHeight","select","Map height",{options:MAP_HEIGHTS,preview:false}],["mapLook","select","Map colours",{options:MAP_LOOKS,preview:false}],["mapLoad","select","The map loads",{options:MAP_LOADS,preview:false,adv:true,hint:"The map comes from Google, so Google sees the visit once it loads."}],
    ["showPics","toggle","Show the photo"],["showHours","toggle","Show the working hours"],["showDirections","toggle","Directions button"],["showCall","toggle","Call button"],["showWhatsapp","toggle","WhatsApp button (for branches with a WhatsApp number)"],
    ["directionsText","text","Words on the Directions button (empty = \u201cDirections\u201d)",{adv:true}]] },
  related: { label:"You may also like (related services, pages, news, products)", aka:["Related","Related items","You may also like","See also","More like this","Related services"], fields:[["eyebrow","text","Small line above the title"],["title","text","Heading",{wide:true}],["text","area","Short paragraph (optional)",{wide:true}],
    ["from","category","Related to this category (empty = the page's own category)",{emptyLabel:"The page's category"}],
    ["showServices","toggle","Show services (that have their own page)"],["showPages","toggle","Show pages"],["showNews","toggle","Show news posts"],["showProducts","toggle","Show products"],
    ["limit","number","How many at most",{min:1,max:24,step:1,placeholder:"6"}],
    ["items","list","Hand picks (shown first)",{ itemName:"pick", title:"title", hideable:true, fields:[["title","text","Title"],["text","area","A line about it",{wide:true}],["media","media","Picture",{wide:true}],["icon","icon","Icon (when there is no picture)"],["action","action","On click"]], blank:()=>({title:"New pick",text:"",media:"",icon:"",action:{type:"none",target:""}}) }],
    ["wideCard","toggle","One wide card per row (icon or picture beside the words)",{adv:true}],["showText","toggle","Show the short line under each title",{adv:true}],["kindLabels","toggle","Show what each card is (Service, Page, News, Product)",{adv:true}]] },
  hotspots: { label:"Photo with points to tap", aka:["Hotspots","Image hotspots","Points on a photo","Pins","Interactive photo","Explore the photo"], fields:[["eyebrow","text","Small line above the title"],["title","text","Heading",{wide:true}],["text","area","Short paragraph (optional)",{wide:true}],
    ["media","media","Photo",{wide:true}],["places","photoPlaces","Where the points stand",{wide:true,from:"media",list:"points"}],
    ["points","list","Points",{itemName:"point",title:"title",hideable:true,fields:[["title","text","Name",{wide:true}],["text","area","What it says",{wide:true}],["button","button","Button (empty label hides it)"]],blank:()=>({title:"New point",text:"",at:null,on:"",button:{label:"",action:{type:"none",target:""}}})}],
    ["layout","select","Where the words show",{options:HOT_LAYOUTS}],["pins","select","Points look like",{options:PIN_LOOKS}],["pinColor","color","Colour of the open point",{optional:true}],["closer","range","How close the photo comes to a point (1 = it stays still)",{min:1,max:2.5,step:.1}],
    ["openFirst","toggle","The first point is open from the start"],["ratio","select","Shape",{options:OPT.photoRatios.filter(r=>r[0]!=="screen")}],["round","toggle","Rounded corners"]] },
  magnifier: { label:"Magnifying glass over a photo", aka:["Magnifier","Magnifying glass","Zoom lens","Loupe","Look closer","Detail"], fields:[["eyebrow","text","Small line above the title"],["title","text","Heading",{wide:true}],["text","area","Short paragraph (optional)",{wide:true}],
    ["items","list","Photos (large and sharp: at least 2000 pixels wide shows the detail best)",{itemName:"photo",title:"title",hideable:true,fields:[["media","media","Photo",{wide:true}],["title","text","Name",{wide:true}],["tag","text","Small label, such as Foil and emboss (optional)"],["text","area","A line about it (optional)",{wide:true}],["button","button","Button (empty label hides it)"]],blank:()=>({media:"",title:"",tag:"",text:"",at:null,button:{label:"",action:{type:"none",target:""}}})}],
    ["places","photoPlaces","Where the magnifying glass stands at first",{wide:true,own:true,list:"items"}],["zoom","range","How much it enlarges (a small photo takes less by itself)",{min:1.5,max:6,step:.5}],["lens","select","Size of the glass",{options:LENS_SIZES}],
    ["handle","toggle","Show the handle"],["slider","toggle","Visitors can change the zoom"],["ratio","select","Shape",{options:OPT.photoRatios.filter(r=>r[0]!=="screen")}],["round","toggle","Rounded corners"]] },
  scratch: SCRATCH_TYPE, // scratch.js
  ...OPENING_TYPES, // the four website openings (openings.js)
  specs: { label:"Specifications (label and value rows)", aka:["Specs","Specifications","Technical specifications","Technical details","Capabilities","Data sheet","Spec sheet","Facts and figures"], fields:[["eyebrow","text","Small line above the title"],["title","text","Heading",{wide:true}],["text","area","Short paragraph (optional)",{wide:true}],
    ["items","list","Rows",{ itemName:"row", title:"label", hideable:true, fields:[["label","text","Label (e.g. Maximum sheet size)"],["value","text","Value (e.g. 70 \u00d7 100 cm). A row with no value is left out of the site."],["note","text","Small note under the value (optional)",{wide:true}]], blank:()=>({label:"",value:"",note:""}) }],
    ["mode","select","Look",{options:[["rows","Rows: the label on one side, the value on the other"],["cards","Cards: the value big, its label under it"]]}],["columns","select","Columns on computers (rows)",{options:[["1","One column"],["2","Two columns"]]}]] },
  bundles: { label:"Sets and bundles (a curated set with what is in it)", aka:["Sets","Bundles","Kits","Packs","Gift sets","Welcome kits","Collections","Hampers"], fields:[["eyebrow","text","Small line above the title"],["title","text","Heading",{wide:true}],["text","area","Short paragraph (optional)",{wide:true}],
    ["items","list","Sets",{ itemName:"set", title:"title", hideable:true, fields:[["title","text","Name of the set"],["text","area","A few words about it",{wide:true}],["media","media","Picture",{wide:true}],["includes","strings","What is in it, one per line",{wide:true}],
      ["priceText","text","Price line, in your own words (optional, e.g. Price on request; empty = none shown)"],["key","text","Reference sent with the enquiry (empty = made from the name)",{adv:true}],["services","categories","Services it relates to",{services:true}],
      ["action","action","Button: on click (e.g. open the brief form page)"],["buttonText","text","Button text (empty = the section\u2019s)"]],
      blank:()=>({title:"",text:"",media:"",includes:[],priceText:"",key:"",services:[],action:{type:"none",target:""},buttonText:""}) }],
    ["includedLabel","text","Small heading over what is in each set (empty = none)"],["columns","select","Sets across on computers",{options:[["3","Three"],["2","Two"]]}],["mediaRatio","select","Pictures",{options:[["portrait","Tall"],["square","Square"]]}],
    ["buttonText","text","Button for every set (empty = \u201cAsk about this\u201d)"],["action","action","That button opens (a WhatsApp message or a brief form gets the set's name and reference written in; empty = no button)"],
    ["briefHere","toggle","That button fills the brief form on this page, when the page has one"],["itemWord","text","What one is called in the message (e.g. Gift set; empty = \u201cSet\u201d)",{adv:true}]] },
  siteSearch: { label:"Search box (articles, services, pages)", aka:["Search","Site search","Search the site","Find","Search box","Knowledge search","\u0628\u062d\u062b"], fields:[["eyebrow","text","Small line above the title"],["title","text","Heading",{wide:true}],["text","area","Short paragraph (optional)",{wide:true}],
    ["placeholder","text","Words inside the search box (empty = \u201cSearch\u201d)"],["noneText","text","When nothing is found (empty = a built-in sentence)",{wide:true}],
    ["showNews","toggle","Search articles and news"],["showServices","toggle","Search services (the ones that have a page)"],["showPages","toggle","Search the pages in the menu"],["showProducts","toggle","Search shop products"],
    ["hiddenPages","toggle","Also search pages that are not in the menu (never the home page)",{adv:true}],["startWith","select","Before anyone types",{options:[["latest","Show the latest articles"],["none","Show nothing"]]}],
    ["limit","range","Most results shown",{min:3,max:24,step:1}],["allLabel","text","Chip that shows every kind (empty = \u201cAll\u201d)",{adv:true}]] },
  materials: { label:"Materials and finishes explorer", aka:["Materials","Finishes","Materials explorer","Substrates","Papers","Media types","Swatches"], fields:[["eyebrow","text","Small line above the title"],["title","text","Heading",{wide:true}],["text","area","Short paragraph",{wide:true}],
    ["items","list","Materials",{ itemName:"material", title:"title", hideable:true, fields:[["title","text","Material (or finish)"],["text","area","About it, in your own words",{wide:true}],["media","media","Picture or swatch",{wide:true}],["paper","select","Drawn sheet (the one that turns in 3D; on a flat card it shows when there is no picture)",{options:PAPER_LOOKS}],
      ["uses","strings","Good for, one per line (these become the filter chips, e.g. Outdoor, Shop windows)",{wide:true}],["facts","strings","Facts, one per line as Label: value (only what you know for sure)",{wide:true}],
      ["services","categories","Services that use it",{services:true}],["action","action","Button: on click (e.g. open the brief form page)"],["buttonText","text","Button text (empty = the section\u2019s)"]],
      blank:()=>({title:"New material",text:"",media:"",uses:[],facts:[],services:[],action:{type:"none",target:""},buttonText:""}) }],
    ["look","select","Look",{options:[["","Flat cards"],["3d","A sheet in 3D that turns in the light"]]}],["tryLogo","toggle","In 3D: the visitor\u2019s own logo on the sheet, when they added one on the site",{adv:true}],
    ["filters","toggle","Show the filter chips"],["filterLabel","text","Name of the filter (empty = \u201cGood for\u201d)"],["allLabel","text","Chip that shows everything (empty = \u201cAll\u201d)",{adv:true}],
    ["buttonText","text","Button for every material (empty = \u201cAsk about this\u201d)"],["action","action","That button opens (a WhatsApp message or a brief form gets the material's name written in; empty = no button)"],
    ["briefHere","toggle","That button fills the brief form on this page, when the page has one"],["itemWord","text","What one is called in the message (e.g. Print on; empty = \u201cMaterial\u201d)",{adv:true}]] },
  spotCover: { label:"Spotlight cover (logo, words and buttons over changing pictures)", aka:["Coming soon","Spotlight","Greeting","Offer","Announcement","Splash","Under construction","صفحة قريبًا"], fields:[["logo","select","Logo",{options:[["silver","Silver, with a light passing over it"],["header","The header's logo"],["none","No logo"]]}],
    ["eyebrow","text","Small line above the title"],["title","text","Title",{wide:true}],["text","area","Text under it",{wide:true}],["pictures","spotPics","Pictures in the slider",{wide:true}],
    ["button","button","Button"],["whatsapp","toggle","WhatsApp button"],["whatsappText","text","Words on the WhatsApp button"],["contacts","toggle","Call and email buttons"],["showEnd","toggle","Show the last day (from the page's end date)"],
    ["align","select","Words",{options:[["center","In the middle"],["start","At the start of the line"]]}],["place","select","Height on the screen",{options:[["middle","Middle"],["bottom","Bottom"]]}],["frame","toggle","Fine line around the screen"],
    ["seconds","number","Seconds each picture stays",{min:2,max:60,adv:true}],["dim","number","How dark the pictures are (%)",{min:0,max:95,adv:true}],["shine","number","Seconds for each pass of the light on the silver logo (0 = none)",{min:0,max:20,adv:true}]] },
  paperSizes: { label:"Paper sizes guide (A4, A5, A3… drawn to scale)", aka:["Paper sizes","Sizes","Paper size guide","A4","A5","A3","ISO sizes","Envelope sizes","مقاسات الورق"], fields:[["eyebrow","text","Small line above the title"],["title","text","Heading",{wide:true}],["text","area","Short paragraph",{wide:true}],
    ["sizes","list","Sizes (width and height in centimetres)",{ itemName:"size", title:"name", hideable:true, fields:[["name","text","Name (e.g. A4)"],["w","number","Width in cm (short side)",{min:0.1,max:1200,step:0.1}],["h","number","Height in cm (long side)",{min:0.1,max:1200,step:0.1}],["way","select","Stands or lies",{options:[["","As the visitor chooses"],["portrait","Always standing"],["landscape","Always lying"]]}],
      ["uses","strings","Good for, one per line (e.g. Flyers, Menus)",{wide:true}],["text","area","A line about it (optional)",{wide:true}]],
      blank:()=>({name:"New size",w:21,h:29.7,way:"",uses:[],text:"",hidden:false}) }],
    ["look","select","Look",{options:[["","A flat drawing"],["3d","The sheet in 3D, at its true size"]]}],["scale","toggle","In 3D: a pen or a person beside it, for scale"],["outlines","toggle","In 3D: outlines of the other sizes"],["own","toggle","In 3D: visitors can set their own size"],["tryLogo","toggle","In 3D: the visitor\u2019s own logo on the sheet, when they added one on the site",{adv:true}],["ownText","text","Words for \u201cYour own size\u201d",{adv:true}],
    ["start","text","Size shown first (its name; empty = A4)"],["view","select","Drawing",{options:[["nested","Inside each other, from one corner"],["row","Side by side"]]}],
    ["orient","select","Starts as",{options:[["portrait","Portrait (standing)"],["landscape","Landscape (lying)"]]}],["orientSwitch","toggle","Visitors can switch portrait / landscape"],
    ["buttonText","text","Button text (empty = \u201cAsk about printing this size\u201d)"],["briefHere","toggle","The button fills the brief form on this page, when the page has one"],
    ["action","action","Otherwise the button opens (e.g. the page with your brief form; empty = no button)"],["services","categories","Service to pick in the brief form (optional)",{services:true}],
    ["unit","select","Main unit",{options:[["cm","Centimetres (cm)"],["mm","Millimetres (mm)"],["in","Inches (in)"]],adv:true}],["alsoUnits","select","Also show",{options:[["","Nothing else"],["mm","Millimetres"],["in","Inches"],["mm,in","Millimetres and inches"]],adv:true}],
    ["relations","toggle","Show \u201cHalf of A3 · Double A5\u201d",{adv:true}],["itemWord","text","What the size is called in the message (empty = \u201cPrint size\u201d)",{adv:true}],["goodLabel","text","Name of the uses line (empty = \u201cGood for\u201d)",{adv:true}],["note","text","Small note under the drawing (optional)",{wide:true,adv:true}]] },
  freeLayout: { label:"Free layout (place anything anywhere)", aka:["Free layout","Free layout editor","Canvas","Grid layout","Drag and drop layout","Overlap"], fields:[["eyebrow","text","Small line above the title (optional)"],["title","text","Heading (optional)",{wide:true}],
    ["boxes","freeLayout","Layout",{wide:true}],
    ["rowH","number","Row height on computers and tablets (px)",{min:16,max:400,step:4}],["rowPhone","number","Row height on phones (px)",{min:16,max:400,step:4,adv:true}],["gap","number","Space between boxes (px)",{min:0,max:80,step:2,adv:true}]] },
  hero3d: { label:"3D hero (moving picture)", aka:["3D hero","WebGL hero","Moving picture hero","Wave hero","OGL"], fields:[["eyebrow","text","Small line above the title"],["title","text","Title",{wide:true}],["text","area","Short paragraph",{wide:true}],
    ["media","media","Picture (a photo works best)",{wide:true}],["effect","select","Effect",{options:HERO3D_EFFECTS}],["strength","range","Strength",{min:0,max:3,step:.1}],["speed","range","Speed",{min:0,max:3,step:.1}],
    ["height","select","Height",{options:OPT.heights}],["align","select","Words",{options:[["start","Start"],["center","Centre"]]}],["shade","range","Dark shade behind the words",{min:0,max:1,step:.05}],
    ["button","button","Button (empty label hides it)"],["button2","button","Second button (empty label hides it)"]] },
  /* A saved section placed here: it shows the block as saved under Saved sections. Edit it there and every place changes. */
  shop: { label:"Shop (products with filters and a wish list)", aka:["Shop","Products","Store"], fields:[["eyebrow","text","Small line above the title"],["title","text","Heading",{wide:true}],["text","area","Short paragraph (optional)",{wide:true}],
    ["source","select","Products",{options:SHOP_SOURCES,hint:"Products are added once, under Pages and content → Products, and can show in any number of shop sections."}],["types","productTypes","Product categories (for \"Only some categories\")"],["picks","products","Products I pick (in the order you tick them)"],["catalogue","catalogue","Catalogue (for \"One of my catalogues\")"],
    ["layout","select","Layout",{options:SHOP_LAYOUTS}],["filters","select","Filters",{options:FILTER_PLACES}],["search","toggle","Search box"],["cols","select","Columns (grid)",{options:[["2","2"],["3","3"],["4","4"],["5","5"]]}],
    ["ratio","select","Picture shape",{options:[["1/1","Square"],["4/3","4:3"],["3/4","Portrait 3:4"],["16/9","Wide 16:9"]]}],
    ["prices","select","Prices",{options:PRICE_MODES,hint:"A product can also hide its own price (Pages and content → Products → the product)."}],["showType","toggle","Show each product's type"],["showMoq","toggle","Show the minimum order (MOQ)"],["showText","toggle","Show the short line"],
    ["sort","select","Order",{options:SHOP_SORTS}],["limit","number","Most products to show (0 = all)",{min:0,step:1}],["wish","toggle","Visitors can add products to their wish list"],["wishLook","select","How they add one",{options:WISH_LOOKS,preview:false,when:o=>o.wish!==false&&o.layout!=="compact"}]] },
  picks: { label:"Your picks (what visitors hearted, then ask about it)", aka:["Favourites","Favorites","My picks","Wish list on the page","Ask about my picks","Selected products"], fields:[["eyebrow","text","Small line above the title"],["title","text","Heading (once something is picked)",{wide:true,hint:"Put this under a Shop section. Each visitor sees only their own picks. The list is the same one as the wish list button."}],["text","area","Short paragraph (once something is picked, optional)",{wide:true}],
    ["emptyTitle","text","Title when nothing is picked",{wide:true}],["emptyText","area","Text when nothing is picked",{wide:true}],["showSend","toggle","Button that opens the list to send it"],["sendLabel","text","Words on it (empty = the wish list's own)",{when:o=>o.showSend!==false}],
    ["showWhatsapp","toggle","Button that asks on WhatsApp, with the picks written in"],["waLabel","text","Words on it (empty = \u201cAsk on WhatsApp\u201d)",{when:o=>o.showWhatsapp!==false}],["waMessage","text","First line of the WhatsApp message",{wide:true,when:o=>o.showWhatsapp!==false}]] },
  block: { label:"Saved section (linked)", fields:[["blockId","block","Saved section"]] }
};
addButtonSwitches(SECTION_TYPES); // "Hide the button(s)" on every card, row, chapter, item or person that has a button (hidebuttons.js)
/* Cards in a group, on every section that shows several cards in a grid: where they sit when the last row is not full, and how tall they are (cardgroup.js).
   Put just before the section's first list, so the editor finds them with the other layout settings. */
const CARD_GROUP_FIELDS=[
  ["cardAlign","select","Cards sit",{options:[["","At the start (as before)"],["center","In the centre"],["end","At the end"]],aka:["center cards","centre cards","align cards","cards alignment"],hint:"When the last row is not full (say 5 cards in 3 columns, or only 2 cards), the cards that are there sit at the start, in the middle or at the end of the row."}],
  ["cardHeight","select","Card heights",{options:[["","All the same height (automatic)"],["own","Each as tall as its own content"]],aka:["equal height","same height","card height"],hint:"Automatic makes every card in the group as tall as the tallest one, even when their words differ, and keeps buttons at the bottom."}]];
["services","cards","grid","team","steps","blog","catalog"].forEach(t=>{ const T=SECTION_TYPES[t]; if (!T||!Array.isArray(T.fields)) return;
  const at=T.fields.findIndex(f=>Array.isArray(f)&&f[1]==="list"); T.fields.splice(at<0?T.fields.length:at,0,...CARD_GROUP_FIELDS); });
/* The modern design of an ordinary section and its colours (fresh.js), just before the section's first list. */
Object.keys(FRESH).forEach(t=>{ const T=SECTION_TYPES[t], at=T.fields.findIndex(f=>f[1]==="list"||f[1]==="services"); T.fields.splice(at<0?T.fields.length:at,0,...freshFields(t)); });
const SECTION_BLANK = {
  heroCarousel:()=>({flowId:"",autoplay:true,hud:true,controls:"sides",arrowsPhone:true,timing:{},replayFlow:false,slides:[{eyebrow:"New",title:"New slide",lede:"",media:"m-nebula"}]}),
  pageBanner:()=>bannerBlank(),
  hero:()=>({num:"",eyebrow:"Small line above the title",title:"New hero",lede:"",media:"m-nebula",height:"tall",flowId:""}),
  chapters:()=>({items:[]}), stats:()=>({num:"",eyebrow:"",style:"band",items:[]}),
  about:()=>({num:"",eyebrow:"About",text:"A short statement.",media:"",link:{label:"",action:A()}}),
  clients:()=>({num:"",eyebrow:"Clients",style:"grid",items:[]}), grid:()=>({title:"Cards",filters:true,items:[]}),
  accordion:()=>({num:"",eyebrow:"",items:[]}), timeline:()=>({num:"",eyebrow:"Story",text:"",flowId:""}),
  flowStrip:()=>({num:"",eyebrow:"",title:"",flowId:""}), banner:()=>({caption:[],media:"m-ocean"}),
  division:()=>({num:"",eyebrow:"Division",title:"New division",text:"",media:"m-ridges",flip:false,button:{label:"",action:A()},items:[]}),
  cta:()=>({title:"Have a project in mind?",text:"",button:{label:"Get in touch",action:A()},size:"l",style:"site",align:"start",in:"rise",loop:"none",delay:0}),
  photo:()=>({media:"",mask:"none",maskWord:"DORMA",opacity:1,ratio:"16/9",width:"page",phoneFull:true,align:"center",fit:"cover",bg:"",blur:0,gray:false,zoom:false,parallax:0,overlay:{mode:"default"},caption:[],action:A()}),
  shop:SHOP_SECTION_BLANK, picks:PICKS_SECTION_BLANK,
  video:()=>({url:"",eyebrow:"",title:"",text:"",width:"page",align:"center",ratio:"16/9",cover:"",playLabel:"",start:"",muted:false,loop:false,round:true,phoneFull:true,caption:[]}),
  services:()=>({eyebrow:T2("Services","خدماتنا"),title:T2("What we do","ماذا نقدّم"),text:"",layout:"columns",showText:true,showIcons:true,showPics:false,groups:[]}),
  logo:()=>({version:"auto",size:120,phone:"",align:"center",in:"pop",loop:"none",delay:0,action:A()}),
  features:()=>({num:"",eyebrow:"",title:"What's included",text:"",cols:3,items:[]}),
  quotes:()=>({num:"",eyebrow:"Testimonials",items:[]}),
  quote:()=>({anchor:"quote",form:"quote",eyebrow:"Request a Quote",title:"Request a Quote",text:"",service:"",hint:""}),
  contact:()=>({anchor:"contact",eyebrow:T2("Contact","تواصل معنا"),title:T2("Send us a message","أرسل لنا رسالة"),text:T2("",""),hint:T2("","")}),
  catalog:()=>({anchor:"catalog",title:"Catalog",text:"",filters:["Item Type","Package Type","Price Range"],items:[]}),
  blog:()=>({title:"Latest posts",category:"",show:"all",limit:12,filters:true,style:"grid",...NEWS_BLANK}),
  article:()=>({num:"",eyebrow:"",title:"",body:"Write here. Leave an empty line between paragraphs."}),
  gallery:()=>({eyebrow:"",title:"Our work",text:"",source:"library",categories:[],onlyTag:"",limit:0,photos:[],filterBy:"category",filterMain:false,allLabel:T2("All","الكل"),layout:"grid",cols:4,phoneCols:2,ratio:"1/1",gap:12,captions:"hover",lightbox:true,count:false}),
  cards:()=>({eyebrow:"",title:"What we offer",text:"",cols:3,style:"boxed",ratio:"4/3",align:"start",filters:false,items:[]}),
  imageText:()=>({eyebrow:"",title:"A heading for this part",text:"A few lines about it.",bullets:[],button:{label:"",action:A()},button2:{label:"",action:A()},media:"",side:"left",split:"50",ratio:"4/3",valign:"center",flowId:"",flowDisplay:"",flowOnly:false,phoneFirst:"media",caption:[]}),
  faq:()=>({eyebrow:T2("Questions","أسئلة"),title:"Questions and answers",text:"",items:[],open:"first",multi:false,cols:1,search:false,schema:true}),
  team:()=>({eyebrow:"",title:"Our team",text:"",cols:4,shape:"portrait",items:[]}),
  logoWall:()=>({eyebrow:"",title:"",style:"grid",cols:5,height:48,phone:"",align:"center",gray:true,source:"pick",categories:[],order:"az",limit:0,items:[]}),
  steps:()=>({eyebrow:"",title:"How it works",text:"",style:"line",cols:4,items:[]}),
  tabs:()=>({eyebrow:"",title:"",text:"",style:"line",align:"start",picSide:"end",ratio:"4/3",effect:"slide",auto:0,first:1,items:[]}),
  beforeAfter:()=>({eyebrow:"",title:"",text:"",media:"",image:"",kicker:"",sub:"",labels:true,dir:"x",start:50,handle:"circle",hover:false,nudge:true,ratio:"16/9",width:"page",align:"center",round:true,phoneFull:true,caption:[]}),
  marquee:()=>({eyebrow:"",title:"",text:"",source:"pick",categories:[],order:"newest",limit:0,items:[],speed:"normal",dir:"start",rows:1,look:"plain",sep:"none",height:56,phone:"",gap:56,gray:false,fade:true,pause:true,scrollBoost:false,tilt:0,bleed:true,bg:"",color:""}),
  bento:()=>({eyebrow:"",title:"",text:"",cols:4,phoneCols:2,rowH:220,gap:14,look:"overlay",hover:"zoom",round:true,items:[]}),
  slider3d:()=>JSON.parse(JSON.stringify(SLIDER_BLANK)), lottie:()=>JSON.parse(JSON.stringify(LOTTIE_BLANK)), hero3d:()=>JSON.parse(JSON.stringify(HERO3D_BLANK)), turn3d:()=>turn3dBlank(),
  brief:()=>({anchor:"brief",eyebrow:"Start a project",title:"Tell us about your project",text:"A few short steps. We will get back to you with ideas and a price.",services:[],pickOne:false,pickText:"",questions:[],askQty:true,askDeadline:true,askPlace:false,askBudget:false,budgets:[],thanks:"",hint:""}),
  related:()=>({eyebrow:"See also",title:"You may also like",text:"",from:"",showServices:true,showPages:true,showNews:true,showProducts:true,limit:6,items:[],showText:true,kindLabels:true}),
  hotspots:()=>({eyebrow:"",title:"",text:"",media:"",points:[],layout:"side",pins:"plus",pinColor:"",closer:1.3,openFirst:false,ratio:"16/9",round:true}),
  scratch:SCRATCH_BLANK,
  magnifier:()=>({eyebrow:"",title:"",text:"",items:[{media:"",title:"",tag:"",text:"",at:null,button:{label:"",action:{type:"none",target:""}}}],zoom:3,lens:"m",handle:true,slider:true,ratio:"16/9",round:true}),
  ...OPENING_BLANK,
  specs:()=>({eyebrow:"",title:"Specifications",text:"",items:[{label:"",value:"",note:""}],mode:"rows",columns:"1"}),
  bundles:()=>({eyebrow:"",title:"Sets",text:"",items:[{title:"",text:"",media:"",includes:[],priceText:"",key:"",services:[],action:{type:"none",target:""},buttonText:""}],includedLabel:"",columns:"3",mediaRatio:"portrait",buttonText:"",action:{type:"none",target:""},briefHere:true,itemWord:""}),
  siteSearch:()=>({eyebrow:"",title:"Search",text:"",placeholder:"",noneText:"",showNews:true,showServices:true,showPages:true,showProducts:false,hiddenPages:false,startWith:"latest",limit:9,allLabel:""}),
  materials:()=>({look:"3d",eyebrow:"Materials",title:"Materials and finishes",text:"Pick what it is for to see the materials that suit it.",items:[{title:"Material name",text:"",media:"",uses:[],facts:[],services:[],action:{type:"none",target:""},buttonText:""}],filters:true,filterLabel:"",allLabel:"",buttonText:"",briefHere:true,action:{type:"none",target:""},itemWord:""}),
  printForms:()=>({eyebrow:"",title:"Order your printing",text:"Choose a product, tick what you need and send it to us.",look:"3d",tryLogo:true,inks:true,scale:true,tryTitle:"",product:"",several:true,share:true,advise:true,showPics:true,askDesign:true,askDate:true,askNotes:true,pickText:"",thanks:"",hint:""}),
  ...STYLE_BLANK, ...MODEL_BLANK,
  tableAsk:()=>({eyebrow:"",lead:"",only:[],limit:8,photos:3,tone:"",showSee:true,quoteLabel:"",seeLabel:"",follow:true}),
  tableDoors:()=>({eyebrow:"",title:"",text:"",items:[],showPics:true}),
  tableDesk:()=>({eyebrow:"",title:"Go on, move things around",text:"",source:"library",categories:[],onlyTag:"",limit:8,photos:[],names:false,start:"mess",showTidy:true,tidyLabel:"",messLabel:"",tone:""}),
  tableTalk:()=>({eyebrow:"",title:"",text:"",items:[],tone:""}),
  tableStack:()=>({eyebrow:"",title:"",text:"",source:"pick",category:"",limit:6,items:[],moreLabel:"",pile:true,tone:""}),
  tableHero:()=>({eyebrow:"",title:"A heading for this part",text:"",media:"",shape:"blob",flip:false,button:{label:"",action:A()},button2:{label:"",action:A()},tone:""}),
  tableContact:()=>({anchor:"contact",eyebrow:"",title:"So, what are you planning?",text:"",showWhatsapp:true,showCall:true,showEmail:false,showForm:true,formOpen:false,form:"contact",hint:"",waLabel:"",callLabel:"",emailLabel:"",formLabel:"",tone:""}),
  tableTry:()=>({eyebrow:"",title:"Your name on it",text:"",media:"",place:"bottom",plate:"",ask:"",max:18,button:{label:"",action:A()},tone:""}),
  tablePick:()=>({eyebrow:"",title:"",text:"",items:[],tone:""}),
  tableLine:()=>({eyebrow:"",title:"",text:"",items:[],tone:""}),
  branches:()=>({eyebrow:"",title:"Our branches",text:"",only:[],layout:"cards",showMap:true,mapHeight:"m",mapLook:"",mapLoad:"auto",showPics:true,showHours:true,showDirections:true,showCall:true,showWhatsapp:true,directionsText:""}),
  finder:()=>({eyebrow:"",title:"What can we help you with?",text:"",show:"both",first:"needs",limit:8,morePage:"",showPics:true,showText:true,showItems:true,showQuote:true,needLabel:"",serviceLabel:"",moreLabel:""}),
  checklist:()=>({eyebrow:"",title:"What do you need?",text:"",look:"",pieceColours:"",pickLabel:"",media:"",side:"",services:[],auto:true,items:[],showText:false,showIcons:true,askNote:true,briefHere:true,action:{type:"whatsapp",target:""},reviewLabel:"",sendLabel:""}),
  planner:()=>({eyebrow:"Ideas",title:"What are you planning?",text:"Pick what you are working on and see the services that help.",items:[{title:"An exhibition",text:"",services:[],media:"",icon:"",button:""},{title:"A new shop or office",text:"",services:[],media:"",icon:"",button:""},{title:"An event",text:"",services:[],media:"",icon:"",button:""},{title:"Gifts for clients or staff",text:"",services:[],media:"",icon:"",button:""}],briefButton:true,briefPage:"",briefLabel:""}),
  paperSizes:()=>({look:"3d",scale:true,outlines:true,own:false,eyebrow:"Paper sizes",title:"Standard paper sizes",text:"Tap a size to see its measurements and what it is good for.",sizes:A_SIZES.map(sizeEntry),start:"A4",view:"nested",orient:"portrait",orientSwitch:true,buttonText:"",briefHere:true,action:{type:"none",target:""},services:[],unit:"cm",alsoUnits:"",relations:true,goodLabel:"",note:""}),
  spotCover:()=>COVER_DEFAULTS(),
  freeLayout:()=>({eyebrow:"",title:"",boxes:[],rowH:64,rowPhone:56,gap:16}),
  block:()=>({blockId:""})
};
Object.keys(FRESH).forEach(t=>{ const make=SECTION_BLANK[t]; SECTION_BLANK[t]=()=>({...make(),fresh:""}); }); // so changing to an ordinary design switches the modern one off (restyle.js)

setSectionBlanks(SECTION_BLANK); // block templates start from these (blocks.js)

/* Fills in anything missing from a saved config with the starter template, so older saves keep working. */
function normalize(c){
  const out=JSON.parse(JSON.stringify(STARTER)); if (!c || typeof c!=="object") return out;
  c=JSON.parse(JSON.stringify(c)); // never share objects with the caller (live and draft must stay separate)
  for (const k of Object.keys(out)){
    if (c[k]==null) continue;
    if (Array.isArray(out[k])) out[k]=Array.isArray(c[k])?c[k]:out[k];
    else if (typeof out[k]==="object") out[k]={...out[k],...c[k]};
    else out[k]=c[k];
  }
  (out.flows||[]).forEach(f=>migrateFlow(f,out.motion.flow));
  migrateContent(out,c);
  /* Service icons added after the first saves (Digital Marketing, Events, Event accessories, Production): older saves get them too. */
  if (Array.isArray(out.icons)&&c.bottomBar==null) BAR_ICONS.forEach(x=>{ if (!out.icons.some(i=>i&&i.id===x.id)) out.icons.push({...x}); }); // phone bottom menu icons (bottombar.js)
  ["i-megaphone","i-calendar","i-rollup","i-factory"].forEach(id=>{ if (Array.isArray(out.icons)&&!out.icons.some(x=>x&&x.id===id)){ const x=STARTER.icons.find(i=>i.id===id); if (x) out.icons.push({...x}); } });
  /* Title and text scale (typescale.js): older saves start "As designed" (no preset), so the site looks the same until one is picked. */
  if (out.theme&&out.theme.type&&typeof out.theme.type==="object"){ if (out.theme.type.arLine==null) out.theme.type.arLine=1.3; const sc=out.theme.type.scale; out.theme.type.scale={preset:"",base:17,top:6,phone:"gentle",...(sc&&typeof sc==="object"?sc:{})}; }
  migrateMedia(out);
  ensureCategory(out,UNCLASSIFIED); // every site keeps its own Unclassified category
  moveLooksToTree(out); // a service's icon and colour live on its tree entry (servicelook.js), not on its page
  migrateLogos(out,c);
  migrateNews(out);
  moveHolding(out); // the first Coming soon page is now a Spotlight page (spotlight.js)
  if (c.mockups&&typeof c.mockups==="object"&&!Array.isArray(c.mockups)) out.mockups=c.mockups; // product photos and their print areas (mockup.js, logopreview.js)
  if (c.libLinks&&typeof c.libLinks==="object"&&!Array.isArray(c.libLinks)) out.libLinks=c.libLinks; // another site's choice of Dorma's folders (sharedlib.js); never on Dorma itself
  normalizeShop(out);
  normalizeNeeds(out);
  normalizeBranches(out);
  normalizePrint(out);
  shopTypesToCategories(out); // the Shop's own product types joined the site's one category list (Pages and content → Services and categories)
  mendQuotes(out,out); // "Request a quote" buttons made for a pop-up this site no longer has open its quote page (templatefit.js)
  syncFacts(out);
  return out;
}
/* Blog posts sections saved before the slider and News page styles get their settings (news.js NEWS_BLANK). */
function migrateNews(cfg){
  const fill=s=>{ if (s&&typeof s==="object"&&s.type==="blog") Object.keys(NEWS_BLANK).forEach(k=>{ if (s[k]===undefined) s[k]=NEWS_BLANK[k]; }); };
  (cfg.pages||[]).forEach(p=>p&&(p.sections||[]).forEach(fill));
  (cfg.blocks||[]).forEach(b=>b&&fill(b.section));
}
/* ================= LOGO =================
   Fills in missing logo settings. The first time a saved site meets the Logo tab, its older settings move in:
   the header logo height, and a menu or loader logo picked from the library becomes an added version used there. */
const isObj=v=>v&&typeof v==="object"&&!Array.isArray(v);
function migrateLogos(cfg,saved){
  const D=LOGO_DEFAULTS, had=isObj(saved&&saved.site&&saved.site.logos), L=isObj(cfg.site.logos)?cfg.site.logos:{};
  const places={}; Object.keys(D.places).forEach(k=>{ places[k]={...D.places[k],...(isObj(L.places)&&isObj(L.places[k])?L.places[k]:{})}; });
  cfg.site.logos={ white:typeof L.white==="string"?L.white:"", colour:typeof L.colour==="string"?L.colour:"",
    versions:Array.isArray(L.versions)?L.versions.filter(v=>isObj(v)&&typeof v.id==="string"):[],
    silver:{...D.silver,...(isObj(L.silver)?L.silver:{})}, mono:{...D.mono,...(isObj(L.mono)?L.mono:{})}, places };
  if (had || !saved || typeof saved!=="object") return;
  const lg=cfg.site.logos;
  if (+cfg.site.logoHeight) lg.places.header.height=+cfg.site.logoHeight;
  const adopt=(id,name,place)=>{ if (!id) return; let v=lg.versions.find(x=>x.image===id); if (!v){ v={id:"lv-"+place,name,svg:"",image:id}; lg.versions.push(v); }
    lg.places[place].dark=v.id; lg.places[place].light=v.id; };
  const M=cfg.theme&&cfg.theme.menu; if (M&&M.logo){ adopt(M.logo,"Menu logo","menu"); M.logo=""; }
  const LD=cfg.loader; if (LD&&LD.image){ adopt(LD.image,"Loader logo","loader"); LD.image=""; }
}
/* ================= LIBRARY CATEGORIES =================
   Every image, video, scene and article belongs to a category the admin manages (Library › Edit categories, catpanel.js).
   An item without one goes to its GitHub folder, or a sensible default for its kind; a category an item names
   but the list lacks is added back, so nothing is ever lost or left uncategorised. */
const UNCLASSIFIED="unclassified"; // default category for uploads with no other category chosen (every site has it)
const KIND_CATEGORY={ image:UNCLASSIFIED, video:UNCLASSIFIED, scene:"backgrounds", article:"articles", pdf:"documents", audio:"music", lottie:UNCLASSIFIED, model:UNCLASSIFIED };
const prettyCat=id=>String(id).replace(/[-_]+/g," ").trim().replace(/^./,c=>c.toUpperCase());
function defaultCategory(m){
  if (m && typeof m.path==="string" && m.path.includes("/")) return m.path.split("/")[0];
  return KIND_CATEGORY[m&&m.kind]||"content";
}
function ensureCategory(cfg,id){
  cfg.categories=Array.isArray(cfg.categories)?cfg.categories:[];
  if (!cfg.categories.some(c=>c&&c.id===id)){ const known=STARTER.categories.find(c=>c.id===id); cfg.categories.push(known?JSON.parse(JSON.stringify(known)):{id,label:prettyCat(id)}); }
  return id;
}
function migrateMedia(cfg){
  (cfg.media||[]).forEach(m=>{ if (!m || typeof m!=="object") return;
    const c=typeof m.category==="string"&&m.category.trim()?m.category.trim():defaultCategory(m);
    m.category=ensureCategory(cfg,c); });
}

/* ================= IMAGE SLOTS =================
   Every place on the site that shows a library image, for the Missing images dashboard. Each slot says where it is
   (path of labels), how to reach it in the studio (go), and its state:
   empty (nothing picked), missing (picked item is gone from the library), placeholder (a generated scene). */
function mediaSlots(cfg,{all=false}={}){
  const out=[], lib=new Map((cfg.media||[]).map(m=>[m&&m.id,m])), P=v=>v&&typeof v==="object"?(v.en||v.ar||""):String(v??"");
  /* A picture left to a rule (Auto from the category, or a part whose empty pictures fill themselves) isn't missing (smartfill.js) */
  let AUTO=false;
  const add=(obj,key,where,go,o={})=>{ const id=obj[key], m=id?lib.get(id):null; if (id&&!m&&isReadyRef(id)) return; // a ready 3D model named by its file
    if (!id && (AUTO || (obj[key+"Auto"]&&typeof obj[key+"Auto"]==="object"&&obj[key+"Auto"].smart===true))) return;
    const state=!id?(o.optional?"":"empty"):!m?"missing":m.kind==="scene"?"placeholder":"";
    if (state || (all && id)) out.push({obj,key,where,go,state,hidden:!!o.hidden,optional:!!o.optional,note:o.note||""}); };
  const walkFields=(obj,fields,where,go,hidden)=>{ (fields||[]).forEach(([key,kind,label,o={}])=>{
    if (kind==="media") add(obj,key,[...where,label],go,{optional:!!o.allowNone,hidden,note:o.note});
    else if (kind==="list" && Array.isArray(obj[key])) obj[key].forEach((it,i)=>{ if (it&&typeof it==="object")
      walkFields(it,o.fields,[...where,(P(it[o.title])||label+" "+(i+1))],go,hidden||!!it.hidden); }); }); };
  const walkSections=(list,where,go,hidden)=>(list||[]).forEach(s=>{ if (!s||typeof s!=="object") return; const T=SECTION_TYPES[s.type]; if (!T) return; const was=AUTO; AUTO=was||!!(s.autoPics&&s.autoPics.on);
    const name=P(s.title)||P(s.eyebrow)||T.label, g={...go,section:s.id};
    if (s.type==="heroCarousel"){ const cg=go&&go.panel==="carouselLib"?go:g;
      if (s.defaultMedia) add(s,"defaultMedia",[...where,name,"Default image"],cg,{hidden:hidden||s.hidden});
      if (s.defaultMobileMedia) add(s,"defaultMobileMedia",[...where,name,"Default picture on phones"],cg,{hidden:hidden||s.hidden});
      (s.slides||[]).forEach((x,i)=>{ if (!x||typeof x!=="object") return; const sw=[...where,name,P(x.title)||"Slide "+(i+1)];
        if (x.mobileMedia) add(x,"mobileMedia",[...sw,"Picture on phones"],cg,{hidden:hidden||s.hidden||x.hidden});
        if (!x.media && s.defaultMedia) return; // an empty slide shows the carousel's default image
        add(x,"media",[...sw,"Background image"],cg,{hidden:hidden||s.hidden||x.hidden}); });
      AUTO=was; return; }
    walkFields(s,T.fields,[...where,name],g,hidden||!!s.hidden); AUTO=was;
    /* pictures behind the section, its cards or one card (quickbg.js) */
    const back=(o,l)=>{ if (o&&typeof o==="object"&&o.media) add(o,"media",[...where,name,l],g,{optional:true,hidden:hidden||!!s.hidden}); };
    back(s.bgPic,"Background picture"); back(s.cardBg,"Picture behind the cards");
    if (Array.isArray(s.items)) s.items.forEach((it,i)=>back(it&&it.cardBg,"Picture behind "+(P(it&&it.title)||"card "+(i+1))));
    Object.values(s.cardOwn&&typeof s.cardOwn==="object"?s.cardOwn:{}).forEach(o=>back(o,"Picture behind one card")); });
  (cfg.pages||[]).forEach(p=>{ if (!p||typeof p!=="object") return; walkSections(p.sections,["Page: "+(P(p.title)||p.id)],{panel:"pages",sel:p.id},p.nav===false&&/-previous/.test(p.id)); });
  (cfg.modals||[]).forEach(m=>{ if (!m||typeof m!=="object") return; AUTO=!!(m.autoPics&&m.autoPics.on); const w=["Pop-up: "+(m.name||P(m.title)||m.id)], go={panel:"modals",sel:m.id};
    if (m.type===4){ /* service list: a picture beside it (list layout) and an optional picture per service */
      if (m.servicesLayout!=="columns"){ m.media=Array.isArray(m.media)?m.media:[]; add(m.media,0,[...w,"Image or video"],go,{optional:true}); }
      (m.services||[]).forEach((sv,i)=>{ if (sv&&typeof sv==="object"&&sv.image) add(sv,"image",[...w,P(sv.title)||"Service "+(i+1),"Picture under the title"],go,{optional:true,hidden:!!sv.hidden||!!sv.imageHidden}); }); } else if (m.type!==5){ const n=m.type===2?3:1; m.media=Array.isArray(m.media)?m.media:[]; for (let k=0;k<n;k++){ add(m.media,k,[...w,n>1?"Gallery item "+(k+1):"Image or video"],go); } }
    AUTO=false; walkSections(m.sections,w,go,false); });
  (cfg.blocks||[]).forEach(b=>{ if (b&&typeof b==="object"&&b.section&&typeof b.section==="object") walkSections([b.section],["Saved section: "+(P(b.name)||b.id)],{panel:"blockLib",sel:b.id},false); });
  (cfg.adCarousels||[]).forEach(a=>{ if (a&&typeof a==="object") walkSections([a],["Carousel: "+(P(a.name)||a.id)],{panel:"carouselLib",sel:a.id},false); });
  (cfg.flows||[]).forEach(f=>{ if (!f||typeof f!=="object") return; (f.items||[]).forEach((it,i)=>{ if (it&&typeof it==="object"&&it.media) add(it,"media",["Flow: "+(f.name||f.id),P(it.label)||"Item "+(i+1),"Panel image"],{panel:"flows",sel:f.id},{optional:true}); }); });
  (cfg.posts||[]).forEach(p=>{ if (!p||typeof p!=="object") return; add(p,"cover",["Blog: "+(P(p.title)||p.slug||p.id),"Cover image"],{panel:"blog",sel:p.id},{optional:!p.published,hidden:!p.published}); });
  (cfg.media||[]).forEach(m=>{ if (m&&(m.kind==="article"||m.kind==="pdf")&&m.cover) add(m,"cover",[(m.kind==="pdf"?"Library PDF: ":"Library article: ")+P(m.label),"Cover image"],{panel:"media",sel:m.id},{optional:true}); });
  if (cfg.site&&cfg.site.logo) add(cfg.site,"logo",["Site header","Logo image"],{panel:"site"},{optional:true});
  return out;
}
/* ================= IMAGE USAGE =================
   Where each library item is used, for the "not used yet" filter in the image pickers and the Library.
   Starts from the image slots above (named places), then sweeps the rest of the site settings for any field that holds a
   library id (menu logo, loader, backgrounds…) and for [[id|caption]] written in text, so nothing that shows a picture is missed.
   Returns Map id → list of places (words). Hidden sections and draft posts count as used: the picture is still assigned there. */
const USE_TOP={ needs:"Client needs", branches:"Branches", site:"Site basics", theme:"Design", motion:"Motion", style:"Saved styles", loader:"Loader", colorMode:"Colours", ai:"AI writing", stock:"Find photos", proposalKit:"Proposals › Reference groups", adCarousels:"Carousels" };
function mediaUsage(cfg){
  const ids=new Set((cfg.media||[]).map(m=>m&&m.id).filter(Boolean)), use=new Map(), seen=new WeakMap();
  const P=v=>v&&typeof v==="object"?(v.en||v.ar||""):String(v??"");
  const put=(id,where)=>{ if (!ids.has(id)) return; const a=use.get(id)||[]; if (!a.includes(where)) a.push(where); use.set(id,a); };
  mediaSlots(cfg,{all:true}).forEach(x=>{ const id=x.obj[x.key]; if (!id) return; put(id,x.where.join(" › "));
    let k=seen.get(x.obj); if (!k) seen.set(x.obj,k=new Set()); k.add(String(x.key)); });
  const pretty=k=>String(k).replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,c=>c.toUpperCase());
  const label=path=>{ const [top,...rest]=path; let head;
    if (["pages","modals","flows","posts","blocks"].includes(top.k) && rest.length){ const it=rest[0].v||{}, t=P(it.title)||P(it.name)||it.slug||it.id||"";
      head={pages:"Page: ",modals:"Pop-up: ",flows:"Flow: ",posts:"Blog: ",blocks:"Saved section: "}[top.k]+t; rest.shift(); }
    else head=USE_TOP[top.k]||pretty(top.k);
    return [head,...rest.filter(x=>!/^\d+$/.test(String(x.k))).map(x=>pretty(x.k))].join(" › "); };
  const walk=(v,path,parent,key)=>{
    if (typeof v==="string"){
      if (ids.has(v) && !(seen.get(parent)&&seen.get(parent).has(String(key)))) put(v,label(path));
      if (v.includes("[[")) for (const m of v.matchAll(/\[\[([^\]|\s]+)/g)) put(m[1],label(path)+" (in the text)");
      return; }
    if (!v || typeof v!=="object") return;
    if (Array.isArray(v)) v.forEach((x,i)=>walk(x,[...path,{k:i,v:x}],v,i));
    else Object.keys(v).forEach(k=>walk(v[k],[...path,{k,v:v[k]}],v,k)); };
  Object.keys(cfg).forEach(k=>{ if (k==="media"||k==="categories"||k==="icons") return; walk(cfg[k],[{k,v:cfg[k]}],cfg,k); });
  /* Articles in the library can carry a cover picture, and their summaries can hold [[id]] too */
  (cfg.media||[]).forEach(m=>{ if (m&&m.kind==="model"&&m.skins) Object.values(m.skins).forEach(s=>{ if (s&&ids.has(s.media)) put(s.media,"On the 3D model: "+P(m.label)); });
    if (m&&m.kind==="article"&&typeof m.summary==="string") for (const x of m.summary.matchAll(/\[\[([^\]|\s]+)/g)) put(x[1],"Library article: "+P(m.label)); });
  return use;
}
/** The category a slot's picker opens on: the current image's, else the category most used by its neighbours. */
function slotCategory(cfg,id){ const m=(cfg.media||[]).find(x=>x&&x.id===id); return m&&m.kind!=="scene"?m.category||"":""; }
/* Content updates for sites saved before a new starter structure. Nothing is deleted.
   v3 (the bilingual content handoff): the new site map (Home, About Dorma, Agency, Print & Production, News & Insights), the service
   pages, catalogs, service modals, quote request, flows and posts. A saved page with the same address as a new one is kept as
   "<address>-previous" (out of the menu, still editable under Pages); every other earlier page stays, out of the menu. */
function migrateContent(out,saved){
  const from=+saved.contentVersion||1;
  if (from<3 && Array.isArray(saved.pages) && saved.pages.length){
    const S=JSON.parse(JSON.stringify(STARTER)), has=(list,id)=>list.some(x=>x&&x.id===id);
    const taken=new Set([...out.pages.map(p=>p&&p.id),...S.pages.map(p=>p.id)]);
    const kept=out.pages.filter(p=>p&&typeof p==="object").map(p=>{
      if (has(S.pages,p.id)){ let id=p.id+"-previous", k=2; while (taken.has(id)) id=p.id+"-previous-"+(k++); taken.add(id); p.id=id;
        const t=p.title; p.title=t&&typeof t==="object"?{en:(t.en||"")+" (previous)",ar:t.ar||""}:String(t||p.id)+" (previous)"; }
      p.nav=false; return p; });
    out.pages=[...S.pages,...kept];
    out.site.homePage=S.site.homePage;
    S.modals.forEach(m=>{ if (!has(out.modals,m.id)) out.modals.push(m); });
    S.flows.forEach(f=>{ if (!has(out.flows,f.id)) out.flows.push(f); });
    S.posts.forEach(x=>{ if (!has(out.posts,x.id)) out.posts.push(x); });
    S.icons.forEach(x=>{ if (!has(out.icons,x.id)) out.icons.push(x); });
    S.categories.forEach(x=>{ if (!has(out.categories,x.id)) out.categories.push(x); });
    const sv=saved.site||{}, lbl=sv.cta&&sv.cta.label;
    if (!sv.cta || lbl==="Tell us your challenge" || (sv.cta.action&&sv.cta.action.target==="md-contact")) out.site.cta=S.site.cta;
    if (!sv.languages || sv.languages==="en") out.site.languages=S.site.languages;
    if (!sv.footer || sv.footer==="© 2026 Dorma Advertising · Agency | Printing & Production") out.site.footer=S.site.footer;
  }
  out.contentVersion=Math.max(from,STARTER.contentVersion);
}
/* Flows made before global styles keep their look: a flow whose animation differs from the global one becomes "custom". */
function migrateFlow(f,g={}){
  if (!f || typeof f!=="object") return;
  if (!f.custom || typeof f.custom!=="object") f.custom={ anim:!!f.anim && ["mode","preset","duration","stagger","delay"].some(k=>String(f.anim[k])!==String(g[k])), colors:false };
  if (!f.colors || typeof f.colors!=="object") f.colors={};
  if (f.details===undefined) f.details=true; // flow designs: show each item's panel text unless switched off
  if (f.look===undefined) f.look=""; // '' follows the site: older flows stay simple until he switches (flowshowmodel.js)
  if (f.auto===undefined) f.auto=5;
  if (f.picSide===undefined) f.picSide="";
  if (!f.anim) f.anim={...g};
}

/* ================= SAVED STYLES =================
   A saved style is a snapshot of the global layer (colours, type, header, image filter, flow and slide defaults, animation).
   Per-item custom settings are not part of it, so applying a style never wipes a flow or slide that has its own look. */
const STYLE_THEME=["iconColor","accent","ink","panel","fg","heading","mutedOpacity","lineOpacity","display","body","mono","radius","grain","overlay","imageBrightness","imageOverlay","overlayIntensity","header","flow","slide","type","sections","modals","light","menu"];
const STYLE_MOTION=["speed","ease","titleReveal","scrollReveal","smooth","smoothPhones","textIn","viewer","modalOpen","buttonGlow","transition","slideDuration","kenBurns","kbZoom","kbDuration","parallax","counters","flow","slideTiming","imageFx","sectionFx","modalClose","deco","pageChange"];
const pickKeys=(o,ks)=>JSON.parse(JSON.stringify(Object.fromEntries(ks.filter(k=>o&&o[k]!==undefined).map(k=>[k,o[k]]))));
function snapshotStyle(cfg,name){ return { id:"st-"+Math.random().toString(36).slice(2,8), name:name||"My style", savedAt:new Date().toISOString(), theme:pickKeys(cfg.theme,STYLE_THEME), motion:pickKeys(cfg.motion,STYLE_MOTION) }; }
function applyStyle(cfg,st){
  if (!st) return; const th=pickKeys(st.theme,STYLE_THEME), mo=pickKeys(st.motion,STYLE_MOTION);
  // nested groups merge over the current ones so a style saved before a setting existed still leaves a full object
  for (const [k,v] of Object.entries(th)) cfg.theme[k]=v&&typeof v==="object"&&!Array.isArray(v)?{...(cfg.theme[k]||{}),...v}:v;
  for (const [k,v] of Object.entries(mo)) cfg.motion[k]=v&&typeof v==="object"&&!Array.isArray(v)?{...(cfg.motion[k]||{}),...v}:v;
}
/** Every flow and carousel slide back on the global style (their own custom values are kept, just switched off). */
function resetOverrides(cfg,{flows=true,slides=true}={}){
  let n=0;
  if (flows) (cfg.flows||[]).forEach(f=>{ f.custom=f.custom||{}; if (f.custom.anim||f.custom.colors) n++; f.custom.anim=false; f.custom.colors=false; });
  if (slides) (cfg.pages||[]).forEach(p=>(p.sections||[]).forEach(s=>{ if (s.type!=="heroCarousel") return;
    if (s.look&&s.look.custom){ s.look.custom=false; n++; }
    (s.slides||[]).forEach(x=>{ if (x&&x.look&&x.look.custom){ x.look.custom=false; n++; } }); }));
  return n;
}
STARTER.flows.forEach(f=>migrateFlow(f,STARTER.motion.flow));
STARTER.styles=[{ ...snapshotStyle(STARTER,"Dorma starter"), id:"st-starter", savedAt:"" }];

export { LIGHT_DORMA, UNCLASSIFIED, ITEM_ICON, migrateLogos, SITE_MAP, normalize, defaultCategory, ensureCategory, migrateMedia, mediaSlots, mediaUsage, slotCategory, KIND_CATEGORY, snapshotStyle, applyStyle, resetOverrides, STYLE_THEME, STYLE_MOTION, A, STARTER, OPT, OV_PRESETS, ACTION_FIELDS, SECTION_TYPES, SECTION_BLANK };
