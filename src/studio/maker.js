/* ================= SOCIAL MAKER: SETTINGS AND TIMING =================
   Studio › Social › Video maker and Post images. Short videos and post pictures are drawn in the browser (canvas)
   from the site's own services, pictures, logo and colours, with music only from files uploaded to the Library.
   Nothing is sent to an outside service: the finished file is saved to the Library and kept in the Social archive.
   This file has no DOM code (settings, defaults, timing, sizes), so it is tested on its own (tests/maker.test.ts).
   The drawing lives in makerart.js and the studio screens in makerpanel.js. */
import { inLang, stripMd, socialSources, FORMATS, PLATFORMS } from './social';

const isObj = v => v && typeof v==="object" && !Array.isArray(v);
const T = (en="",ar="") => ({en,ar});
const tx = v => isObj(v) ? { en:String(v.en??""), ar:String(v.ar??"") } : { en:typeof v==="string"?v:"", ar:"" };
const clamp = (v,lo,hi,d) => { const n=+v; return Number.isFinite(n)?Math.max(lo,Math.min(hi,n)):d; };
const oneOf = (v,list,d) => list.some(x=>x[0]===v) ? v : d;

/* ---------- choices ---------- */
/** Video sizes: [key, label, width, height]. */
const VIDEO_SIZES = [
  ["vertical","Vertical 9:16 · Reels, Stories, TikTok",1080,1920],
  ["portrait","Portrait 4:5 · Instagram and Facebook feed",1080,1350],
  ["square","Square 1:1 · every feed",1080,1080],
  ["landscape","Landscape 16:9 · LinkedIn, Facebook, YouTube",1920,1080]
];
/** How each service slide is laid out (also the post picture templates, with a few more for still pictures). */
const LAYOUTS = [
  ["full","Full picture, words on it"],
  ["band","Picture with a colour band"],
  ["split","Split: picture and words side by side"],
  ["frame","Framed picture on the colour"],
  ["bold","Big words on the colour (no picture)"],
  ["quote","Quote card"]
];
const VIDEO_LAYOUTS = LAYOUTS.filter(l=>l[0]!=="quote");
/** How each slide arrives. */
const SLIDE_ANIMS = [["zoom","Slow zoom and fade"],["slide","Slide in"],["fade","Soft fade"],["stripes","CMYK stripes sweep"],["rise","Rise up"]];
/** How the logo arrives on the opening slide. */
const LOGO_ANIMS = [
  ["grow","Fade in and grow"],
  ["wipe","Wipe across"],
  ["stripes","CMYK stripes, then the logo"],
  ["drop","Drop in and bounce"],
  ["draw","Draw the lines, then fill (SVG logo)"],
  ["none","Just appear"]
];
/** Where the small logo sits on slides and pictures. */
const LOGO_SPOTS = [["tl","Top left"],["tc","Top centre"],["tr","Top right"],["bl","Bottom left"],["bc","Bottom centre"],["br","Bottom right"],["none","No logo"]];
/** Colour styles. "site" uses the website's colours (Design › Colours and type); "custom" uses the three colours below it. */
const STYLES = {
  site:   { label:"Website colours" },
  blue:   { label:"Dorma blue",  bg:"#0072bc", bg2:"#003b6f", text:"#ffffff", accent:"#ffcb08" },
  night:  { label:"Night",       bg:"#040915", bg2:"#0b1630", text:"#eef2fa", accent:"#ffc93c" },
  light:  { label:"Light",       bg:"#f4f6fb", bg2:"#ffffff", text:"#0b1630", accent:"#0072bc" },
  yellow: { label:"Yellow pop",  bg:"#ffcb08", bg2:"#ffd84a", text:"#0b1630", accent:"#0072bc" },
  cmyk:   { label:"CMYK",        bg:"#0b1630", bg2:"#16224a", text:"#ffffff", accent:"#ed0677" },
  custom: { label:"My own colours" }
};
const STYLE_LIST = Object.entries(STYLES).map(([k,v])=>[k,v.label]);
const CMYK = ["#00aeef","#ed0677","#ffcb08"];

