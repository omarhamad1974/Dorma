/* ================= SOCIAL MAKER: SETTINGS AND TIMING =================
   Studio › Social › Video maker and Post images. Short videos and post pictures are drawn in the browser (canvas)
   from the site's own services, pictures, logo and colours, with music only from files uploaded to the Library.
   Nothing is sent to an outside service: the finished file is saved to the Library and kept in the Social archive.
   This file has no DOM code (settings, defaults, timing, sizes), so it is tested on its own (tests/maker.test.ts).
   The drawing lives in makerart.js and the studio screens in makerpanel.js. */
import { styleKind } from './secstyle';
import { inLang, stripMd, socialSources, FORMATS, PLATFORMS } from './social';
import { adCarousels, adName } from './adcarousels';
import { AD_DEFAULTS, normalizeAd, normalizeAdTemplate } from './adtemplates';
import { lookOf, aimOf } from './videofx';
import { stepScene } from './stepslides';
import { slideFlowHidden } from './hidebuttons';
import { VOICE_DEFAULTS, normalizeVoice, normalizeVo, voNeed } from './voiceover';
import { ARTS, normalizeCount } from './occasions';
import { normalizeRanges, voiceUnits, unitSlides } from './voicerange';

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
  ["top","Full picture, big title at the top"],
  ["band","Picture with a colour band"],
  ["split","Split: picture and words side by side"],
  ["frame","Framed picture on the colour"],
  ["bold","Big words on the colour (no picture)"],
  ["quote","Quote card"],
  ["poster","Poster: big title, picture below"],
  ["stripe","Picture with a slanted colour panel"],
  ["plain","The picture only, no words"],
  ["greeting","Greeting: a decoration in ink dots, words in the middle"]
];
/** Video only: every slide's title listed, each one lighting up in turn (a flow told as a story). */
const STEPS_LAYOUT = ["steps","Steps light up one by one (good for a flow)"];
/** Video only, for ads (Video maker › Ad templates): a picture growing in a frame, a before/after wipe, an offer. */
const AD_LAYOUTS = [["spotlight","Spotlight: the picture grows in a frame, words below"],["reveal","Before/after: a line wipes from one picture to the next"],["offer","Offer: badge, big title, end date stamp and button"]];
/** Video only, two pictures on one slide: side by side (split screen), or a small one over a big one (picture in picture). */
const DUO_LAYOUTS = [["duo","Split screen: two pictures side by side"],["pip","Picture in picture: a small picture over a big one"]];
const VIDEO_LAYOUTS = [...LAYOUTS, STEPS_LAYOUT, ...AD_LAYOUTS, ...DUO_LAYOUTS];
/** Layouts a single slide can have instead of the video's (not Steps, which lists every slide). */
const SLIDE_LAYOUTS = VIDEO_LAYOUTS.filter(l=>l[0]!=="steps");
/** Layouts whose slides take a second picture (kept in slide.after). */
const SECOND_PIC = { reveal:"After picture (the line wipes to it)", duo:"Second picture (beside the first)", pip:"Small picture (over the big one)" };
/** How each slide arrives. */
const SLIDE_ANIMS = [["zoom","Slow zoom and fade"],["slide","Slide in"],["fade","Soft fade"],["stripes","CMYK stripes sweep (like the logo's D)"],["rise","Rise up"],
  ["wipe","Colour wipe (a brand colour panel sweeps across)"],["zoomthrough","Zoom through (into the next slide)"],["blur","Blur across"],
  ["logowipe","Logo wipe (the D's CMYK stripes fill the screen, then open)"],["logoonly","Logo only (the logo on your colour, no stripes)"],["circle","Circle reveal"],["diagonal","Diagonal wipe"],["blinds","Blinds"],["doors","Split doors (the old slide opens like doors)"],
  ["cube","3D cube turn"],["flip","3D card flip"],["push","Push"],["depth","Depth: the old slide falls back"],["glitch","Glitch"],["leak","Light leak (warm light washes across)"],["burn","Film burn"],["whip","Whip pan (a fast blurred swipe)"],["page","Page turn"]];
/** How the picture moves while a slide is on. "auto" keeps the gentle move that matches the slide change. */
const PIC_MOTIONS = [["auto","Gentle (matches how slides arrive)"],["kenburns","Ken Burns: slow zoom and pan"],["zoomout","Slow zoom out"],["pan","Slow pan across"],
  ["parallax","Parallax: picture and words drift apart"],["shine","Light shine across (good for print samples)"],["aim","Zoom to a spot (tap the picture on each slide)"],["still","Still"]];
/** How the words arrive. Word by word and typewriter work in Arabic too (words and letters in reading order). */
const TEXT_ANIMS = [["fade","Fade up"],["pop","Word by word pop"],["type","Typewriter"],["kinetic","Big kinetic title (lines slide in)"],
  ["highlight","Highlighter (a colour marker sweeps behind the title)"],["underline","Underline draws under the title"],["mask","Rise up from a hidden line"],
  ["cascade","Letter cascade (Arabic: word by word, letters stay joined)"],["count","Count up the numbers in the title (25 years…)"],["none","Still (words don't move)"],["flip3d","3D flip in"],["outline","Outline, then solid"],["depth","3D depth shadow"]];
