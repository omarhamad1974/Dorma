import { focusCss } from "./focus";
import { textVarsFor, textClasses, globalText, captionShown, slideTitleLook } from './textlook';
import { hoverFor, contrast } from './palettes';
import { scenes } from './scenes';
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { lottieHolder } from './lottiesite';
import './flowdesigns.css';
import { openModal, Site } from './site';
import { QUOTE_POPUP, quotePlace } from './templatefit';
import { isMediaUrl, Store } from './store';
import { linkOk, embedUrl, embedPoster, mediaSeo } from './libtools';
import { LIBRARY_BASE, BRAND_BASE, brandFallback } from '../config';
import { applyModelTone, toneOf } from './modeltone';
import { spacingVars } from './spacing';
import { widthVar } from './sectionwidth';
import { goSection } from './jump';
import { handBrief } from './briefpick';
import { contactHref } from './contact';
import { waIcon } from './waicon';
import { isRich, richHtml } from './richtext';
import { scaleOn, scaleVars } from './typescale';

/* ================= CORE HELPERS ================= */
const $ = (s,el=document)=>el.querySelector(s);
const $$ = (s,el=document)=>[...el.querySelectorAll(s)];
const pad = n => String(n).padStart(2,"0");
const clone = o => JSON.parse(JSON.stringify(o));
const uid = p => p+"-"+Math.random().toString(36).slice(2,8);
/* ---------- languages ----------
   Any text in the settings can be a plain string (English) or {en,ar}. The site renders a localized copy;
   an empty language falls back to the other one so a page is never blank. */
const LANGS = { en:"English", ar:"العربية" };
const LANG = { cur:"en" };
const isTx = v => !!v && typeof v==="object" && !Array.isArray(v) && Object.keys(v).length>0 && Object.keys(v).every(k=>k==="en"||k==="ar");
const blank = x => x==null || x==="" || (Array.isArray(x) && !x.filter(Boolean).length);
function txt(v,lang=LANG.cur){ if (!isTx(v)) return v; const a=v[lang], b=v[lang==="ar"?"en":"ar"]; return blank(a)?(blank(b)?"":b):a; }
/** For the studio's own lists and labels: English, else Arabic. */
const plain = v => isTx(v) ? (blank(v.en)?(v.ar??""):v.en) : v;
function siteLangs(cfg){ const l=cfg&&cfg.site&&cfg.site.languages; return l==="ar"?["ar"]:l==="both"?["en","ar"]:["en"]; }
/** A language for this window only (the preview of a video, a carousel being filmed): nothing is remembered, unlike setLang. */
let ownLang="";
function forceLang(l){ ownLang=l||""; }
function pickLang(cfg){ const ls=siteLangs(cfg); if (ls.includes(ownLang)) return ownLang; let p=null; try { p=localStorage.getItem("dorma.lang"); } catch(e){ /* blocked */ }
  return ls.includes(p)?p:(ls.includes(cfg.site.defaultLang)?cfg.site.defaultLang:ls[0]); }