const hexOk = v => typeof v==="string" && /^#[0-9a-f]{6}$/i.test(v.trim());
/** Light or dark colour (for picking the white or colour logo). */
function isLight(hex){
  if (!hexOk(hex)) return false;
  const n=parseInt(hex.slice(1),16), r=n>>16&255, g=n>>8&255, b=n&255;
  return (0.2126*r+0.7152*g+0.0722*b)/255 > .6;
}
/** The colours and fonts a style gives: {bg, bg2, text, accent, light, display, body, arabic}. */
function styleColors(cfg,style="site",custom={}){
  const th=(cfg&&cfg.theme)||{}, type=th.type||{};
  let c;
  if (style==="custom") c={ bg:hexOk(custom.bg)?custom.bg:"#0b1630", bg2:hexOk(custom.bg2)?custom.bg2:(hexOk(custom.bg)?custom.bg:"#16224a"), text:hexOk(custom.text)?custom.text:"#ffffff", accent:hexOk(custom.accent)?custom.accent:"#ffcb08" };
  else if (STYLES[style]&&STYLES[style].bg) c={...STYLES[style]};
  else c={ bg:hexOk(th.ink)?th.ink:"#040915", bg2:hexOk(th.panel)?th.panel:"#0b1630", text:hexOk(th.heading)?th.heading:hexOk(th.fg)?th.fg:"#eef2fa", accent:hexOk(th.accent)?th.accent:"#ffc93c" };
  delete c.label;
  return { ...c, light:isLight(c.bg), display:th.display||"Sora", body:th.body||th.display||"Sora", arabic:type.arabic||"IBM Plex Sans Arabic" };
}

/* ---------- what can go in a video ---------- */
/* Sections whose items are services, steps or products (one slide each). */
const ITEM_SECTIONS = new Set(["division","features","chapters","accordion","grid","timeline","catalog"]);
const itemTitle = it => it && (it.title||it.label||it.name);
/** Everything a video slide or post picture can be made from: each service (an item in a service list), each page,
    section and blog post. {key, group, title{en,ar}, text{en,ar}, image}. */
function makerSources(cfg){
  const out=[], seen=new Set();
  const put=s=>{ if (seen.has(s.key)) return; seen.add(s.key); if (!s.title.en&&!s.title.ar) return; out.push(s); };
  (cfg.pages||[]).forEach(p=>{
    const page=tx(p.title), secs=(p.sections||[]).filter(s=>s&&!s.hidden&&!s.previewOnly);
    const hero=secs.find(s=>s.type==="hero")||secs.find(s=>s.type==="heroCarousel"), slide0=hero&&hero.type==="heroCarousel"?(hero.slides||[])[0]||{}:hero||{};
    secs.forEach(s=>{
      if (!ITEM_SECTIONS.has(s.type)) return;
      (s.items||[]).forEach((it,i)=>{ if (!it||it.hidden||!itemTitle(it)) return;
        put({ key:"it:"+p.id+":"+s.id+":"+(it.id||i), type:"service", group:page.en||page.ar||p.id,
          title:{ en:stripMd(inLang(itemTitle(it),"en")), ar:stripMd(inLang(itemTitle(it),"ar")) },
          text:{ en:stripMd(inLang(it.text,"en")), ar:stripMd(inLang(it.text,"ar")) },
          image:it.image||it.media||s.media||slide0.media||"" }); });
    });
  });
  socialSources(cfg).forEach(s=>{ if (s.type==="flow"||s.type==="item") return;
    put({ key:s.key, type:s.type, group:s.type==="page"?"Pages":s.type==="post"?"Blog posts":"Sections"+(s.page?" · "+(s.page.en||s.page.ar):""),
      title:{...s.title}, text:{...s.summary}, image:s.image||"" }); });
  return out;
}