/** Where the words sit; "auto" leaves it to the layout. */
const TEXT_X = [["auto","As the layout"],["center","Centre"],["start","Side"]];
const TEXT_Y = [["auto","As the layout"],["top","Top"],["middle","Middle"],["bottom","Bottom"]];
/** Offer stickers on a slide: shape, where, colour. */
const STICKER_SHAPES = [["burst","Star burst"],["circle","Circle"],["tag","Price tag"],["ribbon","Corner ribbon"]];
const STICKER_SPOTS = [["tr","Top right"],["tl","Top left"],["mr","Middle right"],["ml","Middle left"],["br","Bottom right"],["bl","Bottom left"]];
const STICKER_COLOURS = [["accent","Accent colour"],["yellow","Yellow"],["magenta","Magenta"],["cyan","Cyan"],["white","White"]];
/** Quick sticker words (the number for a discount is yours to type, for example -20%). */
const STICKER_WORDS = [T("New","جديد"),T("Offer","عرض"),T("Sale","تخفيضات"),T("Limited","لفترة محدودة")];
const STICKER_DEFAULTS = { on:false, text:T("",""), shape:"burst", spot:"tr", colour:"accent", size:1, spin:true };
function normalizeSticker(k){
  k=isObj(k)?k:{};
  return { on:k.on===true, text:tx(k.text), shape:oneOf(k.shape,STICKER_SHAPES,"burst"), spot:oneOf(k.spot,STICKER_SPOTS,"tr"), colour:oneOf(k.colour,STICKER_COLOURS,"accent"), size:clamp(k.size,.5,2,1), spin:k.spin!==false };
}
/** How the logo arrives on the opening slide. */
const LOGO_ANIMS = [
  ["grow","Fade in and grow"],
  ["wipe","Wipe across"],
  ["stripes","CMYK stripes, then the logo"],
  ["drop","Drop in and bounce"],
  ["draw","Draw the lines, then fill (SVG logo)"],
  ["countdown","Count down (3, 2, 1), then the logo"],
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
/** Is this part of a picture (canvas pixels, r g b a in a row) so light that words on it must be dark? */
function topIsLight(px){
  let sum=0,n=0; const lin=v=>(v/255)**2.2; for (let i=0;i+3<px.length;i+=4){ if (px[i+3]<128) continue; sum+=.2126*lin(px[i])+.7152*lin(px[i+1])+.0722*lin(px[i+2]); n++; }
  return n>0&&sum/n>.42;
}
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
    put({ key:s.key, type:s.type, group:s.type==="page"?"Pages":s.type==="post"?"Blog posts":s.type==="ad"?"Your carousels":"Sections"+(s.page?" · "+(s.page.en||s.page.ar):""),
      title:{...s.title}, text:{...s.summary}, image:s.image||"" }); });
  /* each carousel slide, news slider story and flow step on its own */
  storySources(cfg).forEach(st=>st.slides.forEach(x=>put({ key:x.key, type:st.kind==="flow"?"step":"slide", group:(st.kind==="flow"?"Flow steps · ":st.kind==="news"?"News slider · ":st.kind==="quotes"?"Testimonials · ":st.ad?"Your carousels · ":"Carousel slides · ")+(st.label.en||st.label.ar),
    title:{...x.title}, text:{...x.text}, image:x.image||"" })));
  return out;
}

/* ---------- a slider or flow as a video ---------- */
const plainTx = v => ({ en:stripMd(inLang(v,"en")), ar:stripMd(inLang(v,"ar")) });
const hasTx = t => !!(t&&(t.en||t.ar));
const flowName = f => typeof f.name==="string"?{en:f.name,ar:""}:plainTx(f.name);
/** What text goes under each slide's title when a slider becomes a video. */
const STORY_TEXT = [["lede","The slide's short paragraph"],["flow","The slide's flow buttons, as one line"],["none","No text"]];
/** Every slider and flow on the site that can become a video: hero carousels (each slide), flows (each step) and the
    news slider (its newest posts). { key, kind, group, label{en,ar}, slides:[{key, title, text, flowLine, steps, image, seconds}] }
    steps = the buttons of a carousel slide's flow, each with its words and picture, for "its flows as slides". */
