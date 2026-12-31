/* ================= SOCIAL › WHAT ONE POST MAKES =================
   Pick a news post, a blog post, a project or any page or section, press one button, and get everything for it:
   a picture for each network at its own size (Instagram square and story included), a caption for each network
   in English and Arabic (written with AI, or from the site's own words), and a short video (vertical for Reels and
   Stories). Then everything is saved to the Library and Social › Saved, and can be planned in the calendar.
   The settings (which pictures, their templates, the video, the colours) are in the social plan and edited in
   Make a post. This file has no DOM code (tests/socialtools.test.ts); the screen is postpanel.js, the post itself onepost.js. */
import { socialSources, firstSentence, shorten, inLang, stripMd, postLink, FORMATS } from './social';
import { isGreeting } from './occasions';
import { LAYOUTS, LOGO_SPOTS, STYLES, VIDEO_SIZES, VIDEO_LAYOUTS, SLIDE_ANIMS, LIMITS, edgeSpaceOf } from './maker';

const isObj = v => v && typeof v==="object" && !Array.isArray(v);
const T = (en="",ar="") => ({en,ar});
const tx = v => isObj(v) ? { en:String(v.en??""), ar:String(v.ar??"") } : { en:typeof v==="string"?v:"", ar:"" };
const oneOf = (v,list,d) => list.some(x=>x[0]===v) ? v : d;
const clamp = (v,lo,hi,d) => { const n=+v; return Number.isFinite(n)?Math.max(lo,Math.min(hi,n)):d; };
const NETS = ["linkedin","facebook","instagram"];

/** The pictures one click makes, in order. Each: network, size, template (layout) and logo spot. */
const QUICK_PICTURES = [
  { id:"q-li",  on:true, net:"linkedin",  format:"landscape", layout:"band",   logoSpot:"tr" },
  { id:"q-fb",  on:true, net:"facebook",  format:"landscape", layout:"full",   logoSpot:"tr" },
  { id:"q-ig",  on:true, net:"instagram", format:"square",    layout:"split",  logoSpot:"bc" },
  { id:"q-igs", on:true, net:"instagram", format:"story",     layout:"poster", logoSpot:"tc" }
];
/** What the small line above the title says. */
const EYEBROWS = [["kind","News, the post's category or the page's name"],["none","Nothing"]];
const CAPTION_WAYS = [["ai","Write them with AI (from the site's words if AI isn't ready)"],["site","From the site's words (no AI)"]];
const VIDEO_LANGS = [["first","The site's first language"],["each","One video in each language"]];

const QUICK_DEFAULTS = {
  style:"site", custom:{ bg:"#0b1630", bg2:"#16224a", text:"#ffffff", accent:"#ffcb08" }, logo:"auto", logoSize:1, edgeSpace:1, overlays:true,
  pictures:QUICK_PICTURES, eyebrow:"kind", textOn:true, cta:T("Read more","اقرأ المزيد"),
  captions:"ai",
  video:{ on:true, size:"vertical", layout:"full", anim:"zoom", slides:4, perSlide:3, lowFree:true, langs:"first", music:"", volume:.8,
    intro:true, outro:T("Read more on our website","اقرأ المزيد على موقعنا") },
  save:true, plan:false
};

