/* ================= SOCIAL › CAROUSEL POSTS =================
   Multi-slide posts made from a flow, a slider (hero carousel or news slider), a blog post's headings or a section's
   items: a cover, one slide per step, and an end slide. Each slide is drawn as a picture (Instagram and Facebook swipe
   posts) and all of them go into one PDF (a LinkedIn document carousel). Drawn in the browser, saved to the Library.
   Settings live in the social plan (maker.carousel). No DOM code here (tests/carousel.test.ts); the screen and the
   drawing are in carouselpanel.js. jpegPdf writes the PDF itself, so no PDF library is needed. */
import { inLang, stripMd, socialSources, postLink, firstSentence, shorten } from './social';
import { cleanLinks } from './planlink';
import { storySources, LAYOUTS, LOGO_SPOTS, STYLES, edgeSpaceOf, TEXT_X, TEXT_Y } from './maker';

const isObj = v => v && typeof v==="object" && !Array.isArray(v);
const T = (en="",ar="") => ({en,ar});
const tx = v => isObj(v) ? { en:String(v.en??""), ar:String(v.ar??"") } : { en:typeof v==="string"?v:"", ar:"" };
const oneOf = (v,list,d) => list.some(x=>x[0]===v) ? v : d;
const clamp = (v,lo,hi,d) => { const n=+v; return Number.isFinite(n)?Math.max(lo,Math.min(hi,n)):d; };

/** Slide sizes: [key, label, width, height]. 4:5 shows biggest in the Instagram feed; LinkedIn documents take both. */
const CAROUSEL_SIZES = [["portrait","Portrait 4:5 · 1080×1350",1080,1350],["square","Square 1:1 · 1080×1080",1080,1080]];
/** Pictures on the slides. */
const PICTURE_USE = [["each","Each slide's own picture (the cover's when it has none)"],["cover","Only on the cover and end slides"],["none","No pictures, words on the colour"]];
const NUMBERS = [["count","02 / 07"],["step","Step 2"],["none","No numbers"]];

const CAROUSEL_DEFAULTS = {
  size:"portrait", lang:"en", style:"site", custom:{ bg:"#0b1630", bg2:"#16224a", text:"#ffffff", accent:"#ffcb08" }, logo:"auto", logoSize:1, edgeSpace:1, overlays:true,
  coverLayout:"poster", stepLayout:"split", endLayout:"bold", pictures:"each", numbers:"count", logoSpot:"tr",
  dots:true, swipe:T("Swipe","اسحب"), cover:true, end:true,
  source:"", name:"", slides:[]          // [{ role:"cover"|"step"|"end", title{en,ar}, text{en,ar}, image }]
};