function storySources(cfg){
  const out=[], flows=new Map((cfg.flows||[]).map(f=>[f.id,f])), M=cfg.motion||{}, G=M.slideTiming||{};
  const flowLine=id=>{ const f=flows.get(id||""); if (!f) return {en:"",ar:""}; const items=(f.items||[]).filter(it=>it&&!it.hidden&&it.kind!=="icon"&&it.kind!=="svg"&&it.kind!=="note");
    return { en:items.map(it=>plainTx(it.label).en).filter(Boolean).join(" · "), ar:items.map(it=>plainTx(it.label).ar).filter(Boolean).join(" · ") }; };
  const inTongue=l=>({ ...cfg, categories:(cfg.categories||[]).map(c=>c&&({...c,text:inLang(c.text,l)})), modals:(cfg.modals||[]).map(m=>m&&({...m,text:inLang(m.text,l)})) }), EN=inTongue("en"), AR=inTongue("ar");
  const stepWords=(it,pic)=>{ const say=(C,l)=>stepScene(C,{...it,label:inLang(it.label,l),detail:inLang(it.detail,l),ctaLabel:""}), en=say(EN,"en"), ar=say(AR,"ar"); return { title:{en:en.label,ar:ar.label}, text:{en:en.line,ar:ar.line}, image:en.media||pic }; };
  /* a flow the whole carousel shares is told once, after the first slide that has it */
  const stepsOf=(s,x,told)=>{ const id=slideFlowHidden(s,x)?"":x.flowId||s.flowId||"", f=flows.get(id); if (!f||told.has(id)) return []; told.add(id);
    return (f.items||[]).filter(it=>it&&!it.hidden&&it.kind!=="note").map((it,i)=>({ key:"fs:"+f.id+":"+(it.id||i), ...stepWords(it,x.media||s.defaultMedia||"") })).filter(q=>hasTx(q.title)); };
  const carSlides=(s,pre)=>{ const told=new Set(); return (s.slides||[]).filter(x=>x&&!x.hidden).map((x,i)=>{ const own=x.timing&&+x.timing.duration, car=s.timing&&+s.timing.duration;
    return { key:pre+":"+i, title:plainTx(x.title), text:plainTx(x.lede), eyebrow:plainTx(x.eyebrow), flowLine:flowLine(x.flowId||s.flowId), steps:stepsOf(s,x,told),
      image:x.media||s.defaultMedia||"", seconds:own>0?own:car>0?car:(+G.duration>0?+G.duration:+M.slideDuration||7) }; }).filter(x=>hasTx(x.title)||x.image); };
  /* My carousels first (adcarousels.js) */
  adCarousels(cfg).forEach(a=>{ const slides=carSlides(a,"as:"+a.id);
    if (slides.length) out.push({ key:"ad:"+a.id, kind:"carousel", group:"Your carousels", label:{ en:adName(a), ar:"" }, page:a.linkPage||"", ad:true, slides }); });
  (cfg.pages||[]).forEach(p=>(p.sections||[]).forEach(s=>{
    if (!s||s.hidden) return;
    const page=plainTx(p.title);
    if (s.type==="heroCarousel"){
      const slides=carSlides(s,"cs:"+p.id+":"+s.id);
      if (slides.length) out.push({ key:"car:"+p.id+":"+s.id, kind:"carousel", group:"Carousels", label:hasTx(plainTx(s.name))?plainTx(s.name):{ en:"Carousel · "+(page.en||p.id), ar:page.ar?"شرائح · "+page.ar:"" }, page:p.id, slides });
    }
    if (s.type==="quotes"){                   /* Testimonials: each quote a slide (title = the name, text = the quote) */
      const slides=(s.items||[]).filter(it=>it&&!it.hidden).map((it,i)=>{ const name=plainTx(it.name), role=plainTx(it.role), q=plainTx(it.quote);
        const who=l=>[name[l]||name.en,!it.hideSub&&(role[l]||role.en)].filter(Boolean).join(" · ");
        return { key:"qs:"+p.id+":"+s.id+":"+(it.id||i), title:{ en:who("en"), ar:who("ar") }, text:q, eyebrow:{en:"",ar:""}, flowLine:{en:"",ar:""}, image:it.image||it.media||"", seconds:"" }; }).filter(x=>hasTx(x.text));
      if (slides.length) out.push({ key:"qt:"+p.id+":"+s.id, kind:"quotes", group:"Testimonials", label:hasTx(plainTx(s.name))?plainTx(s.name):{ en:"Testimonials · "+(page.en||p.id), ar:page.ar?"آراء العملاء · "+page.ar:"" }, page:p.id, slides });
    }
    if (s.type==="blog"&&styleKind(s)==="slider"){
      const n=Math.max(1,+s.limit||5), posts=(cfg.posts||[]).filter(po=>po&&po.published!==false).slice().sort((a,b)=>String(b.date||"").localeCompare(String(a.date||""))).slice(0,n);
      const slides=posts.map(po=>({ key:"np:"+(po.id||po.slug), title:plainTx(po.title), text:plainTx(po.excerpt), eyebrow:{en:"",ar:""}, flowLine:{en:"",ar:""}, image:po.cover||"", seconds:+s.duration>0?+s.duration:6 })).filter(x=>hasTx(x.title));
      if (slides.length) out.push({ key:"news:"+p.id+":"+s.id, kind:"news", group:"News sliders", label:{ en:"News slider · "+(page.en||p.id), ar:page.ar?"شريط الأخبار · "+page.ar:"" }, page:p.id, slides });
    }
  }));
  (cfg.flows||[]).forEach(f=>{
    const items=(f.items||[]).filter(it=>it&&!it.hidden&&(it.label||it.detail));
    const slides=items.map((it,i)=>({ key:"fs:"+f.id+":"+(it.id||i), title:plainTx(it.label), text:plainTx(it.detail), eyebrow:{en:"",ar:""}, flowLine:{en:"",ar:""}, image:it.media||"", seconds:"" })).filter(x=>hasTx(x.title));
    if (slides.length) out.push({ key:"flow:"+f.id, kind:"flow", group:"Flows", label:hasTx(flowName(f))?flowName(f):{en:f.id,ar:""}, slides });
  });
  return out;
}
/** Video slides from a slider or flow. text: lede | flow | none. timing: keep each slide's own seconds from the site.
    flows: a carousel's flow buttons become slides of their own, after the slide they belong to. */