function normalizePicture(p,i){
  p=isObj(p)?p:{}; const net=NETS.includes(p.net)?p.net:"instagram";
  return { id:typeof p.id==="string"&&p.id?p.id:"q-"+i, on:p.on!==false, net,
    format:(FORMATS[net]||[]).some(f=>f[0]===p.format)?p.format:(FORMATS[net]||[[""]])[0][0],
    layout:oneOf(p.layout,LAYOUTS,"full"), logoSpot:oneOf(p.logoSpot,LOGO_SPOTS,"tr") };
}
function normalizeQuick(q){
  const D=QUICK_DEFAULTS; q=isObj(q)?q:{}; const v=isObj(q.video)?q.video:{};
  return {
    style:STYLES[q.style]?q.style:D.style, custom:{...D.custom,...(isObj(q.custom)?q.custom:{})},
    logo:typeof q.logo==="string"&&q.logo?q.logo:"auto", logoSize:clamp(q.logoSize,.4,2.5,1), edgeSpace:edgeSpaceOf(q), overlays:q.overlays!==false,
    pictures:(Array.isArray(q.pictures)?q.pictures:D.pictures).map(normalizePicture).slice(0,12),
    eyebrow:oneOf(q.eyebrow,EYEBROWS,D.eyebrow), textOn:q.textOn!==false, cta:isObj(q.cta)?tx(q.cta):{...D.cta},
    captions:oneOf(q.captions,CAPTION_WAYS,D.captions),
    video:{ on:v.on!==false, look:typeof v.look==="string"?v.look.slice(0,60):"", size:oneOf(v.size,VIDEO_SIZES,D.video.size), layout:oneOf(v.layout,VIDEO_LAYOUTS,D.video.layout), anim:oneOf(v.anim,SLIDE_ANIMS,D.video.anim),
      slides:Math.round(clamp(v.slides,1,10,D.video.slides)), perSlide:clamp(v.perSlide,LIMITS.slideMin,LIMITS.slideMax,D.video.perSlide), lowFree:v.lowFree!==false,
      langs:oneOf(v.langs,VIDEO_LANGS,D.video.langs), music:typeof v.music==="string"?v.music:"", volume:clamp(v.volume,0,1,D.video.volume),
      intro:v.intro!==false, outro:isObj(v.outro)?tx(v.outro):{...D.video.outro} },
    save:q.save!==false, plan:q.plan===true
  };
}

/* ---------- what one click can start from ---------- */
/** News posts first (newest first), then ads only carousels, blog posts, pages, sections and catalog items. Placeholders and flows are left out. */
function quickSources(cfg){
  const posts=new Map((cfg.posts||[]).filter(p=>p).map(p=>["post:"+(p.id||p.slug),p]));
  const all=socialSources(cfg).filter(s=>s.type!=="flow"&&!s.placeholder&&(s.title.en||s.title.ar));
  const out=all.map((s,i)=>{ const po=posts.get(s.key);
    return { ...s, i, date:po?String(po.date||""):"", news:!!(po&&po.kind==="news"), group:po?(po.kind==="news"?"News":"Blog posts"):s.group }; });
  const rank=s=>s.type==="ad"?.5:s.type==="post"?(s.news?0:1):s.type==="page"?2:s.type==="section"?3:4;
  out.sort((a,b)=>rank(a)-rank(b)||(a.type==="post"&&b.type==="post"?String(b.date).localeCompare(String(a.date)):0)||a.i-b.i);
  return out;
}