function setLang(l){ try { localStorage.setItem("dorma.lang",l); } catch(e){ /* blocked */ } }
function setDocLang(lang){ const d=document.documentElement; d.lang=lang; d.dir=lang==="ar"?"rtl":"ltr"; }
/** A copy of the settings with every {en,ar} text resolved to the visitor's language. */
function localize(cfg){
  if (!cfg || cfg.__lang) return cfg;
  const lang=pickLang(cfg); LANG.cur=lang;
  const walk=v=>isTx(v)?txt(v,lang):Array.isArray(v)?v.map(walk):(v&&typeof v==="object")?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,walk(x)])):v;
  const out=walk(cfg); out.__lang=lang; setDocLang(lang); return out;
}
/** Visitor-facing words built into the site (buttons, labels), in Arabic. */
const UI_AR = {"Scratch here": "اكشط هنا", "Reveal": "اكشف الصورة", "Cover again": "غطّها من جديد", "Tap a piece to add it": "اضغط على قطعة لإضافتها", "Run": "تشغيل الخطوات", "Pause": "إيقاف مؤقت", "Play": "تشغيل", "Zoom in": "تكبير", "Zoom out": "تصغير", "Reset": "إعادة الضبط", "Grid": "شبكة", "Open board": "اللوحة المفتوحة", "Enter": "ادخل", "Review your choices": "راجع اختياراتك", "Your choices": "اختياراتك", "Send on WhatsApp": "أرسل عبر واتساب", "Start again": "من البداية", "Full screen": "ملء الشاشة", "Photo": "صورة", "Move the magnifying glass with the arrow keys.": "حرّك العدسة المكبّرة بمفاتيح الأسهم.", "Gather": "جمع", "Arrange": "ترتيب", "Share": "مشاركة", "Your business": "نشاطك", "Your channels": "قنواتك", "Connected": "مترابطة", "Scan": "مسح الرمز", "See": "مشاهدة", "Ask": "سؤال", "Everywhere": "في كل مكان", "Next print": "الطبعة القادمة", "Try another one": "جرّب غيره", "Try another change": "جرّب تغييراً آخر", "Idea": "الفكرة", "One idea": "فكرة واحدة", "Create": "الإعداد", "Adapt": "التشكيل", "You approve": "اعتمادك", "Try another idea": "جرّب فكرة أخرى", "Words": "الكلمات", "Pictures": "الصور", "Check": "المراجعة", "Website": "الموقع", "Post": "منشور", "Story": "قصة", "Leaflet": "مطوية", "Banner": "لافتة", "A concept, to show how the work flows. Nothing is posted by itself.": "فكرة توضيحية لسير العمل. لا يُنشر شيء تلقائياً.", "Cyan": "سماوي", "Magenta": "ماجنتا", "Yellow": "أصفر", "Black": "أسود", "Print": "الطباعة", "Cut": "القص", "Peel": "التقشير", "Apply": "اللصق", "Sheets": "الأوراق", "Cover": "الغلاف", "Staples": "التدبيس", "Fold": "الثني", "Glue": "الغراء", "Open": "الفتح", "Start": "ابدأ", "Skip": "تخطَّ", "Play again": "أعد التشغيل", "Pages, cover included": "الصفحات مع الغلاف", "Inside pages, without the cover": "الصفحات الداخلية بدون الغلاف", "Pages": "الصفحات", "or more": "أو أكثر", "or fewer": "أو أقل", "Not together with": "لا يمكن اختياره مع", "You chose": "اخترت", "Use": "استخدم", "cover included": "مع الغلاف", "without the cover": "بدون الغلاف", "Count the cover too: it is 4 pages.": "احسب الغلاف أيضاً: وهو 4 صفحات.", "Count the inside pages only, without the cover.": "احسب الصفحات الداخلية فقط بدون الغلاف.", "(width × height)": "(العرض × الارتفاع)", "From": "من", "to": "إلى", "We send you a price for a size of your own.": "نرسل لك سعراً للمقاس الخاص.", "Dashed: a sheet of A4": "المتقطع: ورقة A4", "Save or share these choices": "احفظ هذه الاختيارات أو شاركها", "Choose something first.": "اختر شيئاً أولاً.", "Link copied. Keep it, or send it to someone.": "تم نسخ الرابط. احتفظ به أو أرسله لمن تريد.", "Link to these choices": "رابط هذه الاختيارات", "Copy this link.": "انسخ هذا الرابط.", "Your own size": "مقاسك الخاص", "Printed": "مطبوع", "Blank": "فارغ", "Width": "العرض", "Height": "الارتفاع", "A person 1.7 m tall": "شخص طوله 1.7 متر", "An ordinary pen": "قلم عادي", "Try a colour": "جرّب لوناً", "Show as a simple form": "اعرضه كنموذج بسيط", "Continue to your details": "تابع إلى بياناتك", "Drag, or type the size. The person shows how large it really is.": "اسحب أو اكتب المقاس. يوضح لك الشخص حجمه الحقيقي.", "Choose it in 3D": "اختره بالأبعاد الثلاثية", "Sound on": "تشغيل الصوت", "Sound off": "إيقاف الصوت", "Watch the video": "شاهد الفيديو", "Paste a YouTube link in the studio.": "الصق رابط يوتيوب في الاستوديو.", "Choose a video from the Library in the studio.": "اختر فيديو من المكتبة في الاستوديو.", "A 3D model. Drag, or use the left and right arrows, to turn it.": "مجسّم ثلاثي الأبعاد. اسحب أو استخدم السهمين لتدويره.", "Drag to turn": "اسحب للتدوير", "See your logo on it": "شاهد شعارك عليه", "Choose a product": "اختر منتجاً", "Next point": "النقطة التالية", "See all of it": "شاهده كاملاً", "Point": "نقطة", "Tap a point to take a closer look.": "اضغط على نقطة لتقترب منها.", "I need help with": "أحتاج إلى المساعدة في", "See how we help": "شاهد كيف نساعدك", "See more": "عرض المزيد", "Tidy up": "رتّبها", "Mess it up": "بعثرها", "WhatsApp us": "راسلنا على واتساب", "Call us": "اتصل بنا", "Email us": "راسلنا بالبريد الإلكتروني", "Write to us here": "اكتب لنا هنا", "Type a name to see it here": "اكتب اسماً لتراه هنا", "Choose one": "اختر واحداً", "Address": "العنوان", "WhatsApp": "واتساب", "Working hours": "ساعات العمل", "Directions": "الاتجاهات", "Call": "اتصال", "Map": "الخريطة", "Show the map": "عرض الخريطة", "What would you like to print?": "ماذا تريد أن تطبع؟", "Not sure, advise me": "لست متأكداً، انصحوني", "Other quantity": "كمية أخرى", "How many do you need?": "كم الكمية التي تحتاجها؟", "Is your design ready?": "هل التصميم جاهز؟", "Yes, it is ready": "نعم، التصميم جاهز", "No, please design it for me": "لا، أريد أن تصمموه لي", "Estimated price": "السعر التقديري", "Estimated total": "الإجمالي التقديري", "We will confirm the final price when we reply.": "سنؤكد السعر النهائي عند الرد عليك.", "Design is priced separately.": "يُحسب التصميم بشكل منفصل.", "We'll send you a price": "سنرسل لك السعر", "Working out the price…": "جارٍ حساب السعر…", "Tick your choices to see a price.": "حدد اختياراتك لترى السعر.", "Add another product": "أضف منتجاً آخر", "Choose another product": "اختر منتجاً آخر", "Your request": "طلبك", "Send the request": "أرسل الطلب", "Send another request": "أرسل طلباً آخر", "Thank you. Your print request has reached us and we will get back to you soon.": "شكراً لك. وصلنا طلب الطباعة وسنعود إليك قريباً.", "Your request could not be sent. Please try again, or email us.": "تعذر إرسال طلبك. يرجى المحاولة مرة أخرى أو مراسلتنا بالبريد الإلكتروني.", "Edit": "تعديل", "Remove": "إزالة", "You can pick more than one": "يمكنك اختيار أكثر من خيار", "Print products are on the way.": "المنتجات المطبوعة قادمة قريباً.", "Some products still need a price from us.": "بعض المنتجات تحتاج إلى سعر منا.", "Material": "الخامة", "Change": "تغيير", "By need": "حسب احتياجك", "By service": "حسب الخدمة", "Show all": "عرض الكل", "How would you like to look?": "كيف تفضل البحث؟", "Send message": "إرسال الرسالة", "Your message": "رسالتك", "Message": "رسالة", "Proposal": "العرض", "Sending…": "جارٍ الإرسال…", "Please add your name and an email or phone number.": "يرجى إدخال الاسم وبريد إلكتروني أو رقم هاتف.", "Please check the email address.": "يرجى التحقق من البريد الإلكتروني.", "Thank you. Your message has reached us and we'll get back to you soon.": "شكراً لك. وصلتنا رسالتك وسنعود إليك قريباً.", "Too many messages were sent just now. Please try again later, or email us.": "أُرسلت رسائل كثيرة للتو. يرجى المحاولة لاحقاً أو مراسلتنا بالبريد الإلكتروني.", "This site has no pages yet.": "لا توجد صفحات في الموقع بعد.", "On this page": "في هذه الصفحة", "Main": "القائمة الرئيسية", "Menu": "القائمة", "Draft preview": "معاينة المسودة", "Back to studio": "العودة إلى الاستوديو", "Open studio": "فتح الاستوديو", "Studio": "الاستوديو", "Featured": "مميز", "Previous slide": "الشريحة السابقة", "Next slide": "الشريحة التالية", "New posts are on the way.": "مقالات جديدة قريبًا.", "All posts": "كل المقالات", "More posts": "مقالات أخرى", "Post not found": "المقال غير موجود", "Browse the other posts": "تصفح المقالات الأخرى", "Close": "إغلاق", "Home": "الرئيسية", "Breadcrumb": "مسار التنقل", "Previous": "السابق", "Next": "التالي", "Pause video": "إيقاف الفيديو مؤقتًا", "Play video": "تشغيل الفيديو", "posts": "مقالات", "items": "عناصر", "Media": "وسائط", "Gallery": "معرض", "Flow": "مسار", "Services": "الخدمات", "Step": "الخطوة", "Blog": "المدونة", "This post isn't available": "هذا المقال غير متاح", "It may have been moved or unpublished.": "ربما نُقل أو أُلغي نشره.", "Explore": "استكشف", "Preview only: fictional sample, not shown to visitors": "للمعاينة فقط: نموذج تجريبي لا يظهر للزوار", "Your name": "الاسم", "Company": "الشركة", "Email": "البريد الإلكتروني", "Phone": "الهاتف", "Service": "الخدمة", "Quantity": "الكمية", "Deadline": "الموعد المطلوب", "Tell us what you need": "أخبرنا بما تحتاج إليه", "Send request": "إرسال الطلب", "Your email app opens with the request ready to send.": "سيفتح تطبيق البريد لديك والطلب جاهز للإرسال.", "Copy the request": "انسخ الطلب", "Copied": "تم النسخ", "Request a Quote": "اطلب عرض سعر", "All": "الكل", "Items are on the way.": "المنتجات قريبًا.", "Quote request": "طلب عرض سعر", "Section": "القسم", "Request a quote for this item": "اطلب عرض سعر لهذا المنتج", "Switch to light mode": "التبديل إلى الوضع الفاتح", "Switch to dark mode": "التبديل إلى الوضع الداكن", "Before": "قبل", "After": "بعد", "Drag to compare": "اسحب للمقارنة", "Tabs": "تبويبات", "Tab": "تبويب", "Moving strip": "شريط متحرك", "Turn the sound on": "تشغيل الصوت", "Turn the sound off": "كتم الصوت", "Zoom": "تكبير", "This picture could not be loaded.": "تعذّر تحميل هذه الصورة.", "Slides": "الشرائح", "Slide": "الشريحة", "Animation": "رسم متحرك", "What you need": "ما تحتاج إليه", "A few questions": "بعض الأسئلة", "Your details": "بياناتك", "Check and send": "راجِع وأرسِل", "Thank you. Your brief has reached us and we will get back to you soon.": "شكراً لك. وصلنا وصف مشروعك وسنعود إليك قريباً.", "Send another brief": "إرسال وصف مشروع آخر", "Steps": "الخطوات", "Back": "رجوع", "Send the brief": "إرسال وصف المشروع", "Please pick at least one.": "يرجى اختيار واحد على الأقل.", "Please answer the questions marked *.": "يرجى الإجابة عن الأسئلة المعلّمة بـ *.", "Tell us about your project.": "أخبرنا عن مشروعك.", "Planning": "التخطيط لـ", "Which service do you need?": "ما الخدمة التي تحتاج إليها؟", "Which services do you need? Pick one or more.": "ما الخدمات التي تحتاج إليها؟ اختر واحدة أو أكثر.", "Anything else we should know?": "هل هناك ما يجب أن نعرفه أيضاً؟", "An email or a phone number, so we can reach you.": "بريد إلكتروني أو رقم هاتف لنتمكن من التواصل معك.", "Your brief could not be sent. Please try again, or email us.": "تعذّر إرسال وصف المشروع. يرجى المحاولة مرة أخرى أو مراسلتنا بالبريد الإلكتروني.", "Start a brief with these": "ابدأ وصف مشروع بهذه الخدمات", "Ideas are on the way.": "الأفكار قريباً.", "When do you need it?": "متى تحتاج إليه؟", "Budget": "الميزانية", "Where is it for? (city or venue)": "أين سيكون؟ (المدينة أو المكان)", "Page": "صفحة", "News": "أخبار", "Product": "منتج", "Good for": "مناسب لـ", "Used in": "يُستخدم في", "Ask about this": "اسأل عن هذا", "Paper sizes": "مقاسات الورق", "Portrait": "طولي", "Landscape": "عرضي", "Half of": "نصف", "Double": "ضعف", "Ask about printing this size": "اسأل عن الطباعة بهذا المقاس", "Print size": "مقاس الطباعة", "cm": "سم", "mm": "مم", "in": "بوصة"}
const ui = s => LANG.cur==="ar" ? (UI_AR[s]||s) : s;
const esc = s => String(plain(s)??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const deviceReduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
/* Less motion: the visitor's device asks for it, or the page's motion level is Static (motionlevel.js). A live binding:
   every module that imports it sees the change made by setReduce in renderSite. */
let reduce = deviceReduce, filmed = false;
/** A carousel being filmed always moves, whatever this device or the page asks for (carouselfilm.js). */
function forceMotion(){ filmed = true; }
function setReduce(on){ reduce = !filmed && (!!on || deviceReduce); document.documentElement.classList.toggle("ml-static", reduce); }
function h(tag, attrs={}, ...kids){
  const el=document.createElement(tag);
  for (const [k,v] of Object.entries(attrs||{})){
    if (v==null || v===false) continue;
    if (k==="class") el.className=v;
    else if (k==="text") el.textContent=plain(v);
    else if (k==="html") el.innerHTML=v;           // only ever passed trusted, code-built markup
    else if (k.startsWith("on")) el.addEventListener(k.slice(2),v);
    else el.setAttribute(k, v===true?"":plain(v));
  }
  for (const k of kids.flat()) if (k!=null && k!==false) el.append(k.nodeType?k:document.createTextNode(plain(k)));
  return el;
}
const ARROW_SVG = '<svg viewBox="0 0 16 16"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';
const svgEl = markup => { const t=document.createElement("template"); t.innerHTML=markup; return t.content.firstElementChild; };

/* ---------- SVG sanitizer: only shapes and presentation attributes survive ---------- */
const SVG_TAGS = new Set(["svg","g","path","circle","ellipse","rect","line","polyline","polygon","defs","lineargradient","radialgradient","stop","title","clippath","mask"]);
const SVG_ATTRS = new Set(["viewbox","d","cx","cy","r","rx","ry","x","y","x1","y1","x2","y2","width","height","points","fill","stroke","stroke-width","stroke-linecap","stroke-linejoin","stroke-dasharray","transform","opacity","fill-opacity","stroke-opacity","offset","stop-color","stop-opacity","id","gradientunits","gradienttransform","fill-rule","clip-rule","xmlns","clip-path","mask","clippathunits","maskunits","display","vector-effect"]);
function sanitizeSvg(src){
  if (!src || typeof src!=="string") return "";
  let doc; try { doc=new DOMParser().parseFromString(src.trim(),"image/svg+xml"); } catch(e){ return ""; }
  const root=doc.documentElement;
  if (!root || root.nodeName.toLowerCase()!=="svg" || doc.querySelector("parsererror")) return "";
  const walk=el=>{
    [...el.children].forEach(c=>{ if (!SVG_TAGS.has(c.nodeName.toLowerCase())) c.remove(); else walk(c); });
    [...el.attributes].forEach(a=>{
      const n=a.name.toLowerCase(), v=a.value;
      if (!SVG_ATTRS.has(n) || /javascript:|data:|expression\(/i.test(v) || (/url\(/i.test(v) && !/^url\(#[\w-]+\)$/.test(v.trim()))) el.removeAttribute(a.name);
    });
  };
  walk(root);
  if (!root.getAttribute("viewBox") && !root.getAttribute("viewbox")){
    const w=parseFloat(root.getAttribute("width"))||24, hh=parseFloat(root.getAttribute("height"))||24; root.setAttribute("viewBox",`0 0 ${w} ${hh}`);
  }
  root.removeAttribute("width"); root.removeAttribute("height");
  root.setAttribute("aria-hidden","true");
  return new XMLSerializer().serializeToString(root);
}
function iconSvg(cfg, id){ const ic=(cfg.icons||[]).find(i=>i.id===id); return ic?sanitizeSvg(ic.svg):""; }

/* ---------- theme ---------- */
function hexRgb(hex){ const m=/^#?([\da-f]{6})$/i.exec(hex||""); if(!m) return [238,241,246]; const n=parseInt(m[1],16); return [n>>16&255,n>>8&255,n&255]; }
const rgba=(hex,a)=>`rgba(${hexRgb(hex).join(",")},${a})`;
/* ---------- fonts ----------
   index.html loads the starter fonts. Any other font picked in the studio is loaded from Google Fonts when it is first used. */
const PRELOADED=new Set(["Sora","IBM Plex Sans Arabic","Space Grotesk","Manrope","Unbounded","Inter","JetBrains Mono","IBM Plex Mono"]);
/* title fonts of the site styles (stylekit.js): only the heavy weights they use */
const FONT_AX={"Sora 800":"Sora:wght@600;800","Almarai 800":"Almarai:wght@400;800","Archivo 80":"Archivo:wdth,wght@80,700;80,900","Cairo 900":"Cairo:wght@700;900","Syne 800":"Syne:wght@600;800","Readex Pro 600":"Readex+Pro:wght@400;600","Outfit 700":"Outfit:wght@500;700","Tajawal 800":"Tajawal:wght@500;800","Rubik 900":"Rubik:wght@700;900","Fraunces 500":"Fraunces:opsz,wght@9..144,400;9..144,600"};
const FONT_W={"Outfit":"300;400;500;600","Syne":"400;500;600;700","Archivo":"300;400;500;600","Poppins":"300;400;500;600","Fraunces":"300;400;500;600","Playfair Display":"400;500;600","Cairo":"300;400;500;600","Tajawal":"300;400;500","Noto Kufi Arabic":"300;400;500;600","Readex Pro":"300;400;500;600","Almarai":"300;400","Alexandria":"300;400;500;600","Caveat":"400;500;600","Kalam":"300;400","Marhey":"400;500;600","Reem Kufi Ink":""};
const fontsAsked=new Set();
function loadFonts(names){
  if (typeof document==="undefined") return;
  names.filter(n=>typeof n==="string"&&/^[A-Za-z0-9 ]{2,40}$/.test(n)&&!PRELOADED.has(n)&&!fontsAsked.has(n)).forEach(n=>{ fontsAsked.add(n);
    const w=FONT_W[n], l=document.createElement("link"); l.rel="stylesheet";
    l.href="https://fonts.googleapis.com/css2?family="+(FONT_AX[n]||n.replace(/ /g,"+")+(w?":wght@"+w:""))+"&display=swap"; document.head.append(l); });
}
const fontStack=(n,fb)=>n?`"${n}",${fb}`:null;
/* ---------- dark and light mode ----------
   The theme colours above are the dark mode; theme.light holds the light mode. Visitors start in cfg.colorMode.default
   (auto follows their device) and, when the header switch is on, their own choice is kept in this browser.
   Heroes and carousels stay dark in light mode (their text sits on darkened pictures). */
/* each site remembers its own: light picked on one never changes another that opens in the same browser */
const modeKey=()=>"dorma.siteMode"+(Store.siteId?"."+Store.siteId:"");
function storedMode(){ try { const v=localStorage.getItem(modeKey()); return v==="light"||v==="dark"?v:""; } catch { return ""; } }
function setSiteMode(m){ try { if (m) localStorage.setItem(modeKey(),m); else localStorage.removeItem(modeKey()); } catch { /* storage blocked */ } }
const deviceMode=()=>typeof matchMedia!=="undefined"&&matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";
function siteMode(cfg){
  const M=(cfg&&cfg.colorMode)||{}, own=M.toggle!==false?storedMode():"";
  if (own) return own; const d=M.default||"auto"; return d==="auto"?deviceMode():d==="light"?"light":"dark";
}
/** The theme with the light mode colours in place of the dark ones. */
function lightTheme(t){ const L=t.light||{}, ok=hexOk;
  return {...t, ink:ok(L.ink)?L.ink:"#f4f6fb", panel:ok(L.panel)?L.panel:"#ffffff", fg:ok(L.fg)?L.fg:"#0b1630", accent:ok(L.accent)?L.accent:"#0072bc", heading:ok(L.heading)?L.heading:"",
    header:{...(t.header||{}),text:"",link:"",accent:"",bg:ok(L.headerBg)?L.headerBg:ok(L.ink)?L.ink:"#f4f6fb",bgAlpha:Math.max(.92,num((t.header||{}).bgAlpha,0))}, // nearly solid, so a light header over a dark hero stays white, not grey
    /* the dark mode's section colour never lands on a light page: light mode uses its own (empty = the page background) */
    sections:{...(t.sections||{}),bg:ok(L.sectionBg)?L.sectionBg:"",bgAlpha:ok(L.sectionBg)?Math.max(0,Math.min(1,num(L.sectionAlpha,1))):0}, hover:ok(L.hover)?L.hover:"", mutedOpacity:Math.max(.62,+t.mutedOpacity||.66), lineOpacity:Math.max(.16,+t.lineOpacity||.14)}; }
function applyTheme(cfg,{mode="dark"}={}){
  const dark=cfg.theme, light=mode==="light", root=document.documentElement;
  root.classList.toggle("mode-light",light); root.classList.toggle("mode-dark",!light); root.classList.toggle("ar-follow",(cfg.theme.type||{}).arTitles==="follow"); root.style.colorScheme=light?"light":"dark";
  /* Lines between sections (Design → Sections → Section edges): off by default, the edge shapes separate sections. */
  root.classList.toggle("sec-lines",!!((cfg.theme.sections||{}).lines));
  /* dark copies for parts that stay dark (heroes, carousels, a header over a hero) */
  { const r=root.style; r.setProperty("--dk-ink",dark.ink); r.setProperty("--dk-panel",dark.panel); r.setProperty("--dk-fg",dark.fg); r.setProperty("--dk-accent",dark.accent);
    r.setProperty("--dk-muted",rgba(dark.fg,dark.mutedOpacity)); r.setProperty("--dk-faint",rgba(dark.fg,dark.lineOpacity)); r.setProperty("--dk-glass",rgba(dark.fg,.05));
    r.setProperty("--dk-heading",hexOk(dark.heading)?dark.heading:dark.fg); r.setProperty("--dk-hover",hexOk(dark.hover)?dark.hover:hoverFor(dark.accent,dark.ink)); r.setProperty("--dk-accent-soft",rgba(dark.accent,.12)); r.setProperty("--dk-accent-line",rgba(dark.accent,.55)); r.setProperty("--dk-accent-glow",rgba(dark.accent,.5));
    const hd=dark.header||{}; { const a=Math.max(0,Math.min(1,num(hd.bgAlpha,0))); setVar(r,"--dk-head-bg",hexOk(hd.bg)&&a>0?rgba(hd.bg,a):null); } setVar(r,"--dk-head-fg",hexOk(hd.text)?hd.text:null); setVar(r,"--dk-head-link",hexOk(hd.link)?hd.link:hexOk(hd.text)?rgba(hd.text,.72):null); setVar(r,"--dk-head-accent",hexOk(hd.accent)?hd.accent:null); }
  const t=light?lightTheme(dark):dark, r=root.style, ty=t.type||{}, fb=`"${ty.arabic||"IBM Plex Sans Arabic"}","IBM Plex Sans Arabic","Segoe UI",system-ui,sans-serif`;
  r.setProperty("--ink",t.ink); r.setProperty("--panel",t.panel); r.setProperty("--fg",t.fg); r.setProperty("--accent",t.accent);
  r.setProperty("--site-ink",t.ink); r.setProperty("--site-panel",t.panel); r.setProperty("--site-fg",t.fg); r.setProperty("--site-accent",t.accent); r.setProperty("--site-on-accent",hexOk(t.accent)&&contrast(t.accent,"#16100b")<4.5&&contrast(t.accent,"#ffffff")>contrast(t.accent,"#16100b")?"#ffffff":"#16100b");
  r.setProperty("--site-muted",rgba(t.fg,t.mutedOpacity)); r.setProperty("--site-faint",rgba(t.fg,t.lineOpacity)); r.setProperty("--site-glass",rgba(t.fg,.05));
  r.setProperty("--muted",rgba(t.fg,t.mutedOpacity)); r.setProperty("--faint",rgba(t.fg,t.lineOpacity)); r.setProperty("--glass",rgba(t.fg,.05));
  /* hover (Design → Whole look → Palettes): the palette's own, else worked out from the pop colour (palettes.js hoverFor) */
  r.setProperty("--hover",hexOk(t.hover)?t.hover:hoverFor(t.accent,t.ink));
  r.setProperty("--accent-soft",rgba(t.accent,.12)); r.setProperty("--accent-line",rgba(t.accent,.55)); r.setProperty("--accent-glow",rgba(t.accent,.5));
  r.setProperty("--display",`"${t.display}",${fb}`); r.setProperty("--body",`"${t.body}",${fb}`); r.setProperty("--btn-glow",rgba(t.accent,Math.max(0,Math.min(1,cfg.motion.buttonGlow??.45))*.75)); r.setProperty("--btn-glow-on",(+(cfg.motion.buttonGlow??.45))>0?"1":"0");
  r.setProperty("--mono",`"${t.mono}","IBM Plex Sans Arabic",ui-monospace,Menlo,monospace`);
  r.setProperty("--radius",(+t.radius||0)+"px"); r.setProperty("--ov",t.overlay); r.setProperty("--img-bright",t.imageBrightness);
  r.setProperty("--heading",hexOk(t.heading)?t.heading:t.fg); r.setProperty("--ov-int",String(num(t.overlayIntensity,1)));
  headerVars(r,t.header||{});
  /* type: sizes multiply the built-in sizes; fonts for subtitles and labels follow Body and Labels when empty */
  r.setProperty("--ts-title",String(num(ty.titleSize,1))); r.setProperty("--ts-h",String(num(ty.headingSize,1))); r.setProperty("--fw-h",String(num(ty.headingWeight,500)));
  /* titles (Design → Titles and title icons): carousel and hero titles and section titles can each have their own font and weight */
  setVar(r,"--fw-title",num(ty.titleWeight,null)==null?null:String(+ty.titleWeight)); setVar(r,"--title-font",fontStack(ty.titleFont,fb)); setVar(r,"--head-font",fontStack(ty.headingFont,fb));
  r.setProperty("--ts-sub",String(num(ty.subSize,1))); r.setProperty("--ts-body",String(num(ty.bodySize,1))); r.setProperty("--ts-label",String(num(ty.labelSize,1)));
  r.setProperty("--ar-line",String(Math.max(1,Math.min(2,num(ty.arLine,1.3))))); // space between the lines of Arabic titles
  setVar(r,"--sub-font",fontStack(ty.subFont,fb)); setVar(r,"--label-font",fontStack(ty.labelFont,fb));
  r.setProperty("--hand",`"${ty.hand||"Caveat"}","${ty.handAr||"Aref Ruqaa"}",cursive`);
  loadFonts([t.display,t.body,t.mono,ty.subFont,ty.labelFont,ty.titleFont,ty.headingFont,ty.arabic,ty.hand||"Caveat",ty.handAr||"Aref Ruqaa"]);
  sectionVars(r,t.sections||{}); modalVars(r,t.modals||{});
  /* type scale (Design → Text and icons → Text → Title and text scale, typescale.js): one size per level; while it is on, Design's size multipliers give way to it */
  { const on=scaleOn(cfg); root.classList.toggle("tsc",on); Object.entries(scaleVars(cfg)).forEach(([k,v])=>setVar(r,k,v));
    if (on){ ["--ts-title","--ts-h","--ts-sub","--ts-body","--ts-label"].forEach(k=>r.setProperty(k,"1")); r.removeProperty("--md-ts"); } }
  /* text and icon colours (Global style → Text and icons); light mode uses its own so a light text colour never lands on a light page */
  { const gv=textVarsFor(globalText(dark,light)); ["--sub-c","--text-c","--icon-c"].forEach(k=>setVar(r,k,gv[k])); Object.entries(textClasses(gv)).forEach(([c,on])=>root.classList.toggle(c,on)); }
  applyModelTone(cfg.theme,light);
  document.body.style.background=t.ink;
}
/* ---------- global style helpers ----------
   Colours left empty ("") follow the level above: item → carousel → global → site colours. */
const hexOk=v=>typeof v==="string"&&/^#[\da-f]{6}$/i.test(v);
const num=(v,d)=>v===""||v==null||isNaN(+v)?d:+v;
const setVar=(st,k,v)=>v==null||v===""?st.removeProperty(k):st.setProperty(k,v);
/** Section look: spacing, content width, background, title and subtitle sizes (global, or one section set to Custom). */
function sectionVars(st,o,{own=false}={}){
  const a=Math.max(0,Math.min(1,num(o.bgAlpha,own?1:0)));
  Object.entries(spacingVars(o,{own})).forEach(([k,v])=>setVar(st,k,v)); setVar(st,"--wrap-w",widthVar(o.width)); // width on computers (sectionwidth.js)
  setVar(st,"--sec-bg",hexOk(o.bg)&&a>0?rgba(o.bg,a):null);
  if (own){ setVar(st,"--ts-h",num(o.titleSize,null)==null?null:String(+o.titleSize)); setVar(st,"--ts-title",num(o.titleSize,null)==null?null:String(+o.titleSize));
    setVar(st,"--ts-sub",num(o.subSize,null)==null?null:String(+o.subSize)); setVar(st,"--display",o.titleFont?fontStack(o.titleFont,'"IBM Plex Sans Arabic",system-ui,sans-serif'):null);
    ["--head-font","--title-font"].forEach(k=>setVar(st,k,o.titleFont?fontStack(o.titleFont,'"IBM Plex Sans Arabic",system-ui,sans-serif'):null));
    ["--fw-h","--fw-title"].forEach(k=>setVar(st,k,num(o.titleWeight,null)==null?null:String(+o.titleWeight)));
    if (o.titleFont) loadFonts([o.titleFont]); setVar(st,"--heading",hexOk(o.title)?o.title:null);
    setVar(st,"--fg",hexOk(o.text)?o.text:null); setVar(st,"--muted",hexOk(o.text)?rgba(o.text,.72):null); setVar(st,"--accent",hexOk(o.accent)?o.accent:null);
    setVar(st,"--text-c",hexOk(o.text)?o.text:null); setVar(st,"--sub-c",hexOk(o.sub)?o.sub:null); setVar(st,"--icon-c",hexOk(o.icon)?o.icon:null);
    setVar(st,"--ts-body",num(o.bodySize,null)==null?null:String(+o.bodySize)); }
}
/** Modal look: width, panel colour and strength, blur and dim behind it, title size. */
function modalVars(st,o){
  const w=num(o.width,null), a=Math.max(0,Math.min(1,num(o.bgAlpha,.88)));
  setVar(st,"--md-w",w==null?null:Math.max(420,Math.min(1600,w))+"px");
  setVar(st,"--md-bg",hexOk(o.bg)?rgba(o.bg,a):null);
  setVar(st,"--md-ts",num(o.titleSize,null)==null?null:String(+o.titleSize));
}
/** The look a modal uses: its own (when set to Custom) over the global modal settings. */
function modalLook(cfg,md){ const g=(cfg.theme&&cfg.theme.modals)||{}, own=md&&md.look&&md.look.custom?md.look:{}; const o={...g};
  Object.entries(own).forEach(([k,v])=>{ if (k!=="custom" && v!=="" && v!=null) o[k]=v; }); return o; }
/** Accent colour and its tints, on one element (a flow, a slide) so it only changes there. */
function accentVars(st,hex){
  for (const k of ["--accent","--accent-soft","--accent-line","--accent-glow"]) st.removeProperty(k);
  if (!hexOk(hex)) return;
  st.setProperty("--accent",hex); st.setProperty("--accent-soft",rgba(hex,.12)); st.setProperty("--accent-line",rgba(hex,.55)); st.setProperty("--accent-glow",rgba(hex,.5));
}
/** Header colours: background (with its strength), text, menu links, active underline. */
function headerVars(st,hd){
  const a=Math.max(0,Math.min(1,num(hd.bgAlpha,0)));
  setVar(st,"--head-bg",hexOk(hd.bg)&&a>0?rgba(hd.bg,a):null);
  setVar(st,"--head-fg",hexOk(hd.text)?hd.text:null);
  setVar(st,"--head-link",hexOk(hd.link)?hd.link:hexOk(hd.text)?rgba(hd.text,.72):null);
  setVar(st,"--head-accent",hexOk(hd.accent)?hd.accent:null);
}
/** The colours a flow uses: its own when set to custom, else the global flow colours. */
function flowColors(cfg,flow){
  const g=(cfg.theme&&cfg.theme.flow)||{}, own=flow&&flow.custom&&flow.custom.colors?(flow.colors||{}):{};
  const pick=k=>hexOk(own[k])?own[k]:hexOk(g[k])?g[k]:"";
  return { text:pick("text"), accent:pick("accent"), sep:pick("sep"), on:pick("on"), bg:pick("bg"), bgOn:pick("bgOn"), border:pick("border"), borderOn:pick("borderOn"), icon:pick("icon") };
}
/** The animation a flow uses: its own when set to custom (or a flow made outside the studio), else the global one. */
function flowAnim(cfg,flow){
  const own=flow&&flow.anim, g=cfg.motion&&cfg.motion.flow;
  const useOwn=flow&&flow.custom?!!flow.custom.anim:!!own;
  return {...((useOwn?own:g)||own||g||{mode:"items",preset:"rise",duration:.8,stagger:.06,delay:0})};
}
const look=x=>x&&x.look&&x.look.custom?x.look:null;
/** A carousel slide's look: the slide's own (if custom), then the carousel's (if custom), then the global slide style.
    The image filter follows the same chain: slide, carousel, the global carousel filter (theme.slide.overlay),
    and when none of them sets one, the image's own filter and the site-wide one. */
function slideLook(cfg,sec,slide){
  const g=(cfg.theme&&cfg.theme.slide)||{}, c=look(sec), s=look(slide);
  const col=k=>[s,c,g].map(o=>o&&o[k]).find(hexOk)||"";
  const n=k=>[s,c,g].map(o=>o&&o[k]).find(v=>v!==""&&v!=null&&!isNaN(+v));
  const ov=[s,c,g].map(o=>o&&o.overlay).find(o=>o&&typeof o==="object"&&o.mode&&o.mode!=="default");
  /* title font, size and weight: slide, then carousel; empty follows the global title settings (set on the page root) */
  return { title:col("title"), text:col("text"), accent:col("accent"), headerText:col("headerText"), overlay:ov||null, intensity:n("intensity"), shade:n("shade"), ...slideTitleLook(s,c) };
}
const EASES={expo:"expo",power3:"power3",sine:"sine",back:"back",elastic:"elastic"};
function ease(cfg,dir="out"){ const e=EASES[cfg.motion.ease]||"expo"; if (e==="back") return `back.${dir}(1.6)`; if (e==="elastic") return dir==="out"?"elastic.out(1,.55)":"power3.in"; return `${e}.${dir}`; }
const ioEase=cfg=>{ const e=EASES[cfg.motion.ease]||"expo"; return (e==="back"||e==="elastic")?"power3.inOut":e+".inOut"; };

/* ---------- media ---------- */
const sceneCache={};
const sceneCanvas=name=>sceneCache[name]||(sceneCache[name]=(scenes[name]||scenes.nebula)());
function mediaItem(cfg,id){ return (cfg.media||[]).find(m=>m.id===id); }
/* A safe relative path inside the library folder, e.g. "exhibitions/booth-01.jpg". */
const libPathOk=p=>typeof p==="string" && /^[\w\-. ()&+,]+(\/[\w\-. ()&+,]+)*$/.test(p) && !p.split("/").some(x=>x===".."||x===".");
const libraryUrl=p=>libPathOk(p)?LIBRARY_BASE+p.split("/").map(encodeURIComponent).join("/"):"";
const BUILTIN_LOGO_WHITE = `${BRAND_BASE}dorma-logo-white.png`;
/** The header logo: a library image chosen in the studio, or the built-in white Dorma logo. */
function brandLogoUrl(cfg){ const L=cfg&&cfg.site&&cfg.site.logos; if (L&&L.white){ const u=versionUrl(cfg,(L.versions||[]).find(v=>v&&v.id===L.white)); if (u) return u; } const m=cfg&&cfg.site&&cfg.site.logo?mediaItem(cfg,cfg.site.logo):null; return (m&&m.kind==="image"&&mediaUrl(m))||BUILTIN_LOGO_WHITE; }
const BUILTIN_LOGO_COLOUR = `${BRAND_BASE}dorma-logo.png`;
/** The logo on a light header: the light-mode logo chosen in the studio, else the site's own logo (a site made in
 *  Sites and kits that has only one logo), and only then the built-in blue Dorma logo. */
function lightLogoUrl(cfg){ const L=cfg&&cfg.site&&cfg.site.logos; if (L&&L.colour){ const u=versionUrl(cfg,(L.versions||[]).find(v=>v&&v.id===L.colour)); if (u) return u; }
  for (const k of ["logoLight","logo"]){ const m=cfg&&cfg.site&&cfg.site[k]?mediaItem(cfg,cfg.site[k]):null; const u=m&&m.kind==="image"&&mediaUrl(m); if (u) return u; }
  return BUILTIN_LOGO_COLOUR; }
/* A built-in logo that doesn't load from Supabase (paused, unreachable) switches to its copy in public/brand/. */
if (typeof document!=="undefined") document.addEventListener("error",e=>{ const t=e.target;
  if (t instanceof HTMLImageElement && !t.dataset.brandFb){ const fb=brandFallback(t.currentSrc||t.src); if (fb){ t.dataset.brandFb="1"; t.src=fb; } } },true);
import { SILVER_PRESETS, LOGO_DEFAULTS, LOGO_SIZES, logoSize } from './logos';
/* ================= LOGO VERSIONS AND PLACES =================
   Design → Header, logo and menus → Logo (cfg.site.logos). Versions: the white logo (dark backgrounds), the colour logo (light backgrounds),
   a silver one made from another version with a gradient mask (works with PNG and SVG alike), and any SVG or library
   image added in the studio. Each place (header, header over a hero, full-screen menu, footer, loader) picks a version
   for dark and light backgrounds and has its own size on computers and on phones. "auto" = white on dark, colour on light. */
const LOGO_PLACES=["header","menu","footer","loader","modal"];
const logosOf=cfg=>(cfg&&cfg.site&&cfg.site.logos)||LOGO_DEFAULTS;
/** Cleans an uploaded SVG logo for use as an image: no scripts, event handlers or embedded objects. Returns "" if it isn't an SVG. */
function cleanLogoSvg(src){
  if (!src || typeof src!=="string" || src.length>400000) return "";
  let doc; try { doc=new DOMParser().parseFromString(src.trim(),"image/svg+xml"); } catch(e){ return ""; }
  const root=doc.documentElement;
  if (!root || root.nodeName.toLowerCase()!=="svg" || doc.querySelector("parsererror")) return "";
  root.querySelectorAll("script,foreignObject,iframe,object,embed").forEach(n=>n.remove());
  [root,...root.querySelectorAll("*")].forEach(el=>[...el.attributes].forEach(a=>{ if (/^on/i.test(a.name) || (/href$/i.test(a.name) && !/^#|^data:image\//i.test(a.value.trim()))) el.removeAttribute(a.name); }));
  if (!root.getAttribute("xmlns")) root.setAttribute("xmlns","http://www.w3.org/2000/svg");
  return new XMLSerializer().serializeToString(root);
}
const svgDataUrl=svg=>"data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
/** The picture of one added version: its SVG as a data URL, or its library image. */
function versionUrl(cfg,v){
  if (!v) return "";
  if (typeof v.svg==="string" && v.svg.trim().startsWith("<")) return svgDataUrl(v.svg);
  const m=v.image?mediaItem(cfg,v.image):null; return (m&&m.kind==="image"&&mediaUrl(m))||"";
}
const findVersion=(cfg,id)=>(logosOf(cfg).versions||[]).find(v=>v&&v.id===id);
/** The URL of a plain version: "white", "colour" or an added version's id (silver is built on top of these). */
function logoVersionUrl(cfg,id){
  if (id==="colour") return lightLogoUrl(cfg);
  if (id && id!=="white"){ const u=versionUrl(cfg,findVersion(cfg,id)); if (u) return u; }
  return brandLogoUrl(cfg);
}
/** The CSS gradient for the silver logo. */
function silverCss(cfg){
  const S={...LOGO_DEFAULTS.silver,...(logosOf(cfg).silver||{})};
  let c=SILVER_PRESETS[S.preset];
  if (!c){ const d=hexOk(S.dark)?S.dark:"#7b8087", l=hexOk(S.light)?S.light:"#f4f5f7"; c=[d,l,d,l,d]; }
  const a=Math.max(0,Math.min(360,+S.angle||0));
  return `linear-gradient(${a}deg,${c[0]} 0%,${c[1]} 30%,${c[2]} 50%,${c[3]} 70%,${c[4]} 100%)`;
}
/** What a place shows on a tone ("dark", "light" or "hero"): {src, silver (gradient or ""), shine, size, phone}. */
function logoFor(cfg,place,tone="dark"){
  const L=logosOf(cfg), P={...LOGO_DEFAULTS.places[place],...((L.places||{})[place]||{})};
  let id=P[tone]||"auto";
  if (tone==="hero" && id==="auto") id=P.dark||"auto";
  if (id==="auto") id=tone==="light"?"colour":"white";
  const size=logoSize(place,P);
  const out={ src:"", silver:"", shine:"none", shineTime:4, size, phone:+P.phone||0 };
  if (id==="silver"){ const S={...LOGO_DEFAULTS.silver,...(L.silver||{})};
    out.src=logoVersionUrl(cfg,S.from==="silver"?"white":S.from); out.silver=silverCss(cfg); out.shine=["once","loop"].includes(S.shine)?S.shine:"none"; out.shineTime=Math.max(1,Math.min(20,+S.shineTime||4)); }
  else if (id==="allwhite"){ const M={...LOGO_DEFAULTS.mono,...(L.mono||{})}; // every part of the logo in plain white, painted through its shape like the silver one
    out.src=logoVersionUrl(cfg,["silver","allwhite"].includes(M.from)?"white":M.from); out.silver="#fff"; }
  else out.src=logoVersionUrl(cfg,id);
  return out;
}
/** The logo as HTML: an <img> in a wrapper; the silver version paints a gradient through the logo's shape. */
function logoHtml(spec,{alt="",sizeVar="--lh"}={}){
  const s=spec||{}, cls="logo-mk"+(s.silver?" is-silver":"")+(s.silver&&s.shine!=="none"?" shine-"+s.shine:"");
  const vars=[s.size?`${sizeVar}:${Math.round(s.size)}px`:"",s.phone?`${sizeVar}-ph:${Math.round(s.phone)}px`:"",
    s.silver?`--logo-mask:url(&quot;${esc(String(s.src).replace(/"/g,"%22"))}&quot;);--silver:${esc(s.silver)};--shine-t:${s.shineTime||4}s`:""].filter(Boolean).join(";");
  return `<span class="${cls}"${vars?` style="${vars}"`:""}><img src="${esc(s.src||BUILTIN_LOGO_WHITE)}" alt="${esc(alt)}"></span>`;
}
function logoNode(cfg,place,tone,{alt="",cls=""}={}){ const t=document.createElement("template"); t.innerHTML=logoHtml(logoFor(cfg,place,tone),{alt}); const n=t.content.firstElementChild; if (cls) n.classList.add(...cls.split(" ")); n.dataset.place=place; return n; }
/* A library file's address: on GitHub (path), in Supabase Storage (url), or a link added in the Library (ext, https only). */
function mediaUrl(m){ if (m.path) return libraryUrl(m.path); if (m.ext) return linkOk(m.ext); return isMediaUrl(m.url)?m.url:""; }
/** A 3D model's still picture ("" = none): beside the file for the ready models, in storage for uploaded ones. */
function modelThumb(m){ const t=m&&m.thumb; return !t||typeof t!=="string"?"":/^https?:/i.test(t)?(isMediaUrl(t)?t:""):libraryUrl(t); }
/** The one colour 3D objects are drawn in, or null (modeltone.js). */
const modelTone=cfg=>toneOf(cfg.theme,siteMode(cfg)==="light");
/* Every library item drawn on the current page, for the pictures' structured data (site.js → afterRender). */
const SHOWN=new Set();
/** thumb: in the studio, a linked YouTube video shows its still picture instead of a player. */
function mediaNode(cfg,id,{w=1280,hh=800,thumb=false}={}){
  const m=mediaItem(cfg,id); if (!m || m.kind==="article" || m.kind==="pdf" || m.kind==="audio" || m.kind==="model") return null; // documents and music have no picture of their own
  const seo=mediaSeo(m);
  if (m.kind==="lottie"){ const u=mediaUrl(m); if(!u) return null; return lottieHolder(u,{label:plain(seo.alt)||plain(m.label)||"",still:thumb,mid:m.id}); } // Lottie animation from the Library (lottiesite.js)
  if (m.kind==="image"){ const u=mediaUrl(m); if(!u) return null; SHOWN.add(m.id); return h("img",{src:u,alt:plain(seo.alt),title:plain(seo.title)||null,loading:"lazy",decoding:"async",referrerpolicy:m.ext?"no-referrer":null,"data-mid":m.id,style:focusCss(m)}); }
  if (m.kind==="video" && m.embed){
    if (thumb){ const p=embedPoster(m); return p?h("img",{src:p,alt:plain(seo.alt),loading:"lazy",referrerpolicy:"no-referrer"}):h("span",{class:"embed-ph",text:"▶ "+(m.embed.provider==="vimeo"?"Vimeo":"Video")}); }
    const u=embedUrl(m,{autoplay:!reduce}); if (!u) return null; SHOWN.add(m.id);
    return h("span",{class:"embed-v","data-mid":m.id},h("iframe",{src:u,title:plain(seo.title)||plain(seo.alt)||plain(m.label)||"Video",allow:"autoplay; fullscreen; picture-in-picture",loading:"lazy",referrerpolicy:"strict-origin-when-cross-origin",tabindex:"-1"})); }
  if (m.kind==="video"){ const u=mediaUrl(m); if(!u) return null; SHOWN.add(m.id); const v=h("video",{src:u,muted:true,loop:true,playsinline:true,autoplay:!reduce,preload:"metadata",title:plain(seo.title)||null,"aria-label":plain(seo.alt)||null,"data-mid":m.id,style:focusCss(m)}); v.muted=true; return v; }
  const src=sceneCanvas(m.scene), c=document.createElement("canvas"); c.width=w; c.height=hh; c.dataset.mid=m.id;
  const k=Math.max(w/src.width,hh/src.height)*(+m.zoom||1), sw=w/k, sh=hh/k;
  c.getContext("2d").drawImage(src,(src.width-sw)*(+(m.fx??.5)),(src.height-sh)*(+(m.fy??.5)),sw,sh,0,0,w,hh);
  return c;
}
/* ---------- colour overlays ----------
   theme.imageOverlay is the site-wide default; a library item's own overlay replaces it.
   Shape: {mode:"default"|"none"|"solid"|"linear"|"radial", c1,a1, c2,a2, angle, blend}.
   "default" (or no overlay on the item) follows the site default. */
const OV_MODES=new Set(["solid","linear","radial"]);
const OV_BLENDS=new Set(["normal","multiply","screen","overlay","soft-light","hard-light","color","luminosity","color-burn","color-dodge","darken","lighten","hue","saturation"]);
const clamp01=v=>{ const n=+v; return isNaN(n)?1:Math.max(0,Math.min(1,n)); };
/** The overlay that applies to a library item, or null when there is none. */
function overlayFor(cfg,id){
  const m=mediaItem(cfg,id); if (!m || m.kind==="article" || m.kind==="pdf" || m.kind==="audio" || m.kind==="model") return null;
  const own=m.overlay&&typeof m.overlay==="object"&&m.overlay.mode&&m.overlay.mode!=="default"?m.overlay:null;
  const o=own||(cfg.theme&&cfg.theme.imageOverlay);
  return o&&OV_MODES.has(o.mode)?o:null;
}
/** CSS for an overlay: {background, blend}. Horizontal gradients mirror on Arabic (RTL) pages so the strong side follows the text. */
function overlayCss(o,{rtl=LANG.cur==="ar"}={}){
  if (!o || !OV_MODES.has(o.mode)) return null;
  const c1=rgba(o.c1,clamp01(o.a1??1)), c2=rgba(o.c2||o.c1,clamp01(o.a2??0));
  let ang=((+o.angle||0)%360+360)%360; if (rtl) ang=(360-ang)%360;
  const background=o.mode==="solid"?`linear-gradient(${c1},${c1})`:o.mode==="radial"?`radial-gradient(circle at 50% 50%,${c1} 0%,${c2} 100%)`:`linear-gradient(${ang}deg,${c1} 0%,${c2} 100%)`;
  return {background, blend:OV_BLENDS.has(o.blend)?o.blend:"normal"};
}
/** The overlay layer for a library item (placed over the image), or null. */
function overlayEl(cfg,id,o=overlayFor(cfg,id)){
  const css=overlayCss(o); if (!css) return null;
  const el=h("span",{class:"img-ov","aria-hidden":"true"}); el.style.background=css.background; el.style.mixBlendMode=css.blend; return el;
}
const isMoving=(cfg,id)=>{ const m=mediaItem(cfg,id); return !!m && (m.kind==="video"||m.animate); };
/* a framed image box; ratio sets canvas resolution */
function mediaBox(cfg,id,{ratio=1.6,badge="",cls="",bleed=false,res=1280}={}){
  const box=h("div",{class:"ph"+(bleed?" bleed":"")+(cls?" "+cls:"")}); if (id) box.dataset.mid=id; // feather.js finds the picture's own soft edges by it
  const node=mediaNode(cfg,id,{w:res,hh:Math.round(res/ratio)}); if (node){ box.append(node); const ov=overlayEl(cfg,id); if (ov) box.append(ov); }
  if (badge && NUM.on) box.append(h("span",{class:"badge",html:`<b>${isMoving(cfg,id)?"VID":"IMG"}</b> ${esc(badge)}`}));
  return box;
}

/* ---------- separators and captions ---------- */
function sepEl(style){
  if (style==="none") return null;
  const s=h("span",{class:"sep s-"+style,"aria-hidden":"true"});
  if (style==="dots3") s.innerHTML="<i></i><i></i><i></i>";
  else if (style==="chevron") s.innerHTML='<svg viewBox="0 0 10 10"><path d="M3 1.5 7 5l-4 3.5"/></svg>';
  else s.innerHTML="<i></i>";
  return s;
}
/** A caption for a picture or video, or null when captions are hidden for it. */
const captionFor=(cfg,mid,items,style)=>captionShown(cfg,mid)?captionEl(items,style):null;
function captionEl(items,style="dots3"){
  const f=h("figcaption",{class:"cap"});
  (items||[]).filter(Boolean).forEach((t,i)=>{ if (i){ const s=sepEl(style==="none"?"dots3":style); if (s) f.append(s); } f.append(h("span",{text:t})); });
  return f;
}

/* ---------- flow ---------- */
const PRESETS={
  rise:{y:18,autoAlpha:0}, fade:{autoAlpha:0}, scale:{scale:.7,autoAlpha:0}, blur:{y:6,autoAlpha:0,filter:"blur(10px)"},
  slideLeft:{x:-34,autoAlpha:0}, slideRight:{x:34,autoAlpha:0}, flip:{rotateX:-90,autoAlpha:0,transformPerspective:500,transformOrigin:"50% 100%"},
  pop:{scale:0,autoAlpha:0}
};
const TO={y:0,x:0,scale:1,autoAlpha:1,rotateX:0,filter:"blur(0px)"};
function presetTween(target,preset,{duration=.8,delay=0,stagger=0,cfg}={}){
  if (reduce || preset==="none" || !PRESETS[preset]) { gsap.set(target,{autoAlpha:1,clearProps:"transform,filter"}); return null; }
  const from=PRESETS[preset], to={}; Object.keys(from).forEach(k=>{ if (k in TO) to[k]=TO[k]; });
  return gsap.fromTo(target,from,{...to,duration,delay,stagger,ease:preset==="pop"?"back.out(2.2)":ease(cfg),clearProps:"filter",overwrite:true});
}
/* a service's colour on its icon (servicelook.js sets it.iconColor) */
const icColor=it=>/^#[\da-f]{3,8}$/i.test(it&&it.iconColor||"")?"color:"+it.iconColor:"";
function flowItemEl(cfg,flow,it,i){
  const kind=it.kind||"button";
  const b=h("button",{class:"fi k-"+kind,type:"button"});
  const iconMarkup = kind==="svg"?sanitizeSvg(it.svg):(it.icon?iconSvg(cfg,it.icon):"")||waIcon(cfg,it.action); // opens WhatsApp and has no icon of its own: the WhatsApp logo
  if (kind==="note"){
    /* Animated note: the icon draws itself and the label is written beside it in a handwriting font, with a scribbled underline. */
    b.append(h("span",{class:"ic note-ic",html:iconMarkup||iconSvg(cfg,"i-pen")||'<svg viewBox="0 0 24 24"><path d="M4 20l4-1 11-11-3-3L5 16z"/></svg>'}));
    const hand=h("span",{class:"hand"},h("span",{class:"hand-t",text:it.label||""}));
    if (it.dots) hand.append(h("span",{class:"hand-dots","aria-hidden":"true",html:"<i>.</i><i>.</i><i>.</i>"}));
    hand.append(svgEl('<svg class="scribble" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><path d="M2 6 C 18 2, 30 9, 46 5 S 76 2, 98 6"/></svg>'));
    b.append(hand); b.setAttribute("aria-label",plain(it.label)||"");
  } else if (kind==="icon"||kind==="svg"){
    b.innerHTML=`<span class="ic"${icColor(it)?` style="${icColor(it)}"`:""}>${iconMarkup||'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/></svg>'}</span>`;
    b.setAttribute("aria-label",plain(it.label)||"Item"); b.title=plain(it.label)||"";
  } else {
    if (it.showIndex && NUM.on && kind==="button") b.append(h("span",{class:"n",text:pad(i+1)}));
    if (iconMarkup){ b.classList.add("has-ic"); b.append(h("span",{class:"ic",html:iconMarkup,style:icColor(it)})); }
    b.append(document.createTextNode(plain(it.label)||""));
  }
  b.style.setProperty("--gi",String(i));
  return b;
}
/* ---------- flow designs: Row (default), Circle, Vertical timeline, Step path ----------
   The design only changes how the items are laid out and joined; what they do, their colours, size and animation stay.
   Circle: items around a ring, the middle shows the flow's own words, or the item under the pointer and its panel text.
   Timeline: items down a line, each with its panel text beside it. Step path: steps joined by a curved line that draws itself. */
const FLOW_DESIGNS=["row","orbit","timeline","path"];
function flowDesign(cfg,flow,design,el){
  const n=flow.items.length, details=flow.details!==false;
  el.style.setProperty("--n",String(Math.max(1,n)));
  if (design==="orbit"){
    const ring=svgEl('<svg class="fd-ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="49" pathLength="1"/></svg>');
    const hubT=h("b",{class:"fd-hub-t"}), hubD=h("span",{class:"fd-hub-d"}), hub=h("div",{class:"fd-hub","aria-live":"polite"},hubT,hubD);
    const rest=()=>{ hubT.textContent=plain(flow.center)||""; hubD.textContent=""; hub.classList.toggle("empty",!plain(flow.center)); };
    rest(); el.append(ring,hub);
    if (flow.spin && !reduce){ const tw=gsap.to(el,{"--spin":"360deg",duration:90,ease:"none",repeat:-1,onUpdate:()=>{ if (!el.isConnected) tw.kill(); }});
      el.addEventListener("pointerenter",()=>tw.pause()); el.addEventListener("pointerleave",()=>tw.resume()); el.addEventListener("focusin",()=>tw.pause()); }
    let pinned=-1;
    const say=(it)=>{ hubT.textContent=plain(it.label)||""; hubD.textContent=details?plain(it.detail)||"":""; hub.classList.remove("empty"); };
    return { item:(pr,b,it,i)=>{ b.addEventListener("pointerenter",()=>say(it)); b.addEventListener("focus",()=>say(it));
        const back=()=>{ if (pinned>=0) say(flow.items[pinned]); else rest(); }; b.addEventListener("pointerleave",back); b.addEventListener("blur",back); return []; },
      sep:()=>null, done:()=>{}, active:(i)=>{ pinned=i; if (flow.items[i]) say(flow.items[i]); }, ring, hub };
  }
  if (design==="timeline"){
    el.prepend(h("span",{class:"fd-line","aria-hidden":"true"},h("i")));
    return { item:(pr,b,it)=>{ const dot=h("span",{class:"fd-node","aria-hidden":"true"}); pr.prepend(dot);
        const d=details&&plain(it.detail)?h("p",{class:"fd-det",text:it.detail}):null; if (d) pr.append(d); return [dot,d]; },
      sep:()=>null, done:()=>{} };
  }
  /* path */
  return { item:(pr,b,it,i)=>{ const k=h("span",{class:"fd-step","aria-hidden":"true"},flow.numbers?h("b",{text:pad(i+1)}):h("i")); pr.prepend(k);
      const d=details&&plain(it.detail)?h("p",{class:"fd-det",text:it.detail}):null; if (d) pr.append(d); return [k,d]; },
    sep:(i)=>{ const up=i%2===0; return h("span",{class:"sep fd-link "+(up?"up":"down"),"aria-hidden":"true",
      html:'<svg viewBox="0 0 100 68" preserveAspectRatio="none"><path pathLength="1" d="'+(up?"M0 17 C 50 17, 50 51, 100 51":"M0 51 C 50 51, 50 17, 100 17")+'"/></svg>'}); },
    done:()=>{} };
}
/** The design's own entrance: the ring or the line draws itself, the curves between steps draw one after another. */
function designIn(cfg,ctl,delay,stagger,dur){
  if (reduce) return; const el=ctl.el, n=ctl.pairs.length;
  if (ctl.design==="orbit"){ const c=el.querySelector(".fd-ring circle"), hub=el.querySelector(".fd-hub");
    if (c) gsap.fromTo(c,{strokeDashoffset:1},{strokeDashoffset:0,duration:1.4+n*stagger,ease:"power2.inOut",delay});
    if (hub) gsap.fromTo(hub,{scale:.7,autoAlpha:0},{scale:1,autoAlpha:1,duration:.8,ease:"back.out(1.6)",delay:delay+.2}); }
  else if (ctl.design==="timeline"){ const l=el.querySelector(".fd-line i"); if (l) gsap.fromTo(l,{scaleY:0},{scaleY:1,duration:dur+n*Math.max(stagger,.12),ease:"power2.inOut",delay}); }
  else if (ctl.design==="path") ctl.seps.forEach((s,i)=>{ const p=s.querySelector("path"); if (p) gsap.fromTo(p,{strokeDashoffset:1},{strokeDashoffset:0,duration:.7,ease:"power2.inOut",delay:delay+(i+1)*Math.max(stagger,.12)+.15}); });
}
/* returns a controller; opts.onItem(i,item) replaces the default click action */
function renderFlow(cfg,flowId,opts={}){
  const flow=(cfg.flows||[]).find(f=>f.id===flowId);
  if (!flow) return null;
  const design=FLOW_DESIGNS.includes(flow.design)?flow.design:"row";
  const el=h("div",{class:"flow sz-"+(flow.size||"m")+(design!=="row"?" fd fd-"+design:""),role:"group","aria-label":flow.name||"Flow","data-flow":flow.id});
  const fc=flowColors(cfg,flow); setVar(el.style,"--flow-fg",fc.text||null); setVar(el.style,"--flow-sep",fc.sep||null); accentVars(el.style,fc.accent);
  [["--flow-on",fc.on],["--flow-bg",fc.bg],["--flow-bg-on",fc.bgOn],["--flow-bd",fc.border],["--flow-bd-on",fc.borderOn],["--flow-ic",fc.icon]].forEach(([k,v])=>setVar(el.style,k,v||null));
  const pairs=[], btns=[], seps=[], extras=[], n=flow.items.length;
  const D=design!=="row"?flowDesign(cfg,flow,design,el):null;
  flow.items.forEach((it,i)=>{
    const pr=h("span",{class:"pair"}), b=flowItemEl(cfg,flow,it,i);
    b.addEventListener("click",()=>{ if (opts.onItem) opts.onItem(i,it,b); else runAction(cfg,it.action,{flow,index:i}); });
    pr.append(b); pr.style.setProperty("--i",String(i));
    const ex=D?D.item(pr,b,it,i,n):[]; extras.push(ex);
    if (i<n-1){ const s=D?D.sep(i):sepEl(flow.separator||"dots3"); if (s){ pr.append(s); seps.push(s); } }
    el.append(pr); pairs.push(pr); btns.push(b);
  });
  if (D) D.done(pairs,btns);
  const ctl={flow,el,btns,seps,pairs,extras,design,
    setActive(i,{fill=false}={}){ btns.forEach((b,j)=>{ b.classList.toggle("is-active",j===i); b.classList.toggle("static-active",fill&&j===i); b.setAttribute("aria-pressed",j===i?"true":"false"); }); seps.forEach((s,j)=>s.classList.toggle("lit",j<i)); pairs.forEach((p,j)=>p.classList.toggle("past",j<=i)); if (D&&D.active) D.active(i); },
    play(extraDelay=0,at=null,stagger=null){ return animateFlow(cfg,ctl,extraDelay,at,stagger); }
  };
  return ctl;
}
/* ---------- timing (storytelling) ----------
   Sections and modals can carry timing:{eyebrow,title,text,media,flow,more,...}: the second each piece starts,
   counted from when the section comes into view or the modal opens. Empty = the built-in default. */
const TIMING_PARTS = { eyebrow:"Small line above the title", title:"Title", text:"Text", media:"Image or video", flow:"Flow", stagger:"Gap between flow items", detail:"Flow detail", more:"Button", duration:"Seconds on screen", first:"Before the first step", step:"Each step stays", change:"Picture change takes" };
function cue(t,key,def){ const v=t&&t[key]; return v===""||v==null||isNaN(+v)?def:Math.max(0,+v); }
function animateFlow(cfg,ctl,extraDelay=0,at=null,stagger=null){
  const a=flowAnim(cfg,ctl.flow);
  if (at!=null){ a.delay=at; extraDelay=0; }
  if (stagger!=null) a.stagger=stagger;
  if (reduce) return;
  if (ctl.design&&ctl.design!=="row") designIn(cfg,ctl,(+a.delay||0)+extraDelay,a.mode==="group"?0:(+a.stagger||0),+a.duration||.8);
  if (a.mode==="group"){ presetTween(ctl.el,a.preset,{duration:+a.duration||.8,delay:(+a.delay||0)+extraDelay,cfg}); return; }
  let seq=0;
  ctl.flow.items.forEach((it,i)=>{
    const unit=[ctl.btns[i], ctl.pairs[i].querySelector(".sep"), ...((ctl.extras&&ctl.extras[i])||[])].filter(Boolean);
    if (it.anim && it.anim.preset){
      presetTween(unit,it.anim.preset,{duration:+it.anim.duration||.8,delay:(+a.delay||0)+extraDelay+(+it.anim.delay||0)+seq*(+a.stagger||0),cfg});
    } else {
      presetTween(unit,a.preset,{duration:+a.duration||.8,delay:(+a.delay||0)+extraDelay+seq*(+a.stagger||0),cfg});
    }
    if ((it.kind||"button")==="note") noteIn(cfg,ctl.btns[i],(+a.delay||0)+extraDelay+(a.mode==="group"?0:seq*(+a.stagger||0))+.25);
    seq++;
  });
}
/** The note item's drawing: icon strokes draw in, the words are written left to right (right to left in Arabic), then the underline. */
function noteIn(cfg,btn,delay=0){
  if (!btn || reduce) return;
  const shapes=$$(".note-ic svg path,.note-ic svg circle,.note-ic svg line,.note-ic svg polyline,.note-ic svg polygon,.note-ic svg rect,.note-ic svg ellipse",btn);
  shapes.forEach(x=>x.setAttribute("pathLength","1"));
  const t=$(".hand-t",btn), sc=$(".scribble path",btn), dots=$$(".hand-dots i",btn), rtl=LANG.cur==="ar"||document.documentElement.dir==="rtl";
  if (sc) sc.setAttribute("pathLength","1");
  const n=Math.max(4,(t&&t.textContent.length)||6), tl=gsap.timeline({delay});
  if (shapes.length) tl.fromTo(shapes,{strokeDasharray:1,strokeDashoffset:1},{strokeDashoffset:0,duration:.9,ease:"power2.inOut",stagger:.12},0);
  if (t) tl.fromTo(t,{clipPath:rtl?"inset(-20% 0 -20% 100%)":"inset(-20% 100% -20% 0)"},{clipPath:"inset(-20% 0% -20% 0%)",duration:Math.min(2.2,.09*n+.3),ease:"power1.inOut"},.35);
  if (sc) tl.fromTo(sc,{strokeDasharray:1,strokeDashoffset:1},{strokeDashoffset:0,duration:.6,ease:"power2.out"},">-0.1");
  if (dots.length) tl.add(gsap.fromTo(dots,{autoAlpha:.15},{autoAlpha:1,duration:.4,stagger:.18,repeat:-1,yoyo:true,ease:"sine.inOut"}),">");
  const ic=$(".note-ic",btn); if (ic) tl.add(gsap.to(ic,{rotate:-8,y:-1.5,duration:1.4,ease:"sine.inOut",repeat:-1,yoyo:true,transformOrigin:"50% 80%"}),">");
  return tl;
}
/* ---------- flow blocks: a flow with panels ----------
   display "row": items run their own action. "tabs": each item switches the visible panel. "reveal": each item reveals its own
   part of the section (the parts stay once revealed). A panel shows the item's label, detail text, an optional image and,
   when the item has an action, a button that runs it (open a modal, go to a page or a labelled section, ...). */
function flowBlock(cfg,flowId,{display="",onAction=null}={}){
  const flow=(cfg.flows||[]).find(f=>f.id===flowId); if (!flow) return null;
  const mode=display||flow.display||"row";
  if (mode!=="tabs"&&mode!=="reveal") return renderFlow(cfg,flowId);
  const box=h("div",{class:"fblock fb-"+mode,"data-flow":flow.id}), stage=h("div",{class:"fb-panels"+(mode==="reveal"?" n"+Math.min(4,flow.items.length):""),"aria-live":"polite"});
  const act=(it)=>{ if (onAction) onAction(it); else runAction(cfg,it.action); };
  const panel=(it,i)=>{ const go=it.action&&it.action.type&&it.action.type!=="none";
    const p=h("div",{class:"fb-panel"+(it.media?" has-media":""),"data-i":String(i),role:mode==="tabs"?"tabpanel":"region","aria-label":it.label||""});
    if (it.media){ const mb=mediaBox(cfg,it.media,{ratio:16/10,res:900}); mb.classList.add("fb-media"); p.append(mb); }
    const tx=h("div",{class:"fb-txt"},h("small",{class:"mono",text:it.label||""}),it.detail?richText("p",{},it.detail):null);
    if (go) tx.append(h("button",{class:"more",type:"button",html:waIcon(cfg,it.action)+esc(it.ctaLabel||ui("Explore"))+ARROW_SVG,onclick:()=>act(it)}));
    p.append(tx); return p; };
  let cur=-1; const done=new Set(), panels=[];
  const fl=renderFlow(cfg,flowId,{onItem:(i)=>show(i,true)});
  function show(i,anim){
    const it=flow.items[i]; if (!it) return;
    if (mode==="tabs"){
      if (i===cur) return; const old=stage.firstElementChild, nx=panel(it,i), dir=i>cur?1:-1; cur=i; fl.setActive(i,{fill:true});
      if (!anim||reduce){ stage.textContent=""; stage.append(nx); return; }
      stage.style.minHeight=stage.offsetHeight+"px";
      const tl=gsap.timeline({onComplete:()=>{ stage.style.minHeight=""; }});
      if (old) tl.to(old,{clipPath:dir>0?"inset(0 100% 0 0)":"inset(0 0 0 100%)",autoAlpha:0,duration:.45,ease:"power3.in",onComplete:()=>old.parentNode&&old.parentNode.removeChild(old)});
      tl.add(()=>stage.append(nx)).fromTo(nx,{clipPath:dir>0?"inset(0 0 0 100%)":"inset(0 100% 0 0)"},{clipPath:"inset(0 0% 0 0%)",duration:.8,ease:ease(cfg)})
        .fromTo($$(".fb-txt > *",nx),{y:14,autoAlpha:0},{y:0,autoAlpha:1,duration:.55,stagger:.07,ease:"power3.out"},"<.2");
      const img=$(".fb-media > *",nx); if (img) tl.fromTo(img,{scale:1.18},{scale:1,duration:1.4,ease:"expo.out"},"<");
      return;
    }
    /* reveal: the part opens from the item that was clicked, through a growing circle mask */
    fl.setActive(i,{fill:true}); fl.btns[i].classList.add("is-done");
    const slot=panels[i]; if (!slot||done.has(i)){ if (slot&&anim&&!reduce) gsap.fromTo(slot,{scale:.98},{scale:1,duration:.5,ease:"back.out(3)"}); return; }
    done.add(i); const nx=panel(it,i); slot.textContent=""; slot.append(nx); slot.classList.remove("is-locked");
    if (!anim||reduce) return;
    const r=fl.btns[i].getBoundingClientRect(), s=slot.getBoundingClientRect(), cx=Math.round(r.left+r.width/2-s.left), cy=Math.round(r.top+r.height/2-s.top);
    gsap.timeline().fromTo(nx,{clipPath:`circle(0px at ${cx}px ${cy}px)`},{clipPath:`circle(${Math.round(Math.hypot(s.width,s.height)+Math.hypot(cx,cy))}px at ${cx}px ${cy}px)`,duration:1.1,ease:"expo.out",clearProps:"clipPath"})
      .fromTo($$(".fb-txt > *",nx),{y:16,autoAlpha:0},{y:0,autoAlpha:1,duration:.6,stagger:.08,ease:"power3.out"},.25);
  }
  if (mode==="reveal") flow.items.forEach((it,i)=>{ const slot=h("div",{class:"fb-slot is-locked",role:"button",tabindex:"0","aria-label":it.label||""},h("span",{class:"fb-lock",html:'<svg viewBox="0 0 16 16"><path d="M8 3v10M3 8h10"/></svg>'}),h("span",{class:"mono",text:it.label||""}));
    const open=()=>{ if (slot.classList.contains("is-locked")) show(i,true); };
    slot.addEventListener("click",open); slot.addEventListener("keydown",e=>{ if (e.key==="Enter"||e.key===" "){ e.preventDefault(); open(); } }); stage.append(slot); panels.push(slot); });
  box.append(fl.el,stage);
  if (mode==="tabs") show(0,false);
  return {...fl, el:box, flowEl:fl.el, show};
}

/* ---------- actions ---------- */
function runAction(cfg,action,ctx={}){
  if (!action || !action.type || action.type==="none") return;
  if (action.type==="modal"&&action.target===QUOTE_POPUP) action=quotePlace(cfg)||action; // "Request a quote" on a site without that pop-up: its quote page (templatefit.js)
  if (action.type==="modal") openModal(cfg,action.target,{...ctx,section:action.section||""});
  else if (action.type==="page"){
    if (action.brief&&handBrief(cfg,action)) return; // Request a quote: the brief form is on this page (needs.js)
    // In a client proposal, pages it includes open inside it; other pages open on the full website in a new tab.
    const t=(cfg.__pageMap&&cfg.__pageMap[action.target])||action.target;
    if (!(cfg.pages||[]).some(p=>p.id===t)){ if (cfg.__proposal&&Site.forOpen) Site.forOpen(action.target+(action.section?"/"+action.section:"")); return; }
    if (action.section) goSection(cfg,t,action.section); else if (Site.leaveSpot&&(location.hash.slice(1)||cfg.site.homePage)===t) Site.leaveSpot(); /* a Spotlight page shown at this same address */ else location.hash=t; }
  else if (action.type==="slide"){ ctx.goSlide && ctx.goSlide((parseInt(action.target,10)||1)-1); }
  else if (action.type==="post"){ const p=(cfg.posts||[]).find(x=>x.id===action.target); if (!p) return; const to="post/"+encodeURIComponent(p.slug||p.id); if (cfg.__proposal&&Site.forOpen) Site.forOpen(to); else location.hash=to; }
  else if (action.type==="doc"){ const m=mediaItem(cfg,action.target); const u=m?(/^https:\/\//i.test(m.link||"")?m.link:mediaUrl(m)):""; if (u){ const a=h("a",{href:u,target:"_blank",rel:"noopener"}); document.body.append(a); a.click(); a.remove(); } }
  else if (action.type==="url"){ const u=String(action.target||""); if (/^https:\/\//i.test(u)){ const a=h("a",{href:u,target:"_blank",rel:"noopener"}); document.body.append(a); a.click(); a.remove(); } }
  /* Call, WhatsApp, email (contact.js); the site menu and back to the top (used most by the phone bottom menu) */
  else if (action.type==="call"||action.type==="email"){ const u=contactHref(action,cfg); if (u) location.href=u; }
  else if (action.type==="whatsapp"){ const u=contactHref(action,cfg); if (u){ const a=h("a",{href:u,target:"_blank",rel:"noopener"}); document.body.append(a); a.click(); a.remove(); } }
  else if (action.type==="menu") dispatchEvent(new CustomEvent("dorma:menu"));
  else if (action.type==="top") scrollTo({top:0,behavior:reduce?"auto":"smooth"});
}
function buttonEl(cfg,btn,cls="more"){
  if (!btn || !btn.label) return null;
  const b=h("button",{class:cls,type:"button",html:waIcon(cfg,btn.action)+esc(btn.label)+ARROW_SVG});
  b.addEventListener("click",()=>runAction(cfg,btn.action)); return b;
}
/* Numbering (01, 02 ... counters, badges, step labels) shows only when Site → Show numbering is on. */
const NUM={on:false};
const pn=i=>NUM.on?pad(i):"";
function eyebrowEl(num,text){ if (!NUM.on) num=""; if (!num && !text) return null; const p=h("p",{class:"eyebrow"}); if (num) p.append(h("b",{text:num})); if (text) p.append(text); return p; }
function emphasize(text){ return esc(text).replace(/\*([^*]+)\*/g,"<em>$1</em>"); }
/** A long text on the site: plain text shows exactly as before (as `tag`, with *highlight* when emph is on); text with
    formatting marks (**bold**, ## title, - bullets… see richtext.js) becomes a <div class="rich"> with safe markup. */
function richText(tag,attrs,text,{emph=false}={}){
  const t=plain(text);
  if (!isRich(t)) return h(tag,{...attrs,...(emph?{html:emphasize(t)}:{text:t})});
  return h("div",{...attrs,class:((attrs&&attrs.class)||"")+" rich",html:richHtml(t)});
}

/* ---------- text reveal ---------- */
function splitTitle(el,text,mode){
  el.textContent=""; el.setAttribute("aria-label",text); el.classList.add("split-chars");
  const words=String(text).split(" ");
  words.forEach((w,wi)=>{
    const ws=h("span",{class:"w","aria-hidden":"true"});
    if (mode==="chars") for (const ch of w) ws.append(h("span",{class:"c",text:ch}));
    else ws.append(h("span",{class:"wi",text:w}));
    el.append(ws); if (wi<words.length-1) el.append(" ");
  });
  return $$(".c,.wi",el);
}
/* "Line by line": GSAP SplitText finds the lines as the browser wraps them (Arabic too) and each line rises out of a mask. */
let splitReady=false;
function splitLines(el,text){
  if (!splitReady){ gsap.registerPlugin(SplitText); splitReady=true; }
  el.textContent=text; el.setAttribute("aria-label",text); el.classList.add("split-chars","split-lines");
  const st=SplitText.create(el,{type:"lines",mask:"lines",linesClass:"ln",aria:"none"});
  st.lines.forEach(l=>l.setAttribute("aria-hidden","true"));
  return st.lines;
}
function revealTitle(cfg,el,text,delay=0){
  let mode=cfg.motion.titleReveal; if (mode==="chars" && LANG.cur==="ar") mode="words";
  if (reduce){ el.textContent=text; return gsap.timeline(); }
  if (mode==="lines"){ const lines=splitLines(el,text); return gsap.timeline({delay}).fromTo(lines,{yPercent:110},{yPercent:0,duration:1.1,ease:ease(cfg),stagger:.12}); }
  if (mode==="fade"||mode==="blur"){ el.textContent=text; el.classList.remove("split-chars");
    return gsap.timeline({delay}).fromTo(el,{y:24,autoAlpha:0,filter:mode==="blur"?"blur(14px)":"blur(0px)"},{y:0,autoAlpha:1,filter:"blur(0px)",duration:1.1,ease:ease(cfg)}); }
  const parts=splitTitle(el,text,mode);
  return gsap.timeline({delay}).fromTo(parts,{yPercent:115,rotate:mode==="chars"?6:3},{yPercent:0,rotate:0,duration:1.1,ease:ease(cfg),stagger:mode==="chars"?.022:.07});
}

/* ---------- prose (blog posts and text articles) ----------
   A small, safe subset of Markdown. Everything is escaped first; only these patterns become markup:
   blank line = new paragraph, "## " / "### " headings, "- " lists, "> " quotes,
   **bold**, *italic*, [text](https://link), and [[media-id|caption]] to place a library image or video. */
function inlineMd(t){
  return esc(t)
    .replace(/\*\*([^*]+)\*\*/g,"<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g,"<em>$1</em>")
    .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g,(m,a,u)=>`<a href="${u}" target="_blank" rel="noopener">${a}</a>`);
}
function renderProse(cfg,text){
  const out=h("div",{class:"prose"});
  String(text||"").replace(/\r/g,"").split(/\n{2,}/).forEach(block=>{
    const b=block.trim(); if (!b) return;
    /* a button between paragraphs: [[button:Label|https://…]] or [[button:Label|page-id]] (Create an article → insert a button) */
    const btn=/^\[\[button:([^|\]]*)\|([^\]]*)\]\]$/.exec(b);
    if (btn){ const label=btn[1].trim(), to=btn[2].trim(), action=/^https:\/\//i.test(to)?{type:"url",target:to}:(cfg.pages||[]).some(p=>p.id===to)?{type:"page",target:to}:null;
      const el=action&&buttonEl(cfg,{label,action},"more"); if (el) out.append(h("p",{class:"prose-cta"},el)); return; }
    const media=/^\[\[([\w-]+)(?:\|([^\]]*))?\]\]$/.exec(b);
    if (media){ const fig=h("figure",{},mediaBox(cfg,media[1],{ratio:16/9,res:1280})); if (media[2]&&captionShown(cfg,media[1])) fig.append(h("figcaption",{class:"mono",text:media[2]})); out.append(fig); return; }
    const head=/^(#{2,3}) (.+)$/.exec(b);
    if (head){ out.append(h(head[1].length===2?"h2":"h3",{html:inlineMd(head[2])})); return; }
    const lines=b.split("\n");
    if (lines.every(l=>/^\d{1,3}[.)] /.test(l))){ const ol=h("ol"); lines.forEach(l=>ol.append(h("li",{html:inlineMd(l.replace(/^\d{1,3}[.)] /,""))}))); out.append(ol); return; }
    if (lines.every(l=>/^- /.test(l))){ const ul=h("ul"); lines.forEach(l=>ul.append(h("li",{html:inlineMd(l.slice(2))}))); out.append(ul); return; }
    if (lines.every(l=>/^> ?/.test(l))){ out.append(h("blockquote",{html:inlineMd(lines.map(l=>l.replace(/^> ?/,"")).join(" "))})); return; }
    out.append(h("p",{html:lines.map(inlineMd).join("<br>")}));
  });
  return out;
}
const fmtDate=d=>{ const t=Date.parse(d); return isNaN(t)?"":new Date(t).toLocaleDateString(LANG.cur==="ar"?"ar-u-nu-latn":"en-GB",{day:"numeric",month:"short",year:"numeric"}); };
const categoryLabel=(cfg,id)=>plain(((cfg.categories||[]).find(c=>c.id===id)||{}).label)||"";

export { modelThumb, modelTone, LOGO_PLACES, SILVER_PRESETS, LOGO_DEFAULTS, LOGO_SIZES, cleanLogoSvg, svgDataUrl, versionUrl, logoVersionUrl, silverCss, logoFor, logoHtml, logoNode, siteMode, setSiteMode, storedMode, deviceMode, lightLogoUrl, BUILTIN_LOGO_COLOUR, loadFonts, sectionVars, modalVars, modalLook, flowBlock, noteIn, hexOk, accentVars, headerVars, flowColors, flowAnim, slideLook, setVar, ui, LANGS, LANG, isTx, txt, plain, siteLangs, pickLang, forceLang, setLang, setDocLang, localize, NUM, pn, TIMING_PARTS, cue, BUILTIN_LOGO_WHITE, brandLogoUrl, libPathOk, libraryUrl, inlineMd, renderProse, fmtDate, categoryLabel, $, $$, pad, clone, uid, esc, reduce, setReduce, forceMotion, deviceReduce, h, ARROW_SVG, svgEl, SVG_TAGS, SVG_ATTRS, sanitizeSvg, iconSvg, hexRgb, rgba, applyTheme, EASES, ease, ioEase, sceneCache, sceneCanvas, mediaItem, mediaUrl, mediaNode, SHOWN, isMoving, mediaBox, OV_BLENDS, overlayFor, overlayCss, overlayEl, sepEl, captionEl, captionShown, captionFor, PRESETS, TO, presetTween, flowItemEl, renderFlow, animateFlow, runAction, buttonEl, eyebrowEl, emphasize, richText, splitTitle, revealTitle };