function slidesFromStory(story,{ text="lede", timing=true, flows=false }={}){
  return (story&&story.slides||[]).flatMap(x=>[x,...(flows?x.steps||[]:[])]).map(x=>({ key:x.key, title:{...x.title},
    text:text==="none"?{en:"",ar:""}:text==="flow"&&hasTx(x.flowLine)?{...x.flowLine}:{...x.text},
    showText:text!=="none", image:x.image||"", seconds:timing&&+x.seconds>0?Math.max(LIMITS.slideMin,Math.min(LIMITS.slideMax,+x.seconds)):"" }));
}

/* ---------- video settings ---------- */
const VIDEO_DEFAULTS = {
  name:"", size:"vertical", lang:"en", layout:"full", anim:"zoom", motion:"auto", textAnim:"fade", textX:"auto", textY:"auto", look:"", stepLine:true, style:"site", custom:{ bg:"#0b1630", bg2:"#16224a", text:"#ffffff", accent:"#ffcb08" },
  logo:"auto", logoAnim:"grow", logoSpot:"tr", logoSize:1, edgeSpace:1, lowFree:true, overlays:true,
  intro:{ on:true, seconds:2.5, line:T("","") },
  slides:[],                                // [{key, title{en,ar}, text{en,ar}, showText, image}]
  showText:true, auto:true, perSlide:3.5, length:20,
  outro:{ on:true, seconds:3.5, title:T("Let's make it happen","لنصنعها معاً"), line:T("",""), image:"", showLogo:true,
    cta:T("",""), contact:{ phone:"", whatsapp:"", web:"" } },   // end card: a button and contact lines (empty: not shown)
  subs:"auto", subsAt:"bottom", subsSize:"",          // spoken-word subtitles on clips that have them (Library → the video → Subtitles from speech)
  music:"", volume:.8, musicStart:0, fadeOut:true,
  voiceRanges:[],                           // one recording over several slides (voicerange.js)
  voice:VOICE_DEFAULTS,                     // voiceover: a sentence and a voice file per scene (scene.vo, voiceover.js)
  record:"",                                // how it is made: "" = the studio default, "live" = recorded in real time, "smooth" = frame by frame
  from:null,                                // the slider or flow it was made from: {key, kind, label{en,ar}, text, timing}
  stepsTitle:T("",""),                      // the heading over the list for "Steps light up one by one"
  ad:AD_DEFAULTS                            // ad words: button, offer badge and end date, before/after labels, count (adtemplates.js)
};
const LIMITS = { min:5, max:180, slideMin:1.5, slideMax:20, introMin:1, introMax:8, outroMin:1.5, outroMax:10 };

/** "Space around the edges": 1 = the usual margin, from half of it to twice as much. */
const EDGE_SPACE = { min:.5, max:2 };
const edgeSpaceOf = o => clamp(o&&o.edgeSpace,EDGE_SPACE.min,EDGE_SPACE.max,1);
/** The empty margin the logo and the words keep from the edges of a W×H picture, in pixels. Networks and phone apps
    crop a little when they show a post, so wide pictures get more at the sides and tall ones more at the top and bottom. */