function normalizeSlide(s){ s=isObj(s)?s:{}; return { role:["cover","step","end"].includes(s.role)?s.role:"step", title:tx(s.title), text:tx(s.text), image:typeof s.image==="string"?s.image:"" }; }
/** The captions, networks and day of these slides, with the calendar entries they were planned as (planlink.js). */
function postOf(p){ p=isObj(p)?p:{}; const str=v=>typeof v==="string"?v:""; return { captions:isObj(p.captions)?p.captions:{}, nets:isObj(p.nets)?p.nets:{}, date:str(p.date), time:str(p.time), ...cleanLinks(p) }; }
function normalizeCarousel(c){
  const D=CAROUSEL_DEFAULTS; c=isObj(c)?c:{};
  return { size:oneOf(c.size,CAROUSEL_SIZES,D.size), lang:c.lang==="ar"?"ar":"en", style:STYLES[c.style]?c.style:D.style, custom:{...D.custom,...(isObj(c.custom)?c.custom:{})},
    logo:typeof c.logo==="string"&&c.logo?c.logo:"auto", logoSize:clamp(c.logoSize,.4,2.5,1), edgeSpace:edgeSpaceOf(c), overlays:c.overlays!==false,
    textX:oneOf(c.textX,TEXT_X,'auto'), textY:oneOf(c.textY,TEXT_Y,'auto'),
    coverLayout:oneOf(c.coverLayout,LAYOUTS,D.coverLayout), stepLayout:oneOf(c.stepLayout,LAYOUTS,D.stepLayout), endLayout:oneOf(c.endLayout,LAYOUTS,D.endLayout),
    pictures:oneOf(c.pictures,PICTURE_USE,D.pictures), numbers:oneOf(c.numbers,NUMBERS,D.numbers), logoSpot:oneOf(c.logoSpot,LOGO_SPOTS,D.logoSpot),
    dots:c.dots!==false, swipe:isObj(c.swipe)?tx(c.swipe):{...D.swipe}, cover:c.cover!==false, end:c.end!==false,
    source:typeof c.source==="string"?c.source:"", name:String(c.name||""), slides:(Array.isArray(c.slides)?c.slides:[]).map(normalizeSlide).slice(0,20),
    post:postOf(c.post) };
}
/* ---------- other swipe pictures without losing these ---------- */
const clone=v=>JSON.parse(JSON.stringify(v));
/** True when these slides are somebody's work: not simply what their source gives, or with captions of their own. */
function swipeEdited(plan,C,src){
  if (!C||!C.slides||!C.slides.length) return false;
  if (Object.values((C.post||{}).captions||{}).some(c=>c&&(c.en||c.ar))) return true;
  return !src||JSON.stringify(C.slides.map(normalizeSlide))!==JSON.stringify(slidesFor(plan,src,{cover:C.cover,end:C.end}).map(normalizeSlide));
}
/** Keeps the slides that are open before others take their place (maker.lastCarousel). Untouched ones never push out a kept set. */
function keepSwipe(maker,plan,C,src){ if (!swipeEdited(plan,C,src)) return false; maker.lastCarousel=clone(C); return true; }
/** Other slides in the same object, since the screen holds on to it. */
function putSwipe(C,next){ const n=normalizeCarousel(clone(next)); Object.keys(C).forEach(k=>delete C[k]); return Object.assign(C,n); }
/** No slides yet; the look stays. */
const emptySwipe=C=>putSwipe(C,{ ...C, source:"", name:"", slides:[], post:{} });
/** The slides before; the ones open now take their place when they are worth keeping. */
function bringBackSwipe(maker,plan,C,src){ if (!isObj(maker.lastCarousel)) return false; const back=maker.lastCarousel; maker.lastCarousel=null; keepSwipe(maker,plan,C,src); putSwipe(C,back); return true; }
/** What a set of slides is called on the screen. */
const swipeLabel=(C,lang="en")=>{ const t=C&&C.slides&&C.slides[0]&&C.slides[0].title||{}; return (C&&C.name)||t[lang]||t.en||t.ar||"Swipe pictures"; };

/** What the captions of these slides are about: the thing they came from, or the slides' own words when it is gone or was made by hand. */
function captionSource(cfg,C){
  const found=C.source?socialSources(cfg).find(s=>s.key===C.source):null; if (found) return found;
  const cover=C.slides.find(s=>s.role==="cover")||C.slides[0]||{}, src=carouselSources(cfg).find(s=>s.key===C.source);
  return { key:C.source||"", type:"carousel", label:C.name||"Swipe pictures", topic:"service", cats:[], title:tx(cover.title), summary:tx(cover.text), image:cover.image||"", link:src?src.link:"",
    points:C.slides.filter(s=>s.role==="step").map(s=>tx(s.title)).filter(t=>t.en||t.ar) };
}

/* ---------- what a carousel can be made from ---------- */
/** Flows, hero carousels and news sliders (each slide or step), then blog posts with headings and sections with items.
    Each: { key, kind, group, label{en,ar}, title{en,ar}, summary{en,ar}, image, link, steps:[{title,text,image}] } */