/* ---------- video settings ---------- */
const VIDEO_DEFAULTS = {
  name:"", size:"vertical", lang:"en", layout:"full", anim:"zoom", style:"site", custom:{ bg:"#0b1630", bg2:"#16224a", text:"#ffffff", accent:"#ffcb08" },
  logo:"auto", logoAnim:"grow", logoSpot:"tr", logoSize:1, overlays:true,
  intro:{ on:true, seconds:2.5, line:T("","") },
  slides:[],                                // [{key, title{en,ar}, text{en,ar}, showText, image}]
  showText:true, auto:true, perSlide:3.5, length:20,
  outro:{ on:true, seconds:3.5, title:T("Let's make it happen","لنصنعها معاً"), line:T("",""), image:"", showLogo:true },
  music:"", volume:.8, musicStart:0, fadeOut:true
};
const LIMITS = { min:5, max:180, slideMin:1.5, slideMax:20, introMin:1, introMax:8, outroMin:1.5, outroMax:10 };

function normalizeVideo(v){
  const D=VIDEO_DEFAULTS; v=isObj(v)?v:{};
  const o={
    name:String(v.name||""), size:oneOf(v.size,VIDEO_SIZES,D.size), lang:v.lang==="ar"?"ar":"en",
    layout:oneOf(v.layout,VIDEO_LAYOUTS,D.layout), anim:oneOf(v.anim,SLIDE_ANIMS,D.anim),
    style:STYLES[v.style]?v.style:D.style, custom:{...D.custom,...(isObj(v.custom)?v.custom:{})},
    logo:typeof v.logo==="string"&&v.logo?v.logo:"auto", logoAnim:oneOf(v.logoAnim,LOGO_ANIMS,D.logoAnim), logoSpot:oneOf(v.logoSpot,LOGO_SPOTS,D.logoSpot),
    logoSize:clamp(v.logoSize,.4,2.5,1), overlays:v.overlays!==false,
    intro:{ on:!(isObj(v.intro)&&v.intro.on===false), seconds:clamp(isObj(v.intro)?v.intro.seconds:null,LIMITS.introMin,LIMITS.introMax,D.intro.seconds), line:tx(isObj(v.intro)?v.intro.line:"") },
    slides:(Array.isArray(v.slides)?v.slides:[]).filter(isObj).map(s=>({ key:String(s.key||""), title:tx(s.title), text:tx(s.text), showText:s.showText!==false, image:typeof s.image==="string"?s.image:"", seconds:s.seconds===""||s.seconds==null?"":clamp(s.seconds,LIMITS.slideMin,LIMITS.slideMax,"") })),
    showText:v.showText!==false, auto:v.auto!==false, perSlide:clamp(v.perSlide,LIMITS.slideMin,LIMITS.slideMax,D.perSlide), length:clamp(v.length,LIMITS.min,LIMITS.max,D.length),
    outro:{ ...D.outro, ...(isObj(v.outro)?v.outro:{}) },
    music:typeof v.music==="string"?v.music:"", volume:clamp(v.volume,0,1,D.volume), musicStart:clamp(v.musicStart,0,3600,0), fadeOut:v.fadeOut!==false
  };
  o.outro={ on:o.outro.on!==false, seconds:clamp(o.outro.seconds,LIMITS.outroMin,LIMITS.outroMax,D.outro.seconds), title:tx(o.outro.title), line:tx(o.outro.line), image:typeof o.outro.image==="string"?o.outro.image:"", showLogo:o.outro.showLogo!==false };
  return o;
}
/** A new slide from a source: its title and text in both languages, its picture. */
function slideFrom(src){ return { key:src.key, title:{...src.title}, text:{...src.text}, showText:true, image:"", seconds:"" }; }

/** The video's parts and when each starts: [{type:"intro"|"slide"|"outro", start, dur, index?}], total seconds.
    Automatic length: each slide gets perSlide seconds (or its own). Set length: the slides share what the opening and
    closing leave, never less than 1.5 s each; when even that doesn't fit, the opening and closing get shorter. */