function edgeMargins(W,H,space=1){
  const m=Math.min(W,H), k=edgeSpaceOf({edgeSpace:space});
  return { x:Math.max(m*.1,W*.08)*k, y:Math.max(m*.095,H*.065)*k };
}
/** The part of a tall video that Shorts, Reels and TikTok cover with their name, caption and buttons. */
const LOW_ROOM = 1/3;
/** Pixels at the bottom of a W×H video that stay free of words and logos: only on tall 9:16 videos, and only while on is true. */
const lowRoom = (W,H,on=true) => on&&H>W*1.6 ? Math.round(H*LOW_ROOM) : 0;
function normalizeVideo(v){
  const D=VIDEO_DEFAULTS; v=isObj(v)?v:{};
  const o={
    name:String(v.name||""), size:oneOf(v.size,VIDEO_SIZES,D.size), lang:v.lang==="ar"?"ar":"en",
    layout:oneOf(v.layout,VIDEO_LAYOUTS,D.layout), anim:oneOf(v.anim,SLIDE_ANIMS,D.anim), motion:oneOf(v.motion,PIC_MOTIONS,"auto"), textAnim:oneOf(v.textAnim,TEXT_ANIMS,"fade"), textX:oneOf(v.textX,TEXT_X,"auto"), textY:oneOf(v.textY,TEXT_Y,"auto"),
    look:lookOf(v.look)?v.look:"", stepLine:v.stepLine!==false,
    style:STYLES[v.style]?v.style:D.style, custom:{...D.custom,...(isObj(v.custom)?v.custom:{})},
    logo:typeof v.logo==="string"&&v.logo?v.logo:"auto", logoAnim:oneOf(v.logoAnim,LOGO_ANIMS,D.logoAnim), logoSpot:oneOf(v.logoSpot,LOGO_SPOTS,D.logoSpot),
    logoSize:clamp(v.logoSize,.4,2.5,1), edgeSpace:edgeSpaceOf(v), lowFree:v.lowFree!==false, overlays:v.overlays!==false,
    subs:v.subs==="off"?"off":"auto", subsAt:["bottom","top","middle"].includes(v.subsAt)?v.subsAt:"bottom", subsSize:["s","m","l"].includes(v.subsSize)?v.subsSize:"",
    intro:{ on:!(isObj(v.intro)&&v.intro.on===false), seconds:clamp(isObj(v.intro)?v.intro.seconds:null,LIMITS.introMin,LIMITS.introMax,D.intro.seconds), line:tx(isObj(v.intro)?v.intro.line:""), vo:normalizeVo(isObj(v.intro)?v.intro.vo:null) },
    slides:(Array.isArray(v.slides)?v.slides:[]).filter(isObj).map(s=>({ key:String(s.key||""), ...(typeof s.vid==="string"&&s.vid?{ vid:s.vid }:{}), title:tx(s.title), text:tx(s.text), showText:s.showText!==false, image:typeof s.image==="string"?s.image:"", after:typeof s.after==="string"?s.after:"",
      anim:s.anim?oneOf(s.anim,SLIDE_ANIMS,""):"", motion:s.motion?oneOf(s.motion,PIC_MOTIONS,""):"", textAnim:s.textAnim?oneOf(s.textAnim,TEXT_ANIMS,""):"", layout:s.layout?oneOf(s.layout,SLIDE_LAYOUTS,""):"", aim:aimOf(s), sticker:normalizeSticker(s.sticker), clipStart:clamp(s.clipStart,0,3600,0), ...(ARTS.some(a=>a[0]===s.art)?{ art:s.art, big:tx(s.big), ...(isObj(s.count)?{ count:normalizeCount(s.count) }:{}) }:{}), seconds:s.seconds===""||s.seconds==null?"":clamp(s.seconds,LIMITS.slideMin,LIMITS.slideMax,""), vo:normalizeVo(s.vo) })),
    showText:v.showText!==false, auto:v.auto!==false, perSlide:clamp(v.perSlide,LIMITS.slideMin,LIMITS.slideMax,D.perSlide), length:clamp(v.length,LIMITS.min,LIMITS.max,D.length),
    outro:{ ...D.outro, ...(isObj(v.outro)?v.outro:{}) },
    music:typeof v.music==="string"?v.music:"", volume:clamp(v.volume,0,1,D.volume), musicStart:clamp(v.musicStart,0,3600,0), fadeOut:v.fadeOut!==false, voice:normalizeVoice(v.voice), voiceRanges:normalizeRanges(v.voiceRanges),
    record:oneOf(v.record,RECORD_MODES,""),
    from:isObj(v.from)&&typeof v.from.key==="string"?{ key:v.from.key, kind:String(v.from.kind||""), label:tx(v.from.label), text:oneOf(v.from.text,STORY_TEXT,"lede"), timing:v.from.timing!==false, flows:v.from.flows===true }:null,
    stepsTitle:tx(v.stepsTitle), ad:normalizeAd(v.ad)
  };
  const oc=isObj(o.outro.contact)?o.outro.contact:{}, str=x=>typeof x==="string"?x.slice(0,120):"";
  o.outro={ on:o.outro.on!==false, seconds:clamp(o.outro.seconds,LIMITS.outroMin,LIMITS.outroMax,D.outro.seconds), title:tx(o.outro.title), line:tx(o.outro.line), image:typeof o.outro.image==="string"?o.outro.image:"", showLogo:o.outro.showLogo!==false,
    cta:tx(o.outro.cta), contact:{ phone:str(oc.phone), whatsapp:str(oc.whatsapp), web:str(oc.web) }, vo:normalizeVo(o.outro.vo) };
  return o;
}
/** "How to make the video": [key, label, hint]. "" follows the studio default (Live recording unless changed). */
const RECORD_MODES = [
  ["","Studio default",""],
  ["live","Live recording","Plays through once in real time while it records. Fast, but a slow computer or a hidden tab can drop frames."],
  ["smooth","Smooth (frame by frame)","Draws every frame one by one, so no frame is ever dropped. Takes longer than the video itself when slides have video clips."]
];
/** The mode a video is made with: its own choice, else the studio default. Smooth needs a browser that can encode video
    frame by frame (smoothOk); without it Live recording is used. */