/** Library pictures named in a post's body ([[id|caption]]), for the video's slides. */
function bodyPictures(cfg,src){
  if (src.type!=="post") return [];
  const id=src.key.slice(5), po=(cfg.posts||[]).find(p=>p&&(p.id||p.slug)===id); if (!po) return [];
  const media=new Map((cfg.media||[]).filter(m=>m&&!m.hidden).map(m=>[m.id,m]));
  const out=[]; ["en","ar"].forEach(l=>{ const s=inLang(po.body,l); let m; const rx=/\[\[([^\]|]+)/g;
    while ((m=rx.exec(s))){ const k=m[1].trim(), it=media.get(k); if (it&&(it.kind==="image"||it.kind==="scene")&&!out.includes(k)) out.push(k); } });
  return out;
}

/** The small line above the title: "News", the post's category, or the page's name. */
function eyebrowFor(cfg,src,lang){
  if (src.type==="post"){
    if (src.news) return lang==="ar"?"أخبار":"News";
    const c=(cfg.categories||[]).find(x=>x&&(src.cats||[])[0]===x.id); const l=c?inLang(c.label,lang):"";
    return l||(lang==="ar"?"مدونة":"Blog");
  }
  return src.page?(src.page[lang]||""):"";
}

/** The words on one picture, in one language. */
function quickWords(cfg,Q,src,lang){
  const sum=stripMd(src.summary[lang]||"");
  if (isGreeting(src)) return { eyebrow:"", title:src.title[lang]||"", text:sum, cta:"" };   // an occasion: its words as they are, never a button
  return { eyebrow:Q.eyebrow==="kind"?eyebrowFor(cfg,src,lang):"", title:src.title[lang]||"",
    text:Q.textOn?shorten(firstSentence(sum)||sum,150):"", cta:(Q.cta[lang]||"").trim() };
}

/** The pictures one click makes: [{ id, net, format, w, h, layout, logoSpot, lang }] for each picture switched on, in each language. */
function quickPlan(Q,langs){
  const out=[];
  Q.pictures.filter(p=>p.on).forEach(p=>{ const f=(FORMATS[p.net]||[]).find(x=>x[0]===p.format)||(FORMATS[p.net]||[])[0];
    langs.forEach(lang=>out.push({ id:p.id+"-"+lang, pic:p.id, net:p.net, format:f[0], formatName:f[1], w:f[2], h:f[3], layout:p.layout, logoSpot:p.logoSpot, lang })); });
  return out;
}

/** Video settings (as Social › Video maker keeps them) for one source in one language. */
function quickVideo(cfg,S,Q,src,lang){
  const V=Q.video, pics=[src.image,...bodyPictures(cfg,src)].filter(Boolean).filter((x,i,a)=>a.indexOf(x)===i);
  const pic=i=>pics.length?pics[i%pics.length]:"";
  const slides=[{ key:src.key, title:{...src.title}, text:{ en:firstSentence(src.summary.en||""), ar:firstSentence(src.summary.ar||"") }, showText:true, image:pic(0), seconds:"" }];
  (src.slides||[]).filter(x=>x.title&&(x.title.en||x.title.ar)).slice(0,Math.max(0,V.slides-1)).forEach((x,i)=>slides.push({ key:src.key+"#"+(i+1),
    title:{...x.title}, text:{ en:shorten(x.text&&x.text.en||"",140), ar:shorten(x.text&&x.text.ar||"",140) }, showText:true, image:x.image||pic(i+1), seconds:"" })); // an ads only carousel's slide keeps its own picture
  if (slides.length<V.slides) (src.points||[]).filter(p=>p&&(p.en||p.ar)).slice(0,V.slides-slides.length).forEach((p,i)=>slides.push({ key:src.key+"@"+i, title:{...p}, text:T(), showText:false, image:pic(slides.length), seconds:"" }));
  const link=postLink(S,src.link,"").replace(/^https?:\/\//,"").replace(/\/$/,"");
  return { name:(src.title.en||src.title.ar||"Post")+" · video", size:V.size, lang, layout:V.layout, anim:V.anim, style:Q.style, custom:{...Q.custom},
    logo:Q.logo, logoAnim:"grow", logoSpot:"tr", logoSize:Q.logoSize, edgeSpace:Q.edgeSpace, lowFree:V.lowFree, overlays:Q.overlays,
    intro:{ on:V.intro, seconds:2.5, line:T() }, slides, showText:true, auto:true, perSlide:V.perSlide, length:20,
    outro:{ on:true, seconds:3.5, title:{...V.outro}, line:{ en:link, ar:link }, image:"", showLogo:true },
    music:V.music, volume:V.volume, musicStart:0, fadeOut:true, from:null, stepsTitle:T() };
}
/** Languages the video is made in. */
const videoLangs = (Q,langs) => Q.video.langs==="each" ? langs.slice() : langs.slice(0,1);

export { QUICK_PICTURES, EYEBROWS, CAPTION_WAYS, VIDEO_LANGS, QUICK_DEFAULTS, normalizeQuick, quickSources, bodyPictures, eyebrowFor, quickWords, quickPlan, quickVideo, videoLangs };