function carouselSources(cfg){
  const out=[], seen=new Set();
  const social=new Map(socialSources(cfg).map(s=>[s.key,s]));
  storySources(cfg).forEach(st=>{
    const fs=st.kind==="flow"||st.ad?social.get(st.key):null; // an ads only carousel's cover uses its first slide (social.js)
    const first=st.slides[0]||{}, pg=(cfg.pages||[]).find(p=>p&&p.id===st.page);
    /* a slider's cover says what the visitor sees: the page's title (the slider's own name is only for the studio) */
    const pageTitle=pg?{ en:stripMd(inLang(pg.title,"en")), ar:stripMd(inLang(pg.title,"ar")) }:null;
    out.push({ key:st.key, kind:st.kind, group:st.group, label:{...st.label},
      title:fs?{...fs.title}:st.kind==="news"?{ en:"News", ar:"الأخبار" }:pageTitle&&(pageTitle.en||pageTitle.ar)?pageTitle:{...st.label}, summary:fs?{...fs.summary}:{...(first.text||T())},
      image:(fs&&fs.image)||first.image||"", link:fs?fs.link:st.page||"",
      steps:st.slides.map(x=>({ title:{...x.title}, text:{...(x.text||T())}, image:x.image||"" })) });
    seen.add(st.key);
  });
  social.forEach(s=>{
    if (seen.has(s.key)||s.type==="flow"||s.placeholder||(s.slides||[]).length<2) return;
    out.push({ key:s.key, kind:s.type, group:s.type==="post"?"Blog posts (headings)":"Sections (items)", label:{ en:s.label, ar:s.title.ar||"" },
      title:{...s.title}, summary:{...s.summary}, image:s.image||"", link:s.link,
      steps:s.slides.map(x=>({ title:{...x.title}, text:{...x.text}, image:"" })) });
  });
  return out;
}