function recordModeFor(v,studioDefault,smoothOk=true){
  const want=(v&&v.record==="smooth")||(v&&v.record==="live")?v.record:(studioDefault==="smooth"?"smooth":"live");
  return want==="smooth"&&smoothOk?"smooth":"live";
}
/** The times (seconds) of every frame of a frame-by-frame video: 0, 1/fps, … up to just before the end. */
function frameTimes(total,fps=30){
  const n=Math.max(1,Math.ceil((+total||0)*fps-1e-6)), out=new Array(n);
  for (let i=0;i<n;i++) out[i]=i/fps;
  return out;
}
/** A new slide from a source: its title and text in both languages, its picture. */
function slideFrom(src){ return { key:src.key, title:{...src.title}, text:{...src.text}, showText:true, image:"", seconds:"", vo:normalizeVo() }; }
/** Phone, WhatsApp and website for the end card, found on the site: the first Call and WhatsApp button actions
    (bottom menu, buttons) and the Social settings' website. Empty when the site has none. */
function contactFromSite(cfg,siteUrl=""){
  const out={ phone:"", whatsapp:"", web:String(siteUrl||"").trim().replace(/^https?:\/\//,"").replace(/\/$/,"") }, seen=new Set();
  const walk=(o,d)=>{ if (!o||typeof o!=="object"||d>14||seen.has(o)) return; seen.add(o);
    if (!Array.isArray(o)&&typeof o.target==="string"&&o.target.trim()){ if (o.type==="call"&&!out.phone) out.phone=o.target.trim(); if (o.type==="whatsapp"&&!out.whatsapp) out.whatsapp=o.target.trim(); }
    (Array.isArray(o)?o:Object.values(o)).forEach(x=>walk(x,d+1)); };
  walk(cfg&&{ bar:cfg.bottomBar, site:cfg.site, pages:cfg.pages, modals:cfg.modals },0);
  return out;
}

/** The video's parts and when each starts: [{type:"intro"|"slide"|"outro", start, dur, index?}], total seconds.
    Automatic length: each slide gets perSlide seconds (or its own). Set length: the slides share what the opening and
    closing leave, never less than 1.5 s each; when even that doesn't fit, the opening and closing get shorter.
    With a voiceover a scene is never shorter than its voice and pauses, so the video can come out longer than the set length.
    Slides under one recording (voicerange.js) count as one scene and share its time. */
function videoTimeline(v){
  v=normalizeVideo(v);
  const n=v.slides.length;
  let intro=v.intro.on?v.intro.seconds:0, outro=v.outro.on?v.outro.seconds:0;
  const units=voiceUnits(v,LIMITS.slideMin), nIn=intro?voNeed(v,v.intro):0, nOut=outro?voNeed(v,v.outro):0, talks=nIn>0||nOut>0||units.some(u=>u.need>0);
  /* a scene with a voice lasts as long as its voice, unless it was given more seconds */
  let per=units.map(u=>u.secs);
  intro=Math.max(intro,nIn); outro=Math.max(outro,nOut);
  if (!v.auto&&talks){                                     // the voices come first; the scenes without one share what is left
    const least=units.map(u=>u.least), fixed=per.map(()=>false); let room=v.length-intro-outro;
    for (let again=true;again;){ again=false;
      const free=per.map((_,i)=>i).filter(i=>!fixed[i]), own=free.reduce((a,i)=>a+per[i],0), left=room-per.reduce((a,_,i)=>a+(fixed[i]?least[i]:0),0), k=own>0?left/own:0;
      free.forEach(i=>{ if (per[i]*k<least[i]){ fixed[i]=true; again=true; } });
      if (!again) per=per.map((x,i)=>fixed[i]?least[i]:x*k); }
  }
  else if (!v.auto){
    const total=v.length, own=per.reduce((a,b)=>a+b,0);
    let room=total-intro-outro;
    if (n && room<n*LIMITS.slideMin){                      // squeeze the opening and closing first
      const need=n*LIMITS.slideMin-room, ends=intro+outro;
      const k=ends>0?Math.max(0,(ends-need)/ends):0; intro*=k; outro*=k; room=total-intro-outro;
    }
    if (n){ const k=own>0?room/own:0; per=per.map(x=>Math.max(LIMITS.slideMin,x*k)); }
    else if (intro+outro>0){ const k=total/(intro+outro); intro*=k; outro*=k; }
  }
  per=units.flatMap((u,i)=>unitSlides(v,u,per[i],LIMITS.slideMin));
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
  logo:"auto", logoSize:1, edgeSpace:1, nets:["linkedin","facebook","instagram"],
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
    logo:typeof p.logo==="string"&&p.logo?p.logo:"auto", logoSize:clamp(p.logoSize,.4,2.5,1), edgeSpace:edgeSpaceOf(p),
    nets:(Array.isArray(p.nets)?p.nets:D.nets).filter(n=>NETS.includes(n)), per, captions:caps, template:typeof p.template==="string"?p.template:"" };
}

/* ---------- ready post designs (templates) ----------
   A template sets the look only: colours, and per network the layout, the size and the logo spot. The words and the
   picture stay yours. Its small line above the title is used only when that line is empty. Every network gets the
   right size: LinkedIn and Facebook landscape or square, Instagram square, portrait or story. */
const P3 = (li,fb,ig) => ({ linkedin:li, facebook:fb, instagram:ig });
const POST_TEMPLATES = [
  { id:"spotlight", name:"Service spotlight", hint:"A service with its picture and a colour band.", style:"site", eyebrow:T("Our services","خدماتنا"),
    per:P3({layout:"band",format:"landscape",logoSpot:"tr"},{layout:"band",format:"landscape",logoSpot:"tr"},{layout:"split",format:"portrait",logoSpot:"bc"}) },
  { id:"photo", name:"Big photo", hint:"The picture fills it, words at the bottom.", style:"night",
    per:P3({layout:"full",format:"landscape",logoSpot:"tr"},{layout:"full",format:"square",logoSpot:"tr"},{layout:"full",format:"square",logoSpot:"tr"}) },
  { id:"bigidea", name:"Big idea", hint:"The whole picture, two or three big words over its top. Best with a calm sky or wall up there.", style:"site",
    per:P3({layout:"top",format:"square",logoSpot:"tr"},{layout:"top",format:"square",logoSpot:"tr"},{layout:"top",format:"square",logoSpot:"tr"}) },
  { id:"announce", name:"Announcement", hint:"A big title on Dorma blue, the picture below.", style:"blue", eyebrow:T("News","جديد"),
    per:P3({layout:"poster",format:"square",logoSpot:"tr"},{layout:"poster",format:"portrait",logoSpot:"tr"},{layout:"poster",format:"portrait",logoSpot:"tr"}) },
  { id:"offer", name:"Offer", hint:"A slanted colour panel with CMYK stripes and a button.", style:"cmyk", cta:T("Request a quote","اطلب عرض سعر"),
    per:P3({layout:"stripe",format:"landscape",logoSpot:"tr"},{layout:"stripe",format:"square",logoSpot:"tr"},{layout:"stripe",format:"portrait",logoSpot:"tr"}) },
  { id:"tip", name:"Tip or idea", hint:"Big words on yellow, no picture needed.", style:"yellow", eyebrow:T("Tip","نصيحة"),
    per:P3({layout:"bold",format:"square",logoSpot:"bc"},{layout:"bold",format:"square",logoSpot:"bc"},{layout:"bold",format:"square",logoSpot:"bc"}) },
  { id:"quote", name:"Quote", hint:"For words worth repeating. Put the quote in Text and the name in Title.", style:"night",
    per:P3({layout:"quote",format:"square",logoSpot:"br"},{layout:"quote",format:"square",logoSpot:"br"},{layout:"quote",format:"portrait",logoSpot:"br"}) },
  { id:"clean", name:"Clean and light", hint:"A framed picture on a light background.", style:"light",
    per:P3({layout:"frame",format:"landscape",logoSpot:"tl"},{layout:"frame",format:"square",logoSpot:"tl"},{layout:"frame",format:"portrait",logoSpot:"tl"}) },
  { id:"story", name:"Story", hint:"Tall 9:16 for Instagram and Facebook stories (LinkedIn gets portrait).", style:"site",
    per:P3({layout:"split",format:"portrait",logoSpot:"tr"},{layout:"full",format:"story",logoSpot:"tc"},{layout:"full",format:"story",logoSpot:"tc"}) },
  { id:"plain", name:"Picture only", hint:"Your picture at each network's size, no words on it.", style:"site",
    per:P3({layout:"plain",format:"landscape",logoSpot:"none"},{layout:"plain",format:"landscape",logoSpot:"none"},{layout:"plain",format:"portrait",logoSpot:"none"}) },
  { id:"greeting", name:"Greeting", hint:"A decoration in ink dots and centred words, for an occasion. No picture needed.", style:"night",
    per:P3({layout:"greeting",format:"square",logoSpot:"bc"},{layout:"greeting",format:"square",logoSpot:"bc"},{layout:"greeting",format:"portrait",logoSpot:"bc"}) }
];
/** A design saved by the editor from the Post pictures screen. */
function templateFrom(P,name){
  const per={}; NETS.forEach(n=>{ per[n]={...P.per[n]}; });
  return { id:"tp-"+Date.now().toString(36)+(seq++).toString(36), name:String(name||"My design").slice(0,60), own:true, style:P.style, custom:{...P.custom}, logo:P.logo, logoSize:P.logoSize, edgeSpace:P.edgeSpace, overlays:P.overlays, per };
}
function normalizeTemplate(t){
  if (!isObj(t)||typeof t.id!=="string") return null;
  const per={}; NETS.forEach(n=>{ const x=isObj(t.per)&&isObj(t.per[n])?t.per[n]:{}, d=POST_DEFAULTS.per[n];
    per[n]={ layout:oneOf(x.layout,LAYOUTS,d.layout), format:(FORMATS[n]||[]).some(f=>f[0]===x.format)?x.format:d.format, logoSpot:oneOf(x.logoSpot,LOGO_SPOTS,d.logoSpot) }; });
  return { id:t.id, name:String(t.name||"My design"), own:true, style:STYLES[t.style]?t.style:"site", custom:{...POST_DEFAULTS.custom,...(isObj(t.custom)?t.custom:{})},
    logo:typeof t.logo==="string"&&t.logo?t.logo:"auto", logoSize:clamp(t.logoSize,.4,2.5,1), edgeSpace:edgeSpaceOf(t), overlays:t.overlays!==false, per };
}
/** Puts a template's look on the post picture settings. Words and picture are kept; an empty small line or button gets the template's. */
function applyTemplate(P,t){
  if (!t) return P;
  P.style=STYLES[t.style]?t.style:P.style;
  if (t.custom) P.custom={...P.custom,...t.custom};
  if (t.logo) P.logo=t.logo; if (t.logoSize) P.logoSize=t.logoSize; if (t.edgeSpace) P.edgeSpace=t.edgeSpace; if (typeof t.overlays==="boolean") P.overlays=t.overlays;
  NETS.forEach(n=>{ if (t.per&&t.per[n]) P.per[n]={...P.per[n],...t.per[n]}; });
  ["eyebrow","cta"].forEach(k=>{ if (t[k]) ["en","ar"].forEach(l=>{ if (!(P[k][l]||"").trim()) P[k][l]=t[k][l]||""; }); });
  P.template=t.id;
  return P;
}

/* ---------- the maker's saved data (kept in the social plan, never published) ---------- */
const MAKER_DEFAULTS = { video:VIDEO_DEFAULTS, post:POST_DEFAULTS, archive:[], templates:[], categories:{ video:"social-media", image:"social-media", music:"music" } };
function normalizeMaker(m){
  m=isObj(m)?m:{};
  const recordMode=m.recordMode==="smooth"?"smooth":"live";   // the studio default for "How to make the video"
  const cats={...MAKER_DEFAULTS.categories,...(isObj(m.categories)?m.categories:{})};
  return { video:normalizeVideo(m.video), lastVideo:isObj(m.lastVideo)?normalizeVideo(m.lastVideo):null /* the one before (newvideo.js) */, post:normalizePost(m.post), archive:(Array.isArray(m.archive)?m.archive:[]).filter(a=>isObj(a)&&typeof a.id==="string"),
    templates:(Array.isArray(m.templates)?m.templates:[]).map(normalizeTemplate).filter(Boolean), categories:cats,
    adTemplates:(Array.isArray(m.adTemplates)?m.adTemplates:[]).map(normalizeAdTemplate).filter(Boolean),   // own ad video templates
    lastCarousel:isObj(m.lastCarousel)?m.lastCarousel:null,   // the swipe pictures before (carousel.js bringBackSwipe)
    carousel:isObj(m.carousel)?m.carousel:{},   // Carousel posts (carousel.js normalizes it)
    films:isObj(m.films)?m.films:{},   // My carousels › Make a video: the choices per carousel (carouselfilmplan.js normalizes them)
    vt:isObj(m.vt)?m.vt:{}, recordMode };                   // Social › Video templates: the videos made there (videotemplates.js normalizes it)   // Carousel posts (carousel.js normalizes it)
}
let seq=0;
/** One finished video or picture in the archive. The settings are kept so it can be opened again and changed. */
function archiveItem({ kind, name="", media="", net="", format="", w=0, h=0, seconds=0, lang="en", settings=null, caption=null, files=null, pdf="", source="" }){
  const k=kind==="video"||kind==="carousel"?kind:"image";
  const a={ id:"mk-"+Date.now().toString(36)+"-"+(seq++).toString(36), kind:k, created:new Date().toISOString(),
    name:String(name||""), media, net, format, w, h, seconds, lang, settings:settings?JSON.parse(JSON.stringify(settings)):null, caption:caption?tx(caption):T("","") };
  if (k==="carousel"){ a.files=(files||[]).filter(x=>typeof x==="string"); a.pdf=pdf||""; }   // the slide pictures and the PDF, in the Library
  if (source) a.source=source;                                                                // what on the site it was made from
  return a;
}
/** File names that read well: dorma-reel-printing-2026-11-29.mp4 */
function makerFileName(parts){
  return parts.map(p=>String(p||"").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"")).filter(Boolean).join("-").slice(0,80)||"dorma-social";
}