function videoTimeline(v){
  v=normalizeVideo(v);
  const n=v.slides.length;
  let intro=v.intro.on?v.intro.seconds:0, outro=v.outro.on?v.outro.seconds:0;
  let per=v.slides.map(s=>s.seconds===""?v.perSlide:+s.seconds);
  if (!v.auto){
    const total=v.length, own=per.reduce((a,b)=>a+b,0);
    let room=total-intro-outro;
    if (n && room<n*LIMITS.slideMin){                      // squeeze the opening and closing first
      const need=n*LIMITS.slideMin-room, ends=intro+outro;
      const k=ends>0?Math.max(0,(ends-need)/ends):0; intro*=k; outro*=k; room=total-intro-outro;
    }
    if (n){ const k=own>0?room/own:0; per=per.map(x=>Math.max(LIMITS.slideMin,x*k)); }
    else if (intro+outro>0){ const k=total/(intro+outro); intro*=k; outro*=k; }
  }
  const parts=[]; let t=0;
  if (intro>0){ parts.push({type:"intro",start:0,dur:intro}); t+=intro; }
  per.forEach((d,i)=>{ parts.push({type:"slide",start:t,dur:d,index:i}); t+=d; });
  if (outro>0){ parts.push({type:"outro",start:t,dur:outro}); t+=outro; }
  if (!parts.length){ parts.push({type:"outro",start:0,dur:LIMITS.outroMin}); t=LIMITS.outroMin; }
  const r=x=>Math.round(x*100)/100;
  return { parts:parts.map(p=>({...p,start:r(p.start),dur:r(p.dur)})), total:r(t) };
}
/** The part showing at time t, and the one before it (for the change between slides). */
function partAt(tl,t){
  const ps=tl.parts; let i=ps.findIndex(p=>t<p.start+p.dur); if (i<0) i=ps.length-1;
  return { i, part:ps[i], prev:i>0?ps[i-1]:null, local:Math.max(0,t-ps[i].start) };
}
/** Bits per second so the file stays under the Library's 25 MB limit (with room for the sound). */
function videoBitrate(seconds,{maxBytes=24*1024*1024,audio=true,top=8e6,floor=8e5}={}){
  const s=Math.max(1,+seconds||1), budget=maxBytes*8*.9/s-(audio?128000:0);
  return Math.round(Math.max(floor,Math.min(top,budget)));
}
/** The best recording format this browser has: MP4 first (every network takes it), then WebM. */
const VIDEO_TYPES = ["video/mp4;codecs=avc1.42E01F,mp4a.40.2","video/mp4;codecs=avc1,mp4a.40.2","video/mp4;codecs=avc1","video/mp4","video/webm;codecs=vp9,opus","video/webm;codecs=vp8,opus","video/webm"];
function pickVideoType(isSupported){
  for (const t of VIDEO_TYPES){ try { if (isSupported(t)) return { type:t, ext:t.startsWith("video/mp4")?"mp4":"webm" }; } catch { /* not this one */ } }
  return null;
}
/** Music level at time t: fades in for 0.4 s and out over the last 2 s (when fadeOut is on). */
function musicLevel(t,total,volume=1,fadeOut=true){
  const vol=clamp(volume,0,1,1), up=Math.min(1,Math.max(0,t/.4)), down=fadeOut?Math.min(1,Math.max(0,(total-t)/2)):1;
  return Math.round(vol*up*down*1000)/1000;
}