/** The slides for a source, in both languages: a cover, one per step (up to the social plan's most), an end slide. */
function slidesFor(S,src,{cover=true,end=true,max=null}={}){
  const C=(S&&S.carousel)||{}, most=Math.max(2,Math.min(20,+(max??C.max)||10));
  const ends=(cover?1:0)+(end?1:0), steps=src.steps.filter(x=>x.title&&(x.title.en||x.title.ar)).slice(0,Math.max(1,most-ends));
  const out=[];
  if (cover) out.push({ role:"cover", title:{...src.title}, text:{ en:shorten(firstSentence(stripMd(src.summary.en||"")),160), ar:shorten(firstSentence(stripMd(src.summary.ar||"")),160) }, image:src.image||"" });
  steps.forEach(x=>out.push({ role:"step", title:{...x.title}, text:{ en:shorten(stripMd(x.text.en||""),220), ar:shorten(stripMd(x.text.ar||""),220) }, image:x.image||"" }));
  if (end){ const link=postLink(S||{},src.link,"").replace(/^https?:\/\//,"").replace(/\/$/,"");
    out.push({ role:"end", title:{ en:inLang(C.end,"en")||"Ready to start? Request a quote.", ar:inLang(C.end,"ar")||"جاهز للبدء؟ اطلب عرض سعر." }, text:{ en:link, ar:link }, image:"" }); }
  return out;
}

/** Number shown on a slide: "02 / 07" or "Step 2" (steps only; the cover and end slide have none). */
function slideNumber(C,slides,i,lang){
  const s=slides[i]; if (!s||s.role!=="step"||C.numbers==="none") return "";
  const steps=slides.filter(x=>x.role==="step"), n=steps.indexOf(s)+1;
  if (C.numbers==="step") return (lang==="ar"?"الخطوة ":"Step ")+n;
  const pad=x=>String(x).padStart(2,"0"); return pad(n)+" / "+pad(steps.length);
}
/** The picture a slide uses, by the "Pictures on the slides" choice. */
function slideImage(C,slides,i){
  const s=slides[i]; if (!s||C.pictures==="none") return "";
  const cover=(slides.find(x=>x.role==="cover")||{}).image||"";
  if (s.role==="cover") return s.image||"";
  if (s.role==="end") return s.image||(C.pictures==="cover"?cover:"");
  return C.pictures==="each"?(s.image||cover):"";
}
const layoutFor = (C,role) => role==="cover"?C.coverLayout:role==="end"?C.endLayout:C.stepLayout;

/* ---------- the PDF (LinkedIn document carousel) ----------
   One page per slide, each page a JPEG at the slide's size (DCTDecode, so the JPEG bytes go in as they are). */
const enc = s => new TextEncoder().encode(s);
/** Reads a JPEG's width and height (start-of-frame marker). */
function jpegSize(b){
  if (!(b&&b[0]===0xFF&&b[1]===0xD8)) return null;
  let i=2;
  while (i+9<b.length){
    if (b[i]!==0xFF){ i++; continue; }
    const m=b[i+1], len=(b[i+2]<<8)|b[i+3];
    if (m>=0xC0&&m<=0xCF&&m!==0xC4&&m!==0xC8&&m!==0xCC) return { h:(b[i+5]<<8)|b[i+6], w:(b[i+7]<<8)|b[i+8], gray:b[i+9]===1 };
    i+=2+len;
  }
  return null;
}
const pdfStr = s => "("+String(s||"").replace(/[^\x20-\x7e]/g,"").replace(/([\\()])/g,"\\$1")+")";
/** A PDF with one JPEG per page. pages: [{ bytes:Uint8Array }]; the page is the picture's size in points (1 px = 0.75 pt). */
function jpegPdf(pages,{ title="" }={}){
  const objs=[], parts=[], offs=[]; let len=0;
  const push=x=>{ const b=typeof x==="string"?enc(x):x; parts.push(b); len+=b.length; };
  const kids=[];
  pages.forEach((p,i)=>{ const sz=jpegSize(p.bytes); if (!sz) throw new Error("Slide "+(i+1)+" is not a JPEG picture.");
    const img=3+i*3, page=img+1, content=img+2, W=+(sz.w*.75).toFixed(2), H=+(sz.h*.75).toFixed(2);
    const draw=`q ${W} 0 0 ${H} 0 0 cm /Im0 Do Q`;
    objs[img]={ head:`<< /Type /XObject /Subtype /Image /Width ${sz.w} /Height ${sz.h} /ColorSpace /${sz.gray?"DeviceGray":"DeviceRGB"} /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.bytes.length} >>`, stream:p.bytes };
    objs[page]={ head:`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 ${img} 0 R >> >> /Contents ${content} 0 R >>` };
    objs[content]={ head:`<< /Length ${draw.length} >>`, stream:enc(draw) };
    kids.push(page+" 0 R"); });
  objs[1]={ head:`<< /Type /Catalog /Pages 2 0 R >>` };
  objs[2]={ head:`<< /Type /Pages /Kids [${kids.join(" ")}] /Count ${kids.length} >>` };
  const info=objs.length; objs[info]={ head:`<< /Title ${pdfStr(title)} /Producer (Dorma studio) >>` };
  push("%PDF-1.4\n"); push(new Uint8Array([37,226,227,207,211,10]));   // binary marker line: tells readers the file holds binary data
  for (let n=1;n<objs.length;n++){ const o=objs[n]; offs[n]=len; push(n+" 0 obj\n"+o.head);
    if (o.stream){ push("\nstream\n"); push(o.stream); push("\nendstream"); } push("\nendobj\n"); }
  const xref=len, rows=["0000000000 65535 f "]; for (let n=1;n<objs.length;n++) rows.push(String(offs[n]).padStart(10,"0")+" 00000 n ");
  push(`xref\n0 ${objs.length}\n${rows.join("\n")}\ntrailer\n<< /Size ${objs.length} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const out=new Uint8Array(len); let k=0; parts.forEach(b=>{ out.set(b,k); k+=b.length; }); return out;
}

export { CAROUSEL_SIZES, PICTURE_USE, NUMBERS, CAROUSEL_DEFAULTS, normalizeCarousel, swipeEdited, keepSwipe, putSwipe, emptySwipe, bringBackSwipe, swipeLabel, carouselSources, captionSource, slidesFor, slideNumber, slideImage, layoutFor, jpegSize, jpegPdf };