export { topIsLight, edgeSpaceOf, edgeMargins, LOW_ROOM, lowRoom, DUO_LAYOUTS, SLIDE_LAYOUTS, SECOND_PIC, PIC_MOTIONS, TEXT_ANIMS, TEXT_X, TEXT_Y, STICKER_SHAPES, STICKER_SPOTS, STICKER_COLOURS, STICKER_WORDS, STICKER_DEFAULTS, normalizeSticker, contactFromSite, AD_LAYOUTS, STEPS_LAYOUT, STORY_TEXT, storySources, slidesFromStory, POST_TEMPLATES, templateFrom, normalizeTemplate, applyTemplate,
  VIDEO_SIZES, LAYOUTS, VIDEO_LAYOUTS, SLIDE_ANIMS, LOGO_ANIMS, LOGO_SPOTS, STYLES, STYLE_LIST, CMYK, LIMITS, isLight, styleColors,
  makerSources, VIDEO_DEFAULTS, normalizeVideo, slideFrom, videoTimeline, partAt, videoBitrate, VIDEO_TYPES, pickVideoType, musicLevel, RECORD_MODES, recordModeFor, frameTimes,
  NETS, POST_DEFAULTS, normalizePost, MAKER_DEFAULTS, normalizeMaker, archiveItem, makerFileName };