/* ---------- post pictures ---------- */
const NETS = PLATFORMS.map(p=>p[0]);
const POST_DEFAULTS = {
  name:"", source:"", lang:"en", style:"site", custom:{ bg:"#0b1630", bg2:"#16224a", text:"#ffffff", accent:"#ffcb08" },
  image:"", eyebrow:T("",""), title:T("",""), text:T("",""), cta:T("",""), overlays:true,
  logo:"auto", logoSize:1, nets:["linkedin","facebook","instagram"],
  per:{ linkedin:{ layout:"band", format:"landscape", logoSpot:"tr" }, facebook:{ layout:"full", format:"landscape", logoSpot:"tr" }, instagram:{ layout:"split", format:"portrait", logoSpot:"bc" } },
  captions:{ linkedin:T("",""), facebook:T("",""), instagram:T("","") }
};
function normalizePost(p){
  const D=POST_DEFAULTS; p=isObj(p)?p:{};
  const per={}; NETS.forEach(n=>{ const x=isObj(p.per)&&isObj(p.per[n])?p.per[n]:{}, d=D.per[n];
    per[n]={ layout:oneOf(x.layout,LAYOUTS,d.layout), format:(FORMATS[n]||[]).some(f=>f[0]===x.format)?x.format:d.format, logoSpot:oneOf(x.logoSpot,LOGO_SPOTS,d.logoSpot) }; });
  const caps={}; NETS.forEach(n=>{ caps[n]=tx(isObj(p.captions)?p.captions[n]:""); });
  return { name:String(p.name||""), source:String(p.source||""), lang:p.lang==="ar"?"ar":"en", style:STYLES[p.style]?p.style:D.style, custom:{...D.custom,...(isObj(p.custom)?p.custom:{})},
    image:typeof p.image==="string"?p.image:"", eyebrow:tx(p.eyebrow), title:tx(p.title), text:tx(p.text), cta:tx(p.cta), overlays:p.overlays!==false,
    logo:typeof p.logo==="string"&&p.logo?p.logo:"auto", logoSize:clamp(p.logoSize,.4,2.5,1),
    nets:(Array.isArray(p.nets)?p.nets:D.nets).filter(n=>NETS.includes(n)), per, captions:caps };
}

/* ---------- the maker's saved data (kept in the social plan, never published) ---------- */
const MAKER_DEFAULTS = { video:VIDEO_DEFAULTS, post:POST_DEFAULTS, archive:[], categories:{ video:"social-media", image:"social-media", music:"music" } };
function normalizeMaker(m){
  m=isObj(m)?m:{};
  const cats={...MAKER_DEFAULTS.categories,...(isObj(m.categories)?m.categories:{})};
  return { video:normalizeVideo(m.video), post:normalizePost(m.post), archive:(Array.isArray(m.archive)?m.archive:[]).filter(a=>isObj(a)&&typeof a.id==="string"), categories:cats };
}
let seq=0;
/** One finished video or picture in the archive. The settings are kept so it can be opened again and changed. */
function archiveItem({ kind, name="", media="", net="", format="", w=0, h=0, seconds=0, lang="en", settings=null, caption=null }){
  return { id:"mk-"+Date.now().toString(36)+"-"+(seq++).toString(36), kind:kind==="video"?"video":"image", created:new Date().toISOString(),
    name:String(name||""), media, net, format, w, h, seconds, lang, settings:settings?JSON.parse(JSON.stringify(settings)):null, caption:caption?tx(caption):T("","") };
}
/** File names that read well: dorma-reel-printing-2026-11-29.mp4 */
function makerFileName(parts){
  return parts.map(p=>String(p||"").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"")).filter(Boolean).join("-").slice(0,80)||"dorma-social";
}

export { VIDEO_SIZES, LAYOUTS, VIDEO_LAYOUTS, SLIDE_ANIMS, LOGO_ANIMS, LOGO_SPOTS, STYLES, STYLE_LIST, CMYK, LIMITS, isLight, styleColors,
  makerSources, VIDEO_DEFAULTS, normalizeVideo, slideFrom, videoTimeline, partAt, videoBitrate, VIDEO_TYPES, pickVideoType, musicLevel,
  NETS, POST_DEFAULTS, normalizePost, MAKER_DEFAULTS, normalizeMaker, archiveItem, makerFileName };
